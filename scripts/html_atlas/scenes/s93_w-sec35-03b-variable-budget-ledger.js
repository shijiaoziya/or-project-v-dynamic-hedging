/**
 * Scene 93 (#w-sec35-03b-variable-budget-ledger): 变量与约束账本：从 4 到 616
 * Section 3.5.3b — 3-Act, 24.0s 3Blue1Brown Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 第 0 步与第 1 步（4 变量 / 2 约束 -> 强对偶 +0）
 *   - 初始仓位 x_t, x_{t+1} 共 4 个连续变量与 2 条保证金不等式；
 *   - 强对偶消去 sup_Q 仅增加 0 个变量，结构保持 4 / 2。
 * Act 2 (p = 0.34..0.68): 第 2 步与第 3 步（606 / 602 -> 614 / 606）
 *   - 第 2 步 CVaR 线性化引入 η_1, η_10, z_1, z_10 (+602 变量) 与 +600 条线性不等式 -> 606 / 602；
 *   - 第 3 步换手拆分引入 u_t^±, u_{t+1}^± (+8 变量) 与 +4 条线性等式 -> 614 / 606。
 * Act 3 (p = 0.68..1.01): 第 4 步锥化封顶（616 连续变量 / 608 主约束）
 *   - 第 4 步引入 t_1, t_2 (+2 变量) 与 2 个三维二阶锥 Q^3 (+2 锥约束)，
 *     总计定格在 616 个连续变量与 608 条主约束。
 *
 * Registers: window.SCENE_STUDIO['w-sec35-03b-variable-budget-ledger']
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
      text: '我们为整套优化问题记一笔清晰的账本。第 $0$ 步只有两期仓位 $x_t, x_{t+1}$ 共 $4$ 个变量与 $2$ 条保证金不等式；第 $1$ 步强对偶消去 $\\sup_Q$ 时新增 $0$ 个变量，规模仍为 $4$ 变量、$2$ 约束。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '第 $2$ 步对 CVaR 线性化，引入 $\\eta_1, \\eta_{10}$ 与 $600$ 个超额变量 $z_1, z_{10}$，新增 $602$ 个变量和 $600$ 条不等式，规模跳升至 $606 / 602$；第 $3$ 步拆分换手 $u_t^\\pm, u_{t+1}^\\pm$，再添 $8$ 个变量与 $4$ 条等式，达到 $614 / 606$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '第 $4$ 步为两期欧氏范数引入 $t_1, t_2$ 共 $2$ 个高度变量与 $2$ 个三维二阶锥 $\\mathcal{Q}^3$。最终账本定格为 $616$ 个连续变量与 $608$ 条主约束，全程无任何整数变量或非线性根号残留。'
    }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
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

  var LEDGER_ROWS = [
    {
      pStart: 0.02, pEnd: 0.14,
      stepLabel: '第 0 步 · 初始仓位',
      detail: '$x_t, x_{t+1}$ 与保证金',
      dv: '+4', dc: '+2',
      totV: 4, totC: 2,
      color: C.blueBright
    },
    {
      pStart: 0.16, pEnd: 0.28,
      stepLabel: '第 1 步 · 强对偶消去',
      detail: '消去 $\\sup_Q$（零新增）',
      dv: '+0', dc: '+0',
      totV: 4, totC: 2,
      color: C.slate
    },
    {
      pStart: 0.35, pEnd: 0.49,
      stepLabel: '第 2 步 · CVaR 线性化',
      detail: '$\\eta_1, \\eta_{10}, z_1, z_{10}$ 与超额不等式',
      dv: '+602', dc: '+600',
      totV: 606, totC: 602,
      color: C.violetBright
    },
    {
      pStart: 0.51, pEnd: 0.64,
      stepLabel: '第 3 步 · 换手拆分',
      detail: '$u_t^\\pm, u_{t+1}^\\pm$ 与 $4$ 条递推等式',
      dv: '+8', dc: '+4',
      totV: 614, totC: 606,
      color: C.emeraldBright
    },
    {
      pStart: 0.69, pEnd: 0.84,
      stepLabel: '第 4 步 · Epigraph 锥化',
      detail: '$t_1, t_2$ 与 $2$ 个三维二阶锥 $\\mathcal{Q}^3$',
      dv: '+2', dc: '+2',
      totV: 616, totC: 608,
      color: C.goldBright
    }
  ];

  root.SCENE_STUDIO['w-sec35-03b-variable-budget-ledger'] = function (el) {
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

        // Column headers on left ledger (x = 40..486)
        drawMath(ctx, '转化步骤与新增项', 44, 44, { size: 13, color: C.slate, align: 'left', baseline: 'middle' });
        drawMath(ctx, '变量增量', 352, 44, { size: 13, color: C.blueBright, align: 'right', baseline: 'middle' });
        drawMath(ctx, '约束增量', 456, 44, { size: 13, color: C.goldBright, align: 'right', baseline: 'middle' });

        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(42, 60);
        ctx.lineTo(466, 60);
        ctx.stroke();

        // Determine active cumulative totals
        var curVars = 0;
        var curCons = 0;
        var activeRowIdx = -1;

        for (var ri = 0; ri < LEDGER_ROWS.length; ri++) {
          var row = LEDGER_ROWS[ri];
          var rAlpha = easeOutCubic(seg(p, row.pStart, row.pEnd));
          if (rAlpha <= 0.01) continue;

          activeRowIdx = ri;
          curVars = row.totV;
          curCons = row.totC;

          var ry = 94 + ri * 60;
          ctx.save();
          ctx.globalAlpha = rAlpha;

          // Subtle active highlight line on the left
          ctx.fillStyle = row.color;
          ctx.fillRect(42, ry - 14, 3, 28);

          drawMath(ctx, row.stepLabel, 54, ry - 8, {
            size: 13.0, color: C.ivory, align: 'left', baseline: 'middle'
          });
          drawMath(ctx, row.detail, 54, ry + 12, {
            size: 11.4, color: row.color, align: 'left', baseline: 'middle'
          });

          drawMath(ctx, row.dv, 352, ry, {
            size: 13.5, color: row.dv === '+0' ? C.muted : C.blueBright, align: 'right', baseline: 'middle'
          });
          drawMath(ctx, row.dc, 456, ry, {
            size: 13.5, color: row.dc === '+0' ? C.muted : C.goldBright, align: 'right', baseline: 'middle'
          });

          // Hairline separator
          if (ri < LEDGER_ROWS.length - 1) {
            ctx.strokeStyle = 'rgba(148,163,184,0.10)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(42, ry + 30);
            ctx.lineTo(466, ry + 30);
            ctx.stroke();
          }

          ctx.restore();
        }

        // ===================================================================
        // Right Column (x = 505..740): Live Budget Bars & Totals
        // ===================================================================
        var meterX = 524;
        var meterW = 200;
        var varBarY = 128;
        var conBarY = 236;
        var barH = 24;

        // Visual segmented bar proportions (readable for both 4 and 602)
        // Map count to visual width using hybrid log-linear scale so small steps stay visible
        var countToWidth = function (n) {
          if (n <= 0) return 0;
          if (n <= 4) return 18;
          if (n <= 606) return 18 + (n - 4) / 602 * 156;
          return 174 + (n - 606) / 10 * 26;
        };

        // Variables bar
        drawMath(ctx, '连续变量累计', meterX, varBarY - 18, {
          size: 12.8, color: C.blueBright, align: 'left', baseline: 'middle'
        });
        ctx.fillStyle = 'rgba(148,163,184,0.12)';
        ctx.fillRect(meterX, varBarY, meterW, barH);

        var vw = countToWidth(curVars);
        if (vw > 0) {
          var vGrad = ctx.createLinearGradient(meterX, 0, meterX + vw, 0);
          vGrad.addColorStop(0, C.blue);
          vGrad.addColorStop(1, C.violetBright);
          ctx.fillStyle = vGrad;
          ctx.fillRect(meterX, varBarY, vw, barH);
        }
        drawMath(ctx, '$' + curVars + '$ 个', meterX + meterW, varBarY - 18, {
          size: 15.0, color: C.ivory, align: 'right', baseline: 'middle'
        });

        // Constraints bar
        drawMath(ctx, '主约束累计', meterX, conBarY - 18, {
          size: 12.8, color: C.goldBright, align: 'left', baseline: 'middle'
        });
        ctx.fillStyle = 'rgba(148,163,184,0.12)';
        ctx.fillRect(meterX, conBarY, meterW, barH);

        var cw = countToWidth(curCons);
        if (cw > 0) {
          var cGrad = ctx.createLinearGradient(meterX, 0, meterX + cw, 0);
          cGrad.addColorStop(0, C.gold);
          cGrad.addColorStop(1, C.emerald);
          ctx.fillStyle = cGrad;
          ctx.fillRect(meterX, conBarY, cw, barH);
        }
        drawMath(ctx, '$' + curCons + '$ 条', meterX + meterW, conBarY - 18, {
          size: 15.0, color: C.ivory, align: 'right', baseline: 'middle'
        });

        // Running ratio badge
        if (activeRowIdx >= 0) {
          drawPillBadge(ctx, 624, 308, 210, 32, activeRowIdx === 4 ? C.emerald : C.blue);
          drawMath(
            ctx,
            '当前规模：$' + curVars + '$ 变量 / $' + curCons + '$ 约束',
            624,
            308,
            {
              size: 12.4,
              color: activeRowIdx === 4 ? C.emeraldBright : C.ivory,
              align: 'center',
              baseline: 'middle'
            }
          );
        }

        // Act 3 Final Breakdown summary
        var sumA = easeOutCubic(seg(p, 0.85, 0.93));
        if (sumA > 0.01) {
          ctx.save();
          ctx.globalAlpha = sumA;
          drawMath(ctx, '$4 + 0 + 602 + 8 + 2 = 616$', 624, 358, {
            size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$4$ 等式 + $602$ 线性不等式 + $2$ $\\mathcal{Q}^3$', 624, 382, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
