/**
 * Scene 35 (#w-socp-616-blueprint): 616 变量 × 608 约束 SOCP 稀疏蓝图
 * Unified choreographed geometric/matrix stage (zoom = 1.0, ZERO static PPT info cards).
 *
 * Mathematical structure (docs/study_guide.md L730-750):
 *   616 variables  = 12 decision vars (x_t, x_{t+1}, u_t^±, u_{t+1}^±)
 *                  + 4 coupling scalars (eta_1, eta_10, t_1, t_2)
 *                  + 600 scenario excess-loss vars (z_1, z_10 in R_+^300)
 *   608 constraints = 4 continuity equations
 *                   + 2 30% margin inequalities
 *                   + 2 second-order cones (||x_t||_2 <= t_1, ||x_{t+1}||_2 <= t_2)
 *                   + 300 5d CVaR excess-loss rows (z_1)
 *                   + 300 10d CVaR excess-loss rows (z_10)
 *   Sparsity: ~3,024 / 374,528 nonzeros (~0.81% dense => >99% sparse).
 *
 * Registers: window.SCENE_STUDIO['w-socp-616-blueprint']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    stageTint: 'rgba(15, 23, 42, 0.44)',
    grid: 'rgba(148, 163, 184, 0.10)',
    rail: 'rgba(148, 163, 184, 0.24)',
    axis: 'rgba(148, 163, 184, 0.48)',
    fut: '#38bdf8',
    futDim: 'rgba(56, 189, 248, 0.28)',
    put: '#c084fc',
    putDim: 'rgba(192, 132, 252, 0.28)',
    gold: '#f7b731',
    goldDim: 'rgba(247, 183, 49, 0.28)',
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
    var c1 = 1.45;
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
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]|\\text|\\mathbb/g, ''), x, y, o);
    return { width: 48, height: 14 };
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
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
      g.addColorStop(0, color);
      g.addColorStop(0.35, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draw a miniature glowing 3D ice-cream cone (||x_k||_2 <= t_k)
   * centered at (cx, cy) with vertical axis pointing upward from apex.
   */
  function drawMini3DCone(ctx, cx, cy, rx, h, progress, pulseGlow) {
    if (progress <= 0.01) return;
    var sc = lerp(0.35, 1.0, easeOutBack(progress));
    var rX = rx * sc;
    var rY = rx * 0.34 * sc;
    var halfH = h * 0.5 * sc;
    var topY = cy - halfH + rY * 0.6;
    var apexY = cy + halfH;
    var boost = pulseGlow || 0;

    ctx.save();
    ctx.globalAlpha *= clamp01(progress * 1.4);

    // Subtle 3D volumetric aura behind cone
    if (typeof ctx.createRadialGradient === 'function') {
      var aura = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx * (1.85 + 0.55 * boost));
      aura.addColorStop(0, 'rgba(192, 132, 252, ' + (0.34 + 0.28 * boost).toFixed(2) + ')');
      aura.addColorStop(0.55, 'rgba(247, 183, 49, ' + (0.10 + 0.14 * boost).toFixed(2) + ')');
      aura.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, rx * (1.85 + 0.55 * boost), 0, Math.PI * 2);
      ctx.fill();
    }

    // Translucent conical body shaded left-to-right for 3D depth
    var bodyFill = 'rgba(192, 132, 252, 0.24)';
    if (typeof ctx.createLinearGradient === 'function') {
      var lg = ctx.createLinearGradient(cx - rX, topY, cx + rX, topY);
      lg.addColorStop(0, 'rgba(56, 189, 248, ' + (0.34 + 0.20 * boost).toFixed(2) + ')');
      lg.addColorStop(0.45, 'rgba(192, 132, 252, ' + (0.28 + 0.22 * boost).toFixed(2) + ')');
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

    // Top circular cap fill
    ctx.fillStyle = 'rgba(192, 132, 252, ' + (0.20 + 0.18 * boost).toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(cx, topY, rX, rY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mid-height level-set ring (shows circular cross-section ||x||_2 <= t)
    var midT = 0.54;
    var midY = lerp(apexY, topY, midT);
    ctx.strokeStyle = 'rgba(248, 250, 252, ' + (0.28 + 0.25 * boost).toFixed(2) + ')';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, midY, rX * midT, rY * midT, 0, 0, Math.PI);
    ctx.stroke();

    // Central vertical axis (t_k)
    ctx.strokeStyle = 'rgba(247, 183, 49, ' + (0.65 + 0.30 * boost).toFixed(2) + ')';
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(cx, apexY);
    ctx.lineTo(cx, topY - 1);
    ctx.stroke();
    setDashSafe(ctx, []);

    // Crisp outer generatrix edges
    ctx.strokeStyle = boost > 0.2 ? C.ivory : C.put;
    ctx.lineWidth = 1.45 + 0.4 * boost;
    ctx.beginPath();
    ctx.moveTo(cx - rX, topY);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(cx + rX, topY);
    ctx.stroke();

    // Top rim ellipse
    ctx.strokeStyle = C.put;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, topY, rX, rY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing gold apex dot
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.arc(cx, apexY, 2.0 + 0.6 * boost, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Evaluate piecewise smooth central path across the 608 x 616 SOCP matrix.
   * s in [0, 1]: starts inside dense core, rides down the z_1 & z_10 diagonal staircase,
   * and curves cleanly out the right matrix wall toward x_t^{raw}.
   */
  function evalCentralPath(s, pts) {
    var u = clamp01(s);
    var n = pts.length - 1;
    var scaled = u * n;
    var i = Math.min(n - 1, Math.floor(scaled));
    var f = scaled - i;

    var p0 = pts[Math.max(0, i - 1)];
    var p1 = pts[i];
    var p2 = pts[Math.min(n, i + 1)];
    var p3 = pts[Math.min(n, i + 2)];

    var f2 = f * f;
    var f3 = f2 * f;

    // Catmull-Rom spline for smooth interior-point central path
    var x = 0.5 * (
      (2 * p1.x) +
      (-p0.x + p2.x) * f +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * f2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * f3
    );
    var y = 0.5 * (
      (2 * p1.y) +
      (-p0.y + p2.y) * f +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * f2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * f3
    );
    return { x: x, y: y };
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

    // Exact nonzero structure of the 2 30% margin constraints:
    // row 0: x_t (cols 0,1), row 1: x_{t+1} (cols 2,3)
    var MARGIN_CELLS = [
      { r: 0, c: 0 }, { r: 0, c: 1 },
      { r: 1, c: 2 }, { r: 1, c: 3 }
    ];

    // Deterministic scenario intensity pattern for the thin Sigma_1, Sigma_2 dense coupling strips
    var STRIP_BINS = 26;
    var stripAlpha1 = [];
    var stripAlpha2 = [];
    for (var bi = 0; bi < STRIP_BINS; bi++) {
      stripAlpha1.push(0.28 + 0.34 * Math.abs(Math.sin((bi + 1) * 1.73)));
      stripAlpha2.push(0.26 + 0.36 * Math.abs(Math.cos((bi + 1) * 2.11)));
    }

    var state = root.createStudioStage(el, {
      title: '616 变量 × 608 约束 SOCP 稀疏蓝图',
      height: 420,
      duration: 10.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          if (p < 0.34) {
            st.setSubtitle('核心块拼装：$12$ 个仓位换手变量与 $4$ 个耦合标量 $(\\eta_1,\\eta_{10},t_1,t_2)$，扣合 $4$ 条递推等式、$2$ 条 $30\\%$ 保证金与 $2$ 个三维二阶锥 $\\|x_k\\|_2 \\le t_k$。');
          } else if (p < 0.68) {
            st.setSubtitle('稀疏阶梯展开：$600$ 个情景超额尾损变量 $(z_1, z_{10} \\in \\mathbb{R}_+^{300})$ 沿对角带拉链落位，整张 $608 \\times 616$ 矩阵呈现 $99\\%$ 极度稀疏。');
          } else {
            st.setSubtitle('内点法脉冲波沿中心路径（$\\mu \\to 0$）毫秒级扫过稀疏矩阵，从右缘精准提取当期原始目标仓位 $x_t^{\\text{raw}}$ 送入滞回带。');
          }
        }

        // Uniform zoom = 1.0 fit inside viewport (zero pan clipping)
        var sc = Math.min(w / BASE_W, h / BASE_H);
        var ox = (w - BASE_W * sc) * 0.5;
        var oy = (h - BASE_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // =====================================================================
        // UNIFIED MATRIX STAGE GEOMETRY (visible from t = 0)
        // =====================================================================
        var mX = 116;
        var mY = 74;
        var mW = 532;
        var mH = 296;

        // 3 Column Partitions (12 + 4 + 600 = 616 vars)
        var c1W = 132;              // 116..248 (12 decision vars, 11px per var)
        var c2W = 92;               // 248..340 (4 coupling scalars, 23px per scalar)
        var c3W = mW - c1W - c2W;   // 340..648 (308px for 600 z vars: 154 + 154)
        var c1X = mX;
        var c2X = c1X + c1W;
        var c3X = c2X + c2W;
        var c3Mid = c3X + c3W * 0.5;

        // 5 Row Partitions (4 + 2 + 2 + 300 + 300 = 608 constraints)
        var rEqY = mY;              // 74..112 (h=38)
        var rEqH = 38;
        var rMargY = rEqY + rEqH;   // 112..138 (h=26)
        var rMargH = 26;
        var rConeY = rMargY + rMargH; // 138..184 (h=46)
        var rConeH = 46;
        var rZ1Y = rConeY + rConeH; // 184..277 (h=93)
        var rZ1H = 93;
        var rZ2Y = rZ1Y + rZ1H;     // 277..370 (h=93)
        var rZ2H = mY + mH - rZ2Y;

        var coreW = c1W + c2W;      // 224
        var coreH = rEqH + rMargH + rConeH; // 110

        // Beat progress envelopes
        var pColsCore = easeOutCubic(seg(p, 0.00, 0.12));
        var pEqSnap   = easeOutCubic(seg(p, 0.03, 0.17));
        var pMargSnap = easeOutCubic(seg(p, 0.10, 0.24));
        var pConeSnap = easeOutCubic(seg(p, 0.15, 0.32));
        var pCoreLock = seg(p, 0.29, 0.35);

        var pZHeader  = easeOutCubic(seg(p, 0.34, 0.43));
        var pStripZ1  = easeOutCubic(seg(p, 0.35, 0.49));
        var pZipZ1    = easeInOutCubic(seg(p, 0.37, 0.53));
        var pStripZ2  = easeOutCubic(seg(p, 0.47, 0.61));
        var pZipZ2    = easeInOutCubic(seg(p, 0.49, 0.65));
        var pSparsity = easeOutCubic(seg(p, 0.54, 0.67));

        var pWave     = easeInOutCubic(seg(p, 0.68, 0.93));
        var pExtract  = easeOutCubic(seg(p, 0.78, 0.94));
        var pConverge = easeOutCubic(seg(p, 0.80, 0.94));

        // Central path spline control points across the matrix
        var pathPts = [
          { x: c1X + 44,      y: rEqY + 26 },
          { x: c2X + 26,      y: rConeY + 28 },
          { x: c3X + c3W * 0.26, y: rZ1Y + rZ1H * 0.50 },
          { x: c3Mid + c3W * 0.24, y: rZ2Y + rZ2H * 0.48 },
          { x: mX + mW - 14,  y: rZ1Y + rZ1H * 0.60 },
          { x: mX + mW + 10,  y: 229 }
        ];
        var waveHead = evalCentralPath(pWave, pathPts);

        // Helper: proximity pulse intensity near the Beat 3 interior-point wavefront
        function pulseAt(px, py) {
          if (p < 0.68) return 0;
          var dx = px - waveHead.x;
          var dy = py - waveHead.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          var env = Math.exp(-(d * d) / (76 * 76));
          var fadeEnd = 1 - 0.55 * seg(p, 0.92, 1.0);
          return env * clamp01(seg(p, 0.68, 0.72)) * fadeEnd;
        }

        // =====================================================================
        // 0. FULL MATRIX BLUEPRINT FRAME & ZERO-LATTICE (VISIBLE FROM t = 0)
        // =====================================================================
        ctx.fillStyle = C.stageTint;
        ctx.fillRect(mX, mY, mW, mH);

        // Subtle zero-dot lattice inside the sparse void (visually establishes scale from t=0)
        ctx.save();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        for (var gx = c3X + 12; gx < mX + mW - 6; gx += 18) {
          for (var gy = mY + 11; gy < mY + mH - 6; gy += 16) {
            ctx.fillRect(gx, gy, 1.5, 1.5);
          }
        }
        ctx.restore();

        // Blueprint partition lines (always visible at t = 0)
        ctx.save();
        ctx.strokeStyle = C.rail;
        ctx.lineWidth = 1;
        // Vertical dividers
        [c2X, c3X].forEach(function (vx) {
          ctx.beginPath();
          ctx.moveTo(vx, mY);
          ctx.lineTo(vx, mY + mH);
          ctx.stroke();
        });
        // Dashed internal split between z_1 and z_10 columns
        setDashSafe(ctx, [3, 4]);
        ctx.strokeStyle = 'rgba(38, 166, 154, 0.22)';
        ctx.beginPath();
        ctx.moveTo(c3Mid, rZ1Y);
        ctx.lineTo(c3Mid, mY + mH);
        ctx.stroke();
        setDashSafe(ctx, []);

        // Horizontal dividers
        ctx.strokeStyle = C.rail;
        [rMargY, rConeY, rZ1Y, rZ2Y].forEach(function (hy) {
          ctx.beginPath();
          ctx.moveTo(mX, hy);
          ctx.lineTo(mX + mW, hy);
          ctx.stroke();
        });
        ctx.restore();

        // Subtle sub-lane ticks inside Col 1 (12 vars) & Col 2 (4 scalars)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        var subW1 = c1W / 12;
        for (var s1 = 1; s1 < 12; s1++) {
          var sx1 = c1X + s1 * subW1;
          ctx.beginPath();
          ctx.moveTo(sx1, mY);
          ctx.lineTo(sx1, s1 <= 4 ? mY + mH : rZ1Y);
          ctx.stroke();
        }
        var subW2 = c2W / 4;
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
        drawTopSpanBracket(ctx, mX, mX + mW, 25, 6, 'rgba(148, 163, 184, 0.28)', 1.1);
        drawMathSafe(ctx, '$608 \\times 616\\;\\text{SOCP}$', mX + mW * 0.5, 14, {
          size: 11.5,
          color: p >= 0.66 ? C.gold : C.text,
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });

        // Column group headers (always present at base alpha from t=0, brighten on arrival)
        var h1Alpha = lerp(0.45, 1.0, pColsCore);
        var h2Alpha = lerp(0.45, 1.0, pColsCore);
        var h3Alpha = lerp(0.30, 1.0, pZHeader);

        // Col 1 header: 12 (x_t, x_{t+1}, u^±)
        ctx.save();
        ctx.globalAlpha = h1Alpha;
        drawTopSpanBracket(ctx, c1X, c2X, 66, 5, C.fut, 1.4);
        drawMathSafe(ctx, '$12$', c1X + c1W * 0.5, 42, {
          size: 12.5, color: C.fut, weight: 'bold', align: 'center', baseline: 'middle'
        });
        drawMathSafe(ctx, '$x_t,x_{t+1},u^\\pm$', c1X + c1W * 0.5, 57, {
          size: 9.8, color: C.text, align: 'center', baseline: 'middle'
        });
        ctx.restore();

        // Col 2 header: 4 (eta_1, eta_10, t_1, t_2)
        ctx.save();
        ctx.globalAlpha = h2Alpha;
        drawTopSpanBracket(ctx, c2X, c3X, 66, 5, C.gold, 1.4);
        drawMathSafe(ctx, '$4$', c2X + c2W * 0.5, 42, {
          size: 12.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
        });
        drawMathSafe(ctx, '$\\eta_1,\\eta_{10},t_1,t_2$', c2X + c2W * 0.5, 57, {
          size: 9.2, color: C.gold, align: 'center', baseline: 'middle'
        });
        ctx.restore();

        // Col 3 header: 600 (z_1, z_10 in R_+^300)
        ctx.save();
        ctx.globalAlpha = h3Alpha;
        drawTopSpanBracket(ctx, c3X, mX + mW, 66, 5, C.sparse, 1.4);
        drawMathSafe(ctx, '$600$', c3X + c3W * 0.5, 42, {
          size: 12.5, color: C.sparseBright, weight: 'bold', align: 'center', baseline: 'middle'
        });
        drawMathSafe(ctx, '$z_1,z_{10} \\in \\mathbb{R}_+^{300}$', c3X + c3W * 0.5, 57, {
          size: 9.8, color: C.sparseBright, align: 'center', baseline: 'middle'
        });
        ctx.restore();

        // Row labels on left axis (visible from t = 0 at base alpha, highlight per beat)
        var rowDefs = [
          { y: rEqY + rEqH * 0.5,   expr: '$4$ 递推',     col: C.fut,          a: lerp(0.42, 1.0, pEqSnap) },
          { y: rMargY + rMargH * 0.5, expr: '$2$ 保证金', col: C.margin,       a: lerp(0.42, 1.0, pMargSnap) },
          { y: rConeY + rConeH * 0.5, expr: '$2$ 二阶锥', col: C.put,          a: lerp(0.42, 1.0, pConeSnap) },
          { y: rZ1Y + rZ1H * 0.5,   expr: '$300\\,z_1$',  col: C.sparseBright, a: lerp(0.32, 1.0, pZipZ1) },
          { y: rZ2Y + rZ2H * 0.5,   expr: '$300\\,z_{10}$', col: C.sparseBright, a: lerp(0.32, 1.0, pZipZ2) }
        ];
        for (var rd = 0; rd < rowDefs.length; rd++) {
          var rItem = rowDefs[rd];
          ctx.save();
          ctx.globalAlpha = rItem.a;
          // Small axis tick
          ctx.strokeStyle = rItem.col;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(mX - 9, rItem.y);
          ctx.lineTo(mX - 4, rItem.y);
          ctx.stroke();
          drawMathSafe(ctx, rItem.expr, mX - 13, rItem.y, {
            size: 10.5,
            color: rItem.col,
            weight: 'bold',
            align: 'right',
            baseline: 'middle'
          });
          ctx.restore();
        }

        // Bottom dimension tally (no PPT card — crisp axis summary)
        drawMathSafe(ctx, '$608$ 约束', mX - 13, 396, {
          size: 10.5,
          color: p >= 0.62 ? C.gold : C.title,
          weight: 'bold',
          align: 'right',
          baseline: 'middle'
        });
        var bottomVarExpr = (p >= 0.02 && p < 0.34)
          ? '$12 + 4 = 16\\;\\text{核心}$'
          : '$12 + 4 + 600 = 616\\;\\text{变量}$';
        drawMathSafe(ctx, bottomVarExpr, mX + mW * 0.5, 396, {
          size: 11,
          color: p >= 0.62 ? C.ivory : C.title,
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });

        // Faint right-side destination rail (visible from t = 0 so right zone is structured)
        ctx.save();
        ctx.globalAlpha = lerp(0.22, 0.95, pExtract);
        var vecBoxX = 696;
        var vecBoxY = 186;
        var vecBoxW = 96;
        var vecBoxH = 86;
        drawBracket(ctx, vecBoxX, vecBoxY, vecBoxY + vecBoxH, 1, 9, pExtract > 0.2 ? C.gold : C.rail, 2.0);
        drawBracket(ctx, vecBoxX + vecBoxW, vecBoxY, vecBoxY + vecBoxH, -1, 9, pExtract > 0.2 ? C.gold : C.rail, 2.0);
        if (pExtract < 0.08) {
          drawMathSafe(ctx, '$x_t^{\\text{raw}}$', vecBoxX + vecBoxW * 0.5, vecBoxY - 16, {
            size: 12.5, color: C.muted, align: 'center', baseline: 'middle'
          });
        }
        ctx.restore();

        // =====================================================================
        // BEAT 1 (0..0.34): PHYSICALLY ASSEMBLE TOP-LEFT DENSE CORE
        // =====================================================================
        // Subtle core backdrop glow
        ctx.save();
        var corePulse = pulseAt(c1X + coreW * 0.45, rEqY + coreH * 0.5);
        ctx.fillStyle = 'rgba(56, 189, 248, ' + (0.04 + 0.05 * pColsCore + 0.08 * corePulse).toFixed(3) + ')';
        ctx.fillRect(c1X + 1, mY + 1, coreW - 2, coreH - 2);
        ctx.restore();

        // 1A. 4 Continuity Equations (rows 0..3 inside 12 decision vars)
        if (pEqSnap > 0.01) {
          var rowH4 = (rEqH - 6) / 4;
          for (var ei = 0; ei < EQ_CELLS.length; ei++) {
            var ec = EQ_CELLS[ei];
            var cellDelay = (ec.r * 0.14 + ec.c * 0.025);
            var cProg = easeOutBack(seg(pEqSnap, cellDelay * 0.65, 0.55 + cellDelay * 0.45));
            if (cProg <= 0.01) continue;

            var targetX = c1X + ec.c * subW1 + 1.5;
            var targetY = rEqY + 3 + ec.r * rowH4 + 1;
            var slideOffset = (1 - clamp01(cProg)) * -22;
            var cw = subW1 - 3;
            var ch = rowH4 - 2;
            var pGlow = pulseAt(targetX + cw * 0.5, targetY + ch * 0.5);

            ctx.save();
            ctx.globalAlpha = clamp01(cProg * 1.3);
            ctx.fillStyle = pGlow > 0.25
              ? C.ivory
              : (ec.sign > 0 ? C.fut : '#0284c7');
            roundRectPath(ctx, targetX + slideOffset, targetY, cw, ch, 2);
            ctx.fill();
            ctx.restore();
          }

          // Subtle equation coupling tag in empty Col 2 beside the 4 continuity rows
          ctx.save();
          ctx.globalAlpha = easeOutCubic(seg(pEqSnap, 0.45, 1.0)) * 0.85;
          drawMathSafe(ctx, '$x_k = \\tilde{x} + u^+ - u^-$', c2X + c2W * 0.5, rEqY + rEqH * 0.5, {
            size: 8.8, color: C.fut, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // 1B. 2 30% Margin Constraints (rows 4..5 inside x_t, x_{t+1})
        if (pMargSnap > 0.01) {
          var rowH2 = (rMargH - 6) / 2;
          for (var mi = 0; mi < MARGIN_CELLS.length; mi++) {
            var mc = MARGIN_CELLS[mi];
            var mProg = easeOutBack(seg(pMargSnap, mi * 0.12, 0.52 + mi * 0.12));
            if (mProg <= 0.01) continue;

            var mx = c1X + mc.c * subW1 + 1.5;
            var my = rMargY + 3 + mc.r * rowH2 + 1;
            var mSlide = (1 - clamp01(mProg)) * -18;
            var mwCell = subW1 - 3;
            var mhCell = rowH2 - 2;
            var mGlow = pulseAt(mx + mwCell * 0.5, my + mhCell * 0.5);

            ctx.save();
            ctx.globalAlpha = clamp01(mProg * 1.3);
            ctx.fillStyle = mGlow > 0.25 ? C.ivory : C.margin;
            roundRectPath(ctx, mx + mSlide, my, mwCell, mhCell, 2);
            ctx.fill();
            ctx.restore();
          }

          // Crisp <= 30% indicator in the empty Col 2 lane of margin rows
          ctx.save();
          ctx.globalAlpha = easeOutCubic(seg(pMargSnap, 0.35, 1.0));
          drawMathSafe(ctx, '$\\le 30\\%$', c2X + c2W * 0.5, rMargY + rMargH * 0.5, {
            size: 10, color: C.margin, weight: 'bold', align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // 1C. 2 Miniature Glowing 3D Cones (||x_t||_2 <= t_1, ||x_{t+1}||_2 <= t_2)
        if (pConeSnap > 0.01) {
          var cone1Prog = seg(pConeSnap, 0.00, 0.72);
          var cone2Prog = seg(pConeSnap, 0.22, 0.96);

          var c1CenterX = c1X + subW1 * 3.0;   // aligned over x_t area inside core
          var c2CenterX = c1X + subW1 * 8.4;   // spaced cleanly beside cone 1
          var coneMidY  = rConeY + rConeH * 0.5;

          // t_1 and t_2 lanes inside Col 2 (lanes 2 and 3 of 4)
          var t1X = c2X + subW2 * 2.5;
          var t2X = c2X + subW2 * 3.5;
          var t1Y = rConeY + 14;
          var t2Y = rConeY + 32;

          var conePulse1 = pulseAt(c1CenterX, coneMidY);
          var conePulse2 = pulseAt(c2CenterX, coneMidY);

          // Connecting wires linking the 2 cones to t_1 and t_2 scalar nodes
          ctx.save();
          ctx.globalAlpha = easeOutCubic(cone1Prog) * 0.85;
          ctx.strokeStyle = 'rgba(247, 183, 49, 0.65)';
          ctx.lineWidth = 1.25;
          setDashSafe(ctx, [3, 2]);
          ctx.beginPath();
          ctx.moveTo(c1CenterX + 15, t1Y);
          ctx.lineTo(t1X - 5, t1Y);
          ctx.stroke();

          if (cone2Prog > 0.05) {
            ctx.globalAlpha = easeOutCubic(cone2Prog) * 0.85;
            ctx.beginPath();
            ctx.moveTo(c2CenterX + 15, t2Y);
            ctx.lineTo(t2X - 5, t2Y);
            ctx.stroke();
          }
          setDashSafe(ctx, []);
          ctx.restore();

          // Render the 2 miniature glowing 3D cones
          drawMini3DCone(ctx, c1CenterX, coneMidY, 14, 34, cone1Prog, conePulse1);
          drawMini3DCone(ctx, c2CenterX, coneMidY, 14, 34, cone2Prog, conePulse2);

          // Glowing scalar nodes for t_1 and t_2 in Col 2
          if (cone1Prog > 0.15) {
            ctx.save();
            ctx.globalAlpha = easeOutCubic(cone1Prog);
            ctx.fillStyle = conePulse1 > 0.25 ? C.ivory : C.gold;
            roundRectPath(ctx, t1X - 6, t1Y - 5, 12, 10, 2.5);
            ctx.fill();
            ctx.restore();
          }
          if (cone2Prog > 0.15) {
            ctx.save();
            ctx.globalAlpha = easeOutCubic(cone2Prog);
            ctx.fillStyle = conePulse2 > 0.25 ? C.ivory : C.gold;
            roundRectPath(ctx, t2X - 6, t2Y - 5, 12, 10, 2.5);
            ctx.fill();
            ctx.restore();
          }

          // Compact math formula ||x_k||_2 <= t_k cleanly in the empty void right of Cone rows
          ctx.save();
          ctx.globalAlpha = easeOutCubic(seg(pConeSnap, 0.35, 1.0));
          drawMathSafe(ctx, '$\\|x_k\\|_2 \\le t_k$', c3X + 12, coneMidY, {
            size: 11, color: C.put, weight: 'bold', align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // Core assembly lock-in perimeter pulse at end of Beat 1
        if (pColsCore > 0.1) {
          ctx.save();
          var lockFlash = pCoreLock > 0 && pCoreLock < 1 ? Math.sin(pCoreLock * Math.PI) : 0;
          ctx.strokeStyle = lockFlash > 0.05
            ? 'rgba(247, 183, 49, ' + (0.45 + 0.50 * lockFlash).toFixed(2) + ')'
            : 'rgba(56, 189, 248, ' + (0.28 + 0.35 * corePulse).toFixed(2) + ')';
          ctx.lineWidth = 1.4 + 1.2 * lockFlash;
          ctx.strokeRect(c1X + 1, mY + 1, coreW - 2, coreH - 2);
          ctx.restore();
        }

        // =====================================================================
        // BEAT 2 (0.34..0.68): MASSIVE SPARSE STAIRCASE UNFOLDS DIAGONALLY
        // =====================================================================

        // 2A. Dense Sigma_1 / Sigma_2 scenario coupling strips in Col 1 + eta_1 / eta_10 gold beams in Col 2
        if (pStripZ1 > 0.01) {
          var z1CurH = (rZ1H - 6) * pStripZ1;
          var binH1 = (rZ1H - 6) / STRIP_BINS;
          var maxBins1 = Math.floor(STRIP_BINS * pStripZ1);

          // -Sigma_1 strip in x_t columns (cols 0..1)
          for (var b1 = 0; b1 < maxBins1; b1++) {
            var by1 = rZ1Y + 3 + b1 * binH1;
            var pg1 = pulseAt(c1X + subW1, by1);
            ctx.fillStyle = pg1 > 0.25
              ? 'rgba(248, 250, 252, ' + (0.55 + 0.4 * pg1).toFixed(2) + ')'
              : 'rgba(56, 189, 248, ' + stripAlpha1[b1].toFixed(2) + ')';
            ctx.fillRect(c1X + 2, by1, subW1 * 2 - 4, Math.max(1.4, binH1 - 1));
          }
          if (pStripZ1 > 0.65) {
            ctx.save();
            ctx.globalAlpha = seg(pStripZ1, 0.65, 1.0) * 0.90;
            drawMathSafe(ctx, '$-\\Sigma_1$', c1X + subW1 * 3.8, rZ1Y + rZ1H * 0.5, {
              size: 10, color: C.fut, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // eta_1 coupling column (Col 2 lane 0)
          var eta1X = c2X + subW2 * 0.5;
          var pgEta1 = pulseAt(eta1X, rZ1Y + rZ1H * 0.5);
          ctx.fillStyle = pgEta1 > 0.25 ? C.ivory : 'rgba(247, 183, 49, 0.72)';
          roundRectPath(ctx, eta1X - 5, rZ1Y + 3, 10, Math.max(2, z1CurH), 2);
          ctx.fill();
        }

        if (pStripZ2 > 0.01) {
          var z2CurH = (rZ2H - 6) * pStripZ2;
          var binH2 = (rZ2H - 6) / STRIP_BINS;
          var maxBins2 = Math.floor(STRIP_BINS * pStripZ2);

          // -Sigma_1 (x_t) and -Sigma_2 (x_{t+1}) strips in cols 0..3
          for (var b2 = 0; b2 < maxBins2; b2++) {
            var by2 = rZ2Y + 3 + b2 * binH2;
            var pg2 = pulseAt(c1X + subW1 * 2, by2);
            ctx.fillStyle = pg2 > 0.25
              ? 'rgba(248, 250, 252, ' + (0.55 + 0.4 * pg2).toFixed(2) + ')'
              : 'rgba(56, 189, 248, ' + stripAlpha1[b2].toFixed(2) + ')';
            ctx.fillRect(c1X + 2, by2, subW1 * 2 - 4, Math.max(1.4, binH2 - 1));

            ctx.fillStyle = pg2 > 0.25
              ? 'rgba(248, 250, 252, ' + (0.55 + 0.4 * pg2).toFixed(2) + ')'
              : 'rgba(192, 132, 252, ' + stripAlpha2[b2].toFixed(2) + ')';
            ctx.fillRect(c1X + subW1 * 2 + 2, by2, subW1 * 2 - 4, Math.max(1.4, binH2 - 1));
          }
          if (pStripZ2 > 0.65) {
            ctx.save();
            ctx.globalAlpha = seg(pStripZ2, 0.65, 1.0) * 0.90;
            drawMathSafe(ctx, '$-\\Sigma_{1,2}$', c1X + subW1 * 4.5, rZ2Y + rZ2H * 0.5, {
              size: 10, color: C.put, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // eta_10 coupling column (Col 2 lane 1)
          var eta2X = c2X + subW2 * 1.5;
          var pgEta2 = pulseAt(eta2X, rZ2Y + rZ2H * 0.5);
          ctx.fillStyle = pgEta2 > 0.25 ? C.ivory : 'rgba(247, 183, 49, 0.72)';
          roundRectPath(ctx, eta2X - 5, rZ2Y + 3, 10, Math.max(2, z2CurH), 2);
          ctx.fill();
        }

        // 2B. Diagonal Identity Staircases (-I_300 for z_1, -I_300 for z_10)
        function drawDiagonalStaircase(x0, y0, bw, bh, prog, labelExpr, labelSide) {
          if (prog <= 0.01) return;
          var steps = 34;
          var pad = 5;
          var xStart = x0 + pad;
          var yStart = y0 + pad;
          var spanX = bw - pad * 2;
          var spanY = bh - pad * 2;
          var stepW = spanX / steps;
          var stepH = spanY / steps;
          var activeSteps = Math.max(1, Math.floor(steps * prog));

          // Crisp stepped diagonal tiles
          for (var k = 0; k < activeSteps; k++) {
            var tx = xStart + k * stepW;
            var ty = yStart + k * stepH;
            var gPulse = pulseAt(tx + stepW * 0.5, ty + stepH * 0.5);
            ctx.fillStyle = gPulse > 0.22
              ? C.gold
              : (k % 3 === 0 ? C.sparseBright : C.sparse);
            ctx.fillRect(tx, ty, Math.max(2.6, stepW + 1.2), Math.max(2.0, stepH + 0.8));
          }

          // Continuous razor-sharp diagonal glow spine
          var xEnd = xStart + spanX * prog;
          var yEnd = yStart + spanY * prog;
          ctx.save();
          ctx.strokeStyle = 'rgba(94, 234, 212, 0.55)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(xStart, yStart);
          ctx.lineTo(xEnd, yEnd);
          ctx.stroke();

          // Leading zipper spark while unfolding
          if (prog > 0.04 && prog < 0.97) {
            drawGlowDot(ctx, xEnd, yEnd, 2.8, C.sparseBright, 0.95);
          }

          // Subtle -I_{300} micro-label tucked neatly beside the diagonal
          if (prog > 0.55) {
            ctx.globalAlpha = seg(prog, 0.55, 1.0) * 0.92;
            var lx = labelSide === 'top' ? x0 + bw * 0.64 : x0 + bw * 0.34;
            var ly = labelSide === 'top' ? y0 + bh * 0.24 : y0 + bh * 0.74;
            drawMathSafe(ctx, labelExpr, lx, ly, {
              size: 10.2, color: C.sparseBright, weight: 'bold', align: 'center', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        drawDiagonalStaircase(c3X, rZ1Y, c3W * 0.5, rZ1H, pZipZ1, '$-I_{300}$', 'top');
        drawDiagonalStaircase(c3Mid, rZ2Y, c3W * 0.5, rZ2H, pZipZ2, '$-I_{300}$', 'bot');

        // 2C. Visual Sparsity Watermarks in the Massive Empty Zero Voids (NO PPT card!)
        if (pSparsity > 0.01) {
          ctx.save();
          ctx.globalAlpha = pSparsity;

          // Huge open upper-right void (340..648, 74..184): pure floating "99% 稀疏"
          var spX = c3X + c3W * 0.62;
          var spY = mY + coreH * 0.44;
          drawTag(ctx, '99%', spX, spY, {
            size: 30, color: 'rgba(94, 234, 212, 0.88)', weight: '800', mono: true, align: 'center', baseline: 'middle'
          });
          drawTag(ctx, '稀疏', spX, spY + 24, {
            size: 11.5, color: 'rgba(148, 163, 184, 0.85)', weight: '700', align: 'center', baseline: 'middle'
          });

          // Ghost "0" markers inside the two large empty off-diagonal quadrants of the 600x600 block
          ctx.globalAlpha = pSparsity * 0.42;
          drawMathSafe(ctx, '$0$', c3Mid + c3W * 0.25, rZ1Y + rZ1H * 0.50, {
            size: 20, color: C.muted, align: 'center', baseline: 'middle'
          });
          drawMathSafe(ctx, '$0$', c3X + c3W * 0.25, rZ2Y + rZ2H * 0.50, {
            size: 20, color: C.muted, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // =====================================================================
        // BEAT 3 (0.68..1.00): INTERIOR-POINT CENTRAL PATH PULSE -> x_t^{raw}
        // =====================================================================
        if (pWave > 0.005) {
          ctx.save();

          // Soft trailing glow of central path
          var pathSamples = 72;
          var maxIdx = Math.max(2, Math.floor(pathSamples * pWave));

          // Outer golden halo stroke
          ctx.strokeStyle = 'rgba(247, 183, 49, 0.26)';
          ctx.lineWidth = 8.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (var k0 = 0; k0 <= maxIdx; k0++) {
            var pt0 = evalCentralPath((k0 / pathSamples), pathPts);
            if (k0 === 0) ctx.moveTo(pt0.x, pt0.y);
            else ctx.lineTo(pt0.x, pt0.y);
          }
          ctx.stroke();

          // Crisp golden-ivory core trajectory
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var k1 = 0; k1 <= maxIdx; k1++) {
            var pt1 = evalCentralPath((k1 / pathSamples), pathPts);
            if (k1 === 0) ctx.moveTo(pt1.x, pt1.y);
            else ctx.lineTo(pt1.x, pt1.y);
          }
          ctx.stroke();

          // Expanding circular wavefront ring riding the pulse head
          if (pWave < 0.98) {
            var ringR = 16 + 14 * Math.sin(pWave * Math.PI * 5) * 0.35;
            ctx.strokeStyle = 'rgba(247, 183, 49, 0.55)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(waveHead.x, waveHead.y, ringR, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Bright leading photon head
          drawGlowDot(ctx, waveHead.x, waveHead.y, 4.0, C.gold, 1.0);

          // Tiny central-path math tag along path entry
          if (pWave > 0.22) {
            ctx.globalAlpha = seg(pWave, 0.22, 0.45);
            drawMathSafe(ctx, '$\\mu \\to 0$', c3X + c3W * 0.26, rZ1Y + rZ1H * 0.78, {
              size: 10, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // Extraction beam & glowing x_t^{raw} vector out the right edge
        if (pExtract > 0.01) {
          var beamX0 = mX + mW + 4;
          var beamX1 = vecBoxX - 6;
          var beamY  = 229;
          var curX1  = lerp(beamX0, beamX1, clamp01(pExtract * 1.35));

          ctx.save();
          // Glowing optical extraction beam
          ctx.strokeStyle = 'rgba(247, 183, 49, 0.30)';
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.moveTo(beamX0, beamY);
          ctx.lineTo(curX1, beamY);
          ctx.stroke();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(beamX0, beamY);
          ctx.lineTo(curX1, beamY);
          ctx.stroke();

          if (pExtract > 0.45) {
            drawArrowHead(ctx, beamX0, beamY, beamX1, beamY, 7, C.gold);
          }

          // Extracted glowing x_t^{raw} vector elements sliding in
          var vecPop = easeOutBack(seg(pExtract, 0.25, 0.92));
          var slideX = (1 - clamp01(vecPop)) * -18;
          var vecCx  = vecBoxX + vecBoxW * 0.5;

          ctx.globalAlpha = clamp01(vecPop * 1.25);

          // Vector symbol header: x_t^{raw}
          drawMathSafe(ctx, '$x_t^{\\text{raw}}$', vecCx, vecBoxY - 18, {
            size: 14.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
          });

          // Row 1 inside vector: futures short bar + x_{t,fut}^*
          var row1Y = vecBoxY + 24;
          var bar1W = 66 * clamp01(vecPop);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          roundRectPath(ctx, vecBoxX + 10 + slideX, row1Y - 13, 76, 26, 5);
          ctx.fill();
          ctx.fillStyle = C.fut;
          roundRectPath(ctx, vecBoxX + 13 + slideX, row1Y + 7, bar1W, 3.2, 1.5);
          ctx.fill();
          drawMathSafe(ctx, '$x_{t,\\text{fut}}^*$', vecCx + slideX, row1Y - 2, {
            size: 11, color: C.fut, weight: 'bold', align: 'center', baseline: 'middle'
          });

          // Row 2 inside vector: put long bar + x_{t,put}^*
          var row2Y = vecBoxY + 62;
          var bar2W = 48 * clamp01(vecPop);
          ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
          roundRectPath(ctx, vecBoxX + 10 + slideX, row2Y - 13, 76, 26, 5);
          ctx.fill();
          ctx.fillStyle = C.put;
          roundRectPath(ctx, vecBoxX + 13 + slideX, row2Y + 7, bar2W, 3.2, 1.5);
          ctx.fill();
          drawMathSafe(ctx, '$x_{t,\\text{put}}^*$', vecCx + slideX, row2Y - 2, {
            size: 11, color: C.put, weight: 'bold', align: 'center', baseline: 'middle'
          });

          // Subtle glowing convergence micro-tags: "毫秒收敛" (top) & "-> 滞回带" (bottom)
          if (pConverge > 0.01) {
            ctx.globalAlpha = pConverge;
            drawGlowDot(ctx, vecCx - 30, vecBoxY - 46, 2.5, C.gold, pConverge);
            drawTag(ctx, '毫秒收敛', vecCx + 4, vecBoxY - 46, {
              size: 12, color: C.gold, weight: '700', align: 'center', baseline: 'middle'
            });
            drawMathSafe(ctx, '$\\to$ 滞回带', vecCx, vecBoxY + vecBoxH + 22, {
              size: 10.5, color: C.title, weight: 'bold', align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
