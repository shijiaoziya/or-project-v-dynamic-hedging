/**
 * Scene 35 (#w-socp-616-blueprint): 616 变量 × 608 约束 SOCP 稀疏蓝图与视觉 Schur 补
 * Duration: 22.0s | Stage: 820x420 (uniform zoom = 1.0 fit), dark canvas #060910, ZERO top title bar.
 *
 * 本幕唯一使命：展示 12 条运筹约束破壁飞入 608×616 块稀疏矩阵的精确结构，并直观动画演示 Schur 补如何把 -I_{300} 消元压缩为 16×16 稠密牛顿核。
 *
 * Exact structure (docs/study_guide.md §3.3.9):
 *   616 columns = 12 (x_t, x_{t+1}, u_t^±, u_{t+1}^±)
 *               + 4  (eta_1, eta_10, t_1, t_2)
 *               + 300 (z_1 in R_+^300)
 *               + 300 (z_10 in R_+^300)
 *   608 rows    = (1) 4 continuity equations [C4, C8, C10]
 *               + (2) 2 30% margin linear inequalities [C1, C2, C3, C9]
 *               + (3) 2 3D second-order cones Q^3 (||x_t||_2 <= t_1, ||x_{t+1}||_2 <= t_2) [C11]
 *               + (4) 300 5d CVaR rows (-Sigma_1, -1, -I_{300}) [C5, C7]
 *               + (5) 300 10d CVaR rows (-Sigma_1, -Sigma_2, -1, -I_{300}) [C6, C7]
 *   Outbound    = x_t^* = x_t^{raw} -> sidebar [C12] asymmetric hysteresis deadzone.
 *
 * Registers: window.SCENE_STUDIO['w-socp-616-blueprint']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var DURATION = 22.0;

  var C = {
    bg: '#060910',
    stageTint: 'rgba(15, 23, 42, 0.44)',
    pillBg: 'rgba(6, 9, 16, 0.92)',
    grid: 'rgba(148, 163, 184, 0.10)',
    rail: 'rgba(148, 163, 184, 0.24)',
    axis: 'rgba(148, 163, 184, 0.48)',
    fut: '#38bdf8',
    futDim: 'rgba(56, 189, 248, 0.28)',
    put: '#c084fc',
    putDim: 'rgba(192, 132, 252, 0.28)',
    gold: '#f7b731',
    goldLight: '#fde68a',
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
      p1: 0.15,
      text: '按列排开全部 $616$ 个连续变量：最左是 $12$ 个两期仓位与换手变量 $(x_t, x_{t+1}, u^\\pm)$，接着是 $4$ 个标量 $(\\eta_1, \\eta_{10}, t_1, t_2)$，右侧则是 $300$ 个 $z_1$ 与 $300$ 个 $z_{10}$ 辅助变量。'
    },
    {
      p0: 0.15,
      p1: 0.25,
      text: '最上方先落入 $4$ 条仓位递推等式，把两期持仓和非负买卖拆分 $x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-$ 与 $x_{t+1} = (1-r)\\odot x_t + u_{t+1}^+ - u_{t+1}^-$ 精确扣在一起。'
    },
    {
      p0: 0.25,
      p1: 0.34,
      text: '紧接着是 $2$ 条 $30\\%$ 保证金线性不等式，锁住两期期货保证金与期权权利金之和 $0.12|x_k^{\\text{fut}}| + \\frac{P_t^{\\text{opt}}}{S_t} x_k^{\\text{put}} \\le 0.30$。'
    },
    {
      p0: 0.34,
      p1: 0.45,
      text: '往下接入 $2$ 只三维二阶锥约束 $\\mathcal{Q}^3$，把欧氏范数惩罚写成 $(x_t, t_1) \\in \\mathcal{Q}^3$ 与 $(x_{t+1}, t_2) \\in \\mathcal{Q}^3$，把仓位列与标量 $t_1, t_2$ 绑定起来。'
    },
    {
      p0: 0.45,
      p1: 0.57,
      text: '中段铺开 $300$ 条 $5$ 日 CVaR 约束，由左端收益块 $-\\Sigma_1$、阈值列 $-1$ 和清晰的单位对角阵 $-I_{300}$ 组成，专门刻画超额尾损 $z_1 \\in \\mathbb{R}_+^{300}$。'
    },
    {
      p0: 0.57,
      p1: 0.69,
      text: '最下方则是 $300$ 条 $10$ 日 CVaR 约束，同时串联起两期收益块 $-\\Sigma_1, -\\Sigma_2$、阈值列 $-1$ 和右下对角阵 $-I_{300}$，整张 $608 \\times 616$ 约束矩阵就此装配完毕。'
    },
    {
      p0: 0.69,
      p1: 0.86,
      text: '整张矩阵超过 $99.0\\%$ 都是零元素。求解器借助 Schur 补这一块消元技巧，把右侧 $600$ 个独立辅助变量顺着对角线消去，直接压缩成左上角 $16 \\times 16$ 的核心矩阵。'
    },
    {
      p0: 0.86,
      p1: 1.01,
      text: '依靠这套稀疏内点法，单次求解不到 $5\\text{ ms}$ 就能拿到唯一全局最优解，随后提取第 $1$ 期原始权重 $x_t^* = x_t^{\\text{raw}}$ 送入外层非对称滞回带。'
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
      ctx.setLineDash(arr || []);
    }
  }

  function drawSoftHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha == null ? 0.82 : alpha);
    if (a <= 0.005 || rx <= 2 || ry <= 2) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    var grad = ctx.createRadialGradient(0, 0, rx * 0.14, 0, 0, rx);
    grad.addColorStop(0, 'rgba(6,9,16,' + a.toFixed(3) + ')');
    grad.addColorStop(0.64, 'rgba(6,9,16,' + (a * 0.58).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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

  // Incoming canvas-edge meteor trail + landing impact flash (breaks 4th wall seamlessly!)
  function drawPortalMeteorIn(ctx, fromX, fromY, toX, toY, prog, color) {
    if (prog <= 0.01 || prog >= 0.99) return;
    var u = easeOutCubic(prog);
    var ctrlX = 0.5 * (fromX + toX);
    var ctrlY = Math.min(fromY, toY) - 24;

    function ptAt(s) {
      var inv = 1 - s;
      return {
        x: inv * inv * fromX + 2 * inv * s * ctrlX + s * s * toX,
        y: inv * inv * fromY + 2 * inv * s * ctrlY + s * s * toY
      };
    }

    var tailStart = Math.max(0, u - 0.36);
    ctx.save();
    ctx.globalAlpha = 1 - seg(prog, 0.78, 1.0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    var steps = 10;
    for (var i = 0; i <= steps; i++) {
      var s = lerp(tailStart, u, i / steps);
      var pt = ptAt(s);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();

    var head = ptAt(u);
    drawGlowDot(ctx, head.x, head.y, 3.2, color, 0.95);
    ctx.restore();

    if (prog > 0.65 && typeof root.drawImpactFlash === 'function') {
      var fp = seg(prog, 0.65, 1.0);
      root.drawImpactFlash(ctx, toX, toY, 34, fp, { color: color, sparks: 8 });
    }
  }

  function drawPortalMeteorOut(ctx, fromX, fromY, toX, toY, prog, color) {
    if (prog <= 0.01 || prog >= 0.99) return;
    var u = easeInOutCubic(prog);
    var ctrlX = 0.5 * (fromX + toX);
    var ctrlY = Math.min(fromY, toY) - 18;
    function ptAt(s) {
      var inv = 1 - s;
      return {
        x: inv * inv * fromX + 2 * inv * s * ctrlX + s * s * toX,
        y: inv * inv * fromY + 2 * inv * s * ctrlY + s * s * toY
      };
    }
    var tailStart = Math.max(0, u - 0.42);
    ctx.save();
    ctx.globalAlpha = 1 - seg(prog, 0.80, 1.0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i <= 10; i++) {
      var pt = ptAt(lerp(tailStart, u, i / 10));
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    var head = ptAt(u);
    drawGlowDot(ctx, head.x, head.y, 3.4, color, 0.95);
    ctx.restore();
  }

  /**
   * Draw a miniature glowing 3D second-order cone Q^3 (||x_k||_2 <= t_k)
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
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var BASE_W = 820;
    var BASE_H = 420;

    // Per-playback-cycle deduplication for cross-DOM portal launches
    var firedPortals = {};
    var lastP = -1;

    var EQ_CELLS = [
      { r: 0, c: 0, sign: 1 }, { r: 0, c: 4, sign: -1 }, { r: 0, c: 6, sign: 1 },
      { r: 1, c: 1, sign: 1 }, { r: 1, c: 5, sign: -1 }, { r: 1, c: 7, sign: 1 },
      { r: 2, c: 0, sign: -1 }, { r: 2, c: 2, sign: 1 }, { r: 2, c: 8, sign: -1 }, { r: 2, c: 10, sign: 1 },
      { r: 3, c: 1, sign: -1 }, { r: 3, c: 3, sign: 1 }, { r: 3, c: 9, sign: -1 }, { r: 3, c: 11, sign: 1 }
    ];

    var MARGIN_CELLS = [
      { r: 0, c: 0 }, { r: 0, c: 1 },
      { r: 1, c: 2 }, { r: 1, c: 3 }
    ];

    var STRIP_BINS = 26;
    var stripAlpha1 = [];
    var stripAlpha2 = [];
    for (var bi = 0; bi < STRIP_BINS; bi++) {
      stripAlpha1.push(0.30 + 0.34 * Math.abs(Math.sin((bi + 1) * 1.73)));
      stripAlpha2.push(0.28 + 0.36 * Math.abs(Math.cos((bi + 1) * 2.11)));
    }

    return factory(el, {
      height: BASE_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        // Reset portal dedup whenever playback rewinds/loops
        if (lastP >= 0 && (p < lastP - 0.12 || p < 0.04)) {
          firedPortals = {};
        }
        lastP = p;

        // Uniform zoom = 1.0 fit inside viewport
        var sc = Math.min(w / BASE_W, h / BASE_H);
        var ox = (w - BASE_W * sc) * 0.5;
        var oy = (h - BASE_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial ambient glow
        var bgGrad = ctx.createRadialGradient(410, 210, 32, 410, 210, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, BASE_W, BASE_H);

        // =====================================================================
        // UNIFIED 608 x 616 BLOCK-SPARSE MATRIX GEOMETRY
        // =====================================================================
        var mX = 114;
        var mY = 70;
        var mW = 532;
        var mH = 294;

        // 4 Column Partitions (12 + 4 + 300 + 300 = 616 cols)
        var c1W = 132;
        var c2W = 92;
        var c3W = 154;
        var c4W = mW - c1W - c2W - c3W; // 154
        var c1X = mX;
        var c2X = c1X + c1W;
        var c3X = c2X + c2W;
        var c4X = c3X + c3W;

        // 5 Row Partitions (4 + 2 + 2 + 300 + 300 = 608 rows)
        var rEqY   = mY;              // 70..108  (h=38)
        var rEqH   = 38;
        var rMargY = rEqY + rEqH;     // 108..134 (h=26)
        var rMargH = 26;
        var rConeY = rMargY + rMargH; // 134..180 (h=46)
        var rConeH = 46;
        var rZ1Y   = rConeY + rConeH; // 180..272 (h=92)
        var rZ1H   = 92;
        var rZ2Y   = rZ1Y + rZ1H;     // 272..364 (h=92)
        var rZ2H   = mY + mH - rZ2Y;

        var coreW = c1W + c2W;        // 224 (16 dense coupling columns)
        var coreH = rEqH + rMargH + rConeH; // 110
        var subW1 = c1W / 12;
        var subW2 = c2W / 4;

        var vecBoxX = 696;
        var vecBoxY = 174;
        var vecBoxW = 98;
        var vecBoxH = 86;

        // ---------------------------------------------------------------------
        // CROSS-DOM PORTAL LAUNCH DISPATCH (Blocks 1..5 inbound + C12 outbound)
        // ---------------------------------------------------------------------
        var portalDefs = [
          { blockIdx: 1, pStart: 0.15, pWindow: 0.044, direction: 'in',  cids: ['C4', 'C8', 'C10'],       wx: c1X + c1W * 0.52, wy: rEqY + rEqH * 0.5,     color: C.fut },
          { blockIdx: 2, pStart: 0.25, pWindow: 0.044, direction: 'in',  cids: ['C1', 'C2', 'C3', 'C9'],  wx: c1X + subW1 * 2.0, wy: rMargY + rMargH * 0.5, color: C.margin },
          { blockIdx: 3, pStart: 0.34, pWindow: 0.044, direction: 'in',  cids: ['C11'],                   wx: c1X + c1W * 0.50, wy: rConeY + rConeH * 0.5, color: C.put },
          { blockIdx: 4, pStart: 0.45, pWindow: 0.046, direction: 'in',  cids: ['C5', 'C7'],              wx: c3X + c3W * 0.45, wy: rZ1Y + rZ1H * 0.48,    color: C.sparseBright },
          { blockIdx: 5, pStart: 0.57, pWindow: 0.046, direction: 'in',  cids: ['C6', 'C7'],              wx: c4X + c4W * 0.48, wy: rZ2Y + rZ2H * 0.50,    color: C.sparseBright },
          { blockIdx: 6, pStart: 0.87, pWindow: 0.070, direction: 'out', cids: ['C12'],                   wx: vecBoxX + vecBoxW * 0.5, wy: vecBoxY + vecBoxH * 0.5, color: C.gold }
        ];

        for (var pi = 0; pi < portalDefs.length; pi++) {
          var pd = portalDefs[pi];
          if (p >= pd.pStart && p <= pd.pStart + 0.09 && !firedPortals[pd.blockIdx]) {
            firedPortals[pd.blockIdx] = true;
            if (root.STORY_BUS && typeof root.STORY_BUS.emit === 'function') {
              root.STORY_BUS.emit('socp_portal_launch', {
                blockIdx: pd.blockIdx,
                direction: pd.direction,
                cids: pd.cids,
                targetFracX: (ox + pd.wx * sc) / Math.max(1, w),
                targetFracY: (oy + pd.wy * sc) / Math.max(1, h),
                color: pd.color,
                canvasEl: st && st.canvas ? st.canvas : null
              });
            }
          }
        }

        // ---------------------------------------------------------------------
        // PHASE TIMING ENVELOPES (DURATION = 22.0s)
        // ---------------------------------------------------------------------
        var pCol1 = easeOutCubic(seg(p, 0.00, 0.045));
        var pCol2 = easeOutCubic(seg(p, 0.035, 0.085));
        var pCol3 = easeOutCubic(seg(p, 0.075, 0.120));
        var pCol4 = easeOutCubic(seg(p, 0.105, 0.150));

        var pBlk1 = easeOutCubic(seg(p, 0.15, 0.24));
        var pBlk2 = easeOutCubic(seg(p, 0.25, 0.33));
        var pBlk3 = easeOutCubic(seg(p, 0.34, 0.44));
        var pBlk4 = easeInOutCubic(seg(p, 0.45, 0.56));
        var pBlk5 = easeInOutCubic(seg(p, 0.57, 0.68));

        // Phase 2 (0.69..0.86): 99.0% Zero Reveal + Row s Spotlight (0.703..0.752) + Schur Elimination (0.756..0.862)
        var pZeroReveal = easeOutCubic(seg(p, 0.69, 0.735));
        var pSpotRow = easeOutCubic(seg(p, 0.704, 0.722)) * (1 - easeOutCubic(seg(p, 0.740, 0.752)));
        var z1RowLblHide = easeOutCubic(seg(p, 0.692, 0.702)) * (1 - easeOutCubic(seg(p, 0.753, 0.764)));
        var pSchurRaw = seg(p, 0.756, 0.860);
        var pSchurIn = easeOutCubic(seg(p, 0.756, 0.776));
        var pSchurOut = 1 - easeOutCubic(seg(p, 0.848, 0.862));
        var pSchurA = pSchurIn * pSchurOut;
        var coreLblHide = easeOutCubic(seg(p, 0.745, 0.755)) * (1 - easeOutCubic(seg(p, 0.863, 0.875)));
        var schurCompress = easeInOutCubic(seg(p, 0.766, 0.845));

        // Phase 3 (0.86..1.00): Sparse IPM wave (< 5 ms) + x_t^* extraction + C12 outbound
        var pSolveWave = easeInOutCubic(seg(p, 0.86, 0.935));
        var pFlash     = seg(p, 0.895, 0.960);
        var pExtract   = easeOutCubic(seg(p, 0.885, 0.965));
        var pConverge  = easeOutCubic(seg(p, 0.910, 0.980));

        function focusMul(activeStart, activeEnd) {
          if (p >= 0.69) {
            return lerp(1.0, 0.55, pSpotRow);
          }
          if (p >= activeStart && p <= activeEnd) return 1.0;
          return 0.68;
        }
        var f1 = focusMul(0.15, 0.25);
        var f2 = focusMul(0.25, 0.34);
        var f3 = focusMul(0.34, 0.45);
        var f4 = focusMul(0.45, 0.57);
        var f5 = focusMul(0.57, 0.69);

        // During Schur elimination (0.765..0.855), -I_{300} blocks dim as energy compresses into 16x16 core
        var diagSchurDim = pSchurA > 0.01 ? lerp(1.0, 0.24, schurCompress * pSchurA) : 1.0;

        var waveX = mX + mW * pSolveWave;
        function waveBoost(px) {
          if (p < 0.86 || p > 0.965) return 0;
          var d = px - waveX;
          return Math.exp(-(d * d) / (40 * 40)) * (1 - seg(p, 0.935, 0.965));
        }

        // =====================================================================
        // 0. BASE MATRIX BLUEPRINT SKELETON & ZERO-LATTICE
        // =====================================================================
        ctx.fillStyle = C.stageTint;
        ctx.fillRect(mX, mY, mW, mH);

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

        // Micro-column ticks inside Col 1 & Col 2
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

        // Outer matrix brackets
        drawBracket(ctx, mX - 3, mY - 2, mY + mH + 2, 1, 10, C.axis, 2.2);
        drawBracket(ctx, mX + mW + 3, mY - 2, mY + mH + 2, -1, 10, C.axis, 2.2);

        // Top dimension ruler
        drawTopSpanBracket(ctx, mX, mX + mW, 24, 5, 'rgba(148, 163, 184, 0.30)', 1.1);
        drawMathSafe(ctx, '$608 \\times 616\\;\\text{SOCP}$', mX + mW * 0.5, 13, {
          size: 11.5,
          color: p >= 0.69 ? C.gold : C.text,
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });

        // 4 Column Group Headers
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

        // 5 Row Axis Labels on Left
        var rowDefs = [
          { y: rEqY + rEqH * 0.5,     expr: '$4$ 递推',     col: C.fut,          a: lerp(0.34, 1.0, pBlk1) * (pBlk1 > 0.01 ? f1 : 1) },
          { y: rMargY + rMargH * 0.5, expr: '$2$ 保证金',   col: C.margin,       a: lerp(0.34, 1.0, pBlk2) * (pBlk2 > 0.01 ? f2 : 1) },
          { y: rConeY + rConeH * 0.5, expr: '$2$ $\\mathcal{Q}^3$', col: C.put,   a: lerp(0.34, 1.0, pBlk3) * (pBlk3 > 0.01 ? f3 : 1) },
          { y: rZ1Y + rZ1H * 0.5,     expr: '$300\\,z_1$',  col: C.sparseBright, a: lerp(0.30, 1.0, pBlk4) * (1 - z1RowLblHide) },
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

        // Right-edge destination bracketed vector slot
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
        // BLOCK (1): 4 CONTINUITY EQUATIONS (p = 0.15..0.25) [C4, C8, C10]
        // =====================================================================
        if (pBlk1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = f1;
          var rowH4 = (rEqH - 6) / 4;
          if (p >= 0.15 && p <= 0.25) {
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
            ctx.fillRect(targetX + slideOffset, targetY, cw, ch);
            ctx.restore();
          }

          // Exact unified carry-over notation x_{t-1}^{eff}, positioned cleanly left of 99.0%
          var eq1LblA = easeOutCubic(seg(pBlk1, 0.42, 1.0)) * (1 - coreLblHide) * 0.92;
          if (eq1LblA > 0.04) {
            drawMathSafe(ctx, '$x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-$', c3X + 10, rEqY + rEqH * 0.5, {
              size: 9.6, color: C.fut, align: 'left', baseline: 'middle',
              alpha: eq1LblA
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // BLOCK (2): 2 30% MARGIN INEQUALITIES (p = 0.25..0.34) [C1, C2, C3, C9]
        // =====================================================================
        if (pBlk2 > 0.01) {
          ctx.save();
          ctx.globalAlpha = f2;
          var rowH2 = (rMargH - 6) / 2;
          if (p >= 0.25 && p <= 0.34) {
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
            ctx.fillRect(mx + mSlide, my, mwCell, mhCell);
            ctx.restore();
          }

          var margLblA = easeOutCubic(seg(pBlk2, 0.35, 1.0)) * (1 - coreLblHide);
          if (margLblA > 0.04) {
            drawMathSafe(ctx, '$\\le 30\\%$', c2X + c2W * 0.5, rMargY + rMargH * 0.5, {
              size: 10, color: C.margin, weight: 'bold', align: 'center', baseline: 'middle',
              alpha: margLblA
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // BLOCK (3): 2 3D SECOND-ORDER CONES Q^3 (p = 0.34..0.45) [C11]
        // =====================================================================
        if (pBlk3 > 0.01) {
          ctx.save();
          ctx.globalAlpha = f3;
          if (p >= 0.34 && p <= 0.45) {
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
            ctx.fillRect(t1X - 6, t1Y - 5, 12, 10);
            ctx.restore();
          }
          if (cone2Prog > 0.15) {
            ctx.save();
            ctx.globalAlpha *= easeOutCubic(cone2Prog);
            ctx.fillStyle = wbC2 > 0.28 ? C.ivory : C.gold;
            ctx.fillRect(t2X - 6, t2Y - 5, 12, 10);
            ctx.restore();
          }

          var coneLblA = easeOutCubic(seg(pBlk3, 0.35, 1.0)) * (1 - coreLblHide);
          if (coneLblA > 0.04) {
            drawMathSafe(ctx, '$(x_k, t_k) \\in \\mathcal{Q}^3$', c3X + 10, coneMidY, {
              size: 10.2, color: C.put, weight: 'bold', align: 'left', baseline: 'middle',
              alpha: coneLblA
            });
          }
          ctx.restore();
        }

        // Core perimeter subtle accent
        if (pBlk1 > 0.1) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 1.25;
          ctx.strokeRect(c1X + 1, mY + 1, coreW - 2, coreH - 2);
          ctx.restore();
        }

        // Helper for -I_{300} diagonal block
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
        // BLOCK (4): 300 5-DAY CVaR ROWS (p = 0.45..0.57) [C5, C7]
        // =====================================================================
        if (pBlk4 > 0.01) {
          var stripP4 = easeOutCubic(seg(pBlk4, 0.00, 0.65));
          var z1CurH = (rZ1H - 6) * stripP4;
          var binH1 = (rZ1H - 6) / STRIP_BINS;
          var maxBins1 = Math.floor(STRIP_BINS * stripP4);

          ctx.save();
          ctx.globalAlpha = f4 * lerp(1.0, 0.48, schurCompress * pSchurA);

          for (var b1 = 0; b1 < maxBins1; b1++) {
            var by1 = rZ1Y + 3 + b1 * binH1;
            var wb4 = waveBoost(c1X + subW1);
            ctx.fillStyle = wb4 > 0.28
              ? 'rgba(248, 250, 252, ' + (0.55 + 0.4 * wb4).toFixed(2) + ')'
              : 'rgba(56, 189, 248, ' + stripAlpha1[b1].toFixed(2) + ')';
            ctx.fillRect(c1X + 2, by1, subW1 * 2 - 4, Math.max(1.4, binH1 - 1));
          }

          var eta1X = c2X + subW2 * 0.5;
          var wbEta1 = waveBoost(eta1X);
          ctx.fillStyle = wbEta1 > 0.28 ? C.ivory : 'rgba(247, 183, 49, 0.76)';
          ctx.fillRect(eta1X - 5, rZ1Y + 3, 10, Math.max(2, z1CurH));

          if (stripP4 > 0.55 && pSpotRow < 0.3) {
            var lbl4A = seg(stripP4, 0.55, 1.0) * 0.92 * (1 - pSpotRow);
            drawMathSafe(ctx, '$-\\Sigma_1$', c1X + subW1 * 5.2, rZ1Y + 20, {
              size: 10, color: C.fut, align: 'center', baseline: 'middle', alpha: lbl4A
            });
            drawMathSafe(ctx, '$-1$', eta1X + 18, rZ1Y + 20, {
              size: 9.5, color: C.gold, align: 'left', baseline: 'middle', alpha: lbl4A
            });
          }
          ctx.restore();

          drawDiagIdentityBlock(c3X, rZ1Y, c3W, rZ1H, pBlk4, f4 * diagSchurDim, 'top');
        }

        // =====================================================================
        // BLOCK (5): 300 10-DAY CVaR ROWS (p = 0.57..0.69) [C6, C7]
        // =====================================================================
        if (pBlk5 > 0.01) {
          var stripP5 = easeOutCubic(seg(pBlk5, 0.00, 0.65));
          var z2CurH = (rZ2H - 6) * stripP5;
          var binH2 = (rZ2H - 6) / STRIP_BINS;
          var maxBins2 = Math.floor(STRIP_BINS * stripP5);

          ctx.save();
          ctx.globalAlpha = f5 * lerp(1.0, 0.48, schurCompress * pSchurA);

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

          var eta2X = c2X + subW2 * 1.5;
          var wbEta2 = waveBoost(eta2X);
          ctx.fillStyle = wbEta2 > 0.28 ? C.ivory : 'rgba(247, 183, 49, 0.76)';
          ctx.fillRect(eta2X - 5, rZ2Y + 3, 10, Math.max(2, z2CurH));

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

          drawDiagIdentityBlock(c4X, rZ2Y, c4W, rZ2H, pBlk5, f5 * diagSchurDim, 'bot');
        }

        // =====================================================================
        // INBOUND PORTAL METEORS ON CANVAS RIGHT EDGE (Blocks 1..5)
        // =====================================================================
        for (var pm = 0; pm < 5; pm++) {
          var pmd = portalDefs[pm];
          var mProg = seg(p, pmd.pStart, pmd.pStart + pmd.pWindow);
          if (mProg > 0.01 && mProg < 0.99) {
            drawPortalMeteorIn(ctx, BASE_W - 6, pmd.wy - 18, pmd.wx, pmd.wy, mProg, pmd.color);
          }
        }

        // =====================================================================
        // PHASE 2A (0.69..0.76): 99.0% ZERO-MATRIX REGIONS + ROW s SPOTLIGHT
        // =====================================================================
        if (pZeroReveal > 0.01) {
          ctx.save();
          ctx.globalAlpha = pZeroReveal * (1 - pSchurA * 0.55);

          var zVoidX = 562;
          drawTag(ctx, '99.0%', zVoidX, 104, {
            size: 26, color: 'rgba(94, 234, 212, 0.92)', weight: '800', mono: true, align: 'center', baseline: 'middle'
          });
          drawTag(ctx, '全零矩阵区域', zVoidX, 130, {
            size: 11, color: C.title, weight: '700', align: 'center', baseline: 'middle'
          });

          drawMathSafe(ctx, '$0$', c4X + c4W * 0.5, rZ1Y + 28, {
            size: 19, color: C.muted, align: 'center', baseline: 'middle', alpha: 0.45
          });
          drawMathSafe(ctx, '$0$', c3X + c3W * 0.5, rZ2Y + rZ2H * 0.5, {
            size: 19, color: C.muted, align: 'center', baseline: 'middle', alpha: 0.45
          });
          ctx.restore();
        }

        if (pSpotRow > 0.01) {
          var rowY = 232;
          var fracRow = (rowY - (rZ1Y + 5)) / (rZ1H - 10);
          var zColX = c3X + 5 + fracRow * (c3W - 10);

          ctx.save();
          ctx.globalAlpha = pSpotRow;

          ctx.fillStyle = 'rgba(247, 183, 49, 0.11)';
          ctx.fillRect(mX + 1, rowY - 10, mW - 2, 20);

          drawSoftHalo(ctx, 56, rowY, 44, 15, 0.88);
          drawMathSafe(ctx, '第 $s$ 行', 53, rowY, {
            size: 10.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
          });
          drawArrowHead(ctx, 92, rowY, 110, rowY, 5.5, C.gold);

          ctx.fillStyle = C.fut;
          ctx.fillRect(c1X + 2, rowY - 5, subW1 * 2 - 4, 10);
          ctx.fillStyle = C.gold;
          ctx.fillRect(c2X + subW2 * 0.5 - 5, rowY - 5, 10, 10);

          ctx.strokeStyle = C.sparseBright;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(c2X + subW2 * 0.5 + 8, rowY);
          ctx.lineTo(zColX - 10, rowY);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.strokeStyle = 'rgba(94, 234, 212, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(zColX, rowY, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = C.sparseBright;
          ctx.fillRect(zColX - 5, rowY - 4.5, 10, 9);

          drawSoftHalo(ctx, zColX, rowY + 21, 26, 12, 0.88);
          drawMathSafe(ctx, '$z_{1,s}$', zColX, rowY + 21, {
            size: 10, color: C.sparseBright, weight: 'bold', align: 'center', baseline: 'middle'
          });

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
        // PHASE 2B (0.755..0.865): TRUE VISUAL SCHUR COMPLEMENT ELIMINATION
        // -I_{300} diagonals compress along columns into glowing 16x16 Newton Core!
        // =====================================================================
        if (pSchurA > 0.01) {
          ctx.save();
          ctx.globalAlpha = pSchurA;

          var corePulse = 0.5 + 0.5 * Math.sin(pSchurRaw * Math.PI * 3.0);

          // Glowing 16x16 dense Newton core halo in upper-left (c1X..c3X, mY..rZ1Y)
          ctx.fillStyle = 'rgba(247, 183, 49, ' + (0.10 + 0.14 * schurCompress).toFixed(3) + ')';
          ctx.fillRect(c1X + 1, mY + 1, coreW - 2, coreH - 2);

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.4 + 0.8 * corePulse;
          ctx.strokeRect(c1X + 1, mY + 1, coreW - 2, coreH - 2);

          // Animated Schur energy packets flowing from both -I_{300} diagonals -> coupling cols -> UP into 16x16 core!
          var packetSpecs = [
            // From Block 4 (-I_{300} z_1) -> horizontal left into cols 1..16 -> vertical UP into 16x16 core
            { sx: c3X + 26, sy: rZ1Y + 18, kx: c1X + subW1 * 1.2, ky: rZ1Y + 18, tx: c1X + subW1 * 1.2, ty: mY + 26, delay: 0.00 },
            { sx: c3X + 58, sy: rZ1Y + 38, kx: c2X + subW2 * 0.5, ky: rZ1Y + 38, tx: c2X + subW2 * 0.5, ty: mY + 42, delay: 0.06 },
            { sx: c3X + 94, sy: rZ1Y + 60, kx: c1X + subW1 * 1.8, ky: rZ1Y + 60, tx: c1X + subW1 * 1.8, ty: mY + 58, delay: 0.12 },
            { sx: c3X + 128, sy: rZ1Y + 80, kx: c2X + subW2 * 0.5, ky: rZ1Y + 80, tx: c2X + subW2 * 0.5, ty: mY + 74, delay: 0.18 },
            // From Block 5 (-I_{300} z_10) -> horizontal left into cols 1..16 -> vertical UP into 16x16 core
            { sx: c4X + 28, sy: rZ2Y + 18, kx: c1X + subW1 * 3.0, ky: rZ2Y + 18, tx: c1X + subW1 * 3.0, ty: mY + 36, delay: 0.08 },
            { sx: c4X + 64, sy: rZ2Y + 40, kx: c2X + subW2 * 1.5, ky: rZ2Y + 40, tx: c2X + subW2 * 1.5, ty: mY + 54, delay: 0.14 },
            { sx: c4X + 100, sy: rZ2Y + 62, kx: c1X + subW1 * 2.5, ky: rZ2Y + 62, tx: c1X + subW1 * 2.5, ty: mY + 72, delay: 0.20 },
            { sx: c4X + 132, sy: rZ2Y + 82, kx: c2X + subW2 * 1.5, ky: rZ2Y + 82, tx: c2X + subW2 * 1.5, ty: mY + 90, delay: 0.26 }
          ];

          for (var sp = 0; sp < packetSpecs.length; sp++) {
            var pk = packetSpecs[sp];
            var uP = easeInOutCubic(seg(pSchurRaw, pk.delay, pk.delay + 0.68));
            if (uP <= 0.01) continue;

            // L-shaped guide path: diagonal -> coupling col -> 16x16 core
            ctx.save();
            ctx.globalAlpha = pSchurA * 0.36;
            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = sp < 4 ? C.sparseBright : C.gold;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(pk.sx, pk.sy);
            ctx.lineTo(pk.kx, pk.ky);
            ctx.lineTo(pk.tx, pk.ty);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();

            // Moving luminous packet along the two-leg L-path
            var pxNow, pyNow;
            if (uP < 0.48) {
              var leg1 = uP / 0.48;
              pxNow = lerp(pk.sx, pk.kx, leg1);
              pyNow = lerp(pk.sy, pk.ky, leg1);
            } else {
              var leg2 = (uP - 0.48) / 0.52;
              pxNow = lerp(pk.kx, pk.tx, leg2);
              pyNow = lerp(pk.ky, pk.ty, leg2);
            }
            var pktCol = uP < 0.48 ? C.sparseBright : C.gold;
            drawGlowDot(ctx, pxNow, pyNow, 2.8, pktCol, pSchurA * (1 - seg(uP, 0.90, 1.0) * 0.6));
          }

          // Clean directional upward compression arrow along the 16-col lane into 16x16 core
          var compArrowX = c2X + c2W - 14;
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(compArrowX, rZ2Y + 58);
          ctx.lineTo(compArrowX, mY + coreH + 6);
          ctx.stroke();
          drawArrowHead(ctx, compArrowX, rZ2Y + 58, compArrowX, mY + coreH + 2, 7.5, C.gold);

          // Crisp 16x16 Dense Newton Core badge (centered cleanly inside the highlighted upper-left core)
          drawSoftHalo(ctx, c1X + coreW * 0.5, mY + coreH * 0.5, 86, 20, 0.90);
          drawMathSafe(ctx, '$16 \\times 16$ 稠密牛顿核', c1X + coreW * 0.5, mY + coreH * 0.5, {
            size: 12.2, color: C.goldLight, weight: 'bold', align: 'center', baseline: 'middle'
          });

          // Schur complement summary label cleanly tucked in the open upper-middle band (left of 99.0% at x=562)
          drawSoftHalo(ctx, 434, 156, 86, 16, 0.88);
          drawMathSafe(ctx, 'Schur 补：$-I_{300} \\Rightarrow 16 \\times 16$', 434, 156, {
            size: 10.6, color: C.sparseBright, weight: 'bold', align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // PHASE 3 (0.86..1.00): PARALLEL SPARSE IPM WAVE (< 5 ms) -> x_t^* -> C12
        // =====================================================================
        if (p >= 0.86 && p <= 0.965) {
          var waveA = (1 - easeOutCubic(seg(p, 0.93, 0.965))) * easeOutCubic(seg(p, 0.86, 0.88));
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
          ctx.fillRect(vecBoxX + 10 + slideX, row1Y - 13, 78, 26);
          ctx.fillStyle = C.fut;
          ctx.fillRect(vecBoxX + 13 + slideX, row1Y + 7, 68 * clamp01(vecPop), 3.2);
          drawMathSafe(ctx, '$x_{t,\\text{fut}}^*$', vecCx + slideX, row1Y - 2, {
            size: 11, color: C.fut, weight: 'bold', align: 'center', baseline: 'middle'
          });

          // Row 2: x_{t,put}^*
          var row2Y = vecBoxY + 62;
          ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
          ctx.fillRect(vecBoxX + 10 + slideX, row2Y - 13, 78, 26);
          ctx.fillStyle = C.put;
          ctx.fillRect(vecBoxX + 13 + slideX, row2Y + 7, 50 * clamp01(vecPop), 3.2);
          drawMathSafe(ctx, '$x_{t,\\text{put}}^*$', vecCx + slideX, row2Y - 2, {
            size: 11, color: C.put, weight: 'bold', align: 'center', baseline: 'middle'
          });

          if (pConverge > 0.01) {
            ctx.globalAlpha = pConverge;
            drawGlowDot(ctx, vecCx - 38, vecBoxY - 43, 2.4, C.gold, pConverge);
            drawMathSafe(ctx, '$< 5\\text{ ms}$ 收敛 ✓', vecCx + 4, vecBoxY - 43, {
              size: 11, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
            });
            drawMathSafe(ctx, '$\\to C_{12}$ 滞回带', vecCx, vecBoxY + vecBoxH + 22, {
              size: 10.5, color: C.goldLight, weight: 'bold', align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // Outbound C12 meteor shooting cleanly out the right canvas edge toward sidebar C12
        var outProg = seg(p, 0.87, 0.945);
        if (outProg > 0.01 && outProg < 0.99) {
          drawPortalMeteorOut(ctx, vecBoxX + vecBoxW * 0.75, vecBoxY + vecBoxH * 0.5, BASE_W - 2, vecBoxY + vecBoxH * 0.5 - 8, outProg, C.gold);
        }

        // =====================================================================
        // BOTTOM DIMENSION & ACTIVE-BLOCK EQUATION BAR (y = 394, ZERO OVERLAP)
        // =====================================================================
        drawMathSafe(ctx, '$608$ 行', mX - 13, 394, {
          size: 10.5,
          color: p >= 0.68 ? C.gold : C.title,
          weight: 'bold',
          align: 'right',
          baseline: 'middle'
        });

        var botExpr = '$12 + 4 + 300 + 300 = 616\\;\\text{列变量}$';
        var botCol = C.title;
        if (p >= 0.86) {
          botExpr = '$608 \\times 616$ 块稀疏 SOCP · 内点法 $< 5\\text{ ms}$ 求唯一全局最优解 $x_t^*$ ✓';
          botCol = C.gold;
        } else if (p >= 0.755) {
          botExpr = 'Schur 补消元：$-I_{300}$ 沿列压缩入 $16 \\times 16$ 稠密牛顿核（免求大矩阵逆）';
          botCol = C.goldLight;
        } else if (p >= 0.69) {
          botExpr = '第 $s$ 行仅耦合前 $16$ 列与对角元 $z_{1,s}$ · 整张矩阵 $> 99.0\\%$ 为零';
          botCol = C.sparseBright;
        } else if (p >= 0.57) {
          botExpr = '⑤ $300$ 条 10 日 CVaR：$-\\Sigma_{1,s} x_t - \\Sigma_{2,s} x_{t+1} - \\eta_{10} - z_{10,s} \\le h_{1,s}+h_{2,s}$';
          botCol = C.sparseBright;
        } else if (p >= 0.45) {
          botExpr = '④ $300$ 条 5 日 CVaR：$-\\Sigma_{1,s} x_t - \\eta_1 - z_{1,s} \\le h_{1,s},\\; s = 1,\\dots,300$';
          botCol = C.sparseBright;
        } else if (p >= 0.34) {
          botExpr = '③ $2$ 个三维二阶锥约束 $\\mathcal{Q}^3$：$\\|x_t\\|_2 \\le t_1,\\;\\; \\|x_{t+1}\\|_2 \\le t_2$';
          botCol = C.put;
        } else if (p >= 0.25) {
          botExpr = '② $2$ 条保证金：$0.12|x_k^{\\text{fut}}| + \\frac{P_t^{\\text{opt}}}{S_t} x_k^{\\text{put}} \\le 0.30,\\; k \\in \\{t,t+1\\}$';
          botCol = C.margin;
        } else if (p >= 0.15) {
          botExpr = '① $4$ 条递推：$x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-,\\;\\; x_{t+1} = (1-r)\\odot x_t + u_{t+1}^+ - u_{t+1}^-$';
          botCol = C.fut;
        }

        drawMathSafe(ctx, botExpr, mX + mW * 0.5 + 24, 394, {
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
