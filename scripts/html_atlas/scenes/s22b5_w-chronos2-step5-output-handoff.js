/**
 * Scene 22b5 (#w-chronos2-step5-output-handoff): Step 5 — Slice h18, Output Head, sinh Inverse Scaling & FHS Handoff
 * Studio Stage (12.0s, 780x440)
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step5-output-handoff']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 12.0;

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

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.34,
      text: '第 5.1 步：仅切片第 $18$ 号考卷词元 $h_{18}\\in\\mathbb{R}^{768}$，经输出残差头（$768\\to 3072\\text{ (ReLU)}\\to 336+\\text{Skip}$）并行吐出 $21\\times 16$ 标准化分位矩阵。'
    },
    {
      p0: 0.34,
      p1: 0.68,
      text: '第 5.2 步：利用第 1 步保存的 $(\\mu_c, s_c)$ 执行严格单调逆缩放 $\\sinh(\\cdot)\\cdot s_c+\\mu_c$，并抽取纯未来第 $5$ 步中位数 $q_{0.5}=-3.50,-3.37$。'
    },
    {
      p0: 0.68,
      p1: 1.01,
      text: '第 5.3 步：经 $\\exp(\\cdot)$ 还原为 $3.02\\%$ 与 $3.44\\%$，通过 $[0.1\\%,50.0\\%]$ 安全截断护栏后，直接交棒配对 $\\text{FHS}$ 引擎缩放 $300$ 个联合情景。'
    }
  ];

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }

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
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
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
    ctx.arc(px, py, r || 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeader(ctx, tSec) {
    var pulse = 0.5 + 0.5 * Math.sin(tSec * 3.0);
    drawBox(ctx, 18, 10, 744, 30, { r: 8, fill: C.pillBg, stroke: 'rgba(52, 211, 153, 0.38)' });
    drawBox(ctx, 26, 14, 96, 22, {
      r: 11,
      fill: 'rgba(52, 211, 153, 0.16)',
      stroke: 'rgba(110, 231, 183, ' + (0.55 + 0.35 * pulse).toFixed(2) + ')'
    });
    drawText(ctx, 'STEP 5 / 5', 74, 25, { size: 10.0, weight: 'bold', color: C.emeraldBright, mono: true });
    drawText(ctx, '切片 h₁₈ · 输出残差头 · sinh 逆还原 · exp 护栏交棒 FHS', 355, 25, {
      size: 10.8, weight: 'bold', color: C.ivory
    });
    drawBox(ctx, 588, 14, 118, 22, { r: 11, fill: 'rgba(247, 183, 49, 0.14)', stroke: 'rgba(247, 183, 49, 0.45)' });
    drawText(ctx, '3.02% / 3.44%', 647, 25, { size: 9.4, weight: 'bold', color: C.goldBright, mono: true });
  }

  function drawScene(ctx, p, tSec) {
    var headP = easeOutCubic(seg(p, 0.02, 0.36));
    var matP = easeOutCubic(seg(p, 0.22, 0.58));
    var invP = easeOutCubic(seg(p, 0.46, 0.78));
    var handP = easeOutCubic(seg(p, 0.68, 0.96));
    var headFrameA = Math.max(0.45, headP);
    var matFrameA = Math.max(0.45, matP);
    var invFrameA = Math.max(0.45, invP);
    var handFrameA = Math.max(0.45, handP);

    // =========================================================================
    // LEFT COLUMN: Slice h18 -> Output Residual Head -> sinh Inverse Scaling
    // =========================================================================
    drawBox(ctx, 18, 48, 210, 88, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.45)', alpha: headFrameA });
    drawText(ctx, '① 仅切片第 18 号词元 h₁₈', 123, 68, { size: 10.6, weight: 'bold', color: C.goldBright, alpha: headFrameA });
    drawBox(ctx, 32, 84, 182, 38, { r: 7, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.35)', alpha: headP });
    drawText(ctx, 'h₁₈ ∈ ℝ⁷⁶⁸ (未来考卷位)', 123, 103, { size: 9.6, color: C.ivory, mono: true, alpha: headP });

    drawArrow(ctx, 123, 138, 123, 158, { color: C.cyanBright, lw: 1.8, alpha: headP });
    if (headP > 0.2) drawPulseDot(ctx, 123, 138, 123, 158, tSec * 1.2, C.cyanBright, 2.5);

    drawBox(ctx, 18, 160, 210, 140, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.40)', alpha: headFrameA });
    drawText(ctx, '② 输出残差头 (Output Head)', 123, 179, { size: 10.4, weight: 'bold', color: C.cyanBright, alpha: headFrameA });
    drawBox(ctx, 32, 195, 182, 38, { r: 7, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.32)', alpha: headP });
    drawMathSafe(ctx, '768 \\to 3072\\text{ (ReLU)} \\to 336', 123, 214, {
      size: 9.6, color: C.cyanBright, align: 'center', baseline: 'middle', alpha: headP
    });
    drawText(ctx, '+ Residual Skip 直连', 123, 250, { size: 9.4, weight: 'bold', color: C.emeraldBright, alpha: headP });
    drawText(ctx, '336 = 21 分位点 × 16 未来步', 123, 274, { size: 9.2, color: C.slate, mono: true, alpha: headP });

    drawArrow(ctx, 123, 302, 123, 322, { color: C.emeraldBright, lw: 1.8, alpha: invP });
    if (invP > 0.2) drawPulseDot(ctx, 123, 302, 123, 322, tSec * 1.2, C.emeraldBright, 2.5);

    drawBox(ctx, 18, 324, 210, 104, { r: 10, fill: C.panel, stroke: 'rgba(52, 211, 153, 0.45)', alpha: invFrameA });
    drawText(ctx, '③ 严格单调逆标准化还原', 123, 344, { size: 10.4, weight: 'bold', color: C.emeraldBright, alpha: invFrameA });
    drawBox(ctx, 32, 360, 182, 40, { r: 7, fill: C.pillBg, stroke: 'rgba(52, 211, 153, 0.35)', alpha: invP });
    drawMathSafe(ctx, '\\sinh(\\cdot)\\cdot s_c + \\mu_c', 123, 380, {
      size: 11.0, color: C.emeraldBright, align: 'center', baseline: 'middle', alpha: invP
    });
    drawText(ctx, '复用第 1 步保存的 (μ_c, s_c)', 123, 412, { size: 8.6, color: C.muted, mono: true, alpha: invP });

    // =========================================================================
    // CENTER COLUMN: Parallel 21 x 16 Quantile Matrix
    // =========================================================================
    drawBox(ctx, 240, 48, 256, 380, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.35)', alpha: matFrameA });
    drawText(ctx, '并行 21×16 分位预测矩阵', 368, 66, { size: 10.6, weight: 'bold', color: C.cyanBright, alpha: matFrameA });

    var gx = 286, gy = 98, cw = 12.2, ch = 12.4;
    var step5Col = 4; // 0-indexed Step 5
    for (var qi = 0; qi < 21; qi++) {
      var isMed = (qi === 10);
      var isTop = (qi === 19);
      for (var si = 0; si < 16; si++) {
        var shimmer = 0.08 * Math.sin(tSec * 2.8 + qi * 0.4 + si * 0.5);
        var isS5 = (si === step5Col);
        var cellCol = isMed ? C.goldBright : (isTop ? C.crimsonBright : (isS5 ? C.cyanBright : C.blue));
        var baseA = isMed ? 0.88 : (isS5 ? 0.65 : 0.25 + 0.35 * (1 - Math.abs(qi - 10) / 10));
        ctx.fillStyle = cellCol;
        ctx.globalAlpha = matP * clamp01(baseA + shimmer);
        ctx.fillRect(gx + si * cw, gy + qi * ch, cw - 2.0, ch - 2.0);
      }
    }
    ctx.globalAlpha = 1;

    // Step 5 highlight column
    var s5x = gx + step5Col * cw - 1.5;
    drawBox(ctx, s5x, gy - 3, cw + 1, 21 * ch + 4, {
      r: 3, fill: 'rgba(247, 183, 49, 0.08)', stroke: C.goldBright, lw: 1.5, alpha: matP
    });
    drawText(ctx, 'Step 5', s5x + cw * 0.5, gy - 12, { size: 8.8, weight: 'bold', color: C.goldBright, mono: true, alpha: matP });

    drawText(ctx, 'τ=0.95', 280, gy + 19 * ch + 5, { size: 8.2, color: C.crimsonBright, align: 'right', mono: true, alpha: matP });
    drawText(ctx, 'τ=0.50', 280, gy + 10 * ch + 5, { size: 8.4, weight: 'bold', color: C.goldBright, align: 'right', mono: true, alpha: matP });
    drawText(ctx, 'τ=0.05', 280, gy + 1 * ch + 5, { size: 8.2, color: C.cyan, align: 'right', mono: true, alpha: matP });
    drawText(ctx, '16 未来步 (Step 1 .. Step 16)', gx + 8 * cw, gy + 21 * ch + 14, { size: 8.8, color: C.muted, alpha: matP });

    drawBox(ctx, 254, 382, 228, 34, { r: 7, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.42)', alpha: matP });
    drawText(ctx, '第 5 步 = 严格 t+1..t+5 纯未来窗口', 368, 399, { size: 9.4, weight: 'bold', color: C.goldBright, alpha: matP });

    // =========================================================================
    // RIGHT COLUMN: Step 5 Median -> exp(.) -> [0.1%, 50.0%] -> FHS Handoff
    // =========================================================================
    // 1. Step 5 Median Extraction
    drawBox(ctx, 508, 48, 254, 108, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.42)', alpha: invFrameA });
    drawText(ctx, '④ 纯未来第 5 步中位数提取', 635, 66, { size: 10.4, weight: 'bold', color: C.goldBright, alpha: invFrameA });

    drawBox(ctx, 520, 82, 230, 28, { r: 6, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.45)', alpha: invP });
    drawText(ctx, '510880', 556, 96, { size: 9.6, weight: 'bold', color: C.cyanBright, mono: true, alpha: invP });
    drawText(ctx, 'q₀.₅ = -3.50', 666, 96, { size: 9.8, weight: 'bold', color: C.ivory, mono: true, alpha: invP });

    drawBox(ctx, 520, 116, 230, 28, { r: 6, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.45)', alpha: invP });
    drawText(ctx, '510050', 556, 130, { size: 9.6, weight: 'bold', color: C.goldBright, mono: true, alpha: invP });
    drawText(ctx, 'q₀.₅ = -3.37', 666, 130, { size: 9.8, weight: 'bold', color: C.ivory, mono: true, alpha: invP });

    drawArrow(ctx, 635, 158, 635, 174, { color: C.emeraldBright, lw: 1.8, alpha: handP });

    // 2. exp(.) + [0.1%, 50.0%] Safety Rail
    drawBox(ctx, 508, 176, 254, 128, { r: 10, fill: C.panel, stroke: 'rgba(52, 211, 153, 0.42)', alpha: handFrameA });
    drawText(ctx, '⑤ exp(·) 还原 + [0.1%, 50.0%] 护栏', 635, 194, { size: 10.2, weight: 'bold', color: C.emeraldBright, alpha: handFrameA });

    var rx = 524, ry = 236, rw = 222, rh = 14;
    drawBox(ctx, rx, ry, rw, rh, { r: 7, fill: C.panelAlt, stroke: C.border, alpha: handP });
    ctx.save();
    ctx.globalAlpha *= handP;
    ctx.fillStyle = 'rgba(239, 83, 80, 0.48)';
    ctx.fillRect(rx + 2, ry + 2, 18, rh - 4);
    ctx.fillRect(rx + rw - 20, ry + 2, 18, rh - 4);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.fillRect(rx + 20, ry + 2, rw - 40, rh - 4);
    ctx.restore();

    drawText(ctx, '0.1%', rx + 12, ry + 24, { size: 8.4, weight: 'bold', color: C.crimsonBright, mono: true, alpha: handP });
    drawText(ctx, '50.0%', rx + rw - 14, ry + 24, { size: 8.4, weight: 'bold', color: C.crimsonBright, mono: true, alpha: handP });

    var x880 = rx + 58;
    var x050 = rx + 106;
    drawBox(ctx, x880 - 44, ry - 24, 88, 18, { r: 9, fill: C.pillBg, stroke: C.cyanBright, alpha: handP });
    drawText(ctx, 'exp = 3.02%', x880, ry - 15, { size: 8.6, weight: 'bold', color: C.cyanBright, mono: true, alpha: handP });
    drawBox(ctx, x050 - 20, ry + 22, 88, 18, { r: 9, fill: C.pillBg, stroke: C.goldBright, alpha: handP });
    drawText(ctx, 'exp = 3.44%', x050 + 24, ry + 31, { size: 8.6, weight: 'bold', color: C.goldBright, mono: true, alpha: handP });

    ctx.save();
    ctx.globalAlpha *= handP;
    ctx.fillStyle = C.cyanBright;
    ctx.beginPath(); ctx.arc(x880, ry + 7, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.goldBright;
    ctx.beginPath(); ctx.arc(x050, ry + 7, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawArrow(ctx, 635, 306, 635, 322, { color: C.cyanBright, lw: 1.8, alpha: handP });
    if (handP > 0.2) drawPulseDot(ctx, 635, 306, 635, 322, tSec * 1.4, C.cyanBright, 2.6);

    // 3. Handoff Badges to Paired FHS
    var glow = 0.5 + 0.5 * Math.sin(tSec * 3.6);
    drawBox(ctx, 494, 324, 272, 104, {
      r: 10,
      fill: 'rgba(34, 211, 238, 0.12)',
      stroke: 'rgba(103, 232, 249, ' + (0.50 + 0.35 * glow).toFixed(2) + ')',
      lw: 1.6,
      shadow: 'rgba(34, 211, 238, 0.25)',
      alpha: handFrameA
    });
    drawText(ctx, '因子 1（仅波动率大小 σ̂）→ 交棒 FHS × 因子 2（方向/厚尾/联动 z）', 630, 344, { size: 8.2, weight: 'bold', color: C.cyanBright, alpha: handFrameA });
    drawBox(ctx, 522, 360, 226, 24, { r: 6, fill: C.pillBg, stroke: C.cyan, alpha: handP });
    drawText(ctx, 'σ̂₅₁₀₈₈₀ = 3.02%  →  300 情景缩放', 635, 372, { size: 9.2, weight: 'bold', color: C.ivory, alpha: handP });
    drawBox(ctx, 522, 390, 226, 24, { r: 6, fill: C.pillBg, stroke: C.gold, alpha: handP });
    drawText(ctx, 'σ̂₅₁₀₀₅₀ = 3.44%  →  300 情景缩放', 635, 402, { size: 9.2, weight: 'bold', color: C.ivory, alpha: handP });
  }

  root.SCENE_STUDIO['w-chronos2-step5-output-handoff'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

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

        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gx = 40; gx < WORLD_W; gx += 40) {
          ctx.beginPath(); ctx.moveTo(gx, 46); ctx.lineTo(gx, WORLD_H - 10); ctx.stroke();
        }
        for (var gy = 60; gy < WORLD_H; gy += 40) {
          ctx.beginPath(); ctx.moveTo(16, gy); ctx.lineTo(WORLD_W - 16, gy); ctx.stroke();
        }
        ctx.restore();

        drawHeader(ctx, tSec);
        drawScene(ctx, p, tSec);

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
