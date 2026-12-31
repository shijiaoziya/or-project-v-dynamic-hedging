/**
 * Scene 22b (#w-chronos2-token-pipeline): Chronos-2 内部六步解剖：从 48 维分块词元到逆标准化交棒
 * Studio Stage (16.0s, 780x440, #060910)
 *
 * 5 visual acts across p in [0, 1] + 6-step top progress stepper:
 *   Act 1 [0.00, 0.20): 13x252 raw vol -> arcsinh scaling -> left-pad 4 (256) -> 16 non-overlapping 16-day patches
 *   Act 2 [0.20, 0.44): Patch m -> 48-dim (16 rel_t + 16 val + 16 mask) -> Residual MLP (48->3072->768 + skip) -> 13x18x768
 *   Act 3 [0.44, 0.66): 12-Layer Dual-Axis Encoder (Time Attn + RoPE <-> Group Attn no-RoPE) + LoRA r=8 (48 pairs, 589,824 params <0.5%) + FFN
 *   Act 4 [0.66, 0.84): Slice Token 18 -> Output Residual Head (768->3072->336) -> 21x16 matrix + Pinball Loss + sinh inverse scaling
 *   Act 5 [0.84, 1.00]: Step 5 median q_0.5 = -3.50, -3.37 -> exp(.) = 3.02%, 3.44% -> [0.1%, 50.0%] guardrails -> Paired FHS handoff
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-token-pipeline']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 16.0;

  var DARK_PALETTE = {
    bg: '#060910',
    panel: 'rgba(13, 20, 36, 0.84)',
    panelAlt: 'rgba(15, 23, 42, 0.85)',
    subBg: 'rgba(6, 9, 16, 0.72)',
    pillBg: 'rgba(9, 14, 26, 0.94)',
    grid: 'rgba(148, 163, 184, 0.10)',
    border: 'rgba(148, 163, 184, 0.24)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    blue: '#38bdf8',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    amber: '#fb923c',
    ivory: '#f8fafc',
    slate: '#cbd5e1',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var LIGHT_PALETTE = {
    bg: '#f8fafc',
    panel: 'rgba(255, 255, 255, 0.94)',
    panelAlt: 'rgba(241, 245, 249, 0.94)',
    subBg: 'rgba(241, 245, 249, 0.88)',
    pillBg: 'rgba(255, 255, 255, 0.96)',
    grid: 'rgba(15, 23, 42, 0.10)',
    border: 'rgba(15, 23, 42, 0.16)',
    cyan: '#0284c7',
    cyanBright: '#0369a1',
    blue: '#0284c7',
    gold: '#b45309',
    goldBright: '#92400e',
    emerald: '#059669',
    emeraldBright: '#047857',
    violet: '#7c3aed',
    violetBright: '#6d28d9',
    crimson: '#dc2626',
    crimsonBright: '#b91c1c',
    amber: '#d97706',
    ivory: '#0f172a',
    slate: '#1e293b',
    muted: '#475569',
    dim: '#64748b'
  };

  function isLightMode() {
    return typeof document !== 'undefined' &&
      document.documentElement &&
      document.documentElement.getAttribute('data-theme') === 'light';
  }

  var C = DARK_PALETTE;

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var STEPS = [
    { id: 1, label: '① 13×252输入',   p0: 0.00, p1: 0.20 },
    { id: 2, label: '② 48维→768词元', p0: 0.20, p1: 0.44 },
    { id: 3, label: '③ 12层双轴',     p0: 0.44, p1: 0.56 },
    { id: 4, label: '④ LoRA r=8',     p0: 0.56, p1: 0.66 },
    { id: 5, label: '⑤ 逆还原输出',   p0: 0.66, p1: 0.84 },
    { id: 6, label: '⑥ 交棒FHS',      p0: 0.84, p1: 1.01 }
  ];

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.20,
      text: '第 1 步：将 $13$ 通道 $\\times 252$ 日历史序列经 $\\text{arcsinh}((x-\\mu_c)/s_c)$ 稳健压缩，并在左端补 $4$ 个灰色填充格凑齐 $256$ 日，切分为 $16$ 个互不重叠的 $16$ 日分块。'
    },
    {
      p0: 0.20,
      p1: 0.44,
      text: '第 2 步：每个分块 $m$ 拼接为 $48$ 维原始向量（$16$ 相对时间 $+16$ 压缩值 $+16$ 掩码位），经残差 MLP（$48\\to 3072\\text{ (ReLU)}\\to 768+\\text{Skip}$）升维，与 $[\\text{REG}]$ 及未来考卷词元共同组成 $13\\times 18\\times 768$ 张量。'
    },
    {
      p0: 0.44,
      p1: 0.66,
      text: '第 3–4 步：在 $12$ 层双轴编码器中交替执行时间自注意力（$18$ 词元轴 + RoPE）与跨通道组注意力（$13$ 通道轴、无 RoPE，$11$ 路协变量注入双标的），并叠加 $48$ 对 $\\text{LoRA}\\,r=8$ 低秩旁路（$589{,}824$ 参数，占比 $<0.5\\%$）与 FFN。'
    },
    {
      p0: 0.66,
      p1: 0.84,
      text: '第 5 步：仅切片第 $18$ 号未来词元 $h_{18}$ 送入输出残差头（$768\\to 3072\\to 336$），并行吐出 $21$ 分位点 $\\times 16$ 步预测矩阵，由非对称 Pinball 损失训练，再经 $\\sinh(\\cdot)\\cdot s_c+\\mu_c$ 逆标准化还原对数尺度。'
    },
    {
      p0: 0.84,
      p1: 1.01,
      text: '第 6 步：抽取纯未来第 $5$ 步中位数（$q_{0.5}=-3.50,-3.37$），经 $\\exp(\\cdot)$ 还原为 $3.02\\%$ 与 $3.44\\%$，通过 $[0.1\\%,50.0\\%]$ 截断护栏后直接交棒配对 $\\text{FHS}$ 生成 $300$ 个联合情景。'
    }
  ];

  // Deterministic 252-day synthetic volatility series (raw & arcsinh-compressed)
  var RAW_SERIES = [];
  var ASINH_SERIES = [];
  (function initSeries() {
    for (var i = 0; i < 252; i++) {
      var base = -3.45 + 0.18 * Math.sin(i * 0.065) + 0.10 * Math.cos(i * 0.17);
      var spike = 1.45 * Math.exp(-Math.pow((i - 84) / 14, 2)) + 0.55 * Math.exp(-Math.pow((i - 182) / 10, 2));
      var noise = 0.07 * Math.sin(i * 0.73) + 0.04 * Math.cos(i * 1.31);
      var raw = base + spike + noise;
      RAW_SERIES.push(raw);
      ASINH_SERIES.push(Math.asinh((raw + 3.25) / 0.36));
    }
  })();

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOut(t) { t = clamp01(t); return t * t * (3 - 2 * t); }

  function fadeWindow(p, a, b, fade) {
    var f = fade || 0.032;
    var fin = seg(p, a, a + f);
    var fout = b >= 1.0 ? 1.0 : (1.0 - seg(p, b - f, b));
    return clamp01(Math.min(fin, fout));
  }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr);
  }

  function drawText(ctx, txt, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'normal') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.slate;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function drawBox(ctx, x, y, w, h, opts) {
    var o = opts || {};
    var r = o.r !== undefined ? o.r : 7;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    if (o.shadow) {
      ctx.shadowColor = o.shadow;
      ctx.shadowBlur = o.shadowBlur || 12;
    }
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fillStyle = o.fill || C.panel;
    ctx.fill();
    if (o.stroke !== 'none') {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = o.stroke || C.border;
      ctx.lineWidth = o.lw || 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    drawText(ctx, expr.replace(/\\text\{([^}]*)\}/g, '$1'), x, y, opts);
    return { width: 60 };
  }

  function drawArrow(ctx, x1, y1, x2, y2, opts) {
    var o = opts || {};
    var col = o.color || C.cyan;
    var lw = o.lw || 1.6;
    var head = o.head || 6;
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = lw;
    if (o.dash) setDash(ctx, o.dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    setDash(ctx, []);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPulseDot(ctx, x1, y1, x2, y2, phase, col, r) {
    var u = ((phase % 1) + 1) % 1;
    var px = lerp(x1, x2, u);
    var py = lerp(y1, y2, u);
    ctx.save();
    ctx.fillStyle = col || C.cyanBright;
    ctx.shadowColor = col || C.cyan;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(px, py, r || 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStepper(ctx, p, tSec) {
    var sx = 16;
    var sy = 10;
    var gap = 12;
    var pillW = (WORLD_W - 32 - gap * 5) / 6;
    var pillH = 26;

    var activeIdx = 0;
    for (var i = 0; i < STEPS.length; i++) {
      if (p >= STEPS[i].p0 && p < STEPS[i].p1) {
        activeIdx = i;
        break;
      }
      if (p >= 1.0) activeIdx = STEPS.length - 1;
    }

    for (var k = 0; k < STEPS.length; k++) {
      var px = sx + k * (pillW + gap);
      var isActive = k === activeIdx;
      var isDone = k < activeIdx;
      var pulse = isActive ? 0.5 + 0.5 * Math.sin(tSec * 4.2) : 0;

      drawBox(ctx, px, sy, pillW, pillH, {
        r: 13,
        fill: isActive ? 'rgba(34, 211, 238, 0.18)' : (isDone ? 'rgba(52, 211, 153, 0.10)' : C.panelAlt),
        stroke: isActive ? ('rgba(103, 232, 249, ' + (0.65 + 0.30 * pulse).toFixed(2) + ')') : (isDone ? 'rgba(52, 211, 153, 0.40)' : 'rgba(148, 163, 184, 0.20)'),
        lw: isActive ? 1.5 : 1.0,
        shadow: isActive ? 'rgba(34, 211, 238, 0.35)' : null,
        shadowBlur: 10
      });

      drawText(ctx, STEPS[k].label, px + pillW * 0.5, sy + pillH * 0.5 + 0.5, {
        size: 10.2,
        weight: isActive ? 'bold' : '600',
        color: isActive ? C.cyanBright : (isDone ? C.emeraldBright : C.muted)
      });

      if (k < STEPS.length - 1) {
        drawText(ctx, '›', px + pillW + gap * 0.5, sy + pillH * 0.5, {
          size: 12,
          weight: 'bold',
          color: k < activeIdx ? C.emerald : C.dim
        });
      }
    }
  }

  // =========================================================================
  // ACT 1: p in [0.00, 0.20) — 13x252 -> arcsinh -> left-pad 4 -> 16 patches
  // =========================================================================
  function drawAct1(ctx, p, tSec, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;

    var localP = seg(p, 0.00, 0.20);
    var drawCurve = easeOutCubic(seg(localP, 0.00, 0.42));
    var showPad = easeOutCubic(seg(localP, 0.32, 0.65));
    var showSlice = easeOutCubic(seg(localP, 0.52, 0.92));

    // Left Card: Raw -> arcsinh -> Left-pad 4
    drawBox(ctx, 20, 50, 356, 372, { r: 10, fill: C.panel, stroke: 'rgba(56, 189, 248, 0.28)' });
    drawBox(ctx, 34, 62, 198, 24, { r: 12, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.45)' });
    drawText(ctx, '13 通道 × 252 日原始波动率输入', 133, 74, { size: 10.8, weight: 'bold', color: C.cyanBright });

    // Top Chart: Raw Volatility
    var cx1 = 38, cy1 = 96, cw1 = 320, ch1 = 104;
    drawBox(ctx, cx1, cy1, cw1, ch1, { r: 6, fill: C.subBg, stroke: C.border });
    drawText(ctx, '原始对数波动率 ln RV₅ (含尖峰)', cx1 + 10, cy1 + 13, { size: 9.8, color: C.muted, align: 'left' });

    var maxIdx = Math.floor(drawCurve * (RAW_SERIES.length - 1));
    if (maxIdx > 1) {
      ctx.save();
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (var i = 0; i <= maxIdx; i++) {
        var px = cx1 + 10 + (i / 251) * (cw1 - 20);
        var py = cy1 + ch1 - 14 - ((RAW_SERIES[i] + 3.85) / 2.65) * (ch1 - 30);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Transform arrow & arcsinh pill
    drawArrow(ctx, 198, 204, 198, 236, { color: C.cyan, lw: 1.8 });
    drawBox(ctx, 98, 210, 200, 22, { r: 11, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.55)' });
    drawMathSafe(ctx, '\\text{arcsinh}\\!\\left(\\frac{x-\\mu_c}{s_c}\\right)', 198, 221, {
      size: 10.2, color: C.cyanBright, align: 'center', baseline: 'middle'
    });

    // Bottom Chart: arcsinh + 4 left pad cells
    var cx2 = 38, cy2 = 242, cw2 = 320, ch2 = 114;
    drawBox(ctx, cx2, cy2, cw2, ch2, { r: 6, fill: C.subBg, stroke: C.border });
    drawText(ctx, '压缩后序列 + 左端补 4 格 (= 256 日)', cx2 + 10, cy2 + 13, { size: 9.8, color: C.emeraldBright, align: 'left' });

    // 4 grey padding cells on left
    var padW = 28 * showPad;
    if (showPad > 0.05) {
      for (var pd = 0; pd < 4; pd++) {
        var gx = cx2 + 10 + pd * 7;
        drawBox(ctx, gx, cy2 + 28, 5.5, ch2 - 42, {
          r: 2,
          fill: 'rgba(148, 163, 184, 0.24)',
          stroke: 'rgba(148, 163, 184, 0.45)',
          lw: 0.8,
          alpha: showPad
        });
      }
      drawText(ctx, 'PAD×4', cx2 + 24, cy2 + ch2 - 8, { size: 8.5, color: C.muted, mono: true, alpha: showPad });
    }

    var startX2 = cx2 + 10 + padW + 4;
    var availW2 = cw2 - 20 - padW - 4;
    if (maxIdx > 1) {
      ctx.save();
      ctx.strokeStyle = C.cyanBright;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (var j = 0; j <= maxIdx; j++) {
        var x2 = startX2 + (j / 251) * availW2;
        var y2 = cy2 + ch2 - 18 - ((ASINH_SERIES[j] + 1.5) / 4.2) * (ch2 - 38);
        if (j === 0) ctx.moveTo(x2, y2);
        else ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Bottom formula summary
    drawBox(ctx, 38, 368, 320, 40, { r: 8, fill: C.pillBg, stroke: 'rgba(52, 211, 153, 0.35)' });
    drawText(ctx, '252 有效日  +  4 灰色左填充  =  256 日（16 × 16）', 198, 388, {
      size: 11.0, weight: 'bold', color: C.emeraldBright
    });

    // Right Card: 16 Non-overlapping Patches across 13 Channels
    drawBox(ctx, 392, 50, 368, 372, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.28)' });
    drawBox(ctx, 406, 62, 236, 24, { r: 12, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.45)' });
    drawText(ctx, '切分为 16 个互不重叠 16 日分块 (Patch)', 524, 74, { size: 10.6, weight: 'bold', color: C.goldBright });

    // 16 Patch Boxes (2 rows of 8)
    var patchStartX = 410;
    var patchW = 39;
    var patchGap = 4;
    var scanIdx = Math.floor((tSec * 3.2) % 16);

    for (var m = 0; m < 16; m++) {
      var row = m < 8 ? 0 : 1;
      var col = m % 8;
      var bx = patchStartX + col * (patchW + patchGap);
      var by = 102 + row * 46;
      var isM = (m === 11);
      var isScan = (m === scanIdx);
      var vis = clamp01(showSlice * 16 - m * 0.65);

      if (vis > 0.02) {
        drawBox(ctx, bx, by, patchW, 38, {
          r: 5,
          fill: isM ? 'rgba(247, 183, 49, 0.22)' : (isScan ? 'rgba(34, 211, 238, 0.16)' : C.panelAlt),
          stroke: isM ? C.goldBright : (isScan ? C.cyan : 'rgba(148, 163, 184, 0.28)'),
          lw: isM ? 1.6 : 1.0,
          alpha: vis
        });
        drawText(ctx, 'P' + (m + 1), bx + patchW * 0.5, by + 13, {
          size: 9.8, weight: 'bold', color: isM ? C.goldBright : C.ivory, mono: true, alpha: vis
        });
        drawText(ctx, m === 0 ? '4p+12' : '16d', bx + patchW * 0.5, by + 27, {
          size: 8.4, color: m === 0 ? C.muted : (isM ? C.gold : C.cyan), mono: true, alpha: vis
        });
      }
    }

    // 13-channel stacked view
    drawText(ctx, '13 个通道并行分块（2 目标 ETF + 11 协变量）', 576, 206, {
      size: 10.2, weight: 'bold', color: C.slate, alpha: showSlice
    });

    var chNames = ['510880', '510050', 'Cov 1..11 (iVIX/成交量/期限...)'];
    for (var ch = 0; ch < 13; ch++) {
      var ry = 222 + ch * 11;
      var isTarget = ch < 2;
      var rowCol = ch === 0 ? C.cyan : (ch === 1 ? C.gold : 'rgba(148, 163, 184, 0.38)');
      for (var c = 0; c < 16; c++) {
        var cxCell = 468 + c * 17.5;
        var activeCell = (c === 11 || c === scanIdx);
        ctx.fillStyle = activeCell && isTarget ? (ch === 0 ? C.cyanBright : C.goldBright) : rowCol;
        ctx.globalAlpha = alpha * showSlice * (isTarget ? 0.88 : (activeCell ? 0.60 : 0.30));
        ctx.fillRect(cxCell, ry, 14.5, 7.5);
      }
      if (isTarget) {
        drawText(ctx, chNames[ch], 460, ry + 4, {
          size: 8.8, weight: 'bold', color: ch === 0 ? C.cyanBright : C.goldBright, align: 'right', mono: true, alpha: showSlice
        });
      }
    }
    drawText(ctx, '11 协变量', 460, 298, {
      size: 8.8, color: C.muted, align: 'right', alpha: showSlice
    });

    drawBox(ctx, 410, 372, 332, 36, { r: 8, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.38)', alpha: showSlice });
    drawText(ctx, '每通道输出 16 个分块 · 聚焦分块 m 准备嵌入', 576, 390, {
      size: 10.6, weight: 'bold', color: C.goldBright, alpha: showSlice
    });

    ctx.restore();
  }

  // =========================================================================
  // ACT 2: p in [0.20, 0.44) — Patch m -> 48-dim -> Residual MLP -> 13x18x768
  // =========================================================================
  function drawAct2(ctx, p, tSec, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;

    var localP = seg(p, 0.20, 0.44);
    var mlpReveal = easeOutCubic(seg(localP, 0.12, 0.52));
    var seqReveal = easeOutCubic(seg(localP, 0.45, 0.88));

    // 1. Patch m -> 3-band 48-dim vector (left)
    drawBox(ctx, 20, 52, 182, 248, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.38)' });
    drawText(ctx, '分块 m · 48 维原始向量', 111, 70, { size: 10.8, weight: 'bold', color: C.goldBright });

    var bands = [
      { title: '16 相对时间坐标', sub: 'τ ∈ [-256/8192, -1/8192]', col: C.cyan, y: 92 },
      { title: '16 arcsinh 压缩值', sub: 'x̃ₘ (稳健缩放)', col: C.gold, y: 148 },
      { title: '16 掩码位 (0/1)', sub: '有效=1 / 填充=0', col: C.emerald, y: 204 }
    ];
    for (var b = 0; b < bands.length; b++) {
      var bd = bands[b];
      drawBox(ctx, 32, bd.y, 158, 46, { r: 6, fill: C.subBg, stroke: bd.col, lw: 1.0 });
      drawText(ctx, bd.title, 40, bd.y + 13, { size: 9.6, weight: 'bold', color: bd.col, align: 'left' });
      for (var cell = 0; cell < 16; cell++) {
        ctx.fillStyle = bd.col;
        ctx.globalAlpha = alpha * (0.35 + 0.55 * ((cell + b * 3) % 4) / 3);
        ctx.fillRect(40 + cell * 8.8, bd.y + 24, 6.5, 9);
      }
      ctx.globalAlpha = alpha;
      drawText(ctx, bd.sub, 111, bd.y + 40, { size: 8.2, color: C.muted, mono: true });
    }
    drawBox(ctx, 48, 260, 126, 26, { r: 13, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.55)' });
    drawText(ctx, '16 × 3 = 48 维', 111, 273, { size: 10.5, weight: 'bold', color: C.goldBright, mono: true });

    // Arrow 48-dim -> Residual MLP
    drawArrow(ctx, 204, 176, 232, 176, { color: C.gold, lw: 2.0 });
    drawPulseDot(ctx, 204, 176, 232, 176, tSec * 1.4, C.goldBright, 3.2);

    // 2. Residual MLP (48 -> 3072 -> ReLU -> 768 + Skip)
    drawBox(ctx, 234, 52, 236, 248, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.35)', alpha: mlpReveal });
    drawText(ctx, '残差投影 MLP (Patch Embedder)', 352, 70, { size: 10.8, weight: 'bold', color: C.cyanBright, alpha: mlpReveal });

    // Overhead Skip Arc
    ctx.save();
    ctx.globalAlpha = alpha * mlpReveal;
    ctx.strokeStyle = C.emeraldBright;
    ctx.lineWidth = 1.9;
    setDash(ctx, [5, 4]);
    ctx.beginPath();
    ctx.moveTo(256, 176);
    ctx.bezierCurveTo(286, 94, 404, 94, 434, 176);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();
    drawBox(ctx, 294, 88, 116, 20, { r: 10, fill: C.pillBg, stroke: C.emerald, alpha: mlpReveal });
    drawText(ctx, 'Skip 残差直连', 352, 98, { size: 9.2, weight: 'bold', color: C.emeraldBright, alpha: mlpReveal });

    // Main MLP Layers: 48 -> 3072 -> ReLU -> 768
    var layers = [
      { x: 256, y: 176, r: 16, lbl: '48', sub: '输入', col: C.gold },
      { x: 320, y: 176, r: 24, lbl: '3072', sub: 'ReLU', col: C.cyan },
      { x: 386, y: 176, r: 19, lbl: '768', sub: '投影', col: C.violetBright }
    ];
    drawArrow(ctx, 272, 176, 296, 176, { color: C.cyan, lw: 1.8 });
    drawArrow(ctx, 344, 176, 367, 176, { color: C.violetBright, lw: 1.8 });
    drawArrow(ctx, 405, 176, 424, 176, { color: C.cyanBright, lw: 1.8 });

    for (var li = 0; li < layers.length; li++) {
      var ly = layers[li];
      ctx.save();
      ctx.globalAlpha = alpha * mlpReveal;
      ctx.beginPath();
      ctx.arc(ly.x, ly.y, ly.r, 0, Math.PI * 2);
      ctx.fillStyle = C.pillBg;
      ctx.fill();
      ctx.strokeStyle = ly.col;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
      drawText(ctx, ly.lbl, ly.x, ly.y - 3, { size: 10.2, weight: 'bold', color: ly.col, mono: true, alpha: mlpReveal });
      drawText(ctx, ly.sub, ly.x, ly.y + 10, { size: 8.2, color: C.muted, alpha: mlpReveal });
    }

    // Adder node (+)
    ctx.save();
    ctx.globalAlpha = alpha * mlpReveal;
    ctx.beginPath();
    ctx.arc(438, 176, 13, 0, Math.PI * 2);
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = C.emeraldBright;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
    drawText(ctx, '+', 438, 176, { size: 14, weight: 'bold', color: C.emeraldBright, alpha: mlpReveal });

    // Ambient pulse inside MLP
    drawPulseDot(ctx, 272, 176, 424, 176, tSec * 0.9, C.cyanBright, 3.0);

    // MLP Formula pill
    drawBox(ctx, 250, 232, 204, 52, { r: 8, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.28)', alpha: mlpReveal });
    drawMathSafe(ctx, '48 \\to 3072\\text{ (ReLU)} \\to 768 + \\text{Skip}', 352, 250, {
      size: 9.6, color: C.cyanBright, align: 'center', baseline: 'middle'
    });
    drawText(ctx, '输出发光 768 维词元 hₘ', 352, 271, { size: 9.4, color: C.slate, alpha: mlpReveal });

    // Arrow to 18-token sequence
    drawArrow(ctx, 472, 176, 496, 176, { color: C.cyanBright, lw: 2.0 });
    drawPulseDot(ctx, 472, 176, 496, 176, tSec * 1.4, C.cyanBright, 3.2);

    // 3. 18-Token Sequence Assembly (right)
    drawBox(ctx, 498, 52, 262, 248, { r: 10, fill: C.panel, stroke: 'rgba(167, 139, 250, 0.35)', alpha: seqReveal });
    drawText(ctx, '组装 18 词元序列 (单通道)', 629, 70, { size: 10.8, weight: 'bold', color: C.violetBright, alpha: seqReveal });

    // 16 history tokens (2x8) + [REG] + Token 18
    for (var tk = 0; tk < 16; tk++) {
      var tr = tk < 8 ? 0 : 1;
      var tc = tk % 8;
      var tx = 514 + tc * 29;
      var ty = 92 + tr * 34;
      var isFocus = (tk === 11);
      drawBox(ctx, tx, ty, 24, 26, {
        r: 4,
        fill: isFocus ? 'rgba(34, 211, 238, 0.25)' : 'rgba(56, 189, 248, 0.12)',
        stroke: isFocus ? C.cyanBright : 'rgba(56, 189, 248, 0.38)',
        lw: isFocus ? 1.5 : 0.9,
        alpha: seqReveal
      });
      drawText(ctx, '' + (tk + 1), tx + 12, ty + 13, {
        size: 9.0, weight: isFocus ? 'bold' : 'normal', color: isFocus ? C.cyanBright : C.slate, mono: true, alpha: seqReveal
      });
    }
    drawText(ctx, '16 个历史分块词元 (768 维)', 629, 168, { size: 9.2, color: C.muted, alpha: seqReveal });

    // Token 17 [REG] & Token 18 [FUTURE BLANK]
    drawBox(ctx, 514, 184, 108, 44, { r: 7, fill: 'rgba(167, 139, 250, 0.18)', stroke: C.violetBright, lw: 1.3, alpha: seqReveal });
    drawText(ctx, 'Token 17 [REG]', 568, 199, { size: 9.8, weight: 'bold', color: C.violetBright, mono: true, alpha: seqReveal });
    drawText(ctx, '全局注册寄存器', 568, 216, { size: 8.8, color: C.slate, alpha: seqReveal });

    var pulse18 = 0.5 + 0.5 * Math.sin(tSec * 4.0);
    drawBox(ctx, 636, 184, 108, 44, {
      r: 7,
      fill: 'rgba(247, 183, 49, 0.20)',
      stroke: C.goldBright,
      lw: 1.4 + 0.5 * pulse18,
      shadow: 'rgba(247, 183, 49, 0.32)',
      alpha: seqReveal
    });
    drawText(ctx, 'Token 18 空白考卷', 690, 199, { size: 9.8, weight: 'bold', color: C.goldBright, mono: true, alpha: seqReveal });
    drawText(ctx, '待预测未来 16 步', 690, 216, { size: 8.8, color: C.gold, alpha: seqReveal });

    drawBox(ctx, 514, 242, 230, 44, { r: 7, fill: C.pillBg, stroke: 'rgba(167, 139, 250, 0.30)', alpha: seqReveal });
    drawText(ctx, '16 历史 + 1 [REG] + 1 考卷 = 18 词元', 629, 264, { size: 10.0, weight: 'bold', color: C.ivory, alpha: seqReveal });

    // 4. Bottom Full Tensor Banner: 13 x 18 x 768
    drawBox(ctx, 20, 312, 740, 110, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.32)', alpha: seqReveal });
    drawText(ctx, '13 通道完整输入张量：13 × 18 × 768', 155, 330, { size: 11.0, weight: 'bold', color: C.cyanBright, alpha: seqReveal });

    var scanCol = Math.floor((tSec * 4.5) % 18);
    for (var r = 0; r < 13; r++) {
      var ry2 = 342 + r * 5.4;
      var isTgt = r < 2;
      for (var c2 = 0; c2 < 18; c2++) {
        var cx2 = 250 + c2 * 26.5;
        var colBox = c2 === 16 ? C.violetBright : (c2 === 17 ? C.goldBright : (isTgt ? C.cyanBright : 'rgba(148, 163, 184, 0.45)'));
        ctx.fillStyle = colBox;
        ctx.globalAlpha = alpha * seqReveal * (c2 === scanCol ? 0.95 : (isTgt || c2 >= 16 ? 0.72 : 0.28));
        ctx.fillRect(cx2, ry2, 22, 3.8);
      }
    }
    ctx.globalAlpha = alpha;
    drawText(ctx, '510880 / 510050', 240, 348, { size: 8.8, weight: 'bold', color: C.cyanBright, align: 'right', mono: true, alpha: seqReveal });
    drawText(ctx, '+11 协变量通道', 240, 384, { size: 8.8, color: C.muted, align: 'right', alpha: seqReveal });
    drawText(ctx, '1..16 (历史)', 455, 415, { size: 8.4, color: C.muted, mono: true, alpha: seqReveal });
    drawText(ctx, 'REG', 685, 415, { size: 8.4, color: C.violetBright, mono: true, alpha: seqReveal });
    drawText(ctx, '18', 712, 415, { size: 8.4, color: C.goldBright, mono: true, alpha: seqReveal });

    ctx.restore();
  }

  // =========================================================================
  // ACT 3: p in [0.44, 0.66) — 12-Layer Dual-Axis Encoder + LoRA r=8 + FFN
  // =========================================================================
  function drawAct3(ctx, p, tSec, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;

    var localP = seg(p, 0.44, 0.66);
    var isLoraPhase = p >= 0.55;
    var activeLayer = 1 + Math.floor((tSec * 2.2) % 12);

    // Top Header Banner
    drawBox(ctx, 20, 50, 740, 30, { r: 8, fill: C.pillBg, stroke: 'rgba(56, 189, 248, 0.35)' });
    drawText(ctx, '12 层双轴编码器 (12-Layer Dual-Axis Encoder)', 210, 65, {
      size: 11.2, weight: 'bold', color: C.ivory
    });
    drawBox(ctx, 470, 54, 130, 22, { r: 11, fill: 'rgba(34, 211, 238, 0.16)', stroke: C.cyan });
    drawText(ctx, 'Layer ' + activeLayer + ' / 12', 535, 65, { size: 10.2, weight: 'bold', color: C.cyanBright, mono: true });
    drawBox(ctx, 612, 54, 136, 22, { r: 11, fill: 'rgba(247, 183, 49, 0.14)', stroke: C.gold });
    drawText(ctx, 'd_model = 768', 680, 65, { size: 10.0, weight: 'bold', color: C.goldBright, mono: true });

    // Column 1: Time Self-Attention (18-token axis + RoPE)
    drawBox(ctx, 20, 88, 234, 334, {
      r: 10,
      fill: C.panel,
      stroke: !isLoraPhase ? 'rgba(34, 211, 238, 0.55)' : 'rgba(34, 211, 238, 0.25)',
      lw: !isLoraPhase ? 1.5 : 1.0
    });
    drawText(ctx, '① 时间自注意力 (Time Attn)', 137, 108, { size: 11.0, weight: 'bold', color: C.cyanBright });
    drawText(ctx, '沿 18 词元时间轴交互', 137, 125, { size: 9.5, color: C.muted });

    // 18-token bar
    for (var i = 0; i < 18; i++) {
      var tx = 34 + i * 11.5;
      var is18 = (i === 17);
      drawBox(ctx, tx, 142, 9, 24, {
        r: 2,
        fill: is18 ? 'rgba(247, 183, 49, 0.40)' : 'rgba(34, 211, 238, 0.22)',
        stroke: is18 ? C.goldBright : C.cyan,
        lw: 0.9
      });
    }
    // Attention arcs to Token 18
    ctx.save();
    for (var a = 1; a < 17; a += 3) {
      var ax = 38 + a * 11.5;
      var ex = 38 + 17 * 11.5;
      ctx.strokeStyle = a === 7 ? C.goldBright : 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = a === 7 ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(ax, 168);
      ctx.quadraticCurveTo((ax + ex) * 0.5, 222 - a * 1.4, ex, 168);
      ctx.stroke();
    }
    ctx.restore();

    // RoPE waves
    drawBox(ctx, 34, 232, 206, 114, { r: 8, fill: C.subBg, stroke: 'rgba(56, 189, 248, 0.28)' });
    drawText(ctx, 'RoPE 旋转位置编码波', 137, 248, { size: 10.0, weight: 'bold', color: C.blue });
    for (var wv = 0; wv < 3; wv++) {
      ctx.save();
      ctx.strokeStyle = wv === 0 ? C.cyanBright : (wv === 1 ? C.blue : C.violetBright);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (var wx = 0; wx <= 180; wx += 4) {
        var freq = (wv + 1) * 0.055;
        var wy = 288 + wv * 18 + Math.sin(wx * freq - tSec * (2.2 + wv * 0.6)) * 7;
        if (wx === 0) ctx.moveTo(47 + wx, wy);
        else ctx.lineTo(47 + wx, wy);
      }
      ctx.stroke();
      ctx.restore();
    }
    drawBox(ctx, 34, 358, 206, 50, { r: 8, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.25)' });
    drawText(ctx, '保留时间前后顺序', 137, 375, { size: 10.0, weight: 'bold', color: C.ivory });
    drawText(ctx, '危机分块高权重直达 Token 18', 137, 394, { size: 9.0, color: C.muted });

    // Alternating arrows between Time <-> Group
    drawArrow(ctx, 256, 220, 272, 220, { color: C.cyanBright, lw: 1.8 });
    drawArrow(ctx, 272, 242, 256, 242, { color: C.emeraldBright, lw: 1.8 });

    // Column 2: Group Self-Attention (13-channel axis, NO RoPE)
    drawBox(ctx, 274, 88, 234, 334, {
      r: 10,
      fill: C.panel,
      stroke: !isLoraPhase ? 'rgba(52, 211, 153, 0.55)' : 'rgba(52, 211, 153, 0.25)',
      lw: !isLoraPhase ? 1.5 : 1.0
    });
    drawText(ctx, '② 跨通道组注意力 (Group Attn)', 391, 108, { size: 11.0, weight: 'bold', color: C.emeraldBright });
    drawBox(ctx, 316, 120, 150, 20, { r: 10, fill: 'rgba(239, 83, 80, 0.14)', stroke: 'rgba(239, 83, 80, 0.50)' });
    drawText(ctx, '无 RoPE · 通道置换等变', 391, 130, { size: 9.2, weight: 'bold', color: C.crimsonBright });

    // 11 Covariate beams feeding 510880 & 510050
    var tgtY1 = 186, tgtY2 = 246;
    drawBox(ctx, 290, tgtY1 - 16, 84, 32, { r: 6, fill: 'rgba(34, 211, 238, 0.18)', stroke: C.cyanBright });
    drawText(ctx, '510880', 332, tgtY1, { size: 10.2, weight: 'bold', color: C.cyanBright, mono: true });
    drawBox(ctx, 290, tgtY2 - 16, 84, 32, { r: 6, fill: 'rgba(247, 183, 49, 0.18)', stroke: C.goldBright });
    drawText(ctx, '510050', 332, tgtY2, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true });

    for (var cv = 0; cv < 11; cv++) {
      var cvY = 152 + cv * 18.5;
      drawBox(ctx, 434, cvY - 6, 58, 12, { r: 3, fill: 'rgba(148, 163, 184, 0.16)', stroke: 'rgba(148, 163, 184, 0.35)', lw: 0.7 });
      ctx.save();
      ctx.strokeStyle = cv % 2 === 0 ? 'rgba(52, 211, 153, 0.55)' : 'rgba(34, 211, 238, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(434, cvY);
      ctx.quadraticCurveTo(404, cvY, 376, cv % 2 === 0 ? tgtY1 : tgtY2);
      ctx.stroke();
      ctx.restore();
      if (cv % 3 === 0) {
        drawPulseDot(ctx, 434, cvY, 376, cv % 2 === 0 ? tgtY1 : tgtY2, tSec * 1.1 + cv * 0.25, C.emeraldBright, 2.4);
      }
    }
    drawText(ctx, '11 路协变量', 463, 360, { size: 9.0, color: C.muted });

    drawBox(ctx, 288, 372, 206, 36, { r: 8, fill: C.pillBg, stroke: 'rgba(52, 211, 153, 0.28)' });
    drawText(ctx, 'iVIX / 成交量 / 期限跨标的信息融合', 391, 390, { size: 9.5, color: C.emeraldBright });

    // Arrow Group -> LoRA + FFN
    drawArrow(ctx, 510, 220, 526, 220, { color: C.goldBright, lw: 1.8 });

    // Column 3: LoRA r=8 Bypass + FFN
    var loraGlow = isLoraPhase ? 0.55 + 0.40 * Math.sin(tSec * 4.0) : 0.35;
    drawBox(ctx, 528, 88, 232, 198, {
      r: 10,
      fill: C.panel,
      stroke: isLoraPhase ? ('rgba(247, 183, 49, ' + loraGlow.toFixed(2) + ')') : 'rgba(247, 183, 49, 0.35)',
      lw: isLoraPhase ? 1.8 : 1.1,
      shadow: isLoraPhase ? 'rgba(247, 183, 49, 0.25)' : null
    });
    drawText(ctx, '③ LoRA r=8 低秩微调旁路', 644, 108, { size: 11.0, weight: 'bold', color: C.goldBright });

    // Frozen W_0
    drawBox(ctx, 544, 126, 200, 32, { r: 6, fill: 'rgba(56, 189, 248, 0.12)', stroke: 'rgba(125, 211, 252, 0.42)' });
    drawText(ctx, '🔒 W₀ (768×768) 主干冻结', 644, 142, { size: 9.8, weight: 'bold', color: C.blue });

    // Trainable A -> r=8 -> B
    drawBox(ctx, 544, 174, 54, 30, { r: 6, fill: 'rgba(247, 183, 49, 0.16)', stroke: C.gold });
    drawText(ctx, 'A (768→8)', 571, 189, { size: 8.8, weight: 'bold', color: C.goldBright, mono: true });

    drawBox(ctx, 616, 174, 48, 30, { r: 15, fill: 'rgba(247, 183, 49, 0.28)', stroke: C.goldBright, lw: 1.5 });
    drawText(ctx, 'r=8', 640, 189, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true });

    drawBox(ctx, 682, 174, 62, 30, { r: 6, fill: 'rgba(247, 183, 49, 0.16)', stroke: C.gold });
    drawText(ctx, 'B (8→768)', 713, 189, { size: 8.8, weight: 'bold', color: C.goldBright, mono: true });

    drawArrow(ctx, 599, 189, 615, 189, { color: C.goldBright, lw: 1.4, head: 4 });
    drawArrow(ctx, 665, 189, 681, 189, { color: C.goldBright, lw: 1.4, head: 4 });
    drawPulseDot(ctx, 599, 189, 615, 189, tSec * 1.6, C.goldBright, 2.3);
    drawPulseDot(ctx, 665, 189, 681, 189, tSec * 1.6 + 0.5, C.goldBright, 2.3);

    // LoRA Exact Parameter Stats
    drawBox(ctx, 544, 218, 200, 56, { r: 8, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.45)' });
    drawText(ctx, '48 对低秩矩阵 · 589,824 参数', 644, 236, { size: 10.0, weight: 'bold', color: C.goldBright, mono: true });
    drawText(ctx, '可训练占比 < 0.5% · 严防小样本过拟合', 644, 256, { size: 9.0, color: C.emeraldBright });

    // Bottom Sub-card: FFN
    drawBox(ctx, 528, 296, 232, 126, { r: 10, fill: C.panel, stroke: 'rgba(167, 139, 250, 0.35)' });
    drawText(ctx, '④ 前馈网络 FFN + 残差跳连', 644, 316, { size: 10.5, weight: 'bold', color: C.violetBright });
    drawBox(ctx, 544, 332, 200, 34, { r: 7, fill: C.pillBg, stroke: 'rgba(167, 139, 250, 0.38)' });
    drawMathSafe(ctx, '768 \\to 3072\\text{ (ReLU)} \\to 768 + x', 644, 349, {
      size: 9.6, color: C.violetBright, align: 'center', baseline: 'middle'
    });
    drawText(ctx, '输出精炼隐状态张量 (13×18×768)', 644, 392, { size: 9.5, color: C.slate });

    ctx.restore();
  }

  // =========================================================================
  // ACT 4: p in [0.66, 0.84) — Slice h_18 -> Head -> 21x16 + Pinball + sinh
  // =========================================================================
  function drawAct4(ctx, p, tSec, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;

    var localP = seg(p, 0.66, 0.84);
    var matReveal = easeOutCubic(seg(localP, 0.08, 0.55));
    var lossReveal = easeOutCubic(seg(localP, 0.28, 0.78));

    // Left Column: Slice Token 18 -> Output Residual Head -> sinh inverse scaling
    drawBox(ctx, 20, 52, 204, 90, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.45)' });
    drawText(ctx, '仅切片第 18 号词元 h₁₈', 122, 72, { size: 10.8, weight: 'bold', color: C.goldBright });
    drawBox(ctx, 34, 88, 176, 40, { r: 7, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.35)' });
    drawText(ctx, 'h₁₈ ∈ ℝ⁷⁶⁸ (未来考卷位)', 122, 108, { size: 9.8, color: C.ivory, mono: true });

    drawArrow(ctx, 122, 144, 122, 162, { color: C.cyanBright, lw: 1.8 });

    drawBox(ctx, 20, 164, 204, 140, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.38)' });
    drawText(ctx, '输出残差头 (Output Head)', 122, 184, { size: 10.6, weight: 'bold', color: C.cyanBright });
    drawBox(ctx, 34, 200, 176, 36, { r: 7, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.32)' });
    drawMathSafe(ctx, '768 \\to 3072 \\to 336', 122, 218, { size: 10.5, color: C.cyanBright, align: 'center', baseline: 'middle' });
    drawText(ctx, '+ Residual Skip 直连', 122, 252, { size: 9.5, weight: 'bold', color: C.emeraldBright });
    drawText(ctx, '336 = 21 分位点 × 16 未来步', 122, 276, { size: 9.4, color: C.slate, mono: true });

    drawArrow(ctx, 122, 306, 122, 324, { color: C.emeraldBright, lw: 1.8 });

    drawBox(ctx, 20, 326, 204, 96, { r: 10, fill: C.panel, stroke: 'rgba(52, 211, 153, 0.42)' });
    drawText(ctx, '双曲正弦逆标准化还原', 122, 346, { size: 10.6, weight: 'bold', color: C.emeraldBright });
    drawBox(ctx, 34, 362, 176, 44, { r: 7, fill: C.pillBg, stroke: 'rgba(52, 211, 153, 0.32)' });
    drawMathSafe(ctx, '\\sinh(\\cdot)\\cdot s_c + \\mu_c', 122, 384, {
      size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
    });

    // Center Column: Parallel 21 x 16 Quantile Matrix
    drawBox(ctx, 238, 52, 286, 370, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.35)', alpha: matReveal });
    drawText(ctx, '并行 21 分位点 × 16 步预测矩阵', 381, 72, { size: 11.0, weight: 'bold', color: C.cyanBright, alpha: matReveal });

    var gx = 282, gy = 98, cw = 13.8, ch = 12.6;
    var step5Col = 4; // 0-indexed Step 5
    for (var qi = 0; qi < 21; qi++) {
      var isMed = (qi === 10);
      var isTop = (qi === 19);
      for (var si = 0; si < 16; si++) {
        var shimmer = 0.08 * Math.sin(tSec * 3.0 + qi * 0.4 + si * 0.5);
        var isS5 = (si === step5Col);
        var cellCol = isMed ? C.goldBright : (isTop ? C.crimsonBright : (isS5 ? C.cyanBright : C.blue));
        var baseA = isMed ? 0.85 : (isS5 ? 0.65 : 0.25 + 0.35 * (1 - Math.abs(qi - 10) / 10));
        ctx.fillStyle = cellCol;
        ctx.globalAlpha = alpha * matReveal * clamp01(baseA + shimmer);
        ctx.fillRect(gx + si * cw, gy + qi * ch, cw - 2.2, ch - 2.2);
      }
    }
    ctx.globalAlpha = alpha * matReveal;

    // Step 5 highlight frame
    var s5x = gx + step5Col * cw - 1.5;
    drawBox(ctx, s5x, gy - 3, cw + 1, 21 * ch + 4, {
      r: 3, fill: 'rgba(247, 183, 49, 0.08)', stroke: C.goldBright, lw: 1.5
    });
    drawText(ctx, 'Step 5', s5x + cw * 0.5, gy - 11, { size: 8.8, weight: 'bold', color: C.goldBright, mono: true });

    // Quantile row labels
    drawText(ctx, 'τ=0.95', 276, gy + 19 * ch + 5, { size: 8.2, color: C.crimsonBright, align: 'right', mono: true });
    drawText(ctx, 'τ=0.50', 276, gy + 10 * ch + 5, { size: 8.5, weight: 'bold', color: C.goldBright, align: 'right', mono: true });
    drawText(ctx, 'τ=0.05', 276, gy + 1 * ch + 5, { size: 8.2, color: C.cyan, align: 'right', mono: true });
    drawText(ctx, '16 未来步 (Step 1 .. Step 16)', gx + 8 * cw, gy + 21 * ch + 14, { size: 9.2, color: C.muted });

    drawBox(ctx, 254, 384, 254, 28, { r: 7, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.42)' });
    drawText(ctx, '第 5 步 = 严格 t+1..t+5 纯未来窗口', 381, 398, { size: 9.8, weight: 'bold', color: C.goldBright });

    // Right Column: Mini Pinball Loss Asymmetric V-Curve
    drawBox(ctx, 538, 52, 222, 370, { r: 10, fill: C.panel, stroke: 'rgba(239, 83, 80, 0.35)', alpha: lossReveal });
    drawText(ctx, '非对称 Pinball 分位损失', 649, 72, { size: 11.0, weight: 'bold', color: C.crimsonBright, alpha: lossReveal });

    var px0 = 556, py0 = 96, pw0 = 186, ph0 = 152;
    drawBox(ctx, px0, py0, pw0, ph0, { r: 8, fill: C.subBg, stroke: C.border, alpha: lossReveal });

    var originX = px0 + pw0 * 0.5;
    var originY = py0 + ph0 - 24;
    // Axes
    ctx.save();
    ctx.globalAlpha = alpha * lossReveal;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(px0 + 14, originY); ctx.lineTo(px0 + pw0 - 14, originY);
    ctx.moveTo(originX, py0 + 14); ctx.lineTo(originX, originY + 8);
    ctx.stroke();

    // tau = 0.50 symmetric V (cyan dashed)
    ctx.strokeStyle = C.cyanBright;
    ctx.lineWidth = 1.7;
    setDash(ctx, [4, 3]);
    ctx.beginPath();
    ctx.moveTo(originX - 72, originY - 46);
    ctx.lineTo(originX, originY);
    ctx.lineTo(originX + 72, originY - 46);
    ctx.stroke();
    setDash(ctx, []);

    // tau = 0.95 asymmetric V (crimson solid)
    ctx.strokeStyle = C.crimsonBright;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(originX - 72, originY - 6);
    ctx.lineTo(originX, originY);
    ctx.lineTo(originX + 72, originY - 88);
    ctx.stroke();
    ctx.restore();

    drawText(ctx, 'τ=0.95 (右斜率 +0.95)', px0 + pw0 - 12, py0 + 22, { size: 8.8, weight: 'bold', color: C.crimsonBright, align: 'right', alpha: lossReveal });
    drawText(ctx, 'τ=0.50 (对称 ±0.50)', px0 + 12, py0 + 38, { size: 8.8, color: C.cyanBright, align: 'left', alpha: lossReveal });
    drawText(ctx, 'u = y - q̂_τ', originX, originY + 14, { size: 8.8, color: C.muted, mono: true, alpha: lossReveal });

    drawBox(ctx, 554, 264, 190, 144, { r: 8, fill: C.pillBg, stroke: 'rgba(239, 83, 80, 0.30)', alpha: lossReveal });
    drawText(ctx, '2|(y - q̂_τ)(I{y ≤ q̂_τ} - τ)|', 649, 290, {
      size: 9.8, weight: 'bold', color: C.ivory, mono: true, alpha: lossReveal
    });
    drawText(ctx, 'τ=0.95 对低估惩罚 19×', 649, 326, { size: 10.2, weight: 'bold', color: C.crimsonBright, alpha: lossReveal });
    drawText(ctx, '无需高斯假设即可刻画', 649, 352, { size: 9.4, color: C.slate, alpha: lossReveal });
    drawText(ctx, '厚尾波动率的不对称右尾', 649, 370, { size: 9.4, color: C.slate, alpha: lossReveal });

    ctx.restore();
  }

  // =========================================================================
  // ACT 5: p in [0.84, 1.00] — Step 5 Median -> exp -> [0.1%, 50%] -> FHS
  // =========================================================================
  function drawAct5(ctx, p, tSec, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;

    var localP = seg(p, 0.84, 1.00);
    var step1A = easeOutCubic(seg(localP, 0.00, 0.35));
    var step2A = easeOutCubic(seg(localP, 0.25, 0.65));
    var step3A = easeOutCubic(seg(localP, 0.50, 0.92));

    // Row 1: Step 5 Median Extraction (two target ETFs)
    drawBox(ctx, 20, 52, 740, 96, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.38)', alpha: step1A });
    drawText(ctx, '① 纯未来第 5 步中位数提取 (Step 5 · τ = 0.50)', 390, 72, {
      size: 11.2, weight: 'bold', color: C.goldBright, alpha: step1A
    });

    drawBox(ctx, 44, 88, 320, 46, { r: 8, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.45)', alpha: step1A });
    drawText(ctx, '510880 红利 ETF', 120, 111, { size: 10.6, weight: 'bold', color: C.cyanBright, alpha: step1A });
    drawMathSafe(ctx, 'q_{0.5} = -3.50', 278, 111, { size: 11.5, color: C.ivory, align: 'center', baseline: 'middle' });

    drawBox(ctx, 416, 88, 320, 46, { r: 8, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.45)', alpha: step1A });
    drawText(ctx, '510050 上证50 ETF', 496, 111, { size: 10.6, weight: 'bold', color: C.goldBright, alpha: step1A });
    drawMathSafe(ctx, 'q_{0.5} = -3.37', 654, 111, { size: 11.5, color: C.ivory, align: 'center', baseline: 'middle' });

    // Arrows down to exp(.) + guardrails
    drawArrow(ctx, 204, 150, 204, 170, { color: C.cyanBright, lw: 1.8 });
    drawArrow(ctx, 576, 150, 576, 170, { color: C.goldBright, lw: 1.8 });

    // Row 2: exp(.) + [0.1%, 50.0%] Guardrails
    drawBox(ctx, 20, 172, 740, 128, { r: 10, fill: C.panel, stroke: 'rgba(52, 211, 153, 0.38)', alpha: step2A });
    drawText(ctx, '② exp(·) 指数还原  +  [0.1%, 50.0%] 物理截断护栏', 390, 192, {
      size: 11.2, weight: 'bold', color: C.emeraldBright, alpha: step2A
    });

    // Gauge bar
    var gx = 76, gy = 236, gw = 628, gh = 16;
    drawBox(ctx, gx, gy, gw, gh, { r: 8, fill: C.panelAlt, stroke: C.border, alpha: step2A });
    // Clamp danger zones on both ends
    ctx.save();
    ctx.globalAlpha = alpha * step2A;
    ctx.fillStyle = 'rgba(239, 83, 80, 0.45)';
    ctx.fillRect(gx + 2, gy + 2, 26, gh - 4);
    ctx.fillRect(gx + gw - 28, gy + 2, 26, gh - 4);
    // Safe zone fill
    ctx.fillStyle = 'rgba(52, 211, 153, 0.20)';
    ctx.fillRect(gx + 28, gy + 2, gw - 56, gh - 4);
    ctx.restore();

    drawText(ctx, '下限 0.1%', gx + 14, gy + 28, { size: 9.2, weight: 'bold', color: C.crimsonBright, alpha: step2A });
    drawText(ctx, '上限 50.0%', gx + gw - 14, gy + 28, { size: 9.2, weight: 'bold', color: C.crimsonBright, alpha: step2A });

    // Markers for 3.02% and 3.44%
    var x880 = gx + 120;
    var x050 = gx + 230;
    drawBox(ctx, x880 - 66, gy - 26, 132, 22, { r: 11, fill: C.pillBg, stroke: C.cyanBright, alpha: step2A });
    drawText(ctx, 'exp(-3.50) = 3.02%', x880, gy - 15, { size: 9.6, weight: 'bold', color: C.cyanBright, mono: true, alpha: step2A });
    drawBox(ctx, x050 - 66, gy + 22, 132, 22, { r: 11, fill: C.pillBg, stroke: C.goldBright, alpha: step2A });
    drawText(ctx, 'exp(-3.37) = 3.44%', x050, gy + 33, { size: 9.6, weight: 'bold', color: C.goldBright, mono: true, alpha: step2A });

    ctx.save();
    ctx.globalAlpha = alpha * step2A;
    ctx.fillStyle = C.cyanBright;
    ctx.beginPath(); ctx.arc(x880, gy + 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.goldBright;
    ctx.beginPath(); ctx.arc(x050, gy + 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Arrows down to Handoff Badges
    drawArrow(ctx, 204, 302, 204, 322, { color: C.cyanBright, lw: 2.0 });
    drawArrow(ctx, 576, 302, 576, 322, { color: C.goldBright, lw: 2.0 });

    // Row 3: Handoff Badges to Paired FHS
    var glow = 0.5 + 0.5 * Math.sin(tSec * 3.6);
    drawBox(ctx, 20, 324, 356, 96, {
      r: 10,
      fill: 'rgba(34, 211, 238, 0.12)',
      stroke: 'rgba(103, 232, 249, ' + (0.55 + 0.35 * glow).toFixed(2) + ')',
      lw: 1.6,
      shadow: 'rgba(34, 211, 238, 0.28)',
      alpha: step3A
    });
    drawText(ctx, '510880 交棒配对 FHS 引擎', 198, 348, { size: 11.2, weight: 'bold', color: C.cyanBright, alpha: step3A });
    drawBox(ctx, 48, 366, 300, 36, { r: 8, fill: C.pillBg, stroke: C.cyan, alpha: step3A });
    drawText(ctx, 'σ̂₅₁₀₈₈₀ = 3.02%  →  300 联合情景尺度缩放', 198, 384, { size: 10.2, weight: 'bold', color: C.ivory, alpha: step3A });

    drawBox(ctx, 404, 324, 356, 96, {
      r: 10,
      fill: 'rgba(247, 183, 49, 0.12)',
      stroke: 'rgba(253, 230, 138, ' + (0.55 + 0.35 * glow).toFixed(2) + ')',
      lw: 1.6,
      shadow: 'rgba(247, 183, 49, 0.28)',
      alpha: step3A
    });
    drawText(ctx, '510050 交棒配对 FHS 引擎', 582, 348, { size: 11.2, weight: 'bold', color: C.goldBright, alpha: step3A });
    drawBox(ctx, 432, 366, 300, 36, { r: 8, fill: C.pillBg, stroke: C.gold, alpha: step3A });
    drawText(ctx, 'σ̂₅₁₀₀₅₀ = 3.44%  →  300 联合情景尺度缩放', 582, 384, { size: 10.2, weight: 'bold', color: C.ivory, alpha: step3A });

    // Ambient live handoff pulses
    drawPulseDot(ctx, 204, 302, 204, 324, tSec * 1.3, C.cyanBright, 3.0);
    drawPulseDot(ctx, 576, 302, 576, 324, tSec * 1.3 + 0.5, C.goldBright, 3.0);

    ctx.restore();
  }

  root.SCENE_STUDIO['w-chronos2-token-pipeline'] = function (el) {
    if (!el) return null;
    if (typeof root.createStudioStage !== 'function') return null;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
        C = isLightMode() ? LIGHT_PALETTE : DARK_PALETTE;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subTxt = SUBTITLES[0].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subTxt = SUBTITLES[si].text;
              break;
            }
          }
          if (p >= 1.0) subTxt = SUBTITLES[SUBTITLES.length - 1].text;
          st.setSubtitle(subTxt);
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle studio grid
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gx = 40; gx < WORLD_W; gx += 40) {
          ctx.beginPath(); ctx.moveTo(gx, 44); ctx.lineTo(gx, WORLD_H - 12); ctx.stroke();
        }
        for (var gy = 60; gy < WORLD_H; gy += 40) {
          ctx.beginPath(); ctx.moveTo(16, gy); ctx.lineTo(WORLD_W - 16, gy); ctx.stroke();
        }
        ctx.restore();

        // Top 6-Step Progress Stepper
        drawStepper(ctx, p, tSec);

        // 5 Smooth Visual Acts
        var a1 = fadeWindow(p, 0.00, 0.21, 0.025);
        var a2 = fadeWindow(p, 0.19, 0.45, 0.025);
        var a3 = fadeWindow(p, 0.43, 0.67, 0.025);
        var a4 = fadeWindow(p, 0.65, 0.85, 0.025);
        var a5 = fadeWindow(p, 0.83, 1.05, 0.025);

        if (a1 > 0.02) drawAct1(ctx, p, tSec, a1);
        if (a2 > 0.02) drawAct2(ctx, p, tSec, a2);
        if (a3 > 0.02) drawAct3(ctx, p, tSec, a3);
        if (a4 > 0.02) drawAct4(ctx, p, tSec, a4);
        if (a5 > 0.02) drawAct5(ctx, p, tSec, a5);

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
