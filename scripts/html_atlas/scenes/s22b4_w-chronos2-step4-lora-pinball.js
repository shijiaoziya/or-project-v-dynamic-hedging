/**
 * Scene 22b4 (#w-chronos2-step4-lora-pinball): Step 4 — LoRA r=8 Low-Rank Bypass & 21-Quantile Pinball Loss
 * Section 2.2.3 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Freeze >99.5% W_0, attach 48 LoRA pairs (r=8, alpha=16 -> 2.0 BA, 589,824 params).
 * Act 2 (p = 0.340..0.680): 21-quantile Pinball Loss V-curves comparing tau=0.50 (symmetric) vs tau=0.95 (asymmetric).
 * Act 3 (p = 0.680..1.010): Quantify |y - q_hat|=0.10: tau=0.95 under-prediction 0.19 vs over-prediction 0.01 (19x).
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step4-lora-pinball']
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
    axis: 'rgba(148,163,184,0.40)',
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
      text: '冻结预训练主干 $W_0\\in\\mathbb{R}^{768\\times 768}$ 逾 $99.5\\%$ 参数，仅在 $12$ 层双轴注意力的 $W_Q,W_V$ 挂载 $48$ 对低秩旁路（$r=8,\\alpha=16\\Rightarrow 2.0\\,BA$），可训练参数仅 $589{,}824$ 个。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '在归一化 $\\text{arcsinh}$ 空间对全部 $21$ 个分位水平计算弹球损失 $\\mathcal{L}_\\tau(y,\\hat{q}_\\tau)=2|(y-\\hat{q}_\\tau)(\\mathbb{I}\\{y\\le\\hat{q}_\\tau\\}-\\tau)|$，赋予上下分位点截然不同的风险斜率。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '以偏差 $|y-\\hat{q}_\\tau|=0.10$ 为例，$\\tau=0.95$ 低估波动率损失为 $0.19$ 而高估仅 $0.01$（低估惩罚为高估的 $19$ 倍）；而 $\\tau=0.50$ 左右斜率对称，精确锁定条件中位数。'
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
    ctx.fillStyle = col || C.goldBright;
    ctx.shadowColor = col || C.gold;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(px, py, r || 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScene(ctx, p, tSec) {
    var loraP = easeOutCubic(seg(p, 0.02, 0.30));
    var lossP = easeOutCubic(seg(p, 0.34, 0.64));
    var ratioP = easeOutCubic(seg(p, 0.68, 0.94));

    // Safe zone: x in [24, 756], y in [22, 418]
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    setDash(ctx, [4, 4]);
    ctx.beginPath();
    ctx.moveTo(390, 28); ctx.lineTo(390, 412);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();

    // =========================================================================
    // LEFT REGION (x: 28..376): LoRA r=8 Bypass
    // =========================================================================
    drawArrow(ctx, 74, 164, 126, 118, { color: C.blue, lw: 1.6, alpha: loraP });
    drawArrow(ctx, 276, 118, 328, 164, { color: C.blue, lw: 1.6, alpha: loraP });

    drawArrow(ctx, 74, 184, 98, 218, { color: C.goldBright, lw: 1.7, alpha: loraP });
    drawArrow(ctx, 158, 222, 178, 222, { color: C.goldBright, lw: 1.6, head: 5, alpha: loraP });
    drawArrow(ctx, 224, 222, 244, 222, { color: C.goldBright, lw: 1.6, head: 5, alpha: loraP });
    drawArrow(ctx, 304, 218, 330, 184, { color: C.goldBright, lw: 1.7, alpha: loraP });

    if (loraP > 0.2) {
      drawPulseDot(ctx, 74, 184, 98, 218, tSec * 1.1, C.goldBright, 2.5);
      drawPulseDot(ctx, 158, 222, 178, 222, tSec * 1.1 + 0.25, C.goldBright, 2.3);
      drawPulseDot(ctx, 224, 222, 244, 222, tSec * 1.1 + 0.50, C.goldBright, 2.3);
      drawPulseDot(ctx, 304, 218, 330, 184, tSec * 1.1 + 0.75, C.goldBright, 2.5);
    }

    // =========================================================================
    // RIGHT REGION (x: 404..752): 21-Quantile Pinball Loss Asymmetric V-Curve
    // =========================================================================
    var px0 = 412, py0 = 84, pw0 = 336, ph0 = 192;
    var originX = px0 + pw0 * 0.5;
    var originY = py0 + ph0 - 26;

    ctx.save();
    ctx.globalAlpha *= lossP;
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px0 + 18, originY); ctx.lineTo(px0 + pw0 - 18, originY);
    ctx.moveTo(originX, py0 + 16); ctx.lineTo(originX, originY + 10);
    ctx.stroke();

    // tau = 0.50 symmetric V (cyan dashed)
    ctx.strokeStyle = C.cyanBright;
    ctx.lineWidth = 2.1;
    setDash(ctx, [5, 4]);
    ctx.beginPath();
    ctx.moveTo(originX - 122, originY - 64);
    ctx.lineTo(originX, originY);
    ctx.lineTo(originX + 122, originY - 64);
    ctx.stroke();
    setDash(ctx, []);

    // tau = 0.95 asymmetric V (crimson solid)
    ctx.strokeStyle = C.crimsonBright;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(originX - 122, originY - 8);
    ctx.lineTo(originX, originY);
    ctx.lineTo(originX + 122, originY - 124);
    ctx.stroke();

    if (lossP > 0.25) {
      var probeT = Math.sin(tSec * 1.5);
      var probeX = originX + probeT * 102;
      var probeY = probeT >= 0 ? originY - probeT * 104 : originY + probeT * 6.5;
      ctx.fillStyle = C.goldBright;
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(probeX, probeY, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawText(ctx, 'u = y - q̂_τ', originX, originY + 15, { size: 9.2, color: C.muted, mono: true, alpha: lossP });

    // =========================================================================
    // OPAQUE PILLS DRAWN LAST (Safe Zone x in [24, 756], y in [22, 418])
    // =========================================================================
    drawPill(ctx, 36, 26, 336, 30, 'rgba(247, 183, 49, 0.45)', loraP);
    drawText(ctx, 'LoRA r=8 低秩微调旁路 (48 对 W_Q, W_V)', 204, 41, { size: 10.6, weight: 'bold', color: C.goldBright, alpha: loraP });

    drawPill(ctx, 34, 158, 40, 32, C.cyan, loraP);
    drawText(ctx, 'x', 54, 174, { size: 11.0, weight: 'bold', color: C.cyanBright, mono: true, alpha: loraP });

    drawPill(ctx, 330, 158, 38, 32, C.emeraldBright, loraP);
    drawText(ctx, '+', 349, 174, { size: 15.0, weight: 'bold', color: C.emeraldBright, alpha: loraP });

    drawPill(ctx, 128, 98, 148, 40, 'rgba(125, 211, 252, 0.50)', loraP);
    drawText(ctx, '冻结主干 W₀ (768×768)', 202, 112, { size: 9.4, weight: 'bold', color: C.blue, mono: true, alpha: loraP });
    drawText(ctx, '>99.5% 权重不更新', 202, 127, { size: 8.4, color: C.slate, alpha: loraP });

    drawPill(ctx, 98, 205, 58, 34, C.gold, loraP);
    drawText(ctx, 'A', 127, 216, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true, alpha: loraP });
    drawText(ctx, '768→8', 127, 230, { size: 8.2, color: C.slate, mono: true, alpha: loraP });

    drawPill(ctx, 178, 207, 44, 30, C.goldBright, loraP);
    drawText(ctx, 'r=8', 200, 222, { size: 10.0, weight: 'bold', color: C.goldBright, mono: true, alpha: loraP });

    drawPill(ctx, 244, 205, 58, 34, C.gold, loraP);
    drawText(ctx, 'B', 273, 216, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true, alpha: loraP });
    drawText(ctx, '8→768', 273, 230, { size: 8.2, color: C.slate, mono: true, alpha: loraP });

    drawPill(ctx, 36, 260, 336, 36, 'rgba(247, 183, 49, 0.45)', loraP);
    drawMathSafe(ctx, 'W_{\\text{eff}} = W_0 + \\frac{\\alpha}{r}BA = W_0 + 2.0\\,BA', 204, 278, {
      size: 10.4, color: C.goldBright, align: 'center', baseline: 'middle', alpha: loraP
    });

    drawPill(ctx, 36, 308, 336, 102, 'rgba(52, 211, 153, 0.40)', loraP);
    drawText(ctx, '精确参数预算：589,824 个可训练参数', 204, 330, { size: 10.6, weight: 'bold', color: C.emeraldBright, mono: true, alpha: loraP });
    drawText(ctx, '12 层 × 2 轴 × 2 投影 (W_Q, W_V) = 48 对', 204, 356, { size: 9.4, color: C.slate, alpha: loraP });
    drawText(ctx, '占比 < 0.5% · 严防小样本过拟合', 204, 382, { size: 9.4, weight: 'bold', color: C.cyanBright, alpha: loraP });

    drawPill(ctx, 412, 26, 336, 30, 'rgba(239, 83, 80, 0.45)', lossP);
    drawText(ctx, '21 分位点非对称 Pinball 损失函数', 580, 41, { size: 10.6, weight: 'bold', color: C.crimsonBright, alpha: lossP });

    drawPill(ctx, 566, 68, 180, 24, 'rgba(239, 83, 80, 0.45)', lossP);
    drawText(ctx, 'τ = 0.95 (低估斜率 +0.95)', 656, 80, { size: 8.8, weight: 'bold', color: C.crimsonBright, alpha: lossP });

    drawPill(ctx, 404, 98, 168, 24, 'rgba(34, 211, 238, 0.45)', lossP);
    drawText(ctx, 'τ = 0.50 (对称 ±0.50)', 488, 110, { size: 8.8, weight: 'bold', color: C.cyanBright, alpha: lossP });

    drawPill(ctx, 412, 224, 134, 22, 'rgba(239, 83, 80, 0.35)', lossP);
    drawText(ctx, '高估轻罚 (-0.05)', 479, 235, { size: 8.4, color: C.crimsonBright, alpha: lossP });

    drawPill(ctx, 412, 286, 336, 44, 'rgba(239, 83, 80, 0.42)', lossP);
    drawMathSafe(ctx, '\\mathcal{L}_\\tau(y,\\hat{q}_\\tau)=2|(y-\\hat{q}_\\tau)(\\mathbb{I}\\{y\\le\\hat{q}_\\tau\\}-\\tau)|', 580, 308, {
      size: 10.2, color: C.ivory, align: 'center', baseline: 'middle', alpha: lossP
    });

    drawPill(ctx, 412, 342, 162, 68, 'rgba(239, 83, 80, 0.50)', ratioP);
    drawText(ctx, 'τ = 0.95 (|Δ|=0.10)', 493, 360, { size: 9.2, weight: 'bold', color: C.crimsonBright, alpha: ratioP });
    drawText(ctx, '低估 0.19 vs 高估 0.01', 493, 380, { size: 8.8, color: C.slate, mono: true, alpha: ratioP });
    drawText(ctx, '惩罚比 19×', 493, 398, { size: 9.2, weight: 'bold', color: C.goldBright, alpha: ratioP });

    drawPill(ctx, 586, 342, 162, 68, 'rgba(34, 211, 238, 0.45)', ratioP);
    drawText(ctx, 'τ = 0.50 中位数锚', 667, 362, { size: 9.4, weight: 'bold', color: C.cyanBright, alpha: ratioP });
    drawText(ctx, '对称损失 |y - q̂_0.5|', 667, 384, { size: 9.0, color: C.slate, mono: true, alpha: ratioP });
  }

  root.SCENE_STUDIO['w-chronos2-step4-lora-pinball'] = function (el) {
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
