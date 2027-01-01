/**
 * Scene 22b5 (#w-chronos2-step5-output-handoff): Step 5 — Slice h18, Output Head, sinh Inverse Scaling & FHS Handoff
 * Section 2.2.3 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Slice Token 18 h_{c,18} -> Output Residual Head (768 -> 3072 -> 336) -> 21x16 matrix.
 * Act 2 (p = 0.340..0.680): Monotonic inverse scaling sinh(q_tilde)*s_c + mu_c -> Step 5 median q_{0.5} = -3.50, -3.37.
 * Act 3 (p = 0.680..1.010): exp(.) -> 3.02%, 3.44% through [0.1%, 50.0%] guardrail -> handoff Factor 1 to Paired FHS.
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step5-output-handoff']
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
    grid: 'rgba(148,163,184,0.08)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    blue: '#38bdf8',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    ivory: '#f8fafc',
    slate: '#cbd5e1',
    muted: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '仅切片第 $18$ 号未来词元隐向量 $h_{c,18}\\in\\mathbb{R}^{768}$，经输出残差头（$768\\to 3072\\text{ (ReLU)}\\to 336+\\text{Skip}$）一次性并行输出 $21\\times 16$ 归一化分位矩阵 $\\tilde{q}_{c,\\tau,h}$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '复用第 $1$ 步保存的 $(\\mu_c, s_c)$ 执行严格单调逆缩放 $q_{c,\\tau,h}=\\sinh(\\tilde{q}_{c,\\tau,h})\\cdot s_c+\\mu_c$，切片第 $5$ 步与 $\\tau=0.50$ 得到对数波动率中位数 $-3.50$ 与 $-3.37$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '经 $\\exp(\\cdot)$ 还原为 $3.02\\%$ 与 $3.44\\%$ 并通过 $[0.1\\%,50.0\\%]$ 截断护栏，最终向配对 $\\text{FHS}$ 交付第一因子 $(\\hat{\\sigma}_{\\text{spot}},\\hat{\\sigma}_{50})=(3.02\\%,3.44\\%)$，随后与第二因子相乘合成。'
    }
  ];

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }

  function fillRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 6, w * 0.5, h * 0.5);
    if (w <= 0.5 || h <= 0.5) return;
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
    ctx.save();
    ctx.globalAlpha *= a;
    roundRectPath(ctx, x, y, w, h, 8);
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    if (borderCol) {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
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

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    drawText(ctx, expr.replace(/[$\\{}]/g, ''), x, y, opts);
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

  function drawScene(ctx, p, tSec) {
    var headP = easeOutCubic(seg(p, 0.02, 0.30));
    var invP = easeOutCubic(seg(p, 0.34, 0.64));
    var handP = easeOutCubic(seg(p, 0.68, 0.94));

    // Safe zone: x in [24, 756], y in [22, 418]
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    setDash(ctx, [4, 4]);
    ctx.beginPath();
    ctx.moveTo(234, 28); ctx.lineTo(234, 412);
    ctx.moveTo(494, 28); ctx.lineTo(494, 412);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();

    // =========================================================================
    // LEFT COLUMN (x: 28..224): Slice h18 -> Output Head -> sinh Inverse
    // =========================================================================
    drawArrow(ctx, 128, 108, 128, 134, { color: C.cyanBright, lw: 1.8, alpha: headP });
    if (headP > 0.2) drawPulseDot(ctx, 128, 108, 128, 134, tSec * 1.2, C.cyanBright, 2.5);

    if (invP > 0.05) {
      drawArrow(ctx, 128, 274, 128, 300, { color: C.emeraldBright, lw: 1.8, alpha: invP });
      drawPulseDot(ctx, 128, 274, 128, 300, tSec * 1.2, C.emeraldBright, 2.5);
    }

    // =========================================================================
    // CENTER COLUMN (x: 244..484): Parallel 21 x 16 Quantile Matrix
    // =========================================================================
    var gx = 286, gy = 78, cw = 12.2, ch = 12.6;
    var step5Col = 4; // Step 5 (0-indexed)
    for (var qi = 0; qi < 21; qi++) {
      var isMed = (qi === 10);
      var isTop = (qi === 19);
      for (var si = 0; si < 16; si++) {
        var shimmer = 0.08 * Math.sin(tSec * 2.8 + qi * 0.4 + si * 0.5);
        var isS5 = (si === step5Col);
        var cellCol = isMed ? C.goldBright : (isTop ? C.crimsonBright : (isS5 ? C.cyanBright : C.blue));
        var baseA = isMed ? 0.88 : (isS5 ? 0.65 : 0.25 + 0.35 * (1 - Math.abs(qi - 10) / 10));
        ctx.fillStyle = cellCol;
        ctx.globalAlpha = headP * clamp01(baseA + shimmer);
        fillRectSafe(ctx, gx + si * cw, gy + qi * ch, cw - 2.0, ch - 2.0);
      }
    }
    ctx.globalAlpha = 1;

    // Step 5 highlight column
    var s5x = gx + step5Col * cw - 1.5;
    ctx.save();
    ctx.globalAlpha *= Math.max(headP * 0.5, invP);
    roundRectPath(ctx, s5x, gy - 3, cw + 1, 21 * ch + 4, 3);
    ctx.fillStyle = 'rgba(247, 183, 49, 0.10)';
    ctx.fill();
    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    drawText(ctx, 'Step 5', s5x + cw * 0.5, gy - 12, { size: 8.8, weight: 'bold', color: C.goldBright, mono: true, alpha: headP });
    drawText(ctx, 'τ=0.95', 280, gy + 19 * ch + 5, { size: 8.2, color: C.crimsonBright, align: 'right', mono: true, alpha: headP });
    drawText(ctx, 'τ=0.50', 280, gy + 10 * ch + 5, { size: 8.4, weight: 'bold', color: C.goldBright, align: 'right', mono: true, alpha: headP });
    drawText(ctx, 'τ=0.05', 280, gy + 1 * ch + 5, { size: 8.2, color: C.cyan, align: 'right', mono: true, alpha: headP });
    drawText(ctx, '16 未来步 (Step 1 .. Step 16)', gx + 8 * cw, gy + 21 * ch + 14, { size: 8.8, color: C.muted, alpha: headP });

    // =========================================================================
    // RIGHT COLUMN (x: 504..752): Step 5 Median -> exp(.) -> Guardrail -> FHS
    // =========================================================================
    if (handP > 0.05) {
      drawArrow(ctx, 628, 146, 628, 170, { color: C.emeraldBright, lw: 1.8, alpha: handP });
      drawArrow(ctx, 628, 294, 628, 318, { color: C.cyanBright, lw: 1.8, alpha: handP });
      drawPulseDot(ctx, 628, 294, 628, 318, tSec * 1.4, C.cyanBright, 2.6);
    }

    // Safety Guardrail bar
    var rx = 516, ry = 228, rw = 224, rh = 14;
    ctx.save();
    ctx.globalAlpha *= handP;
    roundRectPath(ctx, rx, ry, rw, rh, 7);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(239, 83, 80, 0.48)';
    fillRectSafe(ctx, rx + 2, ry + 2, 18, rh - 4);
    fillRectSafe(ctx, rx + rw - 20, ry + 2, 18, rh - 4);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
    fillRectSafe(ctx, rx + 20, ry + 2, rw - 40, rh - 4);

    var x880 = rx + 60;
    var x050 = rx + 110;
    ctx.fillStyle = C.cyanBright;
    ctx.beginPath(); ctx.arc(x880, ry + 7, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.goldBright;
    ctx.beginPath(); ctx.arc(x050, ry + 7, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawText(ctx, '0.1%', rx + 12, ry + 24, { size: 8.4, weight: 'bold', color: C.crimsonBright, mono: true, alpha: handP });
    drawText(ctx, '50.0%', rx + rw - 14, ry + 24, { size: 8.4, weight: 'bold', color: C.crimsonBright, mono: true, alpha: handP });

    // =========================================================================
    // OPAQUE PILLS DRAWN LAST (Safe Zone x in [24, 756], y in [22, 418])
    // =========================================================================
    drawPill(ctx, 32, 26, 192, 80, 'rgba(247, 183, 49, 0.48)', headP);
    drawText(ctx, '1. 切片第 18 号词元', 128, 48, { size: 10.4, weight: 'bold', color: C.goldBright, alpha: headP });
    drawText(ctx, 'h_{c,18} ∈ R^768', 128, 76, { size: 9.8, color: C.ivory, mono: true, alpha: headP });

    drawPill(ctx, 32, 136, 192, 136, 'rgba(34, 211, 238, 0.45)', headP);
    drawText(ctx, '2. 输出残差头', 128, 156, { size: 10.4, weight: 'bold', color: C.cyanBright, alpha: headP });
    drawMathSafe(ctx, '768 \\to 3072\\text{ (ReLU)} \\to 336', 128, 186, {
      size: 9.4, color: C.cyanBright, align: 'center', baseline: 'middle', alpha: headP
    });
    drawText(ctx, '+ Residual Skip 直连', 128, 218, { size: 9.2, weight: 'bold', color: C.emeraldBright, alpha: headP });
    drawText(ctx, '336 = 21 分位 × 16 步', 128, 246, { size: 9.0, color: C.slate, mono: true, alpha: headP });

    drawPill(ctx, 32, 302, 192, 108, 'rgba(52, 211, 153, 0.45)', invP);
    drawText(ctx, '3. 严格单调逆缩放', 128, 322, { size: 10.4, weight: 'bold', color: C.emeraldBright, alpha: invP });
    drawMathSafe(ctx, '\\sinh(\\tilde{q}_{c,\\tau,h})\\cdot s_c + \\mu_c', 128, 354, {
      size: 10.6, color: C.emeraldBright, align: 'center', baseline: 'middle', alpha: invP
    });
    drawText(ctx, '复用第 1 步 (μ_c, s_c)', 128, 388, { size: 8.8, color: C.muted, mono: true, alpha: invP });

    drawPill(ctx, 250, 26, 232, 30, 'rgba(34, 211, 238, 0.42)', headP);
    drawText(ctx, '并行 21×16 分位预测矩阵', 366, 41, { size: 10.4, weight: 'bold', color: C.cyanBright, alpha: headP });

    drawPill(ctx, 250, 374, 232, 36, 'rgba(247, 183, 49, 0.45)', invP);
    drawText(ctx, '第 5 步 = 严格 t+1..t+5 纯未来', 366, 392, { size: 9.6, weight: 'bold', color: C.goldBright, alpha: invP });

    drawPill(ctx, 508, 26, 240, 118, 'rgba(247, 183, 49, 0.45)', invP);
    drawText(ctx, '4. 提取第 5 步中位数 (τ=0.50)', 628, 48, { size: 10.2, weight: 'bold', color: C.goldBright, alpha: invP });
    drawText(ctx, '510880   q_0.5 = -3.50', 628, 82, { size: 10.2, weight: 'bold', color: C.cyanBright, mono: true, alpha: invP });
    drawText(ctx, '510050   q_0.5 = -3.37', 628, 114, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true, alpha: invP });

    drawPill(ctx, 508, 172, 240, 26, 'rgba(52, 211, 153, 0.42)', handP);
    drawText(ctx, '5. exp(·) 还原 + [0.1%, 50.0%] 护栏', 628, 185, { size: 9.8, weight: 'bold', color: C.emeraldBright, alpha: handP });

    drawPill(ctx, x880 - 44, ry - 24, 88, 18, C.cyanBright, handP);
    drawText(ctx, 'exp = 3.02%', x880, ry - 15, { size: 8.6, weight: 'bold', color: C.cyanBright, mono: true, alpha: handP });

    drawPill(ctx, x050 - 20, ry + 22, 88, 18, C.goldBright, handP);
    drawText(ctx, 'exp = 3.44%', x050 + 24, ry + 31, { size: 8.6, weight: 'bold', color: C.goldBright, mono: true, alpha: handP });

    drawPill(ctx, 508, 320, 240, 90, 'rgba(103, 232, 249, 0.55)', handP);
    drawText(ctx, '因子 1 交棒 Paired FHS 引擎', 628, 340, { size: 9.6, weight: 'bold', color: C.cyanBright, alpha: handP });
    drawText(ctx, 'σ̂_spot = 3.02% → 300 情景缩放', 628, 366, { size: 9.2, weight: 'bold', color: C.ivory, alpha: handP });
    drawText(ctx, 'σ̂_50   = 3.44% → 300 情景缩放', 628, 390, { size: 9.2, weight: 'bold', color: C.ivory, alpha: handP });
  }

  root.SCENE_STUDIO['w-chronos2-step5-output-handoff'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p) {
        ctx.fillStyle = C.bg;
        fillRectSafe(ctx, 0, 0, w, h);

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
          ctx.beginPath(); ctx.moveTo(gx, 24); ctx.lineTo(gx, WORLD_H - 24); ctx.stroke();
        }
        for (var gy = 60; gy < WORLD_H; gy += 40) {
          ctx.beginPath(); ctx.moveTo(24, gy); ctx.lineTo(WORLD_W - 24, gy); ctx.stroke();
        }
        ctx.restore();

        drawScene(ctx, p, tSec);

        ctx.restore();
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
})(typeof window !== 'undefined' ? window : globalThis);
