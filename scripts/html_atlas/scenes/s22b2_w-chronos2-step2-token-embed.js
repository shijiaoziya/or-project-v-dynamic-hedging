/**
 * Scene 22b2 (#w-chronos2-step2-token-embed): Step 2 — 48-dim Patch Vector, Residual MLP & 13x18x768 Tensor
 * Section 2.2.3 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Assemble 48-dim patch vector p_m (16 time coords + 16 arcsinh values + 16 masks).
 * Act 2 (p = 0.340..0.680): 2-layer Residual MLP (48 -> 3072 (ReLU) -> 768 + W_res p_m) producing 768-dim token e_m.
 * Act 3 (p = 0.680..1.010): Append Token 17 [REG] & Token 18 future placeholder -> 13 x 18 x 768 tensor.
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step2-token-embed']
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
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    ivory: '#f8fafc',
    slate: '#cbd5e1',
    muted: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '每个历史时间块 $m$ 将 $16$ 维相对时间坐标 $\\tau\\in[-256,-1]/8192$、$16$ 维压缩数值 $\\tilde{x}_m$ 与 $16$ 维二值观测掩码 $o_m\\in\\{0,1\\}$ 拼接为 $48$ 维块向量 $p_m$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '块向量 $p_m$ 进入带跳跃连接的 $2$ 层残差感知机，经 $48\\to 3072$（$\\text{ReLU}$）$\\to 768$ 非线性变换并与 $W_{\\text{res}}p_m$ 逐元素相加，生成 $768$ 维历史词元 $e_m$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '在 $16$ 个历史词元后追加第 $17$ 号全局汇聚词元 $[\\text{REG}]$ 与第 $18$ 号未来空白占位词元（同一残差感知机编码），形成完整 $13\\times 18\\times 768$ 输入张量。'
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
    var bandP = easeOutCubic(seg(p, 0.02, 0.30));
    var mlpP = easeOutCubic(seg(p, 0.34, 0.64));
    var seqP = easeOutCubic(seg(p, 0.68, 0.94));

    // Safe zone: x in [24, 756], y in [22, 418]
    // Subtle vertical guides separating 3 stages
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    setDash(ctx, [4, 4]);
    ctx.beginPath();
    ctx.moveTo(224, 28); ctx.lineTo(224, 288);
    ctx.moveTo(494, 28); ctx.lineTo(494, 288);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();

    // 1. Left Region: Patch m -> 3-band 48-dim vector
    var bands = [
      { title: '16 相对时间坐标', sub: '[-256, -1] / 8192', col: C.cyan, y: 66 },
      { title: '16 arcsinh 压缩值', sub: 'x̃_m (稳健缩放)', col: C.gold, y: 126 },
      { title: '16 观测掩码位', sub: '有效=1 / 填充=0', col: C.emerald, y: 186 }
    ];
    for (var b = 0; b < bands.length; b++) {
      var bd = bands[b];
      var bVis = clamp01(bandP * 3 - b * 0.55);
      for (var cell = 0; cell < 16; cell++) {
        ctx.fillStyle = bd.col;
        ctx.globalAlpha = bVis * (0.35 + 0.55 * ((cell + b * 3) % 4) / 3);
        fillRectSafe(ctx, 38 + cell * 10.2, bd.y + 20, 7.6, 10);
      }
      ctx.globalAlpha = 1;
      drawText(ctx, bd.title, 38, bd.y + 8, { size: 9.6, weight: 'bold', color: bd.col, align: 'left', alpha: bVis });
      drawText(ctx, bd.sub, 120, bd.y + 40, { size: 8.2, color: C.muted, mono: true, alpha: bVis });
    }

    // Wire 48-dim -> Residual MLP
    if (mlpP > 0.05) {
      drawArrow(ctx, 212, 160, 238, 160, { color: C.gold, lw: 2.0, alpha: mlpP });
      drawPulseDot(ctx, 212, 160, 238, 160, tSec * 1.4, C.goldBright, 2.8);
    }

    // 2. Center Region: 2-Layer Residual MLP
    ctx.save();
    ctx.globalAlpha *= mlpP;
    ctx.strokeStyle = C.emeraldBright;
    ctx.lineWidth = 1.9;
    setDash(ctx, [5, 4]);
    ctx.beginPath();
    ctx.moveTo(264, 160);
    ctx.bezierCurveTo(298, 76, 416, 76, 450, 160);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();

    var layers = [
      { x: 264, y: 160, r: 17, lbl: '48', sub: '输入', col: C.gold },
      { x: 330, y: 160, r: 24, lbl: '3072', sub: 'ReLU', col: C.cyan },
      { x: 396, y: 160, r: 19, lbl: '768', sub: '投影', col: C.violetBright }
    ];
    drawArrow(ctx, 281, 160, 306, 160, { color: C.cyan, lw: 1.8, alpha: mlpP });
    drawArrow(ctx, 354, 160, 377, 160, { color: C.violetBright, lw: 1.8, alpha: mlpP });
    drawArrow(ctx, 415, 160, 436, 160, { color: C.cyanBright, lw: 1.8, alpha: mlpP });

    if (mlpP > 0.2) {
      drawPulseDot(ctx, 281, 160, 306, 160, tSec * 1.1, C.cyanBright, 2.6);
      drawPulseDot(ctx, 354, 160, 377, 160, tSec * 1.1 + 0.35, C.violetBright, 2.6);
      drawPulseDot(ctx, 415, 160, 436, 160, tSec * 1.1 + 0.7, C.cyanBright, 2.6);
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
      drawText(ctx, ly.lbl, ly.x, ly.y - 4, { size: 10.0, weight: 'bold', color: ly.col, mono: true, alpha: mlpP });
      drawText(ctx, ly.sub, ly.x, ly.y + 10, { size: 8.2, color: C.muted, alpha: mlpP });
    }

    ctx.save();
    ctx.globalAlpha *= mlpP;
    ctx.beginPath();
    ctx.arc(450, 160, 13, 0, Math.PI * 2);
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = C.emeraldBright;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
    drawText(ctx, '+', 450, 160, { size: 14, weight: 'bold', color: C.emeraldBright, alpha: mlpP });

    // Wire MLP -> 18-Token Sequence
    if (seqP > 0.05) {
      drawArrow(ctx, 476, 160, 504, 160, { color: C.cyanBright, lw: 2.0, alpha: seqP });
      drawPulseDot(ctx, 476, 160, 504, 160, tSec * 1.4, C.cyanBright, 2.8);
    }

    // 3. Right Region: 18-Token Sequence Assembly
    for (var tk = 0; tk < 16; tk++) {
      var tr = tk < 8 ? 0 : 1;
      var tc = tk % 8;
      var tx = 514 + tc * 29;
      var ty = 68 + tr * 34;
      var isFocus = (tk === 11);
      ctx.save();
      ctx.globalAlpha *= seqP;
      roundRectPath(ctx, tx, ty, 24, 26, 4);
      ctx.fillStyle = isFocus ? 'rgba(34, 211, 238, 0.25)' : 'rgba(56, 189, 248, 0.12)';
      ctx.fill();
      ctx.strokeStyle = isFocus ? C.cyanBright : 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = isFocus ? 1.5 : 0.9;
      ctx.stroke();
      ctx.restore();
      drawText(ctx, '' + (tk + 1), tx + 12, ty + 13, {
        size: 9.0, weight: isFocus ? 'bold' : 'normal', color: isFocus ? C.cyanBright : C.slate, mono: true, alpha: seqP
      });
    }
    drawText(ctx, '16 个历史分块词元 (各 768 维)', 630, 146, { size: 9.0, color: C.muted, alpha: seqP });

    // 4. Bottom Region: Full 13 x 18 x 768 Tensor
    var scanCol = Math.floor((tSec * 4.0) % 18);
    for (var r = 0; r < 13; r++) {
      var ry2 = 318 + r * 6.0;
      var isTgt = r < 2;
      for (var c2 = 0; c2 < 18; c2++) {
        var cx2 = 270 + c2 * 26.2;
        var colBox = c2 === 16 ? C.violetBright : (c2 === 17 ? C.goldBright : (isTgt ? C.cyanBright : 'rgba(148, 163, 184, 0.45)'));
        ctx.fillStyle = colBox;
        ctx.globalAlpha = seqP * (c2 === scanCol ? 0.96 : (isTgt || c2 >= 16 ? 0.78 : 0.32));
        fillRectSafe(ctx, cx2, ry2, 21, 4.0);
      }
    }
    ctx.globalAlpha = 1;
    drawText(ctx, '510880 / 510050', 260, 324, { size: 8.8, weight: 'bold', color: C.cyanBright, align: 'right', mono: true, alpha: seqP });
    drawText(ctx, '+11 协变量通道', 260, 364, { size: 8.8, color: C.muted, align: 'right', alpha: seqP });
    drawText(ctx, 'Tokens 1..16 (历史分块)', 478, 408, { size: 8.8, color: C.muted, mono: true, alpha: seqP });
    drawText(ctx, 'REG', 700, 408, { size: 8.8, weight: 'bold', color: C.violetBright, mono: true, alpha: seqP });
    drawText(ctx, '18', 726, 408, { size: 8.8, weight: 'bold', color: C.goldBright, mono: true, alpha: seqP });

    // =========================================================================
    // OPAQUE PILLS DRAWN LAST (Safe Zone x in [24, 756], y in [22, 418])
    // =========================================================================
    drawPill(ctx, 36, 26, 174, 28, 'rgba(247, 183, 49, 0.45)', bandP);
    drawText(ctx, '分块 m 48 维向量', 123, 40, { size: 10.6, weight: 'bold', color: C.goldBright, alpha: bandP });

    drawPill(ctx, 48, 246, 148, 28, 'rgba(247, 183, 49, 0.55)', bandP);
    drawText(ctx, '16 × 3 = 48 维', 122, 260, { size: 10.4, weight: 'bold', color: C.goldBright, mono: true, alpha: bandP });

    drawPill(ctx, 254, 26, 210, 28, 'rgba(34, 211, 238, 0.45)', mlpP);
    drawText(ctx, '2 层残差感知机升维', 359, 40, { size: 10.6, weight: 'bold', color: C.cyanBright, alpha: mlpP });

    drawPill(ctx, 298, 72, 118, 24, 'rgba(52, 211, 153, 0.50)', mlpP);
    drawText(ctx, 'Skip 残差直连', 357, 84, { size: 9.4, weight: 'bold', color: C.emeraldBright, alpha: mlpP });

    drawPill(ctx, 250, 224, 218, 50, 'rgba(34, 211, 238, 0.48)', mlpP);
    drawMathSafe(ctx, '48 \\to 3072\\text{ (ReLU)} \\to 768 + W_{\\text{res}}p_m', 359, 240, {
      size: 9.4, color: C.cyanBright, align: 'center', baseline: 'middle', alpha: mlpP
    });
    drawText(ctx, '输出 768 维历史词元 e_m', 359, 261, { size: 9.2, weight: 'bold', color: C.slate, alpha: mlpP });

    drawPill(ctx, 514, 26, 232, 28, 'rgba(167, 139, 250, 0.45)', seqP);
    drawText(ctx, '单通道 18 词元序列组装', 630, 40, { size: 10.6, weight: 'bold', color: C.violetBright, alpha: seqP });

    drawPill(ctx, 514, 166, 110, 46, 'rgba(167, 139, 250, 0.55)', seqP);
    drawText(ctx, 'Token 17 [REG]', 569, 182, { size: 9.6, weight: 'bold', color: C.violetBright, mono: true, alpha: seqP });
    drawText(ctx, '全局汇聚词元', 569, 200, { size: 8.8, color: C.slate, alpha: seqP });

    drawPill(ctx, 636, 166, 112, 46, 'rgba(247, 183, 49, 0.65)', seqP);
    drawText(ctx, 'Token 18 占位', 692, 182, { size: 9.6, weight: 'bold', color: C.goldBright, mono: true, alpha: seqP });
    drawText(ctx, '未来空白 48→768', 692, 200, { size: 8.6, color: C.gold, alpha: seqP });

    drawPill(ctx, 514, 224, 234, 46, 'rgba(167, 139, 250, 0.38)', seqP);
    drawText(ctx, '16 历史 + [REG] + 未来占位 = 18', 631, 247, { size: 9.6, weight: 'bold', color: C.ivory, alpha: seqP });

    drawPill(ctx, 32, 318, 126, 48, 'rgba(34, 211, 238, 0.45)', seqP);
    drawText(ctx, '完整张量', 95, 333, { size: 10.4, weight: 'bold', color: C.cyanBright, alpha: seqP });
    drawText(ctx, '13 × 18 × 768', 95, 351, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true, alpha: seqP });
  }

  root.SCENE_STUDIO['w-chronos2-step2-token-embed'] = function (el) {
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
