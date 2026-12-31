/**
 * Scene 22b4 (#w-chronos2-step4-lora-pinball): Step 4 — LoRA r=8 Low-Rank Bypass & 21-Quantile Pinball Loss
 * Studio Stage (11.0s, 780x440)
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step4-lora-pinball']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 11.0;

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
      p1: 0.45,
      text: '第 4.1 步（左）：冻结 $>99.5\\%$ 预训练主干 $W_0$，仅在双轴注意力的 $W_Q, W_V$ 上挂载 $48$ 对 $\\text{LoRA}$ 低秩旁路（$r=8, \\alpha=16 \\Rightarrow 2.0\\,BA$），可训练参数仅 $589{,}824$。'
    },
    {
      p0: 0.45,
      p1: 1.01,
      text: '第 4.2 步（右）：采用 $21$ 分位点非对称 $\\text{Pinball}$ 损失 $2|(y-\\hat{q}_\\tau)(I\\{y\\le\\hat{q}_\\tau\\}-\\tau)|$ 微调；$\\tau=0.95$ 对低估波动率施以 $19\\times$ 惩罚，而 $\\tau=0.50$ 对称锁定中位数。'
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
    ctx.fillStyle = col || C.goldBright;
    ctx.shadowColor = col || C.gold;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(px, py, r || 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeader(ctx, tSec) {
    var pulse = 0.5 + 0.5 * Math.sin(tSec * 3.0);
    drawBox(ctx, 18, 10, 744, 30, { r: 8, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.35)' });
    drawBox(ctx, 26, 14, 96, 22, {
      r: 11,
      fill: 'rgba(247, 183, 49, 0.16)',
      stroke: 'rgba(253, 230, 138, ' + (0.55 + 0.35 * pulse).toFixed(2) + ')'
    });
    drawText(ctx, 'STEP 4 / 5', 74, 25, { size: 10.0, weight: 'bold', color: C.goldBright, mono: true });
    drawText(ctx, 'LoRA r=8 低秩微调旁路  ×  21 分位点非对称 Pinball 损失', 355, 25, {
      size: 11.0, weight: 'bold', color: C.ivory
    });
    drawBox(ctx, 588, 14, 118, 22, { r: 11, fill: 'rgba(52, 211, 153, 0.14)', stroke: 'rgba(52, 211, 153, 0.45)' });
    drawText(ctx, '589,824 (<0.5%)', 647, 25, { size: 9.2, weight: 'bold', color: C.emeraldBright, mono: true });
  }

  function drawScene(ctx, p, tSec) {
    var loraP = easeOutCubic(seg(p, 0.02, 0.48));
    var lossP = easeOutCubic(seg(p, 0.32, 0.88));
    var loraFrameA = Math.max(0.45, loraP);
    var lossFrameA = Math.max(0.45, lossP);

    // =========================================================================
    // LEFT PANEL: LoRA r=8 Bypass (Clean wire-only pulse dots)
    // =========================================================================
    drawBox(ctx, 18, 48, 364, 380, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.38)', alpha: loraFrameA });
    drawText(ctx, '① LoRA r=8 低秩微调旁路 (48 对)', 200, 66, { size: 11.0, weight: 'bold', color: C.goldBright, alpha: loraFrameA });
    drawText(ctx, '挂载于双轴注意力的 W_Q, W_V · 主干 >99.5% 冻结', 200, 84, { size: 9.2, color: C.muted, alpha: loraFrameA });

    // Input bus node (left) & Output adder node (right)
    drawBox(ctx, 32, 168, 40, 32, { r: 6, fill: C.pillBg, stroke: C.cyan, alpha: loraP });
    drawText(ctx, 'x', 52, 184, { size: 11.0, weight: 'bold', color: C.cyanBright, mono: true, alpha: loraP });

    drawBox(ctx, 330, 168, 38, 32, { r: 16, fill: C.pillBg, stroke: C.emeraldBright, alpha: loraP });
    drawText(ctx, '+', 349, 184, { size: 15.0, weight: 'bold', color: C.emeraldBright, alpha: loraP });

    // Upper Branch: Frozen W0 (768x768)
    drawArrow(ctx, 74, 174, 124, 130, { color: C.blue, lw: 1.5, alpha: loraP });
    drawArrow(ctx, 276, 130, 328, 174, { color: C.blue, lw: 1.5, alpha: loraP });
    drawBox(ctx, 126, 110, 148, 38, { r: 7, fill: 'rgba(56, 189, 248, 0.14)', stroke: 'rgba(125, 211, 252, 0.50)', alpha: loraP });
    drawText(ctx, '🔒 W₀ (768×768)', 200, 123, { size: 9.8, weight: 'bold', color: C.blue, mono: true, alpha: loraP });
    drawText(ctx, '主干冻结 (>99.5%)', 200, 138, { size: 8.6, color: C.slate, alpha: loraP });

    // Lower Branch: A (768->8) -> r=8 -> B (8->768) -> 2.0 BA
    drawArrow(ctx, 74, 194, 96, 224, { color: C.goldBright, lw: 1.6, alpha: loraP });
    drawBox(ctx, 98, 210, 58, 34, { r: 6, fill: 'rgba(247, 183, 49, 0.16)', stroke: C.gold, alpha: loraP });
    drawText(ctx, 'A', 127, 221, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true, alpha: loraP });
    drawText(ctx, '768→8', 127, 235, { size: 8.2, color: C.slate, mono: true, alpha: loraP });

    drawArrow(ctx, 158, 227, 176, 227, { color: C.goldBright, lw: 1.5, head: 4, alpha: loraP });
    drawBox(ctx, 178, 212, 44, 30, { r: 15, fill: 'rgba(247, 183, 49, 0.28)', stroke: C.goldBright, lw: 1.5, alpha: loraP });
    drawText(ctx, 'r=8', 200, 227, { size: 10.0, weight: 'bold', color: C.goldBright, mono: true, alpha: loraP });

    drawArrow(ctx, 224, 227, 242, 227, { color: C.goldBright, lw: 1.5, head: 4, alpha: loraP });
    drawBox(ctx, 244, 210, 58, 34, { r: 6, fill: 'rgba(247, 183, 49, 0.16)', stroke: C.gold, alpha: loraP });
    drawText(ctx, 'B', 273, 221, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true, alpha: loraP });
    drawText(ctx, '8→768', 273, 235, { size: 8.2, color: C.slate, mono: true, alpha: loraP });

    drawArrow(ctx, 304, 224, 332, 194, { color: C.goldBright, lw: 1.6, alpha: loraP });

    // Strictly wire-only pulse dots (never crossing text)
    if (loraP > 0.2) {
      drawPulseDot(ctx, 74, 194, 96, 224, tSec * 1.1, C.goldBright, 2.5);
      drawPulseDot(ctx, 158, 227, 176, 227, tSec * 1.1 + 0.25, C.goldBright, 2.3);
      drawPulseDot(ctx, 224, 227, 242, 227, tSec * 1.1 + 0.50, C.goldBright, 2.3);
      drawPulseDot(ctx, 304, 224, 332, 194, tSec * 1.1 + 0.75, C.goldBright, 2.5);
    }

    // Scaling pill + Exact parameter budget
    drawBox(ctx, 34, 266, 332, 34, { r: 8, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.42)', alpha: loraP });
    drawText(ctx, 'h = W₀x + (α/r)·BAx   (r=8, α=16 ⇒ 2.0·BA)', 200, 283, {
      size: 9.8, weight: 'bold', color: C.goldBright, mono: true, alpha: loraP
    });

    drawBox(ctx, 34, 312, 332, 102, { r: 8, fill: C.subBg, stroke: 'rgba(52, 211, 153, 0.35)', alpha: loraP });
    drawText(ctx, '精确参数预算：589,824 可训练参数', 200, 334, {
      size: 10.6, weight: 'bold', color: C.emeraldBright, mono: true, alpha: loraP
    });
    drawText(ctx, '12 层 × 2 轴 × 2 投影 (W_Q, W_V) = 48 对矩阵', 200, 358, {
      size: 9.4, color: C.slate, alpha: loraP
    });
    drawText(ctx, '占比 < 0.5% · 保留通用时间序列先验 · 严防小样本过拟合', 200, 382, {
      size: 9.2, weight: 'bold', color: C.cyanBright, alpha: loraP
    });

    // =========================================================================
    // RIGHT PANEL: 21-Quantile Pinball Loss Asymmetric V-Curve
    // =========================================================================
    drawBox(ctx, 398, 48, 364, 380, { r: 10, fill: C.panel, stroke: 'rgba(239, 83, 80, 0.38)', alpha: lossFrameA });
    drawText(ctx, '② 21 分位点 Pinball 损失函数', 580, 66, { size: 11.0, weight: 'bold', color: C.crimsonBright, alpha: lossFrameA });
    drawText(ctx, '非对称 V 形惩罚 · 无需高斯假设刻画厚尾右尾', 580, 84, { size: 9.2, color: C.muted, alpha: lossFrameA });

    var px0 = 416, py0 = 102, pw0 = 328, ph0 = 186;
    drawBox(ctx, px0, py0, pw0, ph0, { r: 8, fill: C.subBg, stroke: C.border, alpha: lossFrameA });

    var originX = px0 + pw0 * 0.5;
    var originY = py0 + ph0 - 26;

    // Axes
    ctx.save();
    ctx.globalAlpha *= lossP;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.40)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(px0 + 18, originY); ctx.lineTo(px0 + pw0 - 18, originY);
    ctx.moveTo(originX, py0 + 18); ctx.lineTo(originX, originY + 10);
    ctx.stroke();

    // tau = 0.50 symmetric V (cyan dashed)
    ctx.strokeStyle = C.cyanBright;
    ctx.lineWidth = 2.0;
    setDash(ctx, [5, 4]);
    ctx.beginPath();
    ctx.moveTo(originX - 120, originY - 64);
    ctx.lineTo(originX, originY);
    ctx.lineTo(originX + 120, originY - 64);
    ctx.stroke();
    setDash(ctx, []);

    // tau = 0.95 asymmetric V (crimson solid)
    ctx.strokeStyle = C.crimsonBright;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(originX - 120, originY - 8);
    ctx.lineTo(originX, originY);
    ctx.lineTo(originX + 120, originY - 122);
    ctx.stroke();

    // Animated probing bead along tau=0.95 curve
    var probeT = Math.sin(tSec * 1.6);
    var probeX = originX + probeT * 100;
    var probeY = probeT >= 0 ? originY - probeT * 102 : originY + probeT * 6.5;
    ctx.fillStyle = C.goldBright;
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(probeX, probeY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawText(ctx, 'τ = 0.95 (右斜率 +0.95 · 低估重罚)', px0 + pw0 - 12, py0 + 22, {
      size: 9.0, weight: 'bold', color: C.crimsonBright, align: 'right', alpha: lossP
    });
    drawText(ctx, 'τ = 0.50 (对称 ±0.50 · 锁定中位数)', px0 + 14, py0 + 44, {
      size: 9.0, weight: 'bold', color: C.cyanBright, align: 'left', alpha: lossP
    });
    drawText(ctx, '左斜率 -0.05 (高估轻罚)', px0 + 14, originY - 16, {
      size: 8.6, color: C.crimsonBright, align: 'left', alpha: lossP
    });
    drawText(ctx, 'u = y - q̂_τ', originX, originY + 14, {
      size: 9.0, color: C.muted, mono: true, alpha: lossP
    });

    // Formula + Comparison Box
    drawBox(ctx, 416, 300, 328, 114, { r: 8, fill: C.pillBg, stroke: 'rgba(239, 83, 80, 0.35)', alpha: lossP });
    drawText(ctx, 'L_τ(y, q̂_τ) = 2 | (y - q̂_τ)(I{y ≤ q̂_τ} - τ) |', 580, 324, {
      size: 10.2, weight: 'bold', color: C.ivory, mono: true, alpha: lossP
    });
    drawBox(ctx, 430, 344, 144, 56, { r: 6, fill: 'rgba(239, 83, 80, 0.14)', stroke: 'rgba(239, 83, 80, 0.45)', alpha: lossP });
    drawText(ctx, 'τ = 0.95 极端右尾', 502, 362, { size: 9.4, weight: 'bold', color: C.crimsonBright, alpha: lossP });
    drawText(ctx, '低估惩罚 = 19× 高估', 502, 382, { size: 9.0, color: C.slate, alpha: lossP });

    drawBox(ctx, 586, 344, 144, 56, { r: 6, fill: 'rgba(34, 211, 238, 0.14)', stroke: 'rgba(34, 211, 238, 0.45)', alpha: lossP });
    drawText(ctx, 'τ = 0.50 中位数锚', 658, 362, { size: 9.4, weight: 'bold', color: C.cyanBright, alpha: lossP });
    drawText(ctx, '对称锁定交棒 FHS', 658, 382, { size: 9.0, color: C.slate, alpha: lossP });
  }

  root.SCENE_STUDIO['w-chronos2-step4-lora-pinball'] = function (el) {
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
