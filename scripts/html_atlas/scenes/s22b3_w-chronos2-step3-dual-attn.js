/**
 * Scene 22b3 (#w-chronos2-step3-dual-attn): Step 3 — 12-Layer Pre-RMSNorm Dual-Axis Encoder
 * Studio Stage (12.0s, 780x440)
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step3-dual-attn']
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
      text: '第 3.1 步：在 $12$ 层 $\\text{Pre-RMSNorm}$ 双轴编码器中，首先沿 $18$ 词元轴执行时间自注意力（12 头 × 64 维），借助 $\\text{RoPE}\\;(\\theta=10000)$ 召回历史危机分块。'
    },
    {
      p0: 0.34,
      p1: 0.68,
      text: '第 3.2 步：张量转置 $13\\times 18\\times 768 \\to 18\\times 13\\times 768$ 后执行组自注意力（无 $\\text{RoPE}$、通道置换对称），将 $11$ 路期权/期货协变量信号注入 $510880$ 与 $510050$。'
    },
    {
      p0: 0.68,
      p1: 1.01,
      text: '第 3.3 步：经过 $\\text{FFN}\\;(768\\to 3072\\text{ (ReLU)}\\to 768+x)$ 残差精炼，循环堆叠 $12$ 层后输出富含时空上下文的 $13\\times 18\\times 768$ 隐状态。'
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
    var activeLayer = 1 + Math.floor((tSec * 1.8) % 12);
    drawBox(ctx, 18, 10, 744, 30, { r: 8, fill: C.pillBg, stroke: 'rgba(56, 189, 248, 0.35)' });
    drawBox(ctx, 26, 14, 96, 22, { r: 11, fill: 'rgba(56, 189, 248, 0.16)', stroke: C.blue });
    drawText(ctx, 'STEP 3 / 5', 74, 25, { size: 10.0, weight: 'bold', color: C.cyanBright, mono: true });
    drawText(ctx, '12 层 Pre-RMSNorm 双轴编码器 (Dual-Axis Encoder)', 317, 25, {
      size: 10.6, weight: 'bold', color: C.ivory
    });
    drawBox(ctx, 512, 14, 92, 22, { r: 11, fill: 'rgba(34, 211, 238, 0.14)', stroke: C.cyan });
    drawText(ctx, 'Layer ' + activeLayer + ' / 12', 558, 25, { size: 9.6, weight: 'bold', color: C.cyanBright, mono: true });
    drawBox(ctx, 612, 14, 94, 22, { r: 11, fill: 'rgba(247, 183, 49, 0.14)', stroke: C.gold });
    drawText(ctx, '12×64 = 768', 659, 25, { size: 9.4, weight: 'bold', color: C.goldBright, mono: true });
  }

  function drawScene(ctx, p, tSec) {
    var timeP = easeOutCubic(seg(p, 0.02, 0.38));
    var groupP = easeOutCubic(seg(p, 0.30, 0.68));
    var ffnP = easeOutCubic(seg(p, 0.60, 0.94));
    var timeFrameA = Math.max(0.45, timeP);
    var groupFrameA = Math.max(0.45, groupP);
    var ffnFrameA = Math.max(0.45, ffnP);

    // Column 1: Time Self-Attention (18-token axis + RoPE)
    drawBox(ctx, 18, 48, 226, 380, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.45)', alpha: timeFrameA });
    drawText(ctx, '① 时间自注意力 (Time Attn)', 131, 66, { size: 10.8, weight: 'bold', color: C.cyanBright, alpha: timeFrameA });
    drawBox(ctx, 42, 78, 178, 20, { r: 10, fill: C.pillBg, stroke: 'rgba(56, 189, 248, 0.35)', alpha: timeFrameA });
    drawText(ctx, 'Pre-RMSNorm · 18 词元轴', 131, 88, { size: 9.0, weight: 'bold', color: C.blue, mono: true, alpha: timeFrameA });

    // 18-token strip
    for (var i = 0; i < 18; i++) {
      var tx = 30 + i * 11.2;
      var is18 = (i === 17);
      var isCrisis = (i === 5 || i === 11);
      drawBox(ctx, tx, 108, 9, 24, {
        r: 2,
        fill: is18 ? 'rgba(247, 183, 49, 0.40)' : (isCrisis ? 'rgba(239, 83, 80, 0.30)' : 'rgba(34, 211, 238, 0.22)'),
        stroke: is18 ? C.goldBright : (isCrisis ? C.crimsonBright : C.cyan),
        lw: 0.9,
        alpha: timeP
      });
    }
    // Attention arcs from historical crisis patches to Token 18
    ctx.save();
    ctx.globalAlpha *= timeP;
    for (var a = 2; a < 17; a += 3) {
      var ax = 34.5 + a * 11.2;
      var ex = 34.5 + 17 * 11.2;
      var hot = (a === 5 || a === 11);
      ctx.strokeStyle = hot ? C.goldBright : 'rgba(34, 211, 238, 0.42)';
      ctx.lineWidth = hot ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.moveTo(ax, 134);
      ctx.quadraticCurveTo((ax + ex) * 0.5, 194 - a * 1.4, ex, 134);
      ctx.stroke();
    }
    ctx.restore();
    drawText(ctx, '危机分块高权重召回 → Token 18', 131, 194, { size: 9.0, weight: 'bold', color: C.goldBright, alpha: timeP });

    // RoPE waves
    drawBox(ctx, 30, 208, 202, 134, { r: 8, fill: C.subBg, stroke: 'rgba(56, 189, 248, 0.30)', alpha: timeP });
    drawText(ctx, 'RoPE 旋转位置编码 (θ = 10000)', 131, 224, { size: 9.6, weight: 'bold', color: C.cyanBright, mono: true, alpha: timeP });
    for (var wv = 0; wv < 3; wv++) {
      ctx.save();
      ctx.globalAlpha *= timeP;
      ctx.strokeStyle = wv === 0 ? C.cyanBright : (wv === 1 ? C.blue : C.violetBright);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (var wx = 0; wx <= 176; wx += 4) {
        var freq = (wv + 1) * 0.055;
        var wy = 258 + wv * 24 + Math.sin(wx * freq - tSec * (2.0 + wv * 0.55)) * 7.5;
        if (wx === 0) ctx.moveTo(43 + wx, wy);
        else ctx.lineTo(43 + wx, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawBox(ctx, 30, 354, 202, 62, { r: 8, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.25)', alpha: timeP });
    drawText(ctx, '12 头 × 64 维多头注意力', 131, 374, { size: 9.8, weight: 'bold', color: C.ivory, alpha: timeP });
    drawText(ctx, '严格编码时间先后顺序', 131, 396, { size: 9.0, color: C.muted, alpha: timeP });

    // Transpose Bridge between Col 1 & Col 2
    drawArrow(ctx, 246, 196, 286, 196, { color: C.cyanBright, lw: 1.8, alpha: groupP });
    if (groupP > 0.2) drawPulseDot(ctx, 246, 196, 286, 196, tSec * 1.3, C.cyanBright, 2.6);
    drawBox(ctx, 246, 210, 40, 56, { r: 6, fill: C.pillBg, stroke: 'rgba(167, 139, 250, 0.45)', alpha: groupP });
    drawText(ctx, '转置', 266, 224, { size: 8.6, weight: 'bold', color: C.violetBright, alpha: groupP });
    drawText(ctx, '13×18', 266, 238, { size: 7.8, color: C.muted, mono: true, alpha: groupP });
    drawText(ctx, '↓', 266, 248, { size: 8.0, color: C.violetBright, alpha: groupP });
    drawText(ctx, '18×13', 266, 258, { size: 7.8, color: C.ivory, mono: true, alpha: groupP });

    // Column 2: Group Self-Attention (13-channel axis, NO RoPE)
    drawBox(ctx, 288, 48, 226, 380, { r: 10, fill: C.panel, stroke: 'rgba(52, 211, 153, 0.45)', alpha: groupFrameA });
    drawText(ctx, '② 组自注意力 (Group Attn)', 401, 66, { size: 10.8, weight: 'bold', color: C.emeraldBright, alpha: groupFrameA });
    drawBox(ctx, 314, 78, 174, 20, { r: 10, fill: 'rgba(239, 83, 80, 0.14)', stroke: 'rgba(239, 83, 80, 0.50)', alpha: groupFrameA });
    drawText(ctx, '无 RoPE · 通道置换对称', 401, 88, { size: 9.0, weight: 'bold', color: C.crimsonBright, alpha: groupFrameA });

    var tgtY1 = 166, tgtY2 = 236;
    drawBox(ctx, 302, tgtY1 - 16, 82, 32, { r: 6, fill: 'rgba(34, 211, 238, 0.18)', stroke: C.cyanBright, alpha: groupP });
    drawText(ctx, '510880', 343, tgtY1, { size: 10.0, weight: 'bold', color: C.cyanBright, mono: true, alpha: groupP });
    drawBox(ctx, 302, tgtY2 - 16, 82, 32, { r: 6, fill: 'rgba(247, 183, 49, 0.18)', stroke: C.goldBright, alpha: groupP });
    drawText(ctx, '510050', 343, tgtY2, { size: 10.0, weight: 'bold', color: C.goldBright, mono: true, alpha: groupP });

    for (var cv = 0; cv < 11; cv++) {
      var cvY = 114 + cv * 20.5;
      drawBox(ctx, 444, cvY - 6, 56, 12, { r: 3, fill: 'rgba(148, 163, 184, 0.16)', stroke: 'rgba(148, 163, 184, 0.35)', lw: 0.7, alpha: groupP });
      ctx.save();
      ctx.globalAlpha *= groupP;
      ctx.strokeStyle = cv % 2 === 0 ? 'rgba(52, 211, 153, 0.55)' : 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(444, cvY);
      ctx.quadraticCurveTo(414, cvY, 386, cv % 2 === 0 ? tgtY1 : tgtY2);
      ctx.stroke();
      ctx.restore();
    }
    drawText(ctx, '11 路期权/期货协变量', 432, 338, { size: 8.8, color: C.muted, alpha: groupP });

    drawBox(ctx, 302, 354, 198, 62, { r: 8, fill: C.pillBg, stroke: 'rgba(52, 211, 153, 0.28)', alpha: groupP });
    drawText(ctx, '沿 13 通道轴跨市场融合', 401, 374, { size: 9.8, weight: 'bold', color: C.emeraldBright, alpha: groupP });
    drawText(ctx, 'iVIX / 成交量 / 期限注入双标的', 401, 396, { size: 8.8, color: C.slate, alpha: groupP });

    // Wire Col 2 -> Col 3 (FFN)
    drawArrow(ctx, 516, 224, 536, 224, { color: C.violetBright, lw: 1.8, alpha: ffnP });
    if (ffnP > 0.2) drawPulseDot(ctx, 516, 224, 536, 224, tSec * 1.3, C.violetBright, 2.6);

    // Column 3: FFN + 12-Layer Residual Stack
    drawBox(ctx, 538, 48, 224, 380, { r: 10, fill: C.panel, stroke: 'rgba(167, 139, 250, 0.42)', alpha: ffnFrameA });
    drawText(ctx, '③ 前馈网络 FFN + 残差', 650, 66, { size: 10.8, weight: 'bold', color: C.violetBright, alpha: ffnFrameA });
    drawBox(ctx, 566, 78, 168, 20, { r: 10, fill: C.pillBg, stroke: 'rgba(167, 139, 250, 0.35)', alpha: ffnFrameA });
    drawText(ctx, 'Pre-RMSNorm + Skip', 650, 88, { size: 9.0, weight: 'bold', color: C.violetBright, mono: true, alpha: ffnFrameA });

    // FFN Pipeline Boxes
    drawBox(ctx, 560, 114, 180, 34, { r: 7, fill: C.subBg, stroke: C.cyan, alpha: ffnP });
    drawText(ctx, '输入 x ∈ ℝ^(13×18×768)', 650, 131, { size: 9.4, weight: 'bold', color: C.cyanBright, mono: true, alpha: ffnP });

    drawArrow(ctx, 650, 150, 650, 168, { color: C.violetBright, lw: 1.6, alpha: ffnP });

    drawBox(ctx, 560, 170, 180, 42, { r: 7, fill: 'rgba(167, 139, 250, 0.16)', stroke: C.violetBright, alpha: ffnP });
    drawText(ctx, '升维 768 → 3072 (ReLU)', 650, 191, { size: 9.8, weight: 'bold', color: C.violetBright, mono: true, alpha: ffnP });

    drawArrow(ctx, 650, 214, 650, 232, { color: C.violetBright, lw: 1.6, alpha: ffnP });

    drawBox(ctx, 560, 234, 180, 38, { r: 7, fill: 'rgba(52, 211, 153, 0.14)', stroke: C.emeraldBright, alpha: ffnP });
    drawText(ctx, '降维 3072 → 768 + x', 650, 253, { size: 9.8, weight: 'bold', color: C.emeraldBright, mono: true, alpha: ffnP });

    // Loop 12x indicator
    var loopPulse = 0.5 + 0.5 * Math.sin(tSec * 3.2);
    drawBox(ctx, 554, 290, 192, 52, {
      r: 8,
      fill: C.pillBg,
      stroke: 'rgba(247, 183, 49, ' + (0.40 + 0.35 * loopPulse).toFixed(2) + ')',
      alpha: ffnP
    });
    drawText(ctx, '↻ 堆叠 12 层双轴编码块', 650, 308, { size: 10.0, weight: 'bold', color: C.goldBright, alpha: ffnP });
    drawText(ctx, '每层含 Time + Group + FFN', 650, 326, { size: 8.8, color: C.muted, alpha: ffnP });

    drawBox(ctx, 554, 354, 192, 62, { r: 8, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.32)', alpha: ffnP });
    drawText(ctx, '输出精炼隐状态张量', 650, 374, { size: 9.8, weight: 'bold', color: C.ivory, alpha: ffnP });
    drawText(ctx, '13 × 18 × 768 (准备切片 h₁₈)', 650, 396, { size: 9.0, color: C.cyanBright, mono: true, alpha: ffnP });
  }

  root.SCENE_STUDIO['w-chronos2-step3-dual-attn'] = function (el) {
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
