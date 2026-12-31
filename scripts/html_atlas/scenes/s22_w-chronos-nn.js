/**
 * Scene 22 (#w-chronos-nn): Chronos-2 + LoRA 端到端时序神经网络全景
 * Ultra-wide 3200x440 continuous 3Blue1Brown neural cinema (zoom = 1.0, 28.0s, 1 continuous shot)
 * TRUE End-to-End Physical Tensor Conduits connecting ALL 5 stages (Stage 1 -> 2 -> 3 -> 4 -> 5):
 *   Stage 1 (x=60..620):   510880 K-lines + 11 Covariates -> 5 Patches (P_1..P_5, crisis P_2) -> W_proj -> h_1..h_5
 *   Stage 2 (x=680..1260): Causal Self-Attention softmax(QK^T / sqrt(d_k))V (6x6 mask, K_2 = 0.62) -> c_t
 *   Stage 3 (x=1320..1900): LoRA Bifurcation W_0 (99%+ frozen) || A(rxd) -> r=8 -> B(dxr) (<1%) -> (+) -> h_LoRA
 *   Stage 4 (x=1960..2520): Feed-Forward ReLU (8->14->8) + Overhead Residual Skip (+x) -> (+) -> h_T
 *   Stage 5 (x=2580..3140): Conditional Quantile Head -> 9-beam fan -> ln RV_5 distribution -> e^{q_0.5} = 10.45%
 *
 * Uses math_canvas.js primitives: createStudioStage, applyTrackCamera,
 * drawTVCandles, genBrownianCandles, drawMath, measureMath, drawImpactFlash, cam.reset(ctx).
 *
 * Registers: window.SCENE_STUDIO['w-chronos-nn']
 */
