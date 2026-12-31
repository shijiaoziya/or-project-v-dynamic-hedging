/**
 * Scene 22b1 (#w-chronos2-step1-input-patch): Step 1 — 13x252 Causal Input, arcsinh Compression & 16 Patches
 * Studio Stage (10.0s, 780x440)
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step1-input-patch']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 10.0;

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
      text: '第 1.1 步：构造 $13\\times 252$ 纯因果多通道输入——$2$ 个目标 $\\text{ETF}$ 与 $11$ 路仅历史协变量共享统一市场 Group ID，严格零未来协变量。'
    },
    {
      p0: 0.34,
      p1: 0.68,
      text: '第 1.2 步：逐通道计算稳健中心与尺度 $(\\mu_c, s_c)$ 并缓存，通过 $\\text{arcsinh}((x-\\mu_c)/s_c)$ 温和压平极端波动率尖峰。'
    },
    {
      p0: 0.68,
      p1: 1.01,
      text: '第 1.3 步：左端补齐 $4$ 个灰色填充格（$252+4=256$），随后切分为 $16$ 个互不重叠的 $16$ 日分块（Patch），准备进入 $48$ 维词元组装。'
    }
  ];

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
    ctx.arc(px, py, r || 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeader(ctx, tSec) {
    var pulse = 0.5 + 0.5 * Math.sin(tSec * 3.0);
    drawBox(ctx, 18, 10, 744, 30, { r: 8, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.35)' });
    drawBox(ctx, 26, 14, 96, 22, {
      r: 11,
      fill: 'rgba(34, 211, 238, 0.16)',
      stroke: 'rgba(103, 232, 249, ' + (0.55 + 0.35 * pulse).toFixed(2) + ')'
    });
    drawText(ctx, 'STEP 1 / 5', 74, 25, { size: 10.0, weight: 'bold', color: C.cyanBright, mono: true });
    drawText(ctx, '13×252 因果输入 · arcsinh 尖峰压缩 · 左补 4 格切分 16 分块', 392, 25, {
      size: 11.2, weight: 'bold', color: C.ivory
    });
    drawBox(ctx, 636, 14, 118, 22, { r: 11, fill: 'rgba(52, 211, 153, 0.14)', stroke: 'rgba(52, 211, 153, 0.45)' });
    drawText(ctx, '零未来协变量', 695, 25, { size: 9.6, weight: 'bold', color: C.emeraldBright });
  }

  function drawScene(ctx, p, tSec) {
    var curveP = easeOutCubic(seg(p, 0.02, 0.36));
    var scaleP = easeOutCubic(seg(p, 0.28, 0.56));
    var padP = easeOutCubic(seg(p, 0.50, 0.72));
    var patchP = easeOutCubic(seg(p, 0.62, 0.94));

    // Left Card: Raw -> arcsinh -> Left-pad 4
    drawBox(ctx, 18, 48, 360, 380, { r: 10, fill: C.panel, stroke: 'rgba(56, 189, 248, 0.30)' });
    drawBox(ctx, 32, 58, 230, 22, { r: 11, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.45)' });
    drawText(ctx, '逐通道稳健标准化 + 尖峰压缩', 147, 69, { size: 10.4, weight: 'bold', color: C.cyanBright });
    drawBox(ctx, 270, 58, 94, 22, { r: 11, fill: 'rgba(247, 183, 49, 0.14)', stroke: 'rgba(247, 183, 49, 0.45)', alpha: scaleP });
    drawText(ctx, '保存 (μ_c, s_c)', 317, 69, { size: 9.0, weight: 'bold', color: C.goldBright, mono: true, alpha: scaleP });

    // Top Chart: Raw Volatility
    var cx1 = 32, cy1 = 88, cw1 = 332, ch1 = 104;
    drawBox(ctx, cx1, cy1, cw1, ch1, { r: 7, fill: C.subBg, stroke: C.border });
    drawText(ctx, '原始对数波动率 ln RV₅ (252 交易日 · 含危机尖峰)', cx1 + 10, cy1 + 14, {
      size: 9.6, color: C.amber, align: 'left', weight: '600'
    });

    var maxIdx = Math.floor(curveP * (RAW_SERIES.length - 1));
    if (maxIdx > 1) {
      ctx.save();
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (var i = 0; i <= maxIdx; i++) {
        var px = cx1 + 10 + (i / 251) * (cw1 - 20);
        var py = cy1 + ch1 - 14 - ((RAW_SERIES[i] + 3.85) / 2.65) * (ch1 - 32);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Transform wire + arcsinh pill (dot travels only on vertical wire segments)
    drawArrow(ctx, 198, 194, 198, 240, { color: C.cyan, lw: 1.8, alpha: scaleP });
    if (scaleP > 0.2) {
      drawPulseDot(ctx, 198, 194, 198, 206, tSec * 1.2, C.cyanBright, 2.6);
      drawPulseDot(ctx, 198, 230, 198, 240, tSec * 1.2, C.cyanBright, 2.6);
    }
    drawBox(ctx, 90, 204, 216, 26, { r: 13, fill: C.pillBg, stroke: 'rgba(34, 211, 238, 0.58)', alpha: scaleP });
    drawMathSafe(ctx, '\\text{arcsinh}\\!\\left(\\frac{x-\\mu_c}{s_c}\\right)', 198, 217, {
      size: 10.2, color: C.cyanBright, align: 'center', baseline: 'middle', alpha: scaleP
    });

    // Bottom Chart: Compressed + 4 left pad cells
    var cx2 = 32, cy2 = 244, cw2 = 332, ch2 = 116;
    drawBox(ctx, cx2, cy2, cw2, ch2, { r: 7, fill: C.subBg, stroke: C.border, alpha: scaleP });
    drawText(ctx, '压缩后序列 + 左端补 4 格 (= 256 日)', cx2 + 10, cy2 + 14, {
      size: 9.6, color: C.emeraldBright, align: 'left', weight: '600', alpha: scaleP
    });

    var padW = 30 * padP;
    if (padP > 0.05) {
      for (var pd = 0; pd < 4; pd++) {
        var gx = cx2 + 10 + pd * 7.2;
        drawBox(ctx, gx, cy2 + 28, 5.5, ch2 - 44, {
          r: 2,
          fill: 'rgba(148, 163, 184, 0.28)',
          stroke: 'rgba(148, 163, 184, 0.55)',
          lw: 0.8,
          alpha: padP
        });
      }
      drawText(ctx, 'PAD×4', cx2 + 24, cy2 + ch2 - 8, { size: 8.2, color: C.muted, mono: true, alpha: padP });
    }

    var startX2 = cx2 + 10 + padW + 4;
    var availW2 = cw2 - 20 - padW - 4;
    if (maxIdx > 1 && scaleP > 0.05) {
      ctx.save();
      ctx.globalAlpha *= scaleP;
      ctx.strokeStyle = C.cyanBright;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (var j = 0; j <= maxIdx; j++) {
        var x2 = startX2 + (j / 251) * availW2;
        var y2 = cy2 + ch2 - 18 - ((ASINH_SERIES[j] + 1.5) / 4.2) * (ch2 - 40);
        if (j === 0) ctx.moveTo(x2, y2);
        else ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawBox(ctx, 32, 372, 332, 42, { r: 8, fill: C.pillBg, stroke: 'rgba(52, 211, 153, 0.38)', alpha: padP });
    drawText(ctx, '252 有效日  +  4 灰色左填充  =  256 日', 198, 387, {
      size: 10.6, weight: 'bold', color: C.emeraldBright, alpha: padP
    });
    drawText(ctx, '16 × 16 整除对齐 · 因果不泄露未来', 198, 404, {
      size: 9.0, color: C.muted, alpha: padP
    });

    // Right Card: Unified Group ID + 16 Non-overlapping Patches
    drawBox(ctx, 390, 48, 372, 380, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.30)' });
    drawBox(ctx, 404, 58, 224, 22, { r: 11, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.45)' });
    drawText(ctx, '切分为 16 个互不重叠 16 日分块', 516, 69, { size: 10.4, weight: 'bold', color: C.goldBright });
    drawBox(ctx, 636, 58, 112, 22, { r: 11, fill: 'rgba(167, 139, 250, 0.14)', stroke: 'rgba(167, 139, 250, 0.45)' });
    drawText(ctx, '统一 Group ID', 692, 69, { size: 9.2, weight: 'bold', color: C.violetBright });

    // 16 Patch Boxes (2 rows of 8)
    var patchStartX = 406;
    var patchW = 39;
    var patchGap = 4.2;
    var scanIdx = Math.floor((tSec * 2.6) % 16);

    for (var m = 0; m < 16; m++) {
      var row = m < 8 ? 0 : 1;
      var col = m % 8;
      var bx = patchStartX + col * (patchW + patchGap);
      var by = 92 + row * 46;
      var isM = (m === 11);
      var isScan = (m === scanIdx);
      var vis = clamp01(patchP * 16 - m * 0.65);

      if (vis > 0.02) {
        drawBox(ctx, bx, by, patchW, 38, {
          r: 5,
          fill: isM ? 'rgba(247, 183, 49, 0.22)' : (isScan ? 'rgba(34, 211, 238, 0.16)' : C.panelAlt),
          stroke: isM ? C.goldBright : (isScan ? C.cyan : 'rgba(148, 163, 184, 0.28)'),
          lw: isM ? 1.6 : 1.0,
          alpha: vis
        });
        drawText(ctx, 'P' + (m + 1), bx + patchW * 0.5, by + 13, {
          size: 9.6, weight: 'bold', color: isM ? C.goldBright : C.ivory, mono: true, alpha: vis
        });
        drawText(ctx, m === 0 ? '4p+12' : '16d', bx + patchW * 0.5, by + 27, {
          size: 8.2, color: m === 0 ? C.muted : (isM ? C.gold : C.cyan), mono: true, alpha: vis
        });
      }
    }

    // 13-channel stacked view
    drawText(ctx, '13 通道因果并行分块（2 目标 + 11 历史协变量）', 576, 198, {
      size: 10.2, weight: 'bold', color: C.slate, alpha: patchP
    });

    var chNames = ['510880', '510050'];
    for (var ch = 0; ch < 13; ch++) {
      var ry = 214 + ch * 11.2;
      var isTarget = ch < 2;
      var rowCol = ch === 0 ? C.cyan : (ch === 1 ? C.gold : 'rgba(148, 163, 184, 0.42)');
      for (var c = 0; c < 16; c++) {
        var cxCell = 468 + c * 17.6;
        var activeCell = (c === 11 || c === scanIdx);
        ctx.fillStyle = activeCell && isTarget ? (ch === 0 ? C.cyanBright : C.goldBright) : rowCol;
        ctx.globalAlpha = patchP * (isTarget ? 0.90 : (activeCell ? 0.62 : 0.30));
        ctx.fillRect(cxCell, ry, 14.5, 7.6);
      }
      ctx.globalAlpha = 1;
      if (isTarget) {
        drawText(ctx, chNames[ch], 460, ry + 4, {
          size: 8.8, weight: 'bold', color: ch === 0 ? C.cyanBright : C.goldBright, align: 'right', mono: true, alpha: patchP
        });
      }
    }
    drawText(ctx, '11 协变量', 460, 294, { size: 8.8, color: C.muted, align: 'right', alpha: patchP });
    drawText(ctx, '(仅历史)', 460, 306, { size: 8.0, color: C.dim, align: 'right', alpha: patchP });

    drawBox(ctx, 404, 372, 344, 42, { r: 8, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.38)', alpha: patchP });
    drawText(ctx, '每通道输出 16 个分块 · 聚焦分块 m (P12)', 576, 387, {
      size: 10.4, weight: 'bold', color: C.goldBright, alpha: patchP
    });
    drawText(ctx, '下一步：组装 16×3 = 48 维原始向量', 576, 404, {
      size: 9.0, color: C.muted, alpha: patchP
    });
  }

  root.SCENE_STUDIO['w-chronos2-step1-input-patch'] = function (el) {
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
