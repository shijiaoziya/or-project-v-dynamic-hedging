/**
 * Scene 71 (#w-sec51-regimes-oos): 历史检验区间、四大市场周期与严格样本外封印
 * Section 5.1 — 3-Act, 24.0s 3Blue1Brown Empirical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 2012–2026 历史时间轴、1,995 日主回测与 538 日 Strict OOS 加锁封印
 * Act 2 (p = 0.340..0.680): 510880 全收益轨迹与四大市场周期逐一聚焦
 * Act 3 (p = 0.680..1.010): 统一评估口径（CAGR/MaxDD/Sharpe/95% CVaR）、日终零泄漏结算与 QLIKE 过渡
 *
 * Registers: window.SCENE_STUDIO['w-sec51-regimes-oos']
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
    axis: 'rgba(148,163,184,0.46)',
    grid: 'rgba(148,163,184,0.10)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    gold: '#f7b731',
    goldBright: '#fde68a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    text: '#e2e8f0',
    slate: '#cbd5e1',
    muted: '#94a3b8'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '实证时间轴严格划分为三段：2012–2017 年历史预热期（含 2015 年 2 月期权上市后逾 $500$ 日真实 IV 累积）、2018–2026 年共 $1{,}995$ 日主回测窗口，以及末端永久冻结参数的 $538$ 日严格样本外留出集。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '近八年完整横跨四大市场周期：2018 年单边熊市（$243$ 日）、2020 年疫情冲击与风格分化（$243$ 日）、2022–2023 年熊市红利独涨（$484$ 日）以及 2024–2026 年样本外反弹与 924 脉冲行情（$538$ 日）。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '全周期统一采用年化收益 CAGR、最大回撤 MaxDD、零基准夏普 Sharpe 与 $95\\%$ CVaR 四大核心指标，基于 $99.45\\%$ 真实期权报价逐日核算且资金守恒误差低于 $10^{-10}$，随后转入 QLIKE 波动率检验。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Drawing Helpers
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function drawPill(ctx, x, y, w, h, stroke, r, alpha) {
    var rad = Math.min(r || 7, w * 0.5, h * 0.5);
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= clamp01(alpha);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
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

  function drawM(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 13;
    var color = o.color || C.text;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    var weight = o.weight || 'normal';
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.01) return null;

    ctx.save();
    ctx.globalAlpha *= a;
    var res = null;
    if (typeof root.drawMath === 'function') {
      res = root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline,
        weight: weight
      });
    }
    ctx.restore();
    return res;
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var hr = r * 3.0;
    var g = ctx.createRadialGradient(x, y, 0, x, y, hr);
    g.addColorStop(0, color);
    g.addColorStop(0.40, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.45);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHairline(ctx, x1, x2, y, alpha, colRgb) {
    var rgb = colRgb || '148,163,184';
    ctx.save();
    var grad = ctx.createLinearGradient(x1, y, x2, y);
    grad.addColorStop(0, 'rgba(' + rgb + ',0)');
    grad.addColorStop(0.14, 'rgba(' + rgb + ',' + (alpha !== undefined ? alpha : 0.28) + ')');
    grad.addColorStop(0.86, 'rgba(' + rgb + ',' + (alpha !== undefined ? alpha : 0.28) + ')');
    grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawPadlock(ctx, cx, cy, color, alpha) {
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(cx, cy - 3, 4.2, Math.PI, 0, false);
    ctx.stroke();
    ctx.fillRect(cx - 6, cy - 2, 12, 9.5);
    ctx.fillStyle = C.bg;
    ctx.beginPath();
    ctx.arc(cx, cy + 1.8, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 0.65, cy + 2.2, 1.3, 2.8);
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Stylized Realistic 510880 Total-Return Series (2018.00 .. 2026.23, 8.23 yrs)
  // ---------------------------------------------------------------------------
  var TR_WAYPOINTS = [
    [2018.00, 1.00], [2018.18, 0.99], [2018.42, 0.91], [2018.68, 0.85], [2018.96, 0.80],
    [2019.25, 0.94], [2019.55, 0.92], [2019.95, 0.96],
    [2020.12, 0.95], [2020.23, 0.82], [2020.48, 0.90], [2020.75, 0.98], [2020.98, 1.03],
    [2021.30, 1.11], [2021.65, 1.18], [2021.98, 1.19],
    [2022.28, 1.16], [2022.45, 1.23], [2022.82, 1.17], [2023.28, 1.31], [2023.62, 1.29], [2023.98, 1.35],
    [2024.36, 1.50], [2024.66, 1.43], [2024.76, 1.62], [2025.08, 1.56], [2025.52, 1.65], [2025.92, 1.71], [2026.23, 1.74]
  ];

  function buildSmoothTRCurve() {
    var out = [];
    var n = TR_WAYPOINTS.length;
    for (var i = 0; i < n - 1; i++) {
      var a = TR_WAYPOINTS[i];
      var b = TR_WAYPOINTS[i + 1];
      var sub = 6;
      for (var k = 0; k < sub; k++) {
        var u = k / sub;
        var yr = lerp(a[0], b[0], u);
        var val = lerp(a[1], b[1], u) + 0.012 * Math.sin((yr - 2018) * 17.3);
        out.push([yr, val]);
      }
    }
    out.push(TR_WAYPOINTS[n - 1]);
    return out;
  }

  var TR_CURVE = buildSmoothTRCurve();

  // Four regimes timed evenly inside Act 2 (0.340..0.680)
  var REGIMES = [
    {
      id: '①',
      y0: 2018.00, y1: 2018.99,
      col: C.crimson, bright: C.crimsonBright, fill: 'rgba(239,83,80,',
      pStart: 0.355, pEnd: 0.435,
      heading: '① 2018 单边熊市（$243$ 日）',
      desc: '持续阴跌且与宽基高度共振：检验果断突破不调仓门槛、提供足额下行保护'
    },
    {
      id: '②',
      y0: 2020.00, y1: 2020.99,
      col: C.orange, bright: C.orangeBright, fill: 'rgba(251,146,60,',
      pStart: 0.435, pEnd: 0.515,
      heading: '② 2020 疫情冲击 + 风格分化（$243$ 日）',
      desc: '年初剧烈暴跌与下半年基差逆风：极限考验「危机激活—事后退防」双速切换'
    },
    {
      id: '③',
      y0: 2022.00, y1: 2023.99,
      col: C.emerald, bright: C.emeraldBright, fill: 'rgba(52,211,153,',
      pStart: 0.515, pEnd: 0.595,
      heading: '③ 2022–2023 熊市红利独涨（$484$ 日）',
      desc: '宽基承压而高股息独立走强：检验识别底仓低波特征、避免无效空头拖累'
    },
    {
      id: '④',
      y0: 2024.00, y1: 2026.23,
      col: C.gold, bright: C.goldBright, fill: 'rgba(247,183,49,',
      pStart: 0.595, pEnd: 0.678,
      heading: '④ 2024–2026 样本外反弹牛市 + 924 脉冲（$538$ 日 Strict OOS）',
      desc: '低波慢牛与政策脉冲交替：检验平静期安静休眠于零仓位、守住底仓复利收益'
    }
  ];

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec51-regimes-oos'] = function (el) {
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

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.000..0.340): 2012–2026 Timeline & Sealed Strict OOS
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.000, 0.032));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.318, 0.340));
        var act1A = act1In * act1Out;
        if (act1A > 0.005 && p < 0.342) {
          ctx.save();
          ctx.globalAlpha *= act1A;

          drawM(ctx, '历史实证检验区间：预热累积、$1{,}995$ 日主回测与 $538$ 日严格样本外封印', 390, 34, {
            size: 13.4, color: C.text, align: 'center', weight: 'bold'
          });

          var tlL = 46;
          var tlR = 734;
          var tlY = 216;
          function xOfYr1(yr) {
            return tlL + ((yr - 2012.0) / 14.23) * (tlR - tlL);
          }

          var x2012 = xOfYr1(2012.0);
          var x2015 = xOfYr1(2015.11);
          var x2018 = xOfYr1(2018.0);
          var x2024 = xOfYr1(2024.0);
          var x2026 = xOfYr1(2026.23);

          var warmT = easeOutCubic(seg(p, 0.025, 0.110));
          var mainT = easeOutCubic(seg(p, 0.115, 0.210));
          var oosT = easeOutCubic(seg(p, 0.205, 0.275));

          // 1. Warmup band (2012–2017)
          if (warmT > 0.01) {
            var wEnd = lerp(x2012, x2018, warmT);
            ctx.fillStyle = 'rgba(148,163,184,0.13)';
            ctx.fillRect(x2012, tlY - 22, wEnd - x2012, 44);

            drawM(ctx, '预热区（2012–2017）', (x2012 + x2018) * 0.5, tlY, {
              size: 11.4, color: C.slate, align: 'center', alpha: warmT
            });

            var ivA = easeOutCubic(seg(p, 0.065, 0.120));
            if (ivA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= ivA;
              ctx.strokeStyle = C.violetBright;
              ctx.lineWidth = 1.4;
              setDashSafe(ctx, [3, 3]);
              ctx.beginPath();
              ctx.moveTo(x2015, tlY - 22);
              ctx.lineTo(x2015, 142);
              ctx.stroke();
              setDashSafe(ctx, []);
              drawGlowDot(ctx, x2015, tlY - 22, 3.6, C.violetBright, 0.65);
              ctx.restore();

              drawPill(ctx, x2015 - 78, 102, 156, 40, 'rgba(167,139,250,0.48)', 6, ivA);
              drawM(ctx, '2015-02-10 期权上市', x2015, 114, {
                size: 10.8, color: C.violetBright, align: 'center', weight: 'bold', alpha: ivA
              });
              drawM(ctx, '真实 IV 累积 $> 500$ 日', x2015, 132, {
                size: 10.0, color: C.muted, align: 'center', alpha: ivA
              });
            }
          }

          // 2. Main Backtest Window (2018–2026: 1,995 trading days)
          if (mainT > 0.01) {
            var mEnd = lerp(x2018, x2026, mainT);
            var isEnd = Math.min(mEnd, x2024);
            ctx.fillStyle = 'rgba(34,211,238,0.16)';
            ctx.fillRect(x2018, tlY - 22, Math.max(0, isEnd - x2018), 44);
            if (mEnd > x2024) {
              ctx.fillStyle = 'rgba(34,211,238,0.10)';
              ctx.fillRect(x2024, tlY - 22, mEnd - x2024, 44);
            }

            ctx.save();
            ctx.globalAlpha *= mainT;
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x2018, 148);
            ctx.lineTo(x2018, 134);
            ctx.lineTo(mEnd, 134);
            ctx.lineTo(mEnd, 148);
            ctx.stroke();
            ctx.restore();

            drawM(ctx, '主回测窗口：$1{,}995$ 个交易日（约 $8.2$ 年）', (x2018 + x2026) * 0.5, 92, {
              size: 13.4, color: C.cyanBright, align: 'center', weight: 'bold', alpha: mainT
            });
            drawM(ctx, '2018-01-02 — 2026-03-26', (x2018 + x2026) * 0.5, 116, {
              size: 11.2, color: C.slate, align: 'center', alpha: mainT
            });

            drawM(ctx, '样本内 $1{,}457$ 日（9 折滚动微调）', (x2018 + x2024) * 0.5, tlY, {
              size: 11.2, color: C.cyanBright, align: 'center', weight: 'bold', alpha: mainT
            });
          }

          // 3. Sealed Strict OOS Holdout (2024–2026: 538 trading days)
          if (oosT > 0.01) {
            ctx.save();
            ctx.globalAlpha *= oosT;
            ctx.fillStyle = 'rgba(247,183,49,0.24)';
            ctx.fillRect(x2024, tlY - 24, x2026 - x2024, 48);

            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.2;
            ctx.shadowColor = C.gold;
            ctx.shadowBlur = 10;
            setDashSafe(ctx, [5, 3]);
            ctx.beginPath();
            ctx.moveTo(x2024, tlY - 44);
            ctx.lineTo(x2024, tlY + 46);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();

            drawPadlock(ctx, x2024, tlY - 52, C.goldBright, oosT);

            var sealFlash = seg(p, 0.225, 0.268);
            if (sealFlash > 0.005 && sealFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, x2024, tlY, 34, sealFlash, { color: C.gold, sparks: 10 });
            }

            drawM(ctx, '$538$ 日', (x2024 + x2026) * 0.5, tlY, {
              size: 12.2, color: C.goldBright, align: 'center', weight: 'bold', alpha: oosT
            });

            drawPill(ctx, 476, 282, 268, 48, 'rgba(247,183,49,0.58)', 7, oosT);
            drawM(ctx, 'Strict OOS 严格样本外留出集', 610, 297, {
              size: 11.8, color: C.goldBright, align: 'center', weight: 'bold', alpha: oosT
            });
            drawM(ctx, '2024-01-02 — 2026-03-26 · 严禁参与调参', 610, 317, {
              size: 10.4, color: C.gold, align: 'center', alpha: oosT
            });
          }

          // Main horizontal timeline spine & year ticks
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(tlL, tlY + 24);
          ctx.lineTo(tlR + 6, tlY + 24);
          ctx.stroke();

          var yMarks = [
            { x: x2012, lbl: '2012', col: C.muted },
            { x: x2015, lbl: '2015', col: C.violetBright },
            { x: x2018, lbl: '2018', col: C.cyanBright },
            { x: x2024, lbl: '2024', col: C.goldBright },
            { x: x2026, lbl: '2026', col: C.goldBright }
          ];
          for (var yi = 0; yi < yMarks.length; yi++) {
            var ym = yMarks[yi];
            ctx.strokeStyle = ym.col;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(ym.x, tlY + 20);
            ctx.lineTo(ym.x, tlY + 29);
            ctx.stroke();
            drawM(ctx, '$' + ym.lbl + '$', ym.x, tlY + 44, {
              size: 11.2, color: ym.col, align: 'center', weight: 'bold'
            });
          }

          // Bottom audit discipline strip (strictly inside y <= 418)
          var noteA = easeOutCubic(seg(p, 0.250, 0.295));
          if (noteA > 0.01) {
            drawPill(ctx, 88, 368, 604, 34, 'rgba(34,211,238,0.36)', 8, noteA);
            drawM(ctx, '统一基于真实期权平值 IV 与红利复权全收益；$2024$ 起权重与参数永久冻结', 390, 385, {
              size: 11.6, color: C.slate, align: 'center', alpha: noteA
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.340..0.680): 510880 Curve & Four Distinct Regimes
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.342, 0.368));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.658, 0.680));
        var act2A = act2In * act2Out;
        if (act2A > 0.005 && p >= 0.340 && p < 0.682) {
          ctx.save();
          ctx.globalAlpha *= act2A;

          drawM(ctx, '上证红利 ETF（510880）全收益轨迹：完整横跨四大市场周期', 390, 30, {
            size: 13.4, color: C.text, align: 'center', weight: 'bold'
          });

          var cL = 64;
          var cR = 736;
          var cTop = 78;
          var cBot = 266;
          function xOfYr2(yr) {
            return cL + ((yr - 2018.0) / 8.23) * (cR - cL);
          }
          function yOfNav(v) {
            return cBot - ((v - 0.75) / 1.05) * (cBot - cTop);
          }

          var navTicks = [0.8, 1.0, 1.4, 1.8];
          for (var ni = 0; ni < navTicks.length; ni++) {
            var nv = navTicks[ni];
            var ny = yOfNav(nv);
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(cL, ny);
            ctx.lineTo(cR, ny);
            ctx.stroke();
            drawM(ctx, '$' + nv.toFixed(1) + '$', cL - 10, ny, {
              size: 10.4, color: C.muted, align: 'right'
            });
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cL, cTop - 4);
          ctx.lineTo(cL, cBot);
          ctx.lineTo(cR + 6, cBot);
          ctx.stroke();

          for (var yrTick = 2018; yrTick <= 2026; yrTick++) {
            var tx = xOfYr2(yrTick);
            ctx.strokeStyle = yrTick === 2024 ? C.goldBright : C.axis;
            ctx.lineWidth = yrTick === 2024 ? 1.5 : 1.0;
            ctx.beginPath();
            ctx.moveTo(tx, cBot);
            ctx.lineTo(tx, cBot + 5);
            ctx.stroke();
            drawM(ctx, '$' + yrTick + '$', tx, cBot + 17, {
              size: 10.2, color: yrTick >= 2024 ? C.goldBright : C.muted, align: 'center'
            });
          }

          // Vertical regime bands
          var activeRegime = REGIMES[REGIMES.length - 1];
          var activeAlpha = 0;
          for (var ri = 0; ri < REGIMES.length; ri++) {
            var reg = REGIMES[ri];
            var rIn = easeOutCubic(seg(p, reg.pStart, reg.pStart + 0.020));
            if (rIn <= 0.01) continue;

            var isCur = (p >= reg.pStart && p < reg.pEnd);
            if (isCur) {
              activeRegime = reg;
              activeAlpha = rIn * (1 - easeInOutCubic(seg(p, reg.pEnd - 0.010, reg.pEnd)));
            }

            var rx1 = xOfYr2(reg.y0);
            var rx2 = xOfYr2(reg.y1);
            var bandOp = isCur ? 0.24 : 0.09;

            ctx.fillStyle = reg.fill + (bandOp * rIn).toFixed(3) + ')';
            ctx.fillRect(rx1, cTop, rx2 - rx1, cBot - cTop);

            ctx.fillStyle = reg.bright;
            ctx.globalAlpha = act2A * (isCur ? 0.95 : 0.40) * rIn;
            ctx.fillRect(rx1, cTop, rx2 - rx1, isCur ? 3.0 : 1.5);
            ctx.globalAlpha = act2A;
          }

          // Strict OOS dashed gold divider at 2024
          var xOos2 = xOfYr2(2024.0);
          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.5;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(xOos2, cTop);
          ctx.lineTo(xOos2, cBot);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          // Progressive 510880 TR trajectory
          var curveProg = easeOutCubic(seg(p, 0.348, 0.635));
          var maxPts = Math.max(2, Math.floor(TR_CURVE.length * curveProg));

          ctx.save();
          ctx.strokeStyle = C.cyanBright;
          ctx.lineWidth = 2.4;
          ctx.lineJoin = 'round';
          ctx.shadowColor = C.cyan;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          for (var ci = 0; ci < maxPts; ci++) {
            var cx = xOfYr2(TR_CURVE[ci][0]);
            var cy = yOfNav(TR_CURVE[ci][1]);
            if (ci === 0) ctx.moveTo(cx, cy);
            else ctx.lineTo(cx, cy);
          }
          ctx.stroke();
          ctx.restore();

          var leadPt = TR_CURVE[maxPts - 1];
          drawGlowDot(ctx, xOfYr2(leadPt[0]), yOfNav(leadPt[1]), 4.0, C.cyanBright, 0.65);

          // Regime badges drawn AFTER curves
          for (var ri2 = 0; ri2 < REGIMES.length; ri2++) {
            var reg2 = REGIMES[ri2];
            var rIn2 = easeOutCubic(seg(p, reg2.pStart, reg2.pStart + 0.020));
            if (rIn2 <= 0.01) continue;
            var isCur2 = (p >= reg2.pStart && p < reg2.pEnd);
            var rxMid = (xOfYr2(reg2.y0) + xOfYr2(reg2.y1)) * 0.5;
            drawPill(ctx, rxMid - 14, cTop - 24, 28, 20, isCur2 ? reg2.bright : 'rgba(148,163,184,0.35)', 5, rIn2);
            drawM(ctx, reg2.id, rxMid, cTop - 14, {
              size: isCur2 ? 12.2 : 10.8,
              color: reg2.bright,
              align: 'center',
              weight: isCur2 ? 'bold' : 'normal',
              alpha: rIn2 * (isCur2 ? 1.0 : 0.72)
            });
          }

          // Active regime bottom spotlight pill (strictly inside y <= 418)
          if (activeRegime && activeAlpha > 0.01) {
            drawPill(ctx, 56, 316, 668, 86, activeRegime.col, 10, activeAlpha);
            drawM(ctx, activeRegime.heading, 390, 342, {
              size: 13.8, color: activeRegime.bright, align: 'center', weight: 'bold', alpha: activeAlpha
            });
            drawM(ctx, activeRegime.desc, 390, 376, {
              size: 11.8, color: C.slate, align: 'center', alpha: activeAlpha
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.680..1.010): Unified Metrics + Zero-Leakage + QLIKE Bridge
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.682, 0.715));
        if (act3In > 0.005 && p >= 0.680) {
          ctx.save();
          ctx.globalAlpha *= act3In;

          drawM(ctx, '统一实证评估口径与日终零泄漏结算纪律', 390, 42, {
            size: 14.0, color: C.text, align: 'center', weight: 'bold'
          });

          var pillars = [
            { x: 118, sym: 'CAGR',           sub: '年化复合收益率', col: C.cyan,    bright: C.cyanBright,    p0: 0.700 },
            { x: 299, sym: 'MaxDD',          sub: '最大回撤深度',   col: C.crimson, bright: C.crimsonBright, p0: 0.725 },
            { x: 481, sym: 'Sharpe',         sub: '零基准夏普比率', col: C.gold,    bright: C.goldBright,    p0: 0.750 },
            { x: 662, sym: '$95\\%\\,\\mathrm{CVaR}$', sub: '日度极端尾部均值', col: C.violet, bright: C.violetBright, p0: 0.775 }
          ];

          for (var pi = 0; pi < pillars.length; pi++) {
            var pl = pillars[pi];
            var pA = easeOutCubic(seg(p, pl.p0, pl.p0 + 0.042));
            if (pA <= 0.01) continue;

            ctx.save();
            ctx.globalAlpha *= pA;
            ctx.strokeStyle = pl.col;
            ctx.lineWidth = 2.4;
            ctx.shadowColor = pl.col;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.moveTo(pl.x - 54, 98);
            ctx.lineTo(pl.x + 54, 98);
            ctx.stroke();
            ctx.restore();

            drawM(ctx, pl.sym, pl.x, 132, {
              size: 16.2, color: pl.bright, align: 'center', weight: 'bold', alpha: pA
            });
            drawM(ctx, pl.sub, pl.x, 164, {
              size: 11.4, color: C.slate, align: 'center', alpha: pA
            });
          }

          var auditA = easeOutCubic(seg(p, 0.800, 0.848));
          if (auditA > 0.01) {
            drawHairline(ctx, 78, 702, 198, 0.25 * auditA);
            drawPill(ctx, 76, 214, 628, 74, 'rgba(52,211,153,0.48)', 9, auditA);
            drawM(ctx, '日终 $15{:}00$ 先盯市·再展期·后调仓 · 资金守恒误差 $< 10^{-10}$', 390, 238, {
              size: 13.2, color: C.emeraldBright, align: 'center', weight: 'bold', alpha: auditA
            });
            drawM(ctx, '$99.45\\%$ 真实期权报价 · $1{,}995$ 日全样本与 $538$ 日严格样本外共用冻结参数', 390, 266, {
              size: 11.4, color: C.muted, align: 'center', alpha: auditA
            });
          }

          var brA = easeOutCubic(seg(p, 0.865, 0.915));
          if (brA > 0.01) {
            drawHairline(ctx, 130, 650, 308, 0.24 * brA, '167,139,250');

            ctx.save();
            ctx.globalAlpha *= brA;
            var qBloom = ctx.createRadialGradient(390, 372, 6, 390, 372, 140);
            qBloom.addColorStop(0, 'rgba(167,139,250,0.18)');
            qBloom.addColorStop(1, 'rgba(167,139,250,0)');
            ctx.fillStyle = qBloom;
            ctx.beginPath();
            ctx.ellipse(390, 372, 160, 28, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            drawM(ctx, '第一道防线：检验波动率预测是否漏报极端危机', 390, 334, {
              size: 11.6, color: C.slate, align: 'center', alpha: brA
            });
            drawPill(ctx, 124, 354, 532, 42, 'rgba(167,139,250,0.58)', 16, brA);
            drawM(ctx, '进一步：拟似然损失 $\\mathrm{QLIKE}(r) = r - \\ln r - 1$ 与 DM 检验 $\\to$', 390, 375, {
              size: 13.4, color: C.violetBright, align: 'center', weight: 'bold', alpha: brA
            });
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
