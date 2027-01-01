/**
 * Scene 102 (#w-sec52-02b-cscv-4block-walk): CSCV-PBO 4 块 C(4,2)=6 组合交叉验证走查
 * Section 5.2.2b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 4 blocks (B1, B2, B3, B4) for Strategies A, B, C
 * Act 2 (p = 0.34..0.68): Highlight split (B1, B3) IS -> (B2, B4) OOS (B wins IS 1.35, last OOS -0.25)
 * Act 3 (p = 0.68..1.01): All 6 splits scoreboard (5/6 A robust, 1/6 overfit -> PBO = 16.67%), C(16,8) = 12,870
 *
 * Registers: window.SCENE_STUDIO['w-sec52-02b-cscv-4block-walk']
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
    axis: 'rgba(148,163,184,0.45)',
    grid: 'rgba(148,163,184,0.08)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '将全样本均分为 $4$ 个时序块 $(B_{1}, B_{2}, B_{3}, B_{4})$：稳健策略 A 各块夏普稳定在 $[0.80, 0.70, 0.90, 0.60]$，过拟合策略 B 为 $[1.40, -0.20, 1.30, -0.30]$，平庸策略 C 为 $[0.40, 0.50, 0.30, 0.45]$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '考察划分 $(B_{1}, B_{3})$ 样本内 $\\to (B_{2}, B_{4})$ 样本外：运气极佳的策略 B 以 $1.35$ 夺得样本内冠军，却在样本外跌至 $-0.25$ 垫底（$r_{c} = 0.25,\\; \\omega_{c} = -1.10 < 0$），记为 $1$ 次过拟合命中。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '遍历全部 $C(4,2) = 6$ 种划分：策略 A 在 $5/6$ 划分中样本外保持稳健，仅 $1/6$ 过拟合，得 $\\mathrm{PBO} = 16.67\\%$；实际研究可扩展至 $C(16,8) = 12{,}870$ 种对称划分。'
    }
  ];

  var STRATS = [
    { name: '策略 A（稳健）', color: C.emerald, bright: C.emeraldBright, vals: [0.80, 0.70, 0.90, 0.60] },
    { name: '策略 B（偏科）', color: C.crimson, bright: C.crimsonBright, vals: [1.40, -0.20, 1.30, -0.30] },
    { name: '策略 C（平庸）', color: C.blue, bright: C.blueBright, vals: [0.40, 0.50, 0.30, 0.45] }
  ];

  var SPLITS = [
    { isLabel: '(B1, B2)', oosLabel: '(B3, B4)', winner: 'A (0.75)', oosRank: '第 1 名 (0.75)', overfit: false },
    { isLabel: '(B1, B3)', oosLabel: '(B2, B4)', winner: 'B (1.35)', oosRank: '垫底 (-0.25)', overfit: true },
    { isLabel: '(B1, B4)', oosLabel: '(B2, B3)', winner: 'A (0.70)', oosRank: '第 1 名 (0.80)', overfit: false },
    { isLabel: '(B2, B3)', oosLabel: '(B1, B4)', winner: 'A (0.80)', oosRank: '第 1 名 (0.70)', overfit: false },
    { isLabel: '(B2, B4)', oosLabel: '(B1, B3)', winner: 'A (0.65)', oosRank: '第 2 名 (0.85)', overfit: false },
    { isLabel: '(B3, B4)', oosLabel: '(B1, B2)', winner: 'A (0.75)', oosRank: '第 1 名 (0.75)', overfit: false }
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

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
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

  root.SCENE_STUDIO['w-sec52-02b-cscv-4block-walk'] = function (el) {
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
        // ACT 1 & ACT 2 TOP MATRIX (p = 0.00..0.68)
        // ===================================================================
        var matA = easeOutCubic(seg(p, 0.00, 0.08)) * (1 - easeInOutCubic(seg(p, 0.64, 0.69)));
        var act2On = easeOutCubic(seg(p, 0.34, 0.42));

        if (matA > 0.01) {
          ctx.save();
          ctx.globalAlpha = matA;

          var colX0 = 186;
          var colW = 126;
          var colGap = 12;
          var rowY0 = 86;
          var rowH = 54;
          var rowGap = 14;

          // Column headers B1..B4
          for (var b = 0; b < 4; b++) {
            var cx = colX0 + b * (colW + colGap);
            var isIS = (b === 0 || b === 2);
            var hdrStroke = act2On > 0.2
              ? (isIS ? C.gold : C.crimson)
              : 'rgba(148,163,184,0.35)';
            drawPill(ctx, cx, 42, colW, 30, C.pillBg, hdrStroke, 5);
            var hdrLabel = '$B_{' + (b + 1) + '}$';
            if (act2On > 0.35) {
              hdrLabel = isIS ? '$B_{' + (b + 1) + '}$ (IS)' : '$B_{' + (b + 1) + '}$ (OOS)';
            }
            drawMath(ctx, hdrLabel, cx + colW * 0.5, 57, {
              size: 13,
              color: act2On > 0.2 ? (isIS ? C.goldBright : C.crimsonBright) : C.ivory,
              align: 'center',
              baseline: 'middle'
            });
          }

          // Strategy rows A, B, C
          for (var r = 0; r < STRATS.length; r++) {
            var stObj = STRATS[r];
            var ry = rowY0 + r * (rowH + rowGap);
            var rowAppear = easeOutCubic(seg(p, 0.03 + r * 0.04, 0.12 + r * 0.04));

            ctx.save();
            ctx.globalAlpha = matA * rowAppear;
            drawPill(ctx, 32, ry + 6, 138, rowH - 12, C.pillBg, stObj.color, 5);
            drawMath(ctx, stObj.name, 101, ry + rowH * 0.5, {
              size: 12.5, color: stObj.bright, align: 'center', baseline: 'middle'
            });

            for (var c = 0; c < 4; c++) {
              var cellX = colX0 + c * (colW + colGap);
              var v = stObj.vals[c];
              var isIS2 = (c === 0 || c === 2);
              var cellBorder = act2On > 0.2
                ? (isIS2 ? 'rgba(247,183,49,0.65)' : 'rgba(251,113,133,0.60)')
                : 'rgba(148,163,184,0.22)';
              var cellFill = act2On > 0.2
                ? (isIS2 ? 'rgba(247,183,49,0.08)' : 'rgba(251,113,133,0.07)')
                : 'rgba(15,23,42,0.70)';

              drawPill(ctx, cellX, ry, colW, rowH, cellFill, cellBorder, 6);

              // Mini horizontal bar inside cell
              var barMid = cellX + colW * 0.5;
              var barScaleW = 46;
              var bw = (Math.abs(v) / 1.5) * barScaleW;
              ctx.fillStyle = v >= 0 ? stObj.color : C.crimson;
              ctx.globalAlpha = matA * rowAppear * 0.32;
              if (v >= 0) ctx.fillRect(barMid, ry + rowH - 12, bw, 5);
              else ctx.fillRect(barMid - bw, ry + rowH - 12, bw, 5);
              ctx.globalAlpha = matA * rowAppear;

              var valStr = (v >= 0 ? '+' : '') + v.toFixed(2);
              drawMath(ctx, '$' + valStr + '$', cellX + colW * 0.5, ry + 21, {
                size: 14, color: v >= 0 ? stObj.bright : C.crimsonBright, align: 'center', baseline: 'middle'
              });
            }
            ctx.restore();
          }

          // Act 2 Lower Split Summary: IS Mean vs OOS Mean
          if (act2On > 0.05) {
            ctx.save();
            ctx.globalAlpha = matA * act2On;

            // Left panel: IS (B1, B3)
            var isPanelX = 44;
            var panelY = 294;
            var panelW = 330;
            var panelH = 114;
            drawPill(ctx, isPanelX, panelY, panelW, panelH, C.pillBg, 'rgba(247,183,49,0.65)', 8);
            drawMath(ctx, '样本内 $(B_{1}, B_{3})$ 均值', isPanelX + 165, panelY + 20, {
              size: 13, color: C.goldBright, align: 'center', baseline: 'middle'
            });

            var isMeans = [
              { label: 'A', val: 0.85, col: C.emeraldBright },
              { label: 'B', val: 1.35, col: C.goldBright, win: true },
              { label: 'C', val: 0.35, col: C.blueBright }
            ];
            for (var im = 0; im < isMeans.length; im++) {
              var iy = panelY + 44 + im * 22;
              var barLen = (isMeans[im].val / 1.5) * 140;
              ctx.fillStyle = isMeans[im].win ? C.gold : 'rgba(148,163,184,0.35)';
              ctx.fillRect(isPanelX + 86, iy - 6, barLen, 12);
              drawMath(ctx, isMeans[im].label + ': $' + isMeans[im].val.toFixed(2) + '$', isPanelX + 46, iy, {
                size: 11.5, color: isMeans[im].col, align: 'center', baseline: 'middle'
              });
              if (isMeans[im].win) {
                drawMath(ctx, 'IS 冠军', isPanelX + 86 + barLen + 34, iy, {
                  size: 11.5, color: C.goldBright, align: 'center', baseline: 'middle'
                });
              }
            }

            // Right panel: OOS (B2, B4)
            var oosPanelX = 406;
            drawPill(ctx, oosPanelX, panelY, panelW, panelH, C.pillBg, 'rgba(251,113,133,0.72)', 8);
            drawMath(ctx, '样本外 $(B_{2}, B_{4})$ 均值', oosPanelX + 165, panelY + 20, {
              size: 13, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });

            var oosMeans = [
              { label: 'A', val: 0.65, col: C.emeraldBright },
              { label: 'C', val: 0.475, col: C.blueBright },
              { label: 'B', val: -0.25, col: C.crimsonBright, lose: true }
            ];
            for (var om = 0; om < oosMeans.length; om++) {
              var oy2 = panelY + 44 + om * 22;
              var zeroX = oosPanelX + 126;
              var obw = (Math.abs(oosMeans[om].val) / 1.5) * 140;
              ctx.fillStyle = oosMeans[om].lose ? C.crimson : 'rgba(52,211,153,0.45)';
              if (oosMeans[om].val >= 0) ctx.fillRect(zeroX, oy2 - 6, obw, 12);
              else ctx.fillRect(zeroX - obw, oy2 - 6, obw, 12);

              drawMath(ctx, oosMeans[om].label + ': $' + oosMeans[om].val.toFixed(2) + '$', oosPanelX + 54, oy2, {
                size: 11.5, color: oosMeans[om].col, align: 'center', baseline: 'middle'
              });
              if (oosMeans[om].lose) {
                drawMath(ctx, '$r_{c}=0.25,\\; \\omega_{c}=-1.10 < 0$', oosPanelX + 236, oy2, {
                  size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
                });
              }
            }

            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): All 6 Splits Scoreboard & PBO = 16.67%
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.675, 0.74));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          var tblX = 40;
          var tblY = 64;
          var tblW = 468;
          var rowStep = 44;

          // Header row
          drawPill(ctx, tblX, 26, tblW, 30, C.pillBg, 'rgba(148,163,184,0.35)', 5);
          drawMath(ctx, '样本内 $\\to$ 样本外', tblX + 86, 41, {
            size: 12, color: C.ivory, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, 'IS 冠军', tblX + 214, 41, {
            size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, 'OOS 排名', tblX + 322, 41, {
            size: 12, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '判定', tblX + 422, 41, {
            size: 12, color: C.ivory, align: 'center', baseline: 'middle'
          });

          for (var si2 = 0; si2 < SPLITS.length; si2++) {
            var sp = SPLITS[si2];
            var rAppear = easeOutCubic(seg(p, 0.69 + si2 * 0.03, 0.75 + si2 * 0.03));
            if (rAppear <= 0.01) continue;

            var ry2 = tblY + si2 * rowStep;
            ctx.save();
            ctx.globalAlpha = act3A * rAppear;
            var strokeC = sp.overfit ? 'rgba(251,113,133,0.75)' : 'rgba(52,211,153,0.38)';
            var fillC = sp.overfit ? 'rgba(251,113,133,0.10)' : 'rgba(15,23,42,0.72)';
            drawPill(ctx, tblX, ry2, tblW, 36, fillC, strokeC, 6);

            drawMath(ctx, sp.isLabel + ' $\\to$ ' + sp.oosLabel, tblX + 86, ry2 + 18, {
              size: 11.5, color: C.text, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, sp.winner, tblX + 214, ry2 + 18, {
              size: 11.5, color: sp.overfit ? C.crimsonBright : C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, sp.oosRank, tblX + 322, ry2 + 18, {
              size: 11.5, color: sp.overfit ? C.crimsonBright : C.text, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, sp.overfit ? '过拟合' : '稳健', tblX + 422, ry2 + 18, {
              size: 12, color: sp.overfit ? C.crimsonBright : C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Right summary cards (drawn with opaque dark fill)
          var cardA = easeOutCubic(seg(p, 0.84, 0.92));
          if (cardA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * cardA;

            drawPill(ctx, 526, 66, 224, 118, C.pillBg, 'rgba(52,211,153,0.65)', 8);
            drawMath(ctx, '策略 A 稳健：$5 / 6$', 638, 96, {
              size: 14, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '过拟合命中：$1 / 6$', 638, 126, {
              size: 13.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\mathrm{PBO} = 16.67\\%$', 638, 158, {
              size: 16, color: C.goldBright, align: 'center', baseline: 'middle'
            });

            drawPill(ctx, 526, 208, 224, 118, C.pillBg, 'rgba(96,165,250,0.58)', 8);
            drawMath(ctx, '全样本 $16$ 块对称划分', 638, 238, {
              size: 13, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$C(16, 8) = 12{,}870$ 次', 638, 270, {
              size: 15, color: C.ivory, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '彻底封堵样本内巧合', 638, 300, {
              size: 12, color: C.slate, align: 'center', baseline: 'middle'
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
