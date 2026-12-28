/**
 * Scene 68 (#w-sec33-09-socp-pipeline): 全流程：原始极小极大问题五步化为标准 SOCP
 * Duration: 40.0 s | Stage: 780x440 | zoom = 1.0 | Dark full-bleed #060910 (Wave R23D Coexistence Slow-Evolution)
 * 本幕唯一使命：慢节奏并存对照每一步等价转化（先旧新同屏对比，再划线爆裂替换），看清四个障碍如何逐步化为 616 变量、608 主约束的标准 SOCP。
 *
 * Step Schedule (40.0 s):
 *   - Step 0 (0.000-0.140, 5.6 s): 承接 s67 (y=150) -> 完整原始极小极大问题 + 高亮障碍 ①②③（④ 虚影），账本 4 / 2
 *   - Step 1 (0.140-0.290, 6.0 s): 强对偶 + 两期保守上界 — 中景并存停留 3.0s（旧 sup_Q CVaR^Q <=> 新 CVaR^P_hat + rho(||x_t||_2 + 0.80||x_{t+1}||_2)）-> 划线爆裂替换，点亮 ④
 *   - Step 2 (0.290-0.440, 6.0 s): CVaR 线性化（RU epigraph）— 中景并存停留 2.9s（旧 CVaR <=> 新 eta + (1/15) sum z_s + 600 条不等式）-> 划线爆裂 + 瀑布落账（4->606 / 2->602）
 *   - Step 3 (0.440-0.590, 6.0 s): L1 非负拆分 — 中景并存停留 2.9s（旧 |Delta x| <=> 新 u^+ + u^- + 等式）-> 划线爆裂替换（606->614 / 602->606）
 *   - Step 4 (0.590-0.770, 7.2 s): epigraph -> 二阶锥（重点放慢！）— 中景并存停留 3.7s（旧 rho(||x_t||_2 + 0.80||x_{t+1}||_2) <=> 新 rho(t_1 + 0.80 t_2) + 两只 3D 金锥 Q^3）-> 划线爆裂替换（614->616 / 606->608）
 *   - Step 5 (0.770-1.000, 9.2 s): 0.77-0.90 四块已转化具体项与标准 SOCP 模板彩色连线一一对应；0.90-1.00 收拢为纯净标准 SOCP + 616/608 金色脉冲
 *
 * Registers: window.SCENE_STUDIO['w-sec33-09-socp-pipeline']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 40.0;

  // Strict Visual Bible §1.2 Lifetime Color Mapping
  var C = {
    bg: '#060910',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    gold: '#f7b731',
    goldBright: '#fde68a',
    lime: '#a3e635',
    limeBright: '#d9f99d',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    slateBright: '#cbd5e1',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SANS = '"PingFang SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif';
  var NUM_FONT = 'KaTeX_Main, "Segoe UI", "Microsoft YaHei", sans-serif';

  // 5 consolidated formal subtitles aligned to pipeline steps [0.000, 1.010)
  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.290,
      text: '现在我们来回顾完整的数学转化链条。原始的两期分布鲁棒问题包含无穷维极值 $\\sup_Q$、需要排序的 CVaR 以及绝对值换手成本这三大障碍。第 1 步，我们借助强对偶定理与两期保守上界彻底消去 $\\sup_Q$，将其改写为名义 CVaR 加上分离范数项 $\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$；此时核心变量仍为 $4$ 个，而新出现的范数根号项则成为第四项障碍。'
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

  // Deterministic 600-line waterfall particles for Step 2 (z_s >= L^{(s)} - eta)
  var WATERFALL = (function () {
    var arr = [];
    var seed = 20261227;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (var i = 0; i < 600; i++) {
      var group = i < 300 ? 0 : 1;
      var u = (i % 300) / 300;
      arr.push({
        group: group,
        delay: u * 0.52 + rand() * 0.14,
        speed: 0.30 + rand() * 0.12,
        xStart: group === 0 ? (210 + (rand() - 0.5) * 120) : (405 + (rand() - 0.5) * 125),
        xTarget: (i % 2 === 0) ? (300 + (rand() - 0.5) * 76) : (480 + (rand() - 0.5) * 76),
        len: 8 + rand() * 14,
        alpha: 0.18 + rand() * 0.28
      });
    }
    return arr;
  })();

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

  function mixColor(hexA, hexB, t) {
    var u = clamp01(t);
    var a = hexToRgb(hexA);
    var b = hexToRgb(hexB);
    var r = Math.round(lerp(a[0], b[0], u));
    var g = Math.round(lerp(a[1], b[1], u));
    var bl = Math.round(lerp(a[2], b[2], u));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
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

  // Borderless dark feather halo behind floating text (Visual Bible §1.1)
  function drawSoftDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / Math.max(1, rx));
    var g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.76 * alpha).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.42 * alpha).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Crisp double-bar equivalence glyph (⟺) rendered cleanly in Canvas
  function drawEquivArrow(ctx, cx, cy, alpha, color) {
    if (alpha <= 0.01) return;
    var col = color || C.goldBright;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Double horizontal shaft
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 2.6);
    ctx.lineTo(cx + 10, cy - 2.6);
    ctx.moveTo(cx - 10, cy + 2.6);
    ctx.lineTo(cx + 10, cy + 2.6);
    ctx.stroke();

    // Left arrowhead
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 6.2);
    ctx.lineTo(cx - 14.5, cy);
    ctx.lineTo(cx - 8, cy + 6.2);
    ctx.stroke();

    // Right arrowhead
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy - 6.2);
    ctx.lineTo(cx + 14.5, cy);
    ctx.lineTo(cx + 8, cy + 6.2);
    ctx.stroke();

    ctx.restore();
  }

  // Crisp animated CRIMSON slash strikethrough across retired old expression
  function drawStrikeSlash(ctx, cx, cy, halfW, prog, alpha) {
    if (prog <= 0.01 || alpha <= 0.01) return;
    var x0 = cx - halfW - 6;
    var x1 = lerp(x0, cx + halfW + 6, clamp01(prog));
    var y0 = cy + 6;
    var y1 = lerp(y0, cy - 6, clamp01(prog));

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = C.crimson;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  // Crisp colored vertical/curved mapping arrow for Step 5A
  function drawMapArrow(ctx, x0, y0, x1, y1, color, prog, alpha) {
    if (prog <= 0.01 || alpha <= 0.01) return;
    var curX = lerp(x0, x1, prog);
    var curY = lerp(y0, y1, prog);
    var ang = Math.atan2(y1 - y0, x1 - x0);
    var hl = 6.5;

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(curX, curY);
    ctx.stroke();

    if (prog > 0.35) {
      ctx.beginPath();
      ctx.moveTo(curX, curY);
      ctx.lineTo(curX - hl * Math.cos(ang - 0.45), curY - hl * Math.sin(ang - 0.45));
      ctx.lineTo(curX - hl * Math.cos(ang + 0.45), curY - hl * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft glowing ellipse halo for solver obstacles
  function drawObstacleGlow(ctx, cx, cy, halfW, halfH, color, alpha, dashed) {
    if (alpha <= 0.01) return;
    var rx = Math.max(13, halfW + 5);
    var ry = Math.max(10, halfH + 3.5);

    ctx.save();
    ctx.translate(cx, cy);

    ctx.save();
    ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx * 1.18);
    g.addColorStop(0, rgbaHex(color, 0.24 * alpha));
    g.addColorStop(0.65, rgbaHex(color, 0.09 * alpha));
    g.addColorStop(1, rgbaHex(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = rgbaHex(color, (dashed ? 0.55 : 0.84) * alpha);
    ctx.lineWidth = dashed ? 1.2 : 1.5;
    if (dashed) setDashSafe(ctx, [4, 3]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (dashed) setDashSafe(ctx, []);

    ctx.restore();
  }

  // Miniature GOLD disk icon (persistent radius-0.05 object)
  function drawMiniGoldDisk(ctx, cx, cy, r, alpha) {
    if (alpha <= 0.01 || r <= 0.5) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.2);
    g.addColorStop(0, rgbaHex(C.gold, 0.48));
    g.addColorStop(0.55, rgbaHex(C.gold, 0.18));
    g.addColorStop(1, rgbaHex(C.gold, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rgbaHex(C.gold, 0.22);
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.78, cy - r * 0.45);
    ctx.stroke();

    ctx.fillStyle = C.goldBright;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Miniature 3D GOLD second-order cone icon Q^3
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
      ctx.strokeStyle = rgbaHex(C.gold, isFront ? 0.56 : 0.22);
      ctx.lineWidth = isFront ? 1.0 : 0.7;
      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(gx, gy);
      ctx.stroke();
    }

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(apexX - radX, topY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(apexX + radX, topY);
    ctx.stroke();

    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(apexX, topY, radX, radY, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rgbaHex(C.ivory, 0.85);
    ctx.lineWidth = 1.05;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(apexX, topY - 3);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(apexX, topY, 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Small crisp LIME equality glyph (=)
  function drawMiniEqGlyph(ctx, cx, cy, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = C.lime;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 4);
    ctx.lineTo(cx + 11, cy - 4);
    ctx.moveTo(cx - 11, cy + 4);
    ctx.lineTo(cx + 11, cy + 4);
    ctx.stroke();
    ctx.restore();
  }

  // Small crisp SLATE half-space wall glyph (<=)
  function drawMiniHalfspaceGlyph(ctx, cx, cy, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = 'rgba(203,213,225,0.20)';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy + 10);
    ctx.lineTo(cx + 11, cy - 10);
    ctx.lineTo(cx + 14, cy + 10);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = C.slateBright;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy + 10);
    ctx.lineTo(cx + 11, cy - 10);
    ctx.stroke();

    ctx.lineWidth = 1.0;
    ctx.strokeStyle = 'rgba(203,213,225,0.82)';
    for (var i = -1; i <= 1; i++) {
      var px = cx + i * 6;
      var py = cy - i * 5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 3.5, py + 4.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Measure & lay out an inline row of segments centered at cx
  function measureRow(ctx, items, baseSize, maxWidth) {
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
    var cursor = -total * 0.5;
    for (i = 0; i < items.length; i++) {
      positions.push({
        id: items[i].id || '',
        expr: items[i].expr,
        color: items[i].color || C.text,
        weight: items[i].weight || 'normal',
        alpha: items[i].alpha !== undefined ? items[i].alpha : 1,
        dy: items[i].dy || 0,
        scale: items[i].scale !== undefined ? items[i].scale : 1,
        xLeft: cursor,
        xCenter: cursor + widths[i] * 0.5,
        width: widths[i]
      });
      cursor += widths[i] + (items[i].gap || 0);
    }

    return {
      size: size,
      totalWidth: total,
      items: positions
    };
  }

  function findSlot(row, id) {
    for (var i = 0; i < row.items.length; i++) {
      if (row.items[i].id === id) return row.items[i];
    }
    return null;
  }

  function drawRow(ctx, row, cx, cy, rowAlpha) {
    if (rowAlpha <= 0.01) return;
    for (var i = 0; i < row.items.length; i++) {
      var it = row.items[i];
      var a = rowAlpha * it.alpha;
      if (a <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha *= a;
      var px = cx + it.xCenter;
      var py = cy + it.dy;
      if (it.scale !== 1) {
        ctx.translate(px, py);
        ctx.scale(it.scale, it.scale);
        root.drawMath(ctx, it.expr, 0, 0, {
          size: row.size,
          color: it.color,
          weight: it.weight,
          align: 'center',
          baseline: 'middle'
        });
      } else {
        root.drawMath(ctx, it.expr, px, py, {
          size: row.size,
          color: it.color,
          weight: it.weight,
          align: 'center',
          baseline: 'middle'
        });
      }
      ctx.restore();
    }
  }

  // Generic Midground Side-by-Side Coexistence Comparison Drawer (NO PPT box!)
  //   Old (left, CRIMSON)  <=>  New (right, signature color)
  //   1) Coexistence hold -> 2) CRIMSON slash strike -> 3) ImpactFlash burst & exit
  function drawCoexistenceStage(ctx, cfg) {
    var envA = cfg.envA;
    if (envA <= 0.01) return;

    var mainY = cfg.mainY || 224;
    var eyeY = mainY - 30;
    var subY = cfg.subY || (mainY + 34);
    var size = cfg.size || 13.8;
    var arrowGap = 46;

    var mOld = root.measureMath(ctx, cfg.oldExpr, { size: size });
    var mNew = root.measureMath(ctx, cfg.newExpr, { size: size });
    var extraIconW = cfg.iconW || 0;
    var totalW = mOld.width + arrowGap + extraIconW + mNew.width;

    // Auto-scale cleanly if needed so width stays strictly inside [36, 744]
    if (totalW > 690) {
      var k = 690 / totalW;
      size *= k;
      mOld = root.measureMath(ctx, cfg.oldExpr, { size: size });
      mNew = root.measureMath(ctx, cfg.newExpr, { size: size });
      totalW = mOld.width + arrowGap + extraIconW + mNew.width;
    }

    var startX = 390 - totalW * 0.5;
    var oldCx = startX + mOld.width * 0.5;
    var arrowCx = startX + mOld.width + arrowGap * 0.5;
    var newStartX = startX + mOld.width + arrowGap;
    var newCx = newStartX + extraIconW + mNew.width * 0.5;

    // Soft borderless dark halo behind the comparison zone
    drawSoftDarkHalo(ctx, 390, mainY + (cfg.subExpr ? 12 : 0), Math.min(350, totalW * 0.56 + 24), cfg.subExpr ? 46 : 30, envA);

    // Subtle horizontal divider hairline separating top formula from comparison stage
    ctx.save();
    ctx.globalAlpha *= envA * 0.25;
    var hGrad = ctx.createLinearGradient(120, eyeY - 12, 660, eyeY - 12);
    hGrad.addColorStop(0, 'rgba(148,163,184,0)');
    hGrad.addColorStop(0.5, rgbaHex(cfg.newColor, 0.9));
    hGrad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = hGrad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(120, eyeY - 12);
    ctx.lineTo(660, eyeY - 12);
    ctx.stroke();
    ctx.restore();

    // Old side (left): stays bright during coexistence, gets slashed, then bursts out
    var oldExit = cfg.burstT > 0 ? (1 - easeInOutCubic(cfg.burstT)) : 1;
    var oldScale = cfg.burstT > 0 ? lerp(1.0, 0.72, easeInOutCubic(cfg.burstT)) : 1.0;
    var oldA = envA * oldExit;
    if (oldA > 0.01) {
      ctx.save();
      ctx.globalAlpha *= oldA;
      root.drawMath(ctx, cfg.oldTag, oldCx, eyeY, {
        size: 10.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
      });

      ctx.save();
      ctx.translate(oldCx, mainY);
      ctx.scale(oldScale, oldScale);
      root.drawMath(ctx, cfg.oldExpr, 0, 0, {
        size: size, color: C.crimsonBright, align: 'center', baseline: 'middle'
      });
      ctx.restore();

      if (cfg.strikeT > 0.01) {
        drawStrikeSlash(ctx, oldCx, mainY, mOld.width * 0.5, cfg.strikeT, oldA);
      }
      ctx.restore();
    }

    // Impact burst right on the slashed old expression
    if (cfg.burstT > 0.01 && cfg.burstT < 0.99 && typeof root.drawImpactFlash === 'function') {
      root.drawImpactFlash(ctx, oldCx, mainY, 34, cfg.burstT, {
        color: C.crimson, sparks: 10
      });
    }

    // Equivalence arrow in center (fades gently when old bursts out)
    var eqA = envA * lerp(1.0, 0.25, clamp01(cfg.burstT));
    if (eqA > 0.01) {
      drawEquivArrow(ctx, arrowCx, mainY, eqA, cfg.newColor);
    }

    // New side (right): slides subtly upward toward top formula in lockstep with eyebrow
    var slideDy = -12 * easeInOutCubic(clamp01(cfg.slideT || 0));
    var newA = envA * (cfg.newFadeIn !== undefined ? cfg.newFadeIn : 1);
    if (newA > 0.01) {
      ctx.save();
      ctx.globalAlpha *= newA;

      root.drawMath(ctx, cfg.newTag, newCx, eyeY + slideDy, {
        size: 10.8, color: cfg.newColor, align: 'center', baseline: 'middle'
      });

      if (typeof cfg.drawIcon === 'function') {
        cfg.drawIcon(ctx, newStartX + extraIconW * 0.5, mainY + slideDy, newA);
      }

      root.drawMath(ctx, cfg.newExpr, newStartX + extraIconW, mainY + slideDy, {
        size: size, color: cfg.newColor, align: 'left', baseline: 'middle'
      });

      if (cfg.subExpr) {
        if (typeof cfg.drawSubIcons === 'function') {
          var mSub = root.measureMath(ctx, cfg.subExpr, { size: 12.0 });
          var subIconsW = cfg.subIconsW || 0;
          var subStart = 390 - (subIconsW + mSub.width) * 0.5;
          cfg.drawSubIcons(ctx, subStart, subY, newA);
          root.drawMath(ctx, cfg.subExpr, subStart + subIconsW, subY, {
            size: 12.0, color: cfg.subColor || cfg.newColor, align: 'left', baseline: 'middle'
          });
        } else {
          root.drawMath(ctx, cfg.subExpr, 390, subY, {
            size: 12.0, color: cfg.subColor || cfg.newColor, align: 'center', baseline: 'middle'
          });
        }
      }

      ctx.restore();
    }
  }

  // Compute ledger numbers and active delta badge at progress p
  function evalLedger(p) {
    var vars = 4;
    var cons = 2;
    var deltaV = '';
    var deltaC = '';
    var deltaVSub = '';
    var deltaColor = C.slateBright;
    var deltaAlpha = 0;

    if (p >= 0.392 && p < 0.440) {
      var t2 = easeInOutCubic(seg(p, 0.394, 0.426));
      vars = Math.round(lerp(4, 606, t2));
      cons = Math.round(lerp(2, 602, t2));
      deltaV = '+602';
      deltaC = '+600';
      deltaVSub = '(2 个 $\\eta$ + 600 个 $z$)';
      deltaColor = C.slateBright;
      deltaAlpha = easeOutCubic(seg(p, 0.392, 0.404)) * (1 - easeInOutCubic(seg(p, 0.430, 0.439)));
    } else if (p >= 0.440 && p < 0.542) {
      vars = 606;
      cons = 602;
    } else if (p >= 0.542 && p < 0.590) {
      var t3 = easeInOutCubic(seg(p, 0.544, 0.574));
      vars = Math.round(lerp(606, 614, t3));
      cons = Math.round(lerp(602, 606, t3));
      deltaV = '+8';
      deltaC = '+4';
      deltaColor = C.limeBright;
      deltaAlpha = easeOutCubic(seg(p, 0.542, 0.554)) * (1 - easeInOutCubic(seg(p, 0.578, 0.589)));
    } else if (p >= 0.590 && p < 0.718) {
      vars = 614;
      cons = 606;
    } else if (p >= 0.718 && p < 0.770) {
      var t4 = easeInOutCubic(seg(p, 0.720, 0.752));
      vars = Math.round(lerp(614, 616, t4));
      cons = Math.round(lerp(606, 608, t4));
      deltaV = '+2';
      deltaC = '+2';
      deltaColor = C.goldBright;
      deltaAlpha = easeOutCubic(seg(p, 0.718, 0.730)) * (1 - easeInOutCubic(seg(p, 0.758, 0.769)));
    } else if (p >= 0.770) {
      vars = 616;
      cons = 608;
    }

    return {
      vars: vars,
      cons: cons,
      deltaV: deltaV,
      deltaC: deltaC,
      deltaVSub: deltaVSub,
      deltaColor: deltaColor,
      deltaAlpha: deltaAlpha
    };
  }

  // Draw the persistent bottom Ledger (y = 312..344) — NO box, pure typography
  function drawLedger(ctx, p, ledgerAlpha) {
    if (ledgerAlpha <= 0.01) return;
    var ld = evalLedger(p);

    var goldMorph = easeInOutCubic(seg(p, 0.908, 0.935));
    var pulsePhase = seg(p, 0.912, 0.958);
    var pulseScale = 1 + 0.11 * Math.sin(pulsePhase * Math.PI);
    var numColor = mixColor(C.text, C.goldBright, goldMorph);
    var capColor = mixColor(C.muted, C.gold, goldMorph * 0.85);

    var leftX = 300;
    var rightX = 480;
    var numY = 314;
    var capY = 344;

    ctx.save();
    ctx.globalAlpha *= ledgerAlpha;

    // Subtle hairline separator
    var divGrad = ctx.createLinearGradient(390, 298, 390, 352);
    divGrad.addColorStop(0, 'rgba(148,163,184,0)');
    divGrad.addColorStop(0.5, rgbaHex(goldMorph > 0.2 ? C.gold : C.slate, 0.30));
    divGrad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = divGrad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(390, 298);
    ctx.lineTo(390, 352);
    ctx.stroke();

    if (goldMorph > 0.02) {
      for (var gi = 0; gi < 2; gi++) {
        var gx = gi === 0 ? leftX : rightX;
        var rad = ctx.createRadialGradient(gx, numY, 4, gx, numY, 54);
        rad.addColorStop(0, rgbaHex(C.gold, 0.20 * goldMorph));
        rad.addColorStop(1, rgbaHex(C.gold, 0));
        ctx.fillStyle = rad;
        ctx.beginPath();
        ctx.arc(gx, numY, 54, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.font = '700 28px ' + NUM_FONT;
    ctx.fillStyle = numColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.save();
    ctx.translate(leftX, numY);
    ctx.scale(pulseScale, pulseScale);
    ctx.fillText(String(ld.vars), 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(rightX, numY);
    ctx.scale(pulseScale, pulseScale);
    ctx.fillText(String(ld.cons), 0, 0);
    ctx.restore();

    ctx.font = '500 12px ' + SANS;
    ctx.fillStyle = capColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('变量', leftX, capY);
    ctx.fillText('主约束', rightX, capY);

    if (ld.deltaAlpha > 0.01 && ld.deltaV) {
      ctx.save();
      ctx.globalAlpha *= ld.deltaAlpha;
      ctx.font = '600 12.5px ' + NUM_FONT;
      ctx.fillStyle = ld.deltaColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ld.deltaV, leftX + 42, numY - 2);
      ctx.fillText(ld.deltaC, rightX + 42, numY - 2);
      if (ld.deltaVSub) {
        root.drawMath(ctx, ld.deltaVSub, leftX, capY + 23, {
          size: 11.2,
          color: C.slateBright,
          align: 'center',
          baseline: 'middle'
        });
      }
      ctx.restore();
    }

    ctx.restore();

    if (pulsePhase > 0.01 && pulsePhase < 0.99 && typeof root.drawImpactFlash === 'function') {
      root.drawImpactFlash(ctx, leftX, numY, 36, pulsePhase, { color: C.gold, sparks: 8 });
      root.drawImpactFlash(ctx, rightX, numY, 36, pulsePhase, { color: C.gold, sparks: 8 });
    }
  }

  // Draw 6 progress dots 0-5 at y = 398 (spacing 70px starting at x = 215)
  function drawProgressDots(ctx, p, barAlpha) {
    if (barAlpha <= 0.01) return;

    var dotY = 398;
    var startX = 215;
    var stepX = 70;
    var milestones = [0.045, 0.255, 0.410, 0.560, 0.740, 0.912];
    var stepColors = [C.crimson, C.gold, C.slate, C.lime, C.ivory, C.gold];

    var litProgress = 0;
    for (var m = 1; m < milestones.length; m++) {
      var prevM = milestones[m - 1];
      var curM = milestones[m];
      if (p >= curM) {
        litProgress = m;
      } else if (p > prevM) {
        litProgress = (m - 1) + easeInOutCubic((p - prevM) / (curM - prevM));
        break;
      } else {
        break;
      }
    }
    var allGold = easeInOutCubic(seg(p, 0.912, 0.945));

    ctx.save();
    ctx.globalAlpha *= barAlpha;

    ctx.strokeStyle = 'rgba(100,116,139,0.30)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(startX, dotY);
    ctx.lineTo(startX + stepX * 5, dotY);
    ctx.stroke();

    if (litProgress > 0.005) {
      var endLitX = startX + stepX * litProgress;
      var railGrad = ctx.createLinearGradient(startX, dotY, endLitX, dotY);
      railGrad.addColorStop(0, mixColor(C.slate, C.gold, 0.45 + 0.55 * allGold));
      railGrad.addColorStop(1, C.gold);
      ctx.strokeStyle = railGrad;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(startX, dotY);
      ctx.lineTo(endLitX, dotY);
      ctx.stroke();
    }

    for (var i = 0; i < 6; i++) {
      var dx = startX + i * stepX;
      var lit = easeOutCubic(seg(p, milestones[i] - 0.010, milestones[i] + 0.014));
      var dotCol = mixColor(stepColors[i], C.gold, allGold);

      if (lit > 0.02) {
        var hg = ctx.createRadialGradient(dx, dotY, 0, dx, dotY, 15);
        hg.addColorStop(0, rgbaHex(dotCol, 0.42 * lit));
        hg.addColorStop(1, rgbaHex(dotCol, 0));
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(dx, dotY, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = lit > 0.05 ? mixColor('#0f172a', dotCol, lit) : '#0f172a';
      ctx.strokeStyle = lit > 0.05 ? dotCol : C.muted;
      ctx.lineWidth = lit > 0.5 ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.arc(dx, dotY, lit > 0.5 ? 5.6 : 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = (lit > 0.5 ? '600 ' : '500 ') + '10.5px ' + NUM_FONT;
      ctx.fillStyle = lit > 0.5 ? (allGold > 0.5 ? C.goldBright : C.text) : C.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), dx, dotY + 15);
    }

    ctx.restore();
  }

  // Top step caption at y = 34 (strictly mutually exclusive across Steps 0..5)
  function drawStepCaption(ctx, p) {
    var caption = null;
    var color = C.text;
    var a = 0;

    if (p >= 0.028 && p < 0.136) {
      caption = '第 0 步 · 原始极小极大问题与四大障碍';
      color = C.text;
      a = easeOutCubic(seg(p, 0.030, 0.050)) * (1 - easeInOutCubic(seg(p, 0.126, 0.136)));
    } else if (p >= 0.142 && p < 0.286) {
      caption = '第 1 步 · 强对偶 + 两期保守上界';
      color = C.goldBright;
      a = easeOutCubic(seg(p, 0.144, 0.160)) * (1 - easeInOutCubic(seg(p, 0.276, 0.286)));
    } else if (p >= 0.292 && p < 0.436) {
      caption = '第 2 步 · CVaR 线性化（RU epigraph）';
      color = C.slateBright;
      a = easeOutCubic(seg(p, 0.294, 0.310)) * (1 - easeInOutCubic(seg(p, 0.426, 0.436)));
    } else if (p >= 0.442 && p < 0.592) {
      caption = '第 3 步 · $L_1$ 非负拆分';
      color = C.limeBright;
      a = easeOutCubic(seg(p, 0.444, 0.460)) * (1 - easeInOutCubic(seg(p, 0.586, 0.592)));
    } else if (p >= 0.592 && p < 0.766) {
      caption = '第 4 步 · epigraph $\\rightarrow$ 三维二阶锥 $\\mathcal{Q}^3$';
      color = C.goldBright;
      a = easeOutCubic(seg(p, 0.594, 0.610)) * (1 - easeInOutCubic(seg(p, 0.756, 0.766)));
    } else if (p >= 0.772 && p < 0.896) {
      caption = '第 5 步 · 四块转化项一一归位标准 SOCP';
      color = C.goldBright;
      a = easeOutCubic(seg(p, 0.774, 0.790)) * (1 - easeInOutCubic(seg(p, 0.886, 0.896)));
    } else if (p >= 0.904) {
      caption = '第 5 步 · 标准 SOCP（可直接交付内点法求解）';
      color = C.goldBright;
      a = easeOutCubic(seg(p, 0.906, 0.924));
    }

    if (caption && a > 0.01) {
      ctx.save();
      ctx.globalAlpha *= a;
      root.drawMath(ctx, caption, 390, 34, {
        size: 13.0,
        color: color,
        align: 'center',
        baseline: 'middle'
      });
      ctx.restore();
    }
  }

  // Step 2 600-line SLATE waterfall pouring into Ledger during burst/roll (p = 0.390..0.436)
  function drawWaterfall(ctx, p) {
    if (p < 0.390 || p > 0.438) return;
    var u = seg(p, 0.390, 0.432);
    var globalFade = easeOutCubic(seg(p, 0.390, 0.398)) * (1 - easeInOutCubic(seg(p, 0.424, 0.437)));
    if (globalFade <= 0.01) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.0;

    for (var i = 0; i < WATERFALL.length; i++) {
      var pt = WATERFALL[i];
      var localT = (u - pt.delay) / pt.speed;
      if (localT <= 0 || localT >= 1) continue;

      var e = easeInOutCubic(localT);
      var x = lerp(pt.xStart, pt.xTarget, e);
      var y = lerp(128, 298, e);
      var env = Math.sin(localT * Math.PI);
      var a = pt.alpha * env * globalFade;
      if (a <= 0.01) continue;

      ctx.strokeStyle = rgbaHex(C.slate, a);
      ctx.beginPath();
      ctx.moveTo(x - pt.len * 0.5, y);
      ctx.lineTo(x + pt.len * 0.5, y);
      ctx.stroke();
    }

    ctx.restore();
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

        // ---------------------------------------------------------------------
        // CROSS-DOM PORTAL LAUNCH DISPATCH (5 evolutionary milestones)
        // ---------------------------------------------------------------------
        var portalDefs = [
          { blockIdx: 101, pStart: 0.246, pEnd: 0.34, direction: 'in',  cids: ['O5', 'O6'],       wx: 390, wy: 98,  color: C.cyan || '#22d3ee' },
          { blockIdx: 102, pStart: 0.394, pEnd: 0.49, direction: 'out', cids: ['C7'],             wx: 330, wy: 104, color: '#5eead4' },
          { blockIdx: 103, pStart: 0.544, pEnd: 0.64, direction: 'out', cids: ['C8', 'C9', 'C10'], wx: 390, wy: 138, color: '#38bdf8' },
          { blockIdx: 104, pStart: 0.720, pEnd: 0.82, direction: 'out', cids: ['C11', 'O7'],      wx: 560, wy: 112, color: '#f7b731' },
          { blockIdx: 105, pStart: 0.910, pEnd: 0.99, direction: 'in',  cids: ['O7', 'C11'],      wx: 390, wy: 150, color: '#f7b731' }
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
        var bgGrad = ctx.createRadialGradient(390, 210, 30, 390, 210, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // HANDOFF FROM SCENE 8 s67 (p = 0.000..0.025): exact baseline y = 150
        // ===================================================================
        if (p < 0.027) {
          var handoffA = 1 - easeInOutCubic(seg(p, 0.004, 0.025));
          if (handoffA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= handoffA;
            root.drawMath(
              ctx,
              '$\\min\\ c^\\top y$ s.t. $Ay = b$，$Gy \\le h$，$\\|A_i y + b_i\\|_2 \\le c_i^\\top y + d_i$',
              390, 150,
              { size: 14, color: C.text, align: 'center', baseline: 'middle' }
            );
            ctx.restore();
          }
        }

        // Top step caption (y = 34)
        drawStepCaption(ctx, p);

        // Step 2 waterfall (behind formula & ledger)
        drawWaterfall(ctx, p);

        // ===================================================================
        // STEPS 0..4 (p = 0.028..0.772): 2-Line Evolving Pipeline Formula + Coexistence Stage
        // ===================================================================
        var pipeIn = easeOutCubic(seg(p, 0.028, 0.056));
        var pipeOut = 1 - easeInOutCubic(seg(p, 0.758, 0.772));
        var pipeA = pipeIn * pipeOut;

        if (pipeA > 0.01 && p >= 0.028 && p < 0.774) {
          var y1Draw = 98;
          var y2Draw = 138;

          // Replacement trigger points (strictly AFTER >= 2.4s / >= 3.2s coexistence dwells!)
          var useSup = p < 0.246;
          var useRho = p >= 0.246;
          var useRu  = p >= 0.394;
          var useU   = p >= 0.544;
          var useT   = p >= 0.720;

          // Obstacle highlight intensities
          var ob1A = easeOutCubic(seg(p, 0.072, 0.088)) * (1 - easeInOutCubic(seg(p, 0.236, 0.246)));
          var ob2Base = easeOutCubic(seg(p, 0.088, 0.104)) * (1 - easeInOutCubic(seg(p, 0.384, 0.394)));
          var ob2A = (p >= 0.140 && p < 0.290) ? ob2Base * 0.40 : ob2Base;
          var ob3Base = easeOutCubic(seg(p, 0.104, 0.120)) * (1 - easeInOutCubic(seg(p, 0.534, 0.544)));
          var ob3A = (p >= 0.140 && p < 0.440) ? ob3Base * 0.45 : ob3Base;
          var ob4GhostA = easeOutCubic(seg(p, 0.118, 0.132)) * (1 - easeInOutCubic(seg(p, 0.136, 0.144)));
          var ob4Base = easeOutCubic(seg(p, 0.260, 0.278)) * (1 - easeInOutCubic(seg(p, 0.710, 0.720)));
          var ob4A = (p >= 0.290 && p < 0.590) ? ob4Base * 0.45 : ob4Base;

          // ---------------------------------------------------------------
          // Build Line 1 (y = 98)
          // ---------------------------------------------------------------
          var supOut = 1 - easeInOutCubic(seg(p, 0.236, 0.246));
          var rhoIn  = easeOutCubic(seg(p, 0.246, 0.266));
          var cvarOut = 1 - easeInOutCubic(seg(p, 0.384, 0.394));
          var ruIn   = easeOutCubic(seg(p, 0.394, 0.414));
          var normOut = 1 - easeInOutCubic(seg(p, 0.710, 0.720));
          var tIn    = easeOutCubic(seg(p, 0.720, 0.742));

          var cvarCol = p < 0.085 ? C.text : C.crimsonBright;
          var ruCol   = mixColor(C.ivory, C.slateBright, easeOutCubic(seg(p, 0.394, 0.422)));

          var line1Items = [];
          if (!useRu) {
            line1Items.push({ id: 'min', expr: '$\\min_{x_t, x_{t+1}}$', color: C.text, gap: 6 });
          } else {
            line1Items.push({ id: 'min', expr: '$\\min$', color: C.text, gap: 5 });
          }

          if (useSup) {
            var supCol = mixColor(C.text, C.crimsonBright, easeOutCubic(seg(p, 0.072, 0.088)));
            line1Items.push({
              id: 'sup',
              expr: '$\\sup_{Q \\in \\mathcal{B}}$',
              color: supCol,
              alpha: supOut,
              scale: lerp(1, 0.65, 1 - supOut),
              gap: 10
            });
          }

          if (!useRu) {
            var distSym = useRho ? '\\hat{P}' : 'Q';
            line1Items.push({ id: 'brL', expr: '$[(1-w)\\,$', color: C.text, gap: 6 });
            line1Items.push({
              id: 'cvar1',
              expr: '$\\text{CVaR}^{' + distSym + '}_{5\\text{d}}$',
              color: cvarCol,
              alpha: cvarOut,
              gap: 8
            });
            line1Items.push({ id: 'plusW', expr: '$+\\ w\\,$', color: C.text, gap: 6 });
            line1Items.push({
              id: 'cvar2',
              expr: '$\\text{CVaR}^{' + distSym + '}_{10\\text{d}}$',
              color: cvarCol,
              alpha: cvarOut,
              gap: 6
            });
            line1Items.push({ id: 'brR', expr: '$]$', color: C.text, gap: useRho ? 8 : 0 });
          } else {
            var ruSlideDy = lerp(10, 0, ruIn);
            line1Items.push({ id: 'brL', expr: '$[(1-w)$', color: C.text, gap: 1 });
            line1Items.push({
              id: 'ru1',
              expr: '$(\\eta_1 + \\frac{1}{15}\\sum z_{1,s})$',
              color: ruCol,
              alpha: ruIn,
              dy: ruSlideDy,
              gap: 4
            });
            line1Items.push({ id: 'plusW', expr: '$+\\ w$', color: C.text, gap: 1 });
            line1Items.push({
              id: 'ru2',
              expr: '$(\\eta_{10} + \\frac{1}{15}\\sum z_{10,s})$',
              color: ruCol,
              alpha: ruIn,
              dy: ruSlideDy,
              gap: 1
            });
            line1Items.push({ id: 'brR', expr: '$]$', color: C.text, gap: 8 });
          }

          if (useRho) {
            var rhoSlideDy = lerp(12, 0, rhoIn);
            if (!useT) {
              var nCol = mixColor(C.goldBright, C.crimsonBright, ob4A * 0.65);
              line1Items.push({ id: 'rhoPre', expr: '$+\\ \\rho($', color: C.goldBright, alpha: rhoIn, dy: rhoSlideDy, gap: 1 });
              line1Items.push({
                id: 'norm1',
                expr: '$\\|x_t\\|_2$',
                color: nCol,
                alpha: rhoIn * normOut,
                dy: rhoSlideDy,
                gap: 4
              });
              line1Items.push({ id: 'rhoMid', expr: '$+\\ 0.80$', color: C.goldBright, alpha: rhoIn, dy: rhoSlideDy, gap: 2 });
              line1Items.push({
                id: 'norm2',
                expr: '$\\|x_{t+1}\\|_2$',
                color: nCol,
                alpha: rhoIn * normOut,
                dy: rhoSlideDy,
                gap: 1
              });
              line1Items.push({ id: 'rhoEnd', expr: '$)$', color: C.goldBright, alpha: rhoIn, dy: rhoSlideDy, gap: 0 });
            } else {
              var tSlideDy = lerp(14, 0, tIn);
              line1Items.push({ id: 'rhoPre', expr: '$+\\ \\rho($', color: C.goldBright, gap: 1 });
              line1Items.push({
                id: 't1',
                expr: '$t_1$',
                color: C.ivory,
                alpha: tIn,
                dy: tSlideDy,
                gap: 4
              });
              line1Items.push({ id: 'rhoMid', expr: '$+\\ 0.80\\,$', color: C.goldBright, gap: 1 });
              line1Items.push({
                id: 't2',
                expr: '$t_2$',
                color: C.ivory,
                alpha: tIn,
                dy: tSlideDy,
                gap: 1
              });
              line1Items.push({ id: 'rhoEnd', expr: '$)$', color: C.goldBright, gap: 0 });
            }
          }

          var row1 = measureRow(ctx, line1Items, useRu ? 13.0 : 14.0, 712);

          // ---------------------------------------------------------------
          // Build Line 2 (y = 138)
          // ---------------------------------------------------------------
          var absCol = mixColor(C.text, C.crimsonBright, ob3A);
          var absOut = 1 - easeInOutCubic(seg(p, 0.534, 0.544));
          var uIn = easeOutCubic(seg(p, 0.544, 0.566));
          var uSlideDy = lerp(10, 0, uIn);

          var line2Items = [];
          line2Items.push({ id: 'ac1', expr: '$+\\ \\alpha c^\\top$', color: C.text, gap: 4 });
          if (!useU) {
            line2Items.push({
              id: 'abs1',
              expr: '$|x_t - x_{t-1}^{\\text{eff}}|$',
              color: absCol,
              alpha: absOut,
              gap: 6
            });
          } else {
            line2Items.push({
              id: 'u1',
              expr: '$(u_t^+ + u_t^-)$',
              color: C.limeBright,
              alpha: uIn,
              dy: uSlideDy,
              gap: 6
            });
          }
          line2Items.push({ id: 'ac2', expr: '$+\\ 0.80\\,\\alpha c^\\top$', color: C.text, gap: 4 });
          if (!useU) {
            line2Items.push({
              id: 'abs2',
              expr: '$|x_{t+1} - (1-r)\\odot x_t|$',
              color: absCol,
              alpha: absOut,
              gap: 6
            });
          } else {
            line2Items.push({
              id: 'u2',
              expr: '$(u_{t+1}^+ + u_{t+1}^-)$',
              color: C.limeBright,
              alpha: uIn,
              dy: uSlideDy,
              gap: 6
            });
          }
          line2Items.push({ id: 'roll', expr: '$+\\ \\text{展期项}$', color: C.text, gap: 0 });

          var row2 = measureRow(ctx, line2Items, 13.8, 712);

          // Obstacle Glows behind formula text
          var slotSup = findSlot(row1, 'sup');
          if (slotSup && ob1A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotSup.xCenter, y1Draw, slotSup.width * 0.5, 11, C.crimson, ob1A * pipeA, false);
          }
          var slotCvar1 = findSlot(row1, 'cvar1');
          var slotCvar2 = findSlot(row1, 'cvar2');
          if (slotCvar1 && ob2A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotCvar1.xCenter, y1Draw, slotCvar1.width * 0.5, 11, C.crimson, ob2A * pipeA, false);
          }
          if (slotCvar2 && ob2A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotCvar2.xCenter, y1Draw, slotCvar2.width * 0.5, 11, C.crimson, ob2A * pipeA, false);
          }
          var slotAbs1 = findSlot(row2, 'abs1');
          var slotAbs2 = findSlot(row2, 'abs2');
          if (slotAbs1 && ob3A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotAbs1.xCenter, y2Draw, slotAbs1.width * 0.5, 10, C.crimson, ob3A * pipeA, false);
          }
          if (slotAbs2 && ob3A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotAbs2.xCenter, y2Draw, slotAbs2.width * 0.5, 10, C.crimson, ob3A * pipeA, false);
          }
          var slotNorm1 = findSlot(row1, 'norm1');
          var slotNorm2 = findSlot(row1, 'norm2');
          if (slotNorm1 && ob4A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotNorm1.xCenter, y1Draw, slotNorm1.width * 0.5, 10, C.crimson, ob4A * pipeA, false);
          }
          if (slotNorm2 && ob4A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotNorm2.xCenter, y1Draw, slotNorm2.width * 0.5, 10, C.crimson, ob4A * pipeA, false);
          }

          // Render main evolving formula rows
          drawRow(ctx, row1, 390, y1Draw, pipeA);
          drawRow(ctx, row2, 390, y2Draw, pipeA);

          // Strikethrough flashes on the top main formula right before replacement
          if (slotSup && p >= 0.228 && p < 0.246) {
            drawStrikeSlash(ctx, 390 + slotSup.xCenter, y1Draw, slotSup.width * 0.5, seg(p, 0.228, 0.240), pipeA);
          }
          if (slotCvar1 && slotCvar2 && p >= 0.376 && p < 0.394) {
            var st2 = seg(p, 0.376, 0.388);
            drawStrikeSlash(ctx, 390 + slotCvar1.xCenter, y1Draw, slotCvar1.width * 0.5, st2, pipeA);
            drawStrikeSlash(ctx, 390 + slotCvar2.xCenter, y1Draw, slotCvar2.width * 0.5, st2, pipeA);
          }
          if (slotAbs1 && slotAbs2 && p >= 0.526 && p < 0.544) {
            var st3 = seg(p, 0.526, 0.538);
            drawStrikeSlash(ctx, 390 + slotAbs1.xCenter, y2Draw, slotAbs1.width * 0.5, st3, pipeA);
            drawStrikeSlash(ctx, 390 + slotAbs2.xCenter, y2Draw, slotAbs2.width * 0.5, st3, pipeA);
          }
          if (slotNorm1 && slotNorm2 && p >= 0.700 && p < 0.720) {
            var st4 = seg(p, 0.700, 0.714);
            drawStrikeSlash(ctx, 390 + slotNorm1.xCenter, y1Draw, slotNorm1.width * 0.5, st4, pipeA);
            drawStrikeSlash(ctx, 390 + slotNorm2.xCenter, y1Draw, slotNorm2.width * 0.5, st4, pipeA);
          }

          // Obstacle Badges ① ② ③ ④ (cleanly at y = 66 above Line 1 and y = 166 below Line 2)
          if (slotSup && ob1A > 0.02) {
            ctx.save();
            ctx.globalAlpha *= ob1A * pipeA;
            root.drawMath(ctx, '①', 390 + slotSup.xCenter, 66, {
              size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
          if (slotCvar1 && slotCvar2 && ob2A > 0.02) {
            ctx.save();
            ctx.globalAlpha *= ob2A * pipeA;
            root.drawMath(ctx, '②', 390 + (slotCvar1.xCenter + slotCvar2.xCenter) * 0.5, 66, {
              size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
          if (slotAbs1 && slotAbs2 && ob3A > 0.02) {
            ctx.save();
            ctx.globalAlpha *= ob3A * pipeA;
            root.drawMath(ctx, '③', 390 + (slotAbs1.xCenter + slotAbs2.xCenter) * 0.5, 166, {
              size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
          if (ob4GhostA > 0.02) {
            var g4X = 602;
            var g4Y = 168;
            drawObstacleGlow(ctx, g4X, g4Y, 46, 10, C.muted, ob4GhostA * pipeA * 0.85, true);
            ctx.save();
            ctx.globalAlpha *= ob4GhostA * pipeA;
            root.drawMath(ctx, '④ 第 1 步后出现', g4X, g4Y, {
              size: 11.0, color: C.slate, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
          if (slotNorm1 && slotNorm2 && ob4A > 0.02) {
            ctx.save();
            ctx.globalAlpha *= ob4A * pipeA;
            root.drawMath(ctx, '④', 390 + (slotNorm1.xCenter + slotNorm2.xCenter) * 0.5, 66, {
              size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // ---------------------------------------------------------------
          // MIDGROUND COEXISTENCE STAGES (y = 200..264, strictly mutually exclusive!)
          // Every step holds Old <=> New side-by-side >= 2.4s (>= 3.2s for Step 4),
          // then slashes Old, bursts with drawImpactFlash, and slides New into main formula!
          // ---------------------------------------------------------------

          // Step 1 Coexistence (p = 0.146..0.282, dwell 0.155..0.228 = 2.92 s >= 2.4 s)
          if (p >= 0.145 && p < 0.285) {
            var env1 = easeOutCubic(seg(p, 0.146, 0.160)) * (1 - easeInOutCubic(seg(p, 0.268, 0.282)));
            drawCoexistenceStage(ctx, {
              envA: env1 * pipeA,
              mainY: 226,
              size: 13.6,
              oldTag: '旧 ① · 无穷维最坏分布',
              oldExpr: '$\\sup_Q\\,\\text{CVaR}^Q$',
              newTag: '新 · 强对偶 + 两期保守上界',
              newExpr: '$\\text{CVaR}^{\\hat{P}} + \\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$',
              newColor: C.goldBright,
              newFadeIn: easeOutCubic(seg(p, 0.152, 0.168)),
              iconW: 26,
              drawIcon: function (c, ix, iy, a) {
                drawMiniGoldDisk(c, ix - 2, iy, 9.0, a);
              },
              strikeT: seg(p, 0.228, 0.242),
              burstT: seg(p, 0.242, 0.266),
              slideT: seg(p, 0.244, 0.266)
            });
          }

          // Step 2 Coexistence (p = 0.296..0.432, dwell 0.305..0.376 = 2.84 s >= 2.4 s)
          if (p >= 0.295 && p < 0.435) {
            var env2 = easeOutCubic(seg(p, 0.296, 0.310)) * (1 - easeInOutCubic(seg(p, 0.418, 0.432)));
            drawCoexistenceStage(ctx, {
              envA: env2 * pipeA,
              mainY: 224,
              subY: 260,
              size: 13.8,
              oldTag: '旧 ② · 需排序的尾部均值',
              oldExpr: '$\\text{CVaR}_{0.95}^{\\hat{P}}(L)$',
              newTag: '新 · RU epigraph 线性化',
              newExpr: '$\\eta + \\frac{1}{15}\\sum_{s=1}^{300} z_s$',
              newColor: C.slateBright,
              newFadeIn: easeOutCubic(seg(p, 0.302, 0.318)),
              subExpr: '$z_s \\ge L^{(s)} - \\eta,\\quad z_s \\ge 0$（600 条线性不等式）',
              subColor: C.slateBright,
              strikeT: seg(p, 0.376, 0.390),
              burstT: seg(p, 0.390, 0.414),
              slideT: seg(p, 0.392, 0.414)
            });
          }

          // Step 3 Coexistence (p = 0.446..0.556) + Full-Contrast Settled Equivalence (p = 0.548..0.594)
          if (p >= 0.445 && p < 0.558) {
            var env3 = easeOutCubic(seg(p, 0.446, 0.460)) * (1 - easeInOutCubic(seg(p, 0.544, 0.556)));
            drawCoexistenceStage(ctx, {
              envA: env3 * pipeA,
              mainY: 224,
              subY: 260,
              size: 14.0,
              oldTag: '旧 ③ · 绝对值折角',
              oldExpr: '$|\\Delta x|$',
              newTag: '新 · 非负拆分',
              newExpr: '$u^+ + u^-$',
              newColor: C.limeBright,
              newFadeIn: easeOutCubic(seg(p, 0.452, 0.468)),
              subExpr: '$x = x^{\\text{eff}} + u^+ - u^-,\\quad u^\\pm \\ge 0$（4 条线性等式）',
              subColor: C.limeBright,
              strikeT: seg(p, 0.526, 0.540),
              burstT: seg(p, 0.540, 0.554),
              slideT: seg(p, 0.542, 0.554)
            });
          }
          if (p >= 0.548 && p < 0.594) {
            var set3A = easeOutCubic(seg(p, 0.548, 0.558)) * (1 - easeInOutCubic(seg(p, 0.588, 0.594))) * pipeA;
            if (set3A > 0.01) {
              var s3MainY = 224;
              var s3EyeY = 194;
              var s3SubY = 260;
              var s3Sz = 14.2;
              var s3Gap = 44;
              var m3L = root.measureMath(ctx, '$|\\Delta x|$', { size: s3Sz });
              var m3R = root.measureMath(ctx, '$u^+ + u^-$', { size: s3Sz });
              var s3Tot = m3L.width + s3Gap + m3R.width;
              var s3X0 = 390 - s3Tot * 0.5;
              var s3LCx = s3X0 + m3L.width * 0.5;
              var s3ArrCx = s3X0 + m3L.width + s3Gap * 0.5;
              var s3RCx = s3X0 + m3L.width + s3Gap + m3R.width * 0.5;

              drawSoftDarkHalo(ctx, 390, s3MainY + 12, Math.max(195, s3Tot * 0.65 + 40), 48, set3A);

              ctx.save();
              ctx.globalAlpha *= set3A * 0.30;
              var s3Grad = ctx.createLinearGradient(160, s3EyeY - 12, 620, s3EyeY - 12);
              s3Grad.addColorStop(0, 'rgba(148,163,184,0)');
              s3Grad.addColorStop(0.5, rgbaHex(C.limeBright, 0.9));
              s3Grad.addColorStop(1, 'rgba(148,163,184,0)');
              ctx.strokeStyle = s3Grad;
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(160, s3EyeY - 12);
              ctx.lineTo(620, s3EyeY - 12);
              ctx.stroke();
              ctx.restore();

              ctx.save();
              ctx.globalAlpha *= set3A;
              root.drawMath(ctx, '新 · 非负拆分', 390, s3EyeY, {
                size: 11.2, color: C.limeBright, align: 'center', baseline: 'middle'
              });
              root.drawMath(ctx, '$|\\Delta x|$', s3LCx, s3MainY, {
                size: s3Sz, color: C.crimsonBright, align: 'center', baseline: 'middle'
              });
              drawEquivArrow(ctx, s3ArrCx, s3MainY, 1.0, C.limeBright);
              root.drawMath(ctx, '$u^+ + u^-$', s3RCx, s3MainY, {
                size: s3Sz, color: C.limeBright, align: 'center', baseline: 'middle'
              });
              root.drawMath(ctx, '$x = x^{\\text{eff}} + u^+ - u^-,\\quad u^\\pm \\ge 0$（4 条线性等式）', 390, s3SubY, {
                size: 12.0, color: C.limeBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Step 4 Coexistence (p = 0.596..0.760, EXTRA-SLOW dwell 0.606..0.700 = 3.76 s >= 3.2 s!)
          if (p >= 0.595 && p < 0.762) {
            var env4 = easeOutCubic(seg(p, 0.596, 0.610)) * (1 - easeInOutCubic(seg(p, 0.744, 0.760)));
            var spin4 = (p - 0.60) * 6.5;
            drawCoexistenceStage(ctx, {
              envA: env4 * pipeA,
              mainY: 224,
              subY: 262,
              size: 13.8,
              oldTag: '旧 ④ · 非线性平方根',
              oldExpr: '$\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$',
              newTag: '新 · 一步 epigraph（纯线性目标）',
              newExpr: '$\\rho(t_1 + 0.80\\,t_2)$',
              newColor: C.goldBright,
              newFadeIn: easeOutCubic(seg(p, 0.602, 0.618)),
              subIconsW: 54,
              drawSubIcons: function (c, sx, sy, a) {
                drawMiniGoldCone(c, sx + 12, sy + 11, 22, 9.5, 3.2, a, spin4);
                drawMiniGoldCone(c, sx + 36, sy + 11, 22, 9.5, 3.2, a, -spin4 * 0.8);
              },
              subExpr: '$(x_t, t_1) \\in \\mathcal{Q}^3,\\quad (x_{t+1}, t_2) \\in \\mathcal{Q}^3$',
              subColor: C.ivory,
              strikeT: seg(p, 0.700, 0.716),
              burstT: seg(p, 0.716, 0.742),
              slideT: seg(p, 0.718, 0.742)
            });
          }
        }

        // ===================================================================
        // STEP 5A (p = 0.774..0.902): Coexistence 1-to-1 Mapping into Standard SOCP
        // ===================================================================
        if (p >= 0.774 && p < 0.904) {
          var mapEnv = easeOutCubic(seg(p, 0.775, 0.794)) * (1 - easeInOutCubic(seg(p, 0.888, 0.902)));
          if (mapEnv > 0.01) {
            ctx.save();
            ctx.globalAlpha *= mapEnv;

            var cols = [
              {
                x: 112,
                color: C.ivory,
                topTag: '纯线性目标',
                topExpr: '$\\eta,\\; z,\\; u^\\pm,\\; t_1, t_2$',
                botExpr: '$\\min\\; c^\\top y$',
                botTag: '616 维线性目标'
              },
              {
                x: 294,
                color: C.limeBright,
                topTag: '换手拆分',
                topExpr: '$x = x^{\\text{eff}} + u^+ - u^-$',
                botExpr: '$Ay = b$',
                botTag: '4 条线性等式'
              },
              {
                x: 478,
                color: C.slateBright,
                topTag: 'RU 约束 + 保证金',
                topExpr: '$z_s \\ge L^{(s)} - \\eta$',
                botExpr: '$Gy \\le h$',
                botTag: '602 条线性不等式'
              },
              {
                x: 662,
                color: C.goldBright,
                topTag: 'epigraph 二阶锥',
                topExpr: '$(x_t, t_1),\\,(x_{t+1}, t_2) \\in \\mathcal{Q}^3$',
                botExpr: '$\\|A_i y + b_i\\|_2 \\le c_i^\\top y + d_i$',
                botTag: '2 个三维二阶锥'
              }
            ];

            var arrProg = easeOutCubic(seg(p, 0.795, 0.835));
            var botA = easeOutCubic(seg(p, 0.808, 0.838));

            for (var ci = 0; ci < cols.length; ci++) {
              var col = cols[ci];
              // Top concrete converted piece
              root.drawMath(ctx, col.topTag, col.x, 82, {
                size: 10.8, color: C.muted, align: 'center', baseline: 'middle'
              });
              root.drawMath(ctx, col.topExpr, col.x, 108, {
                size: ci === 3 ? 11.4 : 12.2, color: col.color, align: 'center', baseline: 'middle'
              });

              // Colored mapping arrow from top converted piece to standard SOCP template
              drawMapArrow(ctx, col.x, 128, col.x, 188, col.color, arrProg, mapEnv * 0.85);

              // Bottom standard SOCP template piece
              if (botA > 0.01) {
                ctx.save();
                ctx.globalAlpha = mapEnv * botA;
                root.drawMath(ctx, col.botExpr, col.x, 212, {
                  size: ci === 3 ? 11.6 : 14.0, color: col.color, align: 'center', baseline: 'middle'
                });
                root.drawMath(ctx, col.botTag, col.x, 240, {
                  size: 10.8, color: C.muted, align: 'center', baseline: 'middle'
                });
                ctx.restore();
              }
            }

            ctx.restore();
          }
        }

        // ===================================================================
        // STEP 5B (p = 0.904..1.000): Pure Standard SOCP Finale + Gold 616/608 Pulse
        // ===================================================================
        if (p >= 0.904) {
          var act3A = easeOutCubic(seg(p, 0.904, 0.922));
          var stLineA = easeOutCubic(seg(p, 0.910, 0.928));
          var glyphA = easeOutCubic(seg(p, 0.918, 0.938));
          var finalLineA = easeOutCubic(seg(p, 0.946, 0.972));

          if (act3A > 0.01) {
            ctx.save();
            ctx.globalAlpha *= act3A;
            root.drawMath(ctx, '$\\min_{y \\in \\mathbb{R}^{616}}\\ c^\\top y$', 390, 126, {
              size: 18.0, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          if (stLineA > 0.01) {
            var stItems = [
              { id: 'st',   expr: 's.t. ', color: C.slateBright, gap: 4 },
              { id: 'eq',   expr: '$Ay = b$（4 条），', color: C.limeBright, gap: 6 },
              { id: 'ineq', expr: '$Gy \\le h$（602 条），', color: C.text, gap: 6 },
              { id: 'soc',  expr: '$(x_k, t_k) \\in \\mathcal{Q}^3$（2 个）', color: C.goldBright, gap: 0 }
            ];
            var stRow = measureRow(ctx, stItems, 13.5, 700);
            drawRow(ctx, stRow, 390, 174, stLineA);

            if (glyphA > 0.01) {
              var sEq   = findSlot(stRow, 'eq');
              var sIneq = findSlot(stRow, 'ineq');
              var sSoc  = findSlot(stRow, 'soc');
              if (sEq)   drawMiniEqGlyph(ctx, 390 + sEq.xCenter - 6, 214, glyphA);
              if (sIneq) drawMiniHalfspaceGlyph(ctx, 390 + sIneq.xCenter - 6, 214, glyphA);
              if (sSoc)  drawMiniGoldCone(ctx, 390 + sSoc.xCenter - 4, 228, 26, 12, 4.2, glyphA, (p - 0.91) * 8.0);
            }
          }

          if (finalLineA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= finalLineA;
            root.drawMath(ctx, '$\\rightarrow$ 内点法 · 毫秒级 · 全局最优', 390, 368, {
              size: 14.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          var vigP = seg(p, 0.912, 0.958);
          if (vigP > 0.01 && vigP < 0.99 && typeof root.drawVignettePulse === 'function') {
            root.drawVignettePulse(ctx, WORLD_W, WORLD_H, Math.sin(vigP * Math.PI) * 0.28, C.gold);
          }
        }

        // ===================================================================
        // PERSISTENT LEDGER (4/2 -> 606/602 -> 614/606 -> 616/608) & PROGRESS DOTS
        // ===================================================================
        var chromeA = easeOutCubic(seg(p, 0.036, 0.068));
        drawLedger(ctx, p, chromeA);
        drawProgressDots(ctx, p, chromeA);

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
