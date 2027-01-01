/**
 * Scene 104 (#w-sec53-01b-ablation-step-ledger): 渐进式消融实验实证阶梯台账
 * Section 5.3.1b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Exact numbers from docs/study_guide.md (lines 1753-1835 & 915/1946):
 *   - Unhedged baseline (510880): CAGR +5.74%, Sharpe 0.4124, MaxDD -23.63%, OOS Sharpe 0.7927
 *   - Nominal CVaR (rho = 0.00): CAGR +0.75%, Sharpe 0.122, MaxDD -37.33%
 *   - Single-period DRO (rho = 0.05): CAGR +5.87%, Sharpe 0.4609, MaxDD -19.41%
 *   - Two-period lookahead + outer hysteresis: Turnover 27.11x -> 14.25x, Cost 0.48% -> 0.28%
 *   - Final complete strategy: CAGR +8.73%, Sharpe 0.6137, OOS Sharpe 0.8867, MaxDD -20.31%
 *
 * Registers: window.SCENE_STUDIO['w-sec53-01b-ablation-step-ledger']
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
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    slate: '#94a3b8',
    axis: 'rgba(148,163,184,0.46)',
    grid: 'rgba(148,163,184,0.08)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '基准对照：510880 无对冲基准全样本 $\\mathrm{CAGR} = +5.74\\%$、夏普 $0.4124$；而名义 CVaR（$\\rho = 0$）因过度拟合高频噪声，年化骤降至 $+0.75\\%$、夏普跌至 $0.122$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '加入单步 DRO（$\\rho = 0.05$）夏普回升至 $0.4609$；再引入两期前瞻滚动与外层滞回带后，年换手由 $27.11\\times$ 压降至 $14.25\\times$，年化交易成本由 $0.48\\%$ 降至 $0.28\\%$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '最终完整策略实现全样本 $\\mathrm{CAGR} = +8.73\\%$、夏普 $0.6137$、严格样本外夏普 $0.8867$、最大回撤收窄至 $-20.31\\%$，完成稳健跃升。'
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    var r = radius || 6;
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
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen) {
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
    ctx.lineWidth = lineWidth || 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.7, y2 - uy * hl * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  var STAGES = [
    { label: '名义 CVaR', sub: '$\\rho=0.00$', sharpe: 0.1220, cagr: '+0.75\\%', dd: '-37.33\\%', color: C.crimson, bright: C.crimsonBright, t0: 0.08, t1: 0.22 },
    { label: '无对冲基准', sub: '510880', sharpe: 0.4124, cagr: '+5.74\\%', dd: '-23.63\\%', color: C.blue, bright: C.blueBright, t0: 0.02, t1: 0.14 },
    { label: '单步 DRO', sub: '$\\rho=0.05$', sharpe: 0.4609, cagr: '+5.87\\%', dd: '-19.41\\%', color: C.orange, bright: C.orangeBright, t0: 0.35, t1: 0.46 },
    { label: '两期+滞回', sub: '全样本', sharpe: 0.6137, cagr: '+8.73\\%', dd: '-20.31\\%', color: C.emerald, bright: C.emeraldBright, t0: 0.68, t1: 0.79 },
    { label: '两期+滞回', sub: 'OOS 538日', sharpe: 0.8867, cagr: '+13.61\\%', dd: '严格样本外', color: C.gold, bright: C.goldBright, t0: 0.75, t1: 0.88 }
  ];

  root.SCENE_STUDIO['w-sec53-01b-ablation-step-ledger'] = function (el) {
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

        var bgGrad = ctx.createRadialGradient(360, 220, 30, 360, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Left Waterfall Chart (x: 56..490, y: 56..350)
        var chartX0 = 66;
        var chartX1 = 486;
        var baseY = 342;
        var maxH = 250;
        var maxSR = 1.00;

        // Grid
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var gLevels = [0.25, 0.50, 0.75];
        for (var gi = 0; gi < gLevels.length; gi++) {
          var gy = baseY - (gLevels[gi] / maxSR) * maxH;
          ctx.beginPath();
          ctx.moveTo(chartX0, gy);
          ctx.lineTo(chartX1, gy);
          ctx.stroke();
          drawMath(ctx, '$' + gLevels[gi].toFixed(2) + '$', chartX0 - 22, gy, {
            size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
          });
        }

        drawArrow(ctx, chartX0 - 8, baseY, chartX1 + 10, baseY, C.axis, 1.5, 7);
        drawArrow(ctx, chartX0, baseY + 8, chartX0, baseY - maxH - 18, C.axis, 1.5, 7);
        drawMath(ctx, 'Sharpe', chartX0 + 18, baseY - maxH - 22, {
          size: 11.5, color: C.text, align: 'center', baseline: 'middle'
        });

        var barW = 54;
        var barGap = 24;
        var startBX = 86;

        for (var i = 0; i < STAGES.length; i++) {
          var s = STAGES[i];
          var grow = easeOutCubic(seg(p, s.t0, s.t1));
          if (grow <= 0.01) continue;

          var bx = startBX + i * (barW + barGap);
          var bh = Math.max(4, (s.sharpe / maxSR) * maxH * grow);
          var by = baseY - bh;

          var grad = ctx.createLinearGradient(0, by, 0, baseY);
          grad.addColorStop(0, s.color);
          grad.addColorStop(1, 'rgba(15,23,42,0.45)');
          ctx.fillStyle = grad;
          ctx.fillRect(bx, by, barW, bh);
          ctx.strokeStyle = s.bright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(bx, by, barW, bh);

          // Value above bar
          if (grow > 0.5) {
            ctx.save();
            ctx.globalAlpha = clamp01((grow - 0.5) * 2);
            drawMath(ctx, '$' + s.sharpe.toFixed(4) + '$', bx + barW * 0.5, by - 14, {
              size: 11.5, color: s.bright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$' + s.cagr + '$', bx + barW * 0.5, by - 30, {
              size: 10.5, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Bottom labels
          drawMath(ctx, s.label, bx + barW * 0.5, baseY + 18, {
            size: 11, color: s.bright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, s.sub, bx + barW * 0.5, baseY + 34, {
            size: 10.2, color: C.slate, align: 'center', baseline: 'middle'
          });
        }

        // ===================================================================
        // Right Panel: Act 2 Turnover & Cost Reduction -> Act 3 Final Ledger
        // ===================================================================
        var act2PanelA = easeOutCubic(seg(p, 0.42, 0.50)) * (1 - easeOutCubic(seg(p, 0.67, 0.72)));
        if (act2PanelA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2PanelA;
          drawPill(ctx, 512, 66, 236, 276, C.pillBg, 'rgba(251,146,60,0.62)', 8);
          drawMath(ctx, '两期前瞻 + 外层滞回带', 630, 92, {
            size: 13.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Turnover bars: 27.11x -> 14.25x
          drawMath(ctx, '年化换手率（$-47\\%$）', 630, 128, {
            size: 12, color: C.text, align: 'center', baseline: 'middle'
          });
          var toProg = easeOutCubic(seg(p, 0.46, 0.58));
          ctx.fillStyle = 'rgba(251,113,133,0.52)';
          ctx.fillRect(540, 148, 152 * toProg, 16);
          drawMath(ctx, '$27.11\\times$', 714, 156, {
            size: 11.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          ctx.fillStyle = 'rgba(52,211,153,0.65)';
          ctx.fillRect(540, 174, 80 * toProg, 16);
          drawMath(ctx, '$14.25\\times$', 646, 182, {
            size: 11.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Cost bars: 0.48% -> 0.28%
          drawMath(ctx, '年化交易成本拖累', 630, 224, {
            size: 12, color: C.text, align: 'center', baseline: 'middle'
          });
          ctx.fillStyle = 'rgba(251,146,60,0.52)';
          ctx.fillRect(540, 244, 144 * toProg, 16);
          drawMath(ctx, '$0.48\\%$', 710, 252, {
            size: 11.5, color: C.orangeBright, align: 'center', baseline: 'middle'
          });
          ctx.fillStyle = 'rgba(52,211,153,0.65)';
          ctx.fillRect(540, 270, 84 * toProg, 16);
          drawMath(ctx, '$0.28\\%$', 650, 278, {
            size: 11.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawMath(ctx, '前瞻影价吸收短期噪音', 630, 316, {
            size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Act 3 Final Complete Strategy Ledger Pill
        var act3PanelA = easeOutCubic(seg(p, 0.72, 0.82));
        if (act3PanelA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3PanelA;
          drawPill(ctx, 512, 66, 236, 276, C.pillBg, 'rgba(52,211,153,0.75)', 8);
          drawMath(ctx, '完整策略实证台账', 630, 94, {
            size: 14, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          var rows = [
            { k: '全样本 CAGR', v: '$+8.73\\%$', c: C.emeraldBright },
            { k: '全样本 Sharpe', v: '$0.6137$', c: C.emeraldBright },
            { k: 'OOS Sharpe', v: '$0.8867$', c: C.goldBright },
            { k: '最大回撤 MaxDD', v: '$-20.31\\%$', c: C.blueBright },
            { k: '年换手 / 成本', v: '$14.25\\times$ / $0.28\\%$', c: C.text }
          ];
          for (var ri = 0; ri < rows.length; ri++) {
            var ry = 134 + ri * 40;
            setDashSafe(ctx, [2, 3]);
            ctx.strokeStyle = 'rgba(148,163,184,0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(528, ry + 18);
            ctx.lineTo(732, ry + 18);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawMath(ctx, rows[ri].k, 532, ry, {
              size: 11.5, color: C.slate, align: 'left', baseline: 'middle'
            });
            drawMath(ctx, rows[ri].v, 730, ry, {
              size: 12.5, color: rows[ri].c, align: 'right', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // Act 1 Top-Left Drag Callout Pill (drawn after bars)
        var act1DragA = easeOutCubic(seg(p, 0.14, 0.22)) * (1 - easeOutCubic(seg(p, 0.32, 0.36)));
        if (act1DragA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1DragA;
          drawPill(ctx, 512, 110, 236, 120, C.pillBg, 'rgba(251,113,133,0.72)', 8);
          drawMath(ctx, '名义对冲拖累警示', 630, 140, {
            size: 13.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$\\mathrm{CAGR}: +5.74\\% \\to +0.75\\%$', 630, 172, {
            size: 12, color: C.ivory, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$\\mathrm{MaxDD}: -23.63\\% \\to -37.33\\%$', 630, 200, {
            size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
