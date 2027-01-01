/**
 * Scene 116 (#w-sec13-01b-put-payoff-moneyness): 认沽期权到期折线、在值状态与权利金时间价值
 * Section 1.3 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): European put payoff kink g(S_T) = max(K - S_T, 0) vs net P&L after
 *   option premium P_BS = 0.0790 (K = 3.00), breakeven 2.9210, capped max loss on upside.
 * Act 2 (p = 0.34..0.68): Moneyness comparison at S_t = 3.00 (tau = 30/252, sigma = 0.20):
 *   OTM (K=2.70), ATM (K=3.00), ITM (K=3.30) stacked Intrinsic + Time Value and Gamma peak.
 * Act 3 (p = 0.68..1.01): BS Put price curves P_BS(S_t) across tau = 30d, 10d, 0d showing
 *   Time Value cushion above max(K - S_t, 0) and accelerating Theta decay near expiry.
 *
 * Registers: window.SCENE_STUDIO['w-sec13-01b-put-payoff-moneyness']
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
      text: '欧式看跌期权到期赔付为折线 $g(S_T) = \\max(K - S_T, 0)$；扣除期初支付的期权权利金 $0.0790$ 元后，标的大涨时最大亏损封顶，跌破盈亏平衡点 $2.9210$ 元后提供全额下行兜底。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '现货 $S_t = 3.00$ 元下，期权权利金拆解为内在价值 $\\max(K - S_t, 0)$ 与时间价值之和：虚值 $2.70$ 权利金仅 $0.0050$ 元、实值 $3.30$ 高达 $0.3011$ 元，唯有平值 $3.00$ 占据时间价值与二阶凸性 $\\Gamma_P$ 峰值。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '随着剩余期限 $\\tau$ 从 $30$ 天缩至 $10$ 天再归零，光滑期权定价曲线 $P_{\\text{BS}}(S_t)$ 与内在价值折线之间的时间价值阴影加速融化，这正是临近到期必须换月展期的根源。'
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
    if (a <= 0.01) return;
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

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.48;
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Standard normal CDF approximation (Abramowitz & Stegun)
  function normCDF(x) {
    var sign = x < 0 ? -1 : 1;
    var ax = Math.abs(x) / Math.SQRT2;
    var t = 1 / (1 + 0.3275911 * ax);
    var erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return 0.5 * (1 + sign * erf);
  }

  function bsPut(S, K, tau, rf, sigma) {
    if (tau <= 1e-6) return Math.max(K - S, 0);
    var sSqrtT = sigma * Math.sqrt(tau);
    var d1 = (Math.log(S / K) + (rf + 0.5 * sigma * sigma) * tau) / sSqrtT;
    var d2 = d1 - sSqrtT;
    return K * Math.exp(-rf * tau) * normCDF(-d2) - S * normCDF(-d1);
  }

  root.SCENE_STUDIO['w-sec13-01b-put-payoff-moneyness'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;
    var drawMath = root.drawMath;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        fillRectSafe(ctx, 0, 0, w, h);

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
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        fillRectSafe(ctx, 0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): Put Expiry Payoff Kink & Net P&L
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var c1X0 = 104;
          var c1X1 = 708;
          var c1Y0 = 106;
          var c1Y1 = 322;
          var sMin1 = 2.50;
          var sMax1 = 3.50;
          var pMin1 = -0.15;
          var pMax1 = 0.55;

          function sToX1(S) {
            return c1X0 + ((S - sMin1) / (sMax1 - sMin1)) * (c1X1 - c1X0);
          }
          function pnlToY1(v) {
            return c1Y1 - ((v - pMin1) / (pMax1 - pMin1)) * (c1Y1 - c1Y0);
          }

          var zeroY1 = pnlToY1(0);

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yRef1 = [-0.079, 0.20, 0.40];
          for (var g1 = 0; g1 < yRef1.length; g1++) {
            var gy1 = pnlToY1(yRef1[g1]);
            ctx.beginPath();
            ctx.moveTo(c1X0, gy1);
            ctx.lineTo(c1X1, gy1);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(c1X0, c1Y0);
          ctx.lineTo(c1X0, c1Y1);
          ctx.moveTo(c1X0, zeroY1);
          ctx.lineTo(c1X1, zeroY1);
          ctx.stroke();

          var pDraw1 = easeOutCubic(seg(p, 0.03, 0.21));
          var N1 = 60;
          var maxN1 = Math.max(1, Math.floor(N1 * pDraw1));

          // Gross payoff g(S_T) = max(3.00 - S_T, 0) (dashed blue)
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 2.0;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          for (var k1a = 0; k1a <= maxN1; k1a++) {
            var S1a = lerp(sMin1, sMax1, k1a / N1);
            var g1a = Math.max(3.00 - S1a, 0);
            if (k1a === 0) ctx.moveTo(sToX1(S1a), pnlToY1(g1a));
            else ctx.lineTo(sToX1(S1a), pnlToY1(g1a));
          }
          ctx.stroke();
          setDashSafe(ctx, []);

          // Net payoff g(S_T) - 0.0790 (solid emerald/crimson)
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          for (var k1b = 0; k1b <= maxN1; k1b++) {
            var S1b = lerp(sMin1, sMax1, k1b / N1);
            var n1b = Math.max(3.00 - S1b, 0) - 0.0790;
            if (k1b === 0) ctx.moveTo(sToX1(S1b), pnlToY1(n1b));
            else ctx.lineTo(sToX1(S1b), pnlToY1(n1b));
          }
          ctx.stroke();

          // Key markers: K=3.00, Breakeven=2.9210
          var xK1 = sToX1(3.00);
          var xBE1 = sToX1(2.9210);
          drawGlowDot(ctx, xK1, zeroY1, 4.2, C.goldBright, 0.65);
          if (pDraw1 > 0.45) {
            drawGlowDot(ctx, xBE1, zeroY1, 4.2, C.emeraldBright, 0.7);
            drawPill(ctx, xBE1 - 118, zeroY1 + 10, 112, 22, 'rgba(52,211,153,0.48)', act1A);
            drawMath(ctx, '盈亏平衡 $2.9210$', xBE1 - 62, zeroY1 + 21, {
              size: 10.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }

          drawMath(ctx, '$K = 3.00$', xK1, c1Y1 + 16, {
            size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$2.50$', c1X0, c1Y1 + 16, {
            size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$3.50$', c1X1, c1Y1 + 16, {
            size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$-0.0790$', c1X0 - 8, pnlToY1(-0.0790), {
            size: 10.6, color: C.crimsonBright, align: 'right', baseline: 'middle'
          });
          drawMath(ctx, '$+0.40$', c1X0 - 8, pnlToY1(0.40), {
            size: 10.6, color: C.emeraldBright, align: 'right', baseline: 'middle'
          });

          if (pDraw1 > 0.8) {
            drawMath(ctx, '最大亏损封顶 $-0.0790$ 元', sToX1(3.26), pnlToY1(-0.0790) - 16, {
              size: 11.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }

          // Opaque Pills drawn LAST
          drawPill(ctx, 84, 38, 624, 42, 'rgba(52,211,153,0.48)', act1A);
          drawMath(ctx, '到期赔付 $g(S_T)=\\max(K - S_T, 0)$（虚线）与扣除期权权利金净损益（实线）', 396, 59, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 84, 366, 624, 40, 'rgba(247,183,49,0.52)', act1A);
          drawMath(ctx, '大涨时损失严格封顶于期权权利金 $0.0790$ 元，跌破 $K$ 后按斜率 $-1$ 线性兜底', 396, 386, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): Moneyness (OTM / ATM / ITM) & Gamma Peak
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.34, 0.395));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var cols = [
            { label: '虚值 OTM ($K=2.70$)', intr: 0.0000, time: 0.0050, total: 0.0050, gamma: 0.5394, x: 144 },
            { label: '平值 ATM ($K=3.00$)', intr: 0.0000, time: 0.0790, total: 0.0790, gamma: 1.9225, x: 344 },
            { label: '实值 ITM ($K=3.30$)', intr: 0.3000, time: 0.0011, total: 0.3011, gamma: 0.8147, x: 544 }
          ];
          var baseY2 = 332;
          var barW2 = 96;
          var pxPerYuan = 680; // 0.3011 -> ~205 px

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(86, 102);
          ctx.lineTo(86, baseY2);
          ctx.lineTo(702, baseY2);
          ctx.stroke();

          var pB2 = easeOutCubic(seg(p, 0.37, 0.55));
          for (var ci = 0; ci < cols.length; ci++) {
            var item = cols[ci];
            var hIntr = item.intr * pxPerYuan * pB2;
            var hTime = item.time * pxPerYuan * pB2;

            // Intrinsic bar (blue)
            if (hIntr > 0.5) {
              ctx.fillStyle = 'rgba(96,165,250,0.70)';
              fillRectSafe(ctx, item.x, baseY2 - hIntr, barW2, hIntr);
              ctx.strokeStyle = C.blueBright;
              ctx.lineWidth = 1.4;
              strokeRectSafe(ctx, item.x, baseY2 - hIntr, barW2, hIntr);
            }

            // Time value bar (gold)
            var tvDrawH = Math.max(hTime, item.time > 0.002 ? 4 * pB2 : 2 * pB2);
            ctx.fillStyle = 'rgba(247,183,49,0.85)';
            fillRectSafe(ctx, item.x, baseY2 - hIntr - tvDrawH, barW2, tvDrawH);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.4;
            strokeRectSafe(ctx, item.x, baseY2 - hIntr - tvDrawH, barW2, tvDrawH);

            if (pB2 > 0.65) {
              drawMath(ctx, '$' + item.total.toFixed(4) + '$ 元', item.x + barW2 * 0.5, baseY2 - hIntr - tvDrawH - 28, {
                size: 11.4, color: ci === 1 ? C.emeraldBright : C.ivory, align: 'center', baseline: 'middle'
              });
              drawMath(ctx, '$\\Gamma_P=' + item.gamma.toFixed(2) + '$', item.x + barW2 * 0.5, baseY2 - hIntr - tvDrawH - 12, {
                size: 10.6, color: ci === 1 ? C.goldBright : C.slate, align: 'center', baseline: 'middle'
              });
            }

            drawMath(ctx, item.label, item.x + barW2 * 0.5, baseY2 + 16, {
              size: 10.8, color: ci === 1 ? C.goldBright : C.text, align: 'center', baseline: 'middle'
            });
          }

          // Opaque Pills drawn LAST
          drawPill(ctx, 84, 38, 624, 42, 'rgba(247,183,49,0.52)', act2A);
          drawMath(ctx, '现价 $S_t=3.00$ 下三档在值状态：期权权利金 $=$ 内在价值 $+$ 时间价值', 396, 59, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 84, 366, 624, 40, 'rgba(52,211,153,0.52)', act2A);
          drawMath(ctx, '平值 ATM 仅占 $2.63\\%$ 权利金，却拥有最大时间价值与凸性峰值 $\\Gamma_P = 1.92\\ \\text{元}^{-1}$', 396, 386, {
            size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): BS Put Curves & Accelerating Theta Decay
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.68, 0.74));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var c3X0 = 104;
          var c3X1 = 708;
          var c3Y0 = 104;
          var c3Y1 = 324;
          var sMin3 = 2.60;
          var sMax3 = 3.40;
          var vMax3 = 0.44;

          function sToX3(S) {
            return c3X0 + ((S - sMin3) / (sMax3 - sMin3)) * (c3X1 - c3X0);
          }
          function valToY3(v) {
            return c3Y1 - (v / vMax3) * (c3Y1 - c3Y0);
          }

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yRefs3 = [0.10, 0.20, 0.30, 0.40];
          for (var yr3 = 0; yr3 < yRefs3.length; yr3++) {
            var gy3 = valToY3(yRefs3[yr3]);
            ctx.beginPath();
            ctx.moveTo(c3X0, gy3);
            ctx.lineTo(c3X1, gy3);
            ctx.stroke();
            drawMath(ctx, yRefs3[yr3].toFixed(2), c3X0 - 8, gy3, {
              size: 10.6, color: C.slate, align: 'right', baseline: 'middle'
            });
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(c3X0, c3Y0);
          ctx.lineTo(c3X0, c3Y1);
          ctx.lineTo(c3X1, c3Y1);
          ctx.stroke();

          var pDraw3 = easeOutCubic(seg(p, 0.71, 0.88));
          var N3 = 64;
          var maxN3 = Math.max(1, Math.floor(N3 * pDraw3));

          // Shaded Time Value cushion between tau=30d and intrinsic max(3.00 - S, 0)
          if (pDraw3 > 0.25) {
            ctx.save();
            ctx.globalAlpha = act3In * 0.18;
            ctx.fillStyle = C.gold;
            ctx.beginPath();
            for (var ka = 0; ka <= maxN3; ka++) {
              var Sa = lerp(sMin3, sMax3, ka / N3);
              var ya = valToY3(bsPut(Sa, 3.00, 30 / 252, 0.02, 0.20));
              if (ka === 0) ctx.moveTo(sToX3(Sa), ya);
              else ctx.lineTo(sToX3(Sa), ya);
            }
            for (var kb = maxN3; kb >= 0; kb--) {
              var Sb = lerp(sMin3, sMax3, kb / N3);
              var yb = valToY3(Math.max(3.00 - Sb, 0));
              ctx.lineTo(sToX3(Sb), yb);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Intrinsic kink (tau = 0)
          ctx.strokeStyle = C.slate;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          for (var k0 = 0; k0 <= maxN3; k0++) {
            var S0 = lerp(sMin3, sMax3, k0 / N3);
            var y0 = valToY3(Math.max(3.00 - S0, 0));
            if (k0 === 0) ctx.moveTo(sToX3(S0), y0);
            else ctx.lineTo(sToX3(S0), y0);
          }
          ctx.stroke();
          setDashSafe(ctx, []);

          // tau = 10d curve
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          for (var k10 = 0; k10 <= maxN3; k10++) {
            var S10 = lerp(sMin3, sMax3, k10 / N3);
            var y10 = valToY3(bsPut(S10, 3.00, 10 / 252, 0.02, 0.20));
            if (k10 === 0) ctx.moveTo(sToX3(S10), y10);
            else ctx.lineTo(sToX3(S10), y10);
          }
          ctx.stroke();

          // tau = 30d curve
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var k30 = 0; k30 <= maxN3; k30++) {
            var S30 = lerp(sMin3, sMax3, k30 / N3);
            var y30 = valToY3(bsPut(S30, 3.00, 30 / 252, 0.02, 0.20));
            if (k30 === 0) ctx.moveTo(sToX3(S30), y30);
            else ctx.lineTo(sToX3(S30), y30);
          }
          ctx.stroke();

          var xATM = sToX3(3.00);
          drawGlowDot(ctx, xATM, valToY3(bsPut(3.00, 3.00, 30 / 252, 0.02, 0.20)), 4.0, C.goldBright, 0.65);
          drawGlowDot(ctx, xATM, valToY3(bsPut(3.00, 3.00, 10 / 252, 0.02, 0.20)), 3.6, C.blueBright, 0.55);

          if (pDraw3 > 0.7) {
            var callouts3 = [
              {
                text: '$\\tau = 30$ 日',
                ax: sToX3(3.04),
                ay: valToY3(bsPut(3.04, 3.00, 30 / 252, 0.02, 0.20)),
                bx: 486, by: 186, bw: 88, bh: 24,
                col: C.goldBright, border: 'rgba(247,183,49,0.55)'
              },
              {
                text: '$\\tau = 10$ 日',
                ax: sToX3(3.08),
                ay: valToY3(bsPut(3.08, 3.00, 10 / 252, 0.02, 0.20)),
                bx: 528, by: 228, bw: 88, bh: 24,
                col: C.blueBright, border: 'rgba(96,165,250,0.55)'
              },
              {
                text: '到期折线 $\\tau = 0$',
                ax: sToX3(3.18),
                ay: valToY3(0),
                bx: 576, by: 268, bw: 118, bh: 24,
                col: C.slate, border: 'rgba(148,163,184,0.55)'
              }
            ];
            for (var ci3 = 0; ci3 < callouts3.length; ci3++) {
              var c3 = callouts3[ci3];
              ctx.save();
              ctx.strokeStyle = c3.col;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(c3.ax, c3.ay);
              ctx.lineTo(c3.bx, c3.by + c3.bh * 0.5);
              ctx.stroke();
              ctx.fillStyle = c3.col;
              ctx.beginPath();
              ctx.arc(c3.ax, c3.ay, 2.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              drawPill(ctx, c3.bx, c3.by, c3.bw, c3.bh, c3.border, act3In);
              drawMath(ctx, c3.text, c3.bx + c3.bw * 0.5, c3.by + c3.bh * 0.5, {
                size: 10.8, color: c3.col, align: 'center', baseline: 'middle'
              });
            }
          }

          drawMath(ctx, '$S_t = 2.60$', c3X0, c3Y1 + 16, {
            size: 10.8, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$K = 3.00$', xATM, c3Y1 + 16, {
            size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$S_t = 3.40$', c3X1, c3Y1 + 16, {
            size: 10.8, color: C.slate, align: 'center', baseline: 'middle'
          });

          // Opaque Pills drawn LAST
          drawPill(ctx, 84, 38, 624, 42, 'rgba(247,183,49,0.52)', act3In);
          drawMath(ctx, '期权定价曲线 $P_{\\text{BS}}(S_t)$ 与内在价值之间的阴影带即为时间价值', 396, 59, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 84, 366, 624, 40, 'rgba(251,113,133,0.52)', act3In);
          drawMath(ctx, '平值时间价值衰减速度正比于 $1/\\sqrt{\\tau}$，临近到期加速塌缩故须 $T-5$ 换月', 396, 386, {
            size: 11.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
