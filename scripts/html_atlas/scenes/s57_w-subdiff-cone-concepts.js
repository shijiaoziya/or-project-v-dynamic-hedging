/**
 * Scene 57 (#w-subdiff-cone-concepts): 次微分集合、对偶范数球与三维二阶锥 (Q^3) 定义
 * Section 3.3 Part 3 (Scene #40, immediately before #w-wasserstein-socp)
 * 30s 5-Act University Operations Research 3Blue1Brown Masterclass
 * (780x440, zoom = 1.0, dark #060910, ZERO PPT boxes, ZERO top title bar, pure KaTeX)
 *
 * Act 1 (0.00 -> 0.20): Smooth Quadratic f_2(x) = (rho/2)x^2 vs Non-Smooth L1 f_1(x) = rho|x| at x = 0
 *   - Left: rolling tangent settles uniquely horizontal (f_2'(0) = 0).
 *   - Right: left slope -0.05 and right slope +0.05 clash at the kink x = 0 (classic derivative fails).
 * Act 2 (0.20 -> 0.44): Subgradients & Subdifferential Set -> 2D Euclidean Dual Norm Disk
 *   - 1D supporting lines y = u*x <= rho|x| fan continuously over u in [-0.05, +0.05], illuminating
 *     the closed subdifferential interval partial(rho|x|)|_{x=0} = [-0.05, +0.05].
 *   - 360-degree sweep lifts the interval into the closed 2D Euclidean disk ||u||_2 <= 0.05
 *     with Euclidean self-duality ||.||_{2,*} = ||.||_2.
 * Act 3 (0.44 -> 0.64): Marginal Tail-Risk Gradient g & L1 Turnover Subgradient u
 *   - Exact formula g = nabla_{x_t} CVaR(0) = -(1-w_10d)E_{tail,5d}[Sigma_1^T] - w_10d E_{tail,10d}[Sigma_1^T].
 *   - Concrete 2D vectors in (x_fut, x_put): calm (-0.0144, +0.0108) -> ||g||_2 = 0.0180 vs
 *     crisis (-0.0576, +0.0432) -> ||g||_2 = 0.0720, plus turnover subgradient u in [-alpha*c, +alpha*c].
 * Act 4 (0.64 -> 0.82): Epigraph Lifting with Auxiliary Upper-Bound Variable t_k >= 0
 *   - Transforms non-linear, non-differentiable min rho*sqrt(x_fut^2 + x_put^2) into
 *     min rho*t_k s.t. ||x_k||_2 <= t_k, t_k >= 0; animated horizontal ceiling t_k descends
 *     and snaps tight onto t_k* = ||x_k*||_2 with impact flash.
 * Act 5 (0.82 -> 1.00): 3D Standard Second-Order Cone (Lorentz Cone Q^3) & Handoff
 *   - Rotating 3D wireframe + shaded Q^3 = {(x_fut, x_put, t_k) in R^3 : sqrt(x_fut^2+x_put^2) <= t_k, t_k >= 0}
 *     with horizontal circular cross-sections (radius t_k) and vertical V-slice (|x| <= t_k).
 *   - Closing bridge to next scene: KKT gating 0 in g + u + partial(rho||x||_2) & SOCP solve on Q^3.
 *
 * Registers: window.SCENE_STUDIO['w-subdiff-cone-concepts']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 30.0;

  var C = {
    bg: '#060910',
    backdrop: 'rgba(6,9,16,0.94)',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.50)',
    gold: '#f7b731',
    goldBright: '#fde68a',
    blue: '#38bdf8',
    blueBright: '#7dd3fc',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    purple: '#a78bfa',
    emerald: '#34d399',
    red: '#ef5350',
    redBright: '#fca5a5',
    orange: '#fb923c',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.10,
      text: '先看一维光滑二次惩罚 $f_2(x) = \\frac{\\rho}{2}x^2$：切线平滑滑过原点，在 $x=0$ 处存在唯一水平切线，$f_2\'(0)=0$。'
    },
    {
      p0: 0.10, p1: 0.20,
      text: '对比一次范数 $f_1(x) = \\rho|x|$（$\\rho=0.05$）：左导数 $-0.05$ 与右导数 $+0.05$ 在原点尖点正面冲突，经典导数不存在。'
    },
    {
      p0: 0.20, p1: 0.32,
      text: '为刻画尖点处的支撑斜率，将所有满足 $u\\cdot x \\le \\rho|x|$ 的支撑直线斜率 $u$ 收集起来，构成闭区间次微分 $\\partial(\\rho|x|)|_{x=0} = [-0.05, +0.05]$。'
    },
    {
      p0: 0.32, p1: 0.44,
      text: '升维至二维 $(u_1, u_2)$：闭区间旋转 $360°$ 扫出闭合圆盘 $\\{u \\in \\mathbb{R}^2 : \\|u\\|_2 \\le 0.05\\}$——由欧氏自对偶 $\\|\\cdot\\|_{2,*}=\\|\\cdot\\|_2$ 决定的对偶范数球。'
    },
    {
      p0: 0.44, p1: 0.54,
      text: '精确定义风险边际梯度 $g = \\nabla_{x_t}\\text{CVaR}(0)$：两期加权尾部条件期望，度量单位对冲仓位带来的边际尾部降险收益。'
    },
    {
      p0: 0.54, p1: 0.64,
      text: '在 $(g_{\\text{fut}}, g_{\\text{put}})$ 梯度平面上，平静期 $\\|g_{\\text{calm}}\\|_2 = 0.0180$，危机期飙升至 $\\|g_{\\text{crisis}}\\|_2 = 0.0720$，同时存在 $L_1$ 换手次梯度 $u_{\\text{turn}} \\in [-\\alpha c, +\\alpha c]$。'
    },
    {
      p0: 0.64, p1: 0.73,
      text: '原目标 $\\rho\\sqrt{x_{k,\\text{fut}}^2 + x_{k,\\text{put}}^2}$ 非线性且在原点不可微；引入辅助上界变量 $t_k \\ge 0$ 进行上镜图转化，将目标彻底线性化为 $\\rho t_k$。'
    },
    {
      p0: 0.73, p1: 0.82,
      text: '因 $\\rho > 0$，最小化 $\\rho t_k$ 会将水平上界持续下压，直至紧贴上镜图边界 $t_k^* = \\|x_k^*\\|_2$，保证凸等价重构毫无松弛误差。'
    },
    {
      p0: 0.82, p1: 0.92,
      text: '在三维空间 $(x_{k,\\text{fut}}, x_{k,\\text{put}}, t_k)$ 中，约束 $\\sqrt{x_{k,\\text{fut}}^2 + x_{k,\\text{put}}^2} \\le t_k$ 围出标准三维二阶锥（Lorentz 锥 $\\mathcal{Q}^3$）。'
    },
    {
      p0: 0.92, p1: 1.01,
      text: '概念齐备！下一步：用 KKT 次微分条件 $0 \\in g + \\partial(\\rho\\|x\\|_2)$ 判定锁零与开仓，并在 $\\mathcal{Q}^3$ 上毫秒级求解 → 见下一幕。'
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

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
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

  function drawMathClean(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;

    if (o.backdrop) {
      var wEst = sz * 3.2;
      var hEst = sz * 1.35;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz, weight: o.weight || 'normal' });
        if (m && typeof m.width === 'number') {
          wEst = m.width;
          hEst = Math.max(hEst, (m.ascent || sz * 0.8) + (m.descent || sz * 0.3));
        }
      }
      var padX = 7;
      var padY = 4;
      var bx = align === 'left' ? x - padX : (align === 'right' ? x - wEst - padX : x - wEst * 0.5 - padX);
      var by = y - hEst * 0.5 - padY;
      ctx.fillStyle = C.backdrop;
      roundRectPath(ctx, bx, by, wEst + padX * 2, hEst + padY * 2, 5);
      ctx.fill();
    }

    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: o.color || C.text,
        align: align,
        baseline: baseline,
        weight: o.weight || 'normal'
      });
    } else {
      ctx.font = (o.weight || '600') + ' ' + sz + 'px ' + SANS;
      ctx.fillStyle = o.color || C.text;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    }
    ctx.restore();
  }

  function drawTextClean(ctx, text, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    var weight = o.weight || '600';
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = weight + ' ' + sz + 'px ' + SANS;
    if (o.backdrop) {
      var tw = ctx.measureText(text).width;
      var padX = 5;
      var padY = 3;
      var bx = align === 'left' ? x - padX : (align === 'right' ? x - tw - padX : x - tw * 0.5 - padX);
      var by = y - sz * 0.65 - padY;
      ctx.fillStyle = C.backdrop;
      roundRectPath(ctx, bx, by, tw + padX * 2, sz * 1.3 + padY * 2, 4);
      ctx.fill();
    }
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen, alpha) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-3) return;
    var ang = Math.atan2(dy, dx);
    var hl = Math.min(headLen || 8, len * 0.45);
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * (hl * 0.6), y2 - Math.sin(ang) * (hl * 0.6));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.42) * hl, y2 - Math.sin(ang - 0.42) * hl);
    ctx.lineTo(x2 - Math.cos(ang + 0.42) * hl, y2 - Math.sin(ang + 0.42) * hl);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, alpha) {
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
    var grad = ctx.createRadialGradient(x, y, 0, x, y, r * 2.8);
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAxes1D(ctx, cx, baseY, spanX, maxH, xLbl, yLbl, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;

    // Subtle grid
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (var gi = -2; gi <= 2; gi++) {
      if (gi === 0) continue;
      var gx = cx + gi * (spanX * 0.45);
      ctx.beginPath();
      ctx.moveTo(gx, baseY - maxH - 8);
      ctx.lineTo(gx, baseY + 14);
      ctx.stroke();
    }
    for (var gj = 1; gj <= 3; gj++) {
      var gy = baseY - gj * (maxH / 3.2);
      ctx.beginPath();
      ctx.moveTo(cx - spanX - 10, gy);
      ctx.lineTo(cx + spanX + 10, gy);
      ctx.stroke();
    }

    // X & Y arrows
    drawArrow(ctx, cx - spanX - 12, baseY, cx + spanX + 16, baseY, C.axis, 1.3, 6.5);
    drawArrow(ctx, cx, baseY + 18, cx, baseY - maxH - 16, C.axis, 1.3, 6.5);

    drawMathClean(ctx, xLbl || '$x$', cx + spanX + 20, baseY, {
      size: 11.5, color: C.muted, align: 'left'
    });
    drawMathClean(ctx, yLbl || '$y$', cx, baseY - maxH - 24, {
      size: 11.5, color: C.muted, align: 'center'
    });
    drawMathClean(ctx, '$0$', cx - 9, baseY + 11, {
      size: 10.5, color: C.muted, align: 'right'
    });
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ACT 1: Smooth Quadratic vs Non-Smooth L1 Norm at Origin (p = 0.00..0.20)
  // ---------------------------------------------------------------------------
  function drawAct1(ctx, p, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var pDraw = easeOutCubic(seg(p, 0.00, 0.055));
    var pRoll = seg(p, 0.045, 0.135);
    var pSettle = easeOutCubic(seg(p, 0.125, 0.165));
    var pClash = seg(p, 0.095, 0.145);
    var pClashFlash = seg(p, 0.138, 0.178);
    var pVerdict = easeOutCubic(seg(p, 0.145, 0.185));

    // Subtle vertical divider
    ctx.save();
    var divG = ctx.createLinearGradient(0, 42, 0, 398);
    divG.addColorStop(0, 'rgba(148,163,184,0)');
    divG.addColorStop(0.5, 'rgba(148,163,184,0.28)');
    divG.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = divG;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(390, 42);
    ctx.lineTo(390, 398);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // ---- LEFT PANEL: f_2(x) = (rho/2) x^2 ----
    var lCx = 200;
    var baseY = 304;
    var spanX = 128;
    var maxH = 166;

    drawAxes1D(ctx, lCx, baseY, spanX, maxH, '$x$', '$f_2(x)$', 1);

    drawMathClean(ctx, '$f_2(x) = \\frac{\\rho}{2}x^2$', lCx, 42, {
      size: 15, color: C.purple, align: 'center', weight: 'bold'
    });
    drawTextClean(ctx, '光滑可微 · 唯一切线', lCx, 68, {
      size: 12, color: C.emerald, align: 'center', alpha: easeOutCubic(seg(p, 0.03, 0.08))
    });

    // Draw smooth parabola progressively from center outward
    var maxU = pDraw;
    if (maxU > 0.01) {
      ctx.save();
      ctx.strokeStyle = C.purple;
      ctx.lineWidth = 2.8;
      ctx.shadowColor = 'rgba(167,139,250,0.45)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      var steps = 64;
      for (var i = 0; i <= steps; i++) {
        var u = lerp(-maxU, maxU, i / steps);
        var px = lCx + u * spanX;
        var py = baseY - (u * u) * maxH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Rolling tangent smoothly sweeps -0.78 -> +0.62 -> settles at 0
    if (pDraw > 0.65) {
      var uTan;
      if (p < 0.125) {
        var sweepT = easeInOutCubic(seg(p, 0.045, 0.125));
        uTan = lerp(-0.75, 0.55, sweepT);
      } else {
        uTan = lerp(0.55, 0.0, pSettle);
      }
      var tx = lCx + uTan * spanX;
      var ty = baseY - (uTan * uTan) * maxH;
      // Curve y_px(u) = baseY - u^2 * maxH, dx_px/du = spanX, dy_px/du = -2*u*maxH
      var vx = spanX;
      var vy = -2 * uTan * maxH;
      var vLen = Math.sqrt(vx * vx + vy * vy);
      var ux = vx / vLen;
      var uy = vy / vLen;
      var segLen = 78;
      var isLocked = Math.abs(uTan) < 0.025;
      var tanCol = isLocked ? C.emerald : C.cyan;

      ctx.save();
      ctx.strokeStyle = tanCol;
      ctx.lineWidth = isLocked ? 2.6 : 2.1;
      ctx.shadowColor = tanCol;
      ctx.shadowBlur = isLocked ? 12 : 6;
      ctx.beginPath();
      ctx.moveTo(tx - ux * segLen, ty - uy * segLen);
      ctx.lineTo(tx + ux * segLen, ty + uy * segLen);
      ctx.stroke();
      ctx.restore();

      drawGlowDot(ctx, tx, ty, isLocked ? 5.2 : 4.2, tanCol, 1);

      var slopeVal = 0.05 * uTan;
      var slopeStr = (slopeVal >= 0 ? '+' : '') + slopeVal.toFixed(3);
      if (isLocked) slopeStr = '0';
      drawMathClean(ctx, '$f_2\'(x) = ' + slopeStr + '$', lCx, 214, {
        size: 12.2, color: tanCol, align: 'center', backdrop: true
      });
    }

    if (pSettle > 0.25) {
      var lConcA = easeOutCubic(seg(pSettle, 0.25, 0.95));
      drawMathClean(ctx, '$f_2\'(0) = 0\\;\\text{（唯一水平切线）}$', lCx, 354, {
        size: 13.2, color: C.emerald, align: 'center', alpha: lConcA, weight: 'bold'
      });
      drawTextClean(ctx, '原点斜率连续过渡、唯一确定 ✓', lCx, 384, {
        size: 11.5, color: C.muted, align: 'center', alpha: lConcA
      });
    }

    // ---- RIGHT PANEL: f_1(x) = rho |x| ----
    var rCx = 580;
    drawAxes1D(ctx, rCx, baseY, spanX, maxH, '$x$', '$f_1(x)$', 1);

    drawMathClean(ctx, '$f_1(x) = \\rho|x|\\;(\\rho = 0.05)$', rCx, 42, {
      size: 15, color: C.gold, align: 'center', weight: 'bold'
    });
    drawTextClean(ctx, '不可微尖点 · 左右导数冲突', rCx, 68, {
      size: 12, color: C.red, align: 'center', alpha: easeOutCubic(seg(p, 0.08, 0.14))
    });

    if (maxU > 0.01) {
      ctx.save();
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.8;
      ctx.shadowColor = 'rgba(247,183,49,0.48)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(rCx - maxU * spanX, baseY - maxU * maxH);
      ctx.lineTo(rCx, baseY);
      ctx.lineTo(rCx + maxU * spanX, baseY - maxU * maxH);
      ctx.stroke();
      ctx.restore();
    }

    // Left tangent (-0.05) and Right tangent (+0.05) slide down both arms and clash at x=0
    if (pClash > 0.01) {
      var slideU = lerp(0.72, 0.0, easeInOutCubic(pClash));
      var armLen = Math.sqrt(spanX * spanX + maxH * maxH);
      // Left arm tangent vector: (+spanX, +maxH) normalized
      var lUx = spanX / armLen;
      var lUy = maxH / armLen;
      var lPtX = rCx - slideU * spanX;
      var lPtY = baseY - slideU * maxH;

      // Right arm tangent vector: (+spanX, -maxH) normalized
      var rUx = spanX / armLen;
      var rUy = -maxH / armLen;
      var rPtX = rCx + slideU * spanX;
      var rPtY = baseY - slideU * maxH;

      var tHalf = 66;
      ctx.save();
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(lPtX - lUx * tHalf, lPtY - lUy * tHalf);
      ctx.lineTo(lPtX + lUx * tHalf, lPtY + lUy * tHalf);
      ctx.stroke();

      ctx.strokeStyle = C.orange;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(rPtX - rUx * tHalf, rPtY - rUy * tHalf);
      ctx.lineTo(rPtX + rUx * tHalf, rPtY + rUy * tHalf);
      ctx.stroke();
      ctx.restore();

      drawGlowDot(ctx, lPtX, lPtY, 4.0, C.blue, 1);
      drawGlowDot(ctx, rPtX, rPtY, 4.0, C.orange, 1);

      drawMathClean(ctx, '左切线斜率 $-0.05$', rCx - 98, 166, {
        size: 11.4, color: C.blueBright, align: 'center', alpha: easeOutCubic(seg(pClash, 0.1, 0.6)), backdrop: true
      });
      drawMathClean(ctx, '右切线斜率 $+0.05$', rCx + 98, 166, {
        size: 11.4, color: C.orange, align: 'center', alpha: easeOutCubic(seg(pClash, 0.1, 0.6)), backdrop: true
      });
    }

    if (pClashFlash > 0.01 && pClashFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
      root.drawImpactFlash(ctx, rCx, baseY, 34, pClashFlash, { color: C.red, sparks: 8 });
    }
    if (pClash >= 0.95) {
      drawGlowDot(ctx, rCx, baseY, 5.2, C.red, 1);
    }

    if (pVerdict > 0.02) {
      drawMathClean(ctx, '$f_{1,-}\'(0) = -0.05 \\neq +0.05 = f_{1,+}\'(0)$', rCx, 354, {
        size: 12.2, color: C.redBright, align: 'center', alpha: pVerdict, weight: 'bold'
      });
      drawTextClean(ctx, '经典导数不存在 ✕（需引入次微分推广）', rCx, 384, {
        size: 11.5, color: C.red, align: 'center', alpha: pVerdict
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ACT 2: Subdifferential Set -> 2D Euclidean Dual Norm Disk (p = 0.20..0.44)
  // ---------------------------------------------------------------------------
  function drawAct2(ctx, p, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var pFan = seg(p, 0.205, 0.275);
    var pFanEase = easeInOutCubic(pFan);
    var pBridge = easeOutCubic(seg(p, 0.240, 0.275));
    var pDiskSweep = easeInOutCubic(seg(p, 0.255, 0.345));
    var pDualLbl = easeOutCubic(seg(p, 0.310, 0.365));

    // ---- LEFT STAGE: 1D Supporting Lines Fan + Closed Interval [-0.05, +0.05] ----
    var vCx = 212;
    var vBaseY = 266;
    var vSpanX = 134;
    var vMaxH = 148;

    drawMathClean(ctx, '支撑直线族：$y = u\\cdot x \\le \\rho|x|$', vCx, 40, {
      size: 13.5, color: C.goldBright, align: 'center', weight: 'bold'
    });
    drawTextClean(ctx, '合法支撑斜率全集 = 次微分', vCx, 66, {
      size: 11.5, color: C.cyan, align: 'center'
    });

    drawAxes1D(ctx, vCx, vBaseY, vSpanX, vMaxH, '$x$', '$y$', 0.92);

    // Shaded supporting wedge below the V-curve as the fan sweeps across [-1, +1]
    var curSlopeNorm = lerp(-1.0, 1.0, pFanEase); // maps to u in [-0.05, +0.05]
    var filledMax = Math.max(-1.0, curSlopeNorm);

    // Draw fan of supporting lines from slope -1 to filledMax
    var fanCount = 13;
    ctx.save();
    for (var fi = 0; fi < fanCount; fi++) {
      var sNorm = -1.0 + (2.0 * fi) / (fanCount - 1);
      if (sNorm > filledMax + 0.04) continue;
      var lineAlpha = 0.18 + 0.16 * (1 - Math.abs(sNorm));
      ctx.strokeStyle = 'rgba(247,183,49,' + lineAlpha.toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      var dx = vSpanX * 0.88;
      var dy = -sNorm * vMaxH * 0.88;
      // Clip vertical extent gently so lines stay within [vBaseY - vMaxH, vBaseY + 62]
      var scaleDown = dy > 56 ? 56 / dy : (dy < -vMaxH * 0.92 ? (-vMaxH * 0.92) / dy : 1);
      var scaleUp = -dy > 56 ? 56 / (-dy) : (-dy < -vMaxH * 0.92 ? (-vMaxH * 0.92) / (-dy) : 1);
      ctx.beginPath();
      ctx.moveTo(vCx - dx * scaleUp, vBaseY - dy * scaleUp);
      ctx.lineTo(vCx + dx * scaleDown, vBaseY + dy * scaleDown);
      ctx.stroke();
    }
    ctx.restore();

    // Golden V-curve y = rho |x| on top
    ctx.save();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.8;
    ctx.shadowColor = 'rgba(247,183,49,0.5)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(vCx - vSpanX, vBaseY - vMaxH);
    ctx.lineTo(vCx, vBaseY);
    ctx.lineTo(vCx + vSpanX, vBaseY - vMaxH);
    ctx.stroke();
    ctx.restore();

    // Active bright cyan sweeping supporting line
    if (pFan > 0.005) {
      var activeS = (p < 0.28) ? curSlopeNorm : 0.42; // park neatly at u = +0.021 after sweep
      var aDx = vSpanX * 0.86;
      var aDy = -activeS * vMaxH * 0.86;
      var kPos = aDy > 54 ? 54 / aDy : 1;
      var kNeg = -aDy > 54 ? 54 / (-aDy) : 1;
      ctx.save();
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = C.cyan;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(vCx - aDx * kNeg, vBaseY - aDy * kNeg);
      ctx.lineTo(vCx + aDx * kPos, vBaseY + aDy * kPos);
      ctx.stroke();
      ctx.restore();

      var uVal = activeS * 0.05;
      var uTxt = (uVal >= 0 ? '+' : '') + uVal.toFixed(3);
      drawMathClean(ctx, '$u = ' + uTxt + '$', vCx, 150, {
        size: 12.2, color: C.cyanBright, align: 'center', backdrop: true
      });
    }

    drawGlowDot(ctx, vCx, vBaseY, 4.6, C.gold, 1);

    // 1D Subdifferential Interval Number Line below V-curve
    var barY = 356;
    var barHalf = 92;
    ctx.save();
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(vCx - barHalf - 28, barY);
    ctx.lineTo(vCx + barHalf + 28, barY);
    ctx.stroke();

    // Illuminated closed interval [-0.05, u_cur]
    var fillEnd = vCx + filledMax * barHalf;
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(247,183,49,0.55)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(vCx - barHalf, barY);
    ctx.lineTo(fillEnd, barY);
    ctx.stroke();
    ctx.restore();

    // Endpoints -0.05 and +0.05
    drawGlowDot(ctx, vCx - barHalf, barY, 4.0, C.gold, 1);
    if (filledMax > 0.96) {
      drawGlowDot(ctx, vCx + barHalf, barY, 4.0, C.gold, 1);
    } else {
      drawGlowDot(ctx, fillEnd, barY, 4.0, C.cyan, 1);
    }

    drawMathClean(ctx, '$-0.05$', vCx - barHalf, barY - 16, { size: 10.8, color: C.goldBright, align: 'center' });
    drawMathClean(ctx, '$+0.05$', vCx + barHalf, barY - 16, { size: 10.8, color: C.goldBright, align: 'center' });
    drawMathClean(ctx, '$\\partial(\\rho|x|)|_{x=0} = [-0.05,\\; +0.05]$', vCx, 394, {
      size: 12.6, color: C.gold, align: 'center', weight: 'bold'
    });

    // ---- BRIDGE ARROW (1D Interval -> 360 deg Rotation -> 2D Disk) ----
    if (pBridge > 0.02) {
      ctx.save();
      ctx.globalAlpha *= pBridge;
      drawArrow(ctx, 344, 344, 424, 294, C.goldBright, 2.0, 8);
      drawTextClean(ctx, '旋转 360° 升维', 376, 304, {
        size: 11, color: C.goldBright, align: 'center', backdrop: true
      });
      ctx.restore();
    }

    // ---- RIGHT STAGE: 2D Euclidean Dual Norm Disk ||u||_2 <= 0.05 ----
    var dCx = 576;
    var dCy = 224;
    var dR = 98;

    if (pBridge > 0.05) {
      ctx.save();
      ctx.globalAlpha *= pBridge;

      // Subtle 2D coordinate grid
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      for (var k = -2; k <= 2; k++) {
        if (k === 0) continue;
        var off = k * (dR * 0.5);
        ctx.beginPath();
        ctx.moveTo(dCx - dR - 22, dCy + off);
        ctx.lineTo(dCx + dR + 22, dCy + off);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(dCx + off, dCy - dR - 22);
        ctx.lineTo(dCx + off, dCy + dR + 22);
        ctx.stroke();
      }

      drawArrow(ctx, dCx - dR - 26, dCy, dCx + dR + 28, dCy, C.axis, 1.3, 6.5);
      drawArrow(ctx, dCx, dCy + dR + 24, dCx, dCy - dR - 26, C.axis, 1.3, 6.5);

      drawMathClean(ctx, '$u_1$', dCx + dR + 36, dCy, { size: 12, color: C.blueBright, align: 'left' });
      drawMathClean(ctx, '$u_2$', dCx, dCy - dR - 36, { size: 12, color: C.purple, align: 'center' });

      // Sweeping 360 deg closed disk
      if (pDiskSweep > 0.005) {
        var ang = pDiskSweep * Math.PI * 2;
        ctx.save();
        var dGrad = ctx.createRadialGradient(dCx, dCy, 4, dCx, dCy, dR);
        dGrad.addColorStop(0, 'rgba(247,183,49,0.22)');
        dGrad.addColorStop(0.75, 'rgba(247,183,49,0.11)');
        dGrad.addColorStop(1, 'rgba(247,183,49,0.28)');

        ctx.beginPath();
        ctx.moveTo(dCx, dCy);
        ctx.arc(dCx, dCy, dR, 0, -ang, true);
        ctx.closePath();
        ctx.fillStyle = dGrad;
        ctx.fill();

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.4;
        ctx.shadowColor = 'rgba(247,183,49,0.55)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(dCx, dCy, dR, 0, -ang, true);
        ctx.stroke();
        ctx.restore();

        // Sweeping diameter rod during rotation
        if (pDiskSweep < 0.98) {
          var rx = Math.cos(-ang) * dR;
          var ry = Math.sin(-ang) * dR;
          ctx.save();
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(dCx - rx, dCy - ry);
          ctx.lineTo(dCx + rx, dCy + ry);
          ctx.stroke();
          ctx.restore();
          drawGlowDot(ctx, dCx + rx, dCy + ry, 4.4, C.goldBright, 1);
        } else {
          // Sample subgradient vector u inside disk + radius annotation
          var uAng = -Math.PI * 0.28;
          var uRad = dR * 0.72;
          drawArrow(ctx, dCx, dCy, dCx + Math.cos(uAng) * uRad, dCy + Math.sin(uAng) * uRad, C.cyan, 2.2, 7.5);
          drawMathClean(ctx, '$u$', dCx + Math.cos(uAng) * uRad + 12, dCy + Math.sin(uAng) * uRad - 2, {
            size: 12.5, color: C.cyanBright, align: 'left', backdrop: true
          });

          // Radius marker along negative-y / 4th quadrant
          var rAng = Math.PI * 0.22;
          ctx.save();
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(dCx, dCy);
          ctx.lineTo(dCx + Math.cos(rAng) * dR, dCy + Math.sin(rAng) * dR);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          drawMathClean(ctx, '$r = 0.05$', dCx + Math.cos(rAng) * (dR * 0.58) + 8, dCy + Math.sin(rAng) * (dR * 0.58) + 12, {
            size: 11.2, color: C.goldBright, align: 'left', backdrop: true
          });
        }
      }

      drawMathClean(ctx, '$\\partial(\\rho\\|x\\|_2)|_{x=0} = \\{u \\in \\mathbb{R}^2 : \\|u\\|_2 \\le 0.05\\}$', dCx, 42, {
        size: 13.0, color: C.gold, align: 'center', weight: 'bold'
      });

      if (pDualLbl > 0.02) {
        drawMathClean(ctx, '欧氏自对偶：$\\|\\cdot\\|_{2,*} = \\|\\cdot\\|_2$', dCx, 366, {
          size: 12.4, color: C.cyanBright, align: 'center', alpha: pDualLbl, weight: 'bold'
        });
        drawTextClean(ctx, '二维欧氏对偶范数球（闭圆盘）', dCx, 394, {
          size: 11.5, color: C.muted, align: 'center', alpha: pDualLbl
        });
      }

      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ACT 3: Marginal Tail-Risk Gradient g & Turnover Subgradient u (p = 0.44..0.64)
  // ---------------------------------------------------------------------------
  function drawAct3(ctx, p, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var pForm = easeOutCubic(seg(p, 0.44, 0.485));
    var pCalm = easeOutCubic(seg(p, 0.48, 0.53));
    var pCrisis = easeOutCubic(seg(p, 0.53, 0.58));
    var pTurn = easeOutCubic(seg(p, 0.575, 0.62));

    // ---- Top Exact Formula Header ----
    drawTextClean(ctx, '单位对冲仓位带来的边际尾部降险梯度', 390, 28, {
      size: 12.0, color: C.cyanBright, align: 'center', alpha: pForm
    });
    drawMathClean(
      ctx,
      '$g = \\nabla_{x_t}\\text{CVaR}(0) = -(1-w_{10\\text{d}})\\mathbb{E}_{\\text{tail},5\\text{d}}[\\Sigma_1^\\top] - w_{10\\text{d}}\\mathbb{E}_{\\text{tail},10\\text{d}}[\\Sigma_1^\\top]$',
      390,
      62,
      { size: 12.2, color: C.ivory, align: 'center', alpha: pForm, weight: 'bold' }
    );

    // Subtle horizontal rule
    ctx.save();
    ctx.globalAlpha *= pForm;
    var hGrad = ctx.createLinearGradient(80, 0, 700, 0);
    hGrad.addColorStop(0, 'rgba(148,163,184,0)');
    hGrad.addColorStop(0.5, 'rgba(148,163,184,0.28)');
    hGrad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = hGrad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(80, 92);
    ctx.lineTo(700, 92);
    ctx.stroke();
    ctx.restore();

    // ---- Left-Center 2D Gradient Coordinate Plane (g_fut, g_put) ----
    var ox = 292;
    var oy = 304;
    var scale = 1920; // 0.05 -> 96 px, 0.072 -> 138.2 px, 0.018 -> 34.6 px, 0.012 -> 23.0 px

    // Subtle coordinate grid
    ctx.save();
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    var step = 48; // 0.025 per grid cell
    for (var gx = ox - 192; gx <= ox + 96; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 128);
      ctx.lineTo(gx, 396);
      ctx.stroke();
    }
    for (var gy = oy - 144; gy <= oy + 48; gy += step) {
      ctx.beginPath();
      ctx.moveTo(86, gy);
      ctx.lineTo(416, gy);
      ctx.stroke();
    }
    ctx.restore();

    // Axes (g_fut placed cleanly outside the dashed rho=0.05 circle rim at ox+96=388)
    drawArrow(ctx, 86, oy, 418, oy, C.axis, 1.4, 7);
    drawArrow(ctx, ox, 396, ox, 126, C.axis, 1.4, 7);
    drawMathClean(ctx, '$g_{\\text{fut}}$', 424, oy, { size: 12, color: C.blueBright, align: 'left' });
    drawMathClean(ctx, '$g_{\\text{put}}$', ox + 10, 130, { size: 12, color: C.purple, align: 'left' });

    // Subtle dashed reference dual-norm circle ||u||_2 = 0.05 (R = 96 px)
    var rhoR = 0.05 * scale;
    ctx.save();
    ctx.strokeStyle = 'rgba(247,183,49,0.45)';
    ctx.fillStyle = 'rgba(247,183,49,0.06)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(ox, oy, rhoR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    drawMathClean(ctx, '$\\rho = 0.05$', ox + rhoR * 0.72 + 6, oy - rhoR * 0.72 - 6, {
      size: 10.8, color: C.goldBright, align: 'left', backdrop: true
    });

    // L1 Turnover subgradient box [-alpha c, +alpha c] (0.012 -> 23 px)
    if (pTurn > 0.02) {
      var uHalf = 0.012 * scale * pTurn;
      ctx.save();
      ctx.globalAlpha *= pTurn;
      ctx.fillStyle = 'rgba(251,146,60,0.16)';
      ctx.strokeStyle = C.orange;
      ctx.lineWidth = 1.6;
      ctx.fillRect(ox - uHalf, oy - uHalf, uHalf * 2, uHalf * 2);
      ctx.strokeRect(ox - uHalf, oy - uHalf, uHalf * 2, uHalf * 2);

      // Small turnover vector u_turn inside the L1 box
      drawArrow(ctx, ox, oy, ox + uHalf * 0.85, oy - uHalf * 0.65, C.orange, 2.0, 6.5);
      drawMathClean(ctx, '$u_{\\text{turn}}$', ox + uHalf + 8, oy - uHalf - 4, {
        size: 11.2, color: C.orange, align: 'left', backdrop: true
      });
      ctx.restore();
    }

    // Calm Vector: g_calm = (-0.0144, +0.0108) -> (-27.6, -20.7)
    if (pCalm > 0.02) {
      var cX = ox + (-0.0144 * scale) * pCalm;
      var cY = oy - (0.0108 * scale) * pCalm;

      // Dashed coordinate projections
      ctx.save();
      ctx.globalAlpha *= pCalm * 0.7;
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cX, oy);
      ctx.lineTo(cX, cY);
      ctx.lineTo(ox, cY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      drawArrow(ctx, ox, oy, cX, cY, C.blue, 2.6, 8);
      drawGlowDot(ctx, cX, cY, 3.8, C.blueBright, pCalm);
      // Offset down-left clear of the red g_crisis shaft!
      drawMathClean(ctx, '$g_{\\text{calm}}$', cX - 16, cY + 12, {
        size: 11.6, color: C.blueBright, align: 'right', alpha: pCalm, backdrop: true
      });
    }

    // Crisis Vector: g_crisis = (-0.0576, +0.0432) -> (-110.6, -82.9)
    if (pCrisis > 0.02) {
      var kX = ox + (-0.0576 * scale) * pCrisis;
      var kY = oy - (0.0432 * scale) * pCrisis;

      ctx.save();
      ctx.globalAlpha *= pCrisis * 0.65;
      ctx.strokeStyle = C.red;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(kX, oy);
      ctx.lineTo(kX, kY);
      ctx.lineTo(ox, kY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      drawArrow(ctx, ox, oy, kX, kY, C.red, 3.0, 9.5);
      drawGlowDot(ctx, kX, kY, 4.6, C.red, pCrisis);

      // Axis coordinate ticks for crisis vector
      drawMathClean(ctx, '$-0.0576$', kX, oy + 16, {
        size: 10.2, color: C.redBright, align: 'center', alpha: pCrisis, backdrop: true
      });
      drawMathClean(ctx, '$+0.0432$', ox + 8, kY, {
        size: 10.2, color: C.redBright, align: 'left', alpha: pCrisis, backdrop: true
      });
      drawMathClean(ctx, '$g_{\\text{crisis}}$', kX - 8, kY - 14, {
        size: 12.2, color: C.redBright, align: 'right', alpha: pCrisis, weight: 'bold', backdrop: true
      });
    }

    // ---- Right Structured Numeric Readout Column (x = 468..760, ZERO PPT boxes) ----
    var rx = 468;

    if (pCalm > 0.02) {
      ctx.save();
      ctx.globalAlpha *= pCalm;
      drawTextClean(ctx, '平静期边际降险梯度', rx, 134, {
        size: 11.8, color: C.blueBright, align: 'left', weight: '700'
      });
      drawMathClean(ctx, '$g_{\\text{calm}} = (-0.0144,\\; +0.0108)^\\top$', rx, 160, {
        size: 12.2, color: C.text, align: 'left'
      });
      drawMathClean(ctx, '$\\Rightarrow\\; \\|g_{\\text{calm}}\\|_2 = 0.0180 < 0.05$', rx, 188, {
        size: 12.8, color: C.cyanBright, align: 'left', weight: 'bold'
      });
      ctx.restore();
    }

    if (pCrisis > 0.02) {
      ctx.save();
      ctx.globalAlpha *= pCrisis;
      drawTextClean(ctx, '危机期边际降险梯度', rx, 232, {
        size: 11.8, color: C.redBright, align: 'left', weight: '700'
      });
      drawMathClean(ctx, '$g_{\\text{crisis}} = (-0.0576,\\; +0.0432)^\\top$', rx, 258, {
        size: 12.2, color: C.text, align: 'left'
      });
      drawMathClean(ctx, '$\\Rightarrow\\; \\|g_{\\text{crisis}}\\|_2 = 0.0720 > 0.05$', rx, 286, {
        size: 12.8, color: C.red, align: 'left', weight: 'bold'
      });
      ctx.restore();
    }

    if (pTurn > 0.02) {
      ctx.save();
      ctx.globalAlpha *= pTurn;
      drawTextClean(ctx, '换手边际阻力（L1 次梯度）', rx, 332, {
        size: 11.8, color: C.orange, align: 'left', weight: '700'
      });
      drawMathClean(ctx, '$u_{\\text{turn}} \\in [-\\alpha c,\\; +\\alpha c],\\quad |\\alpha c| \\approx 0.012$', rx, 358, {
        size: 11.8, color: C.text, align: 'left'
      });
      drawTextClean(ctx, '反映线性交易成本对调仓的边际阻力', rx, 384, {
        size: 11.0, color: C.muted, align: 'left'
      });
      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ACT 4: Epigraph Lifting t_k >= 0 & Linearization (p = 0.64..0.82)
  // ---------------------------------------------------------------------------
  function drawAct4(ctx, p, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var pProblem = easeOutCubic(seg(p, 0.64, 0.685));
    var pLift = easeOutCubic(seg(p, 0.68, 0.725));
    var pDescend = easeInOutCubic(seg(p, 0.715, 0.778));
    var pSnapFlash = seg(p, 0.774, 0.814);
    var pTight = easeOutCubic(seg(p, 0.772, 0.81));

    // ---- LEFT HALF: Algebraic Epigraph Derivation (x = 34..378) ----
    var lx = 36;

    if (pProblem > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pProblem;
      drawTextClean(ctx, '原始目标：含非线性不可微根号项', lx, 54, {
        size: 12.2, color: C.redBright, align: 'left', weight: '700'
      });
      drawMathClean(ctx, '$\\min\\; \\dots + \\rho\\sqrt{x_{k,\\text{fut}}^2 + x_{k,\\text{put}}^2}$', lx, 88, {
        size: 14.0, color: C.red, align: 'left', weight: 'bold'
      });
      drawMathClean(ctx, '在 $x_k = 0$ 处不可微 · 无法直接写入线性目标 ✕', lx, 118, {
        size: 11.2, color: C.muted, align: 'left'
      });
      ctx.restore();
    }

    if (pLift > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pLift;
      drawArrow(ctx, lx + 14, 138, lx + 14, 166, C.gold, 2.2, 7.5);
      drawMathClean(ctx, '上镜图转化：引入辅助上界变量 $t_k \\ge 0$', lx + 30, 152, {
        size: 11.8, color: C.goldBright, align: 'left', weight: 'bold'
      });

      drawMathClean(ctx, '$\\min\\; \\dots + \\rho\\,t_k$', lx, 198, {
        size: 15.2, color: C.cyanBright, align: 'left', weight: 'bold'
      });
      drawMathClean(ctx, '$\\text{s.t.}\\quad \\|x_k\\|_2 = \\sqrt{x_{k,\\text{fut}}^2 + x_{k,\\text{put}}^2} \\le t_k,\\; t_k \\ge 0$', lx, 234, {
        size: 12.0, color: C.gold, align: 'left'
      });
      drawTextClean(ctx, '目标函数彻底线性化，非线性移入凸锥约束', lx, 264, {
        size: 11.2, color: C.muted, align: 'left'
      });
      ctx.restore();
    }

    if (pTight > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pTight;
      drawTextClean(ctx, '等价性保证（约束必然取等）', lx, 310, {
        size: 12.2, color: C.emerald, align: 'left', weight: '700'
      });
      drawMathClean(ctx, '$\\rho > 0 \\;\\Rightarrow\\; \\min \\rho\\,t_k \\text{ 迫使 } t_k^* = \\|x_k^*\\|_2$', lx, 344, {
        size: 13.2, color: C.emerald, align: 'left', weight: 'bold'
      });
      drawMathClean(ctx, '最小化 $\\rho t_k$ 迫使上界紧贴边界 ✓（零松弛误差）', lx, 376, {
        size: 11.2, color: C.text, align: 'left'
      });
      ctx.restore();
    }

    // ---- RIGHT HALF: Geometric Epigraph Ceiling Descent Diagram ----
    var eCx = 584;
    var eBaseY = 338;
    var eSpanX = 132;
    var eMaxH = 212;

    drawAxes1D(ctx, eCx, eBaseY, eSpanX, eMaxH, '$x_k$', '$t_k$', 0.95);

    // Shaded epigraph region {(x_k, t_k) : t_k >= ||x_k||_2} above V-curve
    ctx.save();
    var epiGrad = ctx.createLinearGradient(0, eBaseY - eMaxH, 0, eBaseY);
    epiGrad.addColorStop(0, 'rgba(34,211,238,0.22)');
    epiGrad.addColorStop(1, 'rgba(34,211,238,0.03)');
    ctx.fillStyle = epiGrad;
    ctx.beginPath();
    ctx.moveTo(eCx, eBaseY);
    ctx.lineTo(eCx - eSpanX, eBaseY - eMaxH);
    ctx.lineTo(eCx + eSpanX, eBaseY - eMaxH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawMathClean(ctx, '上镜图：$\\|x_k\\|_2 \\le t_k$', eCx, 56, {
      size: 12.2, color: C.cyanBright, align: 'center', backdrop: true
    });

    // Golden V-boundary t_k = ||x_k||_2
    ctx.save();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.8;
    ctx.shadowColor = 'rgba(247,183,49,0.5)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(eCx - eSpanX, eBaseY - eMaxH);
    ctx.lineTo(eCx, eBaseY);
    ctx.lineTo(eCx + eSpanX, eBaseY - eMaxH);
    ctx.stroke();
    ctx.restore();

    drawMathClean(ctx, '$t_k = \\|x_k\\|_2$', eCx - 96, eBaseY - 172, {
      size: 11.4, color: C.goldBright, align: 'center', backdrop: true
    });

    // Fixed optimal position norm uStar = 0.54
    var uStar = 0.54;
    var xStar = eCx + uStar * eSpanX;
    var yBound = eBaseY - uStar * eMaxH; // exact boundary height

    // Animated horizontal ceiling t_k descending from 0.94 down to uStar = 0.54
    var curT = lerp(0.94, uStar, pDescend);
    var curY = eBaseY - curT * eMaxH;
    var isSnapped = pDescend > 0.98;
    var ceilCol = isSnapped ? C.emerald : C.cyan;

    // Vertical column at x_k^*
    ctx.save();
    ctx.strokeStyle = 'rgba(226,232,240,0.45)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(xStar, eBaseY);
    ctx.lineTo(xStar, curY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawMathClean(ctx, '$x_k^*$', xStar, eBaseY + 16, {
      size: 11.8, color: C.ivory, align: 'center'
    });

    // Horizontal ceiling bar t_k
    ctx.save();
    ctx.strokeStyle = ceilCol;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = ceilCol;
    ctx.shadowBlur = isSnapped ? 12 : 6;
    ctx.beginPath();
    ctx.moveTo(eCx - eSpanX * 0.92, curY);
    ctx.lineTo(eCx + eSpanX * 0.92, curY);
    ctx.stroke();
    ctx.restore();

    // Downward minimization arrows pushing ceiling down while descending
    if (pDescend > 0.02 && !isSnapped) {
      drawArrow(ctx, eCx - 54, curY - 28, eCx - 54, curY - 5, C.cyanBright, 1.8, 6.5);
      drawArrow(ctx, eCx + 54, curY - 28, eCx + 54, curY - 5, C.cyanBright, 1.8, 6.5);
      drawMathClean(ctx, '$\\min \\rho t_k \\downarrow$', eCx, curY - 18, {
        size: 11.2, color: C.cyanBright, align: 'center', backdrop: true
      });
    }

    // Current candidate point (x_k^*, t_k)
    drawGlowDot(ctx, xStar, curY, isSnapped ? 5.6 : 4.4, ceilCol, 1);

    // Impact flash when ceiling snaps onto boundary
    if (pSnapFlash > 0.01 && pSnapFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
      root.drawImpactFlash(ctx, xStar, yBound, 38, pSnapFlash, { color: C.emerald, sparks: 10 });
    }

    // Axis label for t_k
    drawMathClean(ctx, isSnapped ? '$t_k^* = \\|x_k^*\\|_2$' : '$t_k$', eCx - 10, curY + (isSnapped ? 10 : 0), {
      size: 11.5, color: ceilCol, align: 'right', backdrop: true
    });

    if (pTight > 0.05) {
      drawMathClean(ctx, '最小化 $\\rho t_k$ 迫使约束取等 ✓', eCx, 386, {
        size: 12.2, color: C.emerald, align: 'center', alpha: pTight, weight: 'bold'
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ACT 5: 3D Lorentz Second-Order Cone Q^3 + Closing Handoff (p = 0.82..1.00)
  // ---------------------------------------------------------------------------
  function drawAct5(ctx, p, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var pCone = easeOutCubic(seg(p, 0.82, 0.89));
    var pSections = easeOutCubic(seg(p, 0.85, 0.915));
    var pVSlice = easeOutCubic(seg(p, 0.885, 0.94));
    var pBridge = easeOutCubic(seg(p, 0.92, 0.97));

    // ---- LEFT-CENTER 3D LORENTZ CONE Q^3 ----
    var cx = 224;
    var cy = 328;
    var coneR = 110;
    var coneH = 194;
    var elev = 23 * Math.PI / 180;
    var az = -0.52 + 0.34 * seg(p, 0.82, 1.00);

    var cosA = Math.cos(az);
    var sinA = Math.sin(az);
    var sinE = Math.sin(elev);
    var cosE = Math.cos(elev);

    function proj(x, y, z) {
      // x, y in [-1, 1] scaled by coneR; z in [0, 1] scaled by coneH
      var rx = x * cosA - y * sinA;
      var ry = x * sinA + y * cosA;
      return {
        x: cx + rx * coneR,
        y: cy + ry * coneR * sinE - z * coneH * cosE,
        depth: ry
      };
    }

    var orig = proj(0, 0, 0);
    var axFutNeg = proj(-1.25, 0, 0);
    var axFutPos = proj(1.25, 0, 0);
    var axPutNeg = proj(0, -1.25, 0);
    var axPutPos = proj(0, 1.25, 0);
    var axTTop = proj(0, 0, 1.24);

    // 3D Ground Axes
    drawArrow(ctx, axFutNeg.x, axFutNeg.y, axFutPos.x, axFutPos.y, C.axis, 1.3, 6.5);
    drawArrow(ctx, axPutNeg.x, axPutNeg.y, axPutPos.x, axPutPos.y, C.axis, 1.3, 6.5);
    drawArrow(ctx, orig.x, orig.y + 10, axTTop.x, axTTop.y, C.gold, 1.6, 7.5);

    drawMathClean(ctx, '$x_{k,\\text{fut}}$', axFutPos.x + 8, axFutPos.y + 4, {
      size: 11.5, color: C.blueBright, align: 'left'
    });
    drawMathClean(ctx, '$x_{k,\\text{put}}$', axPutPos.x + 6, axPutPos.y + 12, {
      size: 11.5, color: C.purple, align: 'left'
    });
    drawMathClean(ctx, '$t_k \\ge 0$', axTTop.x, axTTop.y - 16, {
      size: 12.2, color: C.goldBright, align: 'center', weight: 'bold'
    });

    // Shaded translucent cone silhouette (from apex to left & right silhouette tangents)
    var hVis = pCone;
    if (hVis > 0.02) {
      var topCenter = proj(0, 0, hVis);
      var rxEll = hVis * coneR;
      var ryEll = hVis * coneR * sinE;

      ctx.save();
      var coneGrad = ctx.createLinearGradient(cx - rxEll, topCenter.y, cx + rxEll, topCenter.y);
      coneGrad.addColorStop(0, 'rgba(34,211,238,0.18)');
      coneGrad.addColorStop(0.5, 'rgba(247,183,49,0.08)');
      coneGrad.addColorStop(1, 'rgba(167,139,250,0.18)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(orig.x, orig.y);
      ctx.lineTo(topCenter.x - rxEll, topCenter.y);
      ctx.ellipse(topCenter.x, topCenter.y, rxEll, ryEll, 0, Math.PI, 0, true);
      ctx.lineTo(orig.x, orig.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 12 wireframe generators (meridians)
      ctx.save();
      for (var mi = 0; mi < 12; mi++) {
        var phi = (mi / 12) * Math.PI * 2;
        var tip = proj(hVis * Math.cos(phi), hVis * Math.sin(phi), hVis);
        var isFront = tip.depth >= 0;
        ctx.strokeStyle = isFront ? 'rgba(56,189,248,0.34)' : 'rgba(148,163,184,0.14)';
        ctx.lineWidth = isFront ? 1.1 : 0.85;
        ctx.beginPath();
        ctx.moveTo(orig.x, orig.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();
      }
      // Crisp outer silhouette edges
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(topCenter.x - rxEll, topCenter.y);
      ctx.lineTo(orig.x, orig.y);
      ctx.lineTo(topCenter.x + rxEll, topCenter.y);
      ctx.stroke();
      ctx.restore();
    }

    // Horizontal circular cross-sections at t_k = 0.25, 0.50, 0.75, 1.00
    var levels = [0.25, 0.50, 0.75, 1.00];
    for (var li = 0; li < levels.length; li++) {
      var lv = levels[li];
      var lvAppear = easeOutCubic(seg(pSections, li * 0.18, li * 0.18 + 0.40));
      if (lvAppear <= 0.01 || lv > hVis + 0.02) continue;
      var zCur = Math.min(lv, hVis);
      var cPt = proj(0, 0, zCur);
      var rX = zCur * coneR;
      var rY = zCur * coneR * sinE;
      var isHeroRing = (li === 2); // highlight t_k = 0.75 horizontal disk!

      ctx.save();
      ctx.globalAlpha *= lvAppear;

      if (isHeroRing) {
        ctx.fillStyle = 'rgba(34,211,238,0.16)';
        ctx.beginPath();
        ctx.ellipse(cPt.x, cPt.y, rX, rY, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Back half (dashed)
      ctx.strokeStyle = isHeroRing ? 'rgba(34,211,238,0.52)' : 'rgba(148,163,184,0.32)';
      ctx.lineWidth = isHeroRing ? 1.6 : 1.0;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.ellipse(cPt.x, cPt.y, rX, rY, 0, Math.PI, Math.PI * 2, false);
      ctx.stroke();
      ctx.setLineDash([]);

      // Front half (solid glowing)
      ctx.strokeStyle = isHeroRing ? C.cyanBright : 'rgba(56,189,248,0.72)';
      ctx.lineWidth = isHeroRing ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.ellipse(cPt.x, cPt.y, rX, rY, 0, 0, Math.PI, false);
      ctx.stroke();

      // Radius annotation on hero ring
      if (isHeroRing && lvAppear > 0.7) {
        ctx.strokeStyle = C.cyanBright;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cPt.x, cPt.y);
        ctx.lineTo(cPt.x + rX, cPt.y);
        ctx.stroke();
        drawMathClean(ctx, '$r = t_k$', cPt.x + rX * 0.54, cPt.y - 12, {
          size: 10.8, color: C.cyanBright, align: 'center', backdrop: true
        });
      }
      ctx.restore();
    }

    // Golden Vertical V-Slice (|x| <= t_k) unifying Act 1/4 with Act 5
    if (pVSlice > 0.02) {
      var sliceZ = 0.96 * hVis;
      var sLeft = proj(-sliceZ, 0, sliceZ);
      var sRight = proj(sliceZ, 0, sliceZ);

      ctx.save();
      ctx.globalAlpha *= pVSlice;
      ctx.fillStyle = 'rgba(247,183,49,0.16)';
      ctx.beginPath();
      ctx.moveTo(orig.x, orig.y);
      ctx.lineTo(sLeft.x, sLeft.y);
      ctx.lineTo(sRight.x, sRight.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = 'rgba(247,183,49,0.55)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(sLeft.x, sLeft.y);
      ctx.lineTo(orig.x, orig.y);
      ctx.lineTo(sRight.x, sRight.y);
      ctx.stroke();
      ctx.restore();

      drawMathClean(ctx, '$|x| \\le t_k$', sLeft.x - 10, sLeft.y - 4, {
        size: 11.2, color: C.goldBright, align: 'right', alpha: pVSlice, backdrop: true
      });
    }

    // Feasible cone-boundary point (x_fut*, x_put*, t_k*)
    if (pSections > 0.65) {
      var ptA = easeOutCubic(seg(pSections, 0.65, 1.0));
      var angP = 2.35; // Quadrant II direction
      var zP = 0.75;
      var pt3 = proj(zP * Math.cos(angP), zP * Math.sin(angP), zP);
      var ptFloor = proj(zP * Math.cos(angP), zP * Math.sin(angP), 0);

      ctx.save();
      ctx.globalAlpha *= ptA;
      ctx.strokeStyle = 'rgba(52,211,153,0.75)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(pt3.x, pt3.y);
      ctx.lineTo(ptFloor.x, ptFloor.y);
      ctx.lineTo(orig.x, orig.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      drawGlowDot(ctx, pt3.x, pt3.y, 4.8, C.emerald, ptA);
      drawMathClean(ctx, '$(x_k^*, t_k^*) \\in \\mathcal{Q}^3$', pt3.x - 16, pt3.y - 18, {
        size: 11.0, color: C.emerald, align: 'right', alpha: ptA, backdrop: true
      });
    }

    drawGlowDot(ctx, orig.x, orig.y, 3.8, C.gold, 1);
    drawMathClean(ctx, '原点尖端 $(0,0,0)$', orig.x, orig.y + 34, {
      size: 11.0, color: C.muted, align: 'center'
    });

    // ---- RIGHT STRUCTURED DEFINITION & HANDOFF COLUMN (x = 424..760) ----
    var rx = 424;

    drawTextClean(ctx, '三维标准二阶锥（Lorentz 锥）', rx, 46, {
      size: 13.4, color: C.gold, align: 'left', weight: '700'
    });
    drawMathClean(ctx, '$\\mathcal{Q}^3 = \\{(x_{k,\\text{fut}}, x_{k,\\text{put}}, t_k) \\in \\mathbb{R}^3 :$', rx, 86, {
      size: 12.0, color: C.ivory, align: 'left'
    });
    drawMathClean(ctx, '$\\sqrt{x_{k,\\text{fut}}^2 + x_{k,\\text{put}}^2} \\le t_k,\\; t_k \\ge 0\\}$', rx + 20, 122, {
      size: 12.6, color: C.cyanBright, align: 'left', weight: 'bold'
    });

    if (pSections > 0.25) {
      var sA = easeOutCubic(seg(pSections, 0.25, 0.85));
      drawMathClean(ctx, '• 水平横截面：半径为 $t_k$ 的闭圆盘', rx, 174, {
        size: 11.6, color: C.cyanBright, align: 'left', alpha: sA
      });
    }
    if (pVSlice > 0.15) {
      var vA = easeOutCubic(seg(pVSlice, 0.15, 0.80));
      drawMathClean(ctx, '• 垂直纵切面：$|x| \\le t_k$ 的 V 形上镜图', rx, 206, {
        size: 11.6, color: C.goldBright, align: 'left', alpha: vA
      });
      drawTextClean(ctx, '• 自对偶闭凸锥：内点法多项式时间全局求解', rx, 238, {
        size: 11.4, color: C.emerald, align: 'left', alpha: vA
      });
    }

    // Closing Bridge Pill to Scene #41 (#w-wasserstein-socp)
    if (pBridge > 0.02) {
      ctx.save();
      ctx.globalAlpha *= pBridge;
      var pillX = rx;
      var pillY = 278;
      var pillW = 336;
      var pillH = 116;
      var pillMid = pillX + pillW * 0.5;

      roundRectPath(ctx, pillX, pillY, pillW, pillH, 16);
      ctx.fillStyle = 'rgba(247,183,49,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(247,183,49,0.36)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      drawTextClean(ctx, '下一步 → 见下一幕（KKT 门控与 SOCP 求解）', pillMid, pillY + 24, {
        size: 11.5, color: C.goldBright, align: 'center', weight: '700'
      });
      drawMathClean(ctx, '$0 \\in g + \\partial(\\rho\\|x\\|_2)$', pillMid, pillY + 58, {
        size: 14.8, color: C.ivory, align: 'center', weight: 'bold'
      });
      drawMathClean(ctx, '判定锁零 / 开仓，并在 $\\mathcal{Q}^3$ 上毫秒级求解', pillMid, pillY + 92, {
        size: 11.4, color: C.cyanBright, align: 'center'
      });
      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-subdiff-cone-concepts'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    return factory(el, {
      title: '次微分集合、对偶范数球与三维二阶锥 (Q^3) 定义',
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        // Uniform 780x440 world fit
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle studio radial vignette
        var bgVig = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.5, 50, WORLD_W * 0.5, WORLD_H * 0.5, 480);
        bgVig.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgVig.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgVig;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Micro-impact shake right on Act 1 kink clash and Act 4 epigraph tight snap
        var pClashShake = seg(p, 0.138, 0.168);
        var pSnapShake = seg(p, 0.774, 0.804);
        var shakeImp = 0;
        if (pClashShake > 0.005 && pClashShake < 0.98) {
          shakeImp = Math.max(shakeImp, Math.pow(1 - pClashShake, 2.0) * 0.45);
        }
        if (pSnapShake > 0.005 && pSnapShake < 0.98) {
          shakeImp = Math.max(shakeImp, Math.pow(1 - pSnapShake, 2.0) * 0.50);
        }
        var shake = (shakeImp > 0.005 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 2.4, freq: 44 })
          : null;

        // Cross-fade envelopes for the 5 Acts
        var a1 = (1 - easeInOutCubic(seg(p, 0.188, 0.210)));
        var a2 = easeOutCubic(seg(p, 0.195, 0.215)) * (1 - easeInOutCubic(seg(p, 0.425, 0.448)));
        var a3 = easeOutCubic(seg(p, 0.435, 0.455)) * (1 - easeInOutCubic(seg(p, 0.625, 0.648)));
        var a4 = easeOutCubic(seg(p, 0.635, 0.655)) * (1 - easeInOutCubic(seg(p, 0.808, 0.830)));
        var a5 = easeOutCubic(seg(p, 0.815, 0.838));

        if (a1 > 0.005) drawAct1(ctx, p, a1);
        if (a2 > 0.005) drawAct2(ctx, p, a2);
        if (a3 > 0.005) drawAct3(ctx, p, a3);
        if (a4 > 0.005) drawAct4(ctx, p, a4);
        if (a5 > 0.005) drawAct5(ctx, p, a5);

        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
