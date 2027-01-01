/**
 * Scene 52 (#w-vrp-cost-stress): VRP 溢价自适应替代与交易成本压测
 * Section 5.3.6 — 3-Act, 24.0s Pure-Data Dual-Chart Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340, Left Spotlight): VRP 溢价自适应替代 (δ_VRP = 0% -> +2% -> +4%)
 *   - Put avg weight: 39.2% -> 32.7% -> 28.0% (-11.2 pct)
 *   - Futures avg weight: 40.4% -> 43.1% -> 45.0% (+4.6 pct)
 * Act 2 (p = 0.340..0.680, Right Spotlight): 0× / 1× / 2× 交易成本压测
 *   - High-turnover nominal baseline (52.1×): 0.166 -> 0.057 -> -0.024 (breaches zero at 2×)
 *   - Two-period lookahead + hysteresis champion (14.25×): 0.632 -> 0.614 -> 0.596
 * Act 3 (p = 0.680..1.010, Dual Synthesis): Both panels lit in full clarity with opaque takeaway pills
 *
 * Registers: window.SCENE_STUDIO['w-vrp-cost-stress']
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
    put: '#c084fc',
    putBright: '#d8b4fe',
    fut: '#38bdf8',
    futBright: '#7dd3fc',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    text: '#e2e8f0',
    muted: '#94a3b8',
    axis: 'rgba(148,163,184,0.45)',
    grid: 'rgba(148,163,184,0.10)',
    zeroLine: 'rgba(248,250,252,0.52)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '当期权隐含波动率叠加外生风险溢价 $\\delta_{\\text{VRP}}$ 从 $0\\%$ 升至 $+2\\%$ 与 $+4\\%$ 时，优化器自动执行经济替代：将昂贵的看跌期权均仓从 $39.2\\%$ 主动压缩至 $32.7\\%$ 与 $28.0\\%$，同时将期货均仓从 $40.4\\%$ 补位至 $45.0\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '在 $0\\times / 1\\times / 2\\times$ 交易费率压力测试下，年换手高达 $52.1\\times$ 的高频短视单期基线夏普由 $0.166$ 滑落至 $0.057$ 并在双倍费率击穿零轴（$-0.024$）；两期滞回主模型则稳守 $0.632 \\to 0.614 \\to 0.596$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '双压测共同印证了架构的经济韧性：一方面随期权溢价抬升主动向期货替代（期权降 $11.2$ 个百分点、期货升 $4.6$ 个百分点），另一方面凭借 $14.25\\times$ 低换手在双倍费率下仍保持 $+0.620$ 夏普优势。'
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

  function drawPill(ctx, x, y, w, h, stroke, radius, alpha) {
    var r = Math.min(radius || 6, w * 0.5, h * 0.5);
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= clamp01(alpha);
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
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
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

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Center divider hairline
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1.0;
        setDashSafe(ctx, [4, 5]);
        ctx.beginPath();
        ctx.moveTo(392, 26);
        ctx.lineTo(392, 414);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // 3-Act Spotlight Envelopes:
        // Act 1 (0.000..0.340): Left = 1.0, Right = 0.14
        // Act 2 (0.340..0.680): Left = 0.24, Right = 1.0
        // Act 3 (0.680..1.010): Both = 1.0 with dual-panel synthesis takeaway pills
        var toRight = easeInOutCubic(seg(p, 0.320, 0.365));
        var act3Lift = easeOutCubic(seg(p, 0.680, 0.730));
        var leftAlpha = lerp(1.0, 0.24, toRight) + 0.76 * act3Lift;
        var rightAlpha = lerp(0.14, 1.0, toRight);

        // =====================================================================
        // LEFT PANEL (x = 34..372): ① VRP 溢价自适应替代
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = leftAlpha;

        root.drawMath(ctx, '① VRP 溢价自适应替代', 34, 34, {
          size: 13.8, color: C.putBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        root.drawMath(ctx, '$\\delta_{\\text{VRP}}$ = 期权隐含波动率溢价加点（单期基准）', 34, 56, {
          size: 10.8, color: C.muted, align: 'left', baseline: 'middle'
        });

        var lx0 = 76;
        var lx1 = 358;
        var lyTop = 98;
        var lyBot = 324;
        var lXs = [100, 218, 336];
        var lYMin = 20;
        var lYMax = 52;

        function mapLY(pct) {
          return lyBot - ((pct - lYMin) / (lYMax - lYMin)) * (lyBot - lyTop);
        }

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
            size: 10.4, color: C.muted, align: 'right', baseline: 'middle'
          });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(lx0, lyTop - 6);
        ctx.lineTo(lx0, lyBot);
        ctx.lineTo(lx1 + 6, lyBot);
        ctx.stroke();

        var lXLbls = ['$0\\%$', '$+2\\%$', '$+4\\%$'];
        for (var lxi = 0; lxi < 3; lxi++) {
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(lXs[lxi], lyBot);
          ctx.lineTo(lXs[lxi], lyBot + 5);
          ctx.stroke();
          root.drawMath(ctx, lXLbls[lxi], lXs[lxi], lyBot + 17, {
            size: 11.0, color: C.text, align: 'center', baseline: 'middle'
          });
        }

        root.drawMath(ctx, '外生波动率风险溢价 $\\delta_{\\text{VRP}}$', 218, 362, {
          size: 11.0, color: C.muted, align: 'center', baseline: 'middle'
        });

        var futPts = [0, 1, 2].map(function (i) { return { x: lXs[i], y: mapLY(ds.vrp[i].fut), v: ds.vrp[i].fut }; });
        var putPts = [0, 1, 2].map(function (i) { return { x: lXs[i], y: mapLY(ds.vrp[i].put), v: ds.vrp[i].put }; });

        // Act 1 progressive reveal (0->1 over 0.04..0.155, 1->2 over 0.175..0.285)
        var vrpSeg1 = easeInOutCubic(seg(p, 0.040, 0.155));
        var vrpSeg2 = easeInOutCubic(seg(p, 0.175, 0.285));
        var vrpProg = vrpSeg1 + vrpSeg2;

        if (vrpProg > 0.05) {
          var endX = vrpProg <= 1.0 ? lerp(lXs[0], lXs[1], vrpProg) : lerp(lXs[1], lXs[2], vrpProg - 1.0);
          var endFutY = vrpProg <= 1.0 ? lerp(futPts[0].y, futPts[1].y, vrpProg) : lerp(futPts[1].y, futPts[2].y, vrpProg - 1.0);
          var endPutY = vrpProg <= 1.0 ? lerp(putPts[0].y, putPts[1].y, vrpProg) : lerp(putPts[1].y, putPts[2].y, vrpProg - 1.0);
          ctx.save();
          ctx.fillStyle = 'rgba(192,132,252,0.08)';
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

        drawProgLine(ctx, futPts, vrpProg, C.fut, 2.6);
        drawProgLine(ctx, putPts, vrpProg, C.put, 2.6);

        var knotA = [
          easeOutCubic(seg(p, 0.010, 0.045)),
          easeOutCubic(seg(p, 0.135, 0.175)),
          easeOutCubic(seg(p, 0.260, 0.305))
        ];
        for (var ki = 0; ki < 3; ki++) {
          if (knotA[ki] <= 0.01) continue;
          ctx.save();
          ctx.globalAlpha = leftAlpha * knotA[ki];
          drawGlowDot(ctx, futPts[ki].x, futPts[ki].y, 4.4, C.futBright, 0.48);
          drawGlowDot(ctx, putPts[ki].x, putPts[ki].y, 4.4, C.putBright, 0.48);

          root.drawMath(ctx, '$' + futPts[ki].v.toFixed(1) + '\\%$', futPts[ki].x, futPts[ki].y - 16, {
            size: 11.4, color: C.futBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          root.drawMath(ctx, '$' + putPts[ki].v.toFixed(1) + '\\%$', putPts[ki].x, putPts[ki].y + 16, {
            size: 11.4, color: C.putBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // Inline legends strictly in clear bands (drawn AFTER curves)
        root.drawMath(ctx, '股指期货均仓', 92, 106, {
          size: 11.2, color: C.futBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        root.drawMath(ctx, '看跌期权均仓', 92, 306, {
          size: 11.2, color: C.putBright, align: 'left', baseline: 'middle', weight: 'bold'
        });

        if (knotA[2] > 0.05) {
          ctx.save();
          ctx.globalAlpha = leftAlpha * knotA[2];
          // Compute displayed deltas from the displayed 1-decimal endpoints so pills match 39.2%->28.0% (-11.2 pct) & 40.4%->45.0% (+4.6 pct)
          var dFut = Number(ds.vrp[2].fut.toFixed(1)) - Number(ds.vrp[0].fut.toFixed(1));
          var dPut = Number(ds.vrp[2].put.toFixed(1)) - Number(ds.vrp[0].put.toFixed(1));
          drawPill(ctx, 272, 95, 84, 22, 'rgba(56,189,248,0.55)', 5);
          root.drawMath(ctx, '$+' + dFut.toFixed(1) + '\\text{ pct}$', 314, 106, {
            size: 11.0, color: C.futBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          drawPill(ctx, 272, 295, 84, 22, 'rgba(192,132,252,0.55)', 5);
          root.drawMath(ctx, '$' + dPut.toFixed(1) + '\\text{ pct}$', 314, 306, {
            size: 11.0, color: C.putBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // Bottom takeaway pill for Left panel (y = 382..410, strictly <= 418)
        var leftPillA = Math.max(easeOutCubic(seg(p, 0.270, 0.320)), act3Lift);
        if (leftPillA > 0.01) {
          drawPill(ctx, 42, 382, 332, 28, act3Lift > 0.3 ? 'rgba(192,132,252,0.60)' : 'rgba(148,163,184,0.32)', 7, leftPillA);
          root.drawMath(ctx, '期权变贵 $\\Rightarrow$ 主动压期权、增期货替代', 208, 396, {
            size: 11.2, color: C.text, align: 'center', baseline: 'middle', weight: 'bold'
          });
        }

        ctx.restore();

        // =====================================================================
        // RIGHT PANEL (x = 412..754): ② 0× / 1× / 2× 交易成本压测
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = rightAlpha;

        root.drawMath(ctx, '② 交易成本压测（$0\\times \\to 1\\times \\to 2\\times$）', 412, 34, {
          size: 13.8, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        root.drawMath(ctx, '高频短视单期基线 vs 两期前瞻 + 滞回主模型', 412, 56, {
          size: 10.8, color: C.muted, align: 'left', baseline: 'middle'
        });

        var rx0 = 458;
        var rx1 = 744;
        var ryTop = 98;
        var ryBot = 324;
        var rXs = [480, 602, 724];
        var rYMin = -0.14;
        var rYMax = 0.72;

        function mapRY(sr) {
          return ryBot - ((sr - rYMin) / (rYMax - rYMin)) * (ryBot - ryTop);
        }

        var rTicks = [-0.1, 0.0, 0.2, 0.4, 0.6];
        for (var rti = 0; rti < rTicks.length; rti++) {
          var rtv = rTicks[rti];
          var rty = mapRY(rtv);
          var isZero = Math.abs(rtv) < 1e-6;
          if (isZero) {
            ctx.save();
            ctx.strokeStyle = C.zeroLine;
            ctx.lineWidth = 1.3;
            setDashSafe(ctx, [5, 4]);
            ctx.beginPath();
            ctx.moveTo(rx0, rty);
            ctx.lineTo(rx1, rty);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          } else {
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(rx0, rty);
            ctx.lineTo(rx1, rty);
            ctx.stroke();
          }
          root.drawMath(ctx, '$' + rtv.toFixed(1) + '$', rx0 - 8, rty, {
            size: 10.4, color: isZero ? C.text : C.muted, align: 'right', baseline: 'middle',
            weight: isZero ? 'bold' : 'normal'
          });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rx0, ryTop - 6);
        ctx.lineTo(rx0, ryBot);
        ctx.lineTo(rx1 + 6, ryBot);
        ctx.stroke();

        var rXLbls = ['$0\\times$', '$1\\times$', '$2\\times$'];
        for (var rxi = 0; rxi < 3; rxi++) {
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(rXs[rxi], ryBot);
          ctx.lineTo(rXs[rxi], ryBot + 5);
          ctx.stroke();
          root.drawMath(ctx, rXLbls[rxi], rXs[rxi], ryBot + 17, {
            size: 11.0, color: C.text, align: 'center', baseline: 'middle'
          });
        }

        root.drawMath(ctx, '交易费率倍数', 602, 362, {
          size: 11.0, color: C.muted, align: 'center', baseline: 'middle'
        });

        var chPts = [0, 1, 2].map(function (i) { return { x: rXs[i], y: mapRY(ds.cost.champ[i]), v: ds.cost.champ[i] }; });
        var nomPts = [0, 1, 2].map(function (i) { return { x: rXs[i], y: mapRY(ds.cost.nominal[i]), v: ds.cost.nominal[i] }; });

        // Act 2 progressive reveal (0->1 over 0.375..0.495, 1->2 over 0.515..0.625)
        var costSeg1 = easeInOutCubic(seg(p, 0.375, 0.495));
        var costSeg2 = easeInOutCubic(seg(p, 0.515, 0.625));
        var costProg = costSeg1 + costSeg2;

        // Act 3 vertical resilience gap connector at 2x (drawn BEFORE pills)
        var gapA = easeOutCubic(seg(p, 0.720, 0.790));
        if (gapA > 0.01) {
          ctx.save();
          ctx.globalAlpha = rightAlpha * gapA * 0.85;
          setDashSafe(ctx, [4, 3]);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(rXs[2], chPts[2].y + 8);
          ctx.lineTo(rXs[2], nomPts[2].y - 8);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
        }

        drawProgLine(ctx, chPts, costProg, C.gold, 2.8);
        drawProgLine(ctx, nomPts, costProg, C.crimson, 2.5);

        // Inline curve legends in wide open middle band (y = 166..202)
        root.drawMath(ctx, '两期前瞻+滞回主模型（换手 $' + ds.cost.champTurnover.toFixed(2) + '\\times$）', 470, 168, {
          size: 10.6, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        root.drawMath(ctx, '高频短视单期基线（换手 $' + ds.cost.nominalTurnover.toFixed(1) + '\\times$）', 470, 198, {
          size: 10.6, color: C.crimsonBright, align: 'left', baseline: 'middle', weight: 'bold'
        });

        var cKnotA = [
          easeOutCubic(seg(p, 0.345, 0.385)),
          easeOutCubic(seg(p, 0.470, 0.510)),
          easeOutCubic(seg(p, 0.600, 0.645))
        ];
        for (var ci = 0; ci < 3; ci++) {
          if (cKnotA[ci] <= 0.01) continue;
          ctx.save();
          ctx.globalAlpha = rightAlpha * cKnotA[ci];
          drawGlowDot(ctx, chPts[ci].x, chPts[ci].y, 4.5, C.goldBright, 0.50);
          drawGlowDot(ctx, nomPts[ci].x, nomPts[ci].y, 4.5, C.crimsonBright, 0.52);

          root.drawMath(ctx, '$' + chPts[ci].v.toFixed(3) + '$', chPts[ci].x, chPts[ci].y - 16, {
            size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
          });

          if (ci === 2) {
            root.drawMath(ctx, '$' + nomPts[ci].v.toFixed(3) + '$', nomPts[ci].x, nomPts[ci].y + 15, {
              size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            drawPill(ctx, nomPts[ci].x - 32, mapRY(0.0) - 32, 64, 20, 'rgba(239,83,80,0.72)', 5);
            root.drawMath(ctx, '击穿零轴', nomPts[ci].x, mapRY(0.0) - 22, {
              size: 10.2, color: C.crimsonBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
          } else {
            root.drawMath(ctx, '$' + nomPts[ci].v.toFixed(3) + '$', nomPts[ci].x, nomPts[ci].y - 16, {
              size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
          }
          ctx.restore();
        }

        // Act 3 resilience gap badge drawn AFTER curves & dashed connector
        if (gapA > 0.05) {
          var srGap = ds.cost.champ[2] - ds.cost.nominal[2];
          var midGapY = 224;
          drawPill(ctx, 644, midGapY - 12, 102, 24, 'rgba(52,211,153,0.72)', 6, gapA);
          root.drawMath(ctx, '领先 $+' + srGap.toFixed(3) + '$', 695, midGapY, {
            size: 10.8, color: C.emeraldBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
        }

        // Crimson impact flash when nominal breaches 0 at 2× (p = 0.610..0.670)
        var flashP = seg(p, 0.610, 0.670);
        if (flashP > 0.005 && flashP < 0.995) {
          if (typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, nomPts[2].x, nomPts[2].y, 34, flashP, {
              color: C.crimson, sparks: 10
            });
          }
          if (typeof root.drawVignettePulse === 'function') {
            root.drawVignettePulse(ctx, WORLD_W, WORLD_H, Math.sin(flashP * Math.PI) * 0.25, C.crimson);
          }
        }

        // Bottom takeaway pill for Right panel (y = 382..410, strictly <= 418)
        var rightPillA = easeOutCubic(seg(p, 0.615, 0.665));
        if (rightPillA > 0.01) {
          drawPill(ctx, 416, 382, 336, 28, act3Lift > 0.3 ? 'rgba(247,183,49,0.65)' : 'rgba(148,163,184,0.32)', 7, rightPillA);
          root.drawMath(ctx, '低换手 $14.25\\times$ $\\Rightarrow$ 双倍费率稳守 $0.596$', 584, 396, {
            size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
        }

        ctx.restore();
        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
