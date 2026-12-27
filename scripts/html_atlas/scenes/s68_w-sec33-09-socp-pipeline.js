/**
 * Scene 68 (#w-sec33-09-socp-pipeline): 全流程：原始极小极大问题五步化为标准 SOCP
 * Duration: 26.0 s | Stage: 780x440 | zoom = 1.0 | Dark full-bleed #060910
 * 本幕唯一使命：一眼看完整条流水线：四个障碍各被哪个工具消除、新增多少变量和约束，最终得到 616 个变量、608 条主约束的标准 SOCP。
 *
 * Three-Act Structure:
 *   - Act 1 (p = 0.000-0.250, 6.5 s): 第 0 步：Scene 8 交接淡出 -> 原始极小极大问题与四个障碍 ①②③（④ 预留虚影），账本 4 / 2
 *   - Act 2 (p = 0.250-0.750, 13.0 s): 第 1-4 步逐个消除障碍
 *       Step 1 (0.250-0.375): 强对偶 + 两期保守上界 -> sup_Q 缩为金色圆盘并展开为 +rho(||x_t||_2 + 0.80||x_{t+1}||_2)，④ 亮起（4 / 2）
 *       Step 2 (0.375-0.500): CVaR 线性化（RU 改写）-> CVaR 展开为 eta + (1/15) sum z_s，600 条 SLATE 瀑布落入账本（4->606 / 2->602）
 *       Step 3 (0.500-0.625): 非负拆分 -> |·| 拆为 LIME u_t^+ + u_t^- 与等式 x_t = x_{t-1}^{eff} + u_t^+ - u_t^-（606->614 / 602->606）
 *       Step 4 (0.625-0.750): 上镜图 -> 二阶锥 -> ||x_k||_2 抬起为 IVORY t_k，微型金色圆锥与 (x_k, t_k) in Q^3（614->616 / 606->608）
 *   - Act 3 (p = 0.750-1.000, 6.5 s): 第 5 步：收拢为标准 SOCP min c^T y，616 / 608 金色脉冲，内点法毫秒级全局最优 -> 交接 s53
 *
 * Registers: window.SCENE_STUDIO['w-sec33-09-socp-pipeline']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 26.0;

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
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SANS = '"PingFang SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif';
  var NUM_FONT = 'KaTeX_Main, "Segoe UI", "Microsoft YaHei", sans-serif';

  // Seamless subtitles covering [0.000, 1.010) verbatim from Master Script §2 Scene 9
  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.140,
      text: '第 0 步：完整的原始问题，外层选两期仓位，内层对手挑最坏分布。'
    },
    {
      p0: 0.140, p1: 0.250,
      text: '求解器不接受其中三样：① 无穷维的 $\\sup_Q$、② 需要排序的 CVaR、③ 绝对值的折角。'
    },
    {
      p0: 0.250, p1: 0.375,
      text: '第 1 步，强对偶 + 两期保守上界：$\\sup_Q$ 变成 $\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$，同时出现障碍 ④ 平方根。'
    },
    {
      p0: 0.375, p1: 0.500,
      text: '第 2 步，CVaR 线性化（RU 改写）：CVaR 变成 $\\eta + \\frac{1}{15}\\sum z_s$，新增 602 个变量（2 个 $\\eta$ + 600 个 $z$）、600 条不等式。'
    },
    {
      p0: 0.500, p1: 0.625,
      text: '第 3 步，非负拆分：$|\\Delta x|$ 变成 $u^+ + u^-$，新增 8 个变量、4 条等式。'
    },
    {
      p0: 0.625, p1: 0.750,
      text: '第 4 步，上镜图提升：$\\|x_k\\|_2$ 变成 $t_k$，新增 2 个变量、2 个二阶锥约束。'
    },
    {
      p0: 0.750, p1: 0.900,
      text: '第 5 步：线性目标 $c^\\top y$，加上线性等式、线性不等式和两个二阶锥，这就是标准 SOCP。'
    },
    {
      p0: 0.900, p1: 1.010,
      text: '共 616 个变量、608 条主约束，内点法毫秒级给出全局最优。'
    }
  ];

  // Deterministic 600-line waterfall particles for Step 2 (z_s >= L_s - eta)
  var WATERFALL = (function () {
    var arr = [];
    var seed = 20261227;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (var i = 0; i < 600; i++) {
      var group = i < 300 ? 0 : 1; // 5d & 10d 300 scenarios each
      var u = (i % 300) / 300;
      arr.push({
        group: group,
        delay: u * 0.55 + rand() * 0.14,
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
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr);
  }

  // Borderless dark feather halo behind floating text (allowed by Visual Bible §1.1)
  function drawSoftDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / Math.max(1, rx));
    var g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.75 * alpha).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.42 * alpha).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft glowing ellipse halo for solver obstacles (borderless radial glow + ellipse contour)
  function drawObstacleGlow(ctx, cx, cy, halfW, halfH, color, alpha, dashed) {
    if (alpha <= 0.01) return;
    var rx = Math.max(13, halfW + 5);
    var ry = Math.max(11, halfH + 4);

    ctx.save();
    ctx.translate(cx, cy);

    // Inner soft glow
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

    // Crisp glowing elliptical contour
    ctx.strokeStyle = rgbaHex(color, (dashed ? 0.55 : 0.84) * alpha);
    ctx.lineWidth = dashed ? 1.2 : 1.5;
    if (dashed) setDashSafe(ctx, [4, 3]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (dashed) setDashSafe(ctx, []);

    ctx.restore();
  }

  // Miniature GOLD disk icon (persistent radius-0.05 object from Scenes 03-08)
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
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Center dot + radius tick
    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.78, cy - r * 0.45);
    ctx.stroke();

    ctx.fillStyle = C.goldBright;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Miniature 3D GOLD second-order cone icon Q^3 (oblique projection matching Scene 08)
  function drawMiniGoldCone(ctx, apexX, apexY, heightPx, radX, radY, alpha, spinRad) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var topY = apexY - heightPx;

    // Soft cone interior fill
    ctx.fillStyle = rgbaHex(C.gold, 0.11);
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(apexX - radX, topY);
    ctx.ellipse(apexX, topY, radX, radY, 0, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();

    // Subtle slant generators
    var nGen = 8;
    for (var i = 0; i < nGen; i++) {
      var ang = (i / nGen) * Math.PI * 2 + (spinRad || 0);
      var gx = apexX + Math.cos(ang) * radX;
      var gy = topY + Math.sin(ang) * radY;
      var isFront = Math.sin(ang) >= 0;
      ctx.strokeStyle = rgbaHex(C.gold, isFront ? 0.55 : 0.22);
      ctx.lineWidth = isFront ? 1.0 : 0.7;
      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(gx, gy);
      ctx.stroke();
    }

    // Outer slant boundary edges
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(apexX - radX, topY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(apexX + radX, topY);
    ctx.stroke();

    // Top circular cross-section rim
    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(apexX, topY, radX, radY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // IVORY central height axis t_k
    ctx.strokeStyle = rgbaHex(C.ivory, 0.85);
    ctx.lineWidth = 1.1;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(apexX, topY - 4);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(apexX, topY, 2.1, 0, Math.PI * 2);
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
    // Shaded feasible side
    ctx.fillStyle = 'rgba(203,213,225,0.20)';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy + 10);
    ctx.lineTo(cx + 11, cy - 10);
    ctx.lineTo(cx + 14, cy + 10);
    ctx.closePath();
    ctx.fill();

    // Hyperplane boundary line
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy + 10);
    ctx.lineTo(cx + 11, cy - 10);
    ctx.stroke();

    // Normal hatch ticks into feasible side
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

  // Compute ledger numbers and active delta badge at progress p
  function evalLedger(p) {
    var vars = 4;
    var cons = 2;
    var deltaV = '';
    var deltaC = '';
    var deltaVSub = '';
    var deltaColor = C.slate;
    var deltaAlpha = 0;

    if (p >= 0.405 && p < 0.500) {
      var t2 = easeInOutCubic(seg(p, 0.410, 0.465));
      vars = Math.round(lerp(4, 606, t2));
      cons = Math.round(lerp(2, 602, t2));
      deltaV = '+602';
      deltaC = '+600';
      deltaVSub = '(2 个 $\\eta$ + 600 个 $z$)';
      deltaColor = '#cbd5e1';
      deltaAlpha = easeOutCubic(seg(p, 0.408, 0.425)) * (1 - easeInOutCubic(seg(p, 0.484, 0.498)));
    } else if (p >= 0.500 && p < 0.625) {
      var t3 = easeInOutCubic(seg(p, 0.538, 0.588));
      vars = Math.round(lerp(606, 614, t3));
      cons = Math.round(lerp(602, 606, t3));
      deltaV = '+8';
      deltaC = '+4';
      deltaColor = C.limeBright;
      deltaAlpha = easeOutCubic(seg(p, 0.538, 0.556)) * (1 - easeInOutCubic(seg(p, 0.606, 0.622)));
    } else if (p >= 0.625 && p < 0.750) {
      var t4 = easeInOutCubic(seg(p, 0.662, 0.712));
      vars = Math.round(lerp(614, 616, t4));
      cons = Math.round(lerp(606, 608, t4));
      deltaV = '+2';
      deltaC = '+2';
      deltaColor = C.goldBright;
      deltaAlpha = easeOutCubic(seg(p, 0.662, 0.680)) * (1 - easeInOutCubic(seg(p, 0.732, 0.748)));
    } else if (p >= 0.750) {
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

  // Draw the bottom-middle Ledger (240..540, 280..330) — NO box, pure typography
  function drawLedger(ctx, p, ledgerAlpha) {
    if (ledgerAlpha <= 0.01) return;
    var ld = evalLedger(p);

    var goldMorph = easeInOutCubic(seg(p, 0.880, 0.915));
    var pulsePhase = seg(p, 0.885, 0.945);
    var pulseScale = 1 + 0.11 * Math.sin(pulsePhase * Math.PI);
    var numColor = mixColor(C.text, C.goldBright, goldMorph);
    var capColor = mixColor(C.muted, C.gold, goldMorph * 0.85);

    var leftX = 300;
    var rightX = 480;
    var numY = 294;
    var capY = 326;

    ctx.save();
    ctx.globalAlpha *= ledgerAlpha;

    // Subtle hairline separator between the two counters
    var divGrad = ctx.createLinearGradient(390, 278, 390, 334);
    divGrad.addColorStop(0, 'rgba(148,163,184,0)');
    divGrad.addColorStop(0.5, rgbaHex(goldMorph > 0.2 ? C.gold : C.slate, 0.30));
    divGrad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = divGrad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(390, 278);
    ctx.lineTo(390, 334);
    ctx.stroke();

    // Subtle golden glow behind numbers during Act 3 pulse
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

    // Big numbers (size 28, centered at 300 & 480)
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

    // Sub-captions
    ctx.font = '500 12px ' + SANS;
    ctx.fillStyle = capColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('变量', leftX, capY);
    ctx.fillText('主约束', rightX, capY);

    // Floating delta badges cleanly to the right of each counter (zero overlap)
    if (ld.deltaAlpha > 0.01 && ld.deltaV) {
      ctx.save();
      ctx.globalAlpha *= ld.deltaAlpha;
      ctx.font = '600 12.5px ' + NUM_FONT;
      ctx.fillStyle = ld.deltaColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ld.deltaV, leftX + 40, numY - 2);
      ctx.fillText(ld.deltaC, rightX + 40, numY - 2);
      if (ld.deltaVSub) {
        root.drawMath(ctx, ld.deltaVSub, leftX, capY + 24, {
          size: 11.4,
          color: '#cbd5e1',
          align: 'center',
          baseline: 'middle'
        });
      }
      ctx.restore();
    }

    ctx.restore();

    // Impact flash on Act 3 gold ledger lock (p = 0.885..0.945)
    if (pulsePhase > 0.01 && pulsePhase < 0.99 && typeof root.drawImpactFlash === 'function') {
      root.drawImpactFlash(ctx, leftX, numY, 36, pulsePhase, { color: C.gold, sparks: 8 });
      root.drawImpactFlash(ctx, rightX, numY, 36, pulsePhase, { color: C.gold, sparks: 8 });
    }
  }

  // Draw the 6 progress dots 0-5 at y = 398 (spacing 70px starting at x = 215)
  function drawProgressDots(ctx, p, barAlpha) {
    if (barAlpha <= 0.01) return;

    var dotY = 396;
    var startX = 215;
    var stepX = 70;

    // Completion milestones for steps 0..5
    var milestones = [0.060, 0.335, 0.460, 0.585, 0.710, 0.885];
    var stepColors = [C.crimson, C.gold, C.slate, C.lime, C.ivory, C.gold];

    // Compute how far the active connecting rail has progressed (0..5)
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
    var allGold = easeInOutCubic(seg(p, 0.885, 0.930));

    ctx.save();
    ctx.globalAlpha *= barAlpha;

    // Base subtle rail
    ctx.strokeStyle = 'rgba(100,116,139,0.30)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(startX, dotY);
    ctx.lineTo(startX + stepX * 5, dotY);
    ctx.stroke();

    // Illuminated rail progress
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

    // 6 Dots + numerals 0..5
    for (var i = 0; i < 6; i++) {
      var dx = startX + i * stepX;
      var lit = easeOutCubic(seg(p, milestones[i] - 0.012, milestones[i] + 0.015));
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

      // Step index numeral 0..5 cleanly below dot (y = 413 -> bottom <= 420 <= 424)
      ctx.font = (lit > 0.5 ? '600 ' : '500 ') + '10.5px ' + NUM_FONT;
      ctx.fillStyle = lit > 0.5 ? (allGold > 0.5 ? C.goldBright : C.text) : C.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), dx, dotY + 16);
    }

    ctx.restore();
  }

  // Draw the top step caption (non-overlapping step transitions, NO title bar)
  function drawStepCaption(ctx, p) {
    var caption = null;
    var color = C.text;
    var a = 0;

    if (p >= 0.038 && p < 0.246) {
      caption = '第 0 步 · 原始极小极大问题';
      color = C.text;
      a = easeOutCubic(seg(p, 0.040, 0.068)) * (1 - easeInOutCubic(seg(p, 0.232, 0.245)));
    } else if (p >= 0.254 && p < 0.371) {
      caption = '第 1 步 · 强对偶 + 两期保守上界';
      color = C.goldBright;
      a = easeOutCubic(seg(p, 0.255, 0.275)) * (1 - easeInOutCubic(seg(p, 0.358, 0.370)));
    } else if (p >= 0.379 && p < 0.496) {
      caption = '第 2 步 · CVaR 线性化（RU 改写）';
      color = '#cbd5e1';
      a = easeOutCubic(seg(p, 0.380, 0.398)) * (1 - easeInOutCubic(seg(p, 0.483, 0.495)));
    } else if (p >= 0.502 && p < 0.621) {
      caption = '第 3 步 · 非负拆分';
      color = C.limeBright;
      a = easeOutCubic(seg(p, 0.503, 0.515)) * (1 - easeInOutCubic(seg(p, 0.608, 0.620)));
    } else if (p >= 0.629 && p < 0.746) {
      caption = '第 4 步 · 上镜图 $\\rightarrow$ 二阶锥';
      color = C.goldBright;
      a = easeOutCubic(seg(p, 0.630, 0.650)) * (1 - easeInOutCubic(seg(p, 0.733, 0.745)));
    } else if (p >= 0.758) {
      caption = '第 5 步 · 标准 SOCP';
      color = C.goldBright;
      a = easeOutCubic(seg(p, 0.760, 0.788));
    }

    if (caption && a > 0.01) {
      ctx.save();
      ctx.globalAlpha *= a;
      root.drawMath(ctx, caption, 390, 56, {
        size: 13.0,
        color: color,
        align: 'center',
        baseline: 'middle'
      });
      ctx.restore();
    }
  }

  // Draw Step 2 600-line SLATE waterfall behind formulas/annotations
  function drawWaterfall(ctx, p) {
    if (p < 0.392 || p > 0.492) return;
    var u = seg(p, 0.394, 0.478);
    var globalFade = easeOutCubic(seg(p, 0.394, 0.410)) * (1 - easeInOutCubic(seg(p, 0.465, 0.490)));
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
      var y = lerp(146, 278, e);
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

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync subtitle bar
        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        // Uniform 780x440 fit, zoom = 1.0
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle deep-space radial ambient glow (Visual Bible §1.1)
        var bgGrad = ctx.createRadialGradient(390, 210, 30, 390, 210, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // HANDOFF FROM SCENE 8 (p = 0.000..0.032): exact baseline y = 150
        // ===================================================================
        if (p < 0.034) {
          var handoffA = 1 - easeInOutCubic(seg(p, 0.004, 0.031));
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

        // Top step caption (all acts, non-overlapping)
        drawStepCaption(ctx, p);

        // Step 2 waterfall (behind text)
        drawWaterfall(ctx, p);

        // ===================================================================
        // ACTS 1 & 2 (p = 0.036..0.778): 2-Line Evolving Pipeline Formula
        // ===================================================================
        var pipeIn = easeOutCubic(seg(p, 0.038, 0.082));
        var pipeOut = 1 - easeInOutCubic(seg(p, 0.750, 0.778));
        var pipeA = pipeIn * pipeOut;

        if (pipeA > 0.01 && p >= 0.036 && p < 0.780) {
          var line1Y = 130;
          var line2Y = 172;
          var collapseT = easeInOutCubic(seg(p, 0.750, 0.778));
          var y1Draw = lerp(line1Y, 136, collapseT);
          var y2Draw = lerp(line2Y, 168, collapseT);

          // Step progress parameters
          var s1Shrink = easeInOutCubic(seg(p, 0.252, 0.285));
          var s1Glide  = easeInOutCubic(seg(p, 0.285, 0.318));
          var s1Unfold = easeOutCubic(seg(p, 0.314, 0.344));

          var s2Morph  = easeInOutCubic(seg(p, 0.380, 0.425));
          var s3Morph  = easeInOutCubic(seg(p, 0.506, 0.554));
          var s4Lift   = easeInOutCubic(seg(p, 0.632, 0.684));

          // ---------------------------------------------------------------
          // Build Line 1 (y = 130): Min + [CVaR -> RU Epigraph] + [sup -> rho norm -> rho t]
          // ---------------------------------------------------------------
          var useSup = p < 0.286;
          var useRu  = p >= 0.402;
          var useRho = p >= 0.314;
          var useT   = p >= 0.658;

          // Obstacle highlight intensities
          var ob1A = easeOutCubic(seg(p, 0.132, 0.150)) * (1 - easeInOutCubic(seg(p, 0.252, 0.278)));
          var ob2Base = easeOutCubic(seg(p, 0.150, 0.168)) * (1 - easeInOutCubic(seg(p, 0.378, 0.404)));
          var ob2A = (p >= 0.250 && p < 0.375) ? ob2Base * 0.45 : ob2Base;
          var ob3Base = easeOutCubic(seg(p, 0.168, 0.186)) * (1 - easeInOutCubic(seg(p, 0.504, 0.530)));
          var ob3A = (p >= 0.250 && p < 0.500) ? ob3Base * 0.55 : ob3Base;
          var ob4GhostA = easeOutCubic(seg(p, 0.186, 0.204)) * (1 - easeInOutCubic(seg(p, 0.244, 0.254)));
          var ob4Base = easeOutCubic(seg(p, 0.332, 0.352)) * (1 - easeInOutCubic(seg(p, 0.630, 0.658)));
          var ob4A = (p >= 0.375 && p < 0.625) ? ob4Base * 0.55 : ob4Base;

          // Line 1 color evolution
          var cvarCol = p < 0.140 ? C.text : mixColor(C.crimsonBright, C.slate, s2Morph);
          var ruCol   = mixColor(C.crimsonBright, C.slate, easeOutCubic(seg(p, 0.402, 0.440)));

          var line1Items = [];
          if (!useRu) {
            line1Items.push({ id: 'min', expr: '$\\min_{x_t, x_{t+1}}$', color: C.text, gap: 6 });
          } else {
            line1Items.push({ id: 'min', expr: '$\\min$', color: C.text, gap: 5 });
          }

          if (useSup) {
            var supCol = mixColor(C.text, C.crimsonBright, easeOutCubic(seg(p, 0.132, 0.150)));
            line1Items.push({
              id: 'sup',
              expr: '$\\sup_{Q \\in \\mathcal{B}}$',
              color: supCol,
              alpha: 1 - s1Shrink,
              scale: lerp(1, 0.35, s1Shrink),
              gap: 10
            });
          }

          if (!useRu) {
            var distSym = p >= 0.300 ? '\\hat{P}' : 'Q';
            var cvarFadeOut = 1 - easeInOutCubic(seg(p, 0.382, 0.402));
            line1Items.push({ id: 'brL', expr: '$[(1-w)\\,$', color: C.text, gap: 6 });
            line1Items.push({
              id: 'cvar1',
              expr: '$\\text{CVaR}^{' + distSym + '}_{5\\text{d}}$',
              color: cvarCol,
              alpha: cvarFadeOut,
              gap: 8
            });
            line1Items.push({ id: 'plusW', expr: '$+\\ w\\,$', color: C.text, gap: 6 });
            line1Items.push({
              id: 'cvar2',
              expr: '$\\text{CVaR}^{' + distSym + '}_{10\\text{d}}$',
              color: cvarCol,
              alpha: cvarFadeOut,
              gap: 6
            });
            line1Items.push({ id: 'brR', expr: '$]$', color: C.text, gap: useRho ? 8 : 0 });
          } else {
            var ruFadeIn = easeOutCubic(seg(p, 0.402, 0.428));
            line1Items.push({ id: 'brL', expr: '$[(1-w)$', color: C.text, gap: 1 });
            line1Items.push({
              id: 'ru1',
              expr: '$(\\eta_1 + \\frac{1}{15}\\sum z_{1,s})$',
              color: ruCol,
              alpha: ruFadeIn,
              gap: 4
            });
            line1Items.push({ id: 'plusW', expr: '$+\\ w$', color: C.text, gap: 1 });
            line1Items.push({
              id: 'ru2',
              expr: '$(\\eta_{10} + \\frac{1}{15}\\sum z_{10,s})$',
              color: ruCol,
              alpha: ruFadeIn,
              gap: 1
            });
            line1Items.push({ id: 'brR', expr: '$]$', color: C.text, gap: 8 });
          }

          if (useRho) {
            var normLiftDy = -12 * Math.sin(s4Lift * Math.PI);
            if (!useT) {
              var normOut = 1 - easeInOutCubic(seg(p, 0.642, 0.658));
              line1Items.push({ id: 'rhoPre', expr: '$+\\ \\rho($', color: C.goldBright, alpha: s1Unfold, gap: 1 });
              line1Items.push({
                id: 'norm1',
                expr: '$\\|x_t\\|_2$',
                color: mixColor(C.goldBright, C.crimsonBright, ob4A * 0.55),
                alpha: s1Unfold * normOut,
                dy: normLiftDy,
                gap: 4
              });
              line1Items.push({ id: 'rhoMid', expr: '$+\\ 0.80$', color: C.goldBright, alpha: s1Unfold, gap: 2 });
              line1Items.push({
                id: 'norm2',
                expr: '$\\|x_{t+1}\\|_2$',
                color: mixColor(C.goldBright, C.crimsonBright, ob4A * 0.55),
                alpha: s1Unfold * normOut,
                dy: normLiftDy,
                gap: 1
              });
              line1Items.push({ id: 'rhoEnd', expr: '$)$', color: C.goldBright, alpha: s1Unfold, gap: 0 });
            } else {
              var tIn = easeOutCubic(seg(p, 0.658, 0.684));
              line1Items.push({ id: 'rhoPre', expr: '$+\\ \\rho($', color: C.goldBright, gap: 1 });
              line1Items.push({
                id: 't1',
                expr: '$t_1$',
                color: C.ivory,
                alpha: tIn,
                dy: normLiftDy * 0.6,
                gap: 4
              });
              line1Items.push({ id: 'rhoMid', expr: '$+\\ 0.80\\,$', color: C.goldBright, gap: 1 });
              line1Items.push({
                id: 't2',
                expr: '$t_2$',
                color: C.ivory,
                alpha: tIn,
                dy: normLiftDy * 0.6,
                gap: 1
              });
              line1Items.push({ id: 'rhoEnd', expr: '$)$', color: C.goldBright, gap: 0 });
            }
          }

          var row1 = measureRow(ctx, line1Items, useRu ? 13.0 : 14.2, 710);

          // ---------------------------------------------------------------
          // Build Line 2 (y = 172): Turnover |·| -> LIME (u^+ + u^-) + Rollover
          // ---------------------------------------------------------------
          var useU = p >= 0.530;
          var absCol = mixColor(C.text, C.crimsonBright, ob3A);
          var uIn = easeOutCubic(seg(p, 0.530, 0.558));
          var absOut = 1 - easeInOutCubic(seg(p, 0.508, 0.530));

          var uSplitScale = lerp(0.86, 1.0, uIn);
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
              scale: uSplitScale,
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
              scale: uSplitScale,
              gap: 6
            });
          }
          line2Items.push({ id: 'roll', expr: '$+\\ \\text{展期项}$', color: C.text, gap: 0 });

          var row2 = measureRow(ctx, line2Items, 14.0, 710);

          // Draw Obstacle Glows BEFORE formula text so text stays crisp
          var slotSup = findSlot(row1, 'sup');
          if (slotSup && ob1A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotSup.xCenter, y1Draw, slotSup.width * 0.5, 12, C.crimson, ob1A * pipeA, false);
          }

          var slotCvar1 = findSlot(row1, 'cvar1');
          var slotCvar2 = findSlot(row1, 'cvar2');
          if (slotCvar1 && ob2A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotCvar1.xCenter, y1Draw, slotCvar1.width * 0.5, 12, C.crimson, ob2A * pipeA, false);
          }
          if (slotCvar2 && ob2A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotCvar2.xCenter, y1Draw, slotCvar2.width * 0.5, 12, C.crimson, ob2A * pipeA, false);
          }

          var slotAbs1 = findSlot(row2, 'abs1');
          var slotAbs2 = findSlot(row2, 'abs2');
          if (slotAbs1 && ob3A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotAbs1.xCenter, y2Draw, slotAbs1.width * 0.5, 11, C.crimson, ob3A * pipeA, false);
          }
          if (slotAbs2 && ob3A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotAbs2.xCenter, y2Draw, slotAbs2.width * 0.5, 11, C.crimson, ob3A * pipeA, false);
          }

          var slotNorm1 = findSlot(row1, 'norm1');
          var slotNorm2 = findSlot(row1, 'norm2');
          if (slotNorm1 && ob4A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotNorm1.xCenter, y1Draw, slotNorm1.width * 0.5, 11, C.crimson, ob4A * pipeA, false);
          }
          if (slotNorm2 && ob4A > 0.01) {
            drawObstacleGlow(ctx, 390 + slotNorm2.xCenter, y1Draw, slotNorm2.width * 0.5, 11, C.crimson, ob4A * pipeA, false);
          }

          // Render both formula rows
          drawRow(ctx, row1, 390, y1Draw, pipeA);
          drawRow(ctx, row2, 390, y2Draw, pipeA);

          // Step 1 flying GOLD disk transition (sup_Q -> disk -> +rho(...))
          if (p >= 0.258 && p <= 0.336) {
            var diskShow = easeOutCubic(seg(p, 0.260, 0.282)) * (1 - easeInOutCubic(seg(p, 0.314, 0.334)));
            var diskStartX = 278;
            var diskEndX = 576;
            var dx = lerp(diskStartX, diskEndX, s1Glide);
            var dy = y1Draw - 26 * Math.sin(s1Glide * Math.PI);
            drawMiniGoldDisk(ctx, dx, dy, lerp(11, 13, Math.sin(s1Glide * Math.PI)), diskShow * pipeA);
          }

          // Obstacle Badges ① ② ③ ④ (carefully positioned with >= 26px clearance from lines)
          if (slotSup && ob1A > 0.02) {
            ctx.save();
            ctx.globalAlpha *= ob1A * pipeA;
            root.drawMath(ctx, '①', 390 + slotSup.xCenter, 96, {
              size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          if (slotCvar1 && slotCvar2 && ob2A > 0.02) {
            var cvarMidX = 390 + (slotCvar1.xCenter + slotCvar2.xCenter) * 0.5;
            ctx.save();
            ctx.globalAlpha *= ob2A * pipeA;
            root.drawMath(ctx, '②', cvarMidX, 96, {
              size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          if (slotAbs1 && slotAbs2 && ob3A > 0.02) {
            var absMidX = 390 + (slotAbs1.xCenter + slotAbs2.xCenter) * 0.5;
            ctx.save();
            ctx.globalAlpha *= ob3A * pipeA;
            root.drawMath(ctx, '③', absMidX, 200, {
              size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Act 1 Ghost Obstacle ④ placeholder ("第 1 步后出现")
          if (ob4GhostA > 0.02) {
            var g4X = 602;
            var g4Y = 204;
            drawObstacleGlow(ctx, g4X, g4Y, 46, 11, C.muted, ob4GhostA * pipeA * 0.85, true);
            ctx.save();
            ctx.globalAlpha *= ob4GhostA * pipeA;
            root.drawMath(ctx, '④ 第 1 步后出现', g4X, g4Y, {
              size: 11.2, color: '#94a3b8', align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Step 1-4 Active Obstacle ④ badge above ||x_k||_2
          if (slotNorm1 && slotNorm2 && ob4A > 0.02) {
            var normMidX = 390 + (slotNorm1.xCenter + slotNorm2.xCenter) * 0.5;
            ctx.save();
            ctx.globalAlpha *= ob4A * pipeA;
            root.drawMath(ctx, '④', normMidX, 96, {
              size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // ---------------------------------------------------------------
          // Step-specific Auxiliary Visuals at y = 230 (mutually exclusive, >= 30px below ③!)
          // ---------------------------------------------------------------
          // Step 1 auxiliary visual (p = 0.295..0.368)
          if (p >= 0.294 && p < 0.370) {
            var aux1A = easeOutCubic(seg(p, 0.298, 0.322)) * (1 - easeInOutCubic(seg(p, 0.354, 0.369)));
            if (aux1A > 0.01) {
              var expr1 = '$\\sup_Q\\ \\Rightarrow\\ +\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$';
              var m1 = root.measureMath(ctx, expr1, { size: 12.6 });
              var iconGap1 = 22;
              var total1 = 20 + iconGap1 + m1.width;
              var start1X = 390 - total1 * 0.5;
              drawMiniGoldDisk(ctx, start1X + 10, 232, 9.5, aux1A * pipeA);
              ctx.save();
              ctx.globalAlpha *= aux1A * pipeA;
              root.drawMath(ctx, expr1, start1X + 20 + iconGap1, 232, {
                size: 12.6, color: C.goldBright, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Step 2 auxiliary visual (p = 0.402..0.494)
          if (p >= 0.402 && p < 0.495) {
            var aux2A = easeOutCubic(seg(p, 0.406, 0.430)) * (1 - easeInOutCubic(seg(p, 0.480, 0.494)));
            if (aux2A > 0.01) {
              drawSoftDarkHalo(ctx, 390, 232, 240, 20, aux2A * pipeA);
              ctx.save();
              ctx.globalAlpha *= aux2A * pipeA;
              root.drawMath(ctx, '$z_s \\ge L_s - \\eta,\\quad z_s \\ge 0$（600 条线性不等式）', 390, 232, {
                size: 12.6, color: '#cbd5e1', align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Step 3 auxiliary visual (p = 0.524..0.618)
          if (p >= 0.524 && p < 0.620) {
            var aux3A = easeOutCubic(seg(p, 0.528, 0.554)) * (1 - easeInOutCubic(seg(p, 0.604, 0.619)));
            if (aux3A > 0.01) {
              ctx.save();
              ctx.globalAlpha *= aux3A * pipeA;
              root.drawMath(ctx, '$x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-,\\quad u_t^+, u_t^- \\ge 0$', 390, 230, {
                size: 13.0, color: C.limeBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Step 4 auxiliary visual (p = 0.648..0.744): miniature 3D GOLD cone + (x_k, t_k) in Q^3
          if (p >= 0.648 && p < 0.745) {
            var aux4A = easeOutCubic(seg(p, 0.652, 0.678)) * (1 - easeInOutCubic(seg(p, 0.730, 0.744)));
            if (aux4A > 0.01) {
              var expr4 = '$(x_k, t_k) \\in \\mathcal{Q}^3 \\quad (\\|x_k\\|_2 \\le t_k,\\ k = 1, 2)$';
              var m4 = root.measureMath(ctx, expr4, { size: 13.0 });
              var coneW = 34;
              var gap4 = 16;
              var start4X = 390 - (coneW + gap4 + m4.width) * 0.5;
              var spin4 = (p - 0.65) * 6.0;
              drawMiniGoldCone(ctx, start4X + 17, 242, 30, 14, 4.8, aux4A * pipeA, spin4);
              ctx.save();
              ctx.globalAlpha *= aux4A * pipeA;
              root.drawMath(ctx, expr4, start4X + coneW + gap4, 226, {
                size: 13.0, color: C.goldBright, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }
          }
        }

        // ===================================================================
        // ACT 3 (p = 0.778..1.000): Step 5 — Standard SOCP Form
        // ===================================================================
        if (p >= 0.778) {
          var act3A = easeOutCubic(seg(p, 0.778, 0.798));
          var stLineA = easeOutCubic(seg(p, 0.785, 0.808));
          var glyphA = easeOutCubic(seg(p, 0.798, 0.822));
          var finalLineA = easeOutCubic(seg(p, 0.946, 0.976));

          // Main objective line: min_{y in R^616} c^T y
          if (act3A > 0.01) {
            ctx.save();
            ctx.globalAlpha *= act3A;
            root.drawMath(ctx, '$\\min_{y \\in \\mathbb{R}^{616}}\\ c^\\top y$', 390, 136, {
              size: 18.0, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Constraint line: s.t. Ay = b (4), Gy <= h (602), (x_k, t_k) in Q^3 (2)
          if (stLineA > 0.01) {
            var stItems = [
              { id: 'st',   expr: 's.t. ', color: '#cbd5e1', gap: 4 },
              { id: 'eq',   expr: '$Ay = b$（4 条），', color: C.limeBright, gap: 6 },
              { id: 'ineq', expr: '$Gy \\le h$（602 条），', color: '#e2e8f0', gap: 6 },
              { id: 'soc',  expr: '$(x_k, t_k) \\in \\mathcal{Q}^3$（2 个）', color: C.goldBright, gap: 0 }
            ];
            var stRow = measureRow(ctx, stItems, 13.5, 700);
            drawRow(ctx, stRow, 390, 184, stLineA);

            // Three miniature color-matched geometric glyphs directly underneath their constraint segments
            if (glyphA > 0.01) {
              var sEq   = findSlot(stRow, 'eq');
              var sIneq = findSlot(stRow, 'ineq');
              var sSoc  = findSlot(stRow, 'soc');
              if (sEq)   drawMiniEqGlyph(ctx, 390 + sEq.xCenter - 6, 224, glyphA);
              if (sIneq) drawMiniHalfspaceGlyph(ctx, 390 + sIneq.xCenter - 6, 224, glyphA);
              if (sSoc)  drawMiniGoldCone(ctx, 390 + sSoc.xCenter - 4, 238, 26, 12, 4.2, glyphA, (p - 0.84) * 5.0);
            }
          }

          // Closing line (p = 0.946..1.000): -> 内点法 · 毫秒级 · 全局最优
          if (finalLineA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= finalLineA;
            root.drawMath(ctx, '$\\rightarrow$ 内点法 · 毫秒级 · 全局最优', 390, 358, {
              size: 14.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Subtle golden vignette pulse during 616/608 gold lock (0.885..0.945)
          var vigP = seg(p, 0.885, 0.945);
          if (vigP > 0.01 && vigP < 0.99 && typeof root.drawVignettePulse === 'function') {
            root.drawVignettePulse(ctx, WORLD_W, WORLD_H, Math.sin(vigP * Math.PI) * 0.28, C.gold);
          }
        }

        // ===================================================================
        // PERSISTENT LEDGER (4/2 -> 606/602 -> 614/606 -> 616/608) & PROGRESS DOTS
        // ===================================================================
        var chromeA = easeOutCubic(seg(p, 0.056, 0.105));
        drawLedger(ctx, p, chromeA);
        drawProgressDots(ctx, p, chromeA);

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
