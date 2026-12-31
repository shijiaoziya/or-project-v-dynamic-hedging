/**
 * Scene 22b2 (#w-chronos2-step2-token-embed): Step 2 — 48-dim Patch Vector, Residual MLP & 13x18x768 Tensor
 * Studio Stage (12.0s, 780x440)
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step2-token-embed']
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
      text: '第 2.1 步：放大单个分块 $m$，拼接 $3$ 条 $16$ 维特征带（相对时间坐标 $\\tau\\in[-256/8192,-1/8192]$ $+$ 压缩值 $+$ 观测掩码）构成 $48$ 维向量。'
    },
    {
      p0: 0.34,
      p1: 0.68,
      text: '第 2.2 步：$48$ 维向量流经 $2$ 层残差 $\\text{MLP}$（$48\\to 3072\\text{ (ReLU)}\\to 768+\\text{Skip}$），生成发光的 $768$ 维历史词元。'
    },
    {
      p0: 0.68,
      p1: 1.01,
      text: '第 2.3 步：追加第 $17$ 号全局注册词元 $[\\text{REG}]$ 与第 $18$ 号未来空白考卷词元（$48\\to 768$），共同组装为 $13\\times 18\\times 768$ 张量。'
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
    ctx.arc(px, py, r || 3.0, 0, Math.PI * 2);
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
    drawText(ctx, 'STEP 2 / 5', 74, 25, { size: 10.0, weight: 'bold', color: C.goldBright, mono: true });
    drawText(ctx, '分块 m 48 维组装 · 残差 MLP 升维 · 13×18×768 张量成形', 355, 25, {
      size: 11.0, weight: 'bold', color: C.ivory
    });
    drawBox(ctx, 588, 14, 118, 22, { r: 11, fill: 'rgba(34, 211, 238, 0.14)', stroke: 'rgba(34, 211, 238, 0.45)' });
    drawText(ctx, '48 → 768 维', 647, 25, { size: 9.6, weight: 'bold', color: C.cyanBright, mono: true });
  }

  function drawScene(ctx, p, tSec) {
    var bandP = easeOutCubic(seg(p, 0.02, 0.35));
    var mlpP = easeOutCubic(seg(p, 0.28, 0.66));
    var seqP = easeOutCubic(seg(p, 0.56, 0.94));
    var bandFrameA = Math.max(0.45, bandP);
    var mlpFrameA = Math.max(0.45, mlpP);
    var seqFrameA = Math.max(0.45, seqP);

    // 1. Left Card: Patch m -> 3-band 48-dim vector
    drawBox(ctx, 18, 48, 192, 250, { r: 10, fill: C.panel, stroke: 'rgba(247, 183, 49, 0.38)', alpha: bandFrameA });
    drawText(ctx, '分块 m · 48 维向量', 114, 65, { size: 10.8, weight: 'bold', color: C.goldBright, alpha: bandFrameA });

    var bands = [
      { title: '16 相对时间坐标', sub: 'τ ∈ [-256/8192, -1/8192]', col: C.cyan, y: 84 },
      { title: '16 arcsinh 压缩值', sub: 'x̃ₘ (稳健缩放)', col: C.gold, y: 140 },
      { title: '16 观测掩码位', sub: '有效=1 / 填充=0', col: C.emerald, y: 196 }
    ];
    for (var b = 0; b < bands.length; b++) {
      var bd = bands[b];
      var bVis = clamp01(bandP * 3 - b * 0.55);
      drawBox(ctx, 28, bd.y, 172, 48, { r: 6, fill: C.subBg, stroke: bd.col, lw: 1.0, alpha: bVis });
      drawText(ctx, bd.title, 36, bd.y + 12, { size: 9.4, weight: 'bold', color: bd.col, align: 'left', alpha: bVis });
      for (var cell = 0; cell < 16; cell++) {
        ctx.fillStyle = bd.col;
        ctx.globalAlpha = bVis * (0.35 + 0.55 * ((cell + b * 3) % 4) / 3);
        ctx.fillRect(36 + cell * 9.8, bd.y + 22, 7.2, 9);
      }
      ctx.globalAlpha = 1;
      drawText(ctx, bd.sub, 114, bd.y + 40, { size: 8.0, color: C.muted, mono: true, alpha: bVis });
    }
    drawBox(ctx, 48, 256, 132, 28, { r: 14, fill: C.pillBg, stroke: 'rgba(247, 183, 49, 0.55)', alpha: bandP });
    drawText(ctx, '16 × 3 = 48 维', 114, 270, { size: 10.4, weight: 'bold', color: C.goldBright, mono: true, alpha: bandP });

    // Wire 48-dim -> Residual MLP
    drawArrow(ctx, 212, 173, 236, 173, { color: C.gold, lw: 2.0, alpha: mlpP });
    if (mlpP > 0.2) drawPulseDot(ctx, 212, 173, 236, 173, tSec * 1.4, C.goldBright, 2.8);

    // 2. Center Card: 2-Layer Residual MLP
    drawBox(ctx, 238, 48, 240, 250, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.35)', alpha: mlpFrameA });
    drawText(ctx, '2 层残差投影 MLP', 358, 65, { size: 10.8, weight: 'bold', color: C.cyanBright, alpha: mlpFrameA });

    // Overhead Skip Arc
    ctx.save();
    ctx.globalAlpha *= mlpP;
    ctx.strokeStyle = C.emeraldBright;
    ctx.lineWidth = 1.9;
    setDash(ctx, [5, 4]);
    ctx.beginPath();
    ctx.moveTo(262, 173);
    ctx.bezierCurveTo(294, 92, 412, 92, 444, 173);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();
    drawBox(ctx, 300, 86, 116, 22, { r: 11, fill: C.pillBg, stroke: C.emerald, alpha: mlpP });
    drawText(ctx, 'Skip 残差直连', 358, 97, { size: 9.2, weight: 'bold', color: C.emeraldBright, alpha: mlpP });

    // MLP Nodes: 48 -> 3072 -> 768 -> (+)
    var layers = [
      { x: 262, y: 173, r: 16, lbl: '48', sub: '输入', col: C.gold },
      { x: 326, y: 173, r: 24, lbl: '3072', sub: 'ReLU', col: C.cyan },
      { x: 392, y: 173, r: 19, lbl: '768', sub: '投影', col: C.violetBright }
    ];
    drawArrow(ctx, 278, 173, 302, 173, { color: C.cyan, lw: 1.8, alpha: mlpP });
    drawArrow(ctx, 350, 173, 373, 173, { color: C.violetBright, lw: 1.8, alpha: mlpP });
    drawArrow(ctx, 411, 173, 430, 173, { color: C.cyanBright, lw: 1.8, alpha: mlpP });

    if (mlpP > 0.2) {
      drawPulseDot(ctx, 278, 173, 302, 173, tSec * 1.1, C.cyanBright, 2.6);
      drawPulseDot(ctx, 350, 173, 373, 173, tSec * 1.1 + 0.35, C.violetBright, 2.6);
      drawPulseDot(ctx, 411, 173, 430, 173, tSec * 1.1 + 0.7, C.cyanBright, 2.6);
    }

    for (var li = 0; li < layers.length; li++) {
      var ly = layers[li];
      ctx.save();
      ctx.globalAlpha *= mlpP;
      ctx.beginPath();
      ctx.arc(ly.x, ly.y, ly.r, 0, Math.PI * 2);
      ctx.fillStyle = C.pillBg;
      ctx.fill();
      ctx.strokeStyle = ly.col;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
      drawText(ctx, ly.lbl, ly.x, ly.y - 3, { size: 10.0, weight: 'bold', color: ly.col, mono: true, alpha: mlpP });
      drawText(ctx, ly.sub, ly.x, ly.y + 10, { size: 8.2, color: C.muted, alpha: mlpP });
    }

    // Adder (+)
    var tokGlow = 0.5 + 0.5 * Math.sin(tSec * 3.8);
    ctx.save();
    ctx.globalAlpha *= mlpP;
    ctx.beginPath();
    ctx.arc(444, 173, 13, 0, Math.PI * 2);
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = C.emeraldBright;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
    drawText(ctx, '+', 444, 173, { size: 14, weight: 'bold', color: C.emeraldBright, alpha: mlpP });

    drawBox(ctx, 254, 228, 208, 56, {
      r: 8,
      fill: C.pillBg,
      stroke: 'rgba(34, 211, 238, ' + (0.30 + 0.30 * tokGlow).toFixed(2) + ')',
      shadow: 'rgba(34, 211, 238, 0.22)',
      alpha: mlpP
    });
    drawMathSafe(ctx, '48 \\to 3072\\text{ (ReLU)} \\to 768 + \\text{Skip}', 358, 246, {
      size: 9.6, color: C.cyanBright, align: 'center', baseline: 'middle', alpha: mlpP
    });
    drawText(ctx, '产出发光 768 维词元 hₘ', 358, 269, { size: 9.4, weight: 'bold', color: C.slate, alpha: mlpP });

    // Wire MLP -> 18-Token Sequence
    drawArrow(ctx, 480, 173, 502, 173, { color: C.cyanBright, lw: 2.0, alpha: seqP });
    if (seqP > 0.2) drawPulseDot(ctx, 480, 173, 502, 173, tSec * 1.4, C.cyanBright, 2.8);

    // 3. Right Card: 18-Token Sequence Assembly
    drawBox(ctx, 504, 48, 258, 250, { r: 10, fill: C.panel, stroke: 'rgba(167, 139, 250, 0.35)', alpha: seqFrameA });
    drawText(ctx, '单通道 18 词元序列组装', 633, 65, { size: 10.8, weight: 'bold', color: C.violetBright, alpha: seqFrameA });

    for (var tk = 0; tk < 16; tk++) {
      var tr = tk < 8 ? 0 : 1;
      var tc = tk % 8;
      var tx = 518 + tc * 29;
      var ty = 86 + tr * 34;
      var isFocus = (tk === 11);
      drawBox(ctx, tx, ty, 24, 26, {
        r: 4,
        fill: isFocus ? 'rgba(34, 211, 238, 0.25)' : 'rgba(56, 189, 248, 0.12)',
        stroke: isFocus ? C.cyanBright : 'rgba(56, 189, 248, 0.38)',
        lw: isFocus ? 1.5 : 0.9,
        alpha: seqP
      });
      drawText(ctx, '' + (tk + 1), tx + 12, ty + 13, {
        size: 9.0, weight: isFocus ? 'bold' : 'normal', color: isFocus ? C.cyanBright : C.slate, mono: true, alpha: seqP
      });
    }
    drawText(ctx, '16 个历史分块词元 (各 768 维)', 633, 162, { size: 9.0, color: C.muted, alpha: seqP });

    drawBox(ctx, 518, 178, 108, 46, { r: 7, fill: 'rgba(167, 139, 250, 0.18)', stroke: C.violetBright, lw: 1.3, alpha: seqP });
    drawText(ctx, 'Token 17 [REG]', 572, 194, { size: 9.6, weight: 'bold', color: C.violetBright, mono: true, alpha: seqP });
    drawText(ctx, '全局注册寄存器', 572, 212, { size: 8.8, color: C.slate, alpha: seqP });

    var pulse18 = 0.5 + 0.5 * Math.sin(tSec * 4.0);
    drawBox(ctx, 640, 178, 108, 46, {
      r: 7,
      fill: 'rgba(247, 183, 49, 0.20)',
      stroke: C.goldBright,
      lw: 1.4 + 0.5 * pulse18,
      shadow: 'rgba(247, 183, 49, 0.32)',
      alpha: seqP
    });
    drawText(ctx, 'Token 18 考卷', 694, 194, { size: 9.6, weight: 'bold', color: C.goldBright, mono: true, alpha: seqP });
    drawText(ctx, '未来空白 48→768', 694, 212, { size: 8.6, color: C.gold, alpha: seqP });

    drawBox(ctx, 518, 238, 230, 44, { r: 7, fill: C.pillBg, stroke: 'rgba(167, 139, 250, 0.32)', alpha: seqP });
    drawText(ctx, '16 历史 + 1 [REG] + 1 考卷 = 18 词元', 633, 260, { size: 9.8, weight: 'bold', color: C.ivory, alpha: seqP });

    // 4. Bottom Banner: Full 13 x 18 x 768 Tensor
    drawBox(ctx, 18, 310, 744, 118, { r: 10, fill: C.panel, stroke: 'rgba(34, 211, 238, 0.32)', alpha: seqFrameA });
    drawText(ctx, '13 通道完整输入张量：13 × 18 × 768', 142, 330, { size: 10.8, weight: 'bold', color: C.cyanBright, alpha: seqFrameA });

    var scanCol = Math.floor((tSec * 4.0) % 18);
    for (var r = 0; r < 13; r++) {
      var ry2 = 342 + r * 5.6;
      var isTgt = r < 2;
      for (var c2 = 0; c2 < 18; c2++) {
        var cx2 = 250 + c2 * 26.8;
        var colBox = c2 === 16 ? C.violetBright : (c2 === 17 ? C.goldBright : (isTgt ? C.cyanBright : 'rgba(148, 163, 184, 0.45)'));
        ctx.fillStyle = colBox;
        ctx.globalAlpha = seqP * (c2 === scanCol ? 0.96 : (isTgt || c2 >= 16 ? 0.75 : 0.30));
        ctx.fillRect(cx2, ry2, 22, 3.8);
      }
    }
    ctx.globalAlpha = 1;
    drawText(ctx, '510880 / 510050', 240, 348, { size: 8.8, weight: 'bold', color: C.cyanBright, align: 'right', mono: true, alpha: seqP });
    drawText(ctx, '+11 协变量通道', 240, 386, { size: 8.8, color: C.muted, align: 'right', alpha: seqP });
    drawText(ctx, 'Tokens 1..16 (历史分块)', 455, 420, { size: 8.6, color: C.muted, mono: true, alpha: seqP });
    drawText(ctx, 'REG', 689, 420, { size: 8.6, weight: 'bold', color: C.violetBright, mono: true, alpha: seqP });
    drawText(ctx, '18', 716, 420, { size: 8.6, weight: 'bold', color: C.goldBright, mono: true, alpha: seqP });
  }

  root.SCENE_STUDIO['w-chronos2-step2-token-embed'] = function (el) {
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
