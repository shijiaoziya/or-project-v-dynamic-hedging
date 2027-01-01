/**
 * Scene 115 (#w-sec12-01b-futures-mtm-carry): 股指期货逐日盯市（MTM）与基差持有成本拆解
 * Section 1.2 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 100M portfolio shorting 20M futures notional (12% initial margin = 2.4M)
 *   across 3 trading days (+2.0%, -3.0%, -1.5%): daily MTM cash settlement (-400k, +612k, +296.82k)
 *   and 30% total margin ceiling.
 * Act 2 (p = 0.34..0.68): Cost-of-carry no-arbitrage pricing F_t = S_t * exp((r_f - q) * tau_t),
 *   decomposing financing rate +r_f vs expected dividend yield -q and convergence to S_T.
 * Act 3 (p = 0.68..1.01): Market basis B_t = S_t - F_t^{mkt} and A-share backwardation bleed:
 *   even with spot flat at 3.00, discounted futures at 2.97 must converge to 3.00 (-1.00% loss).
 *
 * Registers: window.SCENE_STUDIO['w-sec12-01b-futures-mtm-carry']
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
      text: '$1$ 亿元账户做空 $2{,}000$ 万元期货名义本金、冻结 $12\\%$ 保证金 $240$ 万元；连续三日 $+2.0\\%$、$-3.0\\%$、$-1.5\\%$ 触发实时盯市划转 $-40$ 万、$+61.2$ 万与 $+29.68$ 万元，累计净盈利 $+50.88$ 万元。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '无套利持有成本公式 $F_t = S_t e^{(r_f - q)\\tau_t}$ 中，无风险利率 $r_f$ 抬升理论期货价、预期股息率 $q$ 压低期货价；随着剩余期限 $\\tau_t \\to 0$，期货价格必向到期现货 $S_T$ 严格收敛。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '当市场实际基差 $B_t = S_t - F_t^{\\text{mkt}} > 0$（贴水）时，即便现货横盘 $3.00$ 元不动，盘面 $2.97$ 元期货到期仍必涨回 $3.00$ 元，空头平白承受 $-1.00\\%$ 的确定性贴水收敛损耗。'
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

  var MTM_DAYS = [
    { label: '第0日开仓', ret: '—', notional: 2000.0, margin: 240.0, daily: 0.0, cum: 0.0 },
    { label: '第1日 +2.0%', ret: '+2.00%', notional: 2040.0, margin: 244.8, daily: -40.0, cum: -40.0 },
    { label: '第2日 -3.0%', ret: '-3.00%', notional: 1978.8, margin: 237.5, daily: 61.2, cum: 21.2 },
    { label: '第3日 -1.5%', ret: '-1.50%', notional: 1949.1, margin: 233.9, daily: 29.68, cum: 50.88 }
  ];

  root.SCENE_STUDIO['w-sec12-01b-futures-mtm-carry'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): 3-Day MTM Margin & Cash Settlement
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var xLeft = 90;
          var xRight = 710;
          var zeroY = 250; // Zero line for daily MTM cash flow (below: outflow, above: inflow)
          var barStep = 148;
          var barW = 54;

          // Subtle horizontal grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var hLines = [140, 195, 305];
          for (var hl = 0; hl < hLines.length; hl++) {
            ctx.beginPath();
            ctx.moveTo(xLeft, hLines[hl]);
            ctx.lineTo(xRight, hLines[hl]);
            ctx.stroke();
          }

          // Zero cashflow axis
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(xLeft, 108);
          ctx.lineTo(xLeft, 336);
          ctx.moveTo(xLeft, zeroY);
          ctx.lineTo(xRight, zeroY);
          ctx.stroke();

          drawMath(ctx, '0 万', xLeft - 10, zeroY, {
            size: 10.6, color: C.slate, align: 'right', baseline: 'middle'
          });
          drawMath(ctx, '+60 万', xLeft - 10, zeroY - 72, {
            size: 10.6, color: C.emeraldBright, align: 'right', baseline: 'middle'
          });
          drawMath(ctx, '-40 万', xLeft - 10, zeroY + 48, {
            size: 10.6, color: C.crimsonBright, align: 'right', baseline: 'middle'
          });

          // Animate 4 columns sequentially
          var colReveals = [
            easeOutCubic(seg(p, 0.02, 0.08)),
            easeOutCubic(seg(p, 0.08, 0.15)),
            easeOutCubic(seg(p, 0.14, 0.21)),
            easeOutCubic(seg(p, 0.20, 0.27))
          ];

          for (var di = 0; di < MTM_DAYS.length; di++) {
            var rev = colReveals[di];
            if (rev <= 0.01) continue;
            var cx = xLeft + 68 + di * barStep;
            var d = MTM_DAYS[di];

            // Daily cashflow bar (10k RMB -> 1.2 px)
            if (d.daily !== 0) {
              var bh = Math.abs(d.daily) * 1.2 * rev;
              if (d.daily > 0) {
                ctx.fillStyle = 'rgba(52,211,153,0.72)';
                fillRectSafe(ctx, cx - barW * 0.5, zeroY - bh, barW, bh);
                ctx.strokeStyle = C.emeraldBright;
                ctx.lineWidth = 1.4;
                strokeRectSafe(ctx, cx - barW * 0.5, zeroY - bh, barW, bh);
                if (rev > 0.7) {
                  drawMath(ctx, '+' + d.daily.toFixed(2) + ' 万', cx, zeroY - bh - 14, {
                    size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
                  });
                }
              } else {
                ctx.fillStyle = 'rgba(251,113,133,0.72)';
                fillRectSafe(ctx, cx - barW * 0.5, zeroY, barW, bh);
                ctx.strokeStyle = C.crimsonBright;
                ctx.lineWidth = 1.4;
                strokeRectSafe(ctx, cx - barW * 0.5, zeroY, barW, bh);
                if (rev > 0.7) {
                  drawMath(ctx, d.daily.toFixed(1) + ' 万', cx, zeroY + bh + 14, {
                    size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
                  });
                }
              }
            } else {
              drawGlowDot(ctx, cx, zeroY, 4.0, C.blueBright, 0.5);
            }

            // Margin & day label
            drawMath(ctx, d.label, cx, 122, {
              size: 11.2, color: C.ivory, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '保证金 ' + d.margin.toFixed(1) + ' 万', cx, 140, {
              size: 10.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
          }

          // Cumulative PnL polyline across days
          var pCum = easeOutCubic(seg(p, 0.10, 0.28));
          if (pCum > 0.05) {
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            var maxIdx = Math.min(3, Math.floor(pCum * 3));
            for (var ci = 0; ci <= maxIdx; ci++) {
              var px = xLeft + 68 + ci * barStep;
              var py = zeroY - MTM_DAYS[ci].cum * 1.2;
              if (ci === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
            for (var cj = 0; cj <= maxIdx; cj++) {
              drawGlowDot(ctx, xLeft + 68 + cj * barStep, zeroY - MTM_DAYS[cj].cum * 1.2, 3.8, C.goldBright, 0.6);
            }
          }

          // Opaque Pills drawn LAST
          drawPill(ctx, 78, 38, 636, 42, 'rgba(96,165,250,0.48)', act1A);
          drawMath(ctx, '做空 $2{,}000$ 万期货名义本金（$12\\%$ 保证金 $=240$ 万），逐日盯市盈亏实时划转', 396, 59, {
            size: 11.6, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 78, 366, 636, 40, 'rgba(52,211,153,0.52)', act1A);
          drawMath(ctx, '三日累计净盈利 $+50.88$ 万元；全账户衍生品保证金上限严格控制在 $30\\%$ 以防强平', 396, 386, {
            size: 11.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): Cost-of-Carry Pricing F_t = S_t exp((r_f - q)tau)
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.34, 0.395));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var cX0 = 96;
          var cX1 = 708;
          var cY0 = 112;
          var cY1 = 326;
          var ySpot = 224; // S_t = 3.00 baseline

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var g2 = 0; g2 < 4; g2++) {
            var gy2 = lerp(cY0 + 18, cY1 - 18, g2 / 3);
            ctx.beginPath();
            ctx.moveTo(cX0, gy2);
            ctx.lineTo(cX1, gy2);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cX0, cY0);
          ctx.lineTo(cX0, cY1);
          ctx.lineTo(cX1, cY1);
          ctx.stroke();

          // Spot horizontal line S = 3.00
          ctx.strokeStyle = 'rgba(148,163,184,0.75)';
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [6, 4]);
          ctx.beginPath();
          ctx.moveTo(cX0, ySpot);
          ctx.lineTo(cX1, ySpot);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawMath(ctx, '$S_t = 3.00$', cX0 - 8, ySpot, {
            size: 11.2, color: C.text, align: 'right', baseline: 'middle'
          });

          var pCurve2 = easeOutCubic(seg(p, 0.38, 0.56));
          var N2 = 48;
          var maxN2 = Math.max(1, Math.floor(N2 * pCurve2));

          // Curve 1: r_f > q (Contango, F_t = S_t exp((r_f - q)tau) > S_t)
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var k2a = 0; k2a <= maxN2; k2a++) {
            var u2a = k2a / N2; // 0 at t, 1 at T
            var px2a = lerp(cX0 + 16, cX1 - 24, u2a);
            var py2a = ySpot - 74 * (1 - u2a);
            if (k2a === 0) ctx.moveTo(px2a, py2a);
            else ctx.lineTo(px2a, py2a);
          }
          ctx.stroke();

          // Curve 2: q > r_f (Dividend-driven Discount, F_t < S_t)
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var k2b = 0; k2b <= maxN2; k2b++) {
            var u2b = k2b / N2;
            var px2b = lerp(cX0 + 16, cX1 - 24, u2b);
            var py2b = ySpot + 68 * (1 - u2b);
            if (k2b === 0) ctx.moveTo(px2b, py2b);
            else ctx.lineTo(px2b, py2b);
          }
          ctx.stroke();

          // Force arrows at left side
          drawArrow(ctx, cX0 + 54, ySpot - 6, cX0 + 54, ySpot - 62, C.blueBright, 1.8, 6, null);
          drawMath(ctx, '融资成本 $+r_f\\tau_t$ 抬升', cX0 + 66, ySpot - 36, {
            size: 11.0, color: C.blueBright, align: 'left', baseline: 'middle'
          });

          drawArrow(ctx, cX0 + 54, ySpot + 6, cX0 + 54, ySpot + 58, C.goldBright, 1.8, 6, null);
          drawMath(ctx, '预期股息 $-q\\tau_t$ 压低', cX0 + 66, ySpot + 36, {
            size: 11.0, color: C.goldBright, align: 'left', baseline: 'middle'
          });

          if (pCurve2 > 0.9) {
            drawGlowDot(ctx, cX1 - 24, ySpot, 4.8, C.emeraldBright, 0.75);
            drawMath(ctx, '到期交割 $F_T = S_T$', cX1 - 28, ySpot - 18, {
              size: 11.4, color: C.emeraldBright, align: 'right', baseline: 'middle'
            });
          }

          drawMath(ctx, '剩余期限 $\\tau_t$ 递减', cX0 + 70, cY1 + 16, {
            size: 10.8, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '到期日 $T$（$\\tau_T = 0$）', cX1 - 38, cY1 + 16, {
            size: 10.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Opaque Pills drawn LAST
          drawPill(ctx, 84, 38, 624, 42, 'rgba(96,165,250,0.48)', act2A);
          drawMath(ctx, '无套利持有成本定价：$F_t = S_t e^{(r_f - q)\\tau_t}$（融资成本 $r_f$ 与股息率 $q$ 博弈）', 396, 59, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 84, 366, 624, 40, 'rgba(247,183,49,0.52)', act2A);
          drawMath(ctx, '当 $r_f > q$ 时理论期货升水，当集中分红 $q > r_f$ 时理论期货自然贴水', 396, 386, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Market Basis & A-Share Backwardation Bleed
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.68, 0.74));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var c3X0 = 104;
          var c3X1 = 708;
          var c3Y0 = 114;
          var c3Y1 = 318;
          var yFlat = 164;   // Spot S = 3.00
          var yFut0 = 264;   // F_0^{mkt} = 2.97 (discount 1%)

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var g3 = 0; g3 < 4; g3++) {
            var gy3 = lerp(c3Y0, c3Y1, g3 / 3);
            ctx.beginPath();
            ctx.moveTo(c3X0, gy3);
            ctx.lineTo(c3X1, gy3);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(c3X0, c3Y0);
          ctx.lineTo(c3X0, c3Y1);
          ctx.lineTo(c3X1, c3Y1);
          ctx.stroke();

          drawMath(ctx, '$3.00$ 元', c3X0 - 10, yFlat, {
            size: 11.2, color: C.blueBright, align: 'right', baseline: 'middle'
          });
          drawMath(ctx, '$2.97$ 元', c3X0 - 10, yFut0, {
            size: 11.2, color: C.crimsonBright, align: 'right', baseline: 'middle'
          });

          var pDraw3 = easeOutCubic(seg(p, 0.71, 0.89));
          var endX3 = lerp(c3X0 + 20, c3X1 - 24, pDraw3);

          // Shaded backwardation bleed area between S=3.00 and F_t^{mkt}
          if (pDraw3 > 0.05) {
            ctx.save();
            ctx.globalAlpha = act3In * 0.20;
            ctx.fillStyle = C.crimson;
            ctx.beginPath();
            ctx.moveTo(c3X0 + 20, yFlat);
            ctx.lineTo(endX3, yFlat);
            ctx.lineTo(endX3, lerp(yFut0, yFlat, pDraw3));
            ctx.lineTo(c3X0 + 20, yFut0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Spot horizontal line (flat 3.00)
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(c3X0 + 20, yFlat);
          ctx.lineTo(endX3, yFlat);
          ctx.stroke();

          // Futures convergence line (2.97 -> 3.00)
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(c3X0 + 20, yFut0);
          ctx.lineTo(endX3, lerp(yFut0, yFlat, pDraw3));
          ctx.stroke();

          drawGlowDot(ctx, c3X0 + 20, yFut0, 4.0, C.crimsonBright, 0.6);
          drawGlowDot(ctx, endX3, lerp(yFut0, yFlat, pDraw3), 4.2, C.goldBright, 0.7);

          // Basis bracket B_0 = 0.03
          drawArrow(ctx, c3X0 + 50, yFlat + 3, c3X0 + 50, yFut0 - 3, C.goldBright, 1.8, 5, null);
          drawArrow(ctx, c3X0 + 50, yFut0 - 3, c3X0 + 50, yFlat + 3, C.goldBright, 1.8, 5, null);
          drawMath(ctx, '期初贴水 $B_0 = 0.03$ 元（$1\\%$）', c3X0 + 62, (yFlat + yFut0) * 0.5, {
            size: 11.4, color: C.goldBright, align: 'left', baseline: 'middle'
          });

          if (pDraw3 > 0.85) {
            drawMath(ctx, '现货横盘未跌，空头仍亏 $-1.00\\%$', c3X1 - 36, yFlat - 18, {
              size: 11.4, color: C.crimsonBright, align: 'right', baseline: 'middle'
            });
          }

          drawMath(ctx, '$t=0$（建仓日）', c3X0 + 36, c3Y1 + 16, {
            size: 10.8, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$t=T$（到期交割日 $F_T^{\\text{mkt}} = S_T$）', c3X1 - 68, c3Y1 + 16, {
            size: 10.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Opaque Pills drawn LAST
          drawPill(ctx, 84, 38, 624, 42, 'rgba(251,113,133,0.52)', act3In);
          drawMath(ctx, '市场实际基差 $B_t = S_t - F_t^{\\text{mkt}}$：贴水收敛令空头承受确定性失血', 396, 59, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 84, 366, 624, 40, 'rgba(247,183,49,0.55)', act3In);
          drawMath(ctx, '若年化贴水 $4\\%$，即便大盘横盘 $30$ 个交易日，空头期货每月仍损耗约 $0.48\\%$', 396, 386, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
