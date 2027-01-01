/**
 * Scene 94 (#w-sec35-05b-full-equation-to-matrix): 全方程到标准 SOCP 矩阵封装
 * Section 3.5.5b — 3-Act, 24.0s 3Blue1Brown Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): y ∈ R^616 分色向量块与线性目标 c^T y 对齐
 *   - 展示 y ∈ R^616 的五大分色块：x(4), u^±(8), η(2), z(600), t(2)，
 *     与上方线性目标系数向量 c^T 逐块对齐。
 * Act 2 (p = 0.34..0.68): 递推等式 -> Ay = b 与 CVaR/保证金 -> Gy <= h
 *   - 将 4 条仓位递推等式连向稀疏矩阵方程 Ay = b，
 *     将 600 条 CVaR 超额不等式与 2 条保证金不等式连向 Gy <= h。
 * Act 3 (p = 0.68..1.01): 二阶锥 Q^3 封装与符号约束线性化附注
 *   - 将 (x_t, t_1), (x_{t+1}, t_2) 连向 2 个三维二阶锥 Q^3；
 *   - 底部附注说明纯空/纯多符号边界 (x_fut <= 0, x_put >= 0) 使展期与保证金中的 |x|
 *     直接化为线性项，无需额外变量。
 *
 * Registers: window.SCENE_STUDIO['w-sec35-05b-full-equation-to-matrix']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#fb7185',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    cyan: '#22d3ee',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '我们将全部 $616$ 个变量按功能拼成向量 $y \\in \\mathbb{R}^{616}$，依次排列仓位 $x$、换手 $u^\\pm$、阈值 $\\eta$、超额 $z$ 与高度 $t$，并与目标系数 $c^\\top$ 逐块对齐形成线性目标 $c^\\top y$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '接下来把约束归位：$4$ 条仓位递推等式封装进稀疏线性等式 $Ay = b$；$600$ 条 CVaR 超额不等式与 $2$ 条保证金不等式则共同装入线性不等式 $Gy \\le h$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '最后将 $(x_t, t_1)$ 与 $(x_{t+1}, t_2)$ 接入两个三维二阶锥 $\\mathcal{Q}^3$。值得一提的是，纯空期货与纯多认沽的符号边界让展期和保证金里的 $|x|$ 直接变成线性项，无需额外变量。'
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

  function drawPillBadge(ctx, cx, cy, w, h, borderColor) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = Math.min(10, h * 0.5);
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
    ctx.fillStyle = 'rgba(8,13,24,0.96)';
    ctx.fill();
    ctx.strokeStyle = borderColor || 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawBezierConnect(ctx, x1, y1, x2, y2, color, prog, lw) {
    var t = clamp01(prog);
    if (t <= 0.01) return;
    var mx = lerp(x1, x2, 0.5);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.globalAlpha *= t;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(mx, y1, mx, y2, x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  // 5 color-coded blocks of y in R^616
  var Y_BLOCKS = [
    { label: '$x$', dim: '$4$', w: 72, color: C.blueBright, fill: 'rgba(96,165,250,0.22)', cLabel: '$0$' },
    { label: '$u^\\pm$', dim: '$8$', w: 92, color: C.emeraldBright, fill: 'rgba(52,211,153,0.22)', cLabel: '换手成本' },
    { label: '$\\eta$', dim: '$2$', w: 66, color: C.cyan, fill: 'rgba(34,211,238,0.22)', cLabel: 'CVaR' },
    { label: '$z$', dim: '$600$', w: 230, color: C.violetBright, fill: 'rgba(167,139,250,0.22)', cLabel: '$\\frac{1}{15}$ 权重' },
    { label: '$t$', dim: '$2$', w: 76, color: C.goldBright, fill: 'rgba(247,183,49,0.24)', cLabel: '$\\rho$ 权重' }
  ];

  root.SCENE_STUDIO['w-sec35-05b-full-equation-to-matrix'] = function (el) {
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
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.18)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // ACT 1 (p = 0.00..0.34): y ∈ R^616 Blocks + c^T y Objective Alignment
        // ===================================================================
        var act1A = easeOutCubic(seg(p, 0.01, 0.12));
        var objA = easeOutCubic(seg(p, 0.14, 0.28));

        var vecStartX = 148;
        var vecY = 104;
        var vecH = 30;
        var cY = 56;
        var cH = 24;
        var gap = 5;

        var blockCenters = [];
        var curX = vecStartX;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          drawMath(ctx, '$y \\in \\mathbb{R}^{616}$', 132, vecY + vecH * 0.5, {
            size: 13.5, color: C.ivory, align: 'right', baseline: 'middle'
          });

          for (var bi = 0; bi < Y_BLOCKS.length; bi++) {
            var blk = Y_BLOCKS[bi];
            ctx.fillStyle = blk.fill;
            ctx.fillRect(curX, vecY, blk.w, vecH);
            ctx.strokeStyle = blk.color;
            ctx.lineWidth = 1.4;
            ctx.strokeRect(curX, vecY, blk.w, vecH);

            var bcx = curX + blk.w * 0.5;
            blockCenters.push({ x: bcx, y: vecY + vecH, blk: blk });

            drawMath(ctx, blk.label + ' (' + blk.dim + ')', bcx, vecY + vecH * 0.5, {
              size: 12.0, color: blk.color, align: 'center', baseline: 'middle'
            });

            // Aligned c^T blocks above
            if (objA > 0.01) {
              ctx.save();
              ctx.globalAlpha = act1A * objA;
              ctx.fillStyle = 'rgba(148,163,184,0.08)';
              ctx.fillRect(curX, cY, blk.w, cH);
              ctx.strokeStyle = 'rgba(148,163,184,0.34)';
              ctx.lineWidth = 1.0;
              ctx.strokeRect(curX, cY, blk.w, cH);
              drawMath(ctx, blk.cLabel, bcx, cY + cH * 0.5, {
                size: 10.8, color: C.text, align: 'center', baseline: 'middle'
              });

              // Vertical alignment tick
              ctx.strokeStyle = 'rgba(148,163,184,0.28)';
              ctx.beginPath();
              ctx.moveTo(bcx, cY + cH);
              ctx.lineTo(bcx, vecY);
              ctx.stroke();
              ctx.restore();
            }

            curX += blk.w + gap;
          }

          if (objA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * objA;
            drawMath(ctx, '$\\min\\ c^\\top y$', 132, cY + cH * 0.5, {
              size: 13.5, color: C.goldBright, align: 'right', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Turnover -> Ay = b & CVaR/Margin -> Gy <= h
        // ===================================================================
        var eqA = easeOutCubic(seg(p, 0.35, 0.48));
        var ineqA = easeOutCubic(seg(p, 0.50, 0.64));

        // Row 1: Ay = b (4 turnover equations)
        if (eqA > 0.01) {
          ctx.save();
          ctx.globalAlpha = eqA;
          var r1Y = 204;

          drawMath(ctx, '$4$ 条仓位递推等式', 194, r1Y - 10, {
            size: 12.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$x = x^{\\text{eff}} + u^+ - u^-$', 194, r1Y + 12, {
            size: 12.0, color: C.text, align: 'center', baseline: 'middle'
          });

          drawBezierConnect(ctx, 304, r1Y, 444, r1Y, C.emeraldBright, eqA, 2.0);

          drawPillBadge(ctx, 566, r1Y, 212, 34, C.emerald);
          drawMath(ctx, '$Ay = b$（$4 \\times 616$ 稀疏等式）', 566, r1Y, {
            size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Row 2: Gy <= h (600 CVaR + 2 margin inequalities)
        if (ineqA > 0.01) {
          ctx.save();
          ctx.globalAlpha = ineqA;
          var r2Y = 268;

          drawMath(ctx, '$600$ 条 CVaR + $2$ 条保证金', 194, r2Y - 10, {
            size: 12.8, color: C.violetBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$L_s - \\eta \\le z_s,\\ z_s \\ge 0$', 194, r2Y + 12, {
            size: 12.0, color: C.text, align: 'center', baseline: 'middle'
          });

          drawBezierConnect(ctx, 304, r2Y, 444, r2Y, C.violetBright, ineqA, 2.0);

          drawPillBadge(ctx, 566, r2Y, 212, 34, C.violet);
          drawMath(ctx, '$Gy \\le h$（$602 \\times 616$ 线性不等式）', 566, r2Y, {
            size: 12.0, color: C.violetBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): 2 Q^3 Cones + Pure-Short Sign Linearization
        // ===================================================================
        var coneA = easeOutCubic(seg(p, 0.69, 0.80));
        if (coneA > 0.01) {
          ctx.save();
          ctx.globalAlpha = coneA;
          var r3Y = 332;

          drawMath(ctx, '两期范数与高度变量', 194, r3Y - 10, {
            size: 12.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$(x_t, t_1),\\ (x_{t+1}, t_2)$', 194, r3Y + 12, {
            size: 12.2, color: C.text, align: 'center', baseline: 'middle'
          });

          drawBezierConnect(ctx, 304, r3Y, 444, r3Y, C.goldBright, coneA, 2.0);

          drawPillBadge(ctx, 566, r3Y, 212, 34, C.gold);
          drawMath(ctx, '$2$ 个三维二阶锥 $\\mathcal{Q}^3$', 566, r3Y, {
            size: 12.4, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Bottom callout: Pure-short / pure-long sign bounds eliminate extra |x| variables
        var noteA = easeOutCubic(seg(p, 0.82, 0.92));
        if (noteA > 0.01) {
          ctx.save();
          ctx.globalAlpha = noteA;
          drawPillBadge(ctx, 390, 394, 646, 32, C.emerald);
          drawMath(
            ctx,
            '符号约束 $x_{\\text{fut}} \\le 0,\\ x_{\\text{put}} \\ge 0$ 使展期与保证金中的 $|x|$ 直接化为线性项，无需额外变量',
            390,
            394,
            {
              size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
            }
          );
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
