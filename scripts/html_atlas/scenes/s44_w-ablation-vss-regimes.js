/**
 * Scene 44 (#w-ablation-vss-regimes) — 渐进式消融阶梯与四大市场周期
 * Section 5.3.1, 5.3.2 & 5.3.5 — 3-Act, 24.0s Gold Standard Quantitative Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 5-step progressive ablation Sharpe ladder
 *                           (50ETF 0.1962 -> 510880 0.4124 -> EV 0.4124 -> Single DRO 0.4609
 *                           -> 2-Period DRO+Hyst 0.6137, dashed OOS 0.8867 crown).
 * Act 2 (p = 0.340..0.680): Full-stage 4 Market Regimes comparison
 *                           (2018 熊市, 2020 疫情, 21-23 结构, 24-26 慢牛) cumulative return & MaxDD.
 * Act 3 (p = 0.680..1.010): 2020 Pandemic Climax spotlight — MaxDD physically compresses
 *                           -17.13% -> -9.38% with +13.47% return & VSS = +0.63% (0/1,995 violations).
 *
 * Registers: window.SCENE_STUDIO['w-ablation-vss-regimes']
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
    spot: '#f7b731',
    spotBright: '#fde68a',
    fut: '#38bdf8',
    futBright: '#7dd3fc',
    model: '#f8fafc',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    up: '#ef5350',
    down: '#26a69a',
    slate: '#94a3b8',
    muted: '#64748b',
    text: '#e2e8f0',
    grid: 'rgba(148,163,184,0.085)',
    axis: 'rgba(148,163,184,0.42)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '渐进式消融实验逐层剥离模块贡献：全样本 $1{,}995$ 日夏普比率由 $50\\text{ETF}$ 宽基的 $0.1962$ 升至 $510880$ 无对冲基准的 $0.4124$（确定性均值解 $\\text{EV}$ 退化为零仓 $0.4124$），引入单步 DRO 升至 $0.4609$，叠加两期前瞻与滞回带跃升至 $0.6137$（严格样本外 $0.8867$）。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '横向对照近八年四大市场周期可见：策略在 $2018$ 年单边熊市缓冲下行（$-11.41\\%$ 对比 $-15.24\\%$），在 $2020$ 年疫情冲击录得 $+13.47\\%$ 收益，而在 $21\\text{–}23$ 结构行情（$+11.26\\%$）与 $24\\text{–}26$ 样本外慢牛（$+31.32\\%$）中低频休眠、守住复利。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '聚焦 $2020$ 年疫情极端冲击切片：两期随机规划将最大回撤由无对冲基准的 $-17.13\\%$ 压缩至 $-9.38\\%$，兑现尾部随机解价值 $\\text{VSS} = +0.63\\%$；全样本 $1{,}995$ 日严格满足 Birge–Louveaux 不等式 $\\text{WS} \\le \\text{RP} \\le \\text{EEV}$（$0$ 次违约）。'
    }
  ];

  // Exact §5.3.2 5-step ablation ladder
  var ABLATION_STEPS = [
    { tag: '50ETF 宽基', sub: '+1.94%', sr: 0.1962, prevSr: 0.0000, col: '#64748b', a: 0.00, b: 0.055 },
    { tag: '510880 基准', sub: '+5.74%', sr: 0.4124, prevSr: 0.1962, col: C.spot,    a: 0.055, b: 0.110 },
    { tag: '确定性 EV',   sub: '退化零仓', sr: 0.4124, prevSr: 0.4124, col: '#94a3b8', a: 0.110, b: 0.160 },
    { tag: '单步 DRO',    sub: 'DD -19.4%', sr: 0.4609, prevSr: 0.4124, col: C.fut,   a: 0.160, b: 0.215 },
    { tag: '两期+滞回',   sub: '+8.73%', sr: 0.6137, prevSr: 0.4609, col: C.model,   a: 0.215, b: 0.275 }
  ];

  // Verified 4-Regime cumulative returns & max drawdowns
  var REGIMES = [
    { year: '2018', tag: '熊市', sRet: -15.24, sDd: -23.63, mRet: -11.41, mDd: -20.31, a: 0.37, b: 0.43 },
    { year: '2020', tag: '疫情', sRet:   0.42, sDd: -17.13, mRet:  13.47, mDd:  -9.38, a: 0.44, b: 0.50 },
    { year: '21-23', tag: '结构', sRet: 10.04, sDd: -11.10, mRet:  11.26, mDd: -11.10, a: 0.51, b: 0.57 },
    { year: '24-26', tag: '慢牛', sRet: 28.07, sDd: -13.61, mRet:  31.32, mDd: -13.61, a: 0.58, b: 0.64 }
  ];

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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    var plain = String(expr).replace(/[$\\{}]/g, '');
    drawTag(ctx, plain, x, y, o);
    return { width: plain.length * ((o.size || 11) * 0.58), height: (o.size || 11) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts || {});
    }
    var o = opts || {};
    var plain = String(expr).replace(/[$\\{}]/g, '');
    return { width: plain.length * ((o.size || 11) * 0.58), height: (o.size || 11) * 1.2 };
  }

  function drawPillBox(ctx, x, y, w, h, fill, stroke, radius, lw) {
    var r = Math.min(radius || 6, w * 0.5, h * 0.5);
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
      ctx.lineWidth = lw || 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawOpaquePill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 11;
    var padX = o.padX != null ? o.padX : 8;
    var padY = o.padY != null ? o.padY : 4;
    var align = o.align || 'center';
    var m = measureMathSafe(ctx, expr, { size: sz, weight: o.weight || 'bold' });
    var pw = m.width + padX * 2;
    var ph = Math.max(m.height, sz) + padY * 2;
    var px = align === 'center' ? x - pw * 0.5 : (align === 'right' ? x - pw : x);
    var py = y - ph * 0.5;
    drawPillBox(ctx, px, py, pw, ph, o.fill || C.pillBg, o.stroke || 'rgba(148,163,184,0.45)', o.radius || 6, o.lw || 1.2);
    drawMathSafe(ctx, expr, px + pw * 0.5, y, {
      size: sz, color: o.color || C.ivory, weight: o.weight || 'bold', align: 'center', baseline: 'middle'
    });
    return { x: px, y: py, w: pw, h: ph };
  }

  root.SCENE_STUDIO['w-ablation-vss-regimes'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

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

        var bgGrad = ctx.createRadialGradient(390, 220, 40, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        var act1Alpha = 1 - easeInOutCubic(seg(p, 0.335, 0.375));
        var act2Alpha = easeOutCubic(seg(p, 0.355, 0.405));

        // =====================================================================
        // ACT 1 (0.000..0.340): Full-Stage 5-Step Progressive Ablation Ladder
        // =====================================================================
        if (act1Alpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1Alpha;

          var x0 = 86;
          var y0 = 72;
          var rw = 620;
          var rh = 276;
          var baseY = y0 + rh;
          var maxSR = 0.96;

          drawTag(ctx, '① 渐进式消融实验 · 全样本 1,995 日夏普比率阶梯', x0, 34, {
            size: 13.0, color: C.spotBright, align: 'left', weight: '700'
          });

          // Horizontal gridlines & Y ticks
          [0.0, 0.3, 0.6, 0.9].forEach(function (sv) {
            var ty = baseY - (sv / maxSR) * rh;
            ctx.strokeStyle = sv === 0 ? C.axis : C.grid;
            ctx.lineWidth = sv === 0 ? 1.3 : 1.0;
            ctx.beginPath();
            ctx.moveTo(x0, ty); ctx.lineTo(x0 + rw, ty);
            ctx.stroke();
            drawMathSafe(ctx, '$' + sv.toFixed(1) + '$', x0 - 10, ty, {
              size: 10.5, color: sv === 0 ? C.slate : C.muted, align: 'right', baseline: 'middle'
            });
          });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, baseY); ctx.stroke();
          drawMathSafe(ctx, '$\\text{SR}$', x0 - 8, y0 - 16, {
            size: 11.2, color: C.text, align: 'right', baseline: 'middle', weight: 'bold'
          });

          var slotW = rw / ABLATION_STEPS.length;
          var barW = 68;
          var deferredPills = [];

          for (var i = 0; i < ABLATION_STEPS.length; i++) {
            var stp = ABLATION_STEPS[i];
            var cx = x0 + (i + 0.5) * slotW;
            var bx = cx - barW * 0.5;
            var pRise = easeOutCubic(seg(p, stp.a, stp.b));
            if (i === 0 && pRise < 0.12) pRise = 0.12;

            drawTag(ctx, stp.tag, cx, baseY + 18, {
              size: 11.2, color: pRise > 0.05 ? (i === 4 ? C.ivory : stp.col) : C.muted,
              weight: i === 4 ? '700' : '600'
            });
            drawTag(ctx, stp.sub, cx, baseY + 34, {
              size: 9.4, mono: true, color: C.muted
            });

            if (p < stp.a && i > 0) continue;

            var totalH = (stp.sr / maxSR) * rh * pRise;
            var topY = baseY - totalH;
            var prevH = (stp.prevSr / maxSR) * rh;

            // Step guide hairline from previous bar
            if (i > 0 && pRise > 0.25) {
              var prevRight = x0 + (i - 0.5) * slotW + barW * 0.5;
              var prevY = baseY - prevH;
              ctx.save();
              setDashSafe(ctx, [4, 3]);
              ctx.strokeStyle = 'rgba(148,163,184,0.34)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(prevRight, prevY); ctx.lineTo(bx, prevY);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();
            }

            // Inherited base vs incremental lift
            var baseDrawH = i === 0 ? totalH : Math.min(totalH, prevH);
            var liftDrawH = Math.max(0, totalH - baseDrawH);

            if (baseDrawH > 0.5) {
              ctx.fillStyle = i === 0 ? 'rgba(100,116,139,0.72)'
                : (i === 1 ? 'rgba(247,183,49,0.35)'
                : (i === 2 ? 'rgba(148,163,184,0.52)'
                : (i === 3 ? 'rgba(56,189,248,0.36)' : 'rgba(248,250,252,0.42)')));
              ctx.fillRect(bx, baseY - baseDrawH, barW, baseDrawH);
            }
            if (liftDrawH > 0.5) {
              ctx.fillStyle = stp.col;
              ctx.fillRect(bx, topY, barW, liftDrawH);
              ctx.strokeStyle = C.bg;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(bx, baseY - baseDrawH); ctx.lineTo(bx + barW, baseY - baseDrawH);
              ctx.stroke();
            }

            // Border around final champion bar
            if (i === 4 && pRise > 0.6) {
              ctx.strokeStyle = C.spotBright;
              ctx.lineWidth = 1.4;
              ctx.strokeRect(bx, topY, barW, totalH);
            }

            // Dashed OOS 0.8867 crown atop Stage 4
            var pOos = i === 4 ? easeOutCubic(seg(p, 0.265, 0.315)) : 0;
            if (i === 4 && pOos > 0.02) {
              var oosY = baseY - (0.8867 / maxSR) * rh;
              var curOosY = lerp(topY, oosY, pOos);
              var capH = Math.max(0, topY - curOosY);
              ctx.fillStyle = 'rgba(247,183,49,0.16)';
              ctx.fillRect(bx, curOosY, barW, capH);
              ctx.save();
              setDashSafe(ctx, [5, 4]);
              ctx.strokeStyle = C.spot;
              ctx.lineWidth = 1.6;
              ctx.strokeRect(bx, curOosY, barW, capH);
              setDashSafe(ctx, []);
              ctx.restore();

              if (pOos > 0.72) {
                deferredPills.push({
                  expr: '$\\text{OOS}\\;0.8867$',
                  x: cx,
                  y: oosY - 18,
                  color: C.spotBright,
                  stroke: 'rgba(247,183,49,0.80)',
                  size: 11.0,
                  alpha: seg(pOos, 0.72, 1.0)
                });
              }
            }

            if (pRise > 0.75) {
              deferredPills.push({
                expr: '$' + stp.sr.toFixed(4) + '$',
                x: cx,
                y: i === 4 ? (topY + 22) : (topY - 16),
                color: i === 4 ? C.ivory : stp.col,
                stroke: i === 4 ? 'rgba(247,183,49,0.75)' : 'rgba(148,163,184,0.42)',
                size: i === 4 ? 11.2 : 10.6,
                alpha: seg(pRise, 0.75, 1.0)
              });
            }
          }

          // DRAWN LAST: All Act 1 opaque numeric pills + bottom summary pill
          for (var di = 0; di < deferredPills.length; di++) {
            var dp = deferredPills[di];
            ctx.save();
            ctx.globalAlpha = act1Alpha * dp.alpha;
            drawOpaquePill(ctx, dp.expr, dp.x, dp.y, {
              size: dp.size, color: dp.color, stroke: dp.stroke, padX: 7, padY: 3
            });
            ctx.restore();
          }

          if (p > 0.24) {
            var sumA = easeOutCubic(seg(p, 0.24, 0.30));
            ctx.save();
            ctx.globalAlpha = act1Alpha * sumA;
            drawOpaquePill(ctx, '消融阶梯: $0.1962 \\to 0.4124 \\to 0.4609 \\to 0.6137$（$\\text{OOS}\\;0.8867$）', 390, 404, {
              size: 11.0, color: C.spotBright, stroke: 'rgba(247,183,49,0.70)', padX: 11, padY: 4.5
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACTS 2 & 3 (0.355..1.000): Full-Stage 4 Market Regimes + 2020 Climax
        // =====================================================================
        if (act2Alpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2Alpha;

          var rx0 = 84;
          var rw2 = 640;
          var gw = rw2 / 4;
          var rZero = 248;
          var scaleR = 3.60; // px per 1% (ceiling +40% at y=104, floor -30% at y=356)

          var isClimax = p >= 0.68;
          var pShrinkDd = easeInOutCubic(seg(p, 0.72, 0.85));
          var pClimaxBadge = easeOutCubic(seg(p, 0.82, 0.91));

          // Y gridlines (-30% .. +40%)
          [-30, -15, 0, 15, 30, 40].forEach(function (rv) {
            var ry = rZero - rv * scaleR;
            ctx.strokeStyle = rv === 0 ? C.axis : C.grid;
            ctx.lineWidth = rv === 0 ? 1.3 : 1.0;
            ctx.beginPath(); ctx.moveTo(rx0, ry); ctx.lineTo(rx0 + rw2, ry); ctx.stroke();
            drawMathSafe(ctx, '$' + (rv > 0 ? '+' : '') + rv + '\\%$', rx0 - 10, ry, {
              size: 10.0, color: rv === 0 ? C.slate : C.muted, align: 'right', baseline: 'middle'
            });
          });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(rx0, rZero - 40 * scaleR);
          ctx.lineTo(rx0, rZero + 30 * scaleR);
          ctx.stroke();

          drawTag(ctx, '+累计收益', rx0 - 10, rZero - 40 * scaleR - 14, { size: 9.8, color: C.slate, align: 'right', weight: '700' });
          drawTag(ctx, '-最大回撤', rx0 - 10, rZero + 30 * scaleR + 14, { size: 9.8, color: C.down, align: 'right', weight: '700' });

          // Compact inline legend shifted left into open middle whitespace (clear of 2020 spotlight & +31.32% pill)
          ctx.fillStyle = C.spot; ctx.fillRect(406, 65, 10, 10);
          drawTag(ctx, '510880 基准', 420, 70, { size: 10.2, color: C.spotBright, align: 'left' });
          ctx.fillStyle = C.model; ctx.fillRect(504, 65, 10, 10);
          drawTag(ctx, '两期 DRO+滞回', 518, 70, { size: 10.2, color: C.ivory, align: 'left', weight: '700' });

          var deferredRegimePills = [];

          for (var r = 0; r < REGIMES.length; r++) {
            var rg = REGIMES[r];
            var colC = rx0 + (r + 0.5) * gw;
            var isCovid = (r === 1);
            var pCol = easeOutCubic(seg(p, rg.a, rg.b));
            var colDim = isClimax ? (isCovid ? 1.0 : 0.42) : 1.0;

            // Regime bottom label
            drawTag(ctx, rg.year + ' ' + rg.tag, colC, 398, {
              size: 11.4,
              color: (isCovid && isClimax) ? C.spotBright : (colDim < 0.8 ? C.slate : C.ivory),
              weight: (isCovid && isClimax) ? '700' : '600'
            });

            if (p < rg.a) continue;

            var bW = 30;
            var bGap = 12;
            var sX = colC - bW - bGap * 0.5;
            var mX = colC + bGap * 0.5;

            ctx.save();
            ctx.globalAlpha = act2Alpha * pCol * colDim;

            // Golden spotlight aura on 2020 in Act 3
            if (isCovid && isClimax) {
              var auraA = 0.085 * easeOutCubic(seg(p, 0.69, 0.77));
              ctx.fillStyle = 'rgba(247,183,49,' + auraA.toFixed(3) + ')';
              ctx.fillRect(colC - gw * 0.46, 96, gw * 0.92, 286);
            }

            // 1) Drawdown sleeves below 0% axis
            var sDdH = Math.abs(rg.sDd) * scaleR * pCol;
            var animMDd = (isCovid && isClimax)
              ? lerp(Math.abs(rg.sDd), Math.abs(rg.mDd), pShrinkDd)
              : (isCovid ? Math.abs(rg.sDd) : Math.abs(rg.mDd));
            var mDdH = animMDd * scaleR * pCol;

            ctx.fillStyle = 'rgba(38,166,154,0.24)';
            ctx.fillRect(sX, rZero, bW, sDdH);

            if (isCovid && isClimax && pShrinkDd > 0.02) {
              ctx.save();
              setDashSafe(ctx, [4, 3]);
              ctx.strokeStyle = 'rgba(38,166,154,0.52)';
              ctx.lineWidth = 1.2;
              ctx.strokeRect(mX, rZero, bW, Math.abs(rg.sDd) * scaleR);
              setDashSafe(ctx, []);
              ctx.restore();
            }

            ctx.fillStyle = 'rgba(38,166,154,0.68)';
            ctx.fillRect(mX, rZero, bW, mDdH);

            // 2) Cumulative return bars
            var sRetH = Math.abs(rg.sRet) * scaleR * pCol;
            var mRetH = Math.abs(rg.mRet) * scaleR * pCol;

            if (rg.sRet >= 0) {
              ctx.fillStyle = C.spot;
              ctx.fillRect(sX, rZero - Math.max(2, sRetH), bW, Math.max(2, sRetH));
            } else {
              // 2018 negative return inset cleanly inside drawdown sleeve
              ctx.fillStyle = 'rgba(247,183,49,0.88)';
              ctx.fillRect(sX + 5, rZero, bW - 10, sRetH);
            }

            if (rg.mRet >= 0) {
              ctx.fillStyle = C.model;
              ctx.fillRect(mX, rZero - mRetH, bW, mRetH);
            } else {
              ctx.fillStyle = C.model;
              ctx.fillRect(mX + 5, rZero, bW - 10, mRetH);
            }

            // 2020 Climax upward compression arrow & impact flash
            if (isCovid && isClimax && pShrinkDd > 0.08) {
              var fullBotY = rZero + Math.abs(rg.sDd) * scaleR;
              var curBotY = rZero + mDdH;
              var arrowX = mX + bW + 10;
              if (fullBotY - curBotY > 8) {
                ctx.strokeStyle = C.spot;
                ctx.fillStyle = C.spot;
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(arrowX, fullBotY - 2);
                ctx.lineTo(arrowX, curBotY + 5);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(arrowX, curBotY);
                ctx.lineTo(arrowX - 4.5, curBotY + 7);
                ctx.lineTo(arrowX + 4.5, curBotY + 7);
                ctx.closePath();
                ctx.fill();
              }
              if (typeof root.drawImpactFlash === 'function') {
                var flP = seg(p, 0.82, 0.90);
                if (flP > 0 && flP < 1) {
                  root.drawImpactFlash(ctx, mX + bW * 0.5, curBotY, 24, flP, { color: C.spot, sparks: 7 });
                }
              }
              if (pClimaxBadge > 0.05) {
                deferredRegimePills.push({
                  expr: '$-9.38\\%$ 减半',
                  x: arrowX + 10,
                  y: curBotY + 4,
                  align: 'left',
                  color: C.emeraldBright,
                  stroke: 'rgba(52,211,153,0.75)',
                  size: 10.6,
                  alpha: pClimaxBadge
                });
              }
            }

            ctx.restore();

            // Queue clean non-overlapping return pills for each completed regime
            if (pCol > 0.82) {
              var lblAlpha = seg(pCol, 0.82, 1.0) * (isClimax && !isCovid ? 0.52 : 1.0);
              if (rg.mRet >= 0) {
                deferredRegimePills.push({
                  expr: '$+' + rg.mRet.toFixed(2) + '\\%$',
                  x: mX + bW * 0.5,
                  y: rZero - mRetH - 18,
                  align: 'center',
                  color: (isCovid && isClimax) ? C.spotBright : C.ivory,
                  stroke: (isCovid && isClimax) ? 'rgba(247,183,49,0.85)' : 'rgba(148,163,184,0.45)',
                  size: (isCovid && isClimax) ? 11.6 : 10.4,
                  alpha: lblAlpha
                });
              } else {
                // 2018 negative return pill placed cleanly ABOVE 0% axis (zero collision with downward bars!)
                deferredRegimePills.push({
                  expr: '$' + rg.mRet.toFixed(2) + '\\%$',
                  x: mX + bW * 0.5,
                  y: rZero - 22,
                  align: 'center',
                  color: C.ivory,
                  stroke: 'rgba(148,163,184,0.50)',
                  size: 10.4,
                  alpha: lblAlpha
                });
              }
            }
          }

          // DRAWN LAST: Top anchor pill, VSS climax pill, and all regime value pills
          drawOpaquePill(ctx, '全样本 $\\text{SR}\\;0.6137$ · $\\text{OOS}\\;0.8867$', 34, 34, {
            align: 'left', size: 10.8, color: C.spotBright, stroke: 'rgba(247,183,49,0.68)', padX: 10, padY: 4.5
          });

          if (isClimax && pClimaxBadge > 0.02) {
            ctx.save();
            ctx.globalAlpha = act2Alpha * pClimaxBadge;
            drawOpaquePill(ctx, '2020 尾部价值 $\\text{VSS} = +0.63\\%$ · 全样本 $0 / 1{,}995$ 违约', 704, 34, {
              align: 'right', size: 10.8, color: C.emeraldBright, stroke: 'rgba(52,211,153,0.78)', padX: 10, padY: 4.5
            });
            ctx.restore();
          }

          for (var rp = 0; rp < deferredRegimePills.length; rp++) {
            var dp2 = deferredRegimePills[rp];
            ctx.save();
            ctx.globalAlpha = act2Alpha * dp2.alpha;
            drawOpaquePill(ctx, dp2.expr, dp2.x, dp2.y, {
              align: dp2.align, size: dp2.size, color: dp2.color, stroke: dp2.stroke, padX: 7, padY: 3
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
