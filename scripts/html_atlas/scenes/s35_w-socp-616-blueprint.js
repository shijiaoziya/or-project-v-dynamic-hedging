/**
 * Scene 35 (#w-socp-616-blueprint): 616 变量 × 608 约束 SOCP 稀疏蓝图
 * Restored & elevated block-by-block 608x616 sparse matrix assembly (820x420, zoom = 1.0, duration = 18.0s).
 * Pure linear algebra & convex optimization — ZERO childish analogies, ZERO PPT cards, explicit align.
 *
 * Exact structure (docs/study_guide.md L730-750):
 *   616 columns = 12 (x_t, x_{t+1}, u_t^±, u_{t+1}^±)
 *               + 4  (eta_1, eta_10, t_1, t_2)
 *               + 300 (z_1 in R_+^300)
 *               + 300 (z_10 in R_+^300)
 *   608 rows    = (1) 4 continuity equations
 *               + (2) 2 30% margin linear inequalities
 *               + (3) 2 second-order cones (||x_t||_2 <= t_1, ||x_{t+1}||_2 <= t_2)
 *               + (4) 300 5d CVaR rows (-Sigma_1, -1, -I_{300})
 *               + (5) 300 10d CVaR rows (-Sigma_1, -Sigma_2, -1, -I_{300})
 *   Sparsity: ~3,024 / 374,528 nonzeros (~0.81% dense => >99.0% zero matrix).
 *   Schur complement eliminates -I_{300} blocks -> 16x16 Newton core -> < 5 ms global optimum x_t^*.
 *
 * Registers: window.SCENE_STUDIO['w-socp-616-blueprint']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    stageTint: 'rgba(15, 23, 42, 0.44)',
    pillBg: 'rgba(11, 15, 25, 0.92)',
    grid: 'rgba(148, 163, 184, 0.10)',
    rail: 'rgba(148, 163, 184, 0.24)',
    axis: 'rgba(148, 163, 184, 0.48)',
    fut: '#38bdf8',
    futDim: 'rgba(56, 189, 248, 0.28)',
    put: '#c084fc',
    putDim: 'rgba(192, 132, 252, 0.28)',
    gold: '#f7b731',
    margin: '#ef5350',
    sparse: '#26a69a',
    sparseBright: '#5eead4',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    title: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.16,
      text: '按列展开 $616$ 个连续变量：$12$ 个两期仓位与换手变量 $(x_t, x_{t+1}, u^\\pm)$、$+4$ 个标量 $(\\eta_1, \\eta_{10}, t_1, t_2)$、$+300$ 个 $z_1$ 与 $+300$ 个 $z_{10}$。'
    },
    {
      p0: 0.16,
      p1: 0.26,
      text: '分块 ①（$4$ 条仓位递推等式）：精确耦合两期持仓与非负买卖拆分 $x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-$、$x_{t+1} = (1-r)\\odot x_t + u_{t+1}^+ - u_{t+1}^-$。'
    },
    {
      p0: 0.26,
      p1: 0.35,
      text: '分块 ②（$2$ 条 $30\\%$ 保证金线性不等式）：约束两期期货保证金与期权权利金之和 $0.12|x_k^{\\text{fut}}| + \\frac{P_t^{\\text{opt}}}{S_t} x_k^{\\text{put}} \\le 0.30$。'
    },
    {
      p0: 0.35,
      p1: 0.46,
      text: '分块 ③（$2$ 个二维二阶锥约束）：将欧氏范数惩罚线性化为 $\\|x_t\\|_2 \\le t_1$ 与 $\\|x_{t+1}\\|_2 \\le t_2$，分别耦合仓位列与标量 $t_1, t_2$。'
    },
    {
      p0: 0.46,
      p1: 0.58,
      text: '分块 ④（$300$ 条 $5$ 日 CVaR 块）：由左端耦合块 $-\\Sigma_1$、阈值列 $-1$ 与左上单位对角阵 $-I_{300}$ 组成，定义超额尾损 $z_1 \\in \\mathbb{R}_+^{300}$。'
    },
    {
      p0: 0.58,
      p1: 0.70,
      text: '分块 ⑤（$300$ 条 $10$ 日 CVaR 块）：同时耦合两期收益块 $-\\Sigma_1, -\\Sigma_2$、阈值列 $-1$ 与右下对角阵 $-I_{300}$，合计构成完整 $608 \\times 616$ 约束矩阵！'
    },
    {
      p0: 0.70,
      p1: 0.85,
      text: '整张 $608 \\times 616$ 矩阵超过 $99.0\\%$ 为零元素：任意第 $s$ 行仅耦合前 $16$ 列与自身对角元 $z_{1,s}$，经 Schur 补消元直接约化为 $16 \\times 16$ 牛顿核！'
    },
    {
      p0: 0.85,
      p1: 1.01,
      text: '稀疏内点法在 $< 5\\text{ ms}$ 内求得唯一全局最优解，滚动投影提取第 $1$ 期最优权重 $x_t^* = x_t^{\\text{raw}}$ 送入外层滞回执行带。'
    }
  ];

  function getSubtitle(p) {
    for (var i = 0; i < SUBTITLES.length; i++) {
      if (p >= SUBTITLES[i].p0 && p < SUBTITLES[i].p1) return SUBTITLES[i].text;
    }
    return SUBTITLES[SUBTITLES.length - 1].text;
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutBack(t) {
    var x = clamp01(t);
    var c1 = 1.35;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: o.size || 11,
        color: o.color || C.ivory,
        weight: o.weight || 'bold',
        align: align,
        baseline: baseline
      });
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]|\\text|\\mathbb/g, ''), x, y, {
        size: o.size || 11,
        color: o.color || C.ivory,
        weight: o.weight || 'bold',
        align: align,
        baseline: baseline
      });
    }
    ctx.restore();
  }

  function drawDarkPill(ctx, cx, cy, w, h, alpha, strokeCol) {
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
    ctx.fillStyle = C.pillBg;
    roundRectPath(ctx, cx - w * 0.5, cy - h * 0.5, w, h, Math.min(8, h * 0.4));
    ctx.fill();
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(ang - 0.42), y2 - size * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - size * Math.cos(ang + 0.42), y2 - size * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBracket(ctx, x, yTop, yBot, dir, lip, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + dir * lip, yTop);
    ctx.lineTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.lineTo(x + dir * lip, yBot);
    ctx.stroke();
    ctx.restore();
  }

  function drawTopSpanBracket(ctx, xL, xR, y, h, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.25;
    ctx.beginPath();
    ctx.moveTo(xL + 2, y + h);
    ctx.lineTo(xL + 2, y);
    ctx.lineTo(xR - 2, y);
    ctx.lineTo(xR - 2, y + h);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, alpha) {
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
    if (typeof ctx.createRadialGradient === 'function') {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.0);
      g.addColorStop(0, color);
      g.addColorStop(0.35, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draw a miniature glowing 3D second-order cone (||x_k||_2 <= t_k)
   * centered at (cx, cy) with vertical axis pointing upward from apex.
   */
  function drawMini3DCone(ctx, cx, cy, rx, h, progress, pulseGlow) {
    if (progress <= 0.01) return;
    var sc = lerp(0.38, 1.0, easeOutBack(progress));
    var rX = Math.max(2, rx * sc);
    var rY = Math.max(1, rx * 0.34 * sc);
    var halfH = h * 0.5 * sc;
    var topY = cy - halfH + rY * 0.6;
    var apexY = cy + halfH;
    var boost = pulseGlow || 0;

    ctx.save();
    ctx.globalAlpha *= clamp01(progress * 1.4);

    if (typeof ctx.createRadialGradient === 'function') {
      var aura = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx * (1.80 + 0.50 * boost));
      aura.addColorStop(0, 'rgba(192, 132, 252, ' + (0.34 + 0.26 * boost).toFixed(2) + ')');
      aura.addColorStop(0.55, 'rgba(247, 183, 49, ' + (0.10 + 0.14 * boost).toFixed(2) + ')');
      aura.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, rx * (1.80 + 0.50 * boost), 0, Math.PI * 2);
      ctx.fill();
    }

    var bodyFill = 'rgba(192, 132, 252, 0.24)';
    if (typeof ctx.createLinearGradient === 'function') {
      var lg = ctx.createLinearGradient(cx - rX, topY, cx + rX, topY);
      lg.addColorStop(0, 'rgba(56, 189, 248, ' + (0.34 + 0.18 * boost).toFixed(2) + ')');
      lg.addColorStop(0.45, 'rgba(192, 132, 252, ' + (0.28 + 0.20 * boost).toFixed(2) + ')');
      lg.addColorStop(1, 'rgba(109, 40, 217, ' + (0.16 + 0.14 * boost).toFixed(2) + ')');
      bodyFill = lg;
    }
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(cx - rX, topY);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(cx + rX, topY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(192, 132, 252, ' + (0.20 + 0.18 * boost).toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(cx, topY, rX, rY, 0, 0, Math.PI * 2);
    ctx.fill();

    var midT = 0.54;
    var midY = lerp(apexY, topY, midT);
    ctx.strokeStyle = 'rgba(248, 250, 252, ' + (0.28 + 0.24 * boost).toFixed(2) + ')';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, midY, rX * midT, rY * midT, 0, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(247, 183, 49, ' + (0.65 + 0.30 * boost).toFixed(2) + ')';
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(cx, apexY);
    ctx.lineTo(cx, topY - 1);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.strokeStyle = boost > 0.2 ? C.ivory : C.put;
    ctx.lineWidth = 1.45 + 0.35 * boost;
    ctx.beginPath();
    ctx.moveTo(cx - rX, topY);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(cx + rX, topY);
    ctx.stroke();

    ctx.strokeStyle = C.put;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, topY, rX, rY, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.arc(cx, apexY, 2.0 + 0.5 * boost, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  root.SCENE_STUDIO['w-socp-616-blueprint'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var BASE_W = 820;
    var BASE_H = 420;

    // Exact nonzero structure of the 4 continuity equations across 12 decision vars:
    // cols: 0-1 (x_t), 2-3 (x_{t+1}), 4-5 (u_t^+), 6-7 (u_t^-), 8-9 (u_{t+1}^+), 10-11 (u_{t+1}^-)
    var EQ_CELLS = [
      { r: 0, c: 0, sign: 1 }, { r: 0, c: 4, sign: -1 }, { r: 0, c: 6, sign: 1 },
      { r: 1, c: 1, sign: 1 }, { r: 1, c: 5, sign: -1 }, { r: 1, c: 7, sign: 1 },
      { r: 2, c: 0, sign: -1 }, { r: 2, c: 2, sign: 1 }, { r: 2, c: 8, sign: -1 }, { r: 2, c: 10, sign: 1 },
      { r: 3, c: 1, sign: -1 }, { r: 3, c: 3, sign: 1 }, { r: 3, c: 9, sign: -1 }, { r: 3, c: 11, sign: 1 }
    ];

    // Exact nonzero structure of the 2 30% margin linear inequalities:
    var MARGIN_CELLS = [
      { r: 0, c: 0 }, { r: 0, c: 1 },
      { r: 1, c: 2 }, { r: 1, c: 3 }
    ];

    // Deterministic scenario intensity pattern for -Sigma_1 and -Sigma_2 coupling strips
    var STRIP_BINS = 26;
    var stripAlpha1 = [];
    var stripAlpha2 = [];
    for (var bi = 0; bi < STRIP_BINS; bi++) {
      stripAlpha1.push(0.30 + 0.34 * Math.abs(Math.sin((bi + 1) * 1.73)));
      stripAlpha2.push(0.28 + 0.36 * Math.abs(Math.cos((bi + 1) * 2.11)));
    }

    return root.createStudioStage(el, {
      title: '616 变量 × 608 约束 SOCP 稀疏蓝图',
      height: BASE_H,
      duration: 18.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        // Uniform zoom = 1.0 fit inside viewport (zero pan clipping)
        var sc = Math.min(w / BASE_W, h / BASE_H);
        var ox = (w - BASE_W * sc) * 0.5;
        var oy = (h - BASE_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // =====================================================================
        // UNIFIED 608 x 616 BLOCK-SPARSE MATRIX GEOMETRY (visible from t = 0)
        // =====================================================================
        var mX = 114;
        var mY = 70;
        var mW = 532;
        var mH = 294;

        // 4 Column Partitions (12 + 4 + 300 + 300 = 616 cols)
        var c1W = 132;              // 114..246 (12 vars, 11px per col)
        var c2W = 92;               // 246..338 (4 scalars, 23px per col)
        var c3W = 154;              // 338..492 (300 z_1)
        var c4W = mW - c1W - c2W - c3W; // 492..646 (300 z_10 = 154px)
        var c1X = mX;
        var c2X = c1X + c1W;
        var c3X = c2X + c2W;
        var c4X = c3X + c3W;

        // 5 Row Partitions (4 + 2 + 2 + 300 + 300 = 608 rows)
        var rEqY   = mY;            // 70..108  (h=38)
        var rEqH   = 38;
        var rMargY = rEqY + rEqH;   // 108..134 (h=26)
        var rMargH = 26;
        var rConeY = rMargY + rMargH; // 134..180 (h=46)
        var rConeH = 46;
        var rZ1Y   = rConeY + rConeH; // 180..272 (h=92)
        var rZ1H   = 92;
        var rZ2Y   = rZ1Y + rZ1H;   // 272..364 (h=92)
        var rZ2H   = mY + mH - rZ2Y;

        var coreW = c1W + c2W;      // 224
        var coreH = rEqH + rMargH + rConeH; // 110
        var subW1 = c1W / 12;
        var subW2 = c2W / 4;

        // ---------------------------------------------------------------------
        // PHASE TIMING ENVELOPES (duration = 18.0s, unhurried block-by-block!)
        // ---------------------------------------------------------------------
        // Phase 0 (0.00..0.16): Column headers light up 12 -> +4 -> +300 -> +300
        var pCol1 = easeOutCubic(seg(p, 0.00, 0.05));
        var pCol2 = easeOutCubic(seg(p, 0.04, 0.09));
        var pCol3 = easeOutCubic(seg(p, 0.08, 0.13));
        var pCol4 = easeOutCubic(seg(p, 0.11, 0.16));

        // Phase 1 (0.16..0.70): 5 constraint blocks snap in sequentially!
        var pBlk1 = easeOutCubic(seg(p, 0.16, 0.25));   // (1) 4 continuity eqs
        var pBlk2 = easeOutCubic(seg(p, 0.26, 0.34));   // (2) 2 30% margin rows
        var pBlk3 = easeOutCubic(seg(p, 0.35, 0.45));   // (3) 2 3D SOCP cones
        var pBlk4 = easeInOutCubic(seg(p, 0.46, 0.57)); // (4) 300 5d CVaR z_1 block
        var pBlk5 = easeInOutCubic(seg(p, 0.58, 0.69)); // (5) 300 10d CVaR z_10 block

        // Phase 2 (0.70..0.85): 99.0% zero matrix reveal + Row s Schur highlight
        var pZeroReveal = easeOutCubic(seg(p, 0.70, 0.76));
        var pSpotRow = easeOutCubic(seg(p, 0.73, 0.78)) * (1 - easeOutCubic(seg(p, 0.84, 0.87)));

        // Phase 3 (0.85..1.00): Parallel sparse IPM wave (< 5 ms) + x_t^* extraction
        var pSolveWave = easeInOutCubic(seg(p, 0.85, 0.93));
        var pFlash     = seg(p, 0.885, 0.955);
        var pExtract   = easeOutCubic(seg(p, 0.89, 0.97));
        var pConverge  = easeOutCubic(seg(p, 0.91, 0.98));

        // Soft focus multiplier per block: 1.0 while active or after full assembly, 0.68 when settled behind another active block
        function focusMul(activeStart, activeEnd) {
          if (p >= 0.70) {
            return lerp(1.0, 0.56, pSpotRow);
          }
          if (p >= activeStart && p <= activeEnd) return 1.0;
          return 0.68;
        }
        var f1 = focusMul(0.16, 0.26);
        var f2 = focusMul(0.26, 0.35);
        var f3 = focusMul(0.35, 0.46);
        var f4 = focusMul(0.46, 0.58);
        var f5 = focusMul(0.58, 0.70);

        // Helper: horizontal parallel Newton wavefront boost in Phase 3
        var waveX = mX + mW * pSolveWave;
        function waveBoost(px) {
          if (p < 0.85 || p > 0.96) return 0;
          var d = px - waveX;
          return Math.exp(-(d * d) / (40 * 40)) * (1 - seg(p, 0.93, 0.96));
        }

        // =====================================================================
        // 0. BASE MATRIX BLUEPRINT SKELETON & ZERO-LATTICE (VISIBLE FROM t = 0)
        // =====================================================================
        ctx.fillStyle = C.stageTint;
        ctx.fillRect(mX, mY, mW, mH);

        // Subtle zero-dot lattice inside the sparse right 600 cols
        ctx.save();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        for (var gx = c3X + 10; gx < mX + mW - 6; gx += 18) {
          for (var gy = mY + 10; gy < mY + mH - 6; gy += 16) {
            ctx.fillRect(gx, gy, 1.5, 1.5);
          }
        }
        ctx.restore();

        // Partition lines
        ctx.save();
        ctx.strokeStyle = C.rail;
        ctx.lineWidth = 1;
        [c2X, c3X].forEach(function (vx) {
          ctx.beginPath(); ctx.moveTo(vx, mY); ctx.lineTo(vx, mY + mH); ctx.stroke();
        });
        setDashSafe(ctx, [3, 4]);
        ctx.strokeStyle = 'rgba(38, 166, 154, 0.26)';
        ctx.beginPath(); ctx.moveTo(c4X, mY); ctx.lineTo(c4X, mY + mH); ctx.stroke();
        setDashSafe(ctx, []);

        ctx.strokeStyle = C.rail;
        [rMargY, rConeY, rZ1Y, rZ2Y].forEach(function (hy) {
          ctx.beginPath(); ctx.moveTo(mX, hy); ctx.lineTo(mX + mW, hy); ctx.stroke();
        });
        ctx.restore();

        // Subtle micro-column ticks inside Col 1 (12 vars) & Col 2 (4 scalars)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        for (var s1 = 1; s1 < 12; s1++) {
          var sx1 = c1X + s1 * subW1;
          ctx.beginPath();
          ctx.moveTo(sx1, mY);
          ctx.lineTo(sx1, s1 <= 4 ? mY + mH : rZ1Y);
          ctx.stroke();
        }
        for (var s2 = 1; s2 < 4; s2++) {
          var sx2 = c2X + s2 * subW2;
          ctx.beginPath();
          ctx.moveTo(sx2, mY);
          ctx.lineTo(sx2, mY + mH);
          ctx.stroke();
        }
        ctx.restore();

        // Outer architectural matrix brackets [ ... ]
        drawBracket(ctx, mX - 3, mY - 2, mY + mH + 2, 1, 10, C.axis, 2.2);
        drawBracket(ctx, mX + mW + 3, mY - 2, mY + mH + 2, -1, 10, C.axis, 2.2);

        // Top dimension ruler (locked cleanly to 608 x 616 SOCP across all frames)
        drawTopSpanBracket(ctx, mX, mX + mW, 24, 5, 'rgba(148, 163, 184, 0.30)', 1.1);
        drawMathSafe(ctx, '$608 \\times 616\\;\\text{SOCP}$', mX + mW * 0.5, 13, {
          size: 11.5,
          color: p >= 0.70 ? C.gold : C.text,
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });

        // 4 Column Group Headers (12 -> +4 -> +300 -> +300 = 616)
        var colHeaders = [
          { x: c1X, w: c1W, col: C.fut,          cnt: '$12$',   sym: '$x_t,x_{t+1},u^\\pm$',    a: lerp(0.32, 1.0, pCol1), sz: 9.6 },
          { x: c2X, w: c2W, col: C.gold,         cnt: '$+4$',   sym: '$\\eta_1,\\eta_{10},t_1,t_2$', a: lerp(0.30, 1.0, pCol2), sz: 9.0 },
          { x: c3X, w: c3W, col: C.sparseBright, cnt: '$+300$', sym: '$z_1 \\in \\mathbb{R}_+^{300}$', a: lerp(0.28, 1.0, pCol3), sz: 9.6 },
          { x: c4X, w: c4W, col: C.sparseBright, cnt: '$+300$', sym: '$z_{10} \\in \\mathbb{R}_+^{300}$', a: lerp(0.28, 1.0, pCol4), sz: 9.6 }
        ];
        for (var ch = 0; ch < colHeaders.length; ch++) {
          var cd = colHeaders[ch];
          ctx.save();
          ctx.globalAlpha = cd.a;
          drawTopSpanBracket(ctx, cd.x, cd.x + cd.w, 63, 5, cd.col, 1.4);
          drawMathSafe(ctx, cd.cnt, cd.x + cd.w * 0.5, 39, {
            size: 12, color: cd.col, weight: 'bold', align: 'center', baseline: 'middle'
          });
          drawMathSafe(ctx, cd.sym, cd.x + cd.w * 0.5, 54, {
            size: cd.sz, color: ch === 0 ? C.text : cd.col, weight: 'bold', align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // 5 Row Axis Labels on Left (highlight cleanly as each block lands)
        var rowDefs = [
          { y: rEqY + rEqH * 0.5,     expr: '$4$ 递推',     col: C.fut,          a: lerp(0.34, 1.0, pBlk1) * (pBlk1 > 0.01 ? f1 : 1) },
          { y: rMargY + rMargH * 0.5, expr: '$2$ 保证金',   col: C.margin,       a: lerp(0.34, 1.0, pBlk2) * (pBlk2 > 0.01 ? f2 : 1) },
          { y: rConeY + rConeH * 0.5, expr: '$2$ 二阶锥',   col: C.put,          a: lerp(0.34, 1.0, pBlk3) * (pBlk3 > 0.01 ? f3 : 1) },
          { y: rZ1Y + rZ1H * 0.5,     expr: '$300\\,z_1$',  col: C.sparseBright, a: lerp(0.30, 1.0, pBlk4) * (1 - pSpotRow) },
          { y: rZ2Y + rZ2H * 0.5,     expr: '$300\\,z_{10}$', col: C.sparseBright, a: lerp(0.30, 1.0, pBlk5) * (pBlk5 > 0.01 ? f5 : 1) }
        ];
        for (var rd = 0; rd < rowDefs.length; rd++) {
          var rItem = rowDefs[rd];
          ctx.save();
          ctx.globalAlpha = rItem.a;
          ctx.strokeStyle = rItem.col;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(mX - 9, rItem.y);
          ctx.lineTo(mX - 4, rItem.y);
          ctx.stroke();
          drawMathSafe(ctx, rItem.expr, mX - 13, rItem.y, {
            size: 10.5, color: rItem.col, weight: 'bold', align: 'right', baseline: 'middle'
          });
          ctx.restore();
        }

        // Right-edge destination bracketed vector slot (visible softly from t = 0)
        var vecBoxX = 696;
        var vecBoxY = 174;
        var vecBoxW = 98;
        var vecBoxH = 86;
        ctx.save();
        ctx.globalAlpha = lerp(0.24, 0.96, pExtract);
        drawBracket(ctx, vecBoxX, vecBoxY, vecBoxY + vecBoxH, 1, 9, pExtract > 0.2 ? C.gold : C.rail, 2.0);
        drawBracket(ctx, vecBoxX + vecBoxW, vecBoxY, vecBoxY + vecBoxH, -1, 9, pExtract > 0.2 ? C.gold : C.rail, 2.0);
        if (pExtract < 0.08) {
          drawMathSafe(ctx, '$x_t^*$', vecBoxX + vecBoxW * 0.5, vecBoxY - 15, {
            size: 12.5, color: C.muted, align: 'center', baseline: 'middle'
          });
        }
        ctx.restore();

        // =====================================================================
        // BLOCK (1): 4 CONTINUITY EQUATIONS (p = 0.16..0.26)
        // =====================================================================
        if (pBlk1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = f1;
          var rowH4 = (rEqH - 6) / 4;
          // Active focus band tint while Block 1 snaps in
          if (p >= 0.16 && p <= 0.26) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
            ctx.fillRect(c1X + 1, rEqY + 1, coreW - 2, rEqH - 2);
          }
          for (var ei = 0; ei < EQ_CELLS.length; ei++) {
            var ec = EQ_CELLS[ei];
            var cellDelay = ec.r * 0.14 + ec.c * 0.025;
            var cProg = easeOutBack(seg(pBlk1, cellDelay * 0.6, 0.55 + cellDelay * 0.4));
            if (cProg <= 0.01) continue;

            var targetX = c1X + ec.c * subW1 + 1.5;
            var targetY = rEqY + 3 + ec.r * rowH4 + 1;
            var slideOffset = (1 - clamp01(cProg)) * -18;
            var cw = subW1 - 3;
            var ch = rowH4 - 2;
            var wb1 = waveBoost(targetX + cw * 0.5);

            ctx.save();
            ctx.globalAlpha *= clamp01(cProg * 1.3);
            ctx.fillStyle = wb1 > 0.28 ? C.ivory : (ec.sign > 0 ? C.fut : '#0284c7');
            roundRectPath(ctx, targetX + slideOffset, targetY, cw, ch, 2);
            ctx.fill();
            ctx.restore();
          }

          drawMathSafe(ctx, '$x_k = \\tilde{x} + u^+ - u^-$', c2X + c2W * 0.5, rEqY + rEqH * 0.5, {
            size: 8.6, color: C.fut, align: 'center', baseline: 'middle',
            alpha: easeOutCubic(seg(pBlk1, 0.42, 1.0)) * 0.90
          });
          ctx.restore();
        }

        // =====================================================================
        // BLOCK (2): 2 30% MARGIN LINEAR INEQUALITIES (p = 0.26..0.35)
        // =====================================================================
        if (pBlk2 > 0.01) {
          ctx.save();
          ctx.globalAlpha = f2;
          var rowH2 = (rMargH - 6) / 2;
          if (p >= 0.26 && p <= 0.35) {
            ctx.fillStyle = 'rgba(239, 83, 80, 0.09)';
            ctx.fillRect(c1X + 1, rMargY + 1, coreW - 2, rMargH - 2);
          }
          for (var mi = 0; mi < MARGIN_CELLS.length; mi++) {
            var mc = MARGIN_CELLS[mi];
            var mProg = easeOutBack(seg(pBlk2, mi * 0.12, 0.52 + mi * 0.12));
            if (mProg <= 0.01) continue;

            var mx = c1X + mc.c * subW1 + 1.5;
            var my = rMargY + 3 + mc.r * rowH2 + 1;
            var mSlide = (1 - clamp01(mProg)) * -16;
            var mwCell = subW1 - 3;
            var mhCell = rowH2 - 2;
            var wb2 = waveBoost(mx + mwCell * 0.5);

            ctx.save();
            ctx.globalAlpha *= clamp01(mProg * 1.3);
            ctx.fillStyle = wb2 > 0.28 ? C.ivory : C.margin;
            roundRectPath(ctx, mx + mSlide, my, mwCell, mhCell, 2);
            ctx.fill();
            ctx.restore();
          }

          drawMathSafe(ctx, '$\\le 30\\%$', c2X + c2W * 0.5, rMargY + rMargH * 0.5, {
            size: 10, color: C.margin, weight: 'bold', align: 'center', baseline: 'middle',
            alpha: easeOutCubic(seg(pBlk2, 0.35, 1.0))
          });
          ctx.restore();
        }

        // =====================================================================
        // BLOCK (3): 2 SECOND-ORDER CONES ||x_k||_2 <= t_k (p = 0.35..0.46)
        // =====================================================================
        if (pBlk3 > 0.01) {
          ctx.save();
          ctx.globalAlpha = f3;
          if (p >= 0.35 && p <= 0.46) {
            ctx.fillStyle = 'rgba(192, 132, 252, 0.08)';
            ctx.fillRect(c1X + 1, rConeY + 1, coreW - 2, rConeH - 2);
          }

          var cone1Prog = seg(pBlk3, 0.00, 0.70);
          var cone2Prog = seg(pBlk3, 0.22, 0.94);

          var c1CenterX = c1X + subW1 * 3.0;
          var c2CenterX = c1X + subW1 * 8.4;
          var coneMidY  = rConeY + rConeH * 0.5;

          var t1X = c2X + subW2 * 2.5;
          var t2X = c2X + subW2 * 3.5;
          var t1Y = rConeY + 14;
          var t2Y = rConeY + 32;

          var wbC1 = waveBoost(c1CenterX);
          var wbC2 = waveBoost(c2CenterX);

          // Connecting wires linking Cone 1 -> t_1 and Cone 2 -> t_2
          ctx.save();
          ctx.strokeStyle = 'rgba(247, 183, 49, 0.68)';
          ctx.lineWidth = 1.25;
          setDashSafe(ctx, [3, 2]);
          ctx.globalAlpha *= easeOutCubic(cone1Prog) * 0.85;
          ctx.beginPath(); ctx.moveTo(c1CenterX + 15, t1Y); ctx.lineTo(t1X - 6, t1Y); ctx.stroke();
          if (cone2Prog > 0.05) {
            ctx.globalAlpha = f3 * easeOutCubic(cone2Prog) * 0.85;
            ctx.beginPath(); ctx.moveTo(c2CenterX + 15, t2Y); ctx.lineTo(t2X - 6, t2Y); ctx.stroke();
          }
          setDashSafe(ctx, []);
          ctx.restore();

          drawMini3DCone(ctx, c1CenterX, coneMidY, 14, 34, cone1Prog, wbC1);
          drawMini3DCone(ctx, c2CenterX, coneMidY, 14, 34, cone2Prog, wbC2);

          if (cone1Prog > 0.15) {
            ctx.save();
            ctx.globalAlpha *= easeOutCubic(cone1Prog);
            ctx.fillStyle = wbC1 > 0.28 ? C.ivory : C.gold;
            roundRectPath(ctx, t1X - 6, t1Y - 5, 12, 10, 2.5);
            ctx.fill();
            ctx.restore();
          }
          if (cone2Prog > 0.15) {
            ctx.save();
            ctx.globalAlpha *= easeOutCubic(cone2Prog);
            ctx.fillStyle = wbC2 > 0.28 ? C.ivory : C.gold;
            roundRectPath(ctx, t2X - 6, t2Y - 5, 12, 10, 2.5);
            ctx.fill();
            ctx.restore();
          }

          drawMathSafe(ctx, '$\\|x_k\\|_2 \\le t_k$', c3X + 12, coneMidY, {
            size: 10.8, color: C.put, weight: 'bold', align: 'left', baseline: 'middle',
            alpha: easeOutCubic(seg(pBlk3, 0.35, 1.0))
          });
          ctx.restore();
        }

        // Core perimeter subtle accent once blocks 1..3 assemble
        if (pBlk1 > 0.1) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 1.25;
          ctx.strokeRect(c1X + 1, mY + 1, coreW - 2, coreH - 2);
          ctx.restore();
        }

        // Helper for crisp -I_{300} diagonal block
        function drawDiagIdentityBlock(x0, y0, bw, bh, prog, alphaMul, labelPos) {
          if (prog <= 0.01) return;
          var steps = 32;
          var pad = 5;
          var xStart = x0 + pad;
          var yStart = y0 + pad;
          var spanX = bw - pad * 2;
          var spanY = bh - pad * 2;
          var stepW = spanX / steps;
          var stepH = spanY / steps;
          var activeSteps = Math.max(1, Math.floor(steps * prog));

          ctx.save();
          ctx.globalAlpha = alphaMul;
          for (var k = 0; k < activeSteps; k++) {
            var tx = xStart + k * stepW;
            var ty = yStart + k * stepH;
            var wb = waveBoost(tx + stepW * 0.5);
            ctx.fillStyle = wb > 0.24 ? C.gold : (k % 3 === 0 ? C.sparseBright : C.sparse);
            ctx.fillRect(tx, ty, Math.max(2.6, stepW + 1.1), Math.max(2.0, stepH + 0.8));
          }

          var xEnd = xStart + spanX * prog;
          var yEnd = yStart + spanY * prog;
          ctx.strokeStyle = 'rgba(94, 234, 212, 0.52)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(xStart, yStart);
          ctx.lineTo(xEnd, yEnd);
          ctx.stroke();

          if (prog > 0.04 && prog < 0.97) {
            drawGlowDot(ctx, xEnd, yEnd, 2.8, C.sparseBright, 0.95);
          }

          if (prog > 0.52) {
            var lx = labelPos === 'top' ? x0 + bw * 0.68 : x0 + bw * 0.30;
            var ly = labelPos === 'top' ? y0 + bh * 0.22 : y0 + bh * 0.76;
            drawMathSafe(ctx, '$-I_{300}$', lx, ly, {
              size: 10.2, color: C.sparseBright, weight: 'bold', align: 'center', baseline: 'middle',
              alpha: seg(prog, 0.52, 1.0) * 0.94
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // BLOCK (4): 300 5-DAY CVaR ROWS (-Sigma_1, -1, -I_{300}) (p = 0.46..0.58)
        // =====================================================================
        if (pBlk4 > 0.01) {
          var stripP4 = easeOutCubic(seg(pBlk4, 0.00, 0.65));
          var z1CurH = (rZ1H - 6) * stripP4;
          var binH1 = (rZ1H - 6) / STRIP_BINS;
          var maxBins1 = Math.floor(STRIP_BINS * stripP4);

          ctx.save();
          ctx.globalAlpha = f4;

          // -Sigma_1 coupling strip in x_t columns (cols 0..1)
          for (var b1 = 0; b1 < maxBins1; b1++) {
            var by1 = rZ1Y + 3 + b1 * binH1;
            var wb4 = waveBoost(c1X + subW1);
            ctx.fillStyle = wb4 > 0.28
              ? 'rgba(248, 250, 252, ' + (0.55 + 0.4 * wb4).toFixed(2) + ')'
              : 'rgba(56, 189, 248, ' + stripAlpha1[b1].toFixed(2) + ')';
            ctx.fillRect(c1X + 2, by1, subW1 * 2 - 4, Math.max(1.4, binH1 - 1));
          }

          // eta_1 coupling column (-1) in Col 2 lane 0
          var eta1X = c2X + subW2 * 0.5;
          var wbEta1 = waveBoost(eta1X);
          ctx.fillStyle = wbEta1 > 0.28 ? C.ivory : 'rgba(247, 183, 49, 0.76)';
          roundRectPath(ctx, eta1X - 5, rZ1Y + 3, 10, Math.max(2, z1CurH), 2);
          ctx.fill();

          if (stripP4 > 0.55) {
            var lbl4A = seg(stripP4, 0.55, 1.0) * 0.92;
            drawMathSafe(ctx, '$-\\Sigma_1$', c1X + subW1 * 5.2, rZ1Y + 20, {
              size: 10, color: C.fut, align: 'center', baseline: 'middle', alpha: lbl4A
            });
            drawMathSafe(ctx, '$-1$', eta1X + 18, rZ1Y + 20, {
              size: 9.5, color: C.gold, align: 'left', baseline: 'middle', alpha: lbl4A
            });
          }
          ctx.restore();

          drawDiagIdentityBlock(c3X, rZ1Y, c3W, rZ1H, pBlk4, f4, 'top');
        }

        // =====================================================================
        // BLOCK (5): 300 10-DAY CVaR ROWS (-Sigma_1, -Sigma_2, -1, -I_{300}) (p = 0.58..0.70)
        // =====================================================================
        if (pBlk5 > 0.01) {
          var stripP5 = easeOutCubic(seg(pBlk5, 0.00, 0.65));
          var z2CurH = (rZ2H - 6) * stripP5;
          var binH2 = (rZ2H - 6) / STRIP_BINS;
          var maxBins2 = Math.floor(STRIP_BINS * stripP5);

          ctx.save();
          ctx.globalAlpha = f5;

          // -Sigma_1 (x_t) and -Sigma_2 (x_{t+1}) coupling strips in cols 0..3
          for (var b2 = 0; b2 < maxBins2; b2++) {
            var by2 = rZ2Y + 3 + b2 * binH2;
            var wb5 = waveBoost(c1X + subW1 * 2);
            ctx.fillStyle = wb5 > 0.28
              ? 'rgba(248, 250, 252, ' + (0.55 + 0.4 * wb5).toFixed(2) + ')'
              : 'rgba(56, 189, 248, ' + stripAlpha1[b2].toFixed(2) + ')';
            ctx.fillRect(c1X + 2, by2, subW1 * 2 - 4, Math.max(1.4, binH2 - 1));

            ctx.fillStyle = wb5 > 0.28
              ? 'rgba(248, 250, 252, ' + (0.55 + 0.4 * wb5).toFixed(2) + ')'
              : 'rgba(192, 132, 252, ' + stripAlpha2[b2].toFixed(2) + ')';
            ctx.fillRect(c1X + subW1 * 2 + 2, by2, subW1 * 2 - 4, Math.max(1.4, binH2 - 1));
          }

          // eta_10 coupling column (-1) in Col 2 lane 1
          var eta2X = c2X + subW2 * 1.5;
          var wbEta2 = waveBoost(eta2X);
          ctx.fillStyle = wbEta2 > 0.28 ? C.ivory : 'rgba(247, 183, 49, 0.76)';
          roundRectPath(ctx, eta2X - 5, rZ2Y + 3, 10, Math.max(2, z2CurH), 2);
          ctx.fill();

          if (stripP5 > 0.55) {
            var lbl5A = seg(stripP5, 0.55, 1.0) * 0.92;
            drawMathSafe(ctx, '$-\\Sigma_1,-\\Sigma_2$', c1X + subW1 * 8.0, rZ2Y + 20, {
              size: 9.5, color: C.put, align: 'center', baseline: 'middle', alpha: lbl5A
            });
            drawMathSafe(ctx, '$-1$', eta2X + 16, rZ2Y + 20, {
              size: 9.5, color: C.gold, align: 'left', baseline: 'middle', alpha: lbl5A
            });
          }
          ctx.restore();

          drawDiagIdentityBlock(c4X, rZ2Y, c4W, rZ2H, pBlk5, f5, 'bot');
        }

        // =====================================================================
        // PHASE 2 (0.70..0.85): 99.0% ZERO-MATRIX REGIONS + ROW s SCHUR SPOTLIGHT
        // =====================================================================
        if (pZeroReveal > 0.01) {
          ctx.save();
          ctx.globalAlpha = pZeroReveal;

          // Upper-right empty zero region (cleanly clear of ||x_k||_2 <= t_k at x=350..422)
          var zVoidX = 536;
          drawTag(ctx, '99.0%', zVoidX, 104, {
            size: 26, color: 'rgba(94, 234, 212, 0.92)', weight: '800', mono: true, align: 'center', baseline: 'middle'
          });
          drawTag(ctx, '全零矩阵区域', zVoidX, 130, {
            size: 11, color: C.title, weight: '700', align: 'center', baseline: 'middle'
          });

          // Off-diagonal 300x300 zero-block markers (positioned clear of Row s ray at y=232)
          drawMathSafe(ctx, '$0$', c4X + c4W * 0.5, rZ1Y + 28, {
            size: 19, color: C.muted, align: 'center', baseline: 'middle', alpha: 0.48
          });
          drawMathSafe(ctx, '$0$', c3X + c3W * 0.5, rZ2Y + rZ2H * 0.5, {
            size: 19, color: C.muted, align: 'center', baseline: 'middle', alpha: 0.48
          });
          ctx.restore();
        }

        // Single-row s highlight showing coupling ONLY to cols 1..16 + own diagonal z_{1,s}
        if (pSpotRow > 0.01) {
          var rowY = 232;
          var fracRow = (rowY - (rZ1Y + 5)) / (rZ1H - 10);
          var zColX = c3X + 5 + fracRow * (c3W - 10);

          ctx.save();
          ctx.globalAlpha = pSpotRow;

          // Subtle highlight ribbon across row s
          ctx.fillStyle = 'rgba(247, 183, 49, 0.11)';
          ctx.fillRect(mX + 1, rowY - 10, mW - 2, 20);

          // Left row indicator badge
          drawDarkPill(ctx, 56, rowY, 90, 22, 0.94, 'rgba(247, 183, 49, 0.55)');
          drawMathSafe(ctx, '第 $s$ 行', 53, rowY, {
            size: 10.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
          });
          drawArrowHead(ctx, 100, rowY, 111, rowY, 5.5, C.gold);

          // Active nonzero entries in cols 1..16 (x_t and eta_1)
          ctx.fillStyle = C.fut;
          roundRectPath(ctx, c1X + 2, rowY - 5, subW1 * 2 - 4, 10, 2.5);
          ctx.fill();
          ctx.fillStyle = C.gold;
          roundRectPath(ctx, c2X + subW2 * 0.5 - 5, rowY - 5, 10, 10, 2.5);
          ctx.fill();

          // Dashed emerald coupling ray hopping pure zeros to its OWN diagonal entry z_{1,s}
          ctx.strokeStyle = C.sparseBright;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(c2X + subW2 * 0.5 + 8, rowY);
          ctx.lineTo(zColX - 10, rowY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Glowing single diagonal entry on -I_{300}
          ctx.strokeStyle = 'rgba(94, 234, 212, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(zColX, rowY, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = C.sparseBright;
          roundRectPath(ctx, zColX - 5, rowY - 4.5, 10, 9, 2);
          ctx.fill();

          // Label z_{1,s} tucked cleanly below the diagonal cell
          drawDarkPill(ctx, zColX, rowY + 21, 56, 18, 0.94, 'rgba(94, 234, 212, 0.55)');
          drawMathSafe(ctx, '$z_{1,s}$', zColX, rowY + 21, {
            size: 10, color: C.sparseBright, weight: 'bold', align: 'center', baseline: 'middle'
          });

          // Right extension confirming remaining 599 slack coefficients are 0
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
          ctx.lineWidth = 1.1;
          setDashSafe(ctx, [3, 4]);
          ctx.beginPath();
          ctx.moveTo(zColX + 13, rowY);
          ctx.lineTo(mX + mW - 6, rowY);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawTag(ctx, '其余 599 列为 0', (zColX + 13 + mX + mW - 6) * 0.5, rowY + 18, {
            size: 9.8, color: C.title, weight: '600', align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // =====================================================================
        // PHASE 3 (0.85..1.00): PARALLEL SPARSE IPM WAVE (< 5 ms) -> x_t^*
        // =====================================================================
        if (p >= 0.85 && p <= 0.96) {
          var waveA = (1 - easeOutCubic(seg(p, 0.92, 0.96))) * easeOutCubic(seg(p, 0.85, 0.87));
          if (waveA > 0.01) {
            ctx.save();
            ctx.globalAlpha = waveA;
            if (typeof ctx.createLinearGradient === 'function') {
              var wg = ctx.createLinearGradient(waveX - 42, mY, waveX + 14, mY);
              wg.addColorStop(0, 'rgba(247, 183, 49, 0)');
              wg.addColorStop(0.75, 'rgba(247, 183, 49, 0.30)');
              wg.addColorStop(1, 'rgba(248, 250, 252, 0.62)');
              ctx.fillStyle = wg;
              var wxL = Math.max(mX, waveX - 42);
              ctx.fillRect(wxL, mY, Math.min(56, mX + mW - wxL), mH);
            }
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(waveX, mY - 3);
            ctx.lineTo(waveX, mY + mH + 3);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (pFlash > 0.01 && pFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, c1X + subW1, rEqY + 20, 56, pFlash, {
            color: C.gold,
            sparks: 10
          });
        }

        // Optical extraction beam & glowing x_t^* vector out the right edge
        if (pExtract > 0.01) {
          var beamX0 = mX + mW + 4;
          var beamX1 = vecBoxX - 6;
          var beamY  = vecBoxY + vecBoxH * 0.5;
          var curX1  = lerp(beamX0, beamX1, clamp01(pExtract * 1.4));

          ctx.save();
          ctx.strokeStyle = 'rgba(247, 183, 49, 0.30)';
          ctx.lineWidth = 6.0;
          ctx.beginPath(); ctx.moveTo(beamX0, beamY); ctx.lineTo(curX1, beamY); ctx.stroke();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(beamX0, beamY); ctx.lineTo(curX1, beamY); ctx.stroke();

          if (pExtract > 0.45) {
            drawArrowHead(ctx, beamX0, beamY, beamX1, beamY, 7, C.gold);
          }

          var vecPop = easeOutBack(seg(pExtract, 0.22, 0.92));
          var slideX = (1 - clamp01(vecPop)) * -16;
          var vecCx  = vecBoxX + vecBoxW * 0.5;
          ctx.globalAlpha = clamp01(vecPop * 1.25);

          drawMathSafe(ctx, '$x_t^* = x_t^{\\text{raw}}$', vecCx, vecBoxY - 17, {
            size: 12.2, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
          });

          // Row 1: x_{t,fut}^*
          var row1Y = vecBoxY + 24;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          roundRectPath(ctx, vecBoxX + 10 + slideX, row1Y - 13, 78, 26, 5);
          ctx.fill();
          ctx.fillStyle = C.fut;
          roundRectPath(ctx, vecBoxX + 13 + slideX, row1Y + 7, 68 * clamp01(vecPop), 3.2, 1.5);
          ctx.fill();
          drawMathSafe(ctx, '$x_{t,\\text{fut}}^*$', vecCx + slideX, row1Y - 2, {
            size: 11, color: C.fut, weight: 'bold', align: 'center', baseline: 'middle'
          });

          // Row 2: x_{t,put}^*
          var row2Y = vecBoxY + 62;
          ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
          roundRectPath(ctx, vecBoxX + 10 + slideX, row2Y - 13, 78, 26, 5);
          ctx.fill();
          ctx.fillStyle = C.put;
          roundRectPath(ctx, vecBoxX + 13 + slideX, row2Y + 7, 50 * clamp01(vecPop), 3.2, 1.5);
          ctx.fill();
          drawMathSafe(ctx, '$x_{t,\\text{put}}^*$', vecCx + slideX, row2Y - 2, {
            size: 11, color: C.put, weight: 'bold', align: 'center', baseline: 'middle'
          });

          if (pConverge > 0.01) {
            ctx.globalAlpha = pConverge;
            drawGlowDot(ctx, vecCx - 38, vecBoxY - 43, 2.4, C.gold, pConverge);
            drawMathSafe(ctx, '$< 5\\text{ ms}$ 收敛 ✓', vecCx + 4, vecBoxY - 43, {
              size: 11, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
            });
            drawMathSafe(ctx, '$\\to$ 滞回执行带', vecCx, vecBoxY + vecBoxH + 22, {
              size: 10.5, color: C.title, weight: 'bold', align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // BOTTOM DIMENSION & ACTIVE-BLOCK EQUATION BAR (y = 392, ZERO OVERLAP)
        // =====================================================================
        drawMathSafe(ctx, '$608$ 行', mX - 13, 392, {
          size: 10.5,
          color: p >= 0.68 ? C.gold : C.title,
          weight: 'bold',
          align: 'right',
          baseline: 'middle'
        });

        var botExpr = '$12 + 4 + 300 + 300 = 616\\;\\text{列变量}$';
        var botCol = C.title;
        if (p >= 0.85) {
          botExpr = '$608 \\times 616$ 块稀疏 SOCP · 内点法 $< 5\\text{ ms}$ 求唯一全局最优解 $x_t^*$ ✓';
          botCol = C.gold;
        } else if (p >= 0.70) {
          botExpr = '第 $s$ 行仅耦合前 $16$ 列与对角元 $z_{1,s}$ · Schur 补约化至 $16 \\times 16$ 核';
          botCol = C.sparseBright;
        } else if (p >= 0.58) {
          botExpr = '⑤ $300$ 条 10 日 CVaR：$-\\Sigma_{1,s} x_t - \\Sigma_{2,s} x_{t+1} - \\eta_{10} - z_{10,s} \\le h_{1,s}+h_{2,s}$';
          botCol = C.sparseBright;
        } else if (p >= 0.46) {
          botExpr = '④ $300$ 条 5 日 CVaR：$-\\Sigma_{1,s} x_t - \\eta_1 - z_{1,s} \\le h_{1,s},\\; s = 1,\\dots,300$';
          botCol = C.sparseBright;
        } else if (p >= 0.35) {
          botExpr = '③ $2$ 个二阶锥约束：$\\|x_t\\|_2 \\le t_1,\\;\\; \\|x_{t+1}\\|_2 \\le t_2$';
          botCol = C.put;
        } else if (p >= 0.26) {
          botExpr = '② $2$ 条保证金：$0.12|x_k^{\\text{fut}}| + \\frac{P_t^{\\text{opt}}}{S_t} x_k^{\\text{put}} \\le 0.30,\\; k \\in \\{t,t+1\\}$';
          botCol = C.margin;
        } else if (p >= 0.16) {
          botExpr = '① $4$ 条递推：$x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-,\\;\\; x_{t+1} = (1-r)\\odot x_t + u_{t+1}^+ - u_{t+1}^-$';
          botCol = C.fut;
        }

        drawMathSafe(ctx, botExpr, mX + mW * 0.5 + 24, 392, {
          size: 10.6,
          color: botCol,
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
