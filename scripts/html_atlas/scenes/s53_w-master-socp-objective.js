/**
 * Scene 53 (#w-master-socp-objective): 完整两期 DRO-CVaR 目标函数总装配
 * OR-Novice-First 3-Act Physical Cinema (duration: 24.0s, zoom = 1.0, ZERO PPT boxes, ZERO top title bar).
 *
 * Designed so a zero-OR freshman immediately grasps the entire two-stage DRO-CVaR SOCP
 * without intimidation (docs/study_guide.md §3.3 L735):
 *   Act 1 (0.00 -> 0.38): 「4 笔账相加压到最低」— 4 color-coded physical bill blocks drop one-by-one
 *     (① 防暴跌风险 / ② 交易手续费 / ③ 换月展期费 / ④ 防算错保险), lighting up ONLY their matching
 *     piece of the master objective rail, concluding「总目标 = 4 笔账之和越小越好」.
 *   Act 2 (0.38 -> 0.68): 「先锁死再破闸：静摩擦手刹」— Top lane shows a Calm Day where small red
 *     risk pull (0.018) is clamped motionless by the golden ratchet handbrake (0.062 = ρ + αc ->
 *     平静日躺平 x_t = 0, 零手续费 ✓); Bottom lane contrasts a Crisis Day where surging red pull
 *     (0.072 > 0.062) shatters the golden handbrake with applyImpactShake + drawImpactFlash +
 *     drawVignettePulse and ejects the defense position!
 *   Act 3 (0.68 -> 1.00): 「守住 3 条红线 → 光球滚碗出单」— Plain-Chinese walls (① 押金 ≤ 30% /
 *     ② 鲁棒蛋筒 ||x_k||_2 ≤ t_k / ③ 切尾记账 z_{k,s} ≥ 0) carve a smooth convex legal bowl;
 *     a glowing marble rolls instantaneously to the unique global bottom and spits out today's
 *     recommended order x_t^{raw}, with a subtle footer badge「616 变量 · 608 规则 · 毫秒出唯一解 ✓」.
 *
 * Registers: window.SCENE_STUDIO['w-master-socp-objective']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    pillBg: 'rgba(11,15,25,0.88)',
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
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 440;

  var SUBTITLES = [
    { p0: 0.00, p1: 0.14, text: '别怕长公式——它其实是一张「4 笔账总账单」：先放入第 1 笔红账「防暴跌风险」（5日与10日尾部平均亏损）。' },
    { p0: 0.14, p1: 0.28, text: '再依次计入第 2 笔蓝账「交易手续费」与第 3 笔橙账「换月展期费」，防止每天乱调仓或到期前白交双倍费。' },
    { p0: 0.28, p1: 0.38, text: '最后加上第 4 笔金账「防算错保险」（$\\rho$ 鲁棒半径）：总目标就是让 4 笔账之和越小越好！' },
    { p0: 0.38, p1: 0.52, text: '先看平静日：左侧小红风险拉力（$0.018$）远小于金色手刹阻力（$0.062=\\rho+\\alpha c$），仓位死锁 $x_t=0$、零手续费躺平。' },
    { p0: 0.52, p1: 0.63, text: '再看暴跌日：危机来袭，赤红风险拉力飙升至 $0.072 > 0.062$，瞬间掰开金色手刹弹出防御仓位！' },
    { p0: 0.63, p1: 0.82, text: '同时必须守住 3 条硬红线：两侧押金墙不超 $30\\%$、曲面鲁棒蛋筒兜底、底面如实切尾记账，围出一只光滑合法凸碗。' },
    { p0: 0.82, p1: 1.01, text: '光球落入合法凸碗瞬间滚到唯一全局谷底，毫秒级吐出今日最优建议仓位 $x_t^{\\text{raw}}$（616 变量 · 608 规则）！' }
  ];

  // Four sequential bill blocks for Act 1 (aligned cleanly inside x = 44..660, well clear of ||)
  var BILLS = [
    {
      id: 'risk', num: '①', label: '防暴跌风险', x: 106, color: C.crimson, bright: C.crimsonBright,
      t0: 0.02, t1: 0.09,
      expr: '$(1-w_{10\\text{d}})\\text{CVaR}_5+w_{10\\text{d}}\\text{CVaR}_{10}$'
    },
    {
      id: 'fee', num: '②', label: '交易手续费', x: 274, color: C.blue, bright: C.blueBright,
      t0: 0.09, t1: 0.16,
      expr: '$\\alpha c(u_1^++u_1^-)+\\beta\\alpha c(u_2^++u_2^-)$'
    },
    {
      id: 'roll', num: '③', label: '换月展期费', x: 442, color: C.amber, bright: C.amberBright,
      t0: 0.16, t1: 0.23,
      expr: '$\\beta_{\\text{roll}}\\cdot\\text{展期平旧}$'
    },
    {
      id: 'dro', num: '④', label: '防算错保险', x: 604, color: C.gold, bright: C.goldBright,
      t0: 0.23, t1: 0.30,
      expr: '$\\rho(t_1+\\beta t_2)$'
    }
  ];

  var MINI_LOSSES = [0.18, 0.30, 0.45, 0.62, 0.82, 1.00];

  // Deterministic shards flying off shattered golden ratchet handbrake
  var SHARDS = [];
  for (var si = 0; si < 12; si++) {
    var ang = (si / 12) * Math.PI * 2 + 0.19 * Math.sin(si * 2.9);
    SHARDS.push({
      vx: Math.cos(ang),
      vy: Math.sin(ang),
      dist: 34 + (si % 4) * 14,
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
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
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
      .replace(/\\(alpha|beta|rho|eta|nabla|cdot|odot|le|ge|in|to|pm|neq)/g, 'a')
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
    var hl = Math.min(headLen || 7, len * 0.45);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2;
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
  // Act 1: Four Iconic Physical Bill Glyphs (Open Dark Space, ZERO Bordered Cards)
  // ---------------------------------------------------------------------------
  function drawBillGlyph(ctx, id, cx, cy, t, boost) {
    ctx.save();
    ctx.translate(cx, cy);

    if (id === 'risk') {
      // Mini crimson CVaR laser-cut loss bars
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
      // Mini blue L1 turnover diamond + buy/sell orthogonal arrows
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
      // Mini amber T-5 rollover gate jumping from old contract to new contract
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
      // Mini golden 3D SOCP cone (防算错保险)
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
    var baseSize = 11.8;
    var minExpr = '$\\min$';
    var plusExpr = '$+$';

    function measureAll(sz) {
      var minM = measureMathSafe(ctx, minExpr, sz + 0.6);
      var plusM = measureMathSafe(ctx, plusExpr, sz);
      var gap = sz * 0.44;
      var items = [];
      var total = minM.w + gap * 1.1;
      for (var i = 0; i < BILLS.length; i++) {
        var tm = measureMathSafe(ctx, BILLS[i].expr, sz);
        items.push({ bill: BILLS[i], w: tm.w, h: tm.h });
        total += tm.w;
        if (i < BILLS.length - 1) total += plusM.w + gap * 1.15;
      }
      return { sz: sz, minW: minM.w, plusW: plusM.w, gap: gap, items: items, total: total };
    }

    var lay = measureAll(baseSize);
    if (lay.total > 630) {
      lay = measureAll(Math.max(9.4, baseSize * (630 / lay.total)));
    }

    // Center while keeping right edge safely left of top-right || pause button (x >= 664)
    var startX = Math.min((WORLD_W - lay.total) * 0.5, 650 - lay.total);
    var curX = startX;
    var minCx = curX + lay.minW * 0.5;
    curX += lay.minW + lay.gap * 1.1;

    var slots = [];
    var plusXs = [];
    for (var j = 0; j < lay.items.length; j++) {
      var it = lay.items[j];
      slots.push({
        bill: it.bill,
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
  // Act 1 Renderer: 4-Bill Ledger Drop -> Master Formula Illumination
  // ---------------------------------------------------------------------------
  function drawAct1FourBills(ctx, p, t, layout, alpha) {
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha *= alpha;

    // Subtle open horizontal summation tray rail at y = 204 (NO boxed cards)
    var trayY = 204;
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(40, trayY);
    ctx.lineTo(668, trayY);
    ctx.stroke();

    // Draw the 4 dropping physical bill blocks one by one
    for (var i = 0; i < BILLS.length; i++) {
      var b = BILLS[i];
      var sl = layout.slots[i];
      var dropU = seg(p, b.t0, b.t1);
      var easeDrop = easeOutBack(dropU);

      // Gently hovering above before drop, then dropping smoothly to rest on trayY
      var restY = 148;
      var curY = dropU <= 0 ? (68 + Math.sin(t * 2.2 + i) * 2.5) : lerp(68, restY, easeDrop);
      var blockA = dropU <= 0 ? 0.34 : clamp01(dropU * 2.2);
      var boost = (dropU > 0.1 && dropU < 1) ? 1.0 : 0.2;

      ctx.save();
      ctx.globalAlpha *= blockA;

      // Clean open top color bar accent (NO 4-sided PPT card box!)
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(b.x - 42, curY - 40);
      ctx.lineTo(b.x + 42, curY - 40);
      ctx.stroke();

      // Physical glyph
      drawBillGlyph(ctx, b.id, b.x, curY - 6, t, boost);

      // Crisp 4-char novice tag directly below glyph
      drawTag(ctx, b.num + ' ' + b.label, b.x, curY + 36, {
        size: 11.5, color: b.bright, weight: '700'
      });
      ctx.restore();

      // Glowing color beam linking landed bill block straight down to its formula segment
      if (dropU > 0.65) {
        var beamU = clamp01((dropU - 0.65) / 0.35);
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.globalAlpha *= 0.45 * beamU;
        ctx.lineWidth = 1.5;
        setDashSafe(ctx, [3, 3]);
        ctx.beginPath();
        ctx.moveTo(b.x, trayY + 2);
        var midY = lerp(trayY + 2, sl.y - 20, 0.5);
        ctx.bezierCurveTo(b.x, midY, sl.cx, midY, sl.cx, lerp(trayY + 2, sl.y - 20, beamU));
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();
      }

      // Plus sign hovering cleanly between landed bill blocks on the tray
      if (i < BILLS.length - 1) {
        var nextDrop = seg(p, BILLS[i + 1].t0 + 0.02, BILLS[i + 1].t1);
        if (nextDrop > 0.05) {
          drawTag(ctx, '+', (b.x + BILLS[i + 1].x) * 0.5, restY - 4, {
            size: 15, color: C.slate, alpha: nextDrop * 0.85
          });
        }
      }
    }

    // Bottom novice summary takeaway once all 4 blocks have landed (p = 0.29..0.38)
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

      drawTag(ctx, '总目标 = 4 笔账之和越小越好', (layout.startX + layout.endX) * 0.5, bracketY + 32, {
        size: 14, color: C.goldBright, alpha: sumU, weight: '700'
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 2: Calm Day (Handbrake Locked x_t=0) vs Crisis Day (Handbrake Shattered!)
  // ---------------------------------------------------------------------------
  function drawCoiledSpring(ctx, x1, x2, y, coils, amp, color, lw, glowAlpha) {
    var len = Math.max(18, x2 - x1);
    ctx.save();
    if (glowAlpha > 0.02) {
      ctx.strokeStyle = color;
      ctx.globalAlpha *= glowAlpha;
      ctx.lineWidth = lw + 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y);
      for (var i = 1; i < coils; i++) {
        ctx.lineTo(x1 + (i / coils) * len, y + (i % 2 === 0 ? -amp : amp));
      }
      ctx.lineTo(x2, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y);
    for (var j = 1; j < coils; j++) {
      ctx.lineTo(x1 + (j / coils) * len, y + (j % 2 === 0 ? -amp : amp));
    }
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawRatchetJaws(ctx, cx, cy, sep, tilt, alpha) {
    if (alpha <= 0.01) return;
    function oneJaw(side) {
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(cx, cy + side * (15 + sep));
      ctx.rotate(-side * tilt);
      ctx.fillStyle = side < 0 ? 'rgba(247,183,49,0.26)' : 'rgba(251,146,60,0.26)';
      ctx.strokeStyle = side < 0 ? C.gold : C.amber;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      var jawL = -24;
      var jawR = 24;
      ctx.moveTo(jawL, side * 12);
      ctx.lineTo(jawR, side * 12);
      ctx.lineTo(jawR, 0);
      var teeth = 5;
      var step = (jawR - jawL) / teeth;
      for (var ti = teeth - 1; ti >= 0; ti--) {
        var xMid = jawL + (ti + 0.5) * step;
        var xLeft = jawL + ti * step;
        var depth = ti === 2 ? 5.5 : 9;
        ctx.lineTo(xMid, -side * depth);
        ctx.lineTo(xLeft, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    oneJaw(-1);
    oneJaw(1);
  }

  function drawAct2HandbrakeContrast(ctx, p, t, alpha) {
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha *= alpha;

    var clampX = 372;
    var rightWallX = 636;

    // -------------------------------------------------------------------------
    // UPPER LANE: 平静日 (Active 0.39..0.52, stays calmly anchored at 0.78 alpha)
    // -------------------------------------------------------------------------
    var calmIn = easeOutCubic(seg(p, 0.39, 0.45));
    var calmY = 166;
    var calmDim = p > 0.52 ? lerp(1.0, 0.76, easeOutCubic(seg(p, 0.52, 0.57))) : 1.0;

    if (calmIn > 0.01) {
      ctx.save();
      ctx.globalAlpha *= calmIn * calmDim;

      drawTag(ctx, '平静日', 56, calmY, { size: 12.5, color: C.emeraldBright, align: 'center', weight: '700' });

      // Horizontal guide rail
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(116, calmY);
      ctx.lineTo(rightWallX, calmY);
      ctx.stroke();

      // Gentle small crimson risk pull spring (0.018 — weak!)
      var calmWinchX = 248;
      ctx.strokeStyle = C.crimson;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(calmWinchX, calmY - 16);
      ctx.lineTo(calmWinchX, calmY + 16);
      ctx.stroke();

      var gentleTug = Math.sin(t * 7.5) * 1.2;
      drawCoiledSpring(ctx, calmWinchX + 3, clampX - 16 + gentleTug, calmY, 8, 7.5, C.crimsonBright, 2.0, 0.14);

      // Right handbrake anchor strut
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(clampX + 24, calmY);
      ctx.lineTo(rightWallX, calmY);
      ctx.stroke();
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(rightWallX, calmY - 18);
      ctx.lineTo(rightWallX, calmY + 18);
      ctx.stroke();

      // Golden ratchet handbrake tightly clamped around x_t = 0
      drawRatchetJaws(ctx, clampX, calmY, 0, 0, 1.0);

      // Locked x_t marble
      drawGlowAura(ctx, clampX, calmY, 22, C.gold, 0.30);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(clampX, calmY, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawMathSafe(ctx, '$x_t$', clampX, calmY, { size: 11.5, color: C.ivory, align: 'center' });

      // Crisp novice annotations (zero collision)
      drawTag(ctx, '微弱拉力 0.018', 240, calmY - 34, { size: 11, color: C.crimsonBright, align: 'center' });
      drawTag(ctx, '手刹阻力 0.062', 494, calmY - 34, { size: 11, color: C.goldBright, align: 'center' });
      drawMathSafe(ctx, '$(\\rho + \\alpha c)$', 576, calmY - 34, { size: 10.5, color: C.amberBright, align: 'left' });

      // Calm verdict line cleanly below track
      var calmVerdictA = easeOutCubic(seg(p, 0.43, 0.48));
      drawTag(ctx, '平静日躺平', 300, calmY + 42, { size: 11.5, color: C.emeraldBright, align: 'right', alpha: calmVerdictA });
      drawMathSafe(ctx, '$x_t = 0$', 342, calmY + 42, { size: 12, color: C.ivory, align: 'center', alpha: calmVerdictA });
      drawTag(ctx, '（零手续费 ✓）', 382, calmY + 42, { size: 11.5, color: C.emeraldBright, align: 'left', alpha: calmVerdictA });

      ctx.restore();
    }

    // Subtle open horizontal separator between Calm Day & Crisis Day
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    setDashSafe(ctx, [4, 6]);
    ctx.beginPath();
    ctx.moveTo(40, 232);
    ctx.lineTo(680, 232);
    ctx.stroke();
    setDashSafe(ctx, []);

    // -------------------------------------------------------------------------
    // LOWER LANE: 暴跌日 (Charges 0.50..0.535, shatters jaws at 0.535..0.64!)
    // -------------------------------------------------------------------------
    var crisisIn = easeOutCubic(seg(p, 0.49, 0.53));
    var crisisY = 324;

    if (crisisIn > 0.01) {
      var tension = easeInOutCubic(seg(p, 0.50, 0.538));
      var snapU = seg(p, 0.535, 0.64);
      var breakout = easeOutCubic(snapU);
      var flashU = seg(p, 0.532, 0.605);
      var jawBlow = easeOutCubic(seg(p, 0.535, 0.60));

      var tremble = snapU <= 0.01 ? Math.sin(t * 50) * 2.5 * tension : 0;
      var puckX = clampX - Math.pow(breakout, 1.3) * 136 + tremble;

      ctx.save();
      ctx.globalAlpha *= crisisIn;

      drawTag(ctx, '暴跌日', 56, crisisY, { size: 12.5, color: C.crimsonBright, align: 'center', weight: '700' });

      // Horizontal guide rail
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(116, crisisY);
      ctx.lineTo(rightWallX, crisisY);
      ctx.stroke();

      // Left blazing crimson crisis winch
      var crisisWinchX = 116;
      drawGlowAura(ctx, crisisWinchX, crisisY, 26 + 14 * tension, C.crimson, 0.30 + 0.25 * tension);
      ctx.strokeStyle = C.crimsonBright;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(crisisWinchX, crisisY - 22);
      ctx.lineTo(crisisWinchX, crisisY + 22);
      ctx.stroke();

      // Thick blazing red spring ripping x_t leftward!
      drawCoiledSpring(ctx, crisisWinchX + 4, puckX - 16, crisisY, 12, lerp(12, 7.5, tension) + breakout * 4, C.crimsonBright, 3.0, 0.36);

      // Right handbrake anchor strut
      ctx.strokeStyle = 'rgba(251,146,60,' + lerp(0.85, 0.30, breakout).toFixed(2) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(clampX + 24, crisisY);
      ctx.lineTo(rightWallX, crisisY);
      ctx.stroke();
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(rightWallX, crisisY - 18);
      ctx.lineTo(rightWallX, crisisY + 18);
      ctx.stroke();

      // Golden jagged handbrake jaws violently blowing apart around clampX!
      drawRatchetJaws(ctx, clampX, crisisY, jawBlow * 34, jawBlow * 0.46, lerp(1.0, 0.40, seg(p, 0.59, 0.65)));

      // Motion wake behind marble after tearing free
      if (breakout > 0.04) {
        ctx.save();
        var tg = typeof ctx.createLinearGradient === 'function'
          ? ctx.createLinearGradient(puckX, crisisY, clampX, crisisY)
          : C.crimsonBright;
        if (typeof tg !== 'string') {
          tg.addColorStop(0, 'rgba(255,121,97,0.75)');
          tg.addColorStop(1, 'rgba(239,83,80,0)');
        }
        ctx.strokeStyle = tg;
        ctx.lineWidth = 8.5 * (1 - breakout * 0.25);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(puckX + 10, crisisY);
        ctx.lineTo(clampX, crisisY);
        ctx.stroke();
        ctx.restore();
      }

      // One-shot shatter shockwave + drawImpactFlash + flying golden shards
      if (flashU > 0.005 && flashU < 0.995) {
        var sEase = easeOutCubic(flashU);
        var fade = Math.sin(flashU * Math.PI);
        ctx.save();
        ctx.strokeStyle = C.goldBright;
        ctx.globalAlpha *= fade * 0.90;
        ctx.lineWidth = lerp(3.2, 0.8, sEase);
        ctx.beginPath();
        ctx.arc(clampX, crisisY, lerp(16, 86, sEase), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, clampX, crisisY, 52, flashU, { color: C.crimsonBright, sparks: 10 });
        }

        for (var k = 0; k < SHARDS.length; k++) {
          var sh = SHARDS[k];
          ctx.save();
          ctx.globalAlpha *= (1 - flashU);
          ctx.fillStyle = sh.gold ? C.goldBright : C.crimsonBright;
          ctx.beginPath();
          ctx.arc(clampX + sh.vx * sh.dist * sEase, crisisY + sh.vy * sh.dist * sEase, lerp(2.6, 0.8, sEase), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Active x_t marble tearing out of shattered jaws
      drawGlowAura(ctx, puckX, crisisY, 28, C.crimsonBright, 0.45);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = C.crimsonBright;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(puckX, crisisY, 15.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawMathSafe(ctx, '$x_t$', puckX, crisisY, { size: 12, color: C.ivory, align: 'center' });

      // Crisp non-overlapping crisis labels (strictly clear of flying jaws!)
      drawTag(ctx, '暴跌拉力 0.072 > 0.062', 206, 268, { size: 11.5, color: C.crimsonBright, align: 'center' });
      if (snapU > 0.04) {
        drawTag(ctx, '手刹掰开！', 524, 268, { size: 11.5, color: C.goldBright, align: 'center', alpha: clamp01(snapU * 4) });
        drawTag(ctx, '弹出防御仓位', 348, 396, { size: 12, color: C.crimsonBright, align: 'right', alpha: clamp01(snapU * 3) });
        drawMathSafe(ctx, '$x_t \\neq 0$', 390, 396, { size: 12, color: C.ivory, align: 'center', alpha: clamp01(snapU * 3) });
      }

      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 3: 守住 3 条红线 -> 3 Glowing Walls Carve Smooth Convex Bowl -> Marble -> x_t^{raw}
  // ---------------------------------------------------------------------------
  function drawMiniWallGlyph(ctx, kind, cx, cy, alpha) {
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

  function drawAct3ThreeWallsAndBowl(ctx, p, t) {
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
    // LEFT COLUMN: 守住 3 条红线 (Uniformly bright >= 0.92 at p=0.90, exact 0.12|x_fut| notation)
    // -------------------------------------------------------------------------
    drawTag(ctx, '守住 3 条红线', 34, 112, { size: 13, color: C.goldBright, align: 'left', alpha: appearU });
    ctx.strokeStyle = 'rgba(247,183,49,' + (0.50 * appearU).toFixed(2) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(36, 130);
    ctx.lineTo(36, lerp(130, 326, appearU));
    ctx.stroke();

    // Wall ①: 押金 ≤ 30%
    drawMiniWallGlyph(ctx, 'margin', 56, 162, w1U);
    drawTag(ctx, '① 押金 ≤ 30%', 74, 152, { size: 12, color: C.amberBright, align: 'left', alpha: w1U });
    drawMathSafe(ctx, '$0.12\\,|x_k^{\\text{fut}}| + \\frac{P_t}{S_t}\\,x_k^{\\text{put}} \\le 0.30$', 74, 176, {
      size: 10.4, color: C.text, align: 'left', alpha: w1U * 0.94
    });

    // Wall ②: 鲁棒蛋筒
    drawMiniWallGlyph(ctx, 'cone', 56, 232, w2U);
    drawTag(ctx, '② 鲁棒蛋筒', 74, 222, { size: 12, color: C.goldBright, align: 'left', alpha: w2U });
    drawMathSafe(ctx, '$\\|x_k\\|_2 \\le t_k$', 74, 244, {
      size: 11.0, color: C.text, align: 'left', alpha: w2U * 0.94
    });

    // Wall ③: 切尾记账
    if (w3U > 0.01) {
      drawMiniWallGlyph(ctx, 'hinge', 56, 300, w3U);
      drawTag(ctx, '③ 切尾记账', 74, 290, { size: 12, color: C.crimsonBright, align: 'left', alpha: w3U });
      drawMathSafe(ctx, '$z_{k,s} \\ge (L_{k,s} - \\eta_k)^+,\\; z \\ge 0$', 74, 312, {
        size: 10.4, color: C.text, align: 'left', alpha: w3U * 0.94
      });
    }

    // -------------------------------------------------------------------------
    // CENTER HERO: 1:1 Geometry Mapping:
    //   ① = BOTH left & right vertical amber margin walls
    //   ② = The glowing curved golden-emerald convex bowl / cone shell itself
    //   ③ = The crimson horizontal floor plane at the base
    // -------------------------------------------------------------------------
    var bowlCx = 424;
    var bowlBotY = 304;
    var bowlHalfW = 92;
    var bowlH = 128;
    var bowlRimY = bowlBotY - bowlH; // 176

    function bowlYAt(u) {
      return bowlBotY - bowlH * u * u;
    }

    // ① BOTH Symmetric Vertical Amber Margin Walls (押金 ≤ 30% 左右红线墙)
    if (w1U > 0.01) {
      var lxWall = lerp(bowlCx - bowlHalfW - 34, bowlCx - bowlHalfW - 10, w1U);
      var rxWall = lerp(bowlCx + bowlHalfW + 34, bowlCx + bowlHalfW + 10, w1U);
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

    // ③ Bottom Crimson Horizontal Floor Plane (切尾记账 z >= 0)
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

    // ② Smooth Luminous Convex Bowl / SOCP Cone Shell itself!
    if (bowlU > 0.01) {
      ctx.save();
      ctx.globalAlpha *= bowlU;

      // Soft translucent bowl interior fill (golden-emerald SOCP cone interior)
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

      // Subtle conical horizontal cross-section ring (visually linking to ② 鲁棒蛋筒!)
      var midBowlY = bowlYAt(0.62);
      ctx.strokeStyle = 'rgba(247,183,49,0.36)';
      ctx.lineWidth = 1.2;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      drawEllipseSafe(ctx, bowlCx, midBowlY, bowlHalfW * 0.62, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      setDashSafe(ctx, []);

      // Outer glowing bowl curve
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

      // Crisp inner golden-emerald convex shell curve
      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Top rim ellipse accent for 3D cone/bowl depth
      ctx.strokeStyle = 'rgba(253,230,138,0.40)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      drawEllipseSafe(ctx, bowlCx, bowlRimY, bowlHalfW, 10, 0, Math.PI * 2);
      ctx.stroke();

      drawTag(ctx, '合法凸碗', bowlCx, bowlRimY - 22, { size: 11.5, color: C.emeraldBright });

      // Explicit ② callout pointing directly onto the curved bowl/cone shell (strictly above output stream)!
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

    // Glowing Marble Rolling Smoothly to Unique Global Bottom!
    if (rollU > 0.005) {
      // Damped harmonic roll settling cleanly at u = 0 by rollU = 0.85
      var uCur = rollU >= 0.85 ? 0 : (-0.82 * Math.exp(-4.6 * rollU) * Math.cos(5.4 * rollU));
      var mx = bowlCx + uCur * bowlHalfW;
      var my = bowlYAt(uCur) - 8;

      // Glowing roll trail along bowl interior
      ctx.save();
      ctx.strokeStyle = C.goldBright;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      var trailSteps = 16;
      for (var ts = 0; ts <= trailSteps; ts++) {
        var su = Math.max(0, rollU - (1 - ts / trailSteps) * 0.22);
        var tu = su >= 0.85 ? 0 : (-0.82 * Math.exp(-4.6 * su) * Math.cos(5.4 * su));
        var tx = bowlCx + tu * bowlHalfW;
        var ty = bowlYAt(tu) - 8;
        if (ts === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.restore();

      // Lock flash when marble settles at unique global bottom
      if (lockFlashU > 0.01 && lockFlashU < 0.99 && typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, bowlCx, bowlBotY - 8, 44, lockFlashU, { color: C.goldBright, sparks: 8 });
      }

      // Luminous rolling marble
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
        drawTag(ctx, '唯一谷底', bowlCx, bowlBotY + 38, { size: 11, color: C.goldBright, alpha: botA });
      }
    }

    // -------------------------------------------------------------------------
    // RIGHT OUTPUT: Spits Out Today's Clean Order Orb x_t^{raw}
    // -------------------------------------------------------------------------
    var outA = clamp01(outU);
    if (outA > 0.01) {
      var orbX = 640;
      var orbY = 238;
      var orbR = 28 * lerp(0.55, 1.0, outA);

      // Curved luminous ejection stream from unique bottom -> x_t^{raw} orb
      ctx.save();
      var p0 = { x: bowlCx + 10, y: bowlBotY - 8 };
      var p1 = { x: 540, y: bowlBotY - 8 };
      var p2 = { x: 556, y: orbY };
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
      drawTag(ctx, '今日建议仓位', orbX, orbY + 42, { size: 11, color: C.emeraldBright, align: 'center', alpha: outA });
    }

    // -------------------------------------------------------------------------
    // SUBTLE BOTTOM ENGINE BADGE (NO alien striped matrix, NO bordered box!)
    // -------------------------------------------------------------------------
    var footA = easeOutCubic(seg(p, 0.82, 0.90));
    if (footA > 0.01) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,' + (0.18 * footA).toFixed(2) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(154, 384);
      ctx.lineTo(566, 384);
      ctx.stroke();
      ctx.restore();

      drawTag(ctx, '616 变量 · 608 规则 · 毫秒出唯一解 ✓', WORLD_W * 0.5, 404, {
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

        // Deterministic micro camera shake right at Act 2 Crisis handbrake shatter peak
        var shatterShakeU = seg(p, 0.532, 0.595);
        var shakeImpulse = (shatterShakeU > 0 && shatterShakeU < 1) ? Math.sin(shatterShakeU * Math.PI) : 0;
        var shakeHandle = (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 3.6, freq: 46 })
          : null;

        // =====================================================================
        // MASTER OBJECTIVE RAIL (Starts at y=306 in Act 1 -> Glides up to y=52!)
        // =====================================================================
        var ascendU = easeInOutCubic(seg(p, 0.36, 0.42));
        var railY = lerp(306, 52, ascendU);
        var layout = computeMasterRailLayout(ctx, railY);

        var focusY = p < 0.38 ? 200 : (p < 0.68 ? 245 : 250);
        drawGlowAura(ctx, WORLD_W * 0.5, focusY, 270, C.gold, 0.042);

        // Subtle horizontal guide rail under master equation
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
          var b = sl.bill;
          var litU = seg(p, b.t1 - 0.02, b.t1 + 0.03);

          if (litU <= 0.01) {
            // Subtle dashed waiting underline slot
            ctx.save();
            ctx.strokeStyle = b.color;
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
            drawGlowAura(ctx, sl.cx, railY, sl.w * 0.45, b.color, 0.10 * termA);
            drawMathSafe(ctx, b.expr, sl.cx, railY, {
              size: layout.sz,
              color: b.bright,
              align: 'center',
              alpha: termA
            });

            ctx.save();
            ctx.strokeStyle = b.color;
            ctx.globalAlpha = 0.88 * termA;
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.moveTo(sl.xL + 2, railY + 17);
            ctx.lineTo(sl.xR - 2, railY + 17);
            ctx.stroke();
            ctx.restore();

            // Sleek horizontal underline flare strictly on y = railY + 17 at snap moment
            var flareAge = seg(p, b.t1 - 0.01, b.t1 + 0.045);
            if (flareAge > 0 && flareAge < 1) {
              drawUnderlineFlare(ctx, sl.cx, railY + 17, lerp(10, sl.w * 0.46, easeOutCubic(flareAge)), b.bright, Math.sin(flareAge * Math.PI));
            }
          }

          if (i < layout.plusXs.length) {
            var nextBill = layout.slots[i + 1].bill;
            var plusA = easeOutCubic(seg(p, nextBill.t1 - 0.02, nextBill.t1 + 0.02)) * eqDim;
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
        // ACT 1: 4 BILL BLOCKS DROP ONE BY ONE
        // =====================================================================
        var act1Out = 1 - easeInOutCubic(seg(p, 0.35, 0.40));
        drawAct1FourBills(ctx, p, t, layout, act1Out);

        // =====================================================================
        // ACT 2: CALM HANDBRAKE LOCK vs CRISIS HANDBRAKE SHATTER
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.38, 0.43));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.60, 0.64));
        drawAct2HandbrakeContrast(ctx, p, t, act2In * act2Out);

        // =====================================================================
        // ACT 3: 3 RED-LINE WALLS CARVE SMOOTH CONVEX BOWL -> MARBLE -> x_t^{raw}
        // =====================================================================
        drawAct3ThreeWallsAndBowl(ctx, p, t);

        if (shakeHandle) shakeHandle.restore(ctx);

        if (shakeImpulse > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, WORLD_W, WORLD_H, shakeImpulse * 0.85, C.crimson);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
