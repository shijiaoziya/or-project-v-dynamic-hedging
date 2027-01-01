/**
 * Scene 68 (#w-sec33-09-socp-pipeline): 全流程：原始极小极大问题五步化为标准 SOCP
 * Duration: 40.0 s | Stage: 780x440 | zoom = 1.0 | Dark full-bleed #060910
 * Complete Clean Redesign — Calm, Persistent Two-Column Blackboard, Zero Chaotic Flying
 *
 * Layout:
 *   - Top Header (y = 24): Title + quiet step dots (第 0–5 步)
 *   - Left Column (x = 22..524, y = 46..418): Persistent Derivation Sheet (Rows 0..5 never vanish)
 *   - Right Column (x = 538..762, y = 48..412): Memory Flashback Panel (cross-fading geometric echoes)
 *
 * Registers: window.SCENE_STUDIO['w-sec33-09-socp-pipeline']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 40.0;

  var C = {
    bg: '#060910',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    gold: '#f7b731',
    goldBright: '#fde68a',
    amber: '#f59e0b',
    emerald: '#34d399',
    violet: '#a78bfa',
    magenta: '#e879f9',
    lime: '#a3e635',
    limeBright: '#d9f99d',
    cyan: '#5eead4',
    sky: '#38bdf8',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    slateBright: '#cbd5e1',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SANS = '"PingFang SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif';

  // 5 consolidated formal subtitles aligned to pipeline steps [0.000, 1.010)
  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.290,
      text: '现在我们来梳理完整的数学转化链条。原始的两期分布鲁棒问题包含无穷维极值 $\\sup_Q$、需要排序的 CVaR 以及绝对值换手成本这三大障碍。第 1 步，我们借助强对偶定理与两期保守上界彻底消去 $\\sup_Q$，将其改写为名义 CVaR 加上分离范数项 $\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$；此时核心变量仍为 $4$ 个，而新出现的范数根号项则成为第四项障碍。'
    },
    {
      p0: 0.290, p1: 0.440,
      text: '第 2 步用来攻克需要对情景排序的尾部风险指标 $\\text{CVaR}_{0.95}^{\\hat{P}}$。我们采用 Rockafellar–Uryasev 的 epigraph 线性化方法，引入两期临界阈值变量 $\\eta$ 与 $600$ 个非负超额变量 $z_s$，将原本非光滑的排序平均等价改写为线性表达式 $\\eta + \\frac{1}{15}\\sum z_s$，并配套加入 $600$ 条线性情景不等式；至此，模型规模扩展至 $606$ 个变量与 $602$ 条主约束。'
    },
    {
      p0: 0.440, p1: 0.590,
      text: '第 3 步消除两期调仓摩擦中的绝对值折角 $|\\Delta x|$。具体来说，我们对期货与期权在两期内的仓位净变动实施非负拆分，分别引入非负买入量 $u^+ \\ge 0$ 与非负卖出量 $u^- \\ge 0$，同时增补 $4$ 条线性仓位递推等式 $x = x^{\\text{eff}} + u^+ - u^-$，以严格追踪持仓变化与换月重置；交易成本随之化为线性求和，模型规模更新至 $614$ 个变量与 $606$ 条主约束。'
    },
    {
      p0: 0.590, p1: 0.886,
      text: '第 4 步处理最后残留的欧氏范数根号项 $\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$。我们分别为当期与次期仓位引入两个 epigraph 高度变量 $t_1,t_2$，将目标函数彻底化为纯线性项 $\\rho(t_1 + 0.80\\,t_2)$，并附加两个三维标准二阶锥约束 $\\mathcal{Q}^3$；至此，模型总规模定格在 $616$ 个变量与 $608$ 条主约束，四类转化项逐一归入标准凸锥结构。'
    },
    {
      p0: 0.886, p1: 1.010,
      text: '第 5 步将全部转化成果汇总封装为标准二阶锥规划 $\\min_{y \\in \\mathbb{R}^{616}} c^\\top y$。此时目标函数已经是纯线性内积，约束体系则精确地由 $4$ 条线性仓位递推等式、$602$ 条线性情景与资金不等式以及 $2$ 个三维二阶锥 $\\mathcal{Q}^3$ 共同组成；由于该问题是高度稀疏的凸优化问题，现代内点法求解器在毫秒级时间内就能稳定求得全局最优解。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math, Color & Easing Utilities
  // ---------------------------------------------------------------------------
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

  function hexToRgb(colorStr) {
    var s = String(colorStr || '').trim();
    var m = /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)/i.exec(s);
    if (m) {
      return [
        Math.max(0, Math.min(255, Math.round(parseFloat(m[1])))),
        Math.max(0, Math.min(255, Math.round(parseFloat(m[2])))),
        Math.max(0, Math.min(255, Math.round(parseFloat(m[3]))))
      ];
    }
    var h = s.charAt(0) === '#' ? s.slice(1) : s;
    if (h.length === 3) {
      h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    }
    if (/^[0-9a-f]{6}$/i.test(h)) {
      return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16)
      ];
    }
    return [226, 232, 240];
  }

  function rgbaHex(hex, a) {
    var rgb = hexToRgb(hex);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp01(a).toFixed(3) + ')';
  }

  function getSubtitle(p) {
    for (var i = 0; i < SUBTITLES.length; i++) {
      if (p >= SUBTITLES[i].p0 && p < SUBTITLES[i].p1) return SUBTITLES[i].text;
    }
    return SUBTITLES[SUBTITLES.length - 1].text;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  // ---------------------------------------------------------------------------
  // Segmented Math Row Layout (Left-Aligned with exact [xLeft, xRight] slots)
  // ---------------------------------------------------------------------------
  function measureRowLeft(ctx, items, baseSize, maxWidth) {
    var size = baseSize;
    var widths = [];
    var total = 0;
    var i, m;

    for (i = 0; i < items.length; i++) {
      m = root.measureMath(ctx, items[i].expr, { size: size, weight: items[i].weight || 'normal' });
      widths.push(m.width);
      total += m.width + (items[i].gap || 0);
    }

    if (maxWidth && total > maxWidth) {
      size = baseSize * (maxWidth / total);
      widths = [];
      total = 0;
      for (i = 0; i < items.length; i++) {
        m = root.measureMath(ctx, items[i].expr, { size: size, weight: items[i].weight || 'normal' });
        widths.push(m.width);
        total += m.width + (items[i].gap || 0);
      }
    }

    var positions = [];
    var cursor = 0;
    for (i = 0; i < items.length; i++) {
      var g = (items[i].gap || 0) * (maxWidth && total > 0 ? Math.min(1, size / baseSize) : 1);
      positions.push({
        id: items[i].id || '',
        expr: items[i].expr,
        color: items[i].color || C.text,
        weight: items[i].weight || 'normal',
        alpha: items[i].alpha !== undefined ? items[i].alpha : 1,
        dy: items[i].dy || 0,
        xLeft: cursor,
        xRight: cursor + widths[i],
        xCenter: cursor + widths[i] * 0.5,
        width: widths[i]
      });
      cursor += widths[i] + g;
    }

    return {
      size: size,
      totalWidth: cursor,
      items: positions
    };
  }

  function findSlot(row, id) {
    for (var i = 0; i < row.items.length; i++) {
      if (row.items[i].id === id) return row.items[i];
    }
    return null;
  }

  function drawRowLeft(ctx, row, x0, cy, rowAlpha) {
    if (rowAlpha <= 0.01) return;
    for (var i = 0; i < row.items.length; i++) {
      var it = row.items[i];
      var a = rowAlpha * it.alpha;
      if (a <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha *= a;
      root.drawMath(ctx, it.expr, x0 + it.xCenter, cy + it.dy, {
        size: row.size,
        color: it.color,
        weight: it.weight,
        align: 'center',
        baseline: 'middle'
      });
      ctx.restore();
    }
  }

  // Pixel-exact crimson diagonal strikethrough slash across [xLeft, xRight]
  function drawSlotSlash(ctx, x0, cy, slot, prog, alpha) {
    if (!slot || prog <= 0.01 || alpha <= 0.01) return;
    var pad = 2;
    var xl = x0 + slot.xLeft - pad;
    var xr = x0 + slot.xRight + pad;
    var x1 = lerp(xl, xr, clamp01(prog));
    var y0 = cy + 6.5;
    var y1 = lerp(y0, cy - 6.5, clamp01(prog));

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = C.crimson;
    ctx.lineWidth = 1.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(xl, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  // Left pill badge
  function drawPillTag(ctx, cx, cy, w, h, label, fgColor, fillRgba, strokeRgba, alpha, solid) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    drawRoundRect(ctx, cx - w * 0.5, cy - h * 0.5, w, h, h * 0.5);
    ctx.fillStyle = fillRgba;
    ctx.fill();
    if (strokeRgba) {
      ctx.strokeStyle = strokeRgba;
      ctx.lineWidth = solid ? 1.25 : 1.0;
      ctx.stroke();
    }
    ctx.fillStyle = fgColor;
    ctx.font = (solid ? '600 ' : '500 ') + '10px ' + SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 0.5);
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Top Header (y = 24): Title + Quiet Step Dots (第 0–5 步)
  // ---------------------------------------------------------------------------
  function drawHeader(ctx, p) {
    var headerA = easeOutCubic(seg(p, 0.000, 0.035));
    if (headerA <= 0.01) return;

    ctx.save();
    ctx.globalAlpha *= headerA;

    // Left title
    ctx.fillStyle = C.slateBright;
    ctx.font = '600 12px ' + SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('标准 SOCP 转化总览', 26, 24);

    // Subtle divider line under header
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 38);
    ctx.lineTo(758, 38);
    ctx.stroke();

    // Right quiet step indicator (第 0–5 步)
    var activeIdx = 0;
    if (p >= 0.880) activeIdx = 5;
    else if (p >= 0.605) activeIdx = 4;
    else if (p >= 0.455) activeIdx = 3;
    else if (p >= 0.305) activeIdx = 2;
    else if (p >= 0.155) activeIdx = 1;

    ctx.fillStyle = C.muted;
    ctx.font = '500 10.5px ' + SANS;
    ctx.textAlign = 'right';
    ctx.fillText('第 ' + activeIdx + ' / 5 步', 674, 24);

    var dotColors = [C.crimson, C.gold, C.cyan, C.lime, C.gold, C.sky];
    for (var i = 0; i < 6; i++) {
      var dx = 690 + i * 12;
      var dy = 24;
      var isAct = i === activeIdx;
      var isPast = i < activeIdx;

      ctx.beginPath();
      ctx.arc(dx, dy, isAct ? 3.4 : 2.3, 0, Math.PI * 2);
      if (isAct) {
        ctx.fillStyle = dotColors[i];
      } else if (isPast) {
        ctx.fillStyle = rgbaHex(dotColors[i], 0.55);
      } else {
        ctx.fillStyle = 'rgba(100,116,139,0.32)';
      }
      ctx.fill();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Left Column: Persistent Derivation Sheet (x = 22..524, y = 46..418)
  // ---------------------------------------------------------------------------
  function drawDerivationSheet(ctx, p) {
    // Subtle dark blackboard backing for left column
    ctx.save();
    drawRoundRect(ctx, 22, 46, 502, 372, 10);
    ctx.fillStyle = 'rgba(10,15,28,0.42)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Global calm dimming when Step 5 arrives (p >= 0.880)
    var s5T = easeInOutCubic(seg(p, 0.880, 0.915));
    var nonStruckMult = lerp(1.0, 0.62, s5T);
    var struckAlpha = lerp(0.42, 0.36, s5T);

    // Strikethrough progress variables (permanent once triggered)
    var slashSupProg  = easeOutCubic(seg(p, 0.165, 0.210));
    var slashCvarProg = easeOutCubic(seg(p, 0.315, 0.360));
    var slashL1Prog   = easeOutCubic(seg(p, 0.465, 0.510));
    var slashNormProg = easeOutCubic(seg(p, 0.615, 0.660));

    // Left gutter hairline connectors (x = 66, connecting widened step pills vertically)
    var pillX = 66;
    var formulaX0 = 112;
    var connAnchors = [
      { y0: 80,  y1: 114, a: easeOutCubic(seg(p, 0.155, 0.195)) },
      { y0: 142, y1: 176, a: easeOutCubic(seg(p, 0.305, 0.345)) },
      { y0: 204, y1: 238, a: easeOutCubic(seg(p, 0.455, 0.495)) },
      { y0: 266, y1: 300, a: easeOutCubic(seg(p, 0.605, 0.645)) },
      { y0: 328, y1: 368, a: easeOutCubic(seg(p, 0.880, 0.915)) }
    ];
    for (var ci = 0; ci < connAnchors.length; ci++) {
      var ca = connAnchors[ci];
      if (ca.a > 0.01) {
        ctx.save();
        ctx.globalAlpha *= ca.a * 0.45;
        ctx.strokeStyle = C.slate;
        ctx.lineWidth = 1;
        setDashSafe(ctx, [2, 3]);
        ctx.beginPath();
        ctx.moveTo(pillX, ca.y0);
        ctx.lineTo(pillX, ca.y1);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();
      }
    }

    // -------------------------------------------------------------------------
    // Row 0 — 原始问题 (p >= 0.00, glides from y=185 scale=1.06 to y=66 scale=1.0)
    // -------------------------------------------------------------------------
    var r0Appear = easeOutCubic(seg(p, 0.000, 0.035));
    var r0Glide = easeInOutCubic(seg(p, 0.115, 0.155));
    var r0Y = lerp(185, 66, r0Glide);
    var r0Scale = lerp(1.06, 1.00, r0Glide);
    var r0PillX = lerp(76, pillX, r0Glide);
    var r0TextX = lerp(124, formulaX0, r0Glide);

    if (r0Appear > 0.01) {
      ctx.save();
      ctx.globalAlpha *= r0Appear;
      drawPillTag(
        ctx, r0PillX, r0Y, 76, 20, '原始问题',
        C.crimsonBright, rgbaHex(C.crimson, 0.18 * nonStruckMult), rgbaHex(C.crimson, 0.45 * nonStruckMult),
        lerp(1.0, 0.72, s5T), false
      );

      var r0PlusDim = lerp(nonStruckMult, struckAlpha, Math.max(slashCvarProg, slashL1Prog));
      var r0Items = [
        { id: 'min',  expr: '$\\min_{x_t, x_{t+1}}\\; $', color: C.ivory, alpha: nonStruckMult, gap: 1 },
        { id: 'sup',  expr: '$\\sup_{Q \\in \\mathcal{B}}\\, $', color: slashSupProg > 0.1 ? C.slate : C.crimsonBright, alpha: lerp(nonStruckMult, struckAlpha, slashSupProg), gap: 1 },
        { id: 'cvar', expr: '$\\text{CVaR}_{0.95}^{Q}(L)$', color: slashCvarProg > 0.1 ? C.slate : C.crimsonBright, alpha: lerp(nonStruckMult, struckAlpha, slashCvarProg), gap: 2 },
        { id: 'plus', expr: '$+$', color: C.slateBright, alpha: r0PlusDim, gap: 2 },
        { id: 'l1',   expr: '$\\lambda|\\Delta x|$', color: slashL1Prog > 0.1 ? C.slate : C.crimsonBright, alpha: lerp(nonStruckMult, struckAlpha, slashL1Prog), gap: 0 }
      ];

      ctx.save();
      ctx.translate(r0TextX, r0Y);
      ctx.scale(r0Scale, r0Scale);
      var r0Row = measureRowLeft(ctx, r0Items, 12.8, 386);
      drawRowLeft(ctx, r0Row, 0, 0, 1.0);
      drawSlotSlash(ctx, 0, 0, findSlot(r0Row, 'sup'),  slashSupProg,  lerp(0.95, 0.55, s5T));
      drawSlotSlash(ctx, 0, 0, findSlot(r0Row, 'cvar'), slashCvarProg, lerp(0.95, 0.55, s5T));
      drawSlotSlash(ctx, 0, 0, findSlot(r0Row, 'l1'),   slashL1Prog,   lerp(0.95, 0.55, s5T));
      ctx.restore();

      // Sub-caption for Row 0 (fades out softly at p = 0.115..0.145)
      var r0SubA = (1 - easeOutCubic(seg(p, 0.115, 0.145))) * easeOutCubic(seg(p, 0.025, 0.065));
      if (r0SubA > 0.01) {
        ctx.save();
        ctx.globalAlpha *= r0SubA;
        root.drawMath(
          ctx,
          '三大障碍：① 无穷维 $\\sup_Q$   ② 需排序 $\\text{CVaR}$   ③ 绝对值折角 $|\\Delta x|$',
          r0TextX, r0Y + 32,
          { size: 11.0, color: C.slate, align: 'left', baseline: 'middle' }
        );
        ctx.restore();
      }
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Row 1 — 第 1 步 · 强对偶 + 两期上界 (p >= 0.155, y = 128)
    // -------------------------------------------------------------------------
    var r1A = easeOutCubic(seg(p, 0.155, 0.200));
    if (r1A > 0.01) {
      var r1Y = 128;
      var r1X = formulaX0;
      drawPillTag(
        ctx, pillX, r1Y, 76, 20, '① 强对偶',
        C.goldBright, rgbaHex(C.gold, 0.16 * nonStruckMult), rgbaHex(C.gold, 0.45 * nonStruckMult),
        r1A * lerp(1.0, 0.72, s5T), false
      );

      var r1Plus1Dim = lerp(nonStruckMult, struckAlpha, Math.max(slashCvarProg, slashNormProg));
      var r1Plus2Dim = lerp(nonStruckMult, struckAlpha, Math.max(slashNormProg, slashL1Prog));
      var r1Items = [
        { id: 'cvar',  expr: '$\\text{CVaR}_{0.95}^{\\hat{P}}(L)$', color: slashCvarProg > 0.1 ? C.slate : C.cyan, alpha: lerp(nonStruckMult, struckAlpha, slashCvarProg), gap: 2 },
        { id: 'plus1', expr: '$+$', color: C.slateBright, alpha: r1Plus1Dim, gap: 2 },
        { id: 'norm',  expr: '$\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$', color: slashNormProg > 0.1 ? C.slate : C.goldBright, alpha: lerp(nonStruckMult, struckAlpha, slashNormProg), gap: 2 },
        { id: 'plus2', expr: '$+$', color: C.slateBright, alpha: r1Plus2Dim, gap: 2 },
        { id: 'l1',    expr: '$\\lambda|\\Delta x|$', color: slashL1Prog > 0.1 ? C.slate : C.limeBright, alpha: lerp(nonStruckMult, struckAlpha, slashL1Prog), gap: 0 }
      ];
      var r1Row = measureRowLeft(ctx, r1Items, 12.0, 404);
      drawRowLeft(ctx, r1Row, r1X, r1Y, r1A);
      drawSlotSlash(ctx, r1X, r1Y, findSlot(r1Row, 'cvar'), slashCvarProg, r1A * lerp(0.95, 0.55, s5T));
      drawSlotSlash(ctx, r1X, r1Y, findSlot(r1Row, 'l1'),   slashL1Prog,   r1A * lerp(0.95, 0.55, s5T));
      drawSlotSlash(ctx, r1X, r1Y, findSlot(r1Row, 'norm'), slashNormProg, r1A * lerp(0.95, 0.55, s5T));
    }

    // -------------------------------------------------------------------------
    // Row 2 — 第 2 步 · RU 线性化 (p >= 0.305, y = 190: Line A 179, Line B 207)
    // -------------------------------------------------------------------------
    var r2A = easeOutCubic(seg(p, 0.305, 0.350));
    if (r2A > 0.01) {
      var r2X = formulaX0;
      drawPillTag(
        ctx, pillX, 190, 76, 20, '② RU 线性',
        C.cyan, rgbaHex(C.cyan, 0.14 * nonStruckMult), rgbaHex(C.cyan, 0.42 * nonStruckMult),
        r2A * lerp(1.0, 0.72, s5T), false
      );

      ctx.save();
      ctx.globalAlpha *= r2A * nonStruckMult;
      root.drawMath(ctx, '$\\eta + \\frac{1}{15}\\sum_{s=1}^{300} z_s$', r2X, 179, {
        size: 12.2, color: C.cyan, align: 'left', baseline: 'middle'
      });
      var r2B = easeOutCubic(seg(p, 0.320, 0.365));
      ctx.globalAlpha *= r2B;
      root.drawMath(ctx, '$\\text{s.t. }\\; z_s \\ge L^{(s)} - \\eta,\\quad z_s \\ge 0$（两期共 600 条线性不等式）', r2X, 207, {
        size: 10.6, color: C.slateBright, align: 'left', baseline: 'middle'
      });
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Row 3 — 第 3 步 · 非负拆分 (p >= 0.455, y = 252: Line A 243, Line B 266)
    // -------------------------------------------------------------------------
    var r3A = easeOutCubic(seg(p, 0.455, 0.500));
    if (r3A > 0.01) {
      var r3X = formulaX0;
      drawPillTag(
        ctx, pillX, 252, 76, 20, '③ 非负拆分',
        C.limeBright, rgbaHex(C.lime, 0.14 * nonStruckMult), rgbaHex(C.lime, 0.42 * nonStruckMult),
        r3A * lerp(1.0, 0.72, s5T), false
      );

      ctx.save();
      ctx.globalAlpha *= r3A * nonStruckMult;
      root.drawMath(ctx, '$\\lambda(u^+ + u^-)$', r3X, 243, {
        size: 12.4, color: C.lime, align: 'left', baseline: 'middle'
      });
      var r3B = easeOutCubic(seg(p, 0.470, 0.515));
      ctx.globalAlpha *= r3B;
      root.drawMath(ctx, '$\\text{s.t. }\\; x = x^{\\text{eff}} + u^+ - u^-,\\quad u^\\pm \\ge 0$（4 条线性等式）', r3X, 266, {
        size: 10.6, color: C.slateBright, align: 'left', baseline: 'middle'
      });
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Row 4 — 第 4 步 · 二阶锥重构 (p >= 0.605, y = 314: Line A 305, Line B 328)
    // -------------------------------------------------------------------------
    var r4A = easeOutCubic(seg(p, 0.605, 0.655));
    if (r4A > 0.01) {
      var r4X = formulaX0;
      drawPillTag(
        ctx, pillX, 314, 76, 20, '④ epigraph',
        C.goldBright, rgbaHex(C.gold, 0.16 * nonStruckMult), rgbaHex(C.gold, 0.45 * nonStruckMult),
        r4A * lerp(1.0, 0.72, s5T), false
      );

      ctx.save();
      ctx.globalAlpha *= r4A * nonStruckMult;
      root.drawMath(ctx, '$\\rho(t_1 + 0.80\\,t_2)$', r4X, 305, {
        size: 12.4, color: C.gold, align: 'left', baseline: 'middle'
      });
      var r4B = easeOutCubic(seg(p, 0.625, 0.675));
      ctx.globalAlpha *= r4B;
      root.drawMath(ctx, '$\\text{s.t. }\\; (x_t, t_1) \\in \\mathcal{Q}^3,\\quad (x_{t+1}, t_2) \\in \\mathcal{Q}^3$（2 个三维二阶锥）', r4X, 328, {
        size: 10.6, color: C.slateBright, align: 'left', baseline: 'middle'
      });
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Row 5 — 标准 SOCP 终态 (p >= 0.880, y = 382: Line A 372, Line B 396)
    // -------------------------------------------------------------------------
    var r5A = easeOutCubic(seg(p, 0.880, 0.925));
    if (r5A > 0.01) {
      var r5X = formulaX0;
      ctx.save();
      ctx.globalAlpha *= r5A;

      // Calm gold-bordered highlight card
      drawRoundRect(ctx, 26, 354, 492, 58, 8);
      ctx.fillStyle = 'rgba(247,183,49,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(247,183,49,0.52)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      drawPillTag(
        ctx, pillX, 383, 76, 21, '标准 SOCP',
        '#060910', C.gold, C.goldBright,
        1.0, true
      );

      root.drawMath(ctx, '$\\min_{y \\in \\mathbb{R}^{616}}\\; c^\\top y$', r5X, 372, {
        size: 14.5, color: C.goldBright, align: 'left', baseline: 'middle'
      });

      var r5B = easeOutCubic(seg(p, 0.900, 0.945));
      ctx.globalAlpha *= r5B;
      root.drawMath(ctx, '$\\text{s.t. }\\; Ay=b\\,(4),\\; Gy\\le h\\,(602),\\; (x_k,t_k)\\in\\mathcal{Q}^3\\,(2)$', r5X, 396, {
        size: 11.0, color: C.ivory, align: 'left', baseline: 'middle'
      });

      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // Right Column: Memory Flashback Panel Helpers
  // ---------------------------------------------------------------------------
  function drawMiniGoldCone(ctx, apexX, apexY, heightPx, radX, radY, alpha, spinRad) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    var topY = apexY - heightPx;

    ctx.fillStyle = rgbaHex(C.gold, 0.12);
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(apexX - radX, topY);
    ctx.ellipse(apexX, topY, radX, radY, 0, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();

    var nGen = 8;
    for (var i = 0; i < nGen; i++) {
      var ang = (i / nGen) * Math.PI * 2 + (spinRad || 0);
      var gx = apexX + Math.cos(ang) * radX;
      var gy = topY + Math.sin(ang) * radY;
      var isFront = Math.sin(ang) >= 0;
      ctx.strokeStyle = rgbaHex(C.gold, isFront ? 0.58 : 0.22);
      ctx.lineWidth = isFront ? 1.0 : 0.7;
      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(gx, gy);
      ctx.stroke();
    }

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(apexX - radX, topY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(apexX + radX, topY);
    ctx.stroke();

    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(apexX, topY, radX, radY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing horizontal disk slice
    ctx.fillStyle = rgbaHex(C.goldBright, 0.18);
    ctx.beginPath();
    ctx.ellipse(apexX, topY, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(apexX, topY, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPanelSubBox(ctx, x, y, w, h, label) {
    drawRoundRect(ctx, x, y, w, h, 7);
    ctx.fillStyle = 'rgba(6,9,16,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (label) {
      ctx.fillStyle = C.slate;
      ctx.font = '500 10px ' + SANS;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + 10, y + 14);
    }
  }

  // Step 0 Flashback: 三大求解障碍
  function drawFlashbackStep0(ctx, p, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = C.slateBright;
    ctx.font = '600 11.5px ' + SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('三大求解障碍', 552, 65);

    // 1. sup_Q 模糊球 (clean circle + formula below, zero dot overlapping text)
    drawPanelSubBox(ctx, 550, 84, 200, 96, '① 无穷维分布球');
    ctx.strokeStyle = rgbaHex(C.crimson, 0.72);
    ctx.lineWidth = 1.4;
    setDashSafe(ctx, [3, 3]);
    ctx.beginPath();
    ctx.arc(650, 126, 16, 0, Math.PI * 2);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.fillStyle = rgbaHex(C.crimson, 0.14);
    ctx.fill();
    root.drawMath(ctx, '$Q \\in \\mathcal{B}(\\hat{P},\\rho)$', 650, 162, {
      size: 10.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
    });

    // 2. CVaR 排序尾
    drawPanelSubBox(ctx, 550, 192, 200, 96, '② 需排序尾部平均 CVaR');
    var bars = [14, 20, 26, 32, 42, 54];
    for (var i = 0; i < bars.length; i++) {
      var bx = 576 + i * 24;
      var bh = bars[i] * 0.85;
      var isTail = i >= 4;
      ctx.fillStyle = isTail ? rgbaHex(C.crimson, 0.78) : 'rgba(148,163,184,0.32)';
      ctx.fillRect(bx, 272 - bh, 16, bh);
    }

    // 3. |Δx| V 尖角
    drawPanelSubBox(ctx, 550, 300, 200, 96, '③ 绝对值不可导尖角 |Δx|');
    ctx.strokeStyle = C.crimson;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(602, 336);
    ctx.lineTo(650, 376);
    ctx.lineTo(698, 336);
    ctx.stroke();
    ctx.fillStyle = C.crimsonBright;
    ctx.beginPath();
    ctx.arc(650, 376, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Step 1 Panel: 强对偶与两期上界 (faithful to s64 & s69)
  function drawFlashbackStep1(ctx, p, alpha) {
    if (alpha <= 0.01) return;
    var loc = seg(p, 0.155, 0.305);
    var collapseT = easeOutCubic(Math.min(1, loc * 1.45));
    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = C.goldBright;
    ctx.font = '600 11.5px ' + SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('强对偶与两期上界', 552, 65);

    // Top Box (y = 82..224): Mini s64 强对偶 · 上下夹逼
    drawPanelSubBox(ctx, 550, 82, 200, 142, '强对偶 · 上下夹逼');
    var cx = 650, cy = 148;
    var diskR = 28;
    var outerR = lerp(42, diskR + 2, collapseT);

    // Outer dashed violet Wasserstein ball collapsing onto gold disk
    ctx.strokeStyle = rgbaHex(C.violet, 0.82);
    ctx.lineWidth = 1.4;
    setDashSafe(ctx, [3, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.stroke();
    setDashSafe(ctx, []);

    // Gold disk
    var g = ctx.createRadialGradient(cx, cy, 4, cx, cy, diskR * 1.25);
    g.addColorStop(0, rgbaHex(C.gold, 0.28));
    g.addColorStop(1, rgbaHex(C.gold, 0.02));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
    ctx.stroke();

    // Cyan stationary cloud dots
    var cyanPts = [[-16, -12], [-8, 14], [14, -15], [18, 8], [-20, 4]];
    ctx.fillStyle = rgbaHex(C.cyan, 0.85);
    for (var ci = 0; ci < cyanPts.length; ci++) {
      ctx.beginPath();
      ctx.arc(cx + cyanPts[ci][0], cy + cyanPts[ci][1], 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crimson worst-15 tail dots shifting along short arrows
    var shift = Math.sin(loc * Math.PI * 2) * 3.5;
    var tailPts = [[-12, -18, 4, -3], [10, -19, 3, -4], [19, -4, 4, 2]];
    for (var ti = 0; ti < tailPts.length; ti++) {
      var tx = cx + tailPts[ti][0];
      var ty = cy + tailPts[ti][1];
      var dx = tailPts[ti][2] * (0.6 + 0.4 * Math.sin(loc * Math.PI * 2)) + shift * 0.2;
      var dy = tailPts[ti][3] * (0.6 + 0.4 * Math.sin(loc * Math.PI * 2));
      ctx.strokeStyle = rgbaHex(C.crimson, 0.72);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + dx, ty + dy);
      ctx.stroke();
      ctx.fillStyle = C.crimson;
      ctx.beginPath();
      ctx.arc(tx + dx, ty + dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Emerald x_k vector & Magenta delta* vector
    ctx.strokeStyle = C.emerald;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 20, cy - 11);
    ctx.stroke();
    ctx.fillStyle = C.emerald;
    ctx.beginPath();
    ctx.arc(cx + 20, cy - 11, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = C.magenta;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 17, cy + 13);
    ctx.stroke();
    ctx.fillStyle = C.magenta;
    ctx.beginPath();
    ctx.arc(cx - 17, cy + 13, 2.2, 0, Math.PI * 2);
    ctx.fill();

    root.drawMath(ctx, '$x_k$', cx + 33, cy - 14, { size: 9.0, color: C.emerald, align: 'left', baseline: 'middle' });
    root.drawMath(ctx, '$\\delta^*$', cx - 33, cy + 16, { size: 9.0, color: C.magenta, align: 'right', baseline: 'middle' });

    root.drawMath(ctx, '$\\sup_Q \\equiv \\text{名义} + \\rho\\|x_k\\|_2$', 650, 210, {
      size: 10.5, color: C.goldBright, align: 'center', baseline: 'middle'
    });

    // Bottom Box (y = 236..382): Mini s69 两期正交三角上界
    drawPanelSubBox(ctx, 550, 236, 200, 146, '两期正交三角上界');
    var tx0 = 598, ty0 = 334;
    var tw = 92, th = 54;

    // Emerald horizontal vector x_t (a)
    ctx.strokeStyle = C.emerald;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(tx0, ty0);
    ctx.lineTo(tx0 + tw, ty0);
    ctx.stroke();
    ctx.fillStyle = C.emerald;
    ctx.beginPath();
    ctx.moveTo(tx0 + tw, ty0);
    ctx.lineTo(tx0 + tw - 6, ty0 - 3);
    ctx.lineTo(tx0 + tw - 6, ty0 + 3);
    ctx.closePath();
    ctx.fill();

    // Cyan vertical vector x_{t+1} (b)
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(tx0 + tw, ty0);
    ctx.lineTo(tx0 + tw, ty0 - th);
    ctx.stroke();
    ctx.fillStyle = C.cyan;
    ctx.beginPath();
    ctx.moveTo(tx0 + tw, ty0 - th);
    ctx.lineTo(tx0 + tw - 3, ty0 - th + 6);
    ctx.lineTo(tx0 + tw + 3, ty0 - th + 6);
    ctx.closePath();
    ctx.fill();

    // Gold right-angle mark
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(tx0 + tw - 8, ty0 - 8, 8, 8);

    // Amber hypotenuse
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(tx0, ty0);
    ctx.lineTo(tx0 + tw, ty0 - th);
    ctx.stroke();

    root.drawMath(ctx, '$x_t\\,(a)$', tx0 + tw * 0.5, ty0 + 13, {
      size: 9.5, color: C.emerald, align: 'center', baseline: 'middle'
    });
    root.drawMath(ctx, '$x_{t+1}\\,(b)$', tx0 + tw + 6, ty0 - th * 0.5, {
      size: 9.5, color: C.cyan, align: 'left', baseline: 'middle'
    });
    root.drawMath(ctx, '$\\sqrt{a^2+b^2} \\le a + b$', 650, 368, {
      size: 10.5, color: C.amber, align: 'center', baseline: 'middle'
    });

    ctx.restore();
  }

  // Step 2 Panel: RU 线性化 · 消除排序 (100% faithful to s30_w-cvar-laser.js)
  function drawFlashbackStep2(ctx, p, alpha) {
    if (alpha <= 0.01) return;
    var loc = seg(p, 0.305, 0.455);
    var sweepT = easeOutCubic(Math.min(1, loc * 1.45));
    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = C.cyan;
    ctx.font = '600 11.5px ' + SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('RU 线性化 · 消除排序', 552, 65);

    // Top Box: 水平阈值 η 切出红柱尖 z_s
    drawPanelSubBox(ctx, 550, 82, 200, 142, null);
    root.drawMath(ctx, '水平阈值 $\\eta$ 切出红柱尖 $z_s$', 560, 96, {
      size: 10.0, color: C.slate, align: 'left', baseline: 'middle'
    });

    // Ascending loss bars L^(s) on horizontal baseline
    var baseY = 196;
    var losses = [3.0, 4.2, 5.5, 6.8, 8.2, 10.0, 12.2, 15.0];
    var maxLoss = 16.0;
    var maxBarH = 74;
    function lossToY(v) {
      return baseY - (v / maxLoss) * maxBarH;
    }

    // Horizontal baseline
    ctx.strokeStyle = 'rgba(148,163,184,0.38)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(574, baseY);
    ctx.lineTo(732, baseY);
    ctx.stroke();

    // Horizontal gold laser η moving UPWARD from 6% to 9%
    var curEta = lerp(6.0, 9.0, sweepT);
    var yEta = lossToY(curEta);

    for (var i = 0; i < losses.length; i++) {
      var bx = 580 + i * 18;
      var bw = 12;
      var lv = losses[i];
      var yVal = lossToY(lv);
      var isExceed = lv > curEta + 1e-6;
      var yBodyTop = isExceed ? yEta : yVal;
      var bodyH = Math.max(0, baseY - yBodyTop);

      // Slate bar body below η
      if (bodyH > 0.5) {
        ctx.fillStyle = isExceed ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.34)';
        ctx.fillRect(bx, yBodyTop, bw, bodyH);
        ctx.strokeStyle = 'rgba(148,163,184,0.45)';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(bx, yBodyTop, bw, bodyH);
      }

      // Crimson protruding tip z_s ABOVE horizontal η line
      if (isExceed) {
        var tipH = Math.max(0.5, yEta - yVal);
        ctx.fillStyle = C.crimson;
        ctx.fillRect(bx, yVal, bw, tipH);
        ctx.strokeStyle = C.crimsonBright;
        ctx.lineWidth = 0.9;
        ctx.strokeRect(bx, yVal, bw, tipH);
      }
    }

    // Horizontal gold laser line η
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(574, yEta);
    ctx.lineTo(732, yEta);
    ctx.stroke();

    root.drawMath(ctx, '$\\eta$', 566, yEta, {
      size: 10.0, color: C.goldBright, align: 'center', baseline: 'middle'
    });
    root.drawMath(ctx, '$z_s$', 737, yEta - 16, {
      size: 9.5, color: C.crimsonBright, align: 'left', baseline: 'middle'
    });
    root.drawMath(ctx, '$z_s = \\max(L^{(s)} - \\eta, 0)$', 650, 212, {
      size: 10.0, color: C.cyan, align: 'center', baseline: 'middle'
    });

    // Bottom Box: 凸函数 F(η) 谷底锁定 (exact asymmetric piecewise-linear convex curve)
    drawPanelSubBox(ctx, 550, 236, 200, 146, '凸函数 F(η) 谷底锁定');
    var pwPts = [
      { u: 0.00, y: 272 },
      { u: 0.24, y: 312 },
      { u: 0.50, y: 336 },
      { u: 0.78, y: 322 },
      { u: 1.00, y: 306 }
    ];
    function evalPwY(uVal) {
      for (var s = 0; s < pwPts.length - 1; s++) {
        if (uVal <= pwPts[s + 1].u || s === pwPts.length - 2) {
          var tSeg = (uVal - pwPts[s].u) / Math.max(1e-6, pwPts[s + 1].u - pwPts[s].u);
          return lerp(pwPts[s].y, pwPts[s + 1].y, clamp01(tSeg));
        }
      }
      return pwPts[pwPts.length - 1].y;
    }

    // Horizontal dashed reference line locking at minimum F = 12%
    ctx.strokeStyle = rgbaHex(C.gold, 0.42);
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [3, 3]);
    ctx.beginPath();
    ctx.moveTo(570, 336);
    ctx.lineTo(730, 336);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (var k = 0; k < pwPts.length; k++) {
      var kx = 574 + pwPts[k].u * 152;
      if (k === 0) ctx.moveTo(kx, pwPts[k].y);
      else ctx.lineTo(kx, pwPts[k].y);
    }
    ctx.stroke();

    // Interior kink vertices
    ctx.fillStyle = C.cyan;
    for (var kv = 1; kv <= 3; kv++) {
      ctx.beginPath();
      ctx.arc(574 + pwPts[kv].u * 152, pwPts[kv].y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Live glowing gold bead synced with top horizontal yEta
    var curU = lerp(0.08, 0.50, sweepT);
    var beadX = 574 + curU * 152;
    var beadY = evalPwY(curU);

    ctx.fillStyle = rgbaHex(C.gold, 0.35);
    ctx.beginPath();
    ctx.arc(beadX, beadY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.goldBright;
    ctx.beginPath();
    ctx.arc(beadX, beadY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    root.drawMath(ctx, '$\\eta^* = 9\\% \\rightarrow F = 12\\%$', 650, 368, {
      size: 10.0, color: C.goldBright, align: 'center', baseline: 'middle'
    });

    ctx.restore();
  }

  // Step 3 Panel: L₁ 换手拆分与风控域 (100% faithful to s31_w-constraint-sculptor.js)
  function drawFlashbackStep3(ctx, p, alpha) {
    if (alpha <= 0.01) return;
    var loc = seg(p, 0.455, 0.605);
    var rayP = easeOutCubic(Math.min(1, loc * 1.55));
    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = C.limeBright;
    ctx.font = '600 11.5px ' + SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('L₁ 换手拆分与风控域', 552, 65);

    // Top Box: 第二象限 L₁ 正交拆分
    drawPanelSubBox(ctx, 550, 82, 200, 142, '第二象限 L₁ 正交拆分');
    var ox = 716, oy = 179;
    var xPrev = 674;
    var xNext = 614;
    var yNext = 127;

    // Quadrant II axes (left = 期货空, up = 认沽多)
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(574, oy);
    ctx.lineTo(ox + 12, oy);
    ctx.moveTo(ox, oy + 8);
    ctx.lineTo(ox, 114);
    ctx.stroke();

    ctx.fillStyle = C.slate;
    ctx.font = '500 9px ' + SANS;
    ctx.textAlign = 'left';
    ctx.fillText('期货空', 572, oy + 11);
    ctx.fillText('认沽多', ox - 28, 116);

    // Horizontal emerald arrow u_fut^-
    var hProg = clamp01(rayP / 0.55);
    var vProg = clamp01((rayP - 0.35) / 0.65);

    if (hProg > 0.01) {
      var curX = lerp(xPrev, xNext, hProg);
      ctx.strokeStyle = C.emerald;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(xPrev, oy);
      ctx.lineTo(curX, oy);
      ctx.stroke();
      if (hProg > 0.2) {
        ctx.fillStyle = C.emerald;
        ctx.beginPath();
        ctx.moveTo(curX, oy);
        ctx.lineTo(curX + 5, oy - 3);
        ctx.lineTo(curX + 5, oy + 3);
        ctx.closePath();
        ctx.fill();
      }
      if (hProg > 0.6) {
        root.drawMath(ctx, '$u_{\\text{fut}}^-$', (xPrev + xNext) * 0.5, oy - 11, {
          size: 9.0, color: C.emerald, align: 'center', baseline: 'middle'
        });
      }
    }

    // Vertical crimson arrow u_put^+
    if (vProg > 0.01) {
      var curY = lerp(oy, yNext, vProg);
      ctx.strokeStyle = C.crimson;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(xNext, oy);
      ctx.lineTo(xNext, curY);
      ctx.stroke();
      if (vProg > 0.2) {
        ctx.fillStyle = C.crimson;
        ctx.beginPath();
        ctx.moveTo(xNext, curY);
        ctx.lineTo(xNext - 3, curY + 5);
        ctx.lineTo(xNext + 3, curY + 5);
        ctx.closePath();
        ctx.fill();
      }
      if (vProg > 0.6) {
        root.drawMath(ctx, '$u_{\\text{put}}^+$', xNext + 6, (oy + yNext) * 0.5, {
          size: 9.0, color: C.crimsonBright, align: 'left', baseline: 'middle'
        });
      }
    }

    // Gold anchor dot x_{t-1}^{eff} on horizontal axis & target x_t
    ctx.fillStyle = C.goldBright;
    ctx.beginPath();
    ctx.arc(xPrev, oy, 3.0, 0, Math.PI * 2);
    ctx.fill();
    root.drawMath(ctx, '$x_{t-1}^{\\text{eff}}$', xPrev + 2, oy + 12, {
      size: 8.5, color: C.goldBright, align: 'center', baseline: 'middle'
    });

    if (vProg > 0.85) {
      ctx.fillStyle = C.ivory;
      ctx.beginPath();
      ctx.arc(xNext, yNext, 3.0, 0, Math.PI * 2);
      ctx.fill();
      root.drawMath(ctx, '$x_t$', xNext - 6, yNext - 4, {
        size: 9.0, color: C.ivory, align: 'right', baseline: 'middle'
      });
    }

    root.drawMath(ctx, '$x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-$', 650, 212, {
      size: 10.0, color: C.limeBright, align: 'center', baseline: 'middle'
    });

    // Bottom Box: 30% 保证金切角凸五边形 (faithful to s31)
    drawPanelSubBox(ctx, 550, 236, 200, 146, '30% 保证金切角凸五边形');
    var rx = 594, ry = 274, rw = 112, rh = 72;
    var cutT = easeOutCubic(Math.min(1, loc * 1.5));

    // Feasible pentagon (clipped top-left corner)
    ctx.fillStyle = rgbaHex(C.gold, 0.16);
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rx + lerp(0, 38, cutT), ry);
    ctx.lineTo(rx + rw, ry);
    ctx.lineTo(rx + rw, ry + rh);
    ctx.lineTo(rx, ry + rh);
    ctx.lineTo(rx, ry + lerp(0, 34, cutT));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Margin cut line (crimson 30% constraint)
    ctx.strokeStyle = C.crimson;
    ctx.lineWidth = 1.4;
    setDashSafe(ctx, [3, 2]);
    ctx.beginPath();
    ctx.moveTo(rx - 8, ry + 40);
    ctx.lineTo(rx + 46, ry - 6);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.fillStyle = C.slateBright;
    ctx.font = '500 10px ' + SANS;
    ctx.textAlign = 'center';
    ctx.fillText('4 条线性递推等式 · 凸多面体', 650, 368);

    ctx.restore();
  }

  // Step 4 Panel: epigraph 升维 → 二阶锥
  function drawFlashbackStep4(ctx, p, alpha) {
    if (alpha <= 0.01) return;
    var spin = (p - 0.605) * 6.0;
    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = C.goldBright;
    ctx.font = '600 11.5px ' + SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('epigraph 升维 → 二阶锥', 552, 65);

    drawPanelSubBox(ctx, 550, 84, 200, 282, null);

    // Top cone: (x_t, t_1) in Q^3
    drawMiniGoldCone(ctx, 650, 198, 72, 42, 13, 1.0, spin);
    root.drawMath(ctx, '$(x_t, t_1) \\in \\mathcal{Q}^3$', 650, 214, {
      size: 11.0, color: C.goldBright, align: 'center', baseline: 'middle'
    });

    // Bottom cone: (x_{t+1}, t_2) in Q^3
    drawMiniGoldCone(ctx, 650, 326, 72, 42, 13, 1.0, -spin * 0.8);
    root.drawMath(ctx, '$(x_{t+1}, t_2) \\in \\mathcal{Q}^3$', 650, 342, {
      size: 11.0, color: C.goldBright, align: 'center', baseline: 'middle'
    });

    root.drawMath(ctx, '$\\|x_k\\|_2 \\le t_k$（范数 $\\rightarrow$ 3D 凸锥）', 650, 386, {
      size: 10.5, color: C.slateBright, align: 'center', baseline: 'middle'
    });

    ctx.restore();
  }

  // Step 5 Panel: 标准 SOCP 几何总览 (2x2 mini icons + quiet metadata badge)
  function drawFlashbackStep5(ctx, p, alpha) {
    if (alpha <= 0.01) return;
    var spin = (p - 0.880) * 4.5;
    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = C.goldBright;
    ctx.font = '600 11.5px ' + SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('标准 SOCP 几何总览', 552, 65);

    // 2x2 grid (y = 84..304)
    var cells = [
      { x: 550, y: 84,  title: '① 强对偶金盘' },
      { x: 654, y: 84,  title: null },
      { x: 550, y: 198, title: '③ 非负拆分与五边形' },
      { x: 654, y: 198, title: '④ epigraph 二阶锥' }
    ];
    for (var i = 0; i < cells.length; i++) {
      drawPanelSubBox(ctx, cells[i].x, cells[i].y, 96, 106, null);
      if (cells[i].title) {
        ctx.fillStyle = C.slateBright;
        ctx.font = '500 9.5px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText(cells[i].title, cells[i].x + 48, cells[i].y + 92);
      }
    }
    root.drawMath(ctx, '② 水平 $\\eta$ 切出 $z_s$', 654 + 48, 84 + 92, {
      size: 9.2, color: C.slateBright, align: 'center', baseline: 'middle'
    });

    // Cell 1: Violet outer dashed ring + Gold disk + Emerald/Magenta vectors
    ctx.strokeStyle = rgbaHex(C.violet, 0.82);
    ctx.lineWidth = 1.2;
    setDashSafe(ctx, [2.5, 2.5]);
    ctx.beginPath();
    ctx.arc(598, 128, 22, 0, Math.PI * 2);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.4;
    ctx.fillStyle = rgbaHex(C.gold, 0.16);
    ctx.beginPath();
    ctx.arc(598, 128, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = C.emerald;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(598, 128);
    ctx.lineTo(611, 120);
    ctx.stroke();

    ctx.strokeStyle = C.magenta;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(598, 128);
    ctx.lineTo(587, 137);
    ctx.stroke();

    // Cell 2: Mini ascending bars + HORIZONTAL gold η line + crimson protruding tips above η
    var mBaseY = 154;
    var mBars = [8, 12, 16, 22, 28, 36];
    var mEtaY = 136;
    for (var mb = 0; mb < mBars.length; mb++) {
      var mbx = 670 + mb * 10;
      var mby = mBaseY - mBars[mb];
      var mExceed = mby < mEtaY;
      var mBodyTop = mExceed ? mEtaY : mby;
      ctx.fillStyle = 'rgba(148,163,184,0.34)';
      ctx.fillRect(mbx, mBodyTop, 7, mBaseY - mBodyTop);
      if (mExceed) {
        ctx.fillStyle = C.crimson;
        ctx.fillRect(mbx, mby, 7, mEtaY - mby);
      }
    }
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(666, mEtaY);
    ctx.lineTo(734, mEtaY);
    ctx.stroke();

    // Cell 3: Quadrant II cut pentagon + emerald/crimson u± orthogonal arrows
    ctx.fillStyle = rgbaHex(C.gold, 0.14);
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(588, 214);
    ctx.lineTo(624, 214);
    ctx.lineTo(624, 256);
    ctx.lineTo(572, 256);
    ctx.lineTo(572, 228);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = C.emerald;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(612, 256);
    ctx.lineTo(592, 256);
    ctx.stroke();
    ctx.strokeStyle = C.crimson;
    ctx.beginPath();
    ctx.moveTo(592, 256);
    ctx.lineTo(592, 232);
    ctx.stroke();

    // Cell 4: Q^3 gold cone
    drawMiniGoldCone(ctx, 702, 262, 42, 22, 7.5, 1.0, spin);

    // Bottom quiet metadata badge (y = 336..396) — subordinate 11.5px typography
    drawRoundRect(ctx, 550, 336, 200, 60, 8);
    ctx.fillStyle = 'rgba(247,183,49,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247,183,49,0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = C.ivory;
    ctx.font = '600 11.5px ' + SANS;
    ctx.textAlign = 'center';
    ctx.fillText('616 变量 · 608 主约束', 650, 357);

    ctx.fillStyle = C.goldBright;
    ctx.font = '500 11.5px ' + SANS;
    ctx.fillText('内点法 · 毫秒级全局最优', 650, 379);

    ctx.restore();
  }

  function drawMemoryPanel(ctx, p) {
    // Dark-glass panel container (x = 538..762, y = 48..412)
    ctx.save();
    drawRoundRect(ctx, 538, 48, 224, 364, 10);
    ctx.fillStyle = 'rgba(15,23,42,0.48)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Smooth cross-fading windows for Steps 0..5
    var a0 = easeOutCubic(seg(p, 0.000, 0.035)) * (1 - easeOutCubic(seg(p, 0.140, 0.170)));
    var a1 = easeOutCubic(seg(p, 0.150, 0.180)) * (1 - easeOutCubic(seg(p, 0.290, 0.320)));
    var a2 = easeOutCubic(seg(p, 0.300, 0.330)) * (1 - easeOutCubic(seg(p, 0.440, 0.470)));
    var a3 = easeOutCubic(seg(p, 0.450, 0.480)) * (1 - easeOutCubic(seg(p, 0.590, 0.620)));
    var a4 = easeOutCubic(seg(p, 0.600, 0.635)) * (1 - easeOutCubic(seg(p, 0.865, 0.895)));
    var a5 = easeOutCubic(seg(p, 0.875, 0.910));

    drawFlashbackStep0(ctx, p, a0);
    drawFlashbackStep1(ctx, p, a1);
    drawFlashbackStep2(ctx, p, a2);
    drawFlashbackStep3(ctx, p, a3);
    drawFlashbackStep4(ctx, p, a4);
    drawFlashbackStep5(ctx, p, a5);
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-09-socp-pipeline'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var firedPortals = {};

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        // Strictly-In Cross-DOM Meteors (Right Sidebar -> Canvas, landing on left step pills)
        var portalDefs = [
          { blockIdx: 101, pStart: 0.160, pEnd: 0.27, direction: 'in', cids: ['O5', 'O6'],           wx: 62, wy: 128, color: '#f7b731' },
          { blockIdx: 102, pStart: 0.310, pEnd: 0.42, direction: 'in', cids: ['O2', 'C7'],           wx: 62, wy: 190, color: '#5eead4' },
          { blockIdx: 103, pStart: 0.460, pEnd: 0.57, direction: 'in', cids: ['C8', 'C10'],          wx: 62, wy: 252, color: '#a3e635' },
          { blockIdx: 104, pStart: 0.610, pEnd: 0.74, direction: 'in', cids: ['O3', 'O4'],           wx: 62, wy: 314, color: '#f7b731' },
          { blockIdx: 105, pStart: 0.880, pEnd: 0.96, direction: 'in', cids: ['C1', 'C2', 'C3', 'C6'], wx: 62, wy: 382, color: '#38bdf8' }
        ];

        for (var pi = 0; pi < portalDefs.length; pi++) {
          var pd = portalDefs[pi];
          if (p < pd.pStart - 0.04) {
            firedPortals[pd.blockIdx] = false;
          } else if (p >= pd.pStart && p <= pd.pEnd && !firedPortals[pd.blockIdx]) {
            firedPortals[pd.blockIdx] = true;
            if (root.STORY_BUS && typeof root.STORY_BUS.emit === 'function') {
              root.STORY_BUS.emit('socp_portal_launch', {
                sceneKey: 's68',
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

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle deep-space radial ambient glow
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.16)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        drawHeader(ctx, p);
        drawDerivationSheet(ctx, p);
        drawMemoryPanel(ctx, p);

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
