/**
 * Scene 53 (#w-master-socp-objective): 完整两期 DRO-CVaR 目标函数总装配
 * Pure Rigorous 3Blue1Brown Mathematical Choreography (duration: 24.0s, zoom = 1.0,
 * ZERO PPT boxes, ZERO top title bar, ZERO childish metaphors).
 *
 * Strictly grounded in docs/study_guide.md §3.3 L735:
 *   Act 1 (0.00 -> 0.38): Sequential assembly of the 4 convex objective components:
 *     ① 两期尾部风险            [(1-w_{10d})CVaR_5 + w_{10d}CVaR_{10}]
 *     ② 两期线性换手成本        [αc(u_1^+ + u_1^-) + β αc(u_2^+ + u_2^-)]
 *     ③ 强制展期平旧成本        [β_{roll} · 展期项]
 *     ④ Wasserstein-1 鲁棒惩罚  [ρ(t_1 + β t_2)]
 *   Act 2 (0.38 -> 0.62): First-Order KKT Origin Gating Condition at x_t = 0:
 *     Top lane (平静期): ||g||_2 = 0.018 < ρ + αc ≈ 0.0516 => x_t^* = 0 (满足 KKT 原点最优性).
 *     Bottom lane (危机期): ||g||_2 = 0.072 > 0.0516 => x_t^* != 0 (突破 KKT 门控边界激活对冲),
 *       with applyImpactShake + drawImpactFlash + drawVignettePulse on boundary breakthrough.
 *   Act 3 (0.62 -> 1.00): Standard SOCP Constraint Set (s.t.) & Unique Global Optimum:
 *     ① 30% 保证金线性约束  [0.12|x_k^{fut}| + (P_t/S_t)x_k^{put} <= 0.30] -> both vertical boundary walls
 *     ② 二阶锥约束 (SOC)    [||x_k||_2 <= t_k] -> curved convex cone/objective shell
 *     ③ CVaR 线性松弛约束   [z_{k,s} >= L_{k,s} - η_k, z_{k,s} >= 0] -> crimson epigraph floor plane
 *     Trajectory converges to unique global optimum -> x_t^{raw} (616 连续变量 · 608 约束 · 内点法毫秒求解 ✓).
 *
 * Registers: window.SCENE_STUDIO['w-master-socp-objective']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    rail: 'rgba(148,163,184,0.26)',
    axis: 'rgba(148,163,184,0.44)',
    crimson: '#ef5350',
    crimsonBright: '#ff7961',
    blue: '#38bdf8',
    blueBright: '#7dd3fc',
    amber: '#fb923c',
    amberBright: '#fdba74',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#26a69a',
    emeraldBright: '#5eead4',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 440;

  var SUBTITLES = [
    { p0: 0.00, p1: 0.14, text: '总装配第 1 项「两期尾部风险」：对 5 日与 10 日 $95\\%$ $\\text{CVaR}$ 按权重 $w_{10\\text{d}}=0.75$ 加权求和。' },
    { p0: 0.14, p1: 0.27, text: '依次叠加第 2 项「两期线性换手成本」$\\alpha c(u^++u^-)$ 与第 3 项「强制展期平旧成本」$\\beta_{\\text{roll}}\\cdot\\text{展期项}$。' },
    { p0: 0.27, p1: 0.38, text: '加入第 4 项「Wasserstein-1 鲁棒范数惩罚」$\\rho(t_1+\\beta t_2)$：四项严格凸函数线性加总构成唯一主目标。' },
    { p0: 0.38, p1: 0.44, text: '一阶 KKT 门控（平静期）：尾部梯度范数 $\\|g\\|_2=0.018 < \\rho+\\alpha c\\approx 0.0516$，原点 $x_t^*=0$ 满足次微分最优性条件。' },
    { p0: 0.44, p1: 0.62, text: '一阶 KKT 门控（危机期）：尾部梯度放大至 $\\|g\\|_2=0.072 > 0.0516$，突破次微分边界，解移离原点 $x_t^*\\neq 0$ 激活对冲。' },
    { p0: 0.62, p1: 0.82, text: '联立标准 SOCP 约束集合（$\\text{s.t.}$）：$30\\%$ 保证金线性半空间、二阶锥 $\\|x_k\\|_2\\le t_k$ 与 CVaR 线性松弛 $z_{k,s}\\ge L_{k,s}-\\eta_k$。' },
    { p0: 0.82, p1: 1.01, text: '在闭凸可行域内最小化凸目标，内点法毫秒级收敛至唯一全局最优解 $x_t^{\\text{raw}}$（$616$ 连续变量 · $608$ 约束）。' }
  ];

  // Four sequential formal mathematical objective components (Act 1)
  var COMPONENTS = [
    {
      id: 'risk', label: '① 两期尾部风险', x: 102, color: C.crimson, bright: C.crimsonBright,
      t0: 0.02, t1: 0.09,
      expr: '$(1-w_{10\\text{d}})\\text{CVaR}_5+w_{10\\text{d}}\\text{CVaR}_{10}$'
    },
    {
      id: 'fee', label: '② 两期线性换手成本', x: 268, color: C.blue, bright: C.blueBright,
      t0: 0.09, t1: 0.16,
      expr: '$\\alpha c(u_1^++u_1^-)+\\beta\\alpha c(u_2^++u_2^-)$'
    },
    {
      id: 'roll', label: '③ 强制展期平旧成本', x: 438, color: C.amber, bright: C.amberBright,
      t0: 0.16, t1: 0.23,
      expr: '$\\beta_{\\text{roll}}\\cdot\\text{展期项}$'
    },
    {
      id: 'dro', label: '④ 鲁棒范数惩罚', x: 604, color: C.gold, bright: C.goldBright,
      t0: 0.23, t1: 0.30,
      expr: '$\\rho(t_1+\\beta t_2)$'
    }
  ];

  var MINI_LOSSES = [0.18, 0.30, 0.45, 0.62, 0.82, 1.00];

  var SHARDS = [];
  for (var si = 0; si < 12; si++) {
    var ang = (si / 12) * Math.PI * 2 + 0.19 * Math.sin(si * 2.9);
    SHARDS.push({
      vx: Math.cos(ang),
      vy: Math.sin(ang),
      dist: 32 + (si % 4) * 14,
      gold: si % 2 === 0
    });
  }

  // ---------------------------------------------------------------------------
  // Pure Math & Canvas Helpers (Zero-Dependency, Headless Mock Safe)
  // ---------------------------------------------------------------------------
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
    var x = clamp01(t) - 1;
    var c1 = 1.45;
    var c3 = c1 + 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function drawEllipseSafe(ctx, cx, cy, rx, ry, startAng, endAng) {
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, startAng, endAng);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(Math.max(0.5, rx), Math.max(0.5, ry));
    ctx.arc(0, 0, 1, startAng, endAng);
    ctx.restore();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var callOpts = {
      size: o.size || 11.5,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    };
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, callOpts);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]|\\text|\\mathrm/g, ''), x, y, callOpts);
    }
    ctx.restore();
  }

  function measureMathSafe(ctx, expr, size) {
    if (typeof root.measureMath === 'function') {
      var m = root.measureMath(ctx, expr, { size: size });
      if (m && typeof m.width === 'number' && m.width > 0) {
        return {
          w: m.width,
          h: Math.max(size + 4, (m.ascent || size * 0.78) + (m.descent || size * 0.24))
        };
      }
    }
    ctx.save();
    ctx.font = '600 ' + size + 'px ' + MONO;
    var clean = String(expr)
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\(alpha|beta|rho|eta|nabla|cdot|odot|le|ge|in|to|pm|neq|Rightarrow)/g, 'a')
      .replace(/[$\\{}^_]/g, '');
    var w = ctx.measureText(clean).width;
    ctx.restore();
    return { w: Math.max(10, w), h: size + 4 };
  }

  function drawGlowAura(ctx, cx, cy, r, color, alpha) {
    if (alpha <= 0.01 || r <= 0.5 || typeof ctx.createRadialGradient !== 'function') return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    var g = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(11,15,25,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 7.5, len * 0.45);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * (hl * 0.65), y2 - uy * (hl * 0.65));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * ux + hl * 0.44 * uy, y2 - hl * uy - hl * 0.44 * ux);
    ctx.lineTo(x2 - hl * ux - hl * 0.44 * uy, y2 - hl * uy + hl * 0.44 * ux);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawUnderlineFlare(ctx, cx, yLine, halfSpan, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan, yLine);
    ctx.lineTo(cx + halfSpan, yLine);
    ctx.stroke();

    ctx.strokeStyle = C.ivory;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan * 0.5, yLine);
    ctx.lineTo(cx + halfSpan * 0.5, yLine);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 1: Four Formal Mathematical Objective Glyphs (Zero Bordered Cards)
  // ---------------------------------------------------------------------------
  function drawComponentGlyph(ctx, id, cx, cy, t, boost) {
    ctx.save();
    ctx.translate(cx, cy);

    if (id === 'risk') {
      drawGlowAura(ctx, 0, 0, 38, C.crimson, 0.18 + 0.18 * boost);
      var baseY = 20;
      var plotH = 38;
      var startX = -24;
      var etaY = baseY - 0.60 * plotH;
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(startX - 3, baseY);
      ctx.lineTo(startX + 48, baseY);
      ctx.stroke();
      for (var i = 0; i < MINI_LOSSES.length; i++) {
        var h = MINI_LOSSES[i] * plotH;
        var bx = startX + i * 7.8;
        var by = baseY - h;
        var isTail = by < etaY;
        ctx.fillStyle = 'rgba(100,116,139,0.50)';
        ctx.fillRect(bx, isTail ? etaY : by, 5.2, baseY - (isTail ? etaY : by));
        if (isTail) {
          ctx.fillStyle = C.crimson;
          ctx.fillRect(bx, by, 5.2, etaY - by);
        }
      }
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(startX - 5, etaY);
      ctx.lineTo(startX + 50, etaY);
      ctx.stroke();
    } else if (id === 'fee') {
      drawGlowAura(ctx, 0, 0, 38, C.blue, 0.18 + 0.18 * boost);
      var R = 21 * (1 + 0.04 * Math.sin(t * 2.4));
      ctx.fillStyle = 'rgba(56,189,248,0.16)';
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(0, -R);
      ctx.lineTo(R, 0);
      ctx.lineTo(0, R);
      ctx.lineTo(-R, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawArrow(ctx, -10, 5, 4, 5, C.emeraldBright, 1.8, 5);
      drawArrow(ctx, 4, 5, 4, -10, C.crimsonBright, 1.8, 5);
    } else if (id === 'roll') {
      drawGlowAura(ctx, 0, 0, 38, C.amber, 0.18 + 0.18 * boost);
      var rBase = 20;
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-28, rBase);
      ctx.lineTo(28, rBase);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56,189,248,0.46)';
      ctx.fillRect(-23, rBase - 22, 12, 22);
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, rBase);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251,146,60,0.48)';
      ctx.fillRect(11, rBase - 19, 12, 19);
      ctx.strokeStyle = C.amberBright;
      ctx.lineWidth = 1.4;
      setDashSafe(ctx, [3, 2]);
      ctx.beginPath();
      ctx.moveTo(-16, -4);
      ctx.quadraticCurveTo(0, -24, 17, -2);
      ctx.stroke();
      setDashSafe(ctx, []);
    } else {
      drawGlowAura(ctx, 0, 0, 38, C.gold, 0.20 + 0.18 * boost);
      var rX = 20;
      var rY = 6.8;
      var topY = -14;
      var apexY = 21;
      ctx.fillStyle = 'rgba(247,183,49,0.22)';
      ctx.beginPath();
      ctx.moveTo(-rX, topY);
      ctx.lineTo(0, apexY);
      ctx.lineTo(rX, topY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-rX, topY);
      ctx.lineTo(0, apexY);
      ctx.lineTo(rX, topY);
      ctx.stroke();
      ctx.beginPath();
      drawEllipseSafe(ctx, 0, topY, rX, rY, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = C.ivory;
      ctx.beginPath();
      ctx.arc(0, apexY, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Master Equation Dynamic Horizontal Layout (Guaranteed Zero Overflow/Overlap)
  // ---------------------------------------------------------------------------
  function computeMasterRailLayout(ctx, railY) {
    var baseSize = 12.0;
    var minExpr = '$\\min$';
    var plusExpr = '$+$';

    function measureAll(sz) {
      var minM = measureMathSafe(ctx, minExpr, sz + 0.6);
      var plusM = measureMathSafe(ctx, plusExpr, sz);
      var gap = sz * 0.44;
      var items = [];
      var total = minM.w + gap * 1.1;
      for (var i = 0; i < COMPONENTS.length; i++) {
        var tm = measureMathSafe(ctx, COMPONENTS[i].expr, sz);
        items.push({ comp: COMPONENTS[i], w: tm.w, h: tm.h });
        total += tm.w;
        if (i < COMPONENTS.length - 1) total += plusM.w + gap * 1.15;
      }
      return { sz: sz, minW: minM.w, plusW: plusM.w, gap: gap, items: items, total: total };
    }

    var lay = measureAll(baseSize);
    if (lay.total > 630) {
      lay = measureAll(Math.max(9.4, baseSize * (630 / lay.total)));
    }

    var startX = Math.min((WORLD_W - lay.total) * 0.5, 650 - lay.total);
    var curX = startX;
    var minCx = curX + lay.minW * 0.5;
    curX += lay.minW + lay.gap * 1.1;

    var slots = [];
    var plusXs = [];
    for (var j = 0; j < lay.items.length; j++) {
      var it = lay.items[j];
      slots.push({
        comp: it.comp,
        xL: curX,
        xR: curX + it.w,
        cx: curX + it.w * 0.5,
        y: railY,
        w: it.w
      });
      curX += it.w;
      if (j < lay.items.length - 1) {
        plusXs.push(curX + lay.gap * 0.58 + lay.plusW * 0.5);
        curX += lay.plusW + lay.gap * 1.15;
      }
    }

    return {
      sz: lay.sz,
      startX: startX,
      endX: startX + lay.total,
      minCx: minCx,
      slots: slots,
      plusXs: plusXs
    };
  }

  // ---------------------------------------------------------------------------
  // Act 1 Renderer: 4-Component Convex Objective Assembly
  // ---------------------------------------------------------------------------
  function drawAct1ObjectiveAssembly(ctx, p, t, layout, alpha) {
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha *= alpha;

    var trayY = 204;
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(36, trayY);
    ctx.lineTo(672, trayY);
    ctx.stroke();

    for (var i = 0; i < COMPONENTS.length; i++) {
      var c = COMPONENTS[i];
      var sl = layout.slots[i];
      var dropU = seg(p, c.t0, c.t1);
      var easeDrop = easeOutBack(dropU);

      var restY = 148;
      var curY = dropU <= 0 ? (68 + Math.sin(t * 2.2 + i) * 2.5) : lerp(68, restY, easeDrop);
      var blockA = dropU <= 0 ? 0.34 : clamp01(dropU * 2.2);
      var boost = (dropU > 0.1 && dropU < 1) ? 1.0 : 0.2;

      ctx.save();
      ctx.globalAlpha *= blockA;

      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(c.x - 42, curY - 40);
      ctx.lineTo(c.x + 42, curY - 40);
      ctx.stroke();

      drawComponentGlyph(ctx, c.id, c.x, curY - 6, t, boost);

      drawTag(ctx, c.label, c.x, curY + 36, {
        size: 10.6, color: c.bright, weight: '700'
      });
      ctx.restore();

      if (dropU > 0.65) {
        var beamU = clamp01((dropU - 0.65) / 0.35);
        ctx.save();
        ctx.strokeStyle = c.color;
        ctx.globalAlpha *= 0.45 * beamU;
        ctx.lineWidth = 1.5;
        setDashSafe(ctx, [3, 3]);
        ctx.beginPath();
        ctx.moveTo(c.x, trayY + 2);
        var midY = lerp(trayY + 2, sl.y - 20, 0.5);
        ctx.bezierCurveTo(c.x, midY, sl.cx, midY, sl.cx, lerp(trayY + 2, sl.y - 20, beamU));
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();
      }

      if (i < COMPONENTS.length - 1) {
        var nextDrop = seg(p, COMPONENTS[i + 1].t0 + 0.02, COMPONENTS[i + 1].t1);
        if (nextDrop > 0.05) {
          drawTag(ctx, '+', (c.x + COMPONENTS[i + 1].x) * 0.5, restY - 4, {
            size: 14, color: C.slate, alpha: nextDrop * 0.85
          });
        }
      }
    }

    var sumU = easeOutCubic(seg(p, 0.29, 0.34));
    if (sumU > 0.01) {
      var bracketY = layout.slots[0].y + 30;
      ctx.save();
      ctx.strokeStyle = 'rgba(247,183,49,' + (0.65 * sumU).toFixed(2) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(layout.startX + 18, bracketY);
      ctx.lineTo(layout.startX + 18, bracketY + 7);
      ctx.lineTo(layout.endX - 18, bracketY + 7);
      ctx.lineTo(layout.endX - 18, bracketY);
      ctx.moveTo((layout.startX + layout.endX) * 0.5, bracketY + 7);
      ctx.lineTo((layout.startX + layout.endX) * 0.5, bracketY + 15);
      ctx.stroke();
      ctx.restore();

      drawTag(ctx, '四项严格凸函数线性加总 · 联合最小化', (layout.startX + layout.endX) * 0.5, bracketY + 32, {
        size: 13.5, color: C.goldBright, alpha: sumU, weight: '700'
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 2: First-Order KKT Origin Gating Condition (Vector-Norm vs Subdifferential Threshold)
  // ---------------------------------------------------------------------------
  function drawSubdiffDeadzone(ctx, originX, y, halfW, breachFrac, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;

    // Translucent golden subdifferential interval [-(\rho+\alpha c), +(\rho+\alpha c)]
    ctx.fillStyle = breachFrac > 0.15 ? 'rgba(247,183,49,0.09)' : 'rgba(247,183,49,0.16)';
    ctx.fillRect(originX - halfW, y - 13, halfW * 2, 26);

    // Subtle geometric diagonal hatching inside the KKT origin-lock band
    ctx.strokeStyle = 'rgba(247,183,49,0.22)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (var hx = originX - halfW + 8; hx <= originX + halfW; hx += 12) {
      ctx.moveTo(hx, y - 13);
      ctx.lineTo(hx - 10, y + 13);
    }
    ctx.stroke();

    // Right threshold post (+0.0516)
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(originX + halfW, y - 18);
    ctx.lineTo(originX + halfW, y + 18);
    ctx.stroke();

    // Left threshold post (-0.0516): intact when locked, splits apart when breached by ||g||_2!
    var splitGap = breachFrac * 24;
    var splitTilt = breachFrac * 0.38;
    ctx.strokeStyle = breachFrac > 0.15 ? C.crimsonBright : C.gold;
    ctx.lineWidth = 2.4;

    ctx.save();
    ctx.translate(originX - halfW, y - 9 - splitGap);
    ctx.rotate(-splitTilt);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(originX - halfW, y + 9 + splitGap);
    ctx.rotate(splitTilt);
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();

    // Origin tick x_t = 0
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(originX, y - 16);
    ctx.lineTo(originX, y + 16);
    ctx.stroke();

    ctx.restore();
  }

  function drawAct2KKTGating(ctx, p, t, alpha) {
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha *= alpha;

    var originX = 376;
    var axisL = 112;
    var axisR = 640;
    // Scale: 0.0516 maps to ~113.5px half-width -> 2200 px per unit (α=10, c≈1.15e-4 => αc≈0.0012)
    var threshVal = 0.0516;
    var pxPerUnit = 2200;
    var threshHalfW = threshVal * pxPerUnit; // ~113.5px

    // -------------------------------------------------------------------------
    // UPPER LANE: 平静期 (||g||_2 = 0.018 < 0.0516 => x_t^* = 0)
    // -------------------------------------------------------------------------
    var calmIn = easeOutCubic(seg(p, 0.38, 0.415));
    var calmY = 166;
    var calmDim = p > 0.44 ? lerp(1.0, 0.80, easeOutCubic(seg(p, 0.44, 0.48))) : 1.0;

    if (calmIn > 0.01) {
      ctx.save();
      ctx.globalAlpha *= calmIn * calmDim;

      drawTag(ctx, '平静期', 56, calmY, { size: 12.5, color: C.emeraldBright, align: 'center' });

      // Clean horizontal vector axis
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(axisL, calmY);
      ctx.lineTo(axisR, calmY);
      ctx.stroke();

      drawSubdiffDeadzone(ctx, originX, calmY, threshHalfW, 0, 1.0);

      // Short crimson negative-gradient vector g (0.018 * 2200 = 39.6px, strictly inside 113.5px band!)
      var gCalmPx = 0.018 * pxPerUnit;
      var microOsc = Math.sin(t * 7.0) * 1.5;
      drawArrow(ctx, originX - 13, calmY, originX - 13 - gCalmPx + microOsc, calmY, C.crimsonBright, 2.8, 8);

      // Origin point x_t = 0 locked inside KKT subdifferential interval
      drawGlowAura(ctx, originX, calmY, 20, C.gold, 0.30);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(originX, calmY, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawMathSafe(ctx, '$x_t$', originX, calmY, { size: 11.2, color: C.ivory, align: 'center' });

      // Crisp mathematical labels strictly clear of axis & thresholds
      drawMathSafe(ctx, '$\\|g\\|_2 = 0.018$', 318, calmY - 34, { size: 11.2, color: C.crimsonBright, align: 'center' });
      drawMathSafe(ctx, '$\\rho + \\alpha c \\approx 0.0516$', 510, calmY - 34, { size: 11.2, color: C.goldBright, align: 'center' });

      var calmVerdictA = easeOutCubic(seg(p, 0.40, 0.435));
      drawMathSafe(ctx, '$\\|g\\|_2 < \\rho + \\alpha c \\Rightarrow x_t^* = 0$', 312, calmY + 40, {
        size: 11.6, color: C.emeraldBright, align: 'center', alpha: calmVerdictA
      });
      drawTag(ctx, '（满足 KKT 原点最优性）', 430, calmY + 40, {
        size: 10.8, color: C.text, align: 'left', alpha: calmVerdictA * 0.92
      });

      ctx.restore();
    }

    // Subtle open horizontal divider
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    setDashSafe(ctx, [4, 6]);
    ctx.beginPath();
    ctx.moveTo(40, 232);
    ctx.lineTo(680, 232);
    ctx.stroke();
    setDashSafe(ctx, []);

    // -------------------------------------------------------------------------
    // LOWER LANE: 危机期 (||g||_2 grows 0.018 -> 0.072, pierces 0.0516 by p=0.440!)
    // Readout strictly synced with live arrow length -> ZERO visual contradiction!
    // -------------------------------------------------------------------------
    var crisisIn = easeOutCubic(seg(p, 0.41, 0.435));
    var crisisY = 324;

    if (crisisIn > 0.01) {
      var growU = easeInOutCubic(seg(p, 0.415, 0.456));
      var gCur = lerp(0.018, 0.072, growU);
      var gPx = gCur * pxPerUnit; // grows 39.6px -> 158.4px (pierces 113.5px wall strictly when gCur > 0.0516!)
      var breached = gCur > threshVal;
      var snapU = seg(p, 0.440, 0.505);
      var breakout = easeOutCubic(snapU);
      var flashU = seg(p, 0.442, 0.505);

      var threshLeftX = originX - threshHalfW; // ~262.5
      var puckX = originX - Math.pow(breakout, 1.05) * 144;

      ctx.save();
      ctx.globalAlpha *= crisisIn;

      drawTag(ctx, '危机期', 56, crisisY, { size: 12.5, color: C.crimsonBright, align: 'center' });

      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(axisL, crisisY);
      ctx.lineTo(axisR, crisisY);
      ctx.stroke();

      drawSubdiffDeadzone(ctx, originX, crisisY, threshHalfW, breakout, 1.0);

      // Growing crimson gradient vector g piercing cleanly past the -0.0516 threshold!
      var tipX = Math.max(axisL + 10, originX - 13 - gPx);
      drawGlowAura(ctx, tipX, crisisY, 22, C.crimson, 0.35 + 0.25 * breakout);
      drawArrow(ctx, originX - 13, crisisY, tipX, crisisY, C.crimsonBright, 3.4, 10);

      // Displacement trajectory wake from origin -> x_t^* != 0
      if (breakout > 0.04) {
        ctx.save();
        var tg = typeof ctx.createLinearGradient === 'function'
          ? ctx.createLinearGradient(puckX, crisisY, originX, crisisY)
          : C.crimsonBright;
        if (typeof tg !== 'string') {
          tg.addColorStop(0, 'rgba(255,121,97,0.72)');
          tg.addColorStop(1, 'rgba(239,83,80,0)');
        }
        ctx.strokeStyle = tg;
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(puckX + 10, crisisY);
        ctx.lineTo(originX, crisisY);
        ctx.stroke();
        ctx.restore();
      }

      // One-shot boundary-breach shockwave + drawImpactFlash right at the -0.0516 threshold!
      if (flashU > 0.005 && flashU < 0.995) {
        var sEase = easeOutCubic(flashU);
        var fade = Math.sin(flashU * Math.PI);
        ctx.save();
        ctx.strokeStyle = C.goldBright;
        ctx.globalAlpha *= fade * 0.90;
        ctx.lineWidth = lerp(3.0, 0.8, sEase);
        ctx.beginPath();
        ctx.arc(threshLeftX, crisisY, lerp(14, 72, sEase), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, threshLeftX, crisisY, 48, flashU, { color: C.crimsonBright, sparks: 10 });
        }

        for (var k = 0; k < SHARDS.length; k++) {
          var sh = SHARDS[k];
          ctx.save();
          ctx.globalAlpha *= (1 - flashU);
          ctx.fillStyle = sh.gold ? C.goldBright : C.crimsonBright;
          ctx.beginPath();
          ctx.arc(threshLeftX + sh.vx * sh.dist * sEase, crisisY + sh.vy * sh.dist * sEase, lerp(2.5, 0.8, sEase), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Displaced solution orb x_t
      drawGlowAura(ctx, puckX, crisisY, 26, C.crimsonBright, 0.42);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = C.crimsonBright;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(puckX, crisisY, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawMathSafe(ctx, '$x_t$', puckX, crisisY, { size: 11.5, color: C.ivory, align: 'center' });

      // Live readout strictly synced with arrow length — '> 0.0516' & 'x_t^* != 0' appear ONLY after piercing!
      var gStr = breached ? ('$\\|g\\|_2 = ' + gCur.toFixed(3) + ' > 0.0516$') : ('$\\|g\\|_2 = ' + gCur.toFixed(3) + '$');
      drawMathSafe(ctx, gStr, 212, 268, { size: 11.5, color: C.crimsonBright, align: 'center' });
      if (breached && snapU > 0.05) {
        var bA = clamp01((snapU - 0.05) * 4.5);
        drawTag(ctx, '突破 KKT 门控边界', 514, 268, { size: 11.2, color: C.goldBright, align: 'center', alpha: bA });
        drawMathSafe(ctx, '$\\|g\\|_2 > \\rho + \\alpha c \\Rightarrow x_t^* \\neq 0$', 312, 394, {
          size: 11.6, color: C.crimsonBright, align: 'center', alpha: bA
        });
        drawTag(ctx, '（激活衍生品对冲）', 434, 394, {
          size: 10.8, color: C.text, align: 'left', alpha: bA * 0.94
        });
      }

      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 3: Standard SOCP Constraints (s.t.) -> 1:1 Geometry Mapping -> x_t^{raw}
  // ---------------------------------------------------------------------------
  function drawMiniConstraintGlyph(ctx, kind, cx, cy, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (kind === 'margin') {
      ctx.fillStyle = 'rgba(251,146,60,0.20)';
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 7);
      ctx.lineTo(cx + 7, cy + 7);
      ctx.lineTo(cx + 7, cy - 7);
      ctx.lineTo(cx - 1, cy - 7);
      ctx.lineTo(cx - 7, cy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'cone') {
      ctx.fillStyle = 'rgba(247,183,49,0.22)';
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = C.crimsonBright;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 6);
      ctx.lineTo(cx - 1, cy + 6);
      ctx.lineTo(cx + 7, cy - 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAct3SOCPConstraintsAndOptimum(ctx, p, t) {
    var actU = seg(p, 0.62, 1.00);
    if (actU <= 0.005) return;

    var appearU = easeOutCubic(seg(p, 0.62, 0.66));
    var w1U = easeOutCubic(seg(p, 0.63, 0.67));
    var w2U = easeOutCubic(seg(p, 0.65, 0.69));
    var w3U = easeOutCubic(seg(p, 0.69, 0.75));
    var bowlU = easeOutCubic(seg(p, 0.65, 0.72));
    var rollU = seg(p, 0.75, 0.87);
    var lockFlashU = seg(p, 0.85, 0.93);
    var outU = easeOutBack(seg(p, 0.84, 0.93));

    ctx.save();

    // -------------------------------------------------------------------------
    // LEFT COLUMN: Formal s.t. Standard SOCP Constraints (Uniformly bright >= 0.94)
    // -------------------------------------------------------------------------
    drawMathSafe(ctx, '$\\text{s.t.}$', 44, 112, { size: 13.5, color: C.goldBright, align: 'left', alpha: appearU });
    drawTag(ctx, '标准 SOCP 约束集合', 78, 112, { size: 11.8, color: C.goldBright, align: 'left', alpha: appearU });
    ctx.strokeStyle = 'rgba(247,183,49,' + (0.50 * appearU).toFixed(2) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(36, 130);
    ctx.lineTo(36, lerp(130, 326, appearU));
    ctx.stroke();

    // ① 30% 保证金线性约束
    drawMiniConstraintGlyph(ctx, 'margin', 56, 162, w1U);
    drawTag(ctx, '① 30% 保证金线性约束', 74, 152, { size: 11.6, color: C.amberBright, align: 'left', alpha: w1U });
    drawMathSafe(ctx, '$0.12\\,|x_k^{\\text{fut}}| + \\frac{P_t}{S_t}\\,x_k^{\\text{put}} \\le 0.30$', 74, 176, {
      size: 10.4, color: C.text, align: 'left', alpha: w1U * 0.94
    });

    // ② 二阶锥约束 (SOC)
    drawMiniConstraintGlyph(ctx, 'cone', 56, 232, w2U);
    drawTag(ctx, '② 二阶锥约束 (SOC)', 74, 222, { size: 11.6, color: C.goldBright, align: 'left', alpha: w2U });
    drawMathSafe(ctx, '$\\|x_k\\|_2 \\le t_k$', 74, 244, {
      size: 11.0, color: C.text, align: 'left', alpha: w2U * 0.94
    });

    // ③ CVaR 线性松弛约束
    if (w3U > 0.01) {
      drawMiniConstraintGlyph(ctx, 'hinge', 56, 300, w3U);
      drawTag(ctx, '③ CVaR 线性松弛约束', 74, 290, { size: 11.6, color: C.crimsonBright, align: 'left', alpha: w3U });
      drawMathSafe(ctx, '$z_{k,s} \\ge L_{k,s} - \\eta_k,\\; z_{k,s} \\ge 0$', 74, 312, {
        size: 10.4, color: C.text, align: 'left', alpha: w3U * 0.94
      });
    }

    // -------------------------------------------------------------------------
    // CENTER HERO: Strict 1:1 Geometry Mapping
    //   ① = BOTH left & right amber vertical linear margin half-spaces
    //   ② = Glowing curved golden-emerald SOCP cone/convex shell
    //   ③ = Crimson horizontal epigraph lower-bound plane
    // -------------------------------------------------------------------------
    var bowlCx = 428;
    var bowlBotY = 304;
    var bowlHalfW = 90;
    var bowlH = 128;
    var bowlRimY = bowlBotY - bowlH; // 176

    function bowlYAt(u) {
      return bowlBotY - bowlH * u * u;
    }

    // ① Both Symmetric Vertical Amber Margin Boundary Walls
    if (w1U > 0.01) {
      var lxWall = lerp(bowlCx - bowlHalfW - 32, bowlCx - bowlHalfW - 10, w1U);
      var rxWall = lerp(bowlCx + bowlHalfW + 32, bowlCx + bowlHalfW + 10, w1U);
      ctx.save();
      ctx.globalAlpha *= w1U;
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 2.4;
      setDashSafe(ctx, [5, 4]);
      ctx.beginPath();
      ctx.moveTo(lxWall, bowlRimY - 12);
      ctx.lineTo(lxWall, bowlBotY + 12);
      ctx.moveTo(rxWall, bowlRimY - 12);
      ctx.lineTo(rxWall, bowlBotY + 12);
      ctx.stroke();
      setDashSafe(ctx, []);
      drawTag(ctx, '①', lxWall, bowlRimY - 22, { size: 10.8, color: C.amberBright });
      drawTag(ctx, '①', rxWall, bowlRimY - 22, { size: 10.8, color: C.amberBright });
      ctx.restore();
    }

    // ③ Bottom Crimson Epigraph Floor Plane (z_{k,s} >= 0)
    if (w3U > 0.01) {
      var byWall = lerp(bowlBotY + 40, bowlBotY + 16, w3U);
      ctx.save();
      ctx.globalAlpha *= w3U;
      ctx.strokeStyle = C.crimson;
      ctx.lineWidth = 2.3;
      setDashSafe(ctx, [5, 4]);
      ctx.beginPath();
      ctx.moveTo(bowlCx - bowlHalfW - 14, byWall);
      ctx.lineTo(bowlCx + bowlHalfW + 14, byWall);
      ctx.stroke();
      setDashSafe(ctx, []);
      drawTag(ctx, '③', bowlCx + bowlHalfW + 24, byWall, { size: 10.8, color: C.crimsonBright });
      ctx.restore();
    }

    // ② Curved Convex Feasible Cone Shell (SOCP Epigraph)
    if (bowlU > 0.01) {
      ctx.save();
      ctx.globalAlpha *= bowlU;

      var bowlGrad = typeof ctx.createLinearGradient === 'function'
        ? ctx.createLinearGradient(bowlCx, bowlRimY, bowlCx, bowlBotY)
        : 'rgba(247,183,49,0.14)';
      if (typeof bowlGrad !== 'string') {
        bowlGrad.addColorStop(0, 'rgba(56,189,248,0.06)');
        bowlGrad.addColorStop(0.55, 'rgba(38,166,154,0.14)');
        bowlGrad.addColorStop(1, 'rgba(247,183,49,0.24)');
      }
      ctx.fillStyle = bowlGrad;
      ctx.beginPath();
      for (var bi = -24; bi <= 24; bi++) {
        var bu = bi / 24;
        var bx = bowlCx + bu * bowlHalfW;
        var by = bowlYAt(bu);
        if (bi === -24) ctx.moveTo(bx, by);
        else ctx.lineTo(bx, by);
      }
      ctx.closePath();
      ctx.fill();

      // Circular SOC cross-section ring ||x_k||_2 <= t_k
      var midBowlY = bowlYAt(0.62);
      ctx.strokeStyle = 'rgba(247,183,49,0.38)';
      ctx.lineWidth = 1.2;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      drawEllipseSafe(ctx, bowlCx, midBowlY, bowlHalfW * 0.62, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      setDashSafe(ctx, []);

      ctx.strokeStyle = 'rgba(247,183,49,0.28)';
      ctx.lineWidth = 7.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var bi2 = -24; bi2 <= 24; bi2++) {
        var bu2 = bi2 / 24;
        var bx2 = bowlCx + bu2 * bowlHalfW;
        var by2 = bowlYAt(bu2);
        if (bi2 === -24) ctx.moveTo(bx2, by2);
        else ctx.lineTo(bx2, by2);
      }
      ctx.stroke();

      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(253,230,138,0.40)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      drawEllipseSafe(ctx, bowlCx, bowlRimY, bowlHalfW, 10, 0, Math.PI * 2);
      ctx.stroke();

      drawTag(ctx, '凸可行域与目标曲面', bowlCx, bowlRimY - 22, { size: 11.2, color: C.emeraldBright });

      // Explicit ② callout pointing directly onto the curved SOC shell (above output stream)
      if (w2U > 0.05) {
        var shellPtX = bowlCx + bowlHalfW * 0.84;
        var shellPtY = bowlYAt(0.84);
        var tag2X = bowlCx + bowlHalfW + 30;
        var tag2Y = shellPtY - 10;
        ctx.strokeStyle = C.goldBright;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(shellPtX + 2, shellPtY);
        ctx.lineTo(tag2X - 10, tag2Y);
        ctx.stroke();
        ctx.fillStyle = C.goldBright;
        ctx.beginPath();
        ctx.arc(shellPtX, shellPtY, 2.8, 0, Math.PI * 2);
        ctx.fill();
        drawTag(ctx, '②', tag2X, tag2Y, { size: 11, color: C.goldBright });
      }
      ctx.restore();
    }

    // Optimization Trajectory Converging to Unique Global Optimum
    if (rollU > 0.005) {
      var uCur = rollU >= 0.85 ? 0 : (-0.82 * Math.exp(-4.6 * rollU) * Math.cos(5.4 * rollU));
      var mx = bowlCx + uCur * bowlHalfW;
      var my = bowlYAt(uCur) - 8;

      ctx.save();
      ctx.strokeStyle = C.goldBright;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var ts = 0; ts <= 16; ts++) {
        var su = Math.max(0, rollU - (1 - ts / 16) * 0.22);
        var tu = su >= 0.85 ? 0 : (-0.82 * Math.exp(-4.6 * su) * Math.cos(5.4 * su));
        var tx = bowlCx + tu * bowlHalfW;
        var ty = bowlYAt(tu) - 8;
        if (ts === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.restore();

      if (lockFlashU > 0.01 && lockFlashU < 0.99 && typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, bowlCx, bowlBotY - 8, 44, lockFlashU, { color: C.goldBright, sparks: 8 });
      }

      drawGlowAura(ctx, mx, my, 22, C.goldBright, 0.58);
      ctx.fillStyle = C.ivory;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(mx, my, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (rollU >= 0.72) {
        var botA = clamp01((rollU - 0.72) / 0.16);
        drawTag(ctx, '唯一全局最优', bowlCx, bowlBotY + 38, { size: 11, color: C.goldBright, alpha: botA });
      }
    }

    // -------------------------------------------------------------------------
    // RIGHT OUTPUT: Unique Global Optimum Orb x_t^{raw}
    // -------------------------------------------------------------------------
    var outA = clamp01(outU);
    if (outA > 0.01) {
      var orbX = 642;
      var orbY = 238;
      var orbR = 28 * lerp(0.55, 1.0, outA);

      ctx.save();
      var p0 = { x: bowlCx + 10, y: bowlBotY - 8 };
      var p1 = { x: 542, y: bowlBotY - 8 };
      var p2 = { x: 558, y: orbY };
      var p3 = { x: orbX - orbR - 4, y: orbY };

      ctx.strokeStyle = 'rgba(94,234,212,0.34)';
      ctx.lineWidth = 6.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();

      ctx.strokeStyle = C.emeraldBright;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawArrow(ctx, p3.x - 10, orbY, p3.x + 2, orbY, C.emeraldBright, 2.2, 7.5);
      ctx.restore();

      var ejectFlashU = seg(p, 0.88, 0.96);
      if (ejectFlashU > 0.01 && ejectFlashU < 0.99 && typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, orbX, orbY, 44, ejectFlashU, { color: C.emeraldBright, sparks: 8 });
      }

      drawGlowAura(ctx, orbX, orbY, orbR * 2.1, C.emerald, 0.48 * outA);
      drawGlowAura(ctx, orbX, orbY, orbR * 1.25, C.gold, 0.25 * outA);

      ctx.save();
      ctx.globalAlpha *= outA;
      ctx.fillStyle = 'rgba(15,23,42,0.92)';
      ctx.strokeStyle = C.emeraldBright;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawMathSafe(ctx, '$x_t^{\\text{raw}}$', orbX, orbY, { size: 15, color: C.ivory, align: 'center', alpha: outA });
      drawTag(ctx, '最优原始权重', orbX, orbY + 42, { size: 11, color: C.emeraldBright, align: 'center', alpha: outA });
    }

    // -------------------------------------------------------------------------
    // SUBTLE BOTTOM SOLVER SPECIFICATION (No bordered card, no striped matrix)
    // -------------------------------------------------------------------------
    var footA = easeOutCubic(seg(p, 0.82, 0.90));
    if (footA > 0.01) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,' + (0.18 * footA).toFixed(2) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(140, 384);
      ctx.lineTo(580, 384);
      ctx.stroke();
      ctx.restore();

      drawTag(ctx, '616 连续变量 · 608 约束 · 内点法毫秒求解 ✓', WORLD_W * 0.5, 404, {
        size: 11.5, color: C.goldBright, align: 'center', alpha: footA * 0.92
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-master-socp-objective'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    return root.createStudioStage(el, {
      title: '完整两期 DRO-CVaR 目标函数总装配',
      height: WORLD_H,
      duration: 24.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        // Uniform zoom = 1.0 fit inside viewport (zero pan clipping)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Micro camera shake right at Act 2 KKT boundary breakthrough peak
        var breachShakeU = seg(p, 0.444, 0.500);
        var shakeImpulse = (breachShakeU > 0 && breachShakeU < 1) ? Math.sin(breachShakeU * Math.PI) : 0;
        var shakeHandle = (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 3.4, freq: 46 })
          : null;

        // =====================================================================
        // MASTER OBJECTIVE RAIL (Starts at y=306 in Act 1 -> Glides up to y=52)
        // =====================================================================
        var ascendU = easeInOutCubic(seg(p, 0.36, 0.42));
        var railY = lerp(306, 52, ascendU);
        var layout = computeMasterRailLayout(ctx, railY);

        var focusY = p < 0.38 ? 200 : (p < 0.62 ? 245 : 250);
        drawGlowAura(ctx, WORLD_W * 0.5, focusY, 270, C.gold, 0.042);

        ctx.save();
        var railGrad = typeof ctx.createLinearGradient === 'function'
          ? ctx.createLinearGradient(24, railY, WORLD_W - 24, railY)
          : C.rail;
        if (typeof railGrad !== 'string') {
          railGrad.addColorStop(0, 'rgba(148,163,184,0.03)');
          railGrad.addColorStop(0.12, 'rgba(148,163,184,0.26)');
          railGrad.addColorStop(0.88, 'rgba(148,163,184,0.26)');
          railGrad.addColorStop(1, 'rgba(148,163,184,0.03)');
        }
        ctx.strokeStyle = railGrad;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(24, railY + 17);
        ctx.lineTo(WORLD_W - 24, railY + 17);
        ctx.stroke();
        ctx.restore();

        var eqDim = p < 0.38 ? 1.0 : 0.80;

        drawMathSafe(ctx, '$\\min$', layout.minCx, railY, {
          size: layout.sz + 0.6,
          color: C.ivory,
          align: 'center',
          alpha: eqDim * lerp(0.45, 1.0, easeOutCubic(seg(p, 0.02, 0.09)))
        });

        for (var i = 0; i < layout.slots.length; i++) {
          var sl = layout.slots[i];
          var c = sl.comp;
          var litU = seg(p, c.t1 - 0.02, c.t1 + 0.03);

          if (litU <= 0.01) {
            ctx.save();
            ctx.strokeStyle = c.color;
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(sl.xL + 4, railY + 17);
            ctx.lineTo(sl.xR - 4, railY + 17);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          } else {
            var termA = clamp01(litU * 1.4) * eqDim;
            drawGlowAura(ctx, sl.cx, railY, sl.w * 0.45, c.color, 0.10 * termA);
            drawMathSafe(ctx, c.expr, sl.cx, railY, {
              size: layout.sz,
              color: c.bright,
              align: 'center',
              alpha: termA
            });

            ctx.save();
            ctx.strokeStyle = c.color;
            ctx.globalAlpha = 0.88 * termA;
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.moveTo(sl.xL + 2, railY + 17);
            ctx.lineTo(sl.xR - 2, railY + 17);
            ctx.stroke();
            ctx.restore();

            var flareAge = seg(p, c.t1 - 0.01, c.t1 + 0.045);
            if (flareAge > 0 && flareAge < 1) {
              drawUnderlineFlare(ctx, sl.cx, railY + 17, lerp(10, sl.w * 0.46, easeOutCubic(flareAge)), c.bright, Math.sin(flareAge * Math.PI));
            }
          }

          if (i < layout.plusXs.length) {
            var nextComp = layout.slots[i + 1].comp;
            var plusA = easeOutCubic(seg(p, nextComp.t1 - 0.02, nextComp.t1 + 0.02)) * eqDim;
            if (plusA > 0.02) {
              drawMathSafe(ctx, '$+$', layout.plusXs[i], railY, {
                size: layout.sz,
                color: C.slate,
                align: 'center',
                alpha: plusA
              });
            }
          }
        }

        // =====================================================================
        // ACT 1: FOUR CONVEX OBJECTIVE COMPONENTS
        // =====================================================================
        var act1Out = 1 - easeInOutCubic(seg(p, 0.35, 0.40));
        drawAct1ObjectiveAssembly(ctx, p, t, layout, act1Out);

        // =====================================================================
        // ACT 2: FIRST-ORDER KKT ORIGIN GATING CONDITION
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.38, 0.43));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.60, 0.64));
        drawAct2KKTGating(ctx, p, t, act2In * act2Out);

        // =====================================================================
        // ACT 3: STANDARD SOCP CONSTRAINTS (s.t.) -> UNIQUE GLOBAL OPTIMUM
        // =====================================================================
        drawAct3SOCPConstraintsAndOptimum(ctx, p, t);

        if (shakeHandle) shakeHandle.restore(ctx);

        if (shakeImpulse > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, WORLD_W, WORLD_H, shakeImpulse * 0.85, C.crimson);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
