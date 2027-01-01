/**
 * Scene 22b3 (#w-chronos2-step3-dual-attn): Step 3 — 12-Layer Pre-RMSNorm Dual-Axis Encoder
 * Section 2.2.3 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Time Self-Attention along 18 tokens (12 heads x 64 dim, RoPE theta=10000).
 * Act 2 (p = 0.340..0.680): Transpose 13x18x768 -> 18x13x768 & Group Self-Attention (no RoPE, permutation symmetric).
 * Act 3 (p = 0.680..1.010): Token-wise FFN (768 -> 3072 (ReLU) -> 768 + x) & 12-layer stack -> final RMSNorm.
 *
 * Registers: window.SCENE_STUDIO['w-chronos2-step3-dual-attn']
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
      text: '在 $12$ 层 $\\text{Pre-RMSNorm}$ 双轴编码器中，首先沿 $18$ 词元轴执行时间自注意力（$12$ 头 $\\times$ $64$ 维），并在 $Q,K$ 上施加 $\\text{RoPE}$ 旋转位置编码（$\\theta=10000$）以按相对时间距离检索历史危机切片。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '随后将张量转置为 $18\\times 13\\times 768$，沿 $13$ 条同组市场变量轴执行跨变量组注意力（刻意不加 $\\text{RoPE}$ 以保持变量排列对称性），将 $11$ 路期权与期货先行信号注入两条目标波动率。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '最后经逐词元前馈网络（$768\\to 3072\\text{ (ReLU)}\\to 768+x$）提纯特征；全部 $12$ 个同构编码层堆叠结束后，再经一次最终 $\\text{RMSNorm}$ 输出 $13\\times 18\\times 768$ 终态表征。'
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
    var timeP = easeOutCubic(seg(p, 0.02, 0.30));
    var groupP = easeOutCubic(seg(p, 0.34, 0.64));
    var ffnP = easeOutCubic(seg(p, 0.68, 0.94));
    var activeLayer = 1 + Math.floor((tSec * 1.5) % 12);

    // Safe zone: x in [24, 756], y in [22, 418]
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    setDash(ctx, [4, 4]);
    ctx.beginPath();
    ctx.moveTo(254, 28); ctx.lineTo(254, 412);
    ctx.moveTo(520, 28); ctx.lineTo(520, 412);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();

    // =========================================================================
    // COLUMN 1 (x: 28..244): Time Self-Attention (18-token axis + RoPE)
    // =========================================================================
    for (var i = 0; i < 18; i++) {
      var tx = 36 + i * 11.2;
      var is18 = (i === 17);
      var isCrisis = (i === 5 || i === 11);
      ctx.save();
      ctx.globalAlpha *= timeP;
      roundRectPath(ctx, tx, 94, 9, 26, 2);
      ctx.fillStyle = is18 ? 'rgba(247, 183, 49, 0.42)' : (isCrisis ? 'rgba(239, 83, 80, 0.34)' : 'rgba(34, 211, 238, 0.22)');
      ctx.fill();
      ctx.strokeStyle = is18 ? C.goldBright : (isCrisis ? C.crimsonBright : C.cyan);
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha *= timeP;
    for (var a = 2; a < 17; a += 3) {
      var ax = 40.5 + a * 11.2;
      var ex = 40.5 + 17 * 11.2;
      var hot = (a === 5 || a === 11);
      ctx.strokeStyle = hot ? C.goldBright : 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = hot ? 1.9 : 1.0;
      ctx.beginPath();
      ctx.moveTo(ax, 122);
      ctx.quadraticCurveTo((ax + ex) * 0.5, 184 - a * 1.4, ex, 122);
      ctx.stroke();
    }
    ctx.restore();
    drawText(ctx, '危机分块高权重召回 → Token 18', 136, 186, { size: 9.2, weight: 'bold', color: C.goldBright, alpha: timeP });

    // RoPE waves
    for (var wv = 0; wv < 3; wv++) {
      ctx.save();
      ctx.globalAlpha *= timeP;
      ctx.strokeStyle = wv === 0 ? C.cyanBright : (wv === 1 ? C.blue : C.violetBright);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var wx = 0; wx <= 182; wx += 4) {
        var freq = (wv + 1) * 0.055;
        var wy = 246 + wv * 24 + Math.sin(wx * freq - tSec * (2.0 + wv * 0.55)) * 7.5;
        if (wx === 0) ctx.moveTo(44 + wx, wy);
        else ctx.lineTo(44 + wx, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Transpose Bridge between Col 1 & Col 2
    if (groupP > 0.05) {
      drawArrow(ctx, 244, 180, 288, 180, { color: C.cyanBright, lw: 1.8, alpha: groupP });
      drawPulseDot(ctx, 244, 180, 288, 180, tSec * 1.3, C.cyanBright, 2.6);
    }

    // =========================================================================
    // COLUMN 2 (x: 292..508): Group Self-Attention (13-channel axis, NO RoPE)
    // =========================================================================
    var tgtY1 = 166, tgtY2 = 236;
    for (var cv = 0; cv < 11; cv++) {
      var cvY = 104 + cv * 20.5;
      ctx.save();
      ctx.globalAlpha *= groupP;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.20)';
      fillRectSafe(ctx, 444, cvY - 6, 56, 12);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(444, cvY - 6, 56, 12);
      ctx.strokeStyle = cv % 2 === 0 ? 'rgba(52, 211, 153, 0.62)' : 'rgba(34, 211, 238, 0.50)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(444, cvY);
      ctx.quadraticCurveTo(414, cvY, 384, cv % 2 === 0 ? tgtY1 : tgtY2);
      ctx.stroke();
      ctx.restore();
    }
    drawText(ctx, '11 路期权/期货协变量', 436, 334, { size: 9.0, color: C.muted, alpha: groupP });

    // Wire Col 2 -> Col 3 (FFN)
    if (ffnP > 0.05) {
      drawArrow(ctx, 510, 210, 536, 210, { color: C.violetBright, lw: 1.8, alpha: ffnP });
      drawPulseDot(ctx, 510, 210, 536, 210, tSec * 1.3, C.violetBright, 2.6);
    }

    // =========================================================================
    // COLUMN 3 (x: 540..750): FFN + 12-Layer Stack
    // =========================================================================
    if (ffnP > 0.05) {
      drawArrow(ctx, 645, 138, 645, 162, { color: C.violetBright, lw: 1.6, alpha: ffnP });
      drawArrow(ctx, 645, 206, 645, 228, { color: C.violetBright, lw: 1.6, alpha: ffnP });
    }

    // =========================================================================
    // OPAQUE PILLS DRAWN LAST (Safe Zone x in [24, 756], y in [22, 418])
    // =========================================================================
    drawPill(ctx, 36, 26, 200, 28, 'rgba(34, 211, 238, 0.50)', timeP);
    drawText(ctx, '1. 时间自注意力 (Time)', 136, 40, { size: 10.6, weight: 'bold', color: C.cyanBright, alpha: timeP });

    drawPill(ctx, 46, 60, 180, 22, 'rgba(56, 189, 248, 0.38)', timeP);
    drawText(ctx, 'Pre-RMSNorm · 18 词元轴', 136, 71, { size: 9.0, weight: 'bold', color: C.blue, mono: true, alpha: timeP });

    drawPill(ctx, 36, 206, 200, 24, 'rgba(56, 189, 248, 0.38)', timeP);
    drawText(ctx, 'RoPE 旋转编码 (θ = 10000)', 136, 218, { size: 9.4, weight: 'bold', color: C.cyanBright, mono: true, alpha: timeP });

    drawPill(ctx, 36, 352, 200, 56, 'rgba(34, 211, 238, 0.32)', timeP);
    drawText(ctx, '12 头 × 64 维多头注意力', 136, 370, { size: 9.8, weight: 'bold', color: C.ivory, alpha: timeP });
    drawText(ctx, '严格编码时间先后顺序', 136, 392, { size: 9.0, color: C.muted, alpha: timeP });

    if (groupP > 0.05) {
      drawPill(ctx, 246, 198, 42, 58, 'rgba(167, 139, 250, 0.50)', groupP);
      drawText(ctx, '转置', 267, 213, { size: 8.8, weight: 'bold', color: C.violetBright, alpha: groupP });
      drawText(ctx, '13×18', 267, 227, { size: 7.8, color: C.muted, mono: true, alpha: groupP });
      drawText(ctx, '18×13', 267, 243, { size: 7.8, color: C.ivory, mono: true, alpha: groupP });
    }

    drawPill(ctx, 298, 26, 204, 28, 'rgba(52, 211, 153, 0.50)', groupP);
    drawText(ctx, '2. 组自注意力 (Group)', 400, 40, { size: 10.6, weight: 'bold', color: C.emeraldBright, alpha: groupP });

    drawPill(ctx, 314, 60, 172, 22, 'rgba(239, 83, 80, 0.48)', groupP);
    drawText(ctx, '无 RoPE · 通道置换对称', 400, 71, { size: 9.0, weight: 'bold', color: C.crimsonBright, alpha: groupP });

    drawPill(ctx, 300, tgtY1 - 16, 82, 32, C.cyanBright, groupP);
    drawText(ctx, '510880', 341, tgtY1, { size: 10.2, weight: 'bold', color: C.cyanBright, mono: true, alpha: groupP });

    drawPill(ctx, 300, tgtY2 - 16, 82, 32, C.goldBright, groupP);
    drawText(ctx, '510050', 341, tgtY2, { size: 10.2, weight: 'bold', color: C.goldBright, mono: true, alpha: groupP });

    drawPill(ctx, 300, 352, 200, 56, 'rgba(52, 211, 153, 0.32)', groupP);
    drawText(ctx, '沿 13 通道轴跨市场融合', 400, 370, { size: 9.8, weight: 'bold', color: C.emeraldBright, alpha: groupP });
    drawText(ctx, 'iVIX / 基差信号注入双标的', 400, 392, { size: 8.8, color: C.slate, alpha: groupP });

    drawPill(ctx, 542, 26, 206, 28, 'rgba(167, 139, 250, 0.50)', ffnP);
    drawText(ctx, '3. 前馈网络 FFN + 残差', 645, 40, { size: 10.6, weight: 'bold', color: C.violetBright, alpha: ffnP });

    drawPill(ctx, 558, 60, 174, 22, 'rgba(167, 139, 250, 0.38)', ffnP);
    drawText(ctx, 'Pre-RMSNorm + Skip', 645, 71, { size: 9.0, weight: 'bold', color: C.violetBright, mono: true, alpha: ffnP });

    drawPill(ctx, 554, 100, 182, 36, C.cyan, ffnP);
    drawText(ctx, '输入 x ∈ R^(13×18×768)', 645, 118, { size: 9.4, weight: 'bold', color: C.cyanBright, mono: true, alpha: ffnP });

    drawPill(ctx, 554, 164, 182, 40, C.violetBright, ffnP);
    drawText(ctx, '升维 768 → 3072 (ReLU)', 645, 184, { size: 9.8, weight: 'bold', color: C.violetBright, mono: true, alpha: ffnP });

    drawPill(ctx, 554, 230, 182, 38, C.emeraldBright, ffnP);
    drawText(ctx, '降维 3072 → 768 + x', 645, 249, { size: 9.8, weight: 'bold', color: C.emeraldBright, mono: true, alpha: ffnP });

    drawPill(ctx, 548, 282, 194, 54, 'rgba(247, 183, 49, 0.52)', ffnP);
    drawText(ctx, '堆叠 12 层 (Layer ' + activeLayer + '/12)', 645, 300, { size: 9.8, weight: 'bold', color: C.goldBright, alpha: ffnP });
    drawText(ctx, '最终 RMSNorm 收口输出', 645, 320, { size: 8.8, color: C.muted, alpha: ffnP });

    drawPill(ctx, 548, 352, 194, 56, 'rgba(34, 211, 238, 0.35)', ffnP);
    drawText(ctx, '输出精炼隐状态张量', 645, 370, { size: 9.8, weight: 'bold', color: C.ivory, alpha: ffnP });
    drawText(ctx, '13 × 18 × 768 (切片 h_18)', 645, 392, { size: 9.0, color: C.cyanBright, mono: true, alpha: ffnP });
  }

  root.SCENE_STUDIO['w-chronos2-step3-dual-attn'] = function (el) {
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
