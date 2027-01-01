/**
 * Scene 110 (#w-sec41-03b-three-layer-cost-waterfall): 通用资金守恒与三层成本扣费瀑布
 * Section 4.1.3 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Gross daily return R_3^{gross} (+0.4000% = +1.00% - 0.44% - 0.16%)
 * Act 2 (p = 0.34..0.68): Three-layer cost waterfall: -C_3^{roll} (-0.70 bps), -C_3^{rebal} (-0.525 bps), -C_t^{impact}
 * Act 3 (p = 0.68..1.01): Conservation identity R_3^{net} = +0.38775%, V_3 = 98,670,429.56, residual < 10^{-10}
 *
 * Registers: window.SCENE_STUDIO['w-sec41-03b-three-layer-cost-waterfall']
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
    purple: '#c084fc',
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
      text: '第 3 日扣费前毛收益由昨日持仓 $x_2^{exec}=(-0.40,+0.20)^\\top$ 决定：现货 $+1.00\\%$ 减去期货空头 $-0.44\\%$ 与认沽期权 $-0.16\\%$，精准合算 $R_3^{gross} = +0.4000\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '三层成本逐级瀑布扣除：第一层 $T-5$ 强制展期 $-C_3^{roll} = -0.700\\,\\mathrm{bps}$，第二层线性调仓 $-C_3^{rebal} = -0.525\\,\\mathrm{bps}$，第三层亿元容量审计叠加平方根冲击 $-C_t^{impact}$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '资金守恒恒等式 $R_t^{net} = R_t^{gross} - C_t^{total}$ 精确闭合：第 3 日净收益 $+0.38775\\%$，期末资产 $V_3 = 98{,}670{,}429.56$ 元，逐日核算残差严格 $< 10^{-10}$。'
    }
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

  function drawPill(ctx, cx, cy, w, h, stroke, radius, tint) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = radius || 7;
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
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    }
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
    var hw = hl * 0.45;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.6;
    if (dash && dash.length) setDashSafe(ctx, dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.72, y2 - uy * hl * 0.72);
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

  root.SCENE_STUDIO['w-sec41-03b-three-layer-cost-waterfall'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Day 3 Gross Return Waterfall (+0.4000%)
        // ===================================================================
        var act1A = easeOutCubic(seg(p, 0.00, 0.05)) * (1 - easeInOutCubic(seg(p, 0.30, 0.345)));
        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var xL = 78;
          var xR = 716;
          var y0 = 336;
          var maxH1 = 220; // 1.10%
          function pctY(valPct) {
            return y0 - (valPct / 1.10) * maxH1;
          }

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var t1 = [0.0, 0.4, 0.6, 1.0];
          for (var gi1 = 0; gi1 < t1.length; gi1++) {
            var gy1 = pctY(t1[gi1]);
            ctx.beginPath();
            ctx.moveTo(xL, gy1);
            ctx.lineTo(xR, gy1);
            ctx.stroke();
            drawMath(ctx, '$+' + t1[gi1].toFixed(1) + '\\%$', 48, gy1, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          drawArrow(ctx, xL - 8, y0, xR + 12, y0, C.axis, 1.5, 7, null);
          drawArrow(ctx, xL, y0 + 8, xL, pctY(1.10) - 16, C.axis, 1.5, 7, null);

          var bw1 = 96;
          var b1X = 120; // Spot +1.00%
          var b2X = 276; // Futures -0.44% (1.00 -> 0.56)
          var b3X = 432; // Put -0.16% (0.56 -> 0.40)
          var b4X = 588; // Gross +0.4000%

          var g1 = easeOutCubic(seg(p, 0.03, 0.11));
          var g2 = easeOutCubic(seg(p, 0.10, 0.18));
          var g3 = easeOutCubic(seg(p, 0.16, 0.23));
          var g4 = easeOutCubic(seg(p, 0.21, 0.28));

          // Bar 1: Spot +1.00%
          var h1 = (y0 - pctY(1.00)) * g1;
          ctx.fillStyle = 'rgba(96,165,250,0.58)';
          ctx.fillRect(b1X, y0 - h1, bw1, h1);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(b1X, y0 - h1, bw1, h1);

          // Connector 1 -> 2 at 1.00%
          if (g2 > 0.05) {
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(b1X + bw1, pctY(1.00));
            ctx.lineTo(b2X, pctY(1.00));
            ctx.stroke();
            setDashSafe(ctx, []);

            // Bar 2: Futures -0.44% hanging down from 1.00% to 0.56%
            var h2 = (pctY(0.56) - pctY(1.00)) * g2;
            ctx.fillStyle = 'rgba(251,146,60,0.62)';
            ctx.fillRect(b2X, pctY(1.00), bw1, h2);
            ctx.strokeStyle = C.orangeBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(b2X, pctY(1.00), bw1, h2);
          }

          // Connector 2 -> 3 at 0.56%
          if (g3 > 0.05) {
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(b2X + bw1, pctY(0.56));
            ctx.lineTo(b3X, pctY(0.56));
            ctx.stroke();
            setDashSafe(ctx, []);

            // Bar 3: Put -0.16% hanging down from 0.56% to 0.40%
            var h3 = (pctY(0.40) - pctY(0.56)) * g3;
            ctx.fillStyle = 'rgba(251,113,133,0.62)';
            ctx.fillRect(b3X, pctY(0.56), bw1, h3);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(b3X, pctY(0.56), bw1, h3);
          }

          // Connector 3 -> 4 at 0.40%
          if (g4 > 0.05) {
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(b3X + bw1, pctY(0.40));
            ctx.lineTo(b4X, pctY(0.40));
            ctx.stroke();
            setDashSafe(ctx, []);

            // Bar 4: Total Gross Return +0.4000%
            var h4 = (y0 - pctY(0.40)) * g4;
            var gr4 = ctx.createLinearGradient(0, y0 - h4, 0, y0);
            gr4.addColorStop(0, C.emerald);
            gr4.addColorStop(1, 'rgba(52,211,153,0.34)');
            ctx.fillStyle = gr4;
            ctx.fillRect(b4X, y0 - h4, bw1, h4);
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(b4X, y0 - h4, bw1, h4);
          }

          // Opaque pills drawn last
          drawPill(ctx, 390, 50, 592, 34, C.blueBright, 8);
          drawMath(ctx, '第 3 日毛收益：$R_3^{gross} = R_3^{spot} + x_{2,fut}^{exec} r_3^{fut} + x_{2,put}^{exec}\\frac{\\Delta P_3^{held}}{S_2} = +0.4000\\%$', 390, 50, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          if (g1 > 0.5) {
            drawMath(ctx, '$+1.00\\%$', b1X + bw1 * 0.5, pctY(1.00) - 16, { size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle' });
          }
          if (g2 > 0.5) {
            drawMath(ctx, '$-0.44\\%$', b2X + bw1 * 0.5, pctY(1.00) - 16, { size: 12.2, color: C.orangeBright, align: 'center', baseline: 'middle' });
          }
          if (g3 > 0.5) {
            drawMath(ctx, '$-0.16\\%$', b3X + bw1 * 0.5, pctY(0.56) - 16, { size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          }
          if (g4 > 0.5) {
            drawPill(ctx, b4X + bw1 * 0.5, pctY(0.40) - 24, 118, 26, C.emeraldBright, 6);
            drawMath(ctx, '$+0.4000\\%$', b4X + bw1 * 0.5, pctY(0.40) - 24, { size: 12.4, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          }

          drawMath(ctx, '现货底仓', b1X + bw1 * 0.5, y0 + 18, { size: 11.5, color: C.blueBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '期货空头 $(-0.40)$', b2X + bw1 * 0.5, y0 + 18, { size: 11.2, color: C.orangeBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '认沽多头 $(+0.20)$', b3X + bw1 * 0.5, y0 + 18, { size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '当日毛收益', b4X + bw1 * 0.5, y0 + 18, { size: 11.5, color: C.emeraldBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 390, 392, 480, 28, 'rgba(148,163,184,0.38)', 7);
          drawMath(ctx, '折合毛盈利 $+393{,}157.25$ 元（$+40.00\\,\\mathrm{bps}$，同旧合约独立结算）', 390, 392, {
            size: 11.6, color: C.text, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Zoomed 3-Layer Cost Deduction Waterfall (bps)
        // ===================================================================
        var act2A = easeOutCubic(seg(p, 0.335, 0.38)) * (1 - easeInOutCubic(seg(p, 0.645, 0.685)));
        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // Zoomed Y-scale: 37.80 bps .. 40.30 bps to make the bps waterfall crystal clear
          var wX0 = 86;
          var wX1 = 724;
          var wY0 = 332;
          var wY1 = 104;
          function bpsY(v) {
            return wY0 - ((v - 38.00) / 2.30) * (wY0 - wY1);
          }

          // Grid lines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var bTicks = [38.50, 39.00, 39.50, 40.00];
          for (var bti = 0; bti < bTicks.length; bti++) {
            var bgy = bpsY(bTicks[bti]);
            ctx.beginPath();
            ctx.moveTo(wX0, bgy);
            ctx.lineTo(wX1, bgy);
            ctx.stroke();
            drawMath(ctx, '$' + bTicks[bti].toFixed(2) + '$', 54, bgy, {
              size: 10.2, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          drawArrow(ctx, wX0 - 8, wY0, wX1 + 10, wY0, C.axis, 1.5, 7, null);
          drawArrow(ctx, wX0, wY0 + 8, wX0, wY1 - 14, C.axis, 1.5, 7, null);
          drawMath(ctx, 'bps', 54, wY1 - 16, { size: 11, color: C.goldBright, align: 'center', baseline: 'middle' });

          var bw2 = 86;
          var xG = 114;   // Gross 40.00 bps
          var xL1 = 236;  // -C_roll: 40.00 -> 39.30 (-0.700 bps)
          var xL2 = 358;  // -C_rebal: 39.30 -> 38.775 (-0.525 bps)
          var xL3 = 480;  // -C_impact: capacity sqrt impact extension (illustrated dashed below 38.775)
          var xNet = 602; // Net 38.775 bps

          var pG = easeOutCubic(seg(p, 0.35, 0.42));
          var pL1 = easeOutCubic(seg(p, 0.40, 0.48));
          var pL2 = easeOutCubic(seg(p, 0.46, 0.54));
          var pL3 = easeOutCubic(seg(p, 0.52, 0.59));
          var pNet = easeOutCubic(seg(p, 0.56, 0.63));

          // Gross bar (40.00 bps)
          var y40 = bpsY(40.00);
          var y393 = bpsY(39.30);
          var y38775 = bpsY(38.775);

          ctx.fillStyle = 'rgba(52,211,153,0.42)';
          ctx.fillRect(xG, y40, bw2, (wY0 - y40) * pG);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(xG, y40, bw2, (wY0 - y40) * pG);

          // Layer 1: Forced rollover -0.700 bps
          if (pL1 > 0.01) {
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(xG + bw2, y40);
            ctx.lineTo(xL1, y40);
            ctx.stroke();
            setDashSafe(ctx, []);

            var hL1 = (y393 - y40) * pL1;
            ctx.fillStyle = 'rgba(251,113,133,0.68)';
            ctx.fillRect(xL1, y40, bw2, hL1);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(xL1, y40, bw2, hL1);
          }

          // Layer 2: Linear rebalance -0.525 bps
          if (pL2 > 0.01) {
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(xL1 + bw2, y393);
            ctx.lineTo(xL2, y393);
            ctx.stroke();
            setDashSafe(ctx, []);

            var hL2 = (y38775 - y393) * pL2;
            ctx.fillStyle = 'rgba(251,146,60,0.68)';
            ctx.fillRect(xL2, y393, bw2, hL2);
            ctx.strokeStyle = C.orangeBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(xL2, y393, bw2, hL2);
          }

          // Layer 3: 100M capacity square-root market impact (dashed extension showing nonlinear slot)
          if (pL3 > 0.01) {
            ctx.strokeStyle = C.purple;
            ctx.lineWidth = 1.3;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(xL2 + bw2, y38775);
            ctx.lineTo(xL3, y38775);
            ctx.stroke();

            var hL3 = 32 * pL3;
            ctx.fillStyle = 'rgba(192,132,252,0.34)';
            ctx.fillRect(xL3, y38775, bw2, hL3);
            ctx.strokeStyle = C.purple;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(xL3, y38775, bw2, hL3);
            setDashSafe(ctx, []);
          }

          // Net return bar (38.775 bps)
          if (pNet > 0.01) {
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.3;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(xL3 + bw2, y38775);
            ctx.lineTo(xNet, y38775);
            ctx.stroke();
            setDashSafe(ctx, []);

            var hNet = (wY0 - y38775) * pNet;
            var gNet = ctx.createLinearGradient(0, wY0 - hNet, 0, wY0);
            gNet.addColorStop(0, C.gold);
            gNet.addColorStop(1, 'rgba(247,183,49,0.30)');
            ctx.fillStyle = gNet;
            ctx.fillRect(xNet, wY0 - hNet, bw2, hNet);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(xNet, wY0 - hNet, bw2, hNet);
          }

          // Opaque dark pills drawn last (zero overlap)
          drawPill(ctx, 390, 50, 540, 32, C.orangeBright, 8);
          drawMath(ctx, '三层交易成本逐级扣费瀑布（局部放大：基点 $\\mathrm{bps}$ 视角）', 390, 50, {
            size: 12.6, color: C.orangeBright, align: 'center', baseline: 'middle'
          });

          drawMath(ctx, '$+40.00$', xG + bw2 * 0.5, y40 - 14, { size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          if (pL1 > 0.5) {
            drawPill(ctx, xL1 + bw2 * 0.5, y40 - 20, 96, 22, C.crimsonBright, 5);
            drawMath(ctx, '$-0.700\\,\\mathrm{bps}$', xL1 + bw2 * 0.5, y40 - 20, { size: 10.6, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          }
          if (pL2 > 0.5) {
            drawPill(ctx, xL2 + bw2 * 0.5, y393 - 20, 98, 22, C.orangeBright, 5);
            drawMath(ctx, '$-0.525\\,\\mathrm{bps}$', xL2 + bw2 * 0.5, y393 - 20, { size: 10.6, color: C.orangeBright, align: 'center', baseline: 'middle' });
          }
          if (pL3 > 0.5) {
            drawPill(ctx, xL3 + bw2 * 0.5, y38775 - 22, 114, 24, C.purple, 5);
            drawMath(ctx, '$-C_t^{impact}\\propto\\sqrt{\\Delta V}$', xL3 + bw2 * 0.5, y38775 - 22, { size: 10.2, color: C.purple, align: 'center', baseline: 'middle' });
          }
          if (pNet > 0.5) {
            drawPill(ctx, xNet + bw2 * 0.5, y38775 - 24, 108, 24, C.goldBright, 6);
            drawMath(ctx, '$+38.775\\,\\mathrm{bps}$', xNet + bw2 * 0.5, y38775 - 24, { size: 10.8, color: C.goldBright, align: 'center', baseline: 'middle' });
          }

          drawMath(ctx, '$R_3^{gross}$', xG + bw2 * 0.5, wY0 + 18, { size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '① 强制展期', xL1 + bw2 * 0.5, wY0 + 18, { size: 11, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '② 线性调仓', xL2 + bw2 * 0.5, wY0 + 18, { size: 11, color: C.orangeBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '③ 平方根冲击', xL3 + bw2 * 0.5, wY0 + 18, { size: 11, color: C.purple, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$R_3^{net}$', xNet + bw2 * 0.5, wY0 + 18, { size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 390, 392, 626, 28, 'rgba(148,163,184,0.38)', 7);
          drawMath(ctx, '第 3 日线性台账总成本 $C_3^{total} = 0.700 + 0.525 = 1.225\\,\\mathrm{bps}$（亿元容量审计叠加 $C_t^{impact}$）', 390, 392, {
            size: 11.2, color: C.text, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): Conservation Identity & Exact NAV Closure V_3
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          // Top Identity Banner
          drawPill(ctx, 390, 56, 568, 44, C.goldBright, 9, 'rgba(247,183,49,0.08)');
          drawMath(ctx, '单日资金守恒：$R_t^{net} = R_t^{gross} - C_t^{total} = +0.4000\\% - 0.01225\\% = +0.38775\\%$', 390, 56, {
            size: 12.6, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Center NAV Flow: V_2 -> x(1 + R_3^{net}) -> V_3
          var flowA = easeOutCubic(seg(p, 0.72, 0.82));
          if (flowA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * flowA;

            drawPill(ctx, 162, 162, 224, 88, C.blueBright, 9, 'rgba(96,165,250,0.07)');
            drawMath(ctx, '第 2 日期末资产 $V_2$', 162, 138, { size: 11.8, color: C.blueBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$98{,}289{,}312.75$ 元', 162, 174, { size: 14.5, color: C.ivory, align: 'center', baseline: 'middle' });

            drawArrow(ctx, 278, 162, 344, 162, C.goldBright, 2.2, 8, null);

            drawPill(ctx, 412, 162, 128, 76, C.gold, 9);
            drawMath(ctx, '复利乘子', 412, 144, { size: 11, color: C.goldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$\\times 1.0038775$', 412, 174, { size: 12.6, color: C.ivory, align: 'center', baseline: 'middle' });

            drawArrow(ctx, 480, 162, 540, 162, C.emeraldBright, 2.2, 8, null);

            drawPill(ctx, 646, 162, 206, 88, C.emeraldBright, 9, 'rgba(52,211,153,0.10)');
            drawMath(ctx, '第 3 日期末资产 $V_3$', 646, 138, { size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$98{,}670{,}429.56$ 元', 646, 174, { size: 14.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            ctx.restore();
          }

          // Bottom two cards: RMB Reconciliation + Residual < 10^{-10} & Global Compounding
          var recA = easeOutCubic(seg(p, 0.80, 0.90));
          if (recA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * recA;

            drawPill(ctx, 232, 306, 364, 126, C.emerald, 9);
            drawMath(ctx, '人民币分账核对（精确到分）', 232, 266, { size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '毛盈利：$+393{,}157.25$ 元', 232, 294, { size: 11.8, color: C.text, align: 'center', baseline: 'middle' });
            drawMath(ctx, '总扣费：$-6{,}880.25 - 5{,}160.19 = -12{,}040.44$ 元', 232, 320, { size: 11.2, color: C.orangeBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '净增额：$+381{,}116.81$ 元 → $V_3 = 98{,}670{,}429.56$ 元', 232, 348, { size: 11.6, color: C.ivory, align: 'center', baseline: 'middle' });

            drawPill(ctx, 590, 306, 304, 126, C.goldBright, 9, 'rgba(247,183,49,0.06)');
            drawMath(ctx, '全局复利守恒与零残差审计', 590, 266, { size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$\\frac{V_T}{V_0} = \\prod_{t=1}^{T}(1 + R_t^{gross} - C_t^{roll} - C_t^{rebal})$', 590, 302, { size: 11.6, color: C.ivory, align: 'center', baseline: 'middle' });
            drawGlowDot(ctx, 488, 344, 4.2, C.emeraldBright, 0.7);
            drawMath(ctx, '资金守恒残差 $< 10^{-10}$ ✓', 602, 344, { size: 12.8, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
