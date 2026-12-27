/**
 * Scene 52 (#w-vrp-cost-stress): VRP 溢价自适应替代与交易成本压测
 * Section 5.3 — Ultra-Clean Pure-Data Dual-Chart Cinema (20.0s, 780x440, #060910)
 * ZERO top title bar, ZERO PPT boxes, ZERO hydraulic pipes/U-tubes/droplets.
 *
 * Act 1 (p = 0.00..0.48, Left Panel): VRP 溢价自适应替代 (单期基准压测, δ_VRP = 0% -> +2% -> +4%)
 *   - Purple line: 看跌期权均仓 39.2% -> 32.7% -> 28.0% (-11.2 pct)
 *   - Sky-blue line: 股指期货均仓 40.4% -> 43.1% -> 45.0% (+4.6 pct)
 *
 * Act 2 (p = 0.48..1.00, Right Panel): 0× / 1× / 2× 交易成本压测 (夏普 -0.10..+0.70)
 *   - Crimson line (高频短视单期基线 · 换手 52.1×): 0.166 -> 0.057 -> -0.024 (2× 击穿零轴闪光)
 *   - Gold line (两期前瞻+滞回主模型 · 换手 14.25×): 0.632 -> 0.614 -> 0.596
 *
 * Registers: window.SCENE_STUDIO['w-vrp-cost-stress']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 20.0;

  var C = {
    bg: '#060910',
    put: '#c084fc',
    putBright: '#d8b4fe',
    fut: '#38bdf8',
    futBright: '#7dd3fc',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    gold: '#f7b731',
    goldBright: '#fde68a',
    text: '#e2e8f0',
    muted: '#64748b',
    axis: 'rgba(148,163,184,0.45)',
    grid: 'rgba(148,163,184,0.10)',
    zeroLine: 'rgba(248,250,252,0.50)'
  };

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.24,
      text: '市场上的期权如果变贵了，模型会硬买单吗？左图用 $\\delta_{\\text{VRP}}$ 给期权隐含波动率额外加点：当溢价从 $0\\%$ 升到 $+2\\%$，单期优化器立刻把认沽均仓从 $39.2\\%$ 压降至 $32.7\\%$，由股指期货顺滑补位。'
    },
    {
      p0: 0.24, p1: 0.48,
      text: '继续把溢价加压到 $+4\\%$：认沽期权均仓进一步降到 $28.0\\%$（累计下降 $11.2$ 个百分点），股指期货均仓升到 $45.0\\%$（上升 $4.6$ 个百分点），模型自动用低成本工具替代昂贵保单。'
    },
    {
      p0: 0.48, p1: 0.72,
      text: '转向右图的交易成本压测，横轴是 $0\\times$ 到 $2\\times$ 费率倍数：在 $1\\times$ 真实费率下，年换手 $52.1\\times$ 的高频短视基线夏普从 $0.166$ 骤降到 $0.057$，而年换手仅 $14.25\\times$ 的两期前瞻加滞回主模型稳稳守在 $0.614$。'
    },
    {
      p0: 0.72, p1: 1.01,
      text: '即便面对 $2\\times$ 双倍手续费与滑点冲击，高频短视基线直接击穿零轴跌成负值 $-0.024$，而两期滞回主模型夏普仍稳居 $0.596$ 高原——核心正是成本拖累等于年换手乘以费率倍数。'
    }
  ];

  var DEFAULT_DATA = {
    vrp: [
      { delta: 0, put: 39.2, fut: 40.4 },
      { delta: 2, put: 32.7, fut: 43.1 },
      { delta: 4, put: 28.0, fut: 45.0 }
    ],
    cost: {
      nominalTurnover: 52.1,
      champTurnover: 14.25,
      nominal: [0.166, 0.057, -0.024],
      champ: [0.632, 0.614, 0.596]
    }
  };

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
    t = clamp01(t);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function extractData(data) {
    var srcReal = (data && data.vrp_cost_stress_real) || null;
    if (srcReal) {
      var vrpR = DEFAULT_DATA.vrp.slice();
      if (Array.isArray(srcReal.vrp_sweep) && srcReal.vrp_sweep.length >= 3) {
        vrpR = [0, 1, 2].map(function (i) {
          var r = srcReal.vrp_sweep[i] || {};
          return {
            delta: typeof r.delta_vrp_pct === 'number' ? r.delta_vrp_pct : DEFAULT_DATA.vrp[i].delta,
            put: typeof r.avg_put_pct === 'number' ? r.avg_put_pct : DEFAULT_DATA.vrp[i].put,
            fut: typeof r.avg_fut_abs_pct === 'number' ? r.avg_fut_abs_pct : DEFAULT_DATA.vrp[i].fut
          };
        });
      }
      var nomR = DEFAULT_DATA.cost.nominal.slice();
      var chR = DEFAULT_DATA.cost.champ.slice();
      var nomTurn = DEFAULT_DATA.cost.nominalTurnover;
      var chTurn = DEFAULT_DATA.cost.champTurnover;
      if (Array.isArray(srcReal.cost_stress_nominal_cvar)) {
        [0, 1, 2].forEach(function (m, idx) {
          var found = srcReal.cost_stress_nominal_cvar.find(function (row) { return row && Math.abs(row.cost_mult - m) < 1e-6; });
          if (found && typeof found.sharpe === 'number') nomR[idx] = found.sharpe;
          if (m === 1 && found && typeof found.ann_turnover === 'number') nomTurn = found.ann_turnover;
        });
      }
      if (Array.isArray(srcReal.cost_stress_2p_hyst)) {
        [0, 1, 2].forEach(function (m, idx) {
          var found = srcReal.cost_stress_2p_hyst.find(function (row) { return row && Math.abs(row.cost_mult - m) < 1e-6; });
          if (found && typeof found.sharpe === 'number') chR[idx] = found.sharpe;
          if (m === 1 && found && typeof found.ann_turnover === 'number') chTurn = found.ann_turnover;
        });
      }
      return {
        vrp: vrpR,
        cost: {
          nominalTurnover: nomTurn,
          champTurnover: chTurn,
          nominal: nomR,
          champ: chR
        }
      };
    }

    var src = (data && data.vrp_cost_stress) || null;
    if (!src) return DEFAULT_DATA;
    var vrp = DEFAULT_DATA.vrp.slice();
    if (Array.isArray(src.vrp_table) && src.vrp_table.length >= 3) {
      vrp = [0, 1, 2].map(function (i) {
        var r = src.vrp_table[i] || {};
        return {
          delta: typeof r.delta_pct === 'number' ? r.delta_pct : DEFAULT_DATA.vrp[i].delta,
          put: typeof r.x_put_pct === 'number' ? r.x_put_pct : DEFAULT_DATA.vrp[i].put,
          fut: typeof r.x_fut_abs_pct === 'number' ? r.x_fut_abs_pct : DEFAULT_DATA.vrp[i].fut
        };
      });
    }
    var nom = DEFAULT_DATA.cost.nominal.slice();
    var ch = DEFAULT_DATA.cost.champ.slice();
    if (src.cost_stress) {
      if (Array.isArray(src.cost_stress.nominal) && src.cost_stress.nominal.length >= 3) {
        nom = [0, 1, 2].map(function (i) {
          var v = src.cost_stress.nominal[i] && src.cost_stress.nominal[i].sharpe;
          return typeof v === 'number' ? v : DEFAULT_DATA.cost.nominal[i];
        });
      }
      if (Array.isArray(src.cost_stress.champion) && src.cost_stress.champion.length >= 3) {
        ch = [0, 1, 2].map(function (i) {
          var v = src.cost_stress.champion[i] && src.cost_stress.champion[i].sharpe;
          return typeof v === 'number' ? v : DEFAULT_DATA.cost.champ[i];
        });
      }
    }
    return {
      vrp: vrp,
      cost: {
        nominalTurnover: (src.cost_stress && src.cost_stress.nominal_turnover) || DEFAULT_DATA.cost.nominalTurnover,
        champTurnover: (src.cost_stress && src.cost_stress.champion_turnover) || DEFAULT_DATA.cost.champTurnover,
        nominal: nom,
        champ: ch
      }
    };
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.0);
    g.addColorStop(0, color);
    g.addColorStop(0.42, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.45);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw a 3-point piecewise polyline progressively across prog in [0, 2]
  function drawProgLine(ctx, pts, prog, color, lineWidth) {
    if (prog <= 0.001) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth || 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (prog <= 1.0) {
      ctx.lineTo(lerp(pts[0].x, pts[1].x, prog), lerp(pts[0].y, pts[1].y, prog));
    } else {
      ctx.lineTo(pts[1].x, pts[1].y);
      var t2 = clamp01(prog - 1.0);
      ctx.lineTo(lerp(pts[1].x, pts[2].x, t2), lerp(pts[1].y, pts[2].y, t2));
    }
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-vrp-cost-stress'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var ds = extractData(data);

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

        // Uniform 780x440 full-bleed world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle deep-space radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Subtle center divider hairline (x = 394)
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1.0;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(394, 28);
        ctx.lineTo(394, 412);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Focus envelopes: Act 1 spotlights Left (0.00..0.48); Act 2 spotlights Right (0.48..1.00)
        // Finale (0.90..1.00) softly brings Left back up to 0.72 for clean side-by-side summary
        var toRight = easeInOutCubic(seg(p, 0.455, 0.505));
        var finaleLift = easeOutCubic(seg(p, 0.900, 0.955));
        var leftAlpha = lerp(1.0, 0.24, toRight) + 0.48 * finaleLift;
        var rightAlpha = lerp(0.14, 1.0, toRight);

        // =====================================================================
        // LEFT PANEL (x = 36..374): ① VRP 溢价自适应替代
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = leftAlpha;

        root.drawMath(ctx, '① VRP 溢价自适应替代', 36, 34, {
          size: 14, color: C.putBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        root.drawMath(ctx, '$\\delta_{\\text{VRP}}$ = 期权隐含波动率溢价加点（单期基准压测）', 36, 58, {
          size: 11.2, color: C.muted, align: 'left', baseline: 'middle'
        });

        var lx0 = 80;
        var lx1 = 354;
        var lyTop = 104;
        var lyBot = 336;
        var lXs = [98, 218, 338];
        var lYMin = 20;
        var lYMax = 50;

        function mapLY(pct) {
          return lyBot - ((pct - lYMin) / (lYMax - lYMin)) * (lyBot - lyTop);
        }

        // Y-gridlines & ticks (20%, 30%, 40%, 50%)
        var lTicks = [20, 30, 40, 50];
        for (var lti = 0; lti < lTicks.length; lti++) {
          var ltv = lTicks[lti];
          var lty = mapLY(ltv);
          if (ltv > lYMin) {
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(lx0, lty);
            ctx.lineTo(lx1, lty);
            ctx.stroke();
          }
          root.drawMath(ctx, '$' + ltv + '\\%$', lx0 - 8, lty, {
            size: 10.5, color: C.muted, align: 'right', baseline: 'middle'
          });
        }

        // Clean L-shaped open axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(lx0, lyTop - 6);
        ctx.lineTo(lx0, lyBot);
        ctx.lineTo(lx1 + 6, lyBot);
        ctx.stroke();

        // X-ticks (0%, +2%, +4%)
        var lXLbls = ['$0\\%$', '$+2\\%$', '$+4\\%$'];
        for (var lxi = 0; lxi < 3; lxi++) {
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(lXs[lxi], lyBot);
          ctx.lineTo(lXs[lxi], lyBot + 5);
          ctx.stroke();
          root.drawMath(ctx, lXLbls[lxi], lXs[lxi], lyBot + 17, {
            size: 11, color: C.text, align: 'center', baseline: 'middle'
          });
        }

        root.drawMath(ctx, '隐含波动率溢价 $\\delta_{\\text{VRP}}$', 218, 376, {
          size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
        });

        // Build 3-knot screen coordinates for Futures (sky-blue) and Put (purple)
        var futPts = [0, 1, 2].map(function (i) { return { x: lXs[i], y: mapLY(ds.vrp[i].fut), v: ds.vrp[i].fut }; });
        var putPts = [0, 1, 2].map(function (i) { return { x: lXs[i], y: mapLY(ds.vrp[i].put), v: ds.vrp[i].put }; });

        // Progressive line reveal across Act 1 (0->1 over 0.05..0.22, 1->2 over 0.25..0.41)
        var vrpSeg1 = easeInOutCubic(seg(p, 0.05, 0.22));
        var vrpSeg2 = easeInOutCubic(seg(p, 0.25, 0.41));
        var vrpProg = vrpSeg1 + vrpSeg2;

        // Subtle shaded divergence wedge once curve opens
        if (vrpProg > 0.05) {
          var endX = vrpProg <= 1.0 ? lerp(lXs[0], lXs[1], vrpProg) : lerp(lXs[1], lXs[2], vrpProg - 1.0);
          var endFutY = vrpProg <= 1.0 ? lerp(futPts[0].y, futPts[1].y, vrpProg) : lerp(futPts[1].y, futPts[2].y, vrpProg - 1.0);
          var endPutY = vrpProg <= 1.0 ? lerp(putPts[0].y, putPts[1].y, vrpProg) : lerp(putPts[1].y, putPts[2].y, vrpProg - 1.0);
          ctx.save();
          ctx.fillStyle = 'rgba(192,132,252,0.07)';
          ctx.beginPath();
          ctx.moveTo(futPts[0].x, futPts[0].y);
          if (vrpProg > 1.0) ctx.lineTo(futPts[1].x, futPts[1].y);
          ctx.lineTo(endX, endFutY);
          ctx.lineTo(endX, endPutY);
          if (vrpProg > 1.0) ctx.lineTo(putPts[1].x, putPts[1].y);
          ctx.lineTo(putPts[0].x, putPts[0].y);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        drawProgLine(ctx, futPts, vrpProg, C.fut, 2.5);
        drawProgLine(ctx, putPts, vrpProg, C.put, 2.5);

        // Knot dots & non-overlapping labels (Futures ABOVE line, Put BELOW line)
        var knotA = [
          easeOutCubic(seg(p, 0.01, 0.05)),
          easeOutCubic(seg(p, 0.18, 0.23)),
          easeOutCubic(seg(p, 0.37, 0.42))
        ];
        for (var ki = 0; ki < 3; ki++) {
          if (knotA[ki] <= 0.01) continue;
          ctx.save();
          ctx.globalAlpha = leftAlpha * knotA[ki];
          drawGlowDot(ctx, futPts[ki].x, futPts[ki].y, 4.4, C.futBright, 0.48);
          drawGlowDot(ctx, putPts[ki].x, putPts[ki].y, 4.4, C.putBright, 0.48);

          root.drawMath(ctx, '$' + futPts[ki].v.toFixed(1) + '\\%$', futPts[ki].x, futPts[ki].y - 16, {
            size: 11.5, color: C.futBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          root.drawMath(ctx, '$' + putPts[ki].v.toFixed(1) + '\\%$', putPts[ki].x, putPts[ki].y + 16, {
            size: 11.5, color: C.putBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // Inline curve legends (strictly inside plot clear zones, zero box)
        root.drawMath(ctx, '股指期货均仓', 94, 112, {
          size: 11.5, color: C.futBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        root.drawMath(ctx, '看跌期权均仓', 94, 318, {
          size: 11.5, color: C.putBright, align: 'left', baseline: 'middle', weight: 'bold'
        });

        // Net substitution deltas once +4% locks
        if (knotA[2] > 0.05) {
          ctx.save();
          ctx.globalAlpha = leftAlpha * knotA[2];
          var dFut = ds.vrp[2].fut - ds.vrp[0].fut;
          var dPut = ds.vrp[2].put - ds.vrp[0].put;
          root.drawMath(ctx, '$+' + dFut.toFixed(1) + '\\text{ pct}$', 350, 112, {
            size: 11.5, color: C.futBright, align: 'right', baseline: 'middle', weight: 'bold'
          });
          root.drawMath(ctx, '$' + dPut.toFixed(1) + '\\text{ pct}$', 350, 318, {
            size: 11.5, color: C.putBright, align: 'right', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        root.drawMath(ctx, '期权变贵 $\\Rightarrow$ 减期权、增期货替代', 218, 406, {
          size: 11.5, color: C.text, align: 'center', baseline: 'middle'
        });

        ctx.restore();

        // =====================================================================
        // RIGHT PANEL (x = 414..754): ② 0× / 1× / 2× 交易成本压测
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = rightAlpha;

        root.drawMath(ctx, '② 交易成本压测（$0\\times \\to 1\\times \\to 2\\times$）', 414, 34, {
          size: 14, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        root.drawMath(ctx, '高频短视单期基线 vs 两期前瞻 + 滞回主模型', 414, 58, {
          size: 11.2, color: C.muted, align: 'left', baseline: 'middle'
        });

        var rx0 = 462;
        var rx1 = 742;
        var ryTop = 104;
        var ryBot = 336;
        var rXs = [480, 602, 724];
        var rYMin = -0.10;
        var rYMax = 0.70;

        function mapRY(sr) {
          return ryBot - ((sr - rYMin) / (rYMax - rYMin)) * (ryBot - ryTop);
        }

        // Y-gridlines & ticks (-0.1, 0.0, 0.2, 0.4, 0.6)
        var rTicks = [-0.1, 0.0, 0.2, 0.4, 0.6];
        for (var rti = 0; rti < rTicks.length; rti++) {
          var rtv = rTicks[rti];
          var rty = mapRY(rtv);
          var isZero = Math.abs(rtv) < 1e-6;
          if (isZero) {
            ctx.save();
            ctx.strokeStyle = C.zeroLine;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(rx0, rty);
            ctx.lineTo(rx1, rty);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          } else if (rtv > rYMin) {
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(rx0, rty);
            ctx.lineTo(rx1, rty);
            ctx.stroke();
          }
          root.drawMath(ctx, '$' + rtv.toFixed(1) + '$', rx0 - 8, rty, {
            size: 10.5, color: isZero ? C.text : C.muted, align: 'right', baseline: 'middle',
            weight: isZero ? 'bold' : 'normal'
          });
        }

        // Clean L-shaped open axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rx0, ryTop - 6);
        ctx.lineTo(rx0, ryBot);
        ctx.lineTo(rx1 + 6, ryBot);
        ctx.stroke();

        // X-ticks (0×, 1×, 2×)
        var rXLbls = ['$0\\times$', '$1\\times$', '$2\\times$'];
        for (var rxi = 0; rxi < 3; rxi++) {
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(rXs[rxi], ryBot);
          ctx.lineTo(rXs[rxi], ryBot + 5);
          ctx.stroke();
          root.drawMath(ctx, rXLbls[rxi], rXs[rxi], ryBot + 17, {
            size: 11, color: C.text, align: 'center', baseline: 'middle'
          });
        }

        root.drawMath(ctx, '交易费率倍数', 602, 376, {
          size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
        });

        // Build 3-knot screen coordinates for Champion (gold) and Nominal (crimson)
        var chPts = [0, 1, 2].map(function (i) { return { x: rXs[i], y: mapRY(ds.cost.champ[i]), v: ds.cost.champ[i] }; });
        var nomPts = [0, 1, 2].map(function (i) { return { x: rXs[i], y: mapRY(ds.cost.nominal[i]), v: ds.cost.nominal[i] }; });

        // Progressive reveal across Act 2 (0->1 over 0.51..0.67, 1->2 over 0.71..0.86)
        var costSeg1 = easeInOutCubic(seg(p, 0.51, 0.67));
        var costSeg2 = easeInOutCubic(seg(p, 0.71, 0.86));
        var costProg = costSeg1 + costSeg2;

        drawProgLine(ctx, chPts, costProg, C.gold, 2.7);
        drawProgLine(ctx, nomPts, costProg, C.crimson, 2.5);

        // Inline curve legends cleanly in open bands
        root.drawMath(ctx, '两期前瞻+滞回主模型（换手 $' + ds.cost.champTurnover.toFixed(2) + '\\times$）', 474, 162, {
          size: 11, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        root.drawMath(ctx, '高频短视单期基线（换手 $' + ds.cost.nominalTurnover.toFixed(1) + '\\times$）', 474, 212, {
          size: 11, color: C.crimsonBright, align: 'left', baseline: 'middle', weight: 'bold'
        });

        // Knot dots & numeric tags
        var cKnotA = [
          easeOutCubic(seg(p, 0.48, 0.52)),
          easeOutCubic(seg(p, 0.64, 0.69)),
          easeOutCubic(seg(p, 0.83, 0.88))
        ];
        for (var ci = 0; ci < 3; ci++) {
          if (cKnotA[ci] <= 0.01) continue;
          ctx.save();
          ctx.globalAlpha = rightAlpha * cKnotA[ci];
          drawGlowDot(ctx, chPts[ci].x, chPts[ci].y, 4.5, C.goldBright, 0.50);
          drawGlowDot(ctx, nomPts[ci].x, nomPts[ci].y, 4.5, C.crimsonBright, 0.52);

          root.drawMath(ctx, '$' + chPts[ci].v.toFixed(3) + '$', chPts[ci].x, chPts[ci].y - 16, {
            size: 11.5, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
          });

          // At 2×, nominal breaches below 0 axis (-0.024): put number cleanly BELOW dot, breach tag ABOVE 0 line
          if (ci === 2) {
            root.drawMath(ctx, '$' + nomPts[ci].v.toFixed(3) + '$', nomPts[ci].x, nomPts[ci].y + 15, {
              size: 11.5, color: C.crimsonBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, '击穿零轴', nomPts[ci].x, mapRY(0.0) - 18, {
              size: 10.5, color: C.crimsonBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
          } else {
            root.drawMath(ctx, '$' + nomPts[ci].v.toFixed(3) + '$', nomPts[ci].x, nomPts[ci].y - 16, {
              size: 11.5, color: C.crimsonBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
          }
          ctx.restore();
        }

        // Crimson impact flash when nominal breaches 0 at 2× (p = 0.845..0.925)
        var flashP = seg(p, 0.845, 0.925);
        if (flashP > 0.005 && flashP < 0.995) {
          if (typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, nomPts[2].x, nomPts[2].y, 34, flashP, {
              color: C.crimson, sparks: 10
            });
          }
          if (typeof root.drawVignettePulse === 'function') {
            root.drawVignettePulse(ctx, WORLD_W, WORLD_H, Math.sin(flashP * Math.PI) * 0.28, C.crimson);
          }
        }

        // Bottom clean identity formula
        root.drawMath(ctx, '成本拖累 $=$ 年换手 $\\times$ 费率倍数', 602, 406, {
          size: 11.8, color: C.text, align: 'center', baseline: 'middle', weight: 'bold'
        });

        ctx.restore();
        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
