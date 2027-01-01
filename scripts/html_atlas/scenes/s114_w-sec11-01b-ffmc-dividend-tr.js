/**
 * Scene 114 (#w-sec11-01b-ffmc-dividend-tr): 自由流通市值加权与红利再投资全收益净值（TR vs PR）
 * Section 1.1 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Free-float market cap weighting vs dividend yield weighting,
 *   and ETF primary creation/redemption keeping secondary price anchored to iNAV.
 * Act 2 (p = 0.34..0.68): 2021-01-18 510880 ex-dividend wealth conservation:
 *   spot naked price drops -4.57% (2.7302 -> 2.6054), while cash dividend 0.1409 keeps
 *   total wealth rising +0.59% (2.7463 vs 2.7302).
 * Act 3 (p = 0.68..1.01): 4-day TR NAV vs PR naked price divergence (2021-01-14 ~ 2021-01-19),
 *   showing share reinvestment Q_t = Q_{t-1}(1 + D_t / P_t) and the 5.16% single-day gap.
 *
 * Registers: window.SCENE_STUDIO['w-sec11-01b-ffmc-dividend-tr']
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
      text: '上证 50 按自由流通市值加权 $w_i = M_i / \\sum_j M_j$，上证红利按过去三年平均股息率加权；一级市场实物申购赎回套利使 ETF 二级市场价格紧密锚定盘中参考净值 $\\text{iNAV}$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '以 $2021\\text{-}01\\text{-}18$ 华泰柏瑞上证红利 ETF（$510880$）真实除息日为例，除息裸价由 $2.7302$ 元机械下调至 $2.6054$ 元呈现 $-4.57\\%$ 假象，加回每股分红 $0.1409$ 元后总财富反升 $+0.59\\%$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '按分红再投资公式 $N_t = N_{t-1}\\cdot(P_t^{\\text{spot}}+D_t)/P_{t-1}^{\\text{spot}}$ 折算，全收益净值自 $2.4611$ 平滑升至 $2.4984$，彻底消除除息当日与裸价高达 $5.16\\%$ 的收益缺口。'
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

  // Real 510880 4-day ex-dividend slice (2021-01-14 ~ 2021-01-19)
  // Normalized to 2021-01-14 = 1.0000 for PR vs TR comparison
  var SLICE_DAYS = [
    { label: '01-14', spot: 2.7146, tr: 2.4611, prIdx: 1.0000, trIdx: 1.0000 },
    { label: '01-15', spot: 2.7302, tr: 2.4751, prIdx: 1.0057, trIdx: 1.0057 },
    { label: '01-18', spot: 2.6054, tr: 2.4897, prIdx: 0.9598, trIdx: 1.0116 },
    { label: '01-19', spot: 2.6144, tr: 2.4984, prIdx: 0.9631, trIdx: 1.0152 }
  ];

  root.SCENE_STUDIO['w-sec11-01b-ffmc-dividend-tr'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Index Weighting & ETF iNAV Arbitrage Anchor
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          // Left half: Weighting comparison bars (FFMC vs Dividend Yield)
          var pBars1 = easeOutCubic(seg(p, 0.03, 0.16));
          var sectors = [
            { name: '银行金融', ffmc: 0.319, div: 0.389 },
            { name: '交运公用', ffmc: 0.118, div: 0.303 },
            { name: '煤炭能源', ffmc: 0.055, div: 0.187 },
            { name: '科技消费', ffmc: 0.411, div: 0.031 }
          ];
          var lx0 = 128;
          var lwMax = 216;
          var lyStart = 128;
          var rowGap = 54;

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(lx0, 108);
          ctx.lineTo(lx0, 336);
          ctx.stroke();

          for (var i = 0; i < sectors.length; i++) {
            var ry = lyStart + i * rowGap;
            var wF = sectors[i].ffmc * (lwMax / 0.45) * pBars1;
            var wD = sectors[i].div * (lwMax / 0.45) * pBars1;

            drawMath(ctx, sectors[i].name, lx0 - 10, ry + 13, {
              size: 11.4, color: C.text, align: 'right', baseline: 'middle'
            });

            // FFMC bar (上证50)
            ctx.fillStyle = 'rgba(96,165,250,0.68)';
            fillRectSafe(ctx, lx0 + 2, ry, wF, 11);
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 1.0;
            strokeRectSafe(ctx, lx0 + 2, ry, wF, 11);

            // Dividend bar (上证红利)
            ctx.fillStyle = 'rgba(247,183,49,0.75)';
            fillRectSafe(ctx, lx0 + 2, ry + 15, wD, 11);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.0;
            strokeRectSafe(ctx, lx0 + 2, ry + 15, wD, 11);

            if (pBars1 > 0.6) {
              drawMath(ctx, (sectors[i].ffmc * 100).toFixed(1) + '\\%', lx0 + wF + 8, ry + 5.5, {
                size: 9.8, color: C.blueBright, align: 'left', baseline: 'middle'
              });
              drawMath(ctx, (sectors[i].div * 100).toFixed(1) + '\\%', lx0 + wD + 8, ry + 20.5, {
                size: 9.8, color: C.goldBright, align: 'left', baseline: 'middle'
              });
            }
          }

          // Right half: ETF secondary price tightly oscillating around iNAV corridor
          var rx0 = 424;
          var rx1 = 724;
          var ryTop = 122;
          var ryBot = 326;
          var ryMid = (ryTop + ryBot) * 0.5;

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var g1 = 0; g1 < 4; g1++) {
            var gy1 = lerp(ryTop + 20, ryBot - 20, g1 / 3);
            ctx.beginPath();
            ctx.moveTo(rx0, gy1);
            ctx.lineTo(rx1, gy1);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(rx0, ryTop);
          ctx.lineTo(rx0, ryBot);
          ctx.lineTo(rx1, ryBot);
          ctx.stroke();

          // Arbitrage corridor band around iNAV
          var pCurve1 = easeOutCubic(seg(p, 0.08, 0.25));
          var bandH = 22;
          ctx.fillStyle = 'rgba(52,211,153,0.10)';
          fillRectSafe(ctx, rx0 + 2, ryMid - bandH, (rx1 - rx0 - 4) * pCurve1, bandH * 2);

          // iNAV smooth curve
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          var N1 = 48;
          var maxN1 = Math.max(1, Math.floor(N1 * pCurve1));
          for (var k1 = 0; k1 <= maxN1; k1++) {
            var u1 = k1 / N1;
            var px1 = lerp(rx0 + 4, rx1 - 6, u1);
            var py1 = ryMid - 26 * Math.sin(u1 * Math.PI * 1.4) - 18 * u1 + 10;
            if (k1 === 0) ctx.moveTo(px1, py1);
            else ctx.lineTo(px1, py1);
          }
          ctx.stroke();

          // Secondary ETF price with tiny arbitrage-corrected deviations
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          for (var k2 = 0; k2 <= maxN1; k2++) {
            var u2 = k2 / N1;
            var px2 = lerp(rx0 + 4, rx1 - 6, u2);
            var baseY = ryMid - 26 * Math.sin(u2 * Math.PI * 1.4) - 18 * u2 + 10;
            var dev = 14 * Math.sin(u2 * 18.0) * Math.exp(-u2 * 0.4);
            if (k2 === 0) ctx.moveTo(px2, baseY + dev);
            else ctx.lineTo(px2, baseY + dev);
          }
          ctx.stroke();
          setDashSafe(ctx, []);

          if (pCurve1 > 0.55) {
            var ax = lerp(rx0 + 4, rx1 - 6, 0.48);
            var ayBase = ryMid - 26 * Math.sin(0.48 * Math.PI * 1.4) - 18 * 0.48 + 10;
            var lblBoxY = 262;
            drawArrow(ctx, ax, lblBoxY, ax, ayBase + 8, C.emeraldBright, 1.6, 5, null);
            drawPill(ctx, ax - 54, lblBoxY, 108, 22, 'rgba(52,211,153,0.45)', act1A);
            drawMath(ctx, '实物申赎套利拉回', ax, lblBoxY + 11, {
              size: 10.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }

          // Opaque Pills drawn LAST
          drawPill(ctx, 42, 42, 316, 44, 'rgba(96,165,250,0.48)', act1A);
          drawMath(ctx, '自由流通市值 $w_i=\\frac{M_i}{\\sum_j M_j}$ vs 股息率加权', 200, 64, {
            size: 11.4, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 414, 42, 322, 44, 'rgba(52,211,153,0.48)', act1A);
          drawMath(ctx, '一级市场申赎机制使 ETF 紧贴 $\\text{iNAV}$', 575, 64, {
            size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 56, 356, 668, 44, 'rgba(247,183,49,0.46)', act1A);
          drawMath(ctx, '上证 $50$ 侧重市值与科技消费（$41.1\\%$），上证红利 $87.9\\%$ 集中高股息蓝筹', 390, 378, {
            size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): 2021-01-18 Ex-Dividend Wealth Conservation
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.34, 0.395));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var baseY2 = 336;
          var pxScale = 76; // 1.00 Yuan -> 76 px
          var barW2 = 104;
          var xPre = 120;
          var xNaked = 334;
          var xTotal = 556;

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var refVals = [2.0, 2.5, 2.7302];
          for (var rv = 0; rv < refVals.length; rv++) {
            var ry2 = baseY2 - refVals[rv] * pxScale;
            ctx.beginPath();
            ctx.moveTo(74, ry2);
            ctx.lineTo(710, ry2);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(74, 98);
          ctx.lineTo(74, baseY2);
          ctx.lineTo(710, baseY2);
          ctx.stroke();

          var pB1 = easeOutCubic(seg(p, 0.36, 0.44));
          var pB2 = easeOutCubic(seg(p, 0.43, 0.52));
          var pB3 = easeOutCubic(seg(p, 0.50, 0.60));

          // Column 1: Pre-ex-dividend 2021-01-15 (2.7302)
          var hPre = 2.7302 * pxScale * pB1;
          ctx.fillStyle = 'rgba(96,165,250,0.68)';
          fillRectSafe(ctx, xPre, baseY2 - hPre, barW2, hPre);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, xPre, baseY2 - hPre, barW2, hPre);

          // Column 2: Ex-dividend naked price 2021-01-18 (2.6054)
          var hNaked = 2.6054 * pxScale * pB2;
          ctx.fillStyle = 'rgba(251,113,133,0.65)';
          fillRectSafe(ctx, xNaked, baseY2 - hNaked, barW2, hNaked);
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, xNaked, baseY2 - hNaked, barW2, hNaked);

          // Dashed reference line from Pre top across to Column 2 & 3
          if (pB1 > 0.8) {
            var yPreTop = baseY2 - 2.7302 * pxScale;
            ctx.strokeStyle = 'rgba(147,197,253,0.55)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [4, 4]);
            ctx.beginPath();
            ctx.moveTo(xPre + barW2, yPreTop);
            ctx.lineTo(xTotal + barW2 + 12, yPreTop);
            ctx.stroke();
            setDashSafe(ctx, []);
          }

          // Arrow showing -4.57% apparent drop
          if (pB2 > 0.8) {
            var yPreTop2 = baseY2 - 2.7302 * pxScale;
            var yNakTop = baseY2 - 2.6054 * pxScale;
            drawArrow(ctx, xNaked + barW2 * 0.5, yPreTop2 + 2, xNaked + barW2 * 0.5, yNakTop - 2, C.crimsonBright, 1.8, 5, null);
          }

          // Column 3: Stacked Total Wealth (2.6054 + 0.1409 = 2.7463)
          var hStackBase = 2.6054 * pxScale * pB3;
          var hDiv = 0.1409 * pxScale * pB3;
          ctx.fillStyle = 'rgba(52,211,153,0.52)';
          fillRectSafe(ctx, xTotal, baseY2 - hStackBase, barW2, hStackBase);
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 1.4;
          strokeRectSafe(ctx, xTotal, baseY2 - hStackBase, barW2, hStackBase);

          ctx.fillStyle = 'rgba(247,183,49,0.88)';
          fillRectSafe(ctx, xTotal, baseY2 - hStackBase - hDiv, barW2, hDiv);
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, xTotal, baseY2 - hStackBase - hDiv, barW2, hDiv);

          // Labels
          if (pB1 > 0.7) {
            drawMath(ctx, '$2.7302$ 元', xPre + barW2 * 0.5, baseY2 - hPre - 14, {
              size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '01-15 除息前', xPre + barW2 * 0.5, baseY2 + 16, {
              size: 11.2, color: C.text, align: 'center', baseline: 'middle'
            });
          }
          if (pB2 > 0.7) {
            drawMath(ctx, '$2.6054$ 元（$-4.57\\%$）', xNaked + barW2 * 0.5, baseY2 - 2.7302 * pxScale - 16, {
              size: 11.6, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '01-18 除息裸价', xNaked + barW2 * 0.5, baseY2 + 16, {
              size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }
          if (pB3 > 0.7) {
            drawMath(ctx, '$2.7463$ 元（$+0.59\\%$）', xTotal + barW2 * 0.5, baseY2 - hStackBase - hDiv - 16, {
              size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$+D_2=0.1409$', xTotal + barW2 + 10, baseY2 - hStackBase - hDiv * 0.5, {
              size: 10.6, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            drawMath(ctx, '除息价 + 现金分红', xTotal + barW2 * 0.5, baseY2 + 16, {
              size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }

          // Opaque Pills drawn LAST
          drawPill(ctx, 74, 38, 634, 42, 'rgba(247,183,49,0.52)', act2A);
          drawMath(ctx, '2021-01-18 除息瞬间：$P_t^{\\text{spot}}+D_t = 2.6054 + 0.1409 = 2.7463 > 2.7302$', 391, 59, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 74, 368, 634, 38, 'rgba(52,211,153,0.52)', act2A);
          drawMath(ctx, '除息仅将现金从基金净值转入持有人现金账户，总财富真实增长 $+0.59\\%$', 391, 387, {
            size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): 4-Day TR NAV vs PR Index & 5.16% Gap
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.68, 0.74));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var cX0 = 96;
          var cX1 = 708;
          var cY0 = 104;
          var cY1 = 326;
          var vMin = 0.945;
          var vMax = 1.028;

          function valToY(v) {
            return cY1 - ((v - vMin) / (vMax - vMin)) * (cY1 - cY0);
          }

          // Horizontal grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yTicks = [0.96, 0.98, 1.00, 1.02];
          for (var yt = 0; yt < yTicks.length; yt++) {
            var yPos = valToY(yTicks[yt]);
            ctx.beginPath();
            ctx.moveTo(cX0, yPos);
            ctx.lineTo(cX1, yPos);
            ctx.stroke();
            drawMath(ctx, yTicks[yt].toFixed(2), cX0 - 10, yPos, {
              size: 10.6, color: C.slate, align: 'right', baseline: 'middle'
            });
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cX0, cY0);
          ctx.lineTo(cX0, cY1);
          ctx.lineTo(cX1, cY1);
          ctx.stroke();

          var pDraw3 = easeOutCubic(seg(p, 0.71, 0.87));
          var dayXs = [];
          for (var di = 0; di < SLICE_DAYS.length; di++) {
            dayXs.push(lerp(cX0 + 48, cX1 - 48, di / (SLICE_DAYS.length - 1)));
          }

          // Shaded gap between TR and PR from 01-15 onwards
          if (pDraw3 > 0.65) {
            var gapA = seg(pDraw3, 0.65, 1.0);
            ctx.save();
            ctx.globalAlpha = act3In * gapA * 0.22;
            ctx.fillStyle = C.gold;
            ctx.beginPath();
            ctx.moveTo(dayXs[1], valToY(SLICE_DAYS[1].trIdx));
            ctx.lineTo(dayXs[2], valToY(SLICE_DAYS[2].trIdx));
            ctx.lineTo(dayXs[3], valToY(SLICE_DAYS[3].trIdx));
            ctx.lineTo(dayXs[3], valToY(SLICE_DAYS[3].prIdx));
            ctx.lineTo(dayXs[2], valToY(SLICE_DAYS[2].prIdx));
            ctx.lineTo(dayXs[1], valToY(SLICE_DAYS[1].prIdx));
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Helper to draw piecewise polyline up to progress u in [0,1]
          function drawSeries(key, color, width, dashArr) {
            var segF = pDraw3 * (SLICE_DAYS.length - 1);
            var fullSegs = Math.floor(segF);
            var frac = segF - fullSegs;

            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            if (dashArr) setDashSafe(ctx, dashArr);
            ctx.beginPath();
            ctx.moveTo(dayXs[0], valToY(SLICE_DAYS[0][key]));
            for (var s = 0; s < SLICE_DAYS.length - 1; s++) {
              if (s < fullSegs) {
                ctx.lineTo(dayXs[s + 1], valToY(SLICE_DAYS[s + 1][key]));
              } else if (s === fullSegs && frac > 0.001) {
                var ix = lerp(dayXs[s], dayXs[s + 1], frac);
                var iy = lerp(valToY(SLICE_DAYS[s][key]), valToY(SLICE_DAYS[s + 1][key]), frac);
                ctx.lineTo(ix, iy);
              }
            }
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          drawSeries('prIdx', C.crimsonBright, 2.2, [6, 4]);
          drawSeries('trIdx', C.emeraldBright, 2.8, null);

          // Points and x-axis dates
          for (var dj = 0; dj < SLICE_DAYS.length; dj++) {
            var thresh = dj / (SLICE_DAYS.length - 1);
            drawMath(ctx, SLICE_DAYS[dj].label, dayXs[dj], cY1 + 16, {
              size: 11.2, color: dj === 2 ? C.goldBright : C.text, align: 'center', baseline: 'middle'
            });
            if (pDraw3 >= thresh) {
              drawGlowDot(ctx, dayXs[dj], valToY(SLICE_DAYS[dj].prIdx), 3.6, C.crimsonBright, 0.5);
              drawGlowDot(ctx, dayXs[dj], valToY(SLICE_DAYS[dj].trIdx), 4.2, C.emeraldBright, 0.65);
            }
          }

          // Annotate 5.16% gap on 01-18
          if (pDraw3 > 0.72) {
            var yTr2 = valToY(SLICE_DAYS[2].trIdx);
            var yPr2 = valToY(SLICE_DAYS[2].prIdx);
            drawArrow(ctx, dayXs[2] + 14, yPr2, dayXs[2] + 14, yTr2, C.goldBright, 1.8, 6, null);
            drawArrow(ctx, dayXs[2] + 14, yTr2, dayXs[2] + 14, yPr2, C.goldBright, 1.8, 6, null);
            drawMath(ctx, '单日缺口 $5.16\\%$', dayXs[2] + 24, (yTr2 + yPr2) * 0.5, {
              size: 11.4, color: C.goldBright, align: 'left', baseline: 'middle'
            });

            drawMath(ctx, '$N_3 = 2.4984$（TR）', dayXs[3] - 6, valToY(SLICE_DAYS[3].trIdx) - 16, {
              size: 11.2, color: C.emeraldBright, align: 'right', baseline: 'middle'
            });
            drawMath(ctx, '$P_3^{\\text{spot}} = 2.6144$（PR）', dayXs[3] - 6, valToY(SLICE_DAYS[3].prIdx) + 18, {
              size: 11.2, color: C.crimsonBright, align: 'right', baseline: 'middle'
            });
          }

          // Opaque Pills drawn LAST
          drawPill(ctx, 94, 38, 616, 42, 'rgba(52,211,153,0.52)', act3In);
          drawMath(ctx, '分红再投资：$Q_t = Q_{t-1}\\left(1 + \\frac{D_t}{P_t^{\\text{spot}}}\\right)$，$N_t = N_{t-1}\\cdot\\frac{P_t^{\\text{spot}}+D_t}{P_{t-1}^{\\text{spot}}}$', 402, 59, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 94, 366, 616, 40, 'rgba(247,183,49,0.55)', act3In);
          drawMath(ctx, '全收益净值（TR）平滑反映真实回报，避免裸价除息误判 $-4.57\\%$ 暴跌', 402, 386, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
