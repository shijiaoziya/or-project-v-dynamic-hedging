/**
 * Scene 58 (#w-chronos-lora-concepts): Chronos-2 与 LoRA 核心概念：分块、注意力、低秩分解与分位数
 * Section 2.2 Opening Concept Foundation — 4-Act, 24.0s 3Blue1Brown ML/OR Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.24): Sequence Patching & Tokenization (P_1..P_T -> h_i in R^d)
 *   - TradingView-style historical return/volatility sequence y_{t-L+1},...,y_t sliced into
 *     T = 5 non-overlapping fixed-length temporal patches P_1..P_T, highlighting high-volatility
 *     crisis patch P_2 and projecting each patch linearly into d-dim token vectors h_i in R^d.
 *
 * Act 2 (p = 0.24..0.50): Scaled Dot-Product Self-Attention softmax(QK^T / sqrt(d_k))V
 *   - Current query vector Q_t attends to past key vectors K_1..K_5 via scaled dot-product
 *     similarity; softmax assigns 0.62 to past crisis patch K_2 vs calm patches (0.11, 0.08,
 *     0.07, 0.12), forming weighted value context c_t = sum_j alpha_{t,j} V_j.
 *
 * Act 3 (p = 0.50..0.76): Low-Rank Adaptation LoRA (W = W_0 + B * A, r = 8 << d)
 *   - Large frozen pre-trained weight matrix W_0 in R^{d x d} (padlock emblem, 99%+ frozen)
 *     in parallel with slender trainable low-rank bottleneck matrices A in R^{r x d} and
 *     B in R^{d x r} (<1% trainable), merging at (+) into h = W_0 x + B(Ax).
 *
 * Act 4 (p = 0.76..1.00): Conditional Quantile Head P(ln RV_{5,t+5} <= q_alpha | F_t) = alpha
 *   - Final hidden state h_T projects into a continuous conditional density p(u | F_t) of
 *     5-day log realized volatility ln RV_{5,t+5}, sliced into 9 exact CDF-inverted quantiles
 *     q_{0.1}..q_{0.9}, sweeping shaded cumulative probability alpha = 0.50 (median) ->
 *     alpha = 0.90 with drawImpactFlash and closing bridge pill into Scene 22 (s22_w-chronos-nn.js).
 *
 * Registers: window.SCENE_STUDIO['w-chronos-lora-concepts']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    pillBg: 'rgba(6,9,16,0.88)',
    grid: 'rgba(148,163,184,0.085)',
    axis: 'rgba(148,163,184,0.52)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    blue: '#38bdf8',
    blueBright: '#7dd3fc',
    slateBlue: '#60a5fa',
    amber: '#f59e0b',
    gold: '#f7b731',
    goldBright: '#fde68a',
    goldPure: '#fef08a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    emerald: '#34d399',
    purple: '#a78bfa',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.11,
      text: '怎么把时间序列喂给擅长抓长距离关联的 Transformer 网络？我们先按固定长度，把历史走势 $y_{t-L+1}, \\ldots, y_t$ 切成 $T$ 段不重叠的时间块 $P_1, \\ldots, P_T$。'
    },
    {
      p0: 0.11, p1: 0.24,
      text: '接着把每一块用线性变换 $h_i = W_{\\text{proj}} P_i + b \\in \\mathbb{R}^d$ 编码成一组 $d$ 维数字向量——也就是模型能直接读懂的词元，把这段时间里的波动起伏完整装进去。'
    },
    {
      p0: 0.24, p1: 0.37,
      text: '进入自注意力层，每个词元会拆出三个角色：当前发起提问的查询 $Q_t$、给历史贴标签的键 $K_j$ 和存放内容的值 $V_j$；算点积 $\\frac{Q_t K_j^\\top}{\\sqrt{d_k}}$ 匹配相似度，再经 Softmax 变成权重 $\\alpha_{t,j}$。'
    },
    {
      p0: 0.37, p1: 0.50,
      text: '可以看到，当近期波动抬升时，模型会向历史上高波动的危机块 $K_2$ 分配高达 $0.62$ 的注意力权重（远高于平静块的 $0.11, 0.08, 0.07$），按 $\\text{Attn}(Q,K,V)=\\text{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V$ 加权汇总，迅速召回历史危机特征。'
    },
    {
      p0: 0.50, p1: 0.63,
      text: '不过金融日频数据就那么几年，直接放开大模型全部参数去重训很容易把通用规律学坏。低秩适配微调 LoRA 的做法，是先把 $99\\%+$ 的原权重 $W_0 \\in \\mathbb{R}^{d \\times d}$ 锁死不动。'
    },
    {
      p0: 0.63, p1: 0.76,
      text: '只在旁边挂两条很窄的可训练低秩矩阵 $A \\in \\mathbb{R}^{r \\times d}$ 和 $B \\in \\mathbb{R}^{d \\times r}$（秩 $r = 8 \\ll d$，参数不到 $1\\%$），算 $h = W_0 x + B(Ax)$，避免小样本死记历史噪声导致过拟合。'
    },
    {
      p0: 0.76, p1: 0.88,
      text: '末端特征 $h_T$ 最后送进专门输出概率分布的分位数头，直接刻画未来 $5$ 日对数已实现波动率 $\\ln \\text{RV}_{5,t+5}$ 的条件密度 $p(u \\mid \\mathcal{F}_t)$，切出 $q_{0.1}$ 到 $q_{0.9}$ 共 $9$ 个分位点。'
    },
    {
      p0: 0.88, p1: 1.01,
      text: '每个分位点均满足 $P(\\ln \\text{RV}_{5,t+5} \\le q_\\alpha \\mid \\mathcal{F}_t) = \\alpha$，例如 $q_{0.5}$ 为 $50\\%$ 中位数、$q_{0.9}$ 为 $90\\%$ 高波上尾；接下来我们将这四个核心模块组装为完整的 Chronos-2 LoRA 网络。'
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
    var sz = o.size || 12.5;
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

  function drawLabel(ctx, text, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12;
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);
    ctx.font = (o.weight || '600') + ' ' + sz + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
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
      ctx.shadowBlur = 10;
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

  function drawHairline(ctx, x1, x2, y, colorRgba) {
    ctx.save();
    var grad = ctx.createLinearGradient(x1, y, x2, y);
    grad.addColorStop(0, 'rgba(148,163,184,0)');
    grad.addColorStop(0.18, colorRgba || 'rgba(148,163,184,0.36)');
    grad.addColorStop(0.82, colorRgba || 'rgba(148,163,184,0.36)');
    grad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.0);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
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

  // Draw a sleek vector heatmap column (vertical) or strip (horizontal)
  function drawVectorStrip(ctx, x, y, w, h, cells, vertical, palette, borderColor, glow) {
    ctx.save();
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 12;
    }
    var n = cells.length;
    var pad = 2;
    var innerW = w - pad * 2;
    var innerH = h - pad * 2;
    var gap = 1.6;

    // Subtle dark recessed backing
    roundRectPath(ctx, x, y, w, h, 4);
    ctx.fillStyle = 'rgba(15,23,42,0.86)';
    ctx.fill();

    for (var i = 0; i < n; i++) {
      var val = clamp01(cells[i]);
      var col = palette(val);
      ctx.fillStyle = col;
      if (vertical) {
        var ch = (innerH - gap * (n - 1)) / n;
        var cy = y + pad + i * (ch + gap);
        ctx.fillRect(x + pad, cy, innerW, Math.max(1.5, ch));
      } else {
        var cw = (innerW - gap * (n - 1)) / n;
        var cx = x + pad + i * (cw + gap);
        ctx.fillRect(cx, y + pad, Math.max(1.5, cw), innerH);
      }
    }

    ctx.shadowBlur = 0;
    roundRectPath(ctx, x, y, w, h, 4);
    ctx.strokeStyle = borderColor || 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }

  function palCyan(v) {
    return 'rgba(34,211,238,' + (0.18 + 0.78 * v).toFixed(3) + ')';
  }

  function palCrimsonGold(v) {
    return v > 0.58
      ? 'rgba(247,183,49,' + (0.35 + 0.62 * v).toFixed(3) + ')'
      : 'rgba(239,83,80,' + (0.24 + 0.68 * v).toFixed(3) + ')';
  }

  function palGold(v) {
    return 'rgba(245,158,11,' + (0.22 + 0.76 * v).toFixed(3) + ')';
  }

  function palBlueSlate(v) {
    return 'rgba(96,165,250,' + (0.16 + 0.56 * v).toFixed(3) + ')';
  }

  function palEmeraldCyan(v) {
    return v > 0.5
      ? 'rgba(52,211,153,' + (0.28 + 0.68 * v).toFixed(3) + ')'
      : 'rgba(34,211,238,' + (0.22 + 0.65 * v).toFixed(3) + ')';
  }

  // Draw a crisp vector padlock icon centered at (cx, cy)
  function drawPadlock(ctx, cx, cy, scale, strokeColor, fillColor) {
    var s = scale || 1.0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Subtle dark circular backing
    ctx.fillStyle = 'rgba(6,9,16,0.92)';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shackle
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -2.6, 3.8, Math.PI, 0);
    ctx.stroke();

    // Lock body
    roundRectPath(ctx, -5.8, -1.6, 11.6, 8.2, 2);
    ctx.fillStyle = fillColor || strokeColor;
    ctx.fill();

    // Keyhole
    ctx.fillStyle = '#060910';
    ctx.beginPath();
    ctx.arc(0, 1.8, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-0.6, 2.2, 1.2, 2.4);

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Deterministic Act 1 TradingView Volatility / Return Series (60 points)
  // 5 patches of 12 points each; Patch 2 = high-volatility crisis shock
  // ---------------------------------------------------------------------------
  function buildSeriesData() {
    var vals = [
      // Patch 1: calm low-vol drift
      0.14, 0.22, 0.08, -0.05, 0.12, 0.18, 0.04, -0.08, 0.09, 0.15, 0.06, 0.11,
      // Patch 2: sharp high-volatility crisis regime (large swings)
      -0.34, 0.58, -0.78, 0.86, -0.94, 0.72, -0.82, 0.64, -0.58, 0.45, -0.42, 0.24,
      // Patch 3: calm mean reversion
      0.10, -0.06, 0.15, 0.04, -0.10, 0.08, 0.16, 0.02, -0.07, 0.12, 0.06, -0.04,
      // Patch 4: subdued sideways
      0.08, 0.14, -0.02, 0.09, -0.11, 0.05, 0.13, -0.06, 0.04, 0.11, -0.03, 0.07,
      // Patch 5 (P_T): emerging recent volatility uptick
      -0.18, 0.34, -0.44, 0.52, -0.56, 0.48, -0.38, 0.62, -0.46, 0.54, -0.32, 0.42
    ];
    return vals;
  }

  var PATCH_EMBED_CELLS = [
    [0.32, 0.54, 0.26, 0.48, 0.38, 0.24, 0.52],
    [0.94, 0.86, 0.35, 0.92, 0.78, 0.88, 0.46],
    [0.28, 0.44, 0.36, 0.24, 0.48, 0.30, 0.34],
    [0.24, 0.38, 0.32, 0.42, 0.26, 0.36, 0.28],
    [0.78, 0.82, 0.42, 0.86, 0.64, 0.74, 0.56]
  ];

  // ---------------------------------------------------------------------------
  // Act 2 Self-Attention Weights (Exact Sum = 1.00)
  // ---------------------------------------------------------------------------
  var ATTN_ROWS = [
    { id: 1, keyLbl: '$K_1$', valLbl: '$V_1$', w: 0.11, wLbl: '$0.11$', crisis: false, cells: [0.35, 0.52, 0.28, 0.42] },
    { id: 2, keyLbl: '$K_2$', valLbl: '$V_2$', w: 0.62, wLbl: '$0.62$', crisis: true,  cells: [0.95, 0.88, 0.76, 0.92] },
    { id: 3, keyLbl: '$K_3$', valLbl: '$V_3$', w: 0.08, wLbl: '$0.08$', crisis: false, cells: [0.28, 0.40, 0.34, 0.24] },
    { id: 4, keyLbl: '$K_4$', valLbl: '$V_4$', w: 0.07, wLbl: '$0.07$', crisis: false, cells: [0.24, 0.32, 0.28, 0.38] },
    { id: 5, keyLbl: '$K_5$', valLbl: '$V_5$', w: 0.12, wLbl: '$0.12$', crisis: false, cells: [0.64, 0.72, 0.48, 0.66] }
  ];

  // ---------------------------------------------------------------------------
  // Act 4 Exact Left-Skewed Conditional Density & 9 CDF-Inverted Quantiles
  // Mixture: 0.78 * N(0.24, 0.82^2) + 0.22 * N(-1.05, 0.98^2) on [-3.4, +3.0]
  // ---------------------------------------------------------------------------
  function buildConditionalDistribution() {
    var xMin = -3.4;
    var xMax = 3.0;
    var N = 800;
    var dx = (xMax - xMin) / N;
    var invSqrt2Pi = 1 / Math.sqrt(2 * Math.PI);

    function gauss(x, mu, sd) {
      var z = (x - mu) / sd;
      return (invSqrt2Pi / sd) * Math.exp(-0.5 * z * z);
    }

    function pdfRaw(x) {
      return 0.78 * gauss(x, 0.24, 0.82) + 0.22 * gauss(x, -1.05, 0.98);
    }

    var xs = [];
    var ys = [];
    var cdf = [];
    var maxY = 0;
    var acc = 0;
    for (var i = 0; i <= N; i++) {
      var x = xMin + i * dx;
      var y = pdfRaw(x);
      xs.push(x);
      ys.push(y);
      if (y > maxY) maxY = y;
      if (i > 0) {
        acc += 0.5 * (ys[i - 1] + y) * dx;
      }
      cdf.push(acc);
    }
    var totalArea = cdf[N] || 1;
    for (var k = 0; k <= N; k++) {
      cdf[k] /= totalArea;
    }

    function invertCdf(alpha) {
      var lo = 0;
      var hi = N;
      while (lo + 1 < hi) {
        var mid = (lo + hi) >> 1;
        if (cdf[mid] < alpha) lo = mid;
        else hi = mid;
      }
      var c0 = cdf[lo];
      var c1 = cdf[hi];
      var frac = (c1 > c0) ? (alpha - c0) / (c1 - c0) : 0;
      return xs[lo] + frac * (xs[hi] - xs[lo]);
    }

    var quantiles = [];
    for (var q = 1; q <= 9; q++) {
      var a = q / 10;
      var xq = invertCdf(a);
      quantiles.push({
        idx: q,
        alpha: a,
        x: xq,
        y: pdfRaw(xq),
        label: '$q_{0.' + q + '}$'
      });
    }

    return {
      xMin: xMin,
      xMax: xMax,
      xs: xs,
      ys: ys,
      cdf: cdf,
      maxY: maxY,
      pdfRaw: pdfRaw,
      invertCdf: invertCdf,
      quantiles: quantiles
    };
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-chronos-lora-concepts'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var seriesVals = buildSeriesData();
    var dist = buildConditionalDistribution();

    return factory(el, {
      title: 'Chronos-2 与 LoRA 核心概念：分块、注意力、低秩分解与分位数',
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync documentary subtitle bar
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

        // Subtle deep-space radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 215, 36, 390, 215, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // ACT 1 (p = 0.000..0.236): Patch Tokenization P_1..P_T -> h_i in R^d
        // ===================================================================
        var act1In = easeOutCubic(seg(p, 0.000, 0.026));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.214, 0.236));
        var act1A = act1In * act1Out;

        if (act1A > 0.01 && p < 0.236) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var sLeft = 56;
          var sRight = 724;
          var sW = sRight - sLeft;
          var sTop = 56;
          var sBot = 172;
          var sMidY = (sTop + sBot) * 0.5;
          var sAmp = 50;

          // Top bare context annotations (NO title bar, NO box)
          drawMathBare(ctx, '历史收益 / 波动率序列 $y_{t-L+1}, \\ldots, y_t$', sLeft, 32, {
            size: 12.6, color: C.cyanBright, align: 'left', weight: 'bold'
          });
          drawLabel(ctx, '时序数据如何送入 Transformer？', sRight, 32, {
            size: 12.0, color: C.goldBright, align: 'right', weight: '600'
          });

          // TradingView-style subtle horizontal grid + zero baseline
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gy = 0; gy <= 4; gy++) {
            var yLine = sTop + (gy / 4) * (sBot - sTop);
            ctx.beginPath();
            ctx.moveTo(sLeft, yLine);
            ctx.lineTo(sRight, yLine);
            ctx.stroke();
          }
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(148,163,184,0.28)';
          ctx.beginPath();
          ctx.moveTo(sLeft, sMidY);
          ctx.lineTo(sRight, sMidY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Slice timing & subtle patch separation
          var pCurve = easeOutCubic(seg(p, 0.004, 0.055));
          var pSlice = easeInOutCubic(seg(p, 0.055, 0.105));
          var pProj  = easeOutCubic(seg(p, 0.105, 0.155));
          var pEq    = easeOutCubic(seg(p, 0.152, 0.188));

          var numPatches = 5;
          var ptsPerPatch = 12;
          var gapPx = 10 * pSlice;
          var patchW = (sW - gapPx * (numPatches - 1)) / numPatches;

          // Draw 5 temporal patches (non-overlapping windows + series curves)
          for (var pi = 0; pi < numPatches; pi++) {
            var px0 = sLeft + pi * (patchW + gapPx);
            var px1 = px0 + patchW;
            var pcx = (px0 + px1) * 0.5;
            var isCrisis = (pi === 1);
            var isLatest = (pi === 4);

            // Translucent patch highlight band once sliced
            if (pSlice > 0.02) {
              ctx.save();
              ctx.globalAlpha = act1A * pSlice;
              var tint = isCrisis
                ? 'rgba(239,83,80,0.11)'
                : (isLatest ? 'rgba(52,211,153,0.09)' : 'rgba(34,211,238,0.065)');
              ctx.fillStyle = tint;
              roundRectPath(ctx, px0, sTop - 2, patchW, sBot - sTop + 4, 4);
              ctx.fill();

              // Crisp top & bottom bracket hairlines (NOT PPT boxes)
              var bCol = isCrisis ? C.crimson : (isLatest ? C.emerald : C.cyan);
              ctx.strokeStyle = bCol;
              ctx.lineWidth = isCrisis ? 1.5 : 1.1;
              ctx.beginPath();
              ctx.moveTo(px0 + 4, sTop - 2);
              ctx.lineTo(px1 - 4, sTop - 2);
              ctx.moveTo(px0 + 4, sBot + 2);
              ctx.lineTo(px1 - 4, sBot + 2);
              ctx.stroke();
              ctx.restore();
            }

            // Plot curve segment inside patch pi
            var startIdx = pi * ptsPerPatch;
            var endIdx = startIdx + ptsPerPatch - 1;
            var visibleMax = Math.floor(pCurve * (seriesVals.length - 1));
            if (visibleMax >= startIdx) {
              var localMax = Math.min(endIdx, visibleMax);
              var lineCol = (isCrisis && pSlice > 0.3) ? C.crimsonBright : (isLatest && pSlice > 0.3 ? C.emerald : C.cyan);

              ctx.save();
              ctx.beginPath();
              for (var k = startIdx; k <= localMax; k++) {
                var frac = (k - startIdx) / (ptsPerPatch - 1);
                var sx = px0 + 4 + frac * (patchW - 8);
                var sy = sMidY - seriesVals[k] * sAmp;
                if (k === startIdx) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.strokeStyle = lineCol;
              ctx.lineWidth = isCrisis ? 2.1 : 1.85;
              ctx.shadowColor = lineCol;
              ctx.shadowBlur = 7;
              ctx.stroke();

              // Subtle area fill towards zero-line
              if (localMax > startIdx) {
                var lastFrac = (localMax - startIdx) / (ptsPerPatch - 1);
                ctx.shadowBlur = 0;
                ctx.lineTo(px0 + 4 + lastFrac * (patchW - 8), sMidY);
                ctx.lineTo(px0 + 4, sMidY);
                ctx.closePath();
                ctx.fillStyle = isCrisis && pSlice > 0.3
                  ? 'rgba(239,83,80,0.14)'
                  : 'rgba(34,211,238,0.09)';
                ctx.fill();
              }
              ctx.restore();
            }

            // Patch label P_1..P_T beneath each sliced window
            if (pSlice > 0.15) {
              var pLbl = isLatest ? '$P_T$' : ('$P_' + (pi + 1) + '$');
              var pCol = isCrisis ? C.crimsonBright : (isLatest ? C.emerald : C.cyanBright);
              drawMathBare(ctx, pLbl, pcx, 192, {
                size: 13.0, color: pCol, align: 'center', weight: 'bold',
                alpha: clamp01((pSlice - 0.15) / 0.6)
              });
            }

            // Projection arrow + sliding data packet -> embedding strip h_i
            if (pProj > 0.02) {
              var stagger = easeOutCubic(seg(p, 0.102 + pi * 0.008, 0.140 + pi * 0.008));
              if (stagger > 0.01) {
                var arrY0 = 208;
                var arrY1 = lerp(arrY0, 256, stagger);
                var arrCol = isCrisis ? C.crimson : (isLatest ? C.emerald : C.blue);
                drawArrow(ctx, pcx, arrY0, pcx, arrY1, arrCol, 1.7, 7, arrCol);

                // Animated luminous pulse packet travelling down arrow
                var pktT = ((t * 1.15 - pi * 0.16) % 1 + 1) % 1;
                if (stagger > 0.7) {
                  drawGlowDot(ctx, pcx, lerp(arrY0 + 4, 248, pktT), 2.5, isCrisis ? C.goldPure : C.cyanBright, 0.65);
                }

                // Embedding vector strip h_i in R^d
                var embA = easeOutCubic(seg(p, 0.125 + pi * 0.008, 0.160 + pi * 0.008));
                if (embA > 0.01) {
                  ctx.save();
                  ctx.globalAlpha = act1A * embA;
                  var stripW = 28;
                  var stripH = 64;
                  var palFn = isCrisis ? palCrimsonGold : (isLatest ? palEmeraldCyan : palCyan);
                  var bdCol = isCrisis ? C.crimsonBright : (isLatest ? C.emerald : C.cyan);
                  drawVectorStrip(
                    ctx,
                    pcx - stripW * 0.5,
                    264,
                    stripW,
                    stripH,
                    PATCH_EMBED_CELLS[pi],
                    true,
                    palFn,
                    bdCol,
                    isCrisis ? 'rgba(239,83,80,0.35)' : 'rgba(34,211,238,0.24)'
                  );

                  var hLbl = isLatest ? '$h_T \\in \\mathbb{R}^d$' : ('$h_' + (pi + 1) + '$');
                  drawMathBare(ctx, hLbl, pcx, 346, {
                    size: 12.6, color: isCrisis ? C.goldBright : C.ivory, align: 'center', weight: 'bold'
                  });
                  ctx.restore();
                }
              }
            }
          }

          // Vertical laser cut flashes right along the 4 internal slice boundaries
          if (pSlice > 0.02 && pSlice < 0.92) {
            var cutGlow = Math.sin(pSlice * Math.PI);
            ctx.save();
            ctx.globalAlpha = act1A * cutGlow * 0.85;
            ctx.strokeStyle = C.goldPure;
            ctx.lineWidth = 1.6;
            ctx.shadowColor = C.gold;
            ctx.shadowBlur = 10;
            for (var ci = 1; ci < numPatches; ci++) {
              var cutX = sLeft + ci * patchW + (ci - 0.5) * gapPx;
              ctx.beginPath();
              ctx.moveTo(cutX, sTop - 8);
              ctx.lineTo(cutX, sBot + 8);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Linear projection equation anchor at bottom
          if (pEq > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pEq;
            drawHairline(ctx, 110, 670, 368, 'rgba(34,211,238,0.34)');
            drawMathBare(ctx, '线性嵌入投影：$h_i = W_{\\text{proj}} P_i + b \\in \\mathbb{R}^d,\\quad i = 1, \\ldots, T$', 390, 392, {
              size: 13.0, color: C.goldBright, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.237..0.496): Self-Attention softmax(Q K^T / sqrt(d_k)) V
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.237, 0.264));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.474, 0.496));
        var act2A = act2In * act2Out;

        if (act2A > 0.01 && p >= 0.237 && p < 0.496) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var pArcs = easeOutCubic(seg(p, 0.252, 0.300));
          var pBars = easeOutCubic(seg(p, 0.282, 0.334));
          var pVals = easeOutCubic(seg(p, 0.312, 0.364));
          var pFoot = easeOutCubic(seg(p, 0.354, 0.384));

          // Top master Self-Attention formula
          drawMathBare(ctx, '$\\text{Attn}(Q, K, V) = \\text{softmax}\\!\\left(\\frac{Q K^\\top}{\\sqrt{d_k}}\\right) V$', 390, 34, {
            size: 14.2, color: C.ivory, align: 'center', weight: 'bold'
          });

          // Column headers (y = 70)
          drawMathBare(ctx, '键向量 $K_j$', 278, 70, {
            size: 11.4, color: C.cyanBright, align: 'center', weight: 'bold'
          });
          drawMathBare(ctx, '注意力权重 $\\alpha_{t,j}$', 392, 70, {
            size: 11.4, color: C.goldBright, align: 'center', weight: 'bold'
          });
          if (pVals > 0.05) {
            drawMathBare(ctx, '值向量 $V_j$', 532, 70, {
              size: 11.4, color: C.purple, align: 'center', weight: 'bold', alpha: pVals
            });
          }

          // Left: Current Query Vector Q_t (x = 76..104, y = 152..262)
          var qX = 76;
          var qY = 152;
          var qW = 28;
          var qH = 110;
          var qMidX = qX + qW * 0.5;
          var qMidY = qY + qH * 0.5;

          drawMathBare(ctx, '$Q_t$', qMidX, 132, {
            size: 14.5, color: C.goldPure, align: 'center', weight: 'bold'
          });
          drawVectorStrip(
            ctx, qX, qY, qW, qH,
            [0.84, 0.90, 0.48, 0.88, 0.72, 0.82],
            true, palCyan, C.cyanBright, 'rgba(34,211,238,0.42)'
          );
          drawLabel(ctx, '当前查询向量', qMidX, 282, {
            size: 11.4, color: C.text, align: 'center'
          });
          drawLabel(ctx, '近期波动抬升', qMidX, 302, {
            size: 10.6, color: C.cyanBright, align: 'center'
          });

          // 5 horizontal rows for K_j, alpha_{t,j}, V_j
          var rowYs = [104, 156, 208, 260, 312];
          var cOutX = 668;
          var cOutY = 152;
          var cOutW = 28;
          var cOutH = 110;
          var cOutMidY = cOutY + cOutH * 0.5;

          // Scaled dot-product notation floating cleanly above arcs
          if (pArcs > 0.25) {
            drawMathBare(ctx, '$\\frac{Q_t K_j^\\top}{\\sqrt{d_k}}$', 168, 108, {
              size: 11.8, color: C.slate, align: 'center', softBackdrop: true,
              alpha: clamp01((pArcs - 0.25) / 0.5)
            });
          }

          for (var ri = 0; ri < ATTN_ROWS.length; ri++) {
            var row = ATTN_ROWS[ri];
            var ry = rowYs[ri];
            var isC = row.crisis;

            // 1. Similarity Bezier arc: Q_t right (108, qMidY) -> K_j left (226, ry)
            if (pArcs > 0.01) {
              var arcProg = easeOutCubic(seg(p, 0.248 + ri * 0.006, 0.290 + ri * 0.006));
              if (arcProg > 0.01) {
                var sx0 = qX + qW + 4;
                var sy0 = qMidY;
                var ex0 = 226;
                var ey0 = ry;
                var cp1x = sx0 + 48;
                var cp2x = ex0 - 46;

                ctx.save();
                ctx.beginPath();
                var steps = 28;
                var maxStep = Math.max(1, Math.floor(steps * arcProg));
                for (var stp = 0; stp <= maxStep; stp++) {
                  var u = stp / steps;
                  var omt = 1 - u;
                  var bx = omt * omt * omt * sx0 + 3 * omt * omt * u * cp1x + 3 * omt * u * u * cp2x + u * u * u * ex0;
                  var by = omt * omt * omt * sy0 + 3 * omt * omt * u * sy0  + 3 * omt * u * u * ey0  + u * u * u * ey0;
                  if (stp === 0) ctx.moveTo(bx, by);
                  else ctx.lineTo(bx, by);
                }
                ctx.strokeStyle = isC ? C.gold : 'rgba(148,163,184,0.34)';
                ctx.lineWidth = isC ? 3.0 : (0.9 + row.w * 4.5);
                if (isC) {
                  ctx.shadowColor = 'rgba(247,183,49,0.65)';
                  ctx.shadowBlur = 10;
                }
                ctx.stroke();

                // Animated pulse traveling along the high-weight crisis arc
                if (isC && arcProg > 0.85) {
                  var ptU = ((t * 0.95) % 1 + 1) % 1;
                  var omtP = 1 - ptU;
                  var px = omtP * omtP * omtP * sx0 + 3 * omtP * omtP * ptU * cp1x + 3 * omtP * ptU * ptU * cp2x + ptU * ptU * ptU * ex0;
                  var py = omtP * omtP * omtP * sy0 + 3 * omtP * omtP * ptU * sy0  + 3 * omtP * ptU * ptU * ey0  + ptU * ptU * ptU * ey0;
                  drawGlowDot(ctx, px, py, 3.2, C.goldPure, 0.85);
                }
                ctx.restore();
              }
            }

            // 2. Key label K_j & horizontal 4-cell strip
            drawMathBare(ctx, row.keyLbl, 232, ry, {
              size: 12.2, color: isC ? C.crimsonBright : C.cyanBright, align: 'left', weight: isC ? 'bold' : 'normal'
            });
            drawVectorStrip(
              ctx, 258, ry - 9, 44, 18, row.cells, false,
              isC ? palCrimsonGold : palCyan,
              isC ? C.crimsonBright : 'rgba(34,211,238,0.50)',
              isC ? 'rgba(239,83,80,0.40)' : null
            );

            // 3. Softmax weight bar + exact weight numeral
            if (pBars > 0.01) {
              var barA = easeOutCubic(seg(p, 0.280 + ri * 0.006, 0.322 + ri * 0.006));
              var barX = 318;
              var barMaxW = 104;
              var barW = Math.max(4, row.w * 162 * barA); // 0.62 -> 100.4px
              ctx.save();
              ctx.globalAlpha = act2A * barA;

              // Faint track
              roundRectPath(ctx, barX, ry - 7, barMaxW, 14, 3);
              ctx.fillStyle = 'rgba(148,163,184,0.09)';
              ctx.fill();

              // Active weight fill
              roundRectPath(ctx, barX, ry - 7, barW, 14, 3);
              if (isC) {
                var cg = ctx.createLinearGradient(barX, ry, barX + barW, ry);
                cg.addColorStop(0, C.crimson);
                cg.addColorStop(1, C.gold);
                ctx.fillStyle = cg;
                ctx.shadowColor = 'rgba(247,183,49,0.55)';
                ctx.shadowBlur = 9;
              } else {
                ctx.fillStyle = 'rgba(56,189,248,0.46)';
              }
              ctx.fill();
              ctx.shadowBlur = 0;

              drawMathBare(ctx, row.wLbl, barX + barMaxW + 8, ry, {
                size: isC ? 13.0 : 11.4,
                color: isC ? C.goldPure : C.slate,
                align: 'left',
                weight: isC ? 'bold' : 'normal'
              });

              if (isC) {
                drawLabel(ctx, '高波动危机块', barX + 52, ry + 18, {
                  size: 10.4, color: C.crimsonBright, align: 'center', weight: '600'
                });
              }
              ctx.restore();
            }

            // 4. Value V_j strip & weighted convergence curves -> Output c_t
            if (pVals > 0.01) {
              var valA = easeOutCubic(seg(p, 0.312 + ri * 0.006, 0.350 + ri * 0.006));
              ctx.save();
              ctx.globalAlpha = act2A * valA * (isC ? 1.0 : 0.62);

              drawMathBare(ctx, row.valLbl, 492, ry, {
                size: 12.0, color: isC ? C.goldBright : C.purple, align: 'left', weight: isC ? 'bold' : 'normal'
              });
              drawVectorStrip(
                ctx, 518, ry - 9, 44, 18, row.cells, false,
                isC ? palGold : palBlueSlate,
                isC ? C.gold : 'rgba(167,139,250,0.45)',
                isC ? 'rgba(247,183,49,0.42)' : null
              );

              // Weighted convergence Bezier curve: (566, ry) -> (662, cOutMidY)
              var vx0 = 566;
              var vx1 = 662;
              var vcp1 = vx0 + 42;
              var vcp2 = vx1 - 42;
              ctx.beginPath();
              ctx.moveTo(vx0, ry);
              ctx.bezierCurveTo(vcp1, ry, vcp2, cOutMidY, vx1, cOutMidY);
              ctx.strokeStyle = isC ? C.gold : 'rgba(148,163,184,0.26)';
              ctx.lineWidth = isC ? 3.2 : (0.8 + row.w * 4.0);
              if (isC) {
                ctx.shadowColor = 'rgba(247,183,49,0.60)';
                ctx.shadowBlur = 10;
              }
              ctx.stroke();

              if (isC && valA > 0.85) {
                var vpU = ((t * 0.95 + 0.45) % 1 + 1) % 1;
                var omtV = 1 - vpU;
                var vpx = omtV * omtV * omtV * vx0 + 3 * omtV * omtV * vpU * vcp1 + 3 * omtV * vpU * vpU * vcp2 + vpU * vpU * vpU * vx1;
                var vpy = omtV * omtV * omtV * ry  + 3 * omtV * omtV * vpU * ry   + 3 * omtV * vpU * vpU * cOutMidY + vpU * vpU * vpU * cOutMidY;
                drawGlowDot(ctx, vpx, vpy, 3.2, C.goldPure, 0.85);
              }
              ctx.restore();
            }
          }

          // Right: Weighted Context Output Vector c_t = sum_j alpha_{t,j} V_j
          if (pVals > 0.15) {
            var outA = easeOutCubic(seg(p, 0.334, 0.372));
            ctx.save();
            ctx.globalAlpha = act2A * outA;
            var cMidX = cOutX + cOutW * 0.5;

            drawMathBare(ctx, '$c_t$', cMidX, 132, {
              size: 14.5, color: C.goldPure, align: 'center', weight: 'bold'
            });
            drawVectorStrip(
              ctx, cOutX, cOutY, cOutW, cOutH,
              [0.88, 0.82, 0.68, 0.86, 0.74, 0.84],
              true, palCrimsonGold, C.gold, 'rgba(247,183,49,0.45)'
            );
            drawMathBare(ctx, '$\\sum_j \\alpha_{t,j} V_j$', cMidX, 286, {
              size: 12.2, color: C.goldBright, align: 'center', weight: 'bold'
            });
            drawLabel(ctx, '动态跨期记忆', cMidX, 314, {
              size: 11.0, color: C.emerald, align: 'center'
            });
            ctx.restore();
          }

          // Bottom takeaway anchor
          if (pFoot > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pFoot;
            drawHairline(ctx, 84, 696, 358, 'rgba(247,183,49,0.36)');
            drawMathBare(ctx, '危机块 $K_2$ 权重 $0.62$ 远超平静块（$0.11, 0.08, 0.07$），精准召回历史极端尾部特征', 390, 386, {
              size: 12.0, color: C.text, align: 'center'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.497..0.756): LoRA Low-Rank Decomposition W = W_0 + B*A
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.497, 0.514));
        var act3Out = 1 - easeInOutCubic(seg(p, 0.734, 0.756));
        var act3A = act3In * act3Out;

        if (act3A > 0.01 && p >= 0.497 && p < 0.756) {
          ctx.save();
          ctx.globalAlpha = act3A;

          var pW0    = easeOutCubic(seg(p, 0.498, 0.518));
          var pLoRA  = easeOutCubic(seg(p, 0.506, 0.532));
          var pMerge = easeOutCubic(seg(p, 0.516, 0.544));
          var pFoot3 = easeOutCubic(seg(p, 0.530, 0.555));

          // Top master equation
          drawMathBare(ctx, '$h = W_0 x + \\Delta W x = W_0 x + B(A x),\\quad r = 8 \\ll d$', 390, 32, {
            size: 14.0, color: C.ivory, align: 'center', weight: 'bold'
          });

          // Left Input Vector x in R^d
          var xVecX = 58;
          var xVecY = 158;
          var xVecW = 24;
          var xVecH = 112;
          var xMidX = xVecX + xVecW * 0.5;
          var xMidY = xVecY + xVecH * 0.5; // 214

          drawMathBare(ctx, '$x \\in \\mathbb{R}^d$', xMidX, 136, {
            size: 12.8, color: C.cyanBright, align: 'center', weight: 'bold'
          });
          drawVectorStrip(
            ctx, xVecX, xVecY, xVecW, xVecH,
            [0.62, 0.84, 0.46, 0.78, 0.58, 0.74],
            true, palCyan, C.cyan, 'rgba(34,211,238,0.34)'
          );

          // Upper Branch: Frozen Pre-trained Weight Matrix W_0 in R^{d x d}
          var w0X = 228;
          var w0Y = 72;
          var w0S = 124; // 124 x 124 square
          var w0MidY = w0Y + w0S * 0.5; // 134

          if (pW0 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pW0;

            // Route x -> W_0
            ctx.strokeStyle = 'rgba(96,165,250,0.62)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(xVecX + xVecW + 4, xMidY);
            ctx.bezierCurveTo(136, xMidY, 152, w0MidY, w0X - 6, w0MidY);
            ctx.stroke();
            drawArrow(ctx, w0X - 18, w0MidY, w0X - 4, w0MidY, C.slateBlue, 2.0, 8);

            // Large frozen slate-blue matrix grid (8 x 8 cells)
            roundRectPath(ctx, w0X, w0Y, w0S, w0S, 6);
            ctx.fillStyle = 'rgba(30,58,138,0.22)';
            ctx.fill();

            var gN = 8;
            var cellS = (w0S - 12) / gN;
            for (var mr = 0; mr < gN; mr++) {
              for (var mc = 0; mc < gN; mc++) {
                var shade = 0.14 + 0.24 * (0.5 + 0.5 * Math.sin(mr * 1.7 + mc * 2.3));
                ctx.fillStyle = 'rgba(96,165,250,' + shade.toFixed(3) + ')';
                ctx.fillRect(w0X + 6 + mc * cellS + 0.8, w0Y + 6 + mr * cellS + 0.8, cellS - 1.6, cellS - 1.6);
              }
            }
            roundRectPath(ctx, w0X, w0Y, w0S, w0S, 6);
            ctx.strokeStyle = 'rgba(125,211,252,0.58)';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Padlock badge at top-right corner of W_0
            drawPadlock(ctx, w0X + w0S - 4, w0Y + 6, 1.0, C.blueBright, C.slateBlue);

            // Matrix label inside W_0 with soft dark backdrop
            drawMathBare(ctx, '$W_0 \\in \\mathbb{R}^{d \\times d}$', w0X + w0S * 0.5, w0MidY, {
              size: 14.0, color: C.blueBright, align: 'center', weight: 'bold', softBackdrop: true, padX: 7, padY: 4
            });

            // Frozen parameter badge neatly above right output track
            drawLabel(ctx, '预训练底座锁定', 468, 92, {
              size: 11.4, color: C.slate, align: 'center'
            });
            drawMathBare(ctx, '冻结参数 $99\\%+$', 468, 114, {
              size: 12.6, color: C.blueBright, align: 'center', weight: 'bold'
            });

            // Route W_0 -> Summation Node (+)
            ctx.strokeStyle = 'rgba(96,165,250,0.62)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(w0X + w0S + 4, w0MidY);
            ctx.lineTo(548, w0MidY);
            ctx.bezierCurveTo(582, w0MidY, 600, 158, 600, 192);
            ctx.stroke();

            // Traveling cool-blue data dot on frozen track
            var fU = ((t * 0.72) % 1 + 1) % 1;
            drawGlowDot(ctx, lerp(w0X + w0S + 10, 544, fU), w0MidY, 2.8, C.blueBright, 0.65);

            drawMathBare(ctx, '$W_0 x$', 468, 154, {
              size: 12.4, color: C.blueBright, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          // Lower Branch: Slender Trainable Low-Rank Matrices A (r x d) & B (d x r)
          var aX = 166;
          var aY = 278;
          var aW = 108;
          var aH = 26;
          var aMidY = aY + aH * 0.5; // 291

          var zX = 304;
          var zY = 278;
          var zW = 16;
          var zH = 26;

          var bX = 352;
          var bY = 238;
          var bW = 26;
          var bH = 106; // 238..344, midpoint = 291

          if (pLoRA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pLoRA;

            // Route x -> A
            ctx.strokeStyle = 'rgba(245,158,11,0.78)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(xVecX + xVecW + 4, xMidY);
            ctx.bezierCurveTo(122, xMidY, 128, aMidY, aX - 6, aMidY);
            ctx.stroke();
            drawArrow(ctx, aX - 18, aMidY, aX - 4, aMidY, C.gold, 2.0, 8, 'rgba(245,158,11,0.45)');

            // Matrix A (r x d) — wide & slender horizontal amber matrix
            var pulseA = 0.5 + 0.5 * Math.sin(t * 4.2);
            ctx.save();
            ctx.shadowColor = 'rgba(245,158,11,0.48)';
            ctx.shadowBlur = 10 + 6 * pulseA;
            roundRectPath(ctx, aX, aY, aW, aH, 4);
            ctx.fillStyle = 'rgba(245,158,11,0.22)';
            ctx.fill();
            for (var ac = 0; ac < 8; ac++) {
              for (var ar = 0; ar < 2; ar++) {
                var aSh = 0.30 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6 + ac * 0.9 + ar * 1.4));
                ctx.fillStyle = 'rgba(247,183,49,' + aSh.toFixed(3) + ')';
                ctx.fillRect(aX + 4 + ac * 12.5, aY + 4 + ar * 9.5, 10.5, 7.5);
              }
            }
            ctx.shadowBlur = 0;
            roundRectPath(ctx, aX, aY, aW, aH, 4);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();

            drawMathBare(ctx, '降维 $A \\in \\mathbb{R}^{r \\times d}$', aX + aW * 0.5, 258, {
              size: 11.8, color: C.goldBright, align: 'center', weight: 'bold'
            });

            // Arrow A -> bottleneck z -> B
            drawArrow(ctx, aX + aW + 3, aMidY, zX - 3, aMidY, C.gold, 1.8, 7);

            // Bottleneck vector z = A x in R^r (r = 8)
            drawVectorStrip(
              ctx, zX, zY, zW, zH, [0.95, 0.85, 0.92], true, palGold, C.goldPure, 'rgba(254,240,138,0.55)'
            );
            drawMathBare(ctx, '$r = 8$', zX + zW * 0.5, 258, {
              size: 12.0, color: C.goldPure, align: 'center', weight: 'bold'
            });

            drawArrow(ctx, zX + zW + 3, aMidY, bX - 3, aMidY, C.gold, 1.8, 7);

            // Matrix B (d x r) — tall & slender vertical amber matrix
            ctx.save();
            ctx.shadowColor = 'rgba(245,158,11,0.48)';
            ctx.shadowBlur = 10 + 6 * pulseA;
            roundRectPath(ctx, bX, bY, bW, bH, 4);
            ctx.fillStyle = 'rgba(245,158,11,0.22)';
            ctx.fill();
            for (var br = 0; br < 8; br++) {
              for (var bc = 0; bc < 2; bc++) {
                var bSh = 0.30 + 0.55 * (0.5 + 0.5 * Math.cos(t * 2.6 + br * 0.8 + bc * 1.6));
                ctx.fillStyle = 'rgba(247,183,49,' + bSh.toFixed(3) + ')';
                ctx.fillRect(bX + 4 + bc * 9.5, bY + 4 + br * 12.3, 7.5, 10.3);
              }
            }
            ctx.shadowBlur = 0;
            roundRectPath(ctx, bX, bY, bW, bH, 4);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();

            drawMathBare(ctx, '升维 $B \\in \\mathbb{R}^{d \\times r}$', bX + bW * 0.5, 360, {
              size: 11.8, color: C.goldBright, align: 'center', weight: 'bold'
            });

            // Trainable annotation & B(Ax) output track to (+)
            drawMathBare(ctx, '可训练参数 $< 1\\%$', 476, 252, {
              size: 12.4, color: C.goldPure, align: 'center', weight: 'bold'
            });
            drawMathBare(ctx, '$\\Delta W = B \\cdot A$', 476, 272, {
              size: 11.6, color: C.amber, align: 'center'
            });

            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(bX + bW + 4, aMidY);
            ctx.lineTo(548, aMidY);
            ctx.bezierCurveTo(582, aMidY, 600, 268, 600, 236);
            ctx.stroke();

            // Traveling golden pulse on trainable LoRA path
            var lU = ((t * 0.92 + 0.3) % 1 + 1) % 1;
            drawGlowDot(ctx, lerp(bX + bW + 10, 544, lU), aMidY, 3.0, C.goldPure, 0.80);

            drawMathBare(ctx, '$B(A x)$', 476, 314, {
              size: 12.6, color: C.goldBright, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          // Summation Node (+) & Final Output h in R^d
          if (pMerge > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pMerge;

            var sumX = 600;
            var sumY = 214;
            var sumR = 18;

            // Luminous aura around (+)
            var sAura = ctx.createRadialGradient(sumX, sumY, 2, sumX, sumY, 36);
            sAura.addColorStop(0, 'rgba(52,211,153,0.34)');
            sAura.addColorStop(1, 'rgba(6,9,16,0)');
            ctx.fillStyle = sAura;
            ctx.beginPath();
            ctx.arc(sumX, sumY, 36, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(15,23,42,0.92)';
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(sumX, sumY, sumR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Plus sign
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(sumX - 7, sumY);
            ctx.lineTo(sumX + 7, sumY);
            ctx.moveTo(sumX, sumY - 7);
            ctx.lineTo(sumX, sumY + 7);
            ctx.stroke();

            // Arrow (+) -> h
            drawArrow(ctx, sumX + sumR + 4, sumY, 668, sumY, C.emerald, 2.2, 8, 'rgba(52,211,153,0.45)');

            // Output Vector h
            var hVecX = 674;
            var hVecY = 158;
            var hVecW = 24;
            var hVecH = 112;
            var hMidX = hVecX + hVecW * 0.5;

            drawMathBare(ctx, '$h \\in \\mathbb{R}^d$', hMidX, 136, {
              size: 13.0, color: C.goldPure, align: 'center', weight: 'bold'
            });
            drawVectorStrip(
              ctx, hVecX, hVecY, hVecW, hVecH,
              [0.82, 0.90, 0.62, 0.88, 0.74, 0.86],
              true, palEmeraldCyan, C.emerald, 'rgba(52,211,153,0.42)'
            );

            drawLabel(ctx, '小样本防过拟合 ✓', hMidX, 298, {
              size: 11.6, color: C.emerald, align: 'center', weight: '700'
            });
            drawLabel(ctx, '保留通用时序先验', hMidX, 320, {
              size: 10.6, color: C.slate, align: 'center'
            });
            ctx.restore();
          }

          // Bottom complexity anchor
          if (pFoot3 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pFoot3;
            drawHairline(ctx, 90, 690, 380, 'rgba(245,158,11,0.34)');
            drawMathBare(ctx, '参数复杂度压缩：$2 d r \\ll d^2$，仅微调低秩残差以适配有限金融历史样本', 390, 402, {
              size: 11.8, color: C.text, align: 'center'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 4 (p = 0.757..1.000): Conditional Quantile Head & Bridge Pill
        // ===================================================================
        var act4A = easeOutCubic(seg(p, 0.757, 0.784));

        if (act4A > 0.01 && p >= 0.757) {
          ctx.save();
          ctx.globalAlpha = act4A;

          var pCurve4  = easeOutCubic(seg(p, 0.770, 0.818));
          var pQ50     = easeInOutCubic(seg(p, 0.812, 0.862));
          var pQ90     = easeInOutCubic(seg(p, 0.872, 0.916));
          var pFlash4  = seg(p, 0.908, 0.948);
          var pBridge4 = easeOutCubic(seg(p, 0.928, 0.964));

          // Left: Final hidden state h_T projecting into quantile head
          var htX = 48;
          var htY = 148;
          var htW = 22;
          var htH = 104;
          var htMidX = htX + htW * 0.5;
          var htMidY = htY + htH * 0.5; // 200

          drawMathBare(ctx, '$h_T$', htMidX, 128, {
            size: 13.6, color: C.cyanBright, align: 'center', weight: 'bold'
          });
          drawVectorStrip(
            ctx, htX, htY, htW, htH,
            [0.78, 0.92, 0.64, 0.86, 0.72, 0.84],
            true, palEmeraldCyan, C.cyan, 'rgba(34,211,238,0.35)'
          );
          drawLabel(ctx, '终态表征', htMidX, 272, {
            size: 11.0, color: C.slate, align: 'center'
          });

          // Linear projection rays from h_T into conditional density plot
          var plotLeft = 186;
          var plotRight = 716;
          var plotBaseY = 266;
          var plotH = 152;

          ctx.save();
          ctx.strokeStyle = 'rgba(34,211,238,0.22)';
          ctx.lineWidth = 1.1;
          for (var ray = 0; ray < 5; ray++) {
            var ryT = 148 + ray * 26;
            var dstY = 132 + ray * 32;
            ctx.beginPath();
            ctx.moveTo(htX + htW + 4, ryT);
            ctx.lineTo(132, 200);
            ctx.lineTo(plotLeft - 12, dstY);
            ctx.stroke();
          }
          // Compact quantile head node
          drawGlowDot(ctx, 132, 200, 4.5, C.gold, 0.65);
          drawLabel(ctx, '分位数头', 132, 178, {
            size: 11.0, color: C.goldBright, align: 'center', weight: '600'
          });
          ctx.restore();

          // Coordinate mapping for conditional density p(y | F_t)
          function mapX(xv) {
            return plotLeft + ((xv - dist.xMin) / (dist.xMax - dist.xMin)) * (plotRight - plotLeft);
          }
          function mapY(yv) {
            return plotBaseY - (yv / dist.maxY) * plotH;
          }

          // Top exact probabilistic definition
          drawMathBare(ctx, '$P(\\ln \\text{RV}_{5,t+5} \\le q_\\alpha \\mid \\mathcal{F}_t) = \\alpha$', 452, 32, {
            size: 14.2, color: C.goldPure, align: 'center', weight: 'bold'
          });

          drawMathBare(ctx, '条件密度 $p(u \\mid \\mathcal{F}_t)$', plotLeft + 10, 74, {
            size: 11.8, color: C.cyanBright, align: 'left', weight: 'bold'
          });

          // Determine active swept probability alpha: 0 -> 0.50 -> 0.90
          var activeAlpha = 0;
          if (pQ50 > 0.005) {
            activeAlpha = lerp(0.02, 0.50, pQ50);
          }
          if (pQ90 > 0.005) {
            activeAlpha = lerp(0.50, 0.90, pQ90);
          }

          // Shaded cumulative probability region (-inf .. q_alpha)
          if (activeAlpha > 0.025) {
            var xCutVal = dist.invertCdf(activeAlpha);
            var isUpperPhase = (pQ90 > 0.05);

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(mapX(dist.xs[0]), plotBaseY);
            for (var si4 = 0; si4 < dist.xs.length; si4++) {
              var xv4 = dist.xs[si4];
              if (xv4 > xCutVal) break;
              ctx.lineTo(mapX(xv4), mapY(dist.ys[si4]));
            }
            ctx.lineTo(mapX(xCutVal), mapY(dist.pdfRaw(xCutVal)));
            ctx.lineTo(mapX(xCutVal), plotBaseY);
            ctx.closePath();

            var fillGrad = ctx.createLinearGradient(plotLeft, plotBaseY - plotH, plotRight, plotBaseY);
            if (isUpperPhase) {
              fillGrad.addColorStop(0, 'rgba(245,158,11,0.16)');
              fillGrad.addColorStop(0.65, 'rgba(247,183,49,0.28)');
              fillGrad.addColorStop(1, 'rgba(254,240,138,0.36)');
            } else {
              fillGrad.addColorStop(0, 'rgba(34,211,238,0.16)');
              fillGrad.addColorStop(1, 'rgba(52,211,153,0.34)');
            }
            ctx.fillStyle = fillGrad;
            ctx.fill();

            // Active vertical sweeping cursor line at q_alpha
            var cutPx = mapX(xCutVal);
            var cutPy = mapY(dist.pdfRaw(xCutVal));
            ctx.strokeStyle = isUpperPhase ? C.goldPure : C.emerald;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(cutPx, plotBaseY);
            ctx.lineTo(cutPx, cutPy);
            ctx.stroke();
            drawGlowDot(ctx, cutPx, plotBaseY, 3.4, isUpperPhase ? C.goldPure : C.emerald, 0.75);
            ctx.restore();

            // Crisp shaded-area callout floating inside the shaded mass
            var areaLbl = isUpperPhase
              ? ('阴影面积 $\\alpha = ' + activeAlpha.toFixed(2) + '$')
              : ('阴影面积 $\\alpha = ' + activeAlpha.toFixed(2) + '$');
            drawMathBare(ctx, areaLbl, isUpperPhase ? 430 : 374, 214, {
              size: 12.2,
              color: isUpperPhase ? C.goldPure : C.emerald,
              align: 'center',
              weight: 'bold',
              softBackdrop: true,
              padX: 7,
              padY: 3
            });
          }

          // Draw continuous PDF curve p(y | F_t)
          ctx.save();
          ctx.beginPath();
          var maxDrawI = Math.floor(pCurve4 * (dist.xs.length - 1));
          for (var di = 0; di <= maxDrawI; di++) {
            var cx4 = mapX(dist.xs[di]);
            var cy4 = mapY(dist.ys[di]);
            if (di === 0) ctx.moveTo(cx4, cy4);
            else ctx.lineTo(cx4, cy4);
          }
          ctx.strokeStyle = C.cyanBright;
          ctx.lineWidth = 2.4;
          ctx.shadowColor = 'rgba(34,211,238,0.55)';
          ctx.shadowBlur = 9;
          ctx.stroke();
          ctx.restore();

          // Horizontal log-RV5 axis u = ln RV_{5,t+5}
          drawArrow(ctx, plotLeft - 8, plotBaseY, plotRight + 8, plotBaseY, C.axis, 1.4, 7);
          drawMathBare(ctx, '$u = \\ln \\text{RV}_{5,t+5}$', plotRight + 4, plotBaseY - 16, {
            size: 11.4, color: C.slate, align: 'right', weight: 'bold'
          });

          // 9 Explicit Quantile Slices q_{0.1} .. q_{0.9} (staggered 2 rows -> ZERO overlap!)
          if (pCurve4 > 0.65) {
            var qVis = clamp01((pCurve4 - 0.65) / 0.35);
            for (var qi = 0; qi < dist.quantiles.length; qi++) {
              var qItem = dist.quantiles[qi];
              var qx = mapX(qItem.x);
              var qy = mapY(qItem.y);
              var isMed = (qItem.idx === 5);
              var isQ9  = (qItem.idx === 9);
              var isOdd = (qItem.idx % 2 === 1);

              ctx.save();
              ctx.globalAlpha = act4A * qVis;

              // Vertical quantile slice line from axis to PDF curve
              setDashSafe(ctx, isMed ? [4, 3] : [2, 3]);
              ctx.strokeStyle = isMed
                ? 'rgba(52,211,153,0.78)'
                : (isQ9 && pQ90 > 0.8 ? C.goldPure : 'rgba(148,163,184,0.34)');
              ctx.lineWidth = (isMed || (isQ9 && pQ90 > 0.8)) ? 1.6 : 1.0;
              ctx.beginPath();
              ctx.moveTo(qx, plotBaseY);
              ctx.lineTo(qx, qy);
              ctx.stroke();
              setDashSafe(ctx, []);

              // Tick stem down to staggered label row
              var lblY = isOdd ? 286 : 312;
              ctx.strokeStyle = isMed ? C.emerald : (isQ9 && pQ90 > 0.8 ? C.gold : 'rgba(148,163,184,0.45)');
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(qx, plotBaseY);
              ctx.lineTo(qx, lblY - 10);
              ctx.stroke();

              drawMathBare(ctx, qItem.label, qx, lblY, {
                size: (isMed || isQ9) ? 11.4 : 10.4,
                color: isMed ? C.emerald : (isQ9 && pQ90 > 0.8 ? C.goldPure : C.slate),
                align: 'center',
                weight: (isMed || isQ9) ? 'bold' : 'normal'
              });

              // Median callout cleanly above curve peak
              if (isMed) {
                ctx.strokeStyle = 'rgba(52,211,153,0.55)';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(qx, qy - 4);
                ctx.lineTo(qx, 94);
                ctx.stroke();
                drawMathBare(ctx, '$q_{0.5}$ (中位数)', qx, 80, {
                  size: 11.8, color: C.emerald, align: 'center', weight: 'bold'
                });
              }

              // Upper-tail q_{0.9} callout once alpha = 0.90 locks
              if (isQ9 && pQ90 > 0.72) {
                var q9A = clamp01((pQ90 - 0.72) / 0.28);
                drawMathBare(ctx, '$q_{0.9}$ ($\\alpha = 0.90$)', qx - 10, 124, {
                  size: 11.8, color: C.goldPure, align: 'center', weight: 'bold', alpha: q9A, softBackdrop: true
                });
              }

              ctx.restore();
            }
          }

          // Impact Flash on alpha = 0.90 exact quantile lock
          if (pFlash4 > 0.005 && pFlash4 < 0.995 && typeof root.drawImpactFlash === 'function') {
            var q9Item = dist.quantiles[8];
            root.drawImpactFlash(ctx, mapX(q9Item.x), plotBaseY, 38, pFlash4, {
              color: C.gold, sparks: 12
            });
          }

          // Subtle golden vignette pulse on lock
          if (pFlash4 > 0.01 && pFlash4 < 0.99 && typeof root.drawVignettePulse === 'function') {
            var vigI = Math.sin(pFlash4 * Math.PI) * 0.44;
            root.drawVignettePulse(ctx, WORLD_W, WORLD_H, vigI, C.gold);
          }

          // Closing Bridge Pill to Scene 22 (Chronos-2 + LoRA Architecture)
          if (pBridge4 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act4A * pBridge4;
            var pillW = 428;
            var pillH = 54;
            var pillX = (WORLD_W - pillW) * 0.5;
            var pillY = 348;
            var pillMidX = WORLD_W * 0.5;

            roundRectPath(ctx, pillX, pillY, pillW, pillH, 26);
            ctx.fillStyle = 'rgba(247,183,49,0.095)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(247,183,49,0.40)';
            ctx.lineWidth = 1.25;
            ctx.stroke();

            drawMathBare(ctx, '四大组件就绪：分块 $\\cdot$ 自注意力 $\\cdot$ 低秩 LoRA $\\cdot$ 分位数头', pillMidX, pillY + 18, {
              size: 11.2, color: C.ivory, align: 'center'
            });
            drawMathBare(ctx, '下一步：装配完整 Chronos-2 LoRA 预测网络 $\\rightarrow$', pillMidX, pillY + 38, {
              size: 11.8, color: C.goldPure, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
