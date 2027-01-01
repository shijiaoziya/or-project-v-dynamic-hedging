/**
 * Scene 117 (#w-sec22-02b-three-vol-engines): 三引擎波动率预测对比与 11 维协变量互补机制
 * Section 2.2.2 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Three volatility paradigms contrasted on crisis onset:
 *   EWMA single-scale decay, HAR-RV multi-horizon linear extrapolation, and Chronos-2 LoRA.
 * Act 2 (p = 0.34..0.68): Chronos-2 11-dim causal covariates (6 option IV/skew/PCR +
 *   5 futures basis/macro) injected via Group Self-Attention before crisis spike.
 * Act 3 (p = 0.68..1.01): Full-sample QLIKE calibration (0.591 vs 0.648, -8.8%, p=0.039)
 *   and dual-asset RV5 tracking correlation (0.797 for 510880, 0.820 for 510050).
 *
 * Registers: window.SCENE_STUDIO['w-sec22-02b-three-vol-engines']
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
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    slate: '#94a3b8',
    axis: 'rgba(148,163,184,0.46)',
    grid: 'rgba(148,163,184,0.09)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '传统波动率模型各有边界：EWMA 仅依赖单一指数衰减权重，HAR-RV 以日周月三尺度线性外推，二者均难以在危机前夕捕捉期权与期货市场的非线性状态切换。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: 'Chronos-2 LoRA 通过跨变量组注意力并行接入 $11$ 维因果市场协变量，将 $6$ 维期权隐波偏度与 $5$ 维期货基差流动性信号提前注入目标波动率表征。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '全周期实测表明，融合协变量后情景口径 $\\text{QLIKE}$ 由 $0.648$ 降至 $0.591$（降幅 $8.8\\%$，$p = 0.039$），双标的预测与真实 $\\text{RV}_5$ 相关系数分别达 $0.797$ 与 $0.820$。'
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

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.48;
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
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

  // Deterministic crisis-onset volatility trajectories for Act 1
  var VOL_SERIES = (function () {
    var pts = [];
    var N = 60;
    for (var i = 0; i <= N; i++) {
      var u = i / N;
      // Realized RV5 spikes sharply around u = 0.52
      var rv = 0.14 + 0.24 * Math.exp(-Math.pow((u - 0.54) / 0.10, 2))
        + 0.04 * Math.exp(-Math.pow((u - 0.78) / 0.12, 2))
        + 0.008 * Math.sin(i * 0.85);
      // EWMA lags behind peak and decays slowly
      var ewma = 0.145 + 0.155 * Math.exp(-Math.pow((u - 0.62) / 0.16, 2))
        + 0.025 * Math.exp(-Math.pow((u - 0.84) / 0.14, 2));
      // HAR-RV tracks multi-scale average, still underestimates sharp spike
      var har = 0.142 + 0.185 * Math.exp(-Math.pow((u - 0.58) / 0.13, 2))
        + 0.03 * Math.exp(-Math.pow((u - 0.81) / 0.13, 2))
        + 0.005 * Math.sin(i * 0.7);
      // Chronos-2 LoRA leads slightly before peak via option IV/skew covariates
      var ch2 = 0.142 + 0.232 * Math.exp(-Math.pow((u - 0.53) / 0.105, 2))
        + 0.042 * Math.exp(-Math.pow((u - 0.77) / 0.12, 2))
        + 0.006 * Math.sin(i * 0.85);
      pts.push({ u: u, rv: rv, ewma: ewma, har: har, ch2: ch2 });
    }
    return pts;
  })();

  root.SCENE_STUDIO['w-sec22-02b-three-vol-engines'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Three Volatility Engines Comparison
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var gx0 = 72;
          var gx1 = 720;
          var gy0 = 104;
          var gy1 = 330;

          function vToX(u) { return lerp(gx0, gx1, u); }
          function vToY(v) { return lerp(gy1, gy0, clamp01((v - 0.10) / 0.32)); }

          // Grid lines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yTicks = [0.15, 0.25, 0.35];
          for (var yi = 0; yi < yTicks.length; yi++) {
            var yPos = vToY(yTicks[yi]);
            ctx.beginPath();
            ctx.moveTo(gx0, yPos);
            ctx.lineTo(gx1, yPos);
            ctx.stroke();
            drawMath(ctx, Math.round(yTicks[yi] * 100) + '\\%', gx0 - 10, yPos, {
              size: 10.5, color: C.slate, align: 'right', baseline: 'middle'
            });
          }

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(gx0, gy0 - 8);
          ctx.lineTo(gx0, gy1);
          ctx.lineTo(gx1, gy1);
          ctx.stroke();

          // Crisis onset vertical band
          var cBandX0 = vToX(0.45);
          var cBandX1 = vToX(0.62);
          var pBand = easeOutCubic(seg(p, 0.04, 0.14));
          if (pBand > 0.01) {
            ctx.fillStyle = 'rgba(251,113,133,' + (0.10 * pBand) + ')';
            fillRectSafe(ctx, cBandX0, gy0, cBandX1 - cBandX0, gy1 - gy0);
          }

          // Draw Realized RV5 (white dashed)
          var pCurve = easeOutCubic(seg(p, 0.03, 0.22));
          var maxIdx = Math.floor(pCurve * (VOL_SERIES.length - 1));
          if (maxIdx >= 1) {
            ctx.save();
            ctx.strokeStyle = 'rgba(248,250,252,0.55)';
            ctx.lineWidth = 1.6;
            setDashSafe(ctx, [4, 4]);
            ctx.beginPath();
            for (var i0 = 0; i0 <= maxIdx; i0++) {
              var pt0 = VOL_SERIES[i0];
              if (i0 === 0) ctx.moveTo(vToX(pt0.u), vToY(pt0.rv));
              else ctx.lineTo(vToX(pt0.u), vToY(pt0.rv));
            }
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();

            // EWMA (blue)
            ctx.strokeStyle = C.blue;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            for (var i1 = 0; i1 <= maxIdx; i1++) {
              var pt1 = VOL_SERIES[i1];
              if (i1 === 0) ctx.moveTo(vToX(pt1.u), vToY(pt1.ewma));
              else ctx.lineTo(vToX(pt1.u), vToY(pt1.ewma));
            }
            ctx.stroke();

            // HAR-RV (gold)
            var pHar = easeOutCubic(seg(p, 0.08, 0.24));
            var maxHar = Math.floor(pHar * (VOL_SERIES.length - 1));
            if (maxHar >= 1) {
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 2.1;
              ctx.beginPath();
              for (var i2 = 0; i2 <= maxHar; i2++) {
                var pt2 = VOL_SERIES[i2];
                if (i2 === 0) ctx.moveTo(vToX(pt2.u), vToY(pt2.har));
                else ctx.lineTo(vToX(pt2.u), vToY(pt2.har));
              }
              ctx.stroke();
            }

            // Chronos-2 LoRA (emerald)
            var pCh2 = easeOutCubic(seg(p, 0.14, 0.27));
            var maxCh2 = Math.floor(pCh2 * (VOL_SERIES.length - 1));
            if (maxCh2 >= 1) {
              ctx.strokeStyle = C.emeraldBright;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              for (var i3 = 0; i3 <= maxCh2; i3++) {
                var pt3 = VOL_SERIES[i3];
                if (i3 === 0) ctx.moveTo(vToX(pt3.u), vToY(pt3.ch2));
                else ctx.lineTo(vToX(pt3.u), vToY(pt3.ch2));
              }
              ctx.stroke();
              var endPt3 = VOL_SERIES[maxCh2];
              drawGlowDot(ctx, vToX(endPt3.u), vToY(endPt3.ch2), 4.0, C.emeraldBright, 0.7);
            }
          }

          // Top pills (drawn AFTER curves)
          drawPill(ctx, 44, 34, 214, 48, 'rgba(96,165,250,0.55)', act1A);
          drawMath(ctx, 'EWMA 单尺度指数衰减', 151, 50, {
            size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$\\sigma_t^2 = \\lambda \\sigma_{t-1}^2 + (1-\\lambda) r_{t-1}^2$', 151, 69, {
            size: 10.6, color: C.text, align: 'center', baseline: 'middle'
          });

          var pPillHar = easeOutCubic(seg(p, 0.08, 0.15));
          drawPill(ctx, 276, 34, 224, 48, 'rgba(247,183,49,0.55)', act1A * pPillHar);
          if (pPillHar > 0.01) {
            drawMath(ctx, 'HAR-RV 多尺度线性回归', 388, 50, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\text{RV}_d + \\text{RV}_w + \\text{RV}_m$ 线性外推', 388, 69, {
              size: 10.6, color: C.text, align: 'center', baseline: 'middle'
            });
          }

          var pPillCh2 = easeOutCubic(seg(p, 0.14, 0.21));
          drawPill(ctx, 518, 34, 218, 48, 'rgba(52,211,153,0.65)', act1A * pPillCh2);
          if (pPillCh2 > 0.01) {
            drawMath(ctx, 'Chronos-2 LoRA 多变量', 627, 50, {
              size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '双轴注意力 + $11$ 维因果协变量', 627, 69, {
              size: 10.6, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }

          // Bottom summary pill
          var pBot1 = easeOutCubic(seg(p, 0.20, 0.28));
          if (pBot1 > 0.01) {
            drawPill(ctx, 84, 360, 612, 42, 'rgba(251,113,133,0.55)', act1A * pBot1);
            drawMath(ctx, '危机脉冲对比：单变量外推滞后低估尖峰，Chronos-2 依托前瞻协变量提前抬升响应', 390, 381, {
              size: 12.2, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): 11-Dim Causal Covariates Complementarity
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.34, 0.395));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var optItems = [
            { sym: '$\\text{IV}_{\\text{atm},t}$', name: '平值认沽隐波' },
            { sym: '$\\Delta\\text{IV}_{\\text{P-C}}$', name: '认沽认购价差' },
            { sym: '$\\text{Skew}_{\\text{OTM}}$', name: '虚值左尾偏度' },
            { sym: '$\\text{Slope}_{\\text{term}}$', name: '隐波期限斜率' },
            { sym: '$\\ln\\text{PCR}_{\\text{vol}}$', name: '成交量情绪比' },
            { sym: '$\\ln\\text{PCR}_{\\text{oi}}$', name: '持仓量情绪比' }
          ];

          var futItems = [
            { sym: '$b_{\\text{IH}}$', name: 'IH 期货年化贴水' },
            { sym: '$b_{\\text{IF}}$', name: 'IF 期货年化贴水' },
            { sym: '$r_f$', name: '1年期 SHIBOR' },
            { sym: '$\\ln\\text{Vol}_{50}$', name: '50ETF 对数成交' },
            { sym: '$\\text{RV}_{20,\\text{ann}}$', name: '20日年化波动' }
          ];

          var hubX = 524;
          var hubY = 204;

          // Draw connecting arrows from left covariates to Group Self-Attention Hub
          var pFlow = easeOutCubic(seg(p, 0.42, 0.56));
          for (var oi = 0; oi < optItems.length; oi++) {
            var oy2 = 76 + oi * 38;
            if (pFlow > 0.05) {
              drawArrow(ctx, 234, oy2, hubX - 92, hubY - 22 + oi * 6, 'rgba(247,183,49,0.58)', 1.5, 6, null);
            }
          }
          for (var fi = 0; fi < futItems.length; fi++) {
            var fy2 = 166 + fi * 42;
            if (pFlow > 0.05) {
              drawArrow(ctx, 422, fy2, hubX - 18, hubY + 56, 'rgba(96,165,250,0.55)', 1.5, 6, [3, 3]);
            }
          }

          // Output arrow from Hub to dual targets
          var pOutArrow = easeOutCubic(seg(p, 0.52, 0.62));
          if (pOutArrow > 0.05) {
            drawArrow(ctx, hubX + 90, hubY, 646, hubY, C.emeraldBright, 2.4, 8, null);
          }

          // Left column: 6 Option covariates pills (drawn AFTER arrows)
          drawPill(ctx, 28, 30, 206, 28, 'rgba(247,183,49,0.65)', act2A);
          drawMath(ctx, '6 维期权曲面与情绪协变量', 131, 44, {
            size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          for (var oi2 = 0; oi2 < optItems.length; oi2++) {
            var oAlpha = easeOutCubic(seg(p, 0.36 + oi2 * 0.015, 0.42 + oi2 * 0.015));
            var yBox = 62 + oi2 * 38;
            drawPill(ctx, 28, yBox, 206, 30, 'rgba(247,183,49,0.42)', act2A * oAlpha);
            drawMath(ctx, optItems[oi2].sym, 76, yBox + 15, {
              size: 11.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, optItems[oi2].name, 172, yBox + 15, {
              size: 10.8, color: C.text, align: 'center', baseline: 'middle'
            });
          }

          // Middle-left column: 5 Futures/Macro covariates pills
          drawPill(ctx, 248, 118, 174, 28, 'rgba(96,165,250,0.65)', act2A);
          drawMath(ctx, '5 维基差与流动性', 335, 132, {
            size: 11.2, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          for (var fi2 = 0; fi2 < futItems.length; fi2++) {
            var fAlpha = easeOutCubic(seg(p, 0.39 + fi2 * 0.015, 0.45 + fi2 * 0.015));
            var yFBox = 152 + fi2 * 40;
            drawPill(ctx, 248, yFBox, 174, 32, 'rgba(96,165,250,0.42)', act2A * fAlpha);
            drawMath(ctx, futItems[fi2].sym, 288, yFBox + 16, {
              size: 11.0, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, futItems[fi2].name, 368, yFBox + 16, {
              size: 10.4, color: C.text, align: 'center', baseline: 'middle'
            });
          }

          // Center Hub: Group Self-Attention (no RoPE)
          drawPill(ctx, hubX - 88, hubY - 52, 176, 104, 'rgba(167,139,250,0.72)', act2A);
          drawMath(ctx, '跨变量组注意力', hubX, hubY - 26, {
            size: 12.8, color: C.violetBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$13 \\times 18 \\times 768$', hubX, hubY - 2, {
            size: 12.0, color: C.ivory, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '无 RoPE 排列对称', hubX, hubY + 22, {
            size: 10.8, color: C.slate, align: 'center', baseline: 'middle'
          });

          // Right output target pill
          drawPill(ctx, 648, hubY - 52, 98, 104, 'rgba(52,211,153,0.72)', act2A * pOutArrow);
          if (pOutArrow > 0.01) {
            drawMath(ctx, '条件尺度', 697, hubY - 26, {
              size: 12.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\hat{\\sigma}_{\\text{spot}}$', 697, hubY + 2, {
              size: 13.5, color: C.ivory, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\hat{\\sigma}_{50}$', 697, hubY + 26, {
              size: 13.5, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }

          // Bottom complementarity note
          drawPill(ctx, 56, 368, 668, 38, 'rgba(52,211,153,0.55)', act2A);
          drawMath(ctx, '因果互补：期权与期货前瞻信号仅输入历史窗口 $[t-251, t]$，未来 $5$ 日协变量严格留空', 390, 387, {
            size: 12.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): QLIKE Gain & Dual-Asset Correlation Proof
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.68, 0.735));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          // Left panel: QLIKE comparison bars (0.648 vs 0.591)
          var qlLeft = 64;
          var qlRight = 368;
          var qlBaseY = 316;
          var qlMaxH = 170; // corresponds to QLIKE = 0.80

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var qGuides = [0.25, 0.50, 0.75];
          for (var qi = 0; qi < qGuides.length; qi++) {
            var qy = qlBaseY - (qGuides[qi] / 0.80) * qlMaxH;
            ctx.beginPath();
            ctx.moveTo(qlLeft, qy);
            ctx.lineTo(qlRight, qy);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(qlLeft, qlBaseY - qlMaxH - 12);
          ctx.lineTo(qlLeft, qlBaseY);
          ctx.lineTo(qlRight, qlBaseY);
          ctx.stroke();

          var pBars = easeOutCubic(seg(p, 0.72, 0.84));
          var bw = 74;
          var bx1 = 110;
          var bx2 = 244;
          var bh1 = (0.648 / 0.80) * qlMaxH * pBars;
          var bh2 = (0.591 / 0.80) * qlMaxH * pBars;

          ctx.fillStyle = 'rgba(96,165,250,0.45)';
          fillRectSafe(ctx, bx1, qlBaseY - bh1, bw, bh1);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, bx1, qlBaseY - bh1, bw, bh1);

          ctx.fillStyle = 'rgba(52,211,153,0.52)';
          fillRectSafe(ctx, bx2, qlBaseY - bh2, bw, bh2);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.8;
          strokeRectSafe(ctx, bx2, qlBaseY - bh2, bw, bh2);

          if (pBars > 0.3) {
            drawMath(ctx, '$0.648$', bx1 + bw * 0.5, qlBaseY - bh1 - 14, {
              size: 13.5, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$0.591$', bx2 + bw * 0.5, qlBaseY - bh2 - 14, {
              size: 14.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'Chronos-Bolt', bx1 + bw * 0.5, qlBaseY + 16, {
              size: 11.2, color: C.text, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'Chronos-2 LoRA', bx2 + bw * 0.5, qlBaseY + 16, {
              size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawArrow(ctx, bx1 + bw + 14, qlBaseY - bh1, bx1 + bw + 14, qlBaseY - bh2, C.goldBright, 1.8, 6, null);
            drawMath(ctx, '$-8.8\\%$', bx1 + bw + 34, (qlBaseY - bh1 + qlBaseY - bh2) * 0.5, {
              size: 11.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });
          }

          // Right panel: Dual-asset RV5 correlation bars (0.797 & 0.820)
          var crLeft = 424;
          var crRight = 724;
          var crBaseY = 316;
          var crMaxH = 170; // corr = 1.0

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var cGuides = [0.4, 0.8];
          for (var ci = 0; ci < cGuides.length; ci++) {
            var cy = crBaseY - cGuides[ci] * crMaxH;
            ctx.beginPath();
            ctx.moveTo(crLeft, cy);
            ctx.lineTo(crRight, cy);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(crLeft, crBaseY - crMaxH - 12);
          ctx.lineTo(crLeft, crBaseY);
          ctx.lineTo(crRight, crBaseY);
          ctx.stroke();

          var cx1 = 472;
          var cx2 = 602;
          var ch1 = 0.797 * crMaxH * pBars;
          var ch2 = 0.820 * crMaxH * pBars;

          ctx.fillStyle = 'rgba(247,183,49,0.48)';
          fillRectSafe(ctx, cx1, crBaseY - ch1, bw, ch1);
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, cx1, crBaseY - ch1, bw, ch1);

          ctx.fillStyle = 'rgba(167,139,250,0.48)';
          fillRectSafe(ctx, cx2, crBaseY - ch2, bw, ch2);
          ctx.strokeStyle = C.violetBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, cx2, crBaseY - ch2, bw, ch2);

          if (pBars > 0.3) {
            drawMath(ctx, '$0.797$', cx1 + bw * 0.5, crBaseY - ch1 - 14, {
              size: 13.8, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$0.820$', cx2 + bw * 0.5, crBaseY - ch2 - 14, {
              size: 13.8, color: C.violetBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '510880 红利底仓', cx1 + bw * 0.5, crBaseY + 16, {
              size: 11.2, color: C.text, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '510050 对冲标的', cx2 + bw * 0.5, crBaseY + 16, {
              size: 11.2, color: C.text, align: 'center', baseline: 'middle'
            });
          }

          // Top and bottom pills (drawn AFTER bars and axes)
          drawPill(ctx, 64, 52, 304, 34, 'rgba(52,211,153,0.55)', act3In);
          drawMath(ctx, '全样本情景 QLIKE（越低越准）', 216, 69, {
            size: 12.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 424, 52, 300, 34, 'rgba(247,183,49,0.55)', act3In);
          drawMath(ctx, '预测尺度 vs 真实 $\\text{RV}_5$ 相关系数', 574, 69, {
            size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          var pBot3 = easeOutCubic(seg(p, 0.80, 0.90));
          if (pBot3 > 0.01) {
            drawPill(ctx, 64, 364, 660, 38, 'rgba(52,211,153,0.65)', act3In * pBot3);
            drawMath(ctx, 'DM 检验双侧显著性 $p = 0.039 < 0.05$：11 维因果协变量显著提升双标的危机波动率校准精度', 394, 383, {
              size: 12.0, color: C.ivory, align: 'center', baseline: 'middle'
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
