/**
 * Scene 118 (#w-sec22-04b-clean-9fold-purge): 9 折滚动时序切分与 Purge/Embargo 双隔离带
 * Section 2.2.4 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 9 expanding-window folds (F1..F9, 2015-05-04 ~ 2026-03-26,
 *   2,649 trading days) expanding year-by-year from 584 to 2,526 training days.
 * Act 2 (p = 0.34..0.68): Zoom-in on Fold 1 boundary showing why 6-day Gap 1
 *   (Purge 5d + Embargo 1d) and Gap 2 eliminate 5-day forward-label overlap leakage.
 * Act 3 (p = 0.68..1.01): Daily 14:57 causal 252d inference + three-tier timescale
 *   architecture (2.3-10y LoRA / 500d FHS / 252d context) + frozen 538d Strict OOS.
 *
 * Registers: window.SCENE_STUDIO['w-sec22-04b-clean-9fold-purge']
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
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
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
      text: '完整因果面板涵盖 $2{,}649$ 个交易日（$2015\\text{-}05\\text{-}04\\sim 2026\\text{-}03\\text{-}26$），主回测期采用按年推进的 $9$ 折扩展窗口，训练集由 $584$ 天逐年扩张至 $2{,}526$ 天。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '以第 $1$ 折为例，训练集末条样本的 $5$ 日标签跨至 $2017\\text{-}09\\text{-}22$；在训练集与 $60$ 日验证集、以及验证集与推理年之间各插入 $6$ 日双隔离带（$\\text{Purge }5+\\text{Embargo }1$），物理切断跨集重叠泄漏。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '实盘推理于每日 $14\\text{:}57$ 截取最近 $252$ 日因果窗口，形成长期底座、中期 $500$ 日残差池与短期 $252$ 日上下文的三层时间分工，并自 $2024\\text{-}01\\text{-}02$ 起永久冻结 $538$ 日样本外检验。'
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

  function fillRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function strokeRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.strokeRect(x, y, w, h);
    }
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 1 || h <= 1) return;
    var r = Math.min(8, w * 0.5, h * 0.5);
    ctx.save();
    ctx.globalAlpha *= a;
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
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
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
    var hw = hl * 0.46;
    var sx = x2 - ux * (hl * 0.72);
    var sy = y2 - uy * (hl * 0.72);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dash && dash.length) setDashSafe(ctx, dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(sx, sy);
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

  var FOLDS = [
    { name: 'F1 (2018)', train: 584, val: 60, oos: 243 },
    { name: 'F2 (2019)', train: 827, val: 60, oos: 244 },
    { name: 'F3 (2020)', train: 1071, val: 60, oos: 243 },
    { name: 'F4 (2021)', train: 1314, val: 60, oos: 243 },
    { name: 'F5 (2022)', train: 1557, val: 60, oos: 242 },
    { name: 'F6 (2023)', train: 1799, val: 60, oos: 242 },
    { name: 'F7 (2024)', train: 2041, val: 60, oos: 242 },
    { name: 'F8 (2025)', train: 2283, val: 60, oos: 243 },
    { name: 'F9 (2026)', train: 2526, val: 60, oos: 53 }
  ];

  root.SCENE_STUDIO['w-sec22-04b-clean-9fold-purge'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;
    var drawMath = root.drawMath;

    var stage = root.createStudioStage(el, {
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
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): 9-Fold Expanding Windows (2,649 Trading Days)
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var barX0 = 122;
          var barX1 = 724;
          var totalDays = 2649;
          function dToX(days) { return barX0 + (days / totalDays) * (barX1 - barX0); }

          // Strict OOS vertical marker at day 2111 (2024-01-02)
          var oosStartX = dToX(2111);
          ctx.strokeStyle = 'rgba(52,211,153,0.45)';
          ctx.lineWidth = 1.4;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(oosStartX, 74);
          ctx.lineTo(oosStartX, 344);
          ctx.stroke();
          setDashSafe(ctx, []);

          for (var fi = 0; fi < FOLDS.length; fi++) {
            var f = FOLDS[fi];
            var rowY = 82 + fi * 28;
            var rowH = 18;
            var pRow = easeOutCubic(seg(p, 0.03 + fi * 0.02, 0.11 + fi * 0.02));
            if (pRow <= 0.01) continue;

            drawMath(ctx, f.name, 74, rowY + rowH * 0.5, {
              size: 11.2, color: fi >= 6 ? C.emeraldBright : C.text, align: 'center', baseline: 'middle'
            });

            var xTrainEnd = dToX(f.train * pRow);
            var wTrain = xTrainEnd - barX0;
            ctx.fillStyle = 'rgba(96,165,250,0.48)';
            fillRectSafe(ctx, barX0, rowY, wTrain, rowH);
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 1.0;
            strokeRectSafe(ctx, barX0, rowY, wTrain, rowH);

            if (pRow > 0.7) {
              var xGap1End = dToX(f.train + 6);
              var xValEnd = dToX(f.train + 6 + f.val);
              var xGap2End = dToX(f.train + 6 + f.val + 6);
              var xOosEnd = dToX(f.train + 6 + f.val + 6 + f.oos);

              // Gap 1
              ctx.fillStyle = 'rgba(251,113,133,0.75)';
              fillRectSafe(ctx, xTrainEnd, rowY, Math.max(3, xGap1End - xTrainEnd), rowH);

              // Val 60d
              ctx.fillStyle = 'rgba(247,183,49,0.68)';
              fillRectSafe(ctx, xGap1End + 2, rowY, Math.max(6, xValEnd - xGap1End - 2), rowH);

              // Gap 2
              ctx.fillStyle = 'rgba(251,113,133,0.75)';
              fillRectSafe(ctx, xValEnd, rowY, Math.max(3, xGap2End - xValEnd), rowH);

              // OOS year
              ctx.fillStyle = fi >= 6 ? 'rgba(52,211,153,0.68)' : 'rgba(167,139,250,0.55)';
              fillRectSafe(ctx, xGap2End + 2, rowY, Math.max(8, xOosEnd - xGap2End - 2), rowH);
            }
          }

          // Top legend pills (drawn AFTER bars)
          drawPill(ctx, 44, 30, 174, 32, 'rgba(96,165,250,0.55)', act1A);
          drawMath(ctx, '训练集 $584 \\to 2526$ 日', 131, 46, {
            size: 11.4, color: C.blueBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 232, 30, 152, 32, 'rgba(251,113,133,0.65)', act1A);
          drawMath(ctx, '双隔离带各 $6$ 日', 308, 46, {
            size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 398, 30, 144, 32, 'rgba(247,183,49,0.65)', act1A);
          drawMath(ctx, '早停验证集 $60$ 日', 470, 46, {
            size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 556, 30, 180, 32, 'rgba(52,211,153,0.65)', act1A);
          drawMath(ctx, '样本外推理年（F7-9 冻结）', 646, 46, {
            size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Bottom timeline summary pill
          drawPill(ctx, 74, 360, 632, 38, 'rgba(96,165,250,0.52)', act1A);
          drawMath(ctx, '总面板 $2015\\text{-}05\\text{-}04 \\sim 2026\\text{-}03\\text{-}26$（$2{,}649$ 交易日），$9$ 折起点固定、终点逐年向右扩张', 390, 379, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): Purge 5d + Embargo 1d Mechanism (Fold 1)
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.34, 0.395));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var tlY = 186;
          var tlH = 44;

          // Train end block
          ctx.fillStyle = 'rgba(96,165,250,0.42)';
          fillRectSafe(ctx, 48, tlY, 204, tlH);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 48, tlY, 204, tlH);

          // Gap 1 (Purge 5d + Embargo 1d)
          var pGap1 = easeOutCubic(seg(p, 0.38, 0.48));
          ctx.fillStyle = 'rgba(251,113,133,0.32)';
          fillRectSafe(ctx, 256, tlY, 108 * pGap1, tlH);
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 256, tlY, 108 * pGap1, tlH);

          // Forward 5d label span arrow from Train end (09-15 -> 09-22)
          if (pGap1 > 0.4) {
            drawArrow(ctx, 248, tlY - 24, 336, tlY - 24, C.crimsonBright, 2.0, 7, null);
          }

          // Validation 60d block
          var pVal = easeOutCubic(seg(p, 0.44, 0.54));
          ctx.fillStyle = 'rgba(247,183,49,0.38)';
          fillRectSafe(ctx, 368, tlY, 146 * pVal, tlH);
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 368, tlY, 146 * pVal, tlH);

          // Gap 2 (6d)
          var pGap2 = easeOutCubic(seg(p, 0.50, 0.58));
          ctx.fillStyle = 'rgba(251,113,133,0.32)';
          fillRectSafe(ctx, 518, tlY, 82 * pGap2, tlH);
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 518, tlY, 82 * pGap2, tlH);

          // OOS inference year
          var pOos = easeOutCubic(seg(p, 0.54, 0.62));
          ctx.fillStyle = 'rgba(52,211,153,0.38)';
          fillRectSafe(ctx, 604, tlY, 132 * pOos, tlH);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 604, tlY, 132 * pOos, tlH);

          // Labels inside blocks
          drawMath(ctx, '训练集 F1 末段', 150, tlY + 14, {
            size: 11.8, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '截止 2017-09-15', 150, tlY + 32, {
            size: 10.6, color: C.text, align: 'center', baseline: 'middle'
          });

          if (pGap1 > 0.5) {
            drawMath(ctx, '隔离带 1（6 日）', 310, tlY + 14, {
              size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'Purge 5 + Embargo 1', 310, tlY + 32, {
              size: 10.2, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }

          if (pVal > 0.5) {
            drawMath(ctx, '早停验证集（60 日）', 441, tlY + 14, {
              size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '09-25 ~ 12-22', 441, tlY + 32, {
              size: 10.4, color: C.text, align: 'center', baseline: 'middle'
            });
          }

          if (pGap2 > 0.5) {
            drawMath(ctx, '隔离带 2', 559, tlY + 14, {
              size: 11.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '6 交易日', 559, tlY + 32, {
              size: 10.2, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }

          if (pOos > 0.5) {
            drawMath(ctx, '2018 推理年', 670, tlY + 14, {
              size: 11.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '01-02 起跑', 670, tlY + 32, {
              size: 10.4, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }

          // Top & Bottom Explanatory Pills (drawn LAST)
          drawPill(ctx, 134, 48, 512, 46, 'rgba(251,113,133,0.65)', act2A);
          drawMath(ctx, '5 日滚动目标跨期重叠：末条训练样本标签覆盖至 $09\\text{-}22$', 390, 63, {
            size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '若无隔离带，次日验证集输入将直接共享训练标签行情', 390, 82, {
            size: 11.0, color: C.text, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 74, 286, 632, 92, 'rgba(247,183,49,0.52)', act2A);
          drawMath(ctx, '单折训练闭环：每步随机抽取 $32$ 个子窗（输入 $252$ 日 + 目标 $5$ 日），仅反传 $589{,}824$ 个 LoRA 参数', 390, 310, {
            size: 11.6, color: C.ivory, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '每 $20$ 步（共 $60$ 步，学习率 $10^{-4}$）在清洗后的 $60$ 日验证集评估弹球损失，自动回滚最优适配器', 390, 336, {
            size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '物理时间轴零重叠，杜绝任何前视信息泄漏', 390, 360, {
            size: 11.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Daily 14:57 Inference & 3-Tier Timescale
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.68, 0.735));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          // Three horizontal timescale tiers
          var tiers = [
            { y: 74, w: 620, col: C.blueBright, bg: 'rgba(96,165,250,0.22)', title: '长期底座（2.3 - 10 年）', desc: '预训练权重 + 扩展窗口年度 LoRA，吸收跨周期波动规律' },
            { y: 158, w: 450, col: C.goldBright, bg: 'rgba(247,183,49,0.22)', title: '中期结构（500 交易日）', desc: 'Paired FHS 标准化残差池，保存跨资产联合厚尾形态' },
            { y: 242, w: 280, col: C.emeraldBright, bg: 'rgba(52,211,153,0.25)', title: '短期状态（252 交易日）', desc: '每日 14:57 尾盘局部标准化，敏锐响应当下波动率体制' }
          ];

          for (var ti = 0; ti < tiers.length; ti++) {
            var tr = tiers[ti];
            var pT = easeOutCubic(seg(p, 0.70 + ti * 0.04, 0.78 + ti * 0.04));
            if (pT <= 0.01) continue;
            var curW = tr.w * pT;
            ctx.fillStyle = tr.bg;
            fillRectSafe(ctx, 64, tr.y, curW, 56);
            ctx.strokeStyle = tr.col;
            ctx.lineWidth = 1.6;
            strokeRectSafe(ctx, 64, tr.y, curW, 56);

            if (pT > 0.5) {
              drawPill(ctx, 74, tr.y + 8, 224, 40, tr.col, act3In * pT);
              drawMath(ctx, tr.title, 186, tr.y + 28, {
                size: 11.6, color: tr.col, align: 'center', baseline: 'middle'
              });
              drawPill(ctx, 310, tr.y + 8, 396, 40, 'rgba(148,163,184,0.35)', act3In * pT);
              drawMath(ctx, tr.desc, 508, tr.y + 28, {
                size: 11.0, color: C.text, align: 'center', baseline: 'middle'
              });
            }
          }

          // Bottom Strict OOS lock banner (drawn LAST)
          var pLock = easeOutCubic(seg(p, 0.80, 0.90));
          if (pLock > 0.01) {
            drawPill(ctx, 64, 332, 652, 68, 'rgba(52,211,153,0.68)', act3In * pLock);
            drawMath(ctx, '严格样本外留出集封存：2024-01-02 起全架构与超参数彻底锁定（共 538 个交易日）', 390, 354, {
              size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '252 日输入窗口既满足首折 584 日样本约束，又对齐 16 日分块步长（256 = 16 × 16）', 390, 380, {
              size: 11.2, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });

    if (stage) stage.duration = DURATION;
    return stage;
  };
})(typeof window !== 'undefined' ? window : globalThis);
