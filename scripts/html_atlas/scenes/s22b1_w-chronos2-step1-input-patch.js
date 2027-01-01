/**
 * Scene 22b1 (#w-chronos2-step1-input-patch): Step 1 — 13x252 Causal Input, arcsinh Compression & 16 Patches
 * Section 2.2.3 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 13x252 causal input (2 targets + 11 historical covariates, shared Group ID, zero future covariates).
 * Act 2 (p = 0.340..0.680): Per-channel robust centering & arcsinh((x - mu_c) / s_c) spike compression, saving (mu_c, s_c).
 * Act 3 (p = 0.680..1.010): Left-pad 4 steps (252 + 4 = 256) & split into 16 non-overlapping 16-day patches.
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step1-input-patch']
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
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    crimson: '#ef5350',
    amber: '#fb923c',
    ivory: '#f8fafc',
    slate: '#cbd5e1',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '构造 $13\\times 252$ 严格因果多通道输入，由 $2$ 条目标对数波动率 $\\ln\\text{RV}_{5}$ 与 $11$ 条仅历史市场协变量组成，全部共享同一市场组编号，未来 $5$ 日传入零已知协变量。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '逐通道计算窗口均值与缩放尺度 $(\\mu_c, s_c)$ 并保存，再施加 $\\text{arcsinh}((x_{c,k}-\\mu_c)/s_c)$ 压缩；常态区间保持近似线性，危机极端尖峰转为温和对数增长。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '在序列最左侧补齐 $4$ 个缺失步使总长度凑足 $252+4=256$，随后按块长 $P=16$ 个交易日无重叠切分为 $16$ 个历史时间块，准备组装 $48$ 维分块向量。'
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
    var act1P = easeOutCubic(seg(p, 0.02, 0.30));
    var act2P = easeOutCubic(seg(p, 0.34, 0.62));
    var act3P = easeOutCubic(seg(p, 0.68, 0.94));

    // Safe zone: x in [24, 756], y in [22, 418]
    // Subtle center vertical divider
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    setDash(ctx, [4, 4]);
    ctx.beginPath();
    ctx.moveTo(390, 28);
    ctx.lineTo(390, 412);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();

    // =========================================================================
    // LEFT REGION (x: 28..376): Raw Volatility -> arcsinh -> Left-pad 4
    // =========================================================================
    var cx1 = 36, cy1 = 62, cw1 = 336, ch1 = 112;
    // Top chart axes & baseline
    ctx.save();
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx1, cy1);
    ctx.lineTo(cx1, cy1 + ch1);
    ctx.lineTo(cx1 + cw1, cy1 + ch1);
    ctx.stroke();
    ctx.restore();

    var maxIdx = Math.floor(act1P * (RAW_SERIES.length - 1));
    if (maxIdx > 1) {
      ctx.save();
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (var i = 0; i <= maxIdx; i++) {
        var px = cx1 + 8 + (i / 251) * (cw1 - 16);
        var py = cy1 + ch1 - 14 - ((RAW_SERIES[i] + 3.85) / 2.65) * (ch1 - 28);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Vertical transform arrow
    if (act2P > 0.05) {
      drawArrow(ctx, 204, 178, 204, 232, { color: C.cyan, lw: 1.8, alpha: act2P });
      drawPulseDot(ctx, 204, 178, 204, 194, tSec * 1.2, C.cyanBright, 2.5);
      drawPulseDot(ctx, 204, 218, 204, 232, tSec * 1.2, C.cyanBright, 2.5);
    }

    // Bottom chart: Compressed + 4 left pad cells
    var cx2 = 36, cy2 = 238, cw2 = 336, ch2 = 122;
    ctx.save();
    ctx.globalAlpha *= Math.max(0.25, act2P);
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx2, cy2);
    ctx.lineTo(cx2, cy2 + ch2);
    ctx.lineTo(cx2 + cw2, cy2 + ch2);
    ctx.stroke();
    ctx.restore();

    var padW = 32 * act3P;
    if (act3P > 0.05) {
      for (var pd = 0; pd < 4; pd++) {
        var gx = cx2 + 6 + pd * 7.5;
        ctx.save();
        ctx.globalAlpha *= act3P;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
        fillRectSafe(ctx, gx, cy2 + 24, 5.5, ch2 - 36);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 0.8;
        if (ch2 - 36 > 0.5) ctx.strokeRect(gx, cy2 + 24, 5.5, ch2 - 36);
        ctx.restore();
      }
      drawText(ctx, 'PAD×4', cx2 + 21, cy2 + ch2 - 6, { size: 8.2, color: C.muted, mono: true, alpha: act3P });
    }

    var startX2 = cx2 + 8 + padW + 4;
    var availW2 = cw2 - 16 - padW - 4;
    if (maxIdx > 1 && act2P > 0.05) {
      ctx.save();
      ctx.globalAlpha *= act2P;
      ctx.strokeStyle = C.cyanBright;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (var j = 0; j <= maxIdx; j++) {
        var x2 = startX2 + (j / 251) * availW2;
        var y2 = cy2 + ch2 - 14 - ((ASINH_SERIES[j] + 1.5) / 4.2) * (ch2 - 34);
        if (j === 0) ctx.moveTo(x2, y2);
        else ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // =========================================================================
    // RIGHT REGION (x: 404..752): 16 Patches + 13x16 Channel Matrix
    // =========================================================================
    var patchStartX = 410;
    var patchW = 39;
    var patchGap = 4.2;
    var scanIdx = Math.floor((tSec * 2.6) % 16);

    for (var m = 0; m < 16; m++) {
      var row = m < 8 ? 0 : 1;
      var col = m % 8;
      var bx = patchStartX + col * (patchW + patchGap);
      var by = 68 + row * 46;
      var isM = (m === 11);
      var isScan = (m === scanIdx);
      var vis = clamp01(act3P * 16 - m * 0.65);

      if (vis > 0.02) {
        ctx.save();
        ctx.globalAlpha *= vis;
        roundRectPath(ctx, bx, by, patchW, 38, 5);
        ctx.fillStyle = isM ? 'rgba(247, 183, 49, 0.22)' : (isScan ? 'rgba(34, 211, 238, 0.16)' : 'rgba(15, 23, 42, 0.85)');
        ctx.fill();
        ctx.strokeStyle = isM ? C.goldBright : (isScan ? C.cyan : 'rgba(148, 163, 184, 0.28)');
        ctx.lineWidth = isM ? 1.6 : 1.0;
        ctx.stroke();
        ctx.restore();

        drawText(ctx, 'P' + (m + 1), bx + patchW * 0.5, by + 13, {
          size: 9.6, weight: 'bold', color: isM ? C.goldBright : C.ivory, mono: true, alpha: vis
        });
        drawText(ctx, m === 0 ? '4p+12' : '16d', bx + patchW * 0.5, by + 27, {
          size: 8.2, color: m === 0 ? C.muted : (isM ? C.gold : C.cyan), mono: true, alpha: vis
        });
      }
    }

    // 13-channel stacked matrix
    var chNames = ['510880', '510050'];
    var matAlpha = Math.max(act1P * 0.55, act3P);
    for (var ch = 0; ch < 13; ch++) {
      var ry = 202 + ch * 12.2;
      var isTarget = ch < 2;
      var rowCol = ch === 0 ? C.cyan : (ch === 1 ? C.gold : 'rgba(148, 163, 184, 0.42)');
      for (var c = 0; c < 16; c++) {
        var cxCell = 472 + c * 17.5;
        var activeCell = (c === 11 || c === scanIdx);
        ctx.fillStyle = activeCell && isTarget ? (ch === 0 ? C.cyanBright : C.goldBright) : rowCol;
        ctx.globalAlpha = matAlpha * (isTarget ? 0.90 : (activeCell ? 0.62 : 0.30));
        fillRectSafe(ctx, cxCell, ry, 14.5, 8.0);
      }
      ctx.globalAlpha = 1;
      if (isTarget) {
        drawText(ctx, chNames[ch], 464, ry + 4, {
          size: 9.0, weight: 'bold', color: ch === 0 ? C.cyanBright : C.goldBright, align: 'right', mono: true, alpha: matAlpha
        });
      }
    }
    drawText(ctx, '11 协变量', 464, 290, { size: 9.0, color: C.muted, align: 'right', alpha: matAlpha });
    drawText(ctx, '(仅历史)', 464, 304, { size: 8.2, color: C.dim, align: 'right', alpha: matAlpha });

    // =========================================================================
    // OPAQUE PILLS DRAWN LAST (Safe Zone x in [24, 756], y in [22, 418])
    // =========================================================================
    drawPill(ctx, 36, 26, 234, 26, 'rgba(34, 211, 238, 0.45)', act1P);
    drawText(ctx, '13×252 因果序列 + 稳健压缩', 153, 39, { size: 10.5, weight: 'bold', color: C.cyanBright, alpha: act1P });

    drawPill(ctx, 278, 26, 94, 26, 'rgba(247, 183, 49, 0.45)', act2P);
    drawMathSafe(ctx, '(\\mu_c, s_c)', 325, 39, { size: 10.5, color: C.goldBright, align: 'center', baseline: 'middle', alpha: act2P });

    drawPill(ctx, 42, 66, 236, 22, 'rgba(251, 146, 60, 0.38)', act1P);
    drawText(ctx, '原始 ln RV₅ (252 交易日 · 含尖峰)', 160, 77, { size: 9.4, weight: 'bold', color: C.amber, alpha: act1P });

    if (act2P > 0.05) {
      drawPill(ctx, 96, 192, 216, 28, 'rgba(34, 211, 238, 0.58)', act2P);
      drawMathSafe(ctx, '\\text{arcsinh}\\!\\left(\\frac{x_{c,k}-\\mu_c}{s_c}\\right)', 204, 206, {
        size: 10.4, color: C.cyanBright, align: 'center', baseline: 'middle', alpha: act2P
      });

      drawPill(ctx, 42, 242, 244, 22, 'rgba(52, 211, 153, 0.38)', act2P);
      drawText(ctx, '压缩后序列 + 左补 4 格 (= 256 日)', 164, 253, { size: 9.4, weight: 'bold', color: C.emeraldBright, alpha: act2P });
    }

    if (act3P > 0.05) {
      drawPill(ctx, 36, 374, 336, 38, 'rgba(52, 211, 153, 0.42)', act3P);
      drawText(ctx, '252 有效日 + 4 左侧填充 = 256 = 16 × 16', 204, 393, {
        size: 10.4, weight: 'bold', color: C.emeraldBright, alpha: act3P
      });
    }

    drawPill(ctx, 410, 26, 224, 26, 'rgba(247, 183, 49, 0.45)', act3P);
    drawText(ctx, '切分为 16 个无重叠 16 日分块', 522, 39, { size: 10.4, weight: 'bold', color: C.goldBright, alpha: act3P });

    drawPill(ctx, 642, 26, 108, 26, 'rgba(167, 139, 250, 0.45)', act1P);
    drawText(ctx, '统一 Group ID', 696, 39, { size: 9.4, weight: 'bold', color: C.violetBright, alpha: act1P });

    drawPill(ctx, 444, 170, 276, 24, 'rgba(148, 163, 184, 0.32)', matAlpha);
    drawText(ctx, '13 通道并行分块 (零未来协变量)', 582, 182, { size: 9.8, weight: 'bold', color: C.ivory, alpha: matAlpha });

    if (act3P > 0.05) {
      drawPill(ctx, 410, 374, 340, 38, 'rgba(247, 183, 49, 0.42)', act3P);
      drawText(ctx, '每通道输出 16 分块 → 下一步 48 维组装', 580, 393, {
        size: 10.4, weight: 'bold', color: C.goldBright, alpha: act3P
      });
    }
  }

  root.SCENE_STUDIO['w-chronos2-step1-input-patch'] = function (el) {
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
