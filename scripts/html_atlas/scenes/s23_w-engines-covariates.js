/**
 * Scene 23 (#w-engines-covariates): 五类无泄漏预测引擎真实实证对照
 * Studio Stage (12.0s, 780x440, fixed static camera)
 *
 * Registers: window.SCENE_STUDIO['w-engines-covariates']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 12.0;

  var DARK_PALETTE = {
    bg: '#060910',
    panel: 'rgba(13, 20, 36, 0.86)',
    panelAlt: 'rgba(15, 23, 42, 0.86)',
    subBg: 'rgba(6, 9, 16, 0.74)',
    pillBg: 'rgba(9, 14, 26, 0.94)',
    grid: 'rgba(148, 163, 184, 0.10)',
    border: 'rgba(148, 163, 184, 0.24)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    blue: '#38bdf8',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    amber: '#fb923c',
    ivory: '#f8fafc',
    slate: '#cbd5e1',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var LIGHT_PALETTE = {
    bg: '#f8fafc',
    panel: 'rgba(255, 255, 255, 0.95)',
    panelAlt: 'rgba(241, 245, 249, 0.94)',
    subBg: 'rgba(241, 245, 249, 0.90)',
    pillBg: 'rgba(255, 255, 255, 0.97)',
    grid: 'rgba(15, 23, 42, 0.08)',
    border: 'rgba(15, 23, 42, 0.16)',
    cyan: '#0284c7',
    cyanBright: '#0369a1',
    blue: '#0284c7',
    gold: '#b45309',
    goldBright: '#92400e',
    emerald: '#059669',
    emeraldBright: '#047857',
    violet: '#7c3aed',
    violetBright: '#6d28d9',
    crimson: '#dc2626',
    crimsonBright: '#b91c1c',
    amber: '#d97706',
    ivory: '#0f172a',
    slate: '#1e293b',
    muted: '#475569',
    dim: '#64748b'
  };

  function isLightMode() {
    return typeof document !== 'undefined' &&
      document.documentElement &&
      document.documentElement.getAttribute('data-theme') === 'light';
  }

  var C = DARK_PALETTE;
  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.38,
      text: '左图（预测精度）：在 510880 真实实证上，单变量 Chronos-Bolt-Tiny 因盲视 11 维协变量，QLIKE 误差高达 0.648（全样本）/ 0.857（OOS）；注入 11 维协变量与 LoRA 微调后降至 0.591 / 0.743（-8.8%，p = 0.039）。'
    },
    {
      p0: 0.38,
      p1: 0.72,
      text: '左图对比与右图衔接：经典 GJR-GARCH 虽然点预测 QLIKE 最低（0.530 / 0.635），但缺乏多期尾部结构刻画；右图将五类引擎统一接入单期 DRO-CVaR（ρ=0.05）后，实盘表现发生明显分化。'
    },
    {
      p0: 0.72,
      p1: 1.01,
      text: '右图（对冲实盘）：Chronos-2 LoRA 取得五引擎最高夏普 0.461（年化 +5.87%）与最浅回撤 -19.41%，远超 SAA（0.289）与 GJR-GARCH（0.308）；再叠两期前瞻与滞回带，终局夏普跃升至 0.614（+8.73%）。'
    }
  ];

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr);
  }

  function hexToRgba(hex, alpha) {
    if (!hex || hex.charAt(0) !== '#' || (hex.length !== 7 && hex.length !== 4)) {
      return hex;
    }
    var r, g, b;
    if (hex.length === 7) {
      r = parseInt(hex.slice(1, 3), 16);
      g = parseInt(hex.slice(3, 5), 16);
      b = parseInt(hex.slice(5, 7), 16);
    } else {
      r = parseInt(hex.charAt(1) + hex.charAt(1), 16);
      g = parseInt(hex.charAt(2) + hex.charAt(2), 16);
      b = parseInt(hex.charAt(3) + hex.charAt(3), 16);
    }
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function drawText(ctx, txt, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'normal') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.slate;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function drawBox(ctx, x, y, w, h, opts) {
    var o = opts || {};
    var r = o.r !== undefined ? o.r : 7;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    if (o.shadow) {
      ctx.shadowColor = o.shadow;
      ctx.shadowBlur = o.shadowBlur || 12;
    }
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fillStyle = o.fill || C.panel;
    ctx.fill();
    if (o.stroke !== 'none') {
      ctx.shadowBlur = 0;
      if (o.dash) setDash(ctx, o.dash);
      ctx.strokeStyle = o.stroke || C.border;
      ctx.lineWidth = o.lw || 1.1;
      ctx.stroke();
      if (o.dash) setDash(ctx, []);
    }
    ctx.restore();
  }

  function drawHeader(ctx, tSec, p) {
    var pulse = 0.5 + 0.5 * Math.sin(tSec * 2.8);
    var headAlpha = easeOutCubic(seg(p, 0.00, 0.14));
    drawBox(ctx, 14, 8, 752, 28, {
      r: 8,
      fill: C.pillBg,
      stroke: hexToRgba(C.gold, 0.32 + 0.16 * pulse),
      alpha: headAlpha
    });
    drawText(ctx, '五类无泄漏预测引擎真实实证对照（2018–2026，1,990日全样本 / 533日严格OOS）', 390, 22, {
      size: 11.0,
      weight: 'bold',
      color: C.ivory,
      alpha: headAlpha
    });
  }

  function drawLeftPanel(ctx, p, tSec, light) {
    var panelP = easeOutCubic(seg(p, 0.03, 0.22));
    var pulse = 0.5 + 0.5 * Math.sin(tSec * 3.0);

    drawBox(ctx, 14, 42, 368, 390, {
      r: 10,
      fill: C.panel,
      stroke: hexToRgba(C.cyan, 0.34),
      alpha: panelP
    });

    drawText(ctx, '① 预测精度对比 · 510880 QLIKE 误差（越低越好）', 198, 59, {
      size: 10.6,
      weight: 'bold',
      color: C.cyanBright,
      alpha: panelP
    });

    // Legend row
    drawBox(ctx, 30, 72, 10, 7, { r: 2, fill: C.cyan, stroke: 'none', alpha: panelP });
    drawText(ctx, '全样本 1,990d (实色)', 45, 76, {
      size: 8.5, color: C.muted, align: 'left', alpha: panelP
    });
    drawBox(ctx, 162, 72, 10, 7, { r: 2, fill: hexToRgba(C.cyan, 0.42), stroke: C.cyan, lw: 0.7, alpha: panelP });
    drawText(ctx, '严格 OOS 533d (浅色)', 177, 76, {
      size: 8.5, color: C.muted, align: 'left', alpha: panelP
    });
    drawText(ctx, '低误差更优 ↓', 368, 76, {
      size: 8.4, weight: 'bold', color: C.emeraldBright, align: 'right', alpha: panelP
    });

    var rows = [
      {
        name: 'Chronos-Bolt-Tiny',
        sub: '单变量零样本',
        full: 0.648,
        oos: 0.857,
        color: C.crimson,
        textCol: C.crimsonBright,
        note: '盲视11维协变量',
        highlight: false
      },
      {
        name: 'SAA',
        sub: '历史经验抽样',
        full: 0.594,
        oos: 0.741,
        color: C.blue,
        textCol: C.blue,
        note: '',
        highlight: false
      },
      {
        name: 'Chronos-2 Zero-Shot',
        sub: '+11维协变量',
        full: 0.591,
        oos: 0.746,
        color: C.cyan,
        textCol: C.cyanBright,
        note: '',
        highlight: false
      },
      {
        name: 'Chronos-2 LoRA',
        sub: '+11维+9折微调 · 主引擎',
        full: 0.591,
        oos: 0.743,
        color: C.gold,
        textCol: C.goldBright,
        note: '-8.8% vs Bolt, p=0.039',
        highlight: true
      },
      {
        name: 'GJR-GARCH',
        sub: '经典参数模型',
        full: 0.530,
        oos: 0.635,
        color: C.violet,
        textCol: C.violetBright,
        note: '点预测稳但下游实盘落后',
        highlight: false
      }
    ];

    var startY = 88;
    var rowH = 54;
    var rowGap = 5;
    var barX0 = 60;
    var barMaxW = 248;
    var maxVal = 0.92;

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var ry = startY + i * (rowH + rowGap);
      var rowAnim = easeOutCubic(seg(p, 0.08 + i * 0.07, 0.34 + i * 0.07));
      if (rowAnim <= 0.005) continue;

      if (r.highlight) {
        drawBox(ctx, 22, ry, 352, rowH, {
          r: 7,
          fill: hexToRgba(C.gold, light ? 0.11 : (0.12 + 0.04 * pulse)),
          stroke: hexToRgba(C.gold, 0.55 + 0.30 * pulse),
          lw: 1.4,
          shadow: hexToRgba(C.gold, 0.28 + 0.15 * pulse),
          shadowBlur: 10,
          alpha: rowAnim
        });
      } else {
        drawBox(ctx, 22, ry, 352, rowH, {
          r: 7,
          fill: C.subBg,
          stroke: C.border,
          lw: 0.8,
          alpha: rowAnim
        });
      }

      // Row title & role subtitle
      drawText(ctx, r.name, 30, ry + 12, {
        size: 9.6,
        weight: 'bold',
        color: r.highlight ? C.goldBright : C.ivory,
        align: 'left',
        alpha: rowAnim
      });
      var nameOffset = r.name.length * 5.6 + 34;
      drawText(ctx, '(' + r.sub + ')', Math.min(nameOffset, 206), ry + 12, {
        size: 8.0,
        color: r.highlight ? C.slate : C.muted,
        align: 'left',
        alpha: rowAnim
      });

      if (r.note) {
        if (r.highlight) {
          drawBox(ctx, 228, ry + 4, 140, 16, {
            r: 8,
            fill: hexToRgba(C.gold, 0.20),
            stroke: hexToRgba(C.gold, 0.55),
            lw: 0.9,
            alpha: rowAnim
          });
          drawText(ctx, r.note, 298, ry + 12, {
            size: 7.8,
            weight: 'bold',
            color: C.goldBright,
            mono: true,
            alpha: rowAnim
          });
        } else {
          drawText(ctx, r.note, 368, ry + 12, {
            size: 7.8,
            weight: 'bold',
            color: r.textCol,
            align: 'right',
            alpha: rowAnim
          });
        }
      }

      // Full Sample bar
      var wFull = (r.full / maxVal) * barMaxW * rowAnim;
      drawText(ctx, 'Full', 30, ry + 28, {
        size: 8.2, color: C.muted, align: 'left', mono: true, alpha: rowAnim
      });
      drawBox(ctx, barX0, ry + 24, Math.max(4, wFull), 8, {
        r: 3,
        fill: r.color,
        stroke: 'none',
        shadow: r.highlight ? hexToRgba(C.gold, 0.35) : undefined,
        shadowBlur: r.highlight ? 6 : 0,
        alpha: rowAnim
      });
      drawText(ctx, r.full.toFixed(3), barX0 + wFull + 6, ry + 28, {
        size: 8.6,
        weight: 'bold',
        color: r.textCol,
        align: 'left',
        mono: true,
        alpha: rowAnim
      });

      // Strict OOS bar
      var wOos = (r.oos / maxVal) * barMaxW * rowAnim;
      drawText(ctx, 'OOS', 30, ry + 42, {
        size: 8.2, color: C.muted, align: 'left', mono: true, alpha: rowAnim
      });
      drawBox(ctx, barX0, ry + 38, Math.max(4, wOos), 8, {
        r: 3,
        fill: hexToRgba(r.color, light ? 0.34 : 0.40),
        stroke: hexToRgba(r.color, 0.80),
        lw: 0.9,
        alpha: rowAnim
      });
      drawText(ctx, r.oos.toFixed(3), barX0 + wOos + 6, ry + 42, {
        size: 8.6,
        weight: 'bold',
        color: r.textCol,
        align: 'left',
        mono: true,
        alpha: rowAnim
      });
    }

    // Bottom 50ETF QLIKE note
    var noteAnim = easeOutCubic(seg(p, 0.44, 0.62));
    drawBox(ctx, 22, 388, 352, 34, {
      r: 7,
      fill: C.pillBg,
      stroke: hexToRgba(C.emerald, 0.42),
      alpha: noteAnim
    });
    drawText(ctx, '50ETF QLIKE: Bolt 0.600 → Chronos-2 LoRA 0.565 (-5.9%)', 198, 405, {
      size: 9.2,
      weight: 'bold',
      color: C.emeraldBright,
      mono: true,
      alpha: noteAnim
    });
  }

  function drawRightPanel(ctx, p, tSec, light) {
    var panelP = easeOutCubic(seg(p, 0.24, 0.44));
    var pulse = 0.5 + 0.5 * Math.sin(tSec * 3.0);

    drawBox(ctx, 398, 42, 368, 390, {
      r: 10,
      fill: C.panel,
      stroke: hexToRgba(C.gold, 0.38),
      alpha: panelP
    });

    drawText(ctx, '② 统一接单期 DRO-CVaR(ρ=0.05) 真实对冲成绩（夏普越高越好）', 582, 59, {
      size: 10.0,
      weight: 'bold',
      color: C.goldBright,
      alpha: panelP
    });

    drawText(ctx, '单期对冲夏普比率 (SR)  ·  年化收益 / 最大回撤 (MaxDD)', 582, 76, {
      size: 8.5,
      color: C.muted,
      alpha: panelP
    });

    var rows = [
      {
        name: 'SAA',
        sub: '历史经验抽样',
        sr: 0.289,
        ret: '+3.20%',
        dd: 'DD -28.17%',
        color: C.blue,
        textCol: C.blue,
        highlight: false
      },
      {
        name: 'GJR-GARCH',
        sub: '经典参数模型',
        sr: 0.308,
        ret: '+3.50%',
        dd: 'DD -29.13%',
        color: C.violet,
        textCol: C.violetBright,
        highlight: false
      },
      {
        name: 'Chronos-Bolt-Tiny',
        sub: '单变量零样本',
        sr: 0.439,
        ret: '+5.60%',
        dd: 'DD -21.63%',
        color: C.crimson,
        textCol: C.crimsonBright,
        highlight: false
      },
      {
        name: 'Chronos-2 Zero-Shot',
        sub: '+11维协变量',
        sr: 0.439,
        ret: '+5.53%',
        dd: 'DD -20.91%',
        color: C.cyan,
        textCol: C.cyanBright,
        highlight: false
      },
      {
        name: 'Chronos-2 LoRA',
        sub: '本策略引擎',
        sr: 0.461,
        ret: '+5.87%',
        dd: 'DD -19.41%',
        color: C.gold,
        textCol: C.goldBright,
        highlight: true
      }
    ];

    var startY = 88;
    var rowH = 52;
    var rowGap = 5;
    var barX0 = 414;
    var barMaxW = 152;
    var maxSr = 0.50;

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var ry = startY + i * (rowH + rowGap);
      var rowAnim = easeOutCubic(seg(p, 0.36 + i * 0.07, 0.64 + i * 0.07));
      if (rowAnim <= 0.005) continue;

      if (r.highlight) {
        drawBox(ctx, 406, ry, 352, rowH, {
          r: 7,
          fill: hexToRgba(C.gold, light ? 0.12 : (0.14 + 0.05 * pulse)),
          stroke: hexToRgba(C.gold, 0.65 + 0.30 * pulse),
          lw: 1.6,
          shadow: hexToRgba(C.gold, 0.32 + 0.18 * pulse),
          shadowBlur: 12,
          alpha: rowAnim
        });
      } else {
        drawBox(ctx, 406, ry, 352, rowH, {
          r: 7,
          fill: C.subBg,
          stroke: C.border,
          lw: 0.8,
          alpha: rowAnim
        });
      }

      // Row header
      drawText(ctx, r.name, 414, ry + 13, {
        size: 9.6,
        weight: 'bold',
        color: r.highlight ? C.goldBright : C.ivory,
        align: 'left',
        alpha: rowAnim
      });
      var nameOffset = r.name.length * 5.6 + 418;
      drawText(ctx, '(' + r.sub + ')', Math.min(nameOffset, 560), ry + 13, {
        size: 8.0,
        color: r.highlight ? C.slate : C.muted,
        align: 'left',
        alpha: rowAnim
      });

      if (r.highlight) {
        drawBox(ctx, 608, ry + 5, 144, 17, {
          r: 8,
          fill: hexToRgba(C.gold, 0.22),
          stroke: hexToRgba(C.gold, 0.65),
          lw: 0.9,
          alpha: rowAnim
        });
        drawText(ctx, '★ 5引擎夏普最高 · 回撤最浅', 680, ry + 13.5, {
          size: 7.7,
          weight: 'bold',
          color: C.goldBright,
          alpha: rowAnim
        });
      }

      // Sharpe horizontal bar
      var barW = (r.sr / maxSr) * barMaxW * rowAnim;
      drawBox(ctx, barX0, ry + 28, Math.max(6, barW), 14, {
        r: 4,
        fill: r.color,
        stroke: 'none',
        shadow: r.highlight ? hexToRgba(C.gold, 0.42) : undefined,
        shadowBlur: r.highlight ? 8 : 0,
        alpha: rowAnim
      });

      drawText(ctx, 'SR ' + r.sr.toFixed(3), barX0 + barW + 6, ry + 35, {
        size: 9.0,
        weight: 'bold',
        color: r.textCol,
        align: 'left',
        mono: true,
        alpha: rowAnim
      });

      drawText(ctx, r.ret + '  ' + r.dd, 752, ry + 35, {
        size: 8.5,
        weight: r.highlight ? 'bold' : 'normal',
        color: r.highlight ? C.ivory : C.slate,
        align: 'right',
        mono: true,
        alpha: rowAnim
      });
    }

    // Bottom dashed-gold uplift bar
    var upliftAnim = easeOutCubic(seg(p, 0.68, 0.85));
    drawBox(ctx, 406, 382, 352, 40, {
      r: 8,
      fill: hexToRgba(C.gold, light ? 0.10 : (0.11 + 0.04 * pulse)),
      stroke: hexToRgba(C.gold, 0.70 + 0.25 * pulse),
      lw: 1.4,
      dash: [5, 4],
      shadow: hexToRgba(C.gold, 0.22 + 0.14 * pulse),
      shadowBlur: 10,
      alpha: upliftAnim
    });
    drawText(ctx, '再叠两期前瞻 + 滞回带 → 终局夏普 0.614 / 年化 +8.73%', 582, 402, {
      size: 9.6,
      weight: 'bold',
      color: C.goldBright,
      alpha: upliftAnim
    });
  }

  root.SCENE_STUDIO['w-engines-covariates'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
        var light = isLightMode();
        C = light ? LIGHT_PALETTE : DARK_PALETTE;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subTxt = SUBTITLES[0].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subTxt = SUBTITLES[si].text;
              break;
            }
          }
          if (p >= 1.0) subTxt = SUBTITLES[SUBTITLES.length - 1].text;
          st.setSubtitle(subTxt);
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle background grid
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gx = 40; gx < WORLD_W; gx += 40) {
          ctx.beginPath(); ctx.moveTo(gx, 40); ctx.lineTo(gx, WORLD_H - 10); ctx.stroke();
        }
        for (var gy = 56; gy < WORLD_H; gy += 40) {
          ctx.beginPath(); ctx.moveTo(14, gy); ctx.lineTo(WORLD_W - 14, gy); ctx.stroke();
        }
        ctx.restore();

        drawHeader(ctx, tSec, p);
        drawLeftPanel(ctx, p, tSec, light);
        drawRightPanel(ctx, p, tSec, light);

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
