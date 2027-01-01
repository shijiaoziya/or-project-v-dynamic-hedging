/**
 * Scene 107 (#w-sec34-05b-six-term-accounting): 完整六项目标显式拆解与原点约简
 * Section 3.4.5 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Full 6-term two-period DRO objective in 6 color-coded blocks
 * Act 2 (p = 0.34..0.68): Fixing x_{t+1}: ①+② merge into convex f_{CVaR}(x_t); ⑥ splits into rho||x_t||_2 + C_0
 * Act 3 (p = 0.68..1.01): ③+④+⑤ are nonnegative & vanish at 0, isolating J(x_t) = f_{CVaR}(x_t) + rho||x_t||_2
 *
 * Registers: window.SCENE_STUDIO['w-sec34-05b-six-term-accounting']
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
    gold: '#f7b731',
    goldBright: '#fde68a',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    cyan: '#38bdf8',
    purple: '#c084fc',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    slate: '#94a3b8',
    axis: 'rgba(148,163,184,0.46)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '把完整两期分布鲁棒目标按六大色块展开：① 近端 $5$ 日 CVaR、② 远端 $10$ 日 CVaR、③ 当期换手、④ 次期折扣换手、⑤ 展期平旧成本、⑥ 两期 DRO 范数惩罚。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '固定次期仓位 $x_{t+1}$ 并检验原点 $x_t = 0$：① 与 ② 合并为全局凸函数 $f_{\\mathrm{CVaR}}(x_t)$；⑥ 拆分为当期核心惩罚 $\\rho\\|x_t\\|_2$ 与无关常数 $C_0$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '③、④、⑤ 三项交易摩擦处处非负且在原点均为 $0$，加回只会抬高非零仓位成本；由此精准提炼核心目标 $J(x_t) = f_{\\mathrm{CVaR}}(x_t) + \\rho\\|x_t\\|_2$（§3.4.7 再加回 ③ 项）。'
    }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.48;
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPill(ctx, cx, cy, w, h, stroke, radius, tint) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = radius || 8;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen, dash) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.45;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.8;
    if (dash && dash.length) setDashSafe(ctx, dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.72, y2 - uy * hl * 0.72);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  var TERMS = [
    { id: '①', title: '近端 5 日 CVaR', expr: '$0.25\\,\\mathrm{CVaR}_{0.95}(-W_1(x_t))$', color: C.crimson, bright: C.crimsonBright, tint: 'rgba(251,113,133,0.08)' },
    { id: '②', title: '远端 10 日 CVaR', expr: '$0.75\\,\\mathrm{CVaR}_{0.95}(-W_{10}(x_t,x_{t+1}))$', color: C.orange, bright: C.orangeBright, tint: 'rgba(251,146,60,0.08)' },
    { id: '③', title: '第 1 期当期换手', expr: '$\\alpha c_t^\\top (u_t^+ + u_t^-)$', color: C.blue, bright: C.blueBright, tint: 'rgba(96,165,250,0.08)' },
    { id: '④', title: '第 2 期折扣换手', expr: '$0.80\\,\\alpha c_t^\\top (u_{t+1}^+ + u_{t+1}^-)$', color: C.cyan, bright: C.blueBright, tint: 'rgba(56,189,248,0.08)' },
    { id: '⑤', title: '展期强制平旧', expr: '$\\sum_j r_j\\,\\alpha c_{t,j}|x_{t,j}|$', color: C.purple, bright: C.purple, tint: 'rgba(192,132,252,0.08)' },
    { id: '⑥', title: '两期 DRO 范数', expr: '$\\rho\\|x_t\\|_2 + 0.80\\,\\rho\\|x_{t+1}\\|_2$', color: C.gold, bright: C.goldBright, tint: 'rgba(247,183,49,0.09)' }
  ];

  root.SCENE_STUDIO['w-sec34-05b-six-term-accounting'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;
    var drawMath = root.drawMath;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subText = SUBTITLES[si].text;
              break;
            }
          }
          st.setSubtitle(subText);
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // ACT 1 (p = 0.00..0.34): Six Color-Coded Objective Term Blocks
        // ===================================================================
        var act1A = easeOutCubic(seg(p, 0.00, 0.05)) * (1 - easeInOutCubic(seg(p, 0.30, 0.345)));
        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          drawPill(ctx, 390, 52, 468, 34, C.gold, 8);
          drawMath(ctx, '完整两期 DRO 六项目标分解（初始空仓 $x_{t-1}^{eff} = 0$）', 390, 52, {
            size: 13.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          var cols = [152, 390, 628];
          var rows = [154, 286];
          var bw = 208;
          var bh = 88;

          for (var i = 0; i < 6; i++) {
            var appear = easeOutCubic(seg(p, 0.02 + i * 0.032, 0.08 + i * 0.032));
            if (appear <= 0.01) continue;
            var tm = TERMS[i];
            var cx = cols[i % 3];
            var cy = rows[Math.floor(i / 3)] + (1 - appear) * 14;

            ctx.save();
            ctx.globalAlpha = act1A * appear;
            drawPill(ctx, cx, cy, bw, bh, tm.color, 9, tm.tint);

            drawMath(ctx, tm.id + ' ' + tm.title, cx, cy - 20, {
              size: 12.2, color: tm.bright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, tm.expr, cx, cy + 14, {
              size: 10.8, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Plus signs between blocks
          var plusA = easeOutCubic(seg(p, 0.20, 0.26));
          if (plusA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * plusA;
            drawMath(ctx, '$+$', 271, 154, { size: 16, color: C.slate, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$+$', 509, 154, { size: 16, color: C.slate, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$+$', 271, 286, { size: 16, color: C.slate, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$+$', 509, 286, { size: 16, color: C.slate, align: 'center', baseline: 'middle' });

            drawPill(ctx, 390, 384, 540, 30, 'rgba(148,163,184,0.42)', 7);
            drawMath(ctx, '逐项审计：不遗漏任何一项，检验原点 $x_t = 0$ 的全局最优性', 390, 384, {
              size: 12.2, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Merge ①+② -> f_{CVaR}(x_t) & Split ⑥ -> rho||x_t||_2 + C_0
        // ===================================================================
        var act2A = easeOutCubic(seg(p, 0.335, 0.38)) * (1 - easeInOutCubic(seg(p, 0.645, 0.685)));
        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var pMerge = easeInOutCubic(seg(p, 0.39, 0.50));
          var pSplit = easeInOutCubic(seg(p, 0.48, 0.60));

          drawPill(ctx, 390, 48, 430, 32, C.ivory, 8);
          drawMath(ctx, '固定次期仓位 $x_{t+1}$，考察当期变量 $x_t$ 的结构拆解', 390, 48, {
            size: 12.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          // Left half: ① and ② glide into merged f_{CVaR}(x_t)
          var y1 = lerp(116, 152, pMerge);
          var y2 = lerp(194, 152, pMerge);
          if (pMerge < 0.85) {
            ctx.save();
            ctx.globalAlpha = act2A * (1 - pMerge);
            drawPill(ctx, 206, y1, 274, 48, C.crimson, 8, TERMS[0].tint);
            drawMath(ctx, '① $0.25\\,\\mathrm{CVaR}_{0.95}(-W_1(x_t))$', 206, y1, { size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle' });
            drawPill(ctx, 206, y2, 274, 48, C.orange, 8, TERMS[1].tint);
            drawMath(ctx, '② $0.75\\,\\mathrm{CVaR}_{0.95}(-W_{10}(x_t,x_{t+1}))$', 206, y2, { size: 11.2, color: C.orangeBright, align: 'center', baseline: 'middle' });
            ctx.restore();
          }

          if (pMerge > 0.25) {
            ctx.save();
            ctx.globalAlpha = act2A * clamp01((pMerge - 0.25) / 0.75);
            drawPill(ctx, 206, 152, 296, 86, C.orangeBright, 9, 'rgba(251,146,60,0.10)');
            drawMath(ctx, '① $+$ ② 合并为加权尾部风险', 206, 128, { size: 11.8, color: C.orangeBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$f_{\\mathrm{CVaR}}(x_t)$（全平面凸函数）', 206, 160, { size: 14, color: C.ivory, align: 'center', baseline: 'middle' });

            // Mini convex bowl sketch underneath
            ctx.strokeStyle = C.orangeBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            for (var bx = -58; bx <= 58; bx += 4) {
              var gx = 206 + bx;
              var gy = 250 - (bx * bx) / 140;
              if (bx === -58) ctx.moveTo(gx, gy);
              else ctx.lineTo(gx, gy);
            }
            ctx.stroke();
            drawGlowDot(ctx, 206, 250, 3.8, C.goldBright, 0.6);
            drawMath(ctx, '非负加权保持全局凸性', 206, 272, { size: 11.2, color: C.slate, align: 'center', baseline: 'middle' });
            ctx.restore();
          }

          // Right half: ⑥ splits into rho||x_t||_2 (core) + 0.80 rho||x_{t+1}||_2 -> C_0
          if (pSplit < 0.85) {
            ctx.save();
            ctx.globalAlpha = act2A * (1 - pSplit);
            drawPill(ctx, 564, 152, 286, 62, C.gold, 9, TERMS[5].tint);
            drawMath(ctx, '⑥ $\\rho\\|x_t\\|_2 + 0.80\\,\\rho\\|x_{t+1}\\|_2$', 564, 152, {
              size: 13, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          if (pSplit > 0.20) {
            var spA = clamp01((pSplit - 0.20) / 0.80);
            ctx.save();
            ctx.globalAlpha = act2A * spA;
            var leftSplitX = lerp(564, 488, pSplit);
            var rightSplitX = lerp(564, 654, pSplit);

            drawPill(ctx, leftSplitX, 152, 148, 76, C.goldBright, 9, 'rgba(247,183,49,0.12)');
            drawMath(ctx, '保留当期项', leftSplitX, 130, { size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$\\rho\\|x_t\\|_2$', leftSplitX, 162, { size: 15, color: C.ivory, align: 'center', baseline: 'middle' });

            drawPill(ctx, rightSplitX, 152, 154, 76, C.slate, 9, 'rgba(100,116,139,0.12)');
            drawMath(ctx, '不含 $x_t$ → 常数', rightSplitX, 130, { size: 11.2, color: C.slate, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$0.80\\,\\rho\\|x_{t+1}\\|_2 \\to C_0$', rightSplitX, 162, { size: 11.6, color: C.text, align: 'center', baseline: 'middle' });

            drawMath(ctx, '$+$', 569, 152, { size: 15, color: C.goldBright, align: 'center', baseline: 'middle' });

            drawPill(ctx, 566, 250, 290, 44, C.gold, 8);
            drawMath(ctx, '常数 $C_0$ 不改变 $\\arg\\min_{x_t}$，移入基准截距', 566, 250, {
              size: 11.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Bottom staging strip for ③ ④ ⑤
          drawPill(ctx, 390, 358, 650, 62, 'rgba(96,165,250,0.45)', 9);
          drawMath(ctx, '待处理三项交易摩擦（均与换手/展期有关）：', 390, 342, {
            size: 11.4, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '③ $\\alpha c_t^\\top |x_t|$   ｜   ④ $0.80\\,\\alpha c_t^\\top |(1-r)\\odot x_t|$   ｜   ⑤ $\\sum_j r_j\\,\\alpha c_{t,j}|x_{t,j}|$', 390, 370, {
            size: 11.8, color: C.text, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): ③+④+⑤ >= 0 & Vanish at 0 -> Clean J(x_t)
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          // Top: Three friction terms checked & verified >= 0 and = 0 at origin
          var fricCards = [
            { x: 146, id: '③ 当期换手', f: '$\\alpha c_t^\\top |x_t| \\ge 0$', sub: '原点 $= 0$；§3.4.7 加回', col: C.blueBright },
            { x: 390, id: '④ 次期折扣换手', f: '$0.80\\,\\alpha c_t^\\top |(1-r)\\odot x_t| \\ge 0$', sub: '联合原点 $x_{t+1}=0$ 取 $0$', col: C.cyan },
            { x: 634, id: '⑤ 展期强制平旧', f: '$\\sum_j r_j\\,\\alpha c_{t,j}|x_{t,j}| \\ge 0$', sub: '非换月恒 $0$，原点取 $0$', col: C.purple }
          ];

          for (var fi3 = 0; fi3 < 3; fi3++) {
            var fc = fricCards[fi3];
            var fIn = easeOutCubic(seg(p, 0.69 + fi3 * 0.03, 0.76 + fi3 * 0.03));
            ctx.save();
            ctx.globalAlpha = act3A * fIn;
            drawPill(ctx, fc.x, 96, 218, 92, fc.col, 9);
            drawMath(ctx, fc.id, fc.x, 68, { size: 12, color: fc.col, align: 'center', baseline: 'middle' });
            drawMath(ctx, fc.f, fc.x, 96, { size: 11.4, color: C.ivory, align: 'center', baseline: 'middle' });
            drawMath(ctx, fc.sub, fc.x, 124, { size: 10.6, color: C.slate, align: 'center', baseline: 'middle' });
            ctx.restore();
          }

          // Downward convergence arrows into core verdict
          var coreA = easeOutCubic(seg(p, 0.78, 0.86));
          if (coreA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * coreA;

            drawArrow(ctx, 180, 146, 280, 186, C.emerald, 1.8, 7, [4, 3]);
            drawArrow(ctx, 390, 146, 390, 186, C.emerald, 1.8, 7, [4, 3]);
            drawArrow(ctx, 600, 146, 500, 186, C.emerald, 1.8, 7, [4, 3]);

            drawPill(ctx, 390, 210, 566, 36, C.emerald, 8);
            drawMath(ctx, '③ $+$ ④ $+$ ⑤ 在 $x_t = 0$ 为 $0$、在 $x_t \\ne 0$ 恒 $\\ge 0$ → 只会强化零点最优性', 390, 210, {
              size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });

            // Clean final reduced objective
            drawPill(ctx, 390, 296, 512, 82, C.goldBright, 11, 'rgba(247,183,49,0.09)');
            drawMath(ctx, '原点最优性检验核心目标（省去常数 $C_0$）', 390, 272, {
              size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$J(x_t) = f_{\\mathrm{CVaR}}(x_t) + \\rho\\|x_t\\|_2$', 390, 310, {
              size: 18, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Final link to global inequality chain & §3.4.7 note
          var footA = easeOutCubic(seg(p, 0.87, 0.94));
          if (footA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * footA;
            drawPill(ctx, 390, 384, 620, 34, C.orangeBright, 8);
            drawMath(ctx, '全局传递链：$J(x_t) \\ge J(0) + (\\rho - \\|g\\|_2)\\|x_t\\|_2$ ｜ §3.4.7 加回 ③ 项 $\\alpha c_t^\\top |x_t|$', 390, 384, {
              size: 11.8, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