(function (global) {
  'use strict';

  var WORLD_W = 3920;
  var WORLD_H = 440;
  var DURATION = 36.0;

  var C = {
    bg: '#060910',
    panel: 'rgba(13, 20, 36, 0.78)',
    pillBg: 'rgba(6, 9, 16, 0.90)',
    rail: 'rgba(148, 163, 184, 0.08)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    blue: '#38bdf8',
    slateBlue: '#60a5fa',
    gold: '#f7b731',
    goldBright: '#fde68a',
    goldPure: '#fef08a',
    amber: '#f59e0b',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    down: '#26a69a',
    emerald: '#34d399',
    purple: '#c084fc',
    purpleSoft: '#a78bfa',
    ivory: '#f8fafc',
    num: '#e2e8f0',
    title: '#94a3b8',
    muted: '#64748b',
    frost: 'rgba(125, 211, 252, 0.30)',
    whiteDash: 'rgba(248, 250, 252, 0.62)'
  };

  var FONT_UI = '"PingFang SC","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';
  var FONT_MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  // Smooth continuous tracking glide across ALL 6 physically wired stages (cx: 360 -> 3540)
  var CAM_KEYFRAMES = [
    { p: 0.00, cx: 360,  cy: 220, zoom: 1.0 },
    { p: 0.11, cx: 430,  cy: 220, zoom: 1.0 },
    { p: 0.19, cx: 970,  cy: 220, zoom: 1.0 },
    { p: 0.30, cx: 1030, cy: 220, zoom: 1.0 },
    { p: 0.39, cx: 1600, cy: 220, zoom: 1.0 },
    { p: 0.50, cx: 1660, cy: 220, zoom: 1.0 },
    { p: 0.58, cx: 2225, cy: 220, zoom: 1.0 },
    { p: 0.66, cx: 2285, cy: 220, zoom: 1.0 },
    { p: 0.73, cx: 2795, cy: 220, zoom: 1.0 },
    { p: 0.78, cx: 2795, cy: 220, zoom: 1.0 },
    { p: 0.802, cx: 3531, cy: 220, zoom: 1.0 },
    { p: 1.00, cx: 3531, cy: 220, zoom: 1.0 }
  ];

  // Exact attention row weights (Sum = 1.00; K_2 crisis patch = 0.62)
  var ATTN_ROWS = [
    { id: 1, keyLbl: '$K_1$', valLbl: '$V_1$', w: 0.11, wLbl: '0.11', crisis: false, latest: false, cells: [0.34, 0.52, 0.28, 0.44, 0.36] },
    { id: 2, keyLbl: '$K_2$', valLbl: '$V_2$', w: 0.62, wLbl: '0.62', crisis: true,  latest: false, cells: [0.96, 0.88, 0.74, 0.94, 0.82] },
    { id: 3, keyLbl: '$K_3$', valLbl: '$V_3$', w: 0.08, wLbl: '0.08', crisis: false, latest: false, cells: [0.28, 0.40, 0.34, 0.26, 0.32] },
    { id: 4, keyLbl: '$K_4$', valLbl: '$V_4$', w: 0.07, wLbl: '0.07', crisis: false, latest: false, cells: [0.24, 0.32, 0.28, 0.38, 0.28] },
    { id: 5, keyLbl: '$K_5$', valLbl: '$V_5$', w: 0.12, wLbl: '0.12', crisis: false, latest: true,  cells: [0.76, 0.80, 0.50, 0.82, 0.68] }
  ];

  var SUBTITLES = [
    {
      p0: 0.000,
      p1: 0.780,
      text: '时序基础模型 Chronos-2 首先将 $510880$ 与 $510050$ 过去 $252$ 个交易日的行情数据，连同隐含波动率、偏度、期限斜率与基差等 $11$ 维市场协变量切分为时间特征块（动画以 $5$ 块示意）并进行投影编码。接着，模型采用 Encoder-only 时间与跨变量自注意力架构捕捉历史危机记忆（动画中以第 $2$ 个危机切片的键向量 $K_2=0.62$ 示意注意力聚焦）。在此基础上，我们冻结主干网络权重，仅训练低秩微调 $\\text{LoRA}$ 旁路（秩 $r=8$，可训练参数占比低于 $1\\%$），以极低自由度防止金融日频小样本过拟合；最后，特征经过 $\\text{ReLU}$ 残差层输出对数波动率 $\\ln\\text{RV}_5$ 的条件分位数分布（动画以九条代表分位线示意），并通过 $[0.1\\%, 50\\%]$ 截断护栏防止极端外推，最终提取中位数预测 $e^{q_{0.5}}=10.45\\%$。'
    },
    {
      p0: 0.780,
      p1: 1.010,
      text: '训练上，模型自 $2015$ 年 $5$ 月起训，对 $2018$ 至 $2026$ 年按年执行 $9$ 折扩展窗口滚动微调（$F_1\\text{–}F_9$），每折均设 $\\text{Purge}\\;5\\text{d}+\\text{Embargo}\\;1\\text{d}$ 隔离带切断未来泄漏，并在 $2024$ 年起锁定全部超参数进入严格样本外检验。实测对比显示，$510880$ 与 $510050$ 的预测曲线紧密贴合真实波动，平滑相关性分别达 $0.797$ 与 $0.820$，精准捕获 $2020$ 年与 $2024$ 年危机尖峰。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Math & Drawing Helpers
  // ---------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function nY(idx, total, yTop, yBot) {
    return total <= 1 ? (yTop + yBot) * 0.5 : yTop + (idx / (total - 1)) * (yBot - yTop);
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 5, w * 0.5, h * 0.5);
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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp(o.alpha, 0, 1);
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? FONT_MONO : FONT_UI);
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.halo) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = o.haloWidth || 4.2;
      ctx.strokeStyle = o.haloColor || C.bg;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = o.color || C.num;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 11.5;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp(o.alpha, 0, 1);

    if (o.softBackdrop) {
      var wEst = sz * 2.8;
      var hEst = sz * 1.32;
      if (typeof global.measureMath === 'function') {
        var m = global.measureMath(ctx, expr, { size: sz, weight: o.weight || 'normal', mathMode: o.mathMode });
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
      if (o.backdropBorder) {
        ctx.strokeStyle = o.backdropBorder;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    if (typeof global.drawMath === 'function') {
      global.drawMath(ctx, expr, x, y, {
        size: sz,
        color: o.color || C.num,
        weight: o.weight || 'normal',
        align: align,
        baseline: baseline,
        mathMode: o.mathMode
      });
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    }
    ctx.restore();
  }

  function cubicPt(p0x, p0y, c1x, c1y, c2x, c2y, p1x, p1y, u) {
    var m = 1 - u;
    var m2 = m * m;
    var u2 = u * u;
    return {
      x: m2 * m * p0x + 3 * m2 * u * c1x + 3 * m * u2 * c2x + u2 * u * p1x,
      y: m2 * m * p0y + 3 * m2 * u * c1y + 3 * m * u2 * c2y + u2 * u * p1y
    };
  }

  function cubicTan(p0x, p0y, c1x, c1y, c2x, c2y, p1x, p1y, u) {
    var m = 1 - u;
    var dx = 3 * m * m * (c1x - p0x) + 6 * m * u * (c2x - c1x) + 3 * u * u * (p1x - c2x);
    var dy = 3 * m * m * (c1y - p0y) + 6 * m * u * (c2y - c1y) + 3 * u * u * (p1y - c2y);
    return Math.atan2(dy, dx);
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.1);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.45);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPortSocket(ctx, x, y, color, r) {
    var rad = r || 4.4;
    ctx.save();
    ctx.fillStyle = C.bg;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, rad * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawChevron(ctx, x, y, angle, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha *= (alpha !== undefined ? alpha : 0.85);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-size, -size * 0.72);
    ctx.lineTo(0, 0);
    ctx.lineTo(-size, size * 0.72);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Physical Multi-Strand Fiber-Optic Tensor Bus Primitive
  // Connects Stage k output ports physically into Stage k+1 input ports
  // ---------------------------------------------------------------------------
  function drawTensorBus(ctx, strands, t, opts) {
    var o = opts || {};
    var speed = o.speed || 0.78;
    var packetsPerStrand = o.packetsPerStrand || 2;
    var showChevrons = o.chevrons !== false;
    var activeBoost = o.activeBoost || 1.0;

    for (var i = 0; i < strands.length; i++) {
      var s = strands[i];
      var x1 = s.x1, y1 = s.y1, x2 = s.x2, y2 = s.y2;
      var col = s.color || C.cyan;
      var lw = (s.width || 1.6) * (0.92 + 0.14 * activeBoost);
      var c1x = s.c1x !== undefined ? s.c1x : lerp(x1, x2, 0.44);
      var c1y = s.c1y !== undefined ? s.c1y : y1;
      var c2x = s.c2x !== undefined ? s.c2x : lerp(x1, x2, 0.56);
      var c2y = s.c2y !== undefined ? s.c2y : y2;

      // 1. Soft luminous outer sheath
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = lw + 4.2;
      ctx.globalAlpha *= (s.glowAlpha !== undefined ? s.glowAlpha : 0.14) * activeBoost;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x2, y2);
      ctx.stroke();
      ctx.restore();

      // 2. Crisp core fiber-optic strand
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.globalAlpha *= (s.alpha !== undefined ? s.alpha : 0.76);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x2, y2);
      ctx.stroke();
      ctx.restore();

      // 3. Directional chevron along midpoint
      if (showChevrons && (s.chevron !== false)) {
        var uCh = s.chevronU !== undefined ? s.chevronU : 0.52;
        var ptCh = cubicPt(x1, y1, c1x, c1y, c2x, c2y, x2, y2, uCh);
        var angCh = cubicTan(x1, y1, c1x, c1y, c2x, c2y, x2, y2, uCh);
        drawChevron(ctx, ptCh.x, ptCh.y, angCh, s.chevronSize || 4.2, s.packetColor || C.ivory, 0.78);
      }

      // 4. Traveling luminous data packets + comet trail
      var nPkts = s.packets !== undefined ? s.packets : packetsPerStrand;
      var phaseOff = s.phase || (i * 0.19);
      for (var k = 0; k < nPkts; k++) {
        var u = ((t * (s.speed || speed) + phaseOff + k / Math.max(1, nPkts)) % 1 + 1) % 1;
        var pt = cubicPt(x1, y1, c1x, c1y, c2x, c2y, x2, y2, u);
        var uTail = Math.max(0, u - 0.085);
        var ptTail = cubicPt(x1, y1, c1x, c1y, c2x, c2y, x2, y2, uTail);

        ctx.save();
        var tg = ctx.createLinearGradient(ptTail.x, ptTail.y, pt.x, pt.y);
        tg.addColorStop(0, 'rgba(6,9,16,0)');
        tg.addColorStop(1, s.packetColor || col);
        ctx.strokeStyle = tg;
        ctx.lineWidth = lw + 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ptTail.x, ptTail.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        ctx.restore();

        drawGlowDot(ctx, pt.x, pt.y, s.packetR || 2.5, s.packetColor || C.ivory, 0.72);
      }

      // 5. Optional physical port sockets
      if (s.socketStart) drawPortSocket(ctx, x1, y1, col, s.socketR || 4.0);
      if (s.socketEnd)   drawPortSocket(ctx, x2, y2, col, s.socketR || 4.0);
    }
  }

  function drawVectorStrip(ctx, x, y, w, h, cells, vertical, palette, borderColor, glow) {
    ctx.save();
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 10;
    }
    var n = cells.length;
    var pad = 2;
    var innerW = w - pad * 2;
    var innerH = h - pad * 2;
    var gap = 1.5;

    roundRectPath(ctx, x, y, w, h, 4);
    ctx.fillStyle = 'rgba(12, 18, 34, 0.90)';
    ctx.fill();

    for (var i = 0; i < n; i++) {
      var val = clamp(cells[i], 0, 1);
      ctx.fillStyle = palette(val);
      if (vertical) {
        var ch = (innerH - gap * (n - 1)) / n;
        ctx.fillRect(x + pad, y + pad + i * (ch + gap), innerW, Math.max(1.5, ch));
      } else {
        var cw = (innerW - gap * (n - 1)) / n;
        ctx.fillRect(x + pad + i * (cw + gap), y + pad, Math.max(1.5, cw), innerH);
      }
    }

    ctx.shadowBlur = 0;
    roundRectPath(ctx, x, y, w, h, 4);
    ctx.strokeStyle = borderColor || 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function palCyan(v) {
    return 'rgba(34,211,238,' + (0.18 + 0.76 * v).toFixed(3) + ')';
  }
  function palCrimsonGold(v) {
    return v > 0.58
      ? 'rgba(247,183,49,' + (0.36 + 0.62 * v).toFixed(3) + ')'
      : 'rgba(239,83,80,' + (0.26 + 0.68 * v).toFixed(3) + ')';
  }
  function palGold(v) {
    return 'rgba(247,183,49,' + (0.24 + 0.74 * v).toFixed(3) + ')';
  }
  function palEmeraldCyan(v) {
    return v > 0.5
      ? 'rgba(52,211,153,' + (0.28 + 0.68 * v).toFixed(3) + ')'
      : 'rgba(34,211,238,' + (0.22 + 0.65 * v).toFixed(3) + ')';
  }
  function palPurpleGold(v) {
    return v > 0.68
      ? 'rgba(247,183,49,' + (0.34 + 0.62 * v).toFixed(3) + ')'
      : 'rgba(192,132,252,' + (0.24 + 0.68 * v).toFixed(3) + ')';
  }

  function drawPadlock(ctx, cx, cy, scale, strokeColor, fillColor) {
    var s = scale || 1.0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(6,9,16,0.92)';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, -2.3, 3.4, Math.PI, 0);
    ctx.stroke();

    roundRectPath(ctx, -5.2, -1.4, 10.4, 7.6, 2);
    ctx.fillStyle = fillColor || strokeColor;
    ctx.fill();

    ctx.fillStyle = C.bg;
    ctx.beginPath();
    ctx.arc(0, 1.8, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-0.55, 2.0, 1.1, 2.2);
    ctx.restore();
  }

  function drawPlusNode(ctx, x, y, r, color, ripplePhase) {
    var burst = Math.max(0, 1 - ripplePhase * 1.35);
    if (burst > 0.02) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha *= burst * 0.68;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y, r + ripplePhase * 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    var aura = ctx.createRadialGradient(x, y, 2, x, y, r * 2.1);
    aura.addColorStop(0, 'rgba(247,183,49,0.22)');
    aura.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(11, 16, 30, 0.96)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = C.ivory;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.42, y);
    ctx.lineTo(x + r * 0.42, y);
    ctx.moveTo(x, y - r * 0.42);
    ctx.lineTo(x, y + r * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Data Builders (510880 K-lines + Aligned RV5 across 5 Non-Overlapping Patches)
  // ---------------------------------------------------------------------------
  function buildFallbackRv() {
    var arr = [];
    for (var i = 0; i < 252; i++) {
      var base = 1.8 + 0.55 * Math.sin(i * 0.08) + 0.25 * Math.cos(i * 0.21);
      // Patch 2 (i ~ 50..100): sharp historical crisis volatility spike
      if (i > 52 && i < 98) {
        base += 6.2 * Math.sin(((i - 52) / 46) * Math.PI);
      } else if (i > 210) {
        base += Math.pow((i - 210) / 41, 2) * 8.2;
      }
      arr.push(clamp(base, 0.9, 11.2));
    }
    arr[251] = 10.129;
    return arr;
  }

  function buildContextCandles(rvSeries) {
    var nBars = 40; // 5 patches x 8 bars
    var step = Math.floor(rvSeries.length / nBars);
    var barRv = [];
    for (var b = 0; b < nBars; b++) {
      var i0 = b * step;
      var i1 = b === nBars - 1 ? rvSeries.length : (b + 1) * step;
      var sumRv = 0;
      for (var k = i0; k < i1; k++) sumRv += rvSeries[k];
      barRv.push(sumRv / Math.max(1, i1 - i0));
    }

    if (typeof global.genBrownianCandles === 'function') {
      var gbm = global.genBrownianCandles(nBars, {
        start: 2.88,
        end: 3.46,
        vol: 0.017,
        seed: 20241011,
        shocks: [
          { idx: 10, ret: -0.056 },
          { idx: 11, ret: 0.048 },
          { idx: 12, ret: -0.062 },
          { idx: 14, ret: 0.041 },
          { idx: 35, ret: 0.036 },
          { idx: 36, ret: 0.064 },
          { idx: 38, ret: -0.048 }
        ]
      });
      return { candles: gbm, barRv: barRv };
    }

    var candles = [];
    var price = 2.88;
    for (var j = 0; j < nBars; j++) {
      var avgRv = barRv[j];
      var wave = Math.sin(j * 0.72) * 0.55 + Math.cos(j * 1.43) * 0.45;
      var shock = (j >= 9 && j <= 14) ? (j % 2 === 0 ? -0.052 : 0.044) : (j >= 35 ? (j === 36 ? 0.062 : -0.036) : 0);
      var ret = wave * (avgRv / 100) * 0.8 + shock;
      var openP = price;
      var closeP = clamp(openP * (1 + ret), 2.35, 3.68);
      var wickScale = (avgRv / 100) * 0.72 + 0.007;
      var highP = Math.max(openP, closeP) * (1 + wickScale * (0.4 + 0.3 * Math.abs(Math.sin(j * 2.1))));
      var lowP = Math.min(openP, closeP) * (1 - wickScale * (0.4 + 0.3 * Math.abs(Math.cos(j * 1.7))));
      candles.push({ o: openP, h: highP, l: lowP, c: closeP });
      price = closeP;
    }
    return { candles: candles, barRv: barRv };
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  global.SCENE_STUDIO = global.SCENE_STUDIO || {};

  global.SCENE_STUDIO['w-chronos-nn'] = function (el, data) {
    var d = data || (global.ATLAS_DATA || {});
    var chronos = (d.chronos_252d_real && Array.isArray(d.chronos_252d_real.rv_5d_pct))
      ? d.chronos_252d_real
      : { rv_5d_pct: buildFallbackRv(), end_rv5_pct: 10.129 };

    var rvSeries = chronos.rv_5d_pct;
    var nDays = rvSeries.length;
    var endRv = typeof chronos.end_rv5_pct === 'number' ? chronos.end_rv5_pct : rvSeries[nDays - 1];

    var fhs = d.fhs_6scenarios_real || {};
    var targetMedian = typeof fhs.sigma_hat_spot === 'number' ? fhs.sigma_hat_spot * 100 : 10.4505;

    var bus = global.STORY_BUS;
    if (bus && typeof bus.emit === 'function') {
      bus.emit('sigma_hat', targetMedian / 100);
    }

    var ctxPack = buildContextCandles(rvSeries);
    var candles = ctxPack.candles;
    var barRv = ctxPack.barRv;
    var kMinP = Infinity, kMaxP = -Infinity;
    for (var ci = 0; ci < candles.length; ci++) {
      var ch = candles[ci].h !== undefined ? candles[ci].h : candles[ci].high;
      var cl = candles[ci].l !== undefined ? candles[ci].l : candles[ci].low;
      if (ch > kMaxP) kMaxP = ch;
      if (cl < kMinP) kMinP = cl;
    }
    if (!isFinite(kMinP) || !isFinite(kMaxP) || kMaxP <= kMinP) {
      kMinP = 2.40;
      kMaxP = 3.60;
    }
    var kMidP = (kMinP + kMaxP) * 0.5;

    global.createStudioStage(el, {
      subtitles: SUBTITLES,
      height: WORLD_H,
      duration: DURATION,
      draw: function (ctx, w, h, t, p) {
        // Deep #060910 canvas
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = global.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, CAM_KEYFRAMES, p);
        cam.apply(ctx);
        var pArch = clamp(p / 0.78, 0, 1);
        var pCmp = clamp((p - 0.78) / 0.22, 0, 1);

        // Continuous architectural blueprint rails across the full 3920px pipeline
        ctx.save();
        ctx.strokeStyle = C.rail;
        ctx.lineWidth = 1;
        for (var ry = 68; ry <= 368; ry += 75) {
          ctx.beginPath();
          ctx.moveTo(40, ry);
          ctx.lineTo(WORLD_W - 40, ry);
          ctx.stroke();
        }
        ctx.restore();

        // Subtle continuous top telemetry spine linking all 6 stages
        var waveX = lerp(160, 3820, p);
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.14)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(64, 38);
        ctx.lineTo(3856, 38);
        ctx.stroke();

        var progGrad = ctx.createLinearGradient(64, 38, waveX, 38);
        progGrad.addColorStop(0, 'rgba(34,211,238,0.45)');
        progGrad.addColorStop(0.65, 'rgba(247,183,49,0.75)');
        progGrad.addColorStop(1, C.goldPure);
        ctx.strokeStyle = progGrad;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(64, 38);
        ctx.lineTo(clamp(waveX, 64, 3856), 38);
        ctx.stroke();
        drawGlowDot(ctx, clamp(waveX, 64, 3856), 38, 2.8, C.goldPure, 0.75);
        ctx.restore();

        // Gentle proximity highlight boost (NEVER hides any stage -> 100% continuous!)
        function stageBoost(centerX) {
          var dist = Math.abs(cam.cx - centerX);
          return 0.75 + 0.25 * clamp(1 - dist / 900, 0, 1);
        }

        // =====================================================================
        // STAGE 1 (x = 60..620): 510880 K-lines + 11 Covariates -> P_1..P_5 -> W_proj -> h_1..h_5
        // =====================================================================
        var b1 = stageBoost(340);
        drawTag(ctx, '① 分块投影 · Patching', 64, 22, { size: 11.5, color: C.cyanBright, weight: '700' });
        dm(ctx, '$P_1 \\ldots P_5 \\to h_i \\in \\mathbb{R}^d$', 608, 22, {
          size: 11.2, color: C.goldBright, align: 'right', weight: 'bold'
        });

        var chartX = 88, chartW = 280;
        var kTopY = 58, kH = 74;
        var rvSubY = 138, rvSubH = 50;
        var nPatch = 5, pGap = 5;
        var patchW = (chartW - pGap * (nPatch - 1)) / nPatch;
        var patchPorts = [];

        for (var pc = 0; pc < nPatch; pc++) {
          var px = chartX + pc * (patchW + pGap);
          var isCrisisP = pc === 1;
          var isLatestP = pc === 4;

          roundRectPath(ctx, px, kTopY - 3, patchW, (rvSubY + rvSubH) - kTopY + 7, 4);
          ctx.fillStyle = isCrisisP
            ? 'rgba(239,83,80,0.12)'
            : (isLatestP ? 'rgba(52,211,153,0.09)' : 'rgba(15,23,42,0.56)');
          ctx.strokeStyle = isCrisisP
            ? C.crimson
            : (isLatestP ? C.emerald : 'rgba(56,189,248,0.28)');
          ctx.lineWidth = isCrisisP ? 1.6 : (isLatestP ? 1.35 : 0.9);
          ctx.fill();
          ctx.stroke();

          dm(ctx, '$P_' + (pc + 1) + '$', px + patchW * 0.5, rvSubY + rvSubH + 14, {
            size: 10.5,
            color: isCrisisP ? C.crimsonBright : (isLatestP ? C.emerald : C.cyanBright),
            weight: (isCrisisP || isLatestP) ? 'bold' : 'normal'
          });
          if (isCrisisP) {
            drawTag(ctx, '危机块', px + patchW * 0.5, rvSubY + rvSubH + 27, {
              size: 9.0, color: C.crimsonBright, align: 'center', weight: '700'
            });
          }

          patchPorts.push({
            x: px + patchW,
            y: kTopY + 18 + pc * 24,
            crisis: isCrisisP,
            latest: isLatestP
          });
        }

        if (typeof global.drawTVCandles === 'function') {
          global.drawTVCandles(ctx, candles, chartX, kTopY, chartW, kH, {
            gridLines: 3,
            upColor: C.crimson,
            downColor: C.down,
            highlightIdx: [8, 9, 10, 11, 12, 13, 14, 15],
            highlightColor: 'rgba(239,83,80,0.11)'
          });
        }
        drawTag(ctx, '价格(元)', chartX - 4, 48, { size: 8.5, color: C.title, align: 'right' });
        drawTag(ctx, kMaxP.toFixed(2), chartX - 5, kTopY + 3, { size: 8.0, color: C.title, align: 'right', mono: true });
        drawTag(ctx, kMidP.toFixed(2), chartX - 5, kTopY + kH * 0.5, { size: 8.0, color: C.title, align: 'right', mono: true });
        drawTag(ctx, kMinP.toFixed(2), chartX - 5, kTopY + kH - 3, { size: 8.0, color: C.title, align: 'right', mono: true });
        drawTag(ctx, '510880', chartX + 2, 48, { size: 9.5, color: C.title, mono: true });
        drawTag(ctx, '252日 · 5块示意', chartX + chartW - 2, 48, { size: 9.5, color: C.goldBright, align: 'right' });

        // RV5 aligned strip
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(chartX, rvSubY - 3);
        ctx.lineTo(chartX + chartW, rvSubY - 3);
        ctx.stroke();

        var maxRv = 12.0;
        var barStep = chartW / barRv.length;
        for (var bi = 0; bi < barRv.length; bi++) {
          var bh = (clamp(barRv[bi], 0, maxRv) / maxRv) * (rvSubH - 12);
          var bx = chartX + bi * barStep + 1;
          var isP2Bar = bi >= 8 && bi <= 15;
          var isP5Bar = bi >= 32;
          ctx.fillStyle = isP2Bar
            ? 'rgba(239,83,80,0.42)'
            : (isP5Bar ? 'rgba(247,183,49,0.38)' : 'rgba(56,189,248,0.22)');
          ctx.fillRect(bx, rvSubY + rvSubH - bh, Math.max(2, barStep - 1.8), bh);
        }

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        for (var ri = 0; ri < nDays; ri++) {
          var rvx = chartX + 2 + (ri / (nDays - 1)) * (chartW - 4);
          var rvy = rvSubY + rvSubH - (clamp(rvSeries[ri], 0, maxRv) / maxRv) * (rvSubH - 12);
          if (ri === 0) ctx.moveTo(rvx, rvy);
          else ctx.lineTo(rvx, rvy);
        }
        ctx.stroke();

        dm(ctx, '$\\text{RV}_5$', chartX + 4, rvSubY + 8, { size: 9.2, color: C.cyanBright, align: 'left' });
        dm(ctx, '$' + endRv.toFixed(2) + '\\%$', chartX + chartW - 4, rvSubY + 8, { size: 9.2, color: C.gold, weight: 'bold', align: 'right' });
        drawTag(ctx, '5日波%', chartX - 4, rvSubY + 2, { size: 8.0, color: C.cyanBright, align: 'right' });
        drawTag(ctx, '12%', chartX - 5, rvSubY + 12, { size: 7.8, color: C.title, align: 'right', mono: true });
        drawTag(ctx, '6%', chartX - 5, rvSubY + 12 + (rvSubH - 12) * 0.5, { size: 7.8, color: C.title, align: 'right', mono: true });
        drawTag(ctx, '0%', chartX - 5, rvSubY + rvSubH - 2, { size: 7.8, color: C.title, align: 'right', mono: true });

        // 11 Covariates compact 2-column matrix (x = 64..368, y = 242..392)
        drawTag(ctx, '11 维市场协变量', 64, 246, { size: 10.0, color: C.cyanBright, weight: '700' });
        var covColA = ['IV 41%', '认沽-认购差', '偏度', '期限斜率', '成交量PCR', '持仓PCR'];
        var covColB = ['IH贴水', 'IF贴水', 'SHIBOR', '成交量', '20日波'];
        var covOutPorts = [];

        for (var ca = 0; ca < covColA.length; ca++) {
          var cay = 268 + ca * 21;
          var isIv = ca === 0;
          ctx.fillStyle = isIv ? C.gold : C.blue;
          ctx.beginPath();
          ctx.arc(72, cay, 3.0, 0, Math.PI * 2);
          ctx.fill();
          drawTag(ctx, covColA[ca], 80, cay, { size: 9.4, color: isIv ? C.goldBright : C.num });
          if (ca % 2 === 0) covOutPorts.push({ x: 368, y: cay, gold: isIv });
        }
        for (var cb = 0; cb < covColB.length; cb++) {
          var cby = 268 + cb * 21;
          ctx.fillStyle = C.cyan;
          ctx.beginPath();
          ctx.arc(224, cby, 3.0, 0, Math.PI * 2);
          ctx.fill();
          drawTag(ctx, covColB[cb], 232, cby, { size: 9.4, color: C.num });
        }
        // Clean covariate collector bus bar on right edge of covariate grid
        ctx.strokeStyle = 'rgba(56,189,248,0.34)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(368, 264);
        ctx.lineTo(368, 376);
        ctx.stroke();

        // Linear Projection Gate W_proj (x = 434..472, y = 78..362)
        var projX = 436, projW = 36, projTop = 78, projH = 286;
        roundRectPath(ctx, projX, projTop, projW, projH, 8);
        var projGrad = ctx.createLinearGradient(projX, projTop, projX + projW, projTop + projH);
        projGrad.addColorStop(0, 'rgba(34,211,238,0.16)');
        projGrad.addColorStop(0.5, 'rgba(247,183,49,0.16)');
        projGrad.addColorStop(1, 'rgba(52,211,153,0.16)');
        ctx.fillStyle = projGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(103,232,249,0.52)';
        ctx.lineWidth = 1.35;
        ctx.stroke();

        // Subtle internal matrix grid lines inside W_proj
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 0.8;
        for (var pg = 1; pg < 9; pg++) {
          var pgy = projTop + (pg / 9) * projH;
          ctx.beginPath();
          ctx.moveTo(projX + 4, pgy);
          ctx.lineTo(projX + projW - 4, pgy);
          ctx.stroke();
        }
        dm(ctx, '$W_{\\text{proj}}$', projX + projW * 0.5, 62, {
          size: 11.8, color: C.goldBright, weight: 'bold'
        });
        dm(ctx, '$h_i = W_{\\text{proj}} P_i + b$', projX + projW * 0.5, 386, {
          size: 10.6, color: C.title
        });

        // Curved fibers from 5 Patches + Covariates into W_proj
        var s1InStrands = [];
        for (var sp = 0; sp < 5; sp++) {
          var pp = patchPorts[sp];
          s1InStrands.push({
            x1: chartX + chartW,
            y1: kTopY + 14 + sp * 28,
            x2: projX,
            y2: 96 + sp * 42,
            color: pp.crisis ? C.crimson : (pp.latest ? C.emerald : C.cyan),
            packetColor: pp.crisis ? C.goldPure : C.cyanBright,
            width: pp.crisis ? 2.1 : 1.3,
            packets: pp.crisis ? 2 : 1,
            chevron: false,
            phase: sp * 0.17,
            socketEnd: true,
            socketR: 3.2
          });
        }
        for (var sc = 0; sc < covOutPorts.length; sc++) {
          s1InStrands.push({
            x1: covOutPorts[sc].x,
            y1: covOutPorts[sc].y,
            x2: projX,
            y2: 288 + sc * 28,
            color: covOutPorts[sc].gold ? C.gold : C.blue,
            packetColor: C.goldBright,
            width: 1.25,
            packets: 1,
            chevron: false,
            phase: 0.1 + sc * 0.28,
            socketStart: true,
            socketEnd: true,
            socketR: 3.0
          });
        }
        drawTensorBus(ctx, s1InStrands, t, { speed: 0.72, activeBoost: b1 });

        // 5 Glowing Output Token Vectors h_1..h_5 (x = 532..606, y = 96..344)
        var tokX = 534, tokW = 54, tokH = 24;
        var tokYs = [100, 160, 220, 280, 340];
        var s1OutStrands = [];
        for (var tk = 0; tk < 5; tk++) {
          var rowT = ATTN_ROWS[tk];
          s1OutStrands.push({
            x1: projX + projW,
            y1: 100 + tk * 60,
            x2: tokX,
            y2: tokYs[tk],
            color: rowT.crisis ? C.crimson : (rowT.latest ? C.emerald : C.cyan),
            packetColor: rowT.crisis ? C.goldPure : C.ivory,
            width: rowT.crisis ? 2.2 : 1.4,
            packets: 1,
            chevron: false,
            phase: tk * 0.15
          });
        }
        drawTensorBus(ctx, s1OutStrands, t, { speed: 0.85, activeBoost: b1 });

        for (var tk2 = 0; tk2 < 5; tk2++) {
          var rTok = ATTN_ROWS[tk2];
          var ty = tokYs[tk2];
          drawVectorStrip(
            ctx, tokX, ty - tokH * 0.5, tokW, tokH, rTok.cells, false,
            rTok.crisis ? palCrimsonGold : (rTok.latest ? palEmeraldCyan : palCyan),
            rTok.crisis ? C.crimsonBright : (rTok.latest ? C.emerald : C.cyan),
            rTok.crisis ? 'rgba(239,83,80,0.42)' : null
          );
          dm(ctx, '$h_' + (tk2 + 1) + '$', tokX + tokW * 0.5, ty - 20, {
            size: 10.6,
            color: rTok.crisis ? C.goldBright : (rTok.latest ? C.emerald : C.cyanBright),
            weight: (rTok.crisis || rTok.latest) ? 'bold' : 'normal'
          });
          drawPortSocket(ctx, tokX + tokW + 10, ty, rTok.crisis ? C.gold : (rTok.latest ? C.emerald : C.cyan), 4.0);
        }

        // =====================================================================
        // CONDUIT 1 -> 2 (x = 598..688): 5 Glowing Token Strands plug directly into K_1..K_5 & Q_t
        // =====================================================================
        var kPortX = 688;
        var kRowYs = [100, 152, 204, 256, 308];
        var qPortY = 362;
        var bus12 = [];

        for (var b12 = 0; b12 < 5; b12++) {
          var r12 = ATTN_ROWS[b12];
          bus12.push({
            x1: tokX + tokW + 10,
            y1: tokYs[b12],
            x2: kPortX,
            y2: kRowYs[b12],
            color: r12.crisis ? C.gold : (r12.latest ? C.emerald : C.cyan),
            packetColor: r12.crisis ? C.goldPure : C.ivory,
            width: r12.crisis ? 2.8 : 1.5,
            packets: r12.crisis ? 3 : 1,
            packetR: r12.crisis ? 3.0 : 2.1,
            phase: b12 * 0.18,
            chevronU: 0.54,
            socketEnd: true,
            socketR: 3.8
          });
        }
        // Bifurcated latest token h_5 -> Q_t query port
        bus12.push({
          x1: tokX + tokW + 10,
          y1: tokYs[4],
          x2: kPortX,
          y2: qPortY,
          color: C.goldBright,
          packetColor: C.goldPure,
          width: 2.2,
          packets: 2,
          phase: 0.42,
          chevronU: 0.56,
          socketEnd: true,
          socketR: 4.2
        });
        drawTensorBus(ctx, bus12, t, { speed: 0.82, activeBoost: stageBoost(644) });
        dm(ctx, '$h_1\\ldots h_5$', 644, 62, {
          size: 10.6, color: C.cyanBright, weight: 'bold', softBackdrop: true, padX: 5, padY: 2
        });

        // =====================================================================
        // STAGE 2 (x = 680..1260): Causal Self-Attention (6x6 Mask + K_2 = 0.62 -> c_t)
        // =====================================================================
        var b2 = stageBoost(970);
        drawTag(ctx, '② 时间/跨变量自注意力 · Self-Attention', 690, 22, { size: 11.5, color: C.cyanBright, weight: '700' });
        dm(ctx, '$\\text{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V$', 1252, 22, {
          size: 10.6, color: C.goldBright, align: 'right', weight: 'bold'
        });

        // Left Input Strips: K_1..K_5 + Q_t
        var kvStripX = 695, kvStripW = 36, kvStripH = 17;
        for (var ki = 0; ki < 5; ki++) {
          var rk = ATTN_ROWS[ki];
          var ky = kRowYs[ki];
          drawVectorStrip(
            ctx, kvStripX, ky - kvStripH * 0.5, kvStripW, kvStripH, rk.cells, false,
            rk.crisis ? palCrimsonGold : (rk.latest ? palEmeraldCyan : palCyan),
            rk.crisis ? C.crimsonBright : (rk.latest ? C.emerald : C.cyan),
            rk.crisis ? 'rgba(239,83,80,0.40)' : null
          );
          dm(ctx, rk.keyLbl, kvStripX + kvStripW + 5, ky, {
            size: 10.6,
            color: rk.crisis ? C.goldPure : (rk.latest ? C.emerald : C.cyanBright),
            align: 'left',
            weight: rk.crisis ? 'bold' : 'normal'
          });
        }
        // Current Query Q_t strip
        drawVectorStrip(
          ctx, kvStripX, qPortY - 10, kvStripW, 20, [0.86, 0.92, 0.54, 0.88, 0.78], false,
          palGold, C.goldPure, 'rgba(247,183,49,0.45)'
        );
        dm(ctx, '$Q_t$', kvStripX + kvStripW + 5, qPortY, {
          size: 11.2, color: C.goldPure, align: 'left', weight: 'bold'
        });

        // Curved query-to-key similarity fibers from Q_t / K_1..K_5 feeding into 6x6 causal mask
        var matX = 826, matY = 86, cellS = 26;
        var qkStrands = [];
        for (var qki = 0; qki < 5; qki++) {
          var rqk = ATTN_ROWS[qki];
          qkStrands.push({
            x1: kvStripX + kvStripW + 25,
            y1: kRowYs[qki],
            x2: matX - 24,
            y2: matY + (qki + 0.5) * cellS,
            color: rqk.crisis ? C.gold : 'rgba(56,189,248,0.45)',
            packetColor: rqk.crisis ? C.goldPure : C.cyanBright,
            width: rqk.crisis ? 2.4 : 1.0,
            packets: rqk.crisis ? 2 : 1,
            chevron: false,
            alpha: rqk.crisis ? 0.92 : 0.42,
            phase: qki * 0.2
          });
        }
        // Query Q_t routes right into bottom row of 6x6 causal matrix
        qkStrands.push({
          x1: kvStripX + kvStripW + 25,
          y1: qPortY,
          x2: matX - 24,
          y2: matY + 5.5 * cellS,
          color: C.gold,
          packetColor: C.goldPure,
          width: 2.2,
          packets: 2,
          chevron: false,
          phase: 0.33
        });
        drawTensorBus(ctx, qkStrands, t, { speed: 0.75, activeBoost: b2 });

        // 6x6 Causal Attention Matrix (P_1..P_5 + Q_t, future masked)
        var pLabs = ['P_1', 'P_2', 'P_3', 'P_4', 'P_5', 'Q_t'];
        var pulseSync = 0.5 + 0.5 * Math.sin(t * 4.2);

        for (var axIdx = 0; axIdx < 6; axIdx++) {
          var isKeyP = axIdx === 1 || axIdx === 5;
          dm(ctx, '$' + pLabs[axIdx] + '$', matX + (axIdx + 0.5) * cellS - 1, matY - 12, {
            size: 9.6,
            color: axIdx === 1 ? C.goldPure : (isKeyP ? C.goldBright : C.title),
            weight: isKeyP ? 'bold' : 'normal'
          });
          dm(ctx, '$' + pLabs[axIdx] + '$', matX - 6, matY + (axIdx + 0.5) * cellS - 1, {
            size: 9.6,
            color: axIdx === 5 ? C.goldPure : (axIdx === 1 ? C.crimsonBright : C.title),
            align: 'right',
            weight: isKeyP ? 'bold' : 'normal'
          });
        }

        for (var mr = 0; mr < 6; mr++) {
          for (var mc = 0; mc < 6; mc++) {
            var isFuture = mc > mr;
            var cellVal = isFuture ? 0 : (mr === 5 ? (mc < 5 ? ATTN_ROWS[mc].w : 0.14) : (mr === mc ? 0.34 : 0.08));
            var isHotCell = mr === 5 && mc === 1;
            var cxCell = matX + mc * cellS;
            var cyCell = matY + mr * cellS;

            if (isFuture) {
              ctx.fillStyle = 'rgba(15,23,42,0.44)';
              ctx.fillRect(cxCell, cyCell, cellS - 2, cellS - 2);
              // Subtle diagonal causal mask hatch
              ctx.strokeStyle = 'rgba(100,116,139,0.22)';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(cxCell + 3, cyCell + cellS - 5);
              ctx.lineTo(cxCell + cellS - 5, cyCell + 3);
              ctx.stroke();
            } else if (isHotCell) {
              var hotA = 0.68 + 0.28 * pulseSync;
              ctx.fillStyle = 'rgba(247,183,49,' + hotA.toFixed(2) + ')';
              ctx.fillRect(cxCell, cyCell, cellS - 2, cellS - 2);
              drawTag(ctx, '.62', cxCell + (cellS - 2) * 0.5, cyCell + (cellS - 2) * 0.5, {
                size: 8.8, color: C.bg, weight: '800', align: 'center', mono: true
              });
            } else {
              var cA = 0.12 + cellVal * 0.72;
              ctx.fillStyle = 'rgba(34,211,238,' + cA.toFixed(2) + ')';
              ctx.fillRect(cxCell, cyCell, cellS - 2, cellS - 2);
            }

            ctx.strokeStyle = isHotCell ? C.goldPure : 'rgba(148,163,184,0.18)';
            ctx.lineWidth = isHotCell ? (1.4 + 0.7 * pulseSync) : 0.75;
            ctx.strokeRect(cxCell, cyCell, cellS - 2, cellS - 2);
          }
        }
        drawTag(ctx, '未来掩码 −∞', matX + 6 * cellS - 2, matY - 26, {
          size: 9.2, color: C.muted, align: 'right'
        });

        // Token Recall Arcs below 6x6 Matrix: P_2 (0.62) blazing into Q_t
        var arcY = 336, arcX0 = 816, arcW = 176;
        function aSlot(idx) { return arcX0 + (idx + 0.5) * (arcW / 6); }

        for (var as = 0; as < 6; as++) {
          var axS = aSlot(as);
          var isHiSlot = as === 1 || as === 5;
          roundRectPath(ctx, axS - 13, arcY, 26, 20, 4);
          ctx.fillStyle = as === 1 ? 'rgba(247,183,49,0.24)' : (as === 5 ? 'rgba(52,211,153,0.20)' : 'rgba(15,23,42,0.75)');
          ctx.strokeStyle = as === 1 ? C.gold : (as === 5 ? C.emerald : 'rgba(148,163,184,0.28)');
          ctx.lineWidth = isHiSlot ? 1.4 : 0.9;
          ctx.fill();
          ctx.stroke();
          dm(ctx, '$' + pLabs[as] + '$', axS, arcY + 10, {
            size: 9.2, color: as === 1 ? C.goldPure : (as === 5 ? C.emerald : C.title)
          });
        }

        var qDstX = aSlot(5);
        var flowPh = (t * 0.68) % 1;
        for (var aa = 0; aa < 5; aa++) {
          var srcAx = aSlot(aa);
          var wAA = ATTN_ROWS[aa].w;
          var hiAA = aa === 1;
          var ctrlY = arcY - (16 + (5 - aa) * 10);
          ctx.save();
          ctx.strokeStyle = hiAA ? C.gold : C.cyan;
          ctx.lineWidth = hiAA ? 3.2 : (0.7 + wAA * 4.5);
          ctx.globalAlpha *= (hiAA ? 0.92 : 0.28);
          if (hiAA) {
            ctx.shadowColor = 'rgba(247,183,49,0.55)';
            ctx.shadowBlur = 8;
          }
          ctx.beginPath();
          ctx.moveTo(srcAx, arcY);
          ctx.quadraticCurveTo((srcAx + qDstX) * 0.5, ctrlY, qDstX, arcY);
          ctx.stroke();
          ctx.restore();

          var pCnt = hiAA ? 4 : 1;
          for (var piA = 0; piA < pCnt; piA++) {
            var uA = (flowPh + piA / pCnt) % 1;
            var bxA = (1 - uA) * (1 - uA) * srcAx + 2 * (1 - uA) * uA * ((srcAx + qDstX) * 0.5) + uA * uA * qDstX;
            var byA = (1 - uA) * (1 - uA) * arcY + 2 * (1 - uA) * uA * ctrlY + uA * uA * arcY;
            drawGlowDot(ctx, bxA, byA, hiAA ? 2.8 : 1.7, hiAA ? C.goldPure : C.cyanBright, 0.7);
          }
        }
        drawTag(ctx, '危机聚焦 0.62(示意)', aSlot(1) + 18, arcY + 33, {
          size: 9.8, color: C.goldPure, align: 'center', weight: '700'
        });

        // Softmax Weight Bars (alpha_{t,j}) + Weighted Value Aggregation -> Context Vector c_t
        var barX = 1018, barMaxW = 84;
        var ctX = 1208, ctY = 148, ctW = 26, ctH = 120, ctMidY = ctY + ctH * 0.5;
        dm(ctx, '权重 $\\alpha_{t,j}$', barX + barMaxW * 0.5, 66, {
          size: 10.6, color: C.goldBright, weight: 'bold'
        });

        var valStrands = [];
        for (var vi = 0; vi < 5; vi++) {
          var rv = ATTN_ROWS[vi];
          var vy = kRowYs[vi];
          var bw = Math.max(8, rv.w * 130); // 0.62 -> 80.6px

          // Matrix -> Weight Bar connector
          ctx.strokeStyle = rv.crisis ? 'rgba(247,183,49,0.48)' : 'rgba(148,163,184,0.16)';
          ctx.lineWidth = rv.crisis ? 1.8 : 0.9;
          ctx.beginPath();
          ctx.moveTo(matX + 6 * cellS + 2, matY + (vi + 0.5) * cellS);
          ctx.bezierCurveTo(matX + 6 * cellS + 16, matY + (vi + 0.5) * cellS, barX - 16, vy, barX - 2, vy);
          ctx.stroke();

          // Bar track & fill
          roundRectPath(ctx, barX, vy - 7, barMaxW, 14, 3);
          ctx.fillStyle = 'rgba(148,163,184,0.09)';
          ctx.fill();

          roundRectPath(ctx, barX, vy - 7, bw, 14, 3);
          if (rv.crisis) {
            var cg2 = ctx.createLinearGradient(barX, vy, barX + bw, vy);
            cg2.addColorStop(0, C.crimson);
            cg2.addColorStop(1, C.gold);
            ctx.fillStyle = cg2;
          } else {
            ctx.fillStyle = 'rgba(56,189,248,0.48)';
          }
          ctx.fill();

          drawTag(ctx, rv.wLbl, barX + barMaxW + 6, vy, {
            size: rv.crisis ? 11.2 : 9.8,
            color: rv.crisis ? C.goldPure : C.title,
            weight: rv.crisis ? '700' : '500',
            mono: true
          });
          if (rv.crisis) {
            drawTag(ctx, '主导危机权重', barX + 44, vy + 18, {
              size: 9.2, color: C.crimsonBright, align: 'center', weight: '700'
            });
          }

          // Weighted V_j convergence strands into c_t
          valStrands.push({
            x1: barX + barMaxW + 38,
            y1: vy,
            x2: ctX - 4,
            y2: ctY + 14 + vi * 23,
            color: rv.crisis ? C.gold : C.purpleSoft,
            packetColor: rv.crisis ? C.goldPure : C.purple,
            width: rv.crisis ? 3.0 : (0.9 + rv.w * 3.5),
            packets: rv.crisis ? 3 : 1,
            packetR: rv.crisis ? 3.0 : 1.8,
            chevron: false,
            alpha: rv.crisis ? 0.94 : 0.44,
            phase: vi * 0.19
          });
        }
        drawTensorBus(ctx, valStrands, t, { speed: 0.86, activeBoost: b2 });

        // Context Output Vector c_t (x = 1206..1234, y = 148..268)
        drawVectorStrip(
          ctx, ctX, ctY, ctW, ctH, [0.90, 0.84, 0.72, 0.88, 0.76, 0.86], true,
          palCrimsonGold, C.gold, 'rgba(247,183,49,0.48)'
        );
        dm(ctx, '$c_t$', ctX + ctW * 0.5, ctY - 16, {
          size: 13.0, color: C.goldPure, weight: 'bold'
        });
        dm(ctx, '$\\sum \\alpha_{t,j} V_j$', ctX + ctW * 0.5, ctY + ctH + 18, {
          size: 10.6, color: C.goldBright, weight: 'bold'
        });
        var ctOutX = ctX + ctW + 10;
        for (var cto = 0; cto < 5; cto++) {
          drawPortSocket(ctx, ctOutX, ctY + 16 + cto * 22, cto === 2 ? C.goldPure : C.gold, 3.6);
        }

        // =====================================================================
        // CONDUIT 2 -> 3 (x = 1244..1348): Context c_t Bus plugs straight into Stage 3 Split Manifold
        // =====================================================================
        var splitX = 1348, splitY = ctMidY;
        var bus23 = [];
        for (var b23 = 0; b23 < 5; b23++) {
          var isMid23 = b23 === 2;
          bus23.push({
            x1: ctOutX,
            y1: ctY + 16 + b23 * 22,
            x2: splitX,
            y2: splitY + (b23 - 2) * 4,
            color: isMid23 ? C.goldPure : (b23 < 2 ? C.blue : C.gold),
            packetColor: C.goldPure,
            width: isMid23 ? 2.5 : 1.4,
            packets: isMid23 ? 2 : 1,
            phase: b23 * 0.16,
            chevron: isMid23,
            chevronU: 0.52,
            chevronSize: 5.0
          });
        }
        drawTensorBus(ctx, bus23, t, { speed: 0.88, activeBoost: stageBoost(1296) });
        dm(ctx, '$c_t$', 1296, 134, {
          size: 11.4, color: C.goldPure, weight: 'bold', softBackdrop: true, padX: 6, padY: 2
        });

        // =====================================================================
        // STAGE 3 (x = 1320..1900): LoRA Bifurcation W_0 (99%+ frozen) || A -> r=8 -> B (<1%) -> (+)
        // =====================================================================
        var b3 = stageBoost(1610);
        drawTag(ctx, '③ LoRA 低秩微调 · Low-Rank Adaptation', 1332, 22, { size: 11.5, color: C.goldBright, weight: '700' });
        dm(ctx, '$h = W_0 x + B(A x),\\; r = 8$', 1894, 22, {
          size: 11.2, color: C.goldPure, align: 'right', weight: 'bold'
        });

        // Physical Bifurcation Socket at Stage 3 entry
        drawPortSocket(ctx, splitX, splitY, C.goldPure, 6.2);

        // Upper Branch geometry: Frozen W_0 matrix
        var w0X = 1478, w0Y = 74, w0W = 160, w0H = 104, w0MidY = w0Y + w0H * 0.5;
        // Lower Branch geometry: Gold LoRA A -> r=8 -> B
        var aX = 1422, aY = 282, aW = 94, aH = 26, aMidY = aY + aH * 0.5;
        var zX = 1546, zY = 278, zW = 20, zH = 34;
        var bX = 1598, bY = 242, bW = 28, bH = 106;
        // Re-convergence (+) node
        var plus1X = 1776, plus1Y = splitY;
        var loraOutX = 1854, loraOutW = 26, loraOutY = 148, loraOutH = 120;

        // Bifurcation pipes: split -> W_0 (upper) & split -> A (lower)
        drawTensorBus(ctx, [
          {
            x1: splitX + 4, y1: splitY - 5,
            x2: w0X - 4, y2: w0MidY,
            c1x: splitX + 42, c1y: splitY - 6,
            c2x: w0X - 46, c2y: w0MidY,
            color: C.slateBlue, packetColor: C.cyanBright,
            width: 2.2, packets: 2, phase: 0.0, chevronU: 0.56,
            socketEnd: true, socketR: 4.0
          },
          {
            x1: splitX + 4, y1: splitY + 5,
            x2: aX - 4, y2: aMidY,
            c1x: splitX + 32, c1y: splitY + 6,
            c2x: aX - 36, c2y: aMidY,
            color: C.gold, packetColor: C.goldPure,
            width: 2.6, packets: 2, phase: 0.25, chevronU: 0.56,
            socketEnd: true, socketR: 4.0
          }
        ], t, { speed: 0.84, activeBoost: b3 });

        // Upper Frozen W_0 Matrix Lattice (8x6 frosted slate-blue grid)
        roundRectPath(ctx, w0X, w0Y, w0W, w0H, 6);
        ctx.fillStyle = 'rgba(30, 58, 138, 0.22)';
        ctx.fill();

        var cw0 = (w0W - 12) / 8, ch0 = (w0H - 12) / 6;
        for (var wr = 0; wr < 6; wr++) {
          for (var wc = 0; wc < 8; wc++) {
            var shW = 0.14 + 0.22 * (0.5 + 0.5 * Math.sin(wr * 1.9 + wc * 2.1));
            ctx.fillStyle = 'rgba(96,165,250,' + shW.toFixed(3) + ')';
            ctx.fillRect(w0X + 6 + wc * cw0 + 0.8, w0Y + 6 + wr * ch0 + 0.8, cw0 - 1.6, ch0 - 1.6);
          }
        }
        // Subtle frosted diagonal hatch
        ctx.save();
        ctx.strokeStyle = C.frost;
        ctx.lineWidth = 0.85;
        for (var fhi = 0; fhi < 5; fhi++) {
          var fhx = w0X + 20 + fhi * 30;
          ctx.beginPath();
          ctx.moveTo(fhx - 10, w0Y + 12);
          ctx.lineTo(fhx + 10, w0Y + w0H - 12);
          ctx.stroke();
        }
        ctx.restore();

        roundRectPath(ctx, w0X, w0Y, w0W, w0H, 6);
        ctx.strokeStyle = 'rgba(125,211,252,0.58)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        drawPadlock(ctx, w0X + w0W - 4, w0Y + 4, 0.95, C.cyanBright, C.slateBlue);
        dm(ctx, '$W_0 \\in \\mathbb{R}^{d\\times d}$', w0X + w0W * 0.5, w0MidY, {
          size: 13.0, color: C.cyanBright, weight: 'bold', softBackdrop: true, padX: 7, padY: 3
        });
        dm(ctx, '冻结参数 $99\\%+$', 1712, 92, {
          size: 10.6, color: C.slateBlue, weight: 'bold'
        });
        dm(ctx, '$W_0 x$', 1712, 148, {
          size: 11.2, color: C.cyanBright, weight: 'bold'
        });

        // Lower Gold LoRA Hourglass Silhouette enclosing A -> r=8 -> B
        ctx.save();
        ctx.fillStyle = 'rgba(247,183,49,0.055)';
        ctx.strokeStyle = 'rgba(247,183,49,0.22)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(aX, 240);
        ctx.lineTo(zX + zW * 0.5, 272);
        ctx.lineTo(bX + bW, 240);
        ctx.lineTo(bX + bW, 350);
        ctx.lineTo(zX + zW * 0.5, 318);
        ctx.lineTo(aX, 350);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Matrix A (r x d) — horizontal gold matrix
        var pulseL = 0.5 + 0.5 * Math.sin(t * 4.0);
        ctx.save();
        ctx.shadowColor = 'rgba(245,158,11,0.45)';
        ctx.shadowBlur = 8 + 5 * pulseL;
        roundRectPath(ctx, aX, aY, aW, aH, 4);
        ctx.fillStyle = 'rgba(245,158,11,0.24)';
        ctx.fill();
        for (var ac = 0; ac < 7; ac++) {
          for (var ar = 0; ar < 2; ar++) {
            var aSh = 0.30 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.8 + ac * 0.9 + ar * 1.4));
            ctx.fillStyle = 'rgba(247,183,49,' + aSh.toFixed(3) + ')';
            ctx.fillRect(aX + 4 + ac * 12.4, aY + 4 + ar * 9.5, 10.4, 7.5);
          }
        }
        ctx.shadowBlur = 0;
        roundRectPath(ctx, aX, aY, aW, aH, 4);
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
        dm(ctx, '$A\\,(r\\times d)$', aX + aW * 0.5, 260, { size: 10.8, color: C.goldBright, weight: 'bold' });

        // Bottleneck r = 8 core
        drawVectorStrip(ctx, zX, zY, zW, zH, [0.96, 0.86, 0.94], true, palGold, C.goldPure, 'rgba(254,240,138,0.55)');
        dm(ctx, '$r = 8$', zX + zW * 0.5, 258, { size: 11.4, color: C.goldPure, weight: 'bold' });
        dm(ctx, '可训练 $< 1\\%$', zX + zW * 0.5, 336, { size: 10.4, color: C.goldBright, weight: 'bold' });

        // Matrix B (d x r) — vertical gold matrix
        ctx.save();
        ctx.shadowColor = 'rgba(245,158,11,0.45)';
        ctx.shadowBlur = 8 + 5 * pulseL;
        roundRectPath(ctx, bX, bY, bW, bH, 4);
        ctx.fillStyle = 'rgba(245,158,11,0.24)';
        ctx.fill();
        for (var br = 0; br < 8; br++) {
          for (var bc = 0; bc < 2; bc++) {
            var bSh = 0.30 + 0.55 * (0.5 + 0.5 * Math.cos(t * 2.8 + br * 0.8 + bc * 1.6));
            ctx.fillStyle = 'rgba(247,183,49,' + bSh.toFixed(3) + ')';
            ctx.fillRect(bX + 4 + bc * 10.5, bY + 4 + br * 12.2, 8.5, 10.2);
          }
        }
        ctx.shadowBlur = 0;
        roundRectPath(ctx, bX, bY, bW, bH, 4);
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
        dm(ctx, '$B\\,(d\\times r)$', bX + bW * 0.5, 366, { size: 10.8, color: C.goldBright, weight: 'bold' });
        dm(ctx, '$B(A x)$', 1708, 314, { size: 11.4, color: C.goldPure, weight: 'bold' });

        // Internal LoRA bottleneck conduits + Re-convergence pipes into (+)
        drawTensorBus(ctx, [
          { x1: aX + aW + 2, y1: aMidY, x2: zX - 2, y2: aMidY, color: C.gold, packetColor: C.goldPure, width: 2.2, packets: 1, chevron: true, chevronSize: 3.6 },
          { x1: zX + zW + 2, y1: aMidY, x2: bX - 2, y2: aMidY, color: C.gold, packetColor: C.goldPure, width: 2.2, packets: 1, chevron: true, chevronSize: 3.6 },
          {
            x1: w0X + w0W + 3, y1: w0MidY,
            x2: plus1X, y2: plus1Y - 18,
            c1x: 1732, c1y: w0MidY,
            c2x: plus1X, c2y: w0MidY + 18,
            color: C.slateBlue, packetColor: C.cyanBright,
            width: 2.1, packets: 2, phase: 0.12, chevronU: 0.52,
            socketStart: true, socketR: 3.6
          },
          {
            x1: bX + bW + 3, y1: aMidY,
            x2: plus1X, y2: plus1Y + 18,
            c1x: 1732, c1y: aMidY,
            c2x: plus1X, c2y: aMidY - 18,
            color: C.gold, packetColor: C.goldPure,
            width: 2.6, packets: 2, phase: 0.45, chevronU: 0.52,
            socketStart: true, socketR: 3.6
          },
          {
            x1: plus1X + 18, y1: plus1Y,
            x2: loraOutX - 4, y2: plus1Y,
            color: C.emerald, packetColor: C.goldPure,
            width: 2.8, packets: 2, phase: 0.2, chevronU: 0.55
          }
        ], t, { speed: 0.90, activeBoost: b3 });

        // First Summation Node (+)
        drawPlusNode(ctx, plus1X, plus1Y, 17, C.emerald, (t * 0.78) % 1);

        // Stage 3 Merged Output Tensor Strip h_LoRA
        drawVectorStrip(
          ctx, loraOutX, loraOutY, loraOutW, loraOutH,
          [0.84, 0.92, 0.66, 0.88, 0.78, 0.86], true,
          palEmeraldCyan, C.emerald, 'rgba(52,211,153,0.42)'
        );
        dm(ctx, '$h_{\\text{LoRA}}$', loraOutX + loraOutW * 0.5, loraOutY - 16, {
          size: 11.2, color: C.emerald, weight: 'bold'
        });
        dm(ctx, '$W_0 x + B(Ax)$', loraOutX + loraOutW * 0.5, loraOutY + loraOutH + 20, {
          size: 10.2, color: C.emerald, weight: 'bold', softBackdrop: true, padX: 4, padY: 2
        });
        var s3OutX = loraOutX + loraOutW + 10;
        for (var s3o = 0; s3o < 5; s3o++) {
          drawPortSocket(ctx, s3OutX, loraOutY + 16 + s3o * 22, s3o === 2 ? C.goldPure : C.emerald, 3.6);
        }

        // =====================================================================
        // CONDUIT 3 -> 4 (x = 1890..1998): h_LoRA Bus plugs straight into Stage 4 MLP & Residual Skip
        // =====================================================================
        var mlpInX = 1998, mlpHidX = 2196, mlpOutX = 2384;
        var mlpIn = [], mlpHid = [], mlpOut = [];
        for (var mi = 0; mi < 8; mi++)  mlpIn.push({ x: mlpInX,  y: nY(mi, 8, 114, 346) });
        for (var mh = 0; mh < 14; mh++) mlpHid.push({ x: mlpHidX, y: nY(mh, 14, 108, 352) });
        for (var mo = 0; mo < 8; mo++)  mlpOut.push({ x: mlpOutX, y: nY(mo, 8, 114, 346) });

        var bus34 = [];
        var mlpTargetIdx = [0, 2, 4, 5, 7];
        for (var b34 = 0; b34 < 5; b34++) {
          var isMid34 = b34 === 2;
          bus34.push({
            x1: s3OutX,
            y1: loraOutY + 16 + b34 * 22,
            x2: mlpInX - 6,
            y2: mlpIn[mlpTargetIdx[b34]].y,
            color: isMid34 ? C.gold : C.emerald,
            packetColor: C.goldPure,
            width: isMid34 ? 2.4 : 1.45,
            packets: isMid34 ? 2 : 1,
            phase: b34 * 0.17,
            chevron: isMid34,
            chevronU: 0.52,
            chevronSize: 4.8
          });
        }
        drawTensorBus(ctx, bus34, t, { speed: 0.86, activeBoost: stageBoost(1944) });
        dm(ctx, '$h_{\\text{LoRA}}$', 1942, 112, {
          size: 10.6, color: C.emerald, weight: 'bold', softBackdrop: true, padX: 5, padY: 2
        });

        // =====================================================================
        // STAGE 4 (x = 1960..2520): Feed-Forward ReLU (8->14->8) + Overhead Residual Skip (+x) -> (+)
        // =====================================================================
        var b4 = stageBoost(2240);
        drawTag(ctx, '④ 前馈网络 ReLU + 残差跳跃', 1972, 22, { size: 11.5, color: C.cyanBright, weight: '700' });
        dm(ctx, '$h_T = \\text{FFN}_{\\text{ReLU}}(x) + x$', 2554, 22, {
          size: 10.8, color: C.ivory, align: 'right', weight: 'bold'
        });

        // Synaptic mesh (8 -> 14 -> 8)
        ctx.save();
        ctx.lineWidth = 0.72;
        ctx.strokeStyle = 'rgba(148,163,184,0.11)';
        for (var m1 = 0; m1 < 8; m1++) {
          for (var m2 = 0; m2 < 14; m2++) {
            ctx.beginPath(); ctx.moveTo(mlpInX, mlpIn[m1].y); ctx.lineTo(mlpHidX, mlpHid[m2].y); ctx.stroke();
          }
        }
        for (var m3 = 0; m3 < 14; m3++) {
          for (var m4 = 0; m4 < 8; m4++) {
            ctx.beginPath(); ctx.moveTo(mlpHidX, mlpHid[m3].y); ctx.lineTo(mlpOutX, mlpOut[m4].y); ctx.stroke();
          }
        }
        ctx.restore();

        // Animated firing pulses through ReLU hidden layer
        var pulsePh = (t * 0.76) % 1;
        var activeHid = {};
        var activeOut = {};
        for (var fp = 0; fp < 7; fp++) {
          var phs = (pulsePh + fp / 7) % 1;
          var inI = fp % 8;
          var hidI = (fp * 2 + 1) % 14;
          var outI = (fp + 2) % 8;

          ctx.save();
          ctx.strokeStyle = phs < 0.5 ? 'rgba(247,183,49,0.52)' : 'rgba(192,132,252,0.56)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          if (phs < 0.5) {
            ctx.moveTo(mlpInX, mlpIn[inI].y);
            ctx.lineTo(mlpHidX, mlpHid[hidI].y);
          } else {
            ctx.moveTo(mlpHidX, mlpHid[hidI].y);
            ctx.lineTo(mlpOutX, mlpOut[outI].y);
          }
          ctx.stroke();
          ctx.restore();

          var pxF = lerp(mlpInX, mlpOutX, phs);
          var pyF = phs < 0.5
            ? lerp(mlpIn[inI].y, mlpHid[hidI].y, phs * 2)
            : lerp(mlpHid[hidI].y, mlpOut[outI].y, (phs - 0.5) * 2);

          if (phs > 0.36 && phs < 0.66) activeHid[hidI] = true;
          if (phs > 0.78) activeOut[outI] = true;
          drawGlowDot(ctx, pxF, pyF, 2.8, phs < 0.5 ? C.goldPure : C.purple, 0.75);
        }

        // Draw MLP neurons
        for (var mi2 = 0; mi2 < 8; mi2++) {
          ctx.fillStyle = C.gold;
          ctx.beginPath(); ctx.arc(mlpInX, mlpIn[mi2].y, 4.8, 0, Math.PI * 2); ctx.fill();
        }
        for (var mh2 = 0; mh2 < 14; mh2++) {
          if (activeHid[mh2]) {
            ctx.fillStyle = 'rgba(247,183,49,0.28)';
            ctx.beginPath(); ctx.arc(mlpHidX, mlpHid[mh2].y, 8.8, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = activeHid[mh2] ? C.gold : C.blue;
          ctx.beginPath(); ctx.arc(mlpHidX, mlpHid[mh2].y, activeHid[mh2] ? 4.8 : 3.8, 0, Math.PI * 2); ctx.fill();
        }
        for (var mo2 = 0; mo2 < 8; mo2++) {
          if (activeOut[mo2]) {
            ctx.fillStyle = 'rgba(192,132,252,0.34)';
            ctx.beginPath(); ctx.arc(mlpOutX, mlpOut[mo2].y, 9.2, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = activeOut[mo2] ? C.gold : C.purple;
          ctx.beginPath(); ctx.arc(mlpOutX, mlpOut[mo2].y, 4.8, 0, Math.PI * 2); ctx.fill();
        }

        // Crisp Chinese column labels along bottom (y = 382); anchor 未来分位表征 beneath output (+) node (x=2476) so Stage 5 settled view never clips left edge
        drawTag(ctx, '历史波动特征', mlpInX, 382, { size: 10.4, color: C.goldBright, weight: '700', align: 'center' });
        drawTag(ctx, '→', (mlpInX + mlpHidX) * 0.5, 382, { size: 11, color: C.title, align: 'center' });
        drawTag(ctx, '隐藏层 ReLU', mlpHidX, 382, { size: 10.4, color: C.cyanBright, weight: '700', align: 'center' });
        drawTag(ctx, '→', 2336, 382, { size: 11, color: C.title, align: 'center' });
        drawTag(ctx, '未来分位表征', 2476, 382, { size: 10.4, color: C.purple, weight: '700', align: 'center' });

        // Second (+) Summation Node at right of Stage 4 (x = 2472, y = 230)
        var plus2X = 2472, plus2Y = 230;

        // Converging fibers from MLP output column into left of second (+)
        var mlpToPlus = [];
        for (var mp = 0; mp < 8; mp += 2) {
          mlpToPlus.push({
            x1: mlpOutX + 5,
            y1: mlpOut[mp].y,
            x2: plus2X - 16,
            y2: plus2Y + (mp - 3.5) * 2.2,
            color: C.purple,
            packetColor: C.ivory,
            width: 1.5,
            packets: 1,
            chevron: false,
            phase: mp * 0.13
          });
        }
        drawTensorBus(ctx, mlpToPlus, t, { speed: 0.90, activeBoost: b4 });

        // Bright Overhead Residual Skip Conduit (残差跳跃 +x) physically joining top of second (+)
        // Clean flat-top routed conduit at y = 68 (40px above hidden top y = 108)
        var skipY = 68;
        function strokeSkipPath() {
          ctx.beginPath();
          ctx.moveTo(mlpInX, 108);
          ctx.quadraticCurveTo(mlpInX, skipY, mlpInX + 36, skipY);
          ctx.lineTo(plus2X - 36, skipY);
          ctx.quadraticCurveTo(plus2X, skipY, plus2X, skipY + 36);
          ctx.lineTo(plus2X, plus2Y - 17);
        }
        function sampleSkipPt(u) {
          if (u < 0.14) {
            var k1 = u / 0.14;
            var m1 = 1 - k1;
            return {
              x: m1 * m1 * mlpInX + 2 * m1 * k1 * mlpInX + k1 * k1 * (mlpInX + 36),
              y: m1 * m1 * 108 + 2 * m1 * k1 * skipY + k1 * k1 * skipY
            };
          }
          if (u < 0.70) {
            var k2 = (u - 0.14) / 0.56;
            return { x: lerp(mlpInX + 36, plus2X - 36, k2), y: skipY };
          }
          if (u < 0.82) {
            var k3 = (u - 0.70) / 0.12;
            var m3 = 1 - k3;
            return {
              x: m3 * m3 * (plus2X - 36) + 2 * m3 * k3 * plus2X + k3 * k3 * plus2X,
              y: m3 * m3 * skipY + 2 * m3 * k3 * skipY + k3 * k3 * (skipY + 36)
            };
          }
          var k4 = (u - 0.82) / 0.18;
          return { x: plus2X, y: lerp(skipY + 36, plus2Y - 17, k4) };
        }

        // Soft glowing sheath for Residual Skip
        ctx.save();
        ctx.strokeStyle = 'rgba(248,250,252,0.16)';
        ctx.lineWidth = 6.2;
        ctx.lineCap = 'round';
        strokeSkipPath();
        ctx.stroke();

        // Crisp bright dashed residual core
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 2.0;
        setDashSafe(ctx, [7, 5]);
        strokeSkipPath();
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Traveling luminous residual packets along the overhead skip conduit
        for (var rp = 0; rp < 3; rp++) {
          var uR = ((t * 0.62 + rp / 3) % 1 + 1) % 1;
          var ptR = sampleSkipPt(uR);
          drawGlowDot(ctx, ptR.x, ptR.y, 2.8, C.ivory, 0.80);
        }
        // Directional chevron at residual flat top & entry socket
        drawChevron(ctx, 2224, skipY, 0, 4.6, C.goldPure, 0.92);
        drawChevron(ctx, plus2X, plus2Y - 34, Math.PI * 0.5, 4.2, C.ivory, 0.88);
        drawPortSocket(ctx, mlpInX, 108, C.ivory, 3.8);

        // '残差跳跃 +x' label cleanly ABOVE apex (y = 52) with crisp dark halo
        drawTag(ctx, '残差跳跃 +x', 2224, 52, {
          size: 10.8, color: C.ivory, weight: '700', align: 'center', halo: true, haloWidth: 5.0
        });

        // Draw Second (+) Summation Node
        drawPlusNode(ctx, plus2X, plus2Y, 16, C.purple, (t * 0.82 + 0.4) % 1);

        // =====================================================================
        // CONDUIT 4 -> 5 (x = 2488..2594): Final Hidden State h_T Bus plugs into Stage 5 Quantile Head
        // =====================================================================
        var htX = 2594, htY = 172, htW = 24, htH = 116;
        var bus45 = [];
        for (var b45 = 0; b45 < 5; b45++) {
          var isMid45 = b45 === 2;
          bus45.push({
            x1: plus2X + 16,
            y1: plus2Y + (b45 - 2) * 3.5,
            x2: htX - 2,
            y2: htY + 14 + b45 * 22,
            color: isMid45 ? C.goldPure : (b45 < 2 ? C.cyan : C.purple),
            packetColor: C.goldPure,
            width: isMid45 ? 2.6 : 1.45,
            packets: isMid45 ? 2 : 1,
            phase: b45 * 0.16,
            chevron: isMid45,
            chevronU: 0.54,
            chevronSize: 5.0,
            socketEnd: isMid45,
            socketR: 4.0
          });
        }
        drawTensorBus(ctx, bus45, t, { speed: 0.90, activeBoost: stageBoost(2540) });
        dm(ctx, '$h_T$', 2540, 184, {
          size: 12.2, color: C.goldPure, weight: 'bold', softBackdrop: true, padX: 6, padY: 2
        });

        // =====================================================================
        // STAGE 5 (x = 2580..3140): Conditional Quantile Head -> 9-Beam Fan -> e^{q_0.5} = 10.45%
        // =====================================================================
        var b5 = stageBoost(2860);
        drawTag(ctx, '⑤ 条件分位数头 · Quantile Head', 2592, 22, { size: 11.5, color: C.purple, weight: '700' });
        dm(ctx, '$P(\\ln\\text{RV}_{5,t+5} \\le q_\\alpha \\mid \\mathcal{F}_t) = \\alpha$', 3138, 22, {
          size: 10.6, color: C.goldPure, align: 'right', weight: 'bold'
        });

        // Incoming Final Hidden State Strip h_T
        drawVectorStrip(
          ctx, htX, htY, htW, htH,
          [0.82, 0.94, 0.68, 0.90, 0.78, 0.88], true,
          palPurpleGold, C.purple, 'rgba(192,132,252,0.44)'
        );
        dm(ctx, '$h_T$', htX + htW * 0.5, htY - 15, {
          size: 12.2, color: C.cyanBright, weight: 'bold'
        });
        drawTag(ctx, '分位头', htX + htW * 0.5, htY + htH + 16, {
          size: 10.2, color: C.purple, align: 'center', weight: '700'
        });

        // Volatility Distribution Axis & [0.5%, 25%] Guardrail Walls
        var distL = 2784, distR = 3134;
        var distT = 56, distB = 362, distH = distB - distT;
        var maxPct = 27;
        function yVolPct(v) { return distB - (clamp(v, 0, maxPct) / maxPct) * distH; }

        var yUpper = yVolPct(25.0);
        var yLower = yVolPct(0.5);
        ctx.save();
        ctx.strokeStyle = C.whiteDash;
        ctx.lineWidth = 1.3;
        setDashSafe(ctx, [5, 3]);
        ctx.beginPath();
        ctx.moveTo(distL - 8, yUpper); ctx.lineTo(distR, yUpper);
        ctx.moveTo(distL - 8, yLower); ctx.lineTo(distR, yLower);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        drawTag(ctx, '上限 50%', distR, yUpper - 10, { size: 9.6, color: C.title, align: 'right', mono: true });
        drawTag(ctx, '下限 0.1%', distR, yLower + 12, { size: 9.6, color: C.title, align: 'right', mono: true });

        // Vertical axis spine & title
        ctx.strokeStyle = 'rgba(148,163,184,0.40)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(distL, distT);
        ctx.lineTo(distL, distB);
        ctx.stroke();
        drawTag(ctx, '未来5日波(%)', distL - 4, distT - 10, { size: 8.8, color: C.title, align: 'right', weight: '600' });

        // Conditional volatility density bell condensing onto targetMedian (10.45%)
        var morph = smoothstep(0.66, 0.92, pArch);
        var centerBell = lerp(9.2, targetMedian, morph);
        var sigBell = lerp(4.2, 2.75, morph);
        var bellMaxW = 196;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(distL, yVolPct(22.5));
        for (var vv = 22.5; vv >= 2.0; vv -= 0.35) {
          var dens = Math.exp(-0.5 * Math.pow((vv - centerBell) / sigBell, 2));
          ctx.lineTo(distL + dens * bellMaxW, yVolPct(vv));
        }
        ctx.lineTo(distL, yVolPct(2.0));
        ctx.closePath();
        var bellGrad = ctx.createLinearGradient(distL, distT, distL + bellMaxW, distB);
        bellGrad.addColorStop(0, 'rgba(34,211,238,0.14)');
        bellGrad.addColorStop(0.5, 'rgba(247,183,49,0.20)');
        bellGrad.addColorStop(1, 'rgba(192,132,252,0.16)');
        ctx.fillStyle = bellGrad;
        ctx.fill();
        ctx.strokeStyle = C.cyanBright;
        ctx.lineWidth = 1.85;
        ctx.stroke();
        ctx.restore();

        // 9 Quantiles q_{0.1}..q_{0.9} fanned directly from h_T along 9 luminous beams!
        var qValsBase = [4.6, 6.0, 7.2, 8.2, 9.2, 10.6, 12.2, 14.0, 16.4];
        var qValsLora = [5.2, 6.8, 8.1, 9.3, targetMedian, 11.7, 13.3, 15.1, 17.4];
        var fanStrands = [];

        for (var q = 0; q < 9; q++) {
          var qv = lerp(qValsBase[q], qValsLora[q], morph);
          var qy = yVolPct(qv);
          var isMed = q === 4;
          var isOuter = q === 0 || q === 8;
          var densQ = Math.exp(-0.5 * Math.pow((qv - centerBell) / sigBell, 2));
          var barLen = densQ * bellMaxW;

          // Luminous beam from h_T right edge -> quantile node on distribution axis
          fanStrands.push({
            x1: htX + htW + 2,
            y1: htY + 8 + (q / 8) * (htH - 16),
            x2: distL,
            y2: qy,
            color: isMed ? C.goldPure : (q > 4 ? C.cyan : C.purpleSoft),
            packetColor: isMed ? C.goldPure : C.ivory,
            width: isMed ? 2.6 : 1.05,
            packets: isMed ? 2 : 1,
            packetR: isMed ? 2.9 : 1.7,
            chevron: isMed,
            chevronU: 0.56,
            chevronSize: 4.5,
            alpha: isMed ? 0.96 : 0.46,
            phase: q * 0.11
          });

          // Horizontal quantile ray inside bell
          ctx.save();
          ctx.strokeStyle = isMed ? C.goldPure : 'rgba(192,132,252,0.68)';
          ctx.lineWidth = isMed ? 3.0 : 1.15;
          if (isMed) {
            ctx.shadowColor = 'rgba(247,183,49,0.65)';
            ctx.shadowBlur = 9;
          }
          ctx.beginPath();
          ctx.moveTo(distL, qy);
          ctx.lineTo(distL + barLen, qy);
          ctx.stroke();
          ctx.restore();

          // Endpoint dot
          drawGlowDot(ctx, distL + barLen, qy, isMed ? 4.8 : 2.3, isMed ? C.goldPure : C.purple, isMed ? 0.78 : 0.35);

          // Selective clean quantile labels (q_0.1, q_0.5, q_0.9 -> zero crowding)
          if (isOuter) {
            dm(ctx, '$q_{0.' + (q + 1) + '}$', distL + barLen + 8, qy, {
              size: 10.0, color: q === 8 ? C.cyanBright : C.purpleSoft, align: 'left'
            });
          }
        }
        drawTensorBus(ctx, fanStrands, t, { speed: 0.85, activeBoost: b5 });

        // Crisp Y-axis ticks on top of fan beams with dark pill backdrop
        for (var vt = 0; vt <= 20; vt += 5) {
          var yvt = yVolPct(vt);
          ctx.strokeStyle = 'rgba(148,163,184,0.55)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(distL - 4, yvt);
          ctx.lineTo(distL, yvt);
          ctx.stroke();
          var vtLbl = vt + '%';
          var pillW = vt >= 10 ? 25 : 19;
          roundRectPath(ctx, distL - 6 - pillW, yvt - 6.5, pillW, 13, 3);
          ctx.fillStyle = C.pillBg;
          ctx.fill();
          drawTag(ctx, vtLbl, distL - 8, yvt, { size: 8.2, color: C.title, align: 'right', mono: true });
        }

        // Guardrail bounce dots with subtle impact flash
        var wallHit = smoothstep(0.84, 0.91, pArch);
        var bOutX = distL + 44;
        var bUpY = wallHit < 1 ? lerp(yUpper + 20, yUpper, wallHit) : yUpper;
        var bLoY = wallHit < 1 ? lerp(yLower - 18, yLower, wallHit) : yLower;
        ctx.fillStyle = C.crimson;
        ctx.beginPath(); ctx.arc(bOutX, bUpY, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(bOutX, bLoY, 3.2, 0, Math.PI * 2); ctx.fill();

        // Median golden lock flash & final e^{q_{0.5}} = 10.45% callout
        var medY = yVolPct(centerBell);
        var medPeakX = distL + bellMaxW;
        if (typeof global.drawImpactFlash === 'function' && pArch >= 0.87 && pArch <= 0.98) {
          var flP = clamp((pArch - 0.87) / 0.11, 0, 1);
          global.drawImpactFlash(ctx, medPeakX, medY, 30, flP, { sparks: 10, color: C.gold });
        }

        // Dashed gold leader from bell peak to right-aligned golden median badge
        ctx.save();
        ctx.strokeStyle = 'rgba(247,183,49,0.65)';
        ctx.lineWidth = 1.4;
        setDashSafe(ctx, [3, 3]);
        ctx.beginPath();
        ctx.moveTo(medPeakX + 6, medY);
        ctx.lineTo(3002, medY);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        dm(ctx, '$e^{q_{0.5}} = ' + targetMedian.toFixed(2) + '\\%$', 3134, medY - 4, {
          size: 13.8,
          color: C.goldPure,
          weight: 'bold',
          align: 'right',
          softBackdrop: true,
          backdropBorder: 'rgba(247,183,49,0.48)',
          padX: 7,
          padY: 4
        });
        drawTag(ctx, '未来 5 日条件波动中位数', 3134, medY + 22, {
          size: 9.8, color: C.goldBright, align: 'right', weight: '600'
        });

        // Bottom anchor summary under Stage 5
        dm(ctx, '条件分位扇形（示意） · $[0.1\\%, 50\\%]$ 截断护栏', 2954, 392, {
          size: 10.4, color: C.title
        });

        // =====================================================================
        // STAGE 6 (x = 3200..3860): 9-Fold Expanding Rolling LoRA + Dual Real RV5
        // =====================================================================
        var b6 = stageBoost(3530);
        // Physical golden conduit from Stage 5 e^{q_{0.5}} -> Stage 6 top & bottom panes
        drawTensorBus(ctx, [
          {
            x1: 3138, y1: medY,
            x2: 3212, y2: 112,
            color: C.goldPure,
            packetColor: C.ivory,
            width: 2.2,
            packets: 2,
            packetR: 2.6,
            chevron: true,
            chevronU: 0.52,
            chevronSize: 4.3,
            alpha: 0.90,
            phase: 0.0
          },
          {
            x1: 3138, y1: medY,
            x2: 3212, y2: 282,
            color: C.amber,
            packetColor: C.goldBright,
            width: 1.9,
            packets: 2,
            packetR: 2.4,
            chevron: true,
            chevronU: 0.52,
            chevronSize: 4.1,
            alpha: 0.84,
            phase: 0.35
          }
        ], t, { speed: 0.85, activeBoost: b6 });

        drawTag(ctx, '⑥ 9 折因果滚动与实测跟踪（2015–2026）', 3212, 22, { size: 11.4, color: C.cyanBright, weight: '700' });
        dm(ctx, '$\\text{QLIKE}\\;0.591\\;(-8.8\\%)$', 3850, 22, {
          size: 11.0, color: C.goldBright, align: 'right', weight: 'bold'
        });

        // ---------------------------------------------------------------------
        // Top Pane (y = 48..178, h = 130): Miniature 9-Fold Expanding Staircase
        // ---------------------------------------------------------------------
        var stX = 3212, stY = 48, stW = 638, stH = 130;
        roundRectPath(ctx, stX, stY, stW, stH, 7);
        ctx.fillStyle = C.panel;
        ctx.fill();
        ctx.strokeStyle = 'rgba(247,183,49,0.28)';
        ctx.lineWidth = 1.0;
        ctx.stroke();

        // Micro-legend inside top pane header (y = 60)
        drawTag(ctx, '折次', stX + 28, stY + 12, { size: 8.4, color: C.title, align: 'right' });
        drawTag(ctx, '2015.05 起训 · 9 折按年滚动', stX + 34, stY + 12, { size: 9.6, color: C.ivory, weight: '700' });
        ctx.fillStyle = C.gold;
        ctx.fillRect(stX + 194, stY + 9, 10, 5);
        drawTag(ctx, '训练窗', stX + 208, stY + 12, { size: 8.4, color: C.title });
        ctx.fillStyle = C.crimson;
        ctx.fillRect(stX + 252, stY + 9, 10, 5);
        drawTag(ctx, 'Purge+Embargo', stX + 266, stY + 12, { size: 8.4, color: C.crimsonBright, mono: true });
        ctx.fillStyle = C.emerald;
        ctx.fillRect(stX + 356, stY + 9, 10, 5);
        drawTag(ctx, '预测年', stX + 370, stY + 12, { size: 8.4, color: C.emerald });
        drawTag(ctx, '2024 起锁定超参 · 严格 OOS', stX + stW - 12, stY + 12, {
          size: 8.6, color: C.cyanBright, align: 'right', weight: '700'
        });

        // Timeline coordinates: 2015.3 .. 2026.25 (span = 10.95 years)
        var tlL = stX + 34, tlR = stX + stW - 14, tlW = tlR - tlL;
        var tlT = stY + 24, tlB = stY + stH - 18, tlH = tlB - tlT;
        var yrMin = 2015.33, yrMax = 2026.25;
        function xYr(yrVal) {
          return tlL + (clamp(yrVal - yrMin, 0, yrMax - yrMin) / (yrMax - yrMin)) * tlW;
        }

        // Strict OOS shading (2024.0 .. 2026.25)
        var xOosLock = xYr(2024.0);
        ctx.save();
        ctx.fillStyle = 'rgba(34,211,238,0.09)';
        ctx.fillRect(xOosLock, tlT, tlR - xOosLock, tlH);
        ctx.strokeStyle = 'rgba(34,211,238,0.55)';
        ctx.lineWidth = 1.1;
        setDashSafe(ctx, [3, 3]);
        ctx.beginPath();
        ctx.moveTo(xOosLock, tlT);
        ctx.lineTo(xOosLock, tlB);
        ctx.stroke();
        setDashSafe(ctx, []);
        drawPadlock(ctx, xOosLock, tlT + 6, 0.56, C.cyanBright, C.slateBlue);
        ctx.restore();

        // Cascading 9 Expanding Folds (F1=2018 .. F9=2026)
        var foldCascade = pCmp <= 0.01 ? 1.0 : clamp(pCmp / 0.55, 0, 1);
        var rowPitch = tlH / 9;
        var barH = 5.4;
        var peW = 7.0;
        for (var f = 0; f < 9; f++) {
          var testYr = 2018 + f;
          var testEndYr = testYr === 2026 ? 2026.25 : testYr + 1.0;
          var ry = tlT + (f + 0.5) * rowPitch;
          var btTop = ry - barH * 0.5;
          var xTrainEnd = xYr(testYr) - peW - 1;
          var xPeStart = xTrainEnd;
          var xPeEnd = xPeStart + peW;
          var xTestStart = xPeEnd + 1;
          var xTestEnd = xYr(testEndYr);

          var fStart = (f / 9) * 0.72;
          var fProg = clamp((foldCascade - fStart) / 0.28, 0, 1);
          var fEase = fProg * (2 - fProg);

          drawTag(ctx, 'F' + (f + 1), tlL - 6, ry, {
            size: 7.8, mono: true,
            color: testYr >= 2024 ? C.cyanBright : (fEase > 0.1 ? C.goldBright : C.muted),
            align: 'right'
          });

          // Ghost rail
          ctx.fillStyle = 'rgba(247,183,49,0.10)';
          ctx.fillRect(tlL, btTop, Math.max(2, xTrainEnd - tlL), barH);
          ctx.fillStyle = 'rgba(52,211,153,0.12)';
          ctx.fillRect(xTestStart, btTop, Math.max(4, xTestEnd - xTestStart), barH);

          // Active expanding golden training bar (2015.05 -> testYr)
          if (fEase > 0.02) {
            var curW = Math.max(2, (xTrainEnd - tlL) * Math.min(1, fEase / 0.65));
            ctx.fillStyle = testYr >= 2024 ? 'rgba(247,183,49,0.62)' : 'rgba(247,183,49,0.82)';
            ctx.fillRect(tlL, btTop, curW, barH);
          }
          // Glowing crimson Purge(5d)+Embargo(1d) divider
          if (fEase > 0.50) {
            ctx.fillStyle = C.crimson;
            ctx.fillRect(xPeStart, btTop - 0.8, peW, barH + 1.6);
          }
          // Active forecast test year bar
          if (fEase > 0.65) {
            var tU = clamp((fEase - 0.65) / 0.35, 0, 1);
            ctx.fillStyle = testYr >= 2024 ? C.cyan : C.emerald;
            ctx.fillRect(xTestStart, btTop, Math.max(2, (xTestEnd - xTestStart) * tU), barH);
          }
        }

        // Year axis ticks along bottom of staircase
        var stYears = [2015, 2018, 2020, 2022, 2024, 2026];
        for (var sy = 0; sy < stYears.length; sy++) {
          var sx = xYr(stYears[sy] === 2015 ? 2015.33 : stYears[sy]);
          drawTag(ctx, stYears[sy] === 2015 ? '2015.05' : String(stYears[sy]), sx, stY + stH - 8, {
            size: 8.0, mono: true,
            color: stYears[sy] >= 2024 ? C.cyanBright : C.muted,
            align: sy === 0 ? 'left' : (sy === stYears.length - 1 ? 'right' : 'center')
          });
        }

        // ---------------------------------------------------------------------
        // Bottom Pane (y = 190..378, h = 188): Side-by-Side Real RV5 Tracking
        // ---------------------------------------------------------------------
        var cmpPack = data && data.chronos2_pred_vs_real ? data.chronos2_pred_vs_real : null;
        var pSpotArr = cmpPack && cmpPack.pred_spot ? cmpPack.pred_spot : [14, 18, 22, 16, 29, 17, 13, 15, 38, 12];
        var rSpotArr = cmpPack && cmpPack.real_spot ? cmpPack.real_spot : [15, 19, 23, 15, 31, 18, 12, 14, 41, 13];
        var p50Arr = cmpPack && cmpPack.pred_50 ? cmpPack.pred_50 : [16, 21, 25, 18, 32, 22, 18, 19, 43, 14];
        var r50Arr = cmpPack && cmpPack.real_50 ? cmpPack.real_50 : [17, 22, 26, 17, 34, 21, 19, 20, 45, 15];
        var nPts = Math.min(pSpotArr.length, rSpotArr.length, p50Arr.length, r50Arr.length);
        var oosIdx = cmpPack && typeof cmpPack.oos_start_idx === 'number' ? cmpPack.oos_start_idx : Math.floor(nPts * 0.72);
        var pk20Idx = cmpPack && typeof cmpPack.peak_2020_idx === 'number' ? cmpPack.peak_2020_idx : Math.floor(nPts * 0.27);
        var pk24Idx = cmpPack && typeof cmpPack.peak_2024_idx === 'number' ? cmpPack.peak_2024_idx : Math.floor(nPts * 0.82);
        var corrSpotTxt = cmpPack && cmpPack.corr_spot_20d ? Number(cmpPack.corr_spot_20d).toFixed(2) : '0.80';
        var corr50Txt = cmpPack && cmpPack.corr_50_20d ? Number(cmpPack.corr_50_20d).toFixed(2) : '0.82';

        var revealU = pCmp <= 0.01 ? 1.0 : clamp((pCmp - 0.14) / 0.70, 0, 1);
        revealU = revealU * (2 - revealU);
        var drawCount = Math.max(2, Math.round(revealU * nPts));

        function drawCmpSidePanel(px0, pw, titleLbl, corrLbl, realArr, predArr, predCol, yMaxVal, showPeakNote) {
          var py = 190, ph = 188;
          var gx = px0 + 34, gw = pw - 46;
          var gy = py + 32, gh = ph - 50;

          roundRectPath(ctx, px0, py, pw, ph, 7);
          ctx.fillStyle = C.panel;
          ctx.fill();
          ctx.strokeStyle = 'rgba(56,189,248,0.30)';
          ctx.lineWidth = 1.0;
          ctx.stroke();

          var xOos = gx + (oosIdx / Math.max(1, nPts - 1)) * gw;
          ctx.save();
          ctx.fillStyle = 'rgba(247,183,49,0.09)';
          ctx.fillRect(xOos, gy, gx + gw - xOos, gh);
          ctx.strokeStyle = 'rgba(247,183,49,0.35)';
          ctx.lineWidth = 0.9;
          setDashSafe(ctx, [3, 3]);
          ctx.beginPath();
          ctx.moveTo(xOos, gy);
          ctx.lineTo(xOos, gy + gh);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = 'rgba(148,163,184,0.13)';
          ctx.lineWidth = 0.8;
          var yTicks = yMaxVal >= 45 ? [0, 15, 30, 45] : [0, 10, 20, 30, 40];
          for (var ti = 0; ti < yTicks.length; ti++) {
            if (yTicks[ti] > yMaxVal) continue;
            var ytk = gy + gh - (yTicks[ti] / yMaxVal) * gh;
            ctx.beginPath();
            ctx.moveTo(gx, ytk);
            ctx.lineTo(gx + gw, ytk);
            ctx.stroke();
            drawTag(ctx, yTicks[ti] + '%', gx - 4, ytk, { size: 7.8, color: C.title, align: 'right', mono: true });
          }
          drawTag(ctx, '年化波(%)', gx + 2, gy - 8, { size: 8.0, color: C.title, align: 'left' });
          ctx.restore();

          // Title + correlation pill + compact legend
          drawTag(ctx, titleLbl, px0 + 10, py + 13, { size: 9.6, color: C.ivory, weight: '700' });
          dm(ctx, '$r=' + corrLbl + '$', px0 + pw - 10, py + 13, {
            size: 9.4, color: C.goldPure, align: 'right', weight: 'bold',
            softBackdrop: true, backdropBorder: 'rgba(247,183,49,0.42)', padX: 4, padY: 1.5
          });

          ctx.fillStyle = 'rgba(226,232,240,0.75)';
          ctx.fillRect(px0 + 122, py + 12, 10, 2);
          drawTag(ctx, '实际', px0 + 135, py + 13, { size: 8.0, color: C.title });
          ctx.fillStyle = predCol;
          ctx.fillRect(px0 + 164, py + 12, 10, 2.2);
          drawTag(ctx, '预测', px0 + 177, py + 13, { size: 8.0, color: predCol });

          function ptXY(idx, val) {
            return {
              x: gx + (idx / Math.max(1, nPts - 1)) * gw,
              y: gy + gh - (clamp(val, 0, yMaxVal) / yMaxVal) * gh
            };
          }

          ctx.save();
          ctx.strokeStyle = 'rgba(226,232,240,0.72)';
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          for (var i = 0; i < drawCount; i++) {
            var pR = ptXY(i, realArr[i]);
            if (i === 0) ctx.moveTo(pR.x, pR.y);
            else ctx.lineTo(pR.x, pR.y);
          }
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = predCol;
          ctx.lineWidth = 1.85;
          ctx.shadowColor = predCol;
          ctx.shadowBlur = 5;
          ctx.beginPath();
          for (var j = 0; j < drawCount; j++) {
            var pP = ptXY(j, predArr[j]);
            if (j === 0) ctx.moveTo(pP.x, pP.y);
            else ctx.lineTo(pP.x, pP.y);
          }
          ctx.stroke();
          ctx.restore();

          var tipPt = ptXY(drawCount - 1, predArr[drawCount - 1]);
          var pulse = 0.55 + 0.35 * Math.sin(t * 3.2);
          drawGlowDot(ctx, tipPt.x, tipPt.y, 2.8, predCol, pulse);

          if (showPeakNote) {
            if (drawCount > pk20Idx) {
              var k20 = ptXY(pk20Idx, Math.max(realArr[pk20Idx], predArr[pk20Idx]));
              drawGlowDot(ctx, k20.x, k20.y, 2.4, C.crimsonBright, 0.7);
              drawTag(ctx, '2020', k20.x + 6, Math.max(gy + 10, k20.y - 4), { size: 7.8, color: C.crimsonBright, weight: '600' });
            }
            if (drawCount > pk24Idx) {
              var k24 = ptXY(pk24Idx, Math.max(realArr[pk24Idx], predArr[pk24Idx]));
              drawGlowDot(ctx, k24.x, k24.y, 2.4, C.goldPure, 0.8);
              drawTag(ctx, '24.09', k24.x - 6, Math.max(gy + 10, k24.y - 4), { size: 7.8, color: C.goldPure, align: 'right', weight: '600' });
            }
          }

          var yrTicks = ['2018', '2020', '2022', '2024', '2026'];
          for (var yi = 0; yi < yrTicks.length; yi++) {
            var yx = gx + (yi / (yrTicks.length - 1)) * gw;
            drawTag(ctx, yrTicks[yi], yx, py + ph - 9, {
              size: 7.8, color: yrTicks[yi] >= '2024' ? C.cyanBright : C.muted,
              align: yi === 0 ? 'left' : (yi === yrTicks.length - 1 ? 'right' : 'center'),
              mono: true
            });
          }
        }

        drawCmpSidePanel(3212, 313, '510880 红利', corrSpotTxt, rSpotArr, pSpotArr, C.crimsonBright, 44, true);
        drawCmpSidePanel(3537, 313, '510050 标的', corr50Txt, r50Arr, p50Arr, C.goldPure, 48, false);

        dm(ctx, '2015.05 起训 · 2018–2026 每年滚动重训 LoRA · 2024 起锁定超参数进入严格 OOS', 3531, 396, {
          size: 9.8, color: C.title
        });

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
