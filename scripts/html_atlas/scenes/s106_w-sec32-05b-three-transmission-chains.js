/**
 * Scene 106 (#w-sec32-05b-three-transmission-chains): 两期前瞻三条传导链与降换手机制
 * Section 3.2.5 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Chain 1 — 75% 10-day cumulative CVaR coupling W_{10} = W_1(x_t) + W_2(x_{t+1})
 * Act 2 (p = 0.34..0.68): Chain 2 — 0.80 Stage-2 return-trip turnover penalty curbing whipsaws today
 * Act 3 (p = 0.68..1.01): Chain 3 — T-5 rollover switch r_j = 1 & empirical 27.11x->14.25x, 0.48%->0.28%
 *
 * Registers: window.SCENE_STUDIO['w-sec32-05b-three-transmission-chains']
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
      text: '传导链 ①：占 $75\\%$ 权重的 $10$ 日累计尾部风险 $W_{10} = W_1(x_t) + W_2(x_{t+1})$ 将后 $5$ 日下杀路径直接耦合到今日，迫使 $x_t^*$ 提前布防。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '传导链 ②：非换月日 $x_{t+1} = x_t + u_{t+1}^+ - u_{t+1}^-$ 将后 $5$ 日 $0.80$ 折扣返程平仓费提前计入今日目标，主动滤除锯齿形噪声换仓。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '传导链 ③：$T-5$ 换月开关 $r_j = 1$ 串联「建旧约 + 强平旧约 + 开新约」三笔成本，在 $T-6$ 主动跳过旧约；实证年换手由 $27.11\\times$ 降至 $14.25\\times$，成本由 $0.48\\%$ 降至 $0.28\\%$。'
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

  function drawDarkHalo(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var a = alpha !== undefined ? alpha : 1;
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.85 * a).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.48 * a).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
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

  function drawPill(ctx, cx, cy, w, h, stroke, radius) {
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
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.25;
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
    ctx.lineWidth = lineWidth || 1.8;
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

  root.SCENE_STUDIO['w-sec32-05b-three-transmission-chains'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Chain 1 — 75% 10-day Cumulative CVaR Coupling
        // ===================================================================
        var act1A = easeOutCubic(seg(p, 0.00, 0.05)) * (1 - easeInOutCubic(seg(p, 0.30, 0.345)));
        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          // Two-stage cumulative path chart (Days 0..10)
          var cX0 = 72;
          var cXMid = 266;
          var cX1 = 462;
          var yZero = 178;

          // Shaded Stage 1 and Stage 2 regions
          ctx.fillStyle = 'rgba(96,165,250,0.06)';
          ctx.fillRect(cX0, 96, cXMid - cX0, 224);
          ctx.fillStyle = 'rgba(251,113,133,0.07)';
          ctx.fillRect(cXMid, 96, cX1 - cXMid, 224);

          // Vertical stage divider at Day 5
          ctx.strokeStyle = 'rgba(148,163,184,0.38)';
          ctx.lineWidth = 1.4;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(cXMid, 96);
          ctx.lineTo(cXMid, 326);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Zero axis & time axis
          drawArrow(ctx, cX0 - 10, yZero, cX1 + 18, yZero, C.axis, 1.5, 7, null);
          drawArrow(ctx, cX0, 328, cX0, 88, C.axis, 1.5, 7, null);

          // Mild scenario paths + tail crash paths in Stage 2
          var pDraw = easeOutCubic(seg(p, 0.04, 0.17));
          var paths = [
            { y5: -18, y10: -32, tail: false },
            { y5: -8, y10: -10, tail: false },
            { y5: 8, y10: 18, tail: false },
            { y5: 14, y10: 42, tail: false },
            { y5: 16, y10: 96, tail: true },
            { y5: 22, y10: 118, tail: true },
            { y5: 26, y10: 132, tail: true }
          ];

          for (var pi = 0; pi < paths.length; pi++) {
            var pt = paths[pi];
            ctx.strokeStyle = pt.tail ? C.crimson : 'rgba(148,163,184,0.36)';
            ctx.lineWidth = pt.tail ? 2.4 : 1.2;
            ctx.beginPath();
            ctx.moveTo(cX0, yZero);
            if (pDraw <= 0.5) {
              var u1 = pDraw * 2;
              ctx.lineTo(lerp(cX0, cXMid, u1), lerp(yZero, yZero + pt.y5, u1));
            } else {
              var u2 = (pDraw - 0.5) * 2;
              ctx.lineTo(cXMid, yZero + pt.y5);
              ctx.lineTo(lerp(cXMid, cX1, u2), lerp(yZero + pt.y5, yZero + pt.y10, u2));
            }
            ctx.stroke();
            if (pt.tail && pDraw > 0.95) {
              drawGlowDot(ctx, cX1, yZero + pt.y10, 3.8, C.crimsonBright, 0.6);
            }
          }

          // Backward feedback coupling arc from Stage 2 tail -> Day 0 x_t*
          var pBack = easeOutCubic(seg(p, 0.16, 0.25));
          if (pBack > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pBack;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.6;
            setDashSafe(ctx, [6, 4]);
            ctx.beginPath();
            ctx.moveTo(cX1 - 6, 304);
            ctx.quadraticCurveTo(266, 366, cX0 + 10, 200);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawArrow(ctx, cX0 + 20, 214, cX0 + 6, 194, C.goldBright, 2.4, 9, null);
            drawGlowDot(ctx, cX0, yZero, 5.2, C.emeraldBright, 0.72);
            ctx.restore();
          }

          // Right panel: Weight Bar (25% vs 75%) & coupling formula
          var wBarX = 526;
          var wBarW = 196;
          var wBarY = 164;
          var wBarH = 34;
          var pBar = easeOutCubic(seg(p, 0.08, 0.18));

          ctx.fillStyle = 'rgba(96,165,250,0.62)';
          ctx.fillRect(wBarX, wBarY, wBarW * 0.25 * pBar, wBarH);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(wBarX, wBarY, wBarW * 0.25 * pBar, wBarH);

          var x75 = wBarX + wBarW * 0.25 * pBar;
          var w75 = wBarW * 0.75 * pBar;
          var g75 = ctx.createLinearGradient(x75, 0, x75 + w75, 0);
          g75.addColorStop(0, C.crimson);
          g75.addColorStop(1, C.orange);
          ctx.fillStyle = g75;
          ctx.fillRect(x75, wBarY, w75, wBarH);
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(x75, wBarY, w75, wBarH);

          // Opaque dark pills drawn last
          drawPill(ctx, 266, 52, 376, 32, C.crimsonBright, 8);
          drawMath(ctx, '传导链 ①：$10$ 日累计尾部风险耦合（权重 $75\\%$）', 266, 52, {
            size: 13.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 168, 114, 152, 24, C.blue, 6);
          drawMath(ctx, '前 $5$ 日温和：$W_1(x_t)$', 168, 114, {
            size: 11.4, color: C.blueBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 364, 114, 166, 24, C.crimson, 6);
          drawMath(ctx, '后 $5$ 日连跌：$W_2(x_{t+1})$', 364, 114, {
            size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 268, 372, 316, 30, C.gold, 7);
          drawMath(ctx, '远端尾损倒逼今日 $x_t^*$ 提前布防，不待暴跌追空', 268, 372, {
            size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 624, 118, 224, 46, C.orange, 8);
          drawMath(ctx, '$W_{10} = W_1(x_t) + W_2(x_{t+1})$', 624, 118, {
            size: 12.6, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, wBarX + 24, wBarY + 50, 36, 12, act1A);
          drawMath(ctx, '$25\\%$', wBarX + 24, wBarY + 50, {
            size: 11.5, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, wBarX + 124, wBarY + 50, 68, 12, act1A);
          drawMath(ctx, '$75\\%$ 远端权重', wBarX + 124, wBarY + 50, {
            size: 11.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 624, 294, 226, 78, C.emerald, 8);
          drawMath(ctx, '风险目标权重分配', 624, 272, {
            size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$0.25\\,\\mathrm{CVaR}(-W_1) + 0.75\\,\\mathrm{CVaR}(-W_{10})$', 624, 304, {
            size: 10.6, color: C.text, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Chain 2 — 0.80 Stage-2 Return-Trip Penalty
        // ===================================================================
        var act2A = easeOutCubic(seg(p, 0.335, 0.38)) * (1 - easeInOutCubic(seg(p, 0.645, 0.685)));
        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var pX0 = 66;
          var pX1 = 456;
          var pBaseY = 324;
          var pTopY = 104;
          var tSteps = [0, 1, 2, 3, 4, 5, 6];
          function tx2(idx) {
            return pX0 + (idx / 6) * (pX1 - pX0);
          }
          function ty2(val) {
            return pBaseY - (val / 0.50) * (pBaseY - pTopY);
          }

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yVals2 = [0.15, 0.30, 0.45];
          for (var gi2 = 0; gi2 < yVals2.length; gi2++) {
            var gy2 = ty2(yVals2[gi2]);
            ctx.beginPath();
            ctx.moveTo(pX0, gy2);
            ctx.lineTo(pX1, gy2);
            ctx.stroke();
          }

          drawArrow(ctx, pX0 - 8, pBaseY, pX1 + 14, pBaseY, C.axis, 1.5, 7, null);
          drawArrow(ctx, pX0, pBaseY + 8, pX0, pTopY - 14, C.axis, 1.5, 7, null);

          // Noisy single-period whipsaw path (crimson) vs smooth two-period path (emerald)
          var whipVals = [0.06, 0.38, 0.10, 0.42, 0.12, 0.36, 0.10];
          var smoothVals = [0.06, 0.14, 0.14, 0.16, 0.16, 0.15, 0.12];

          var pLine = easeOutCubic(seg(p, 0.37, 0.54));
          var maxSeg = pLine * (tSteps.length - 1);

          // Draw whipsaw path
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.4;
          setDashSafe(ctx, [6, 4]);
          ctx.beginPath();
          for (var wi2 = 0; wi2 < tSteps.length; wi2++) {
            if (wi2 === 0) {
              ctx.moveTo(tx2(0), ty2(whipVals[0]));
            } else if (wi2 <= maxSeg) {
              ctx.lineTo(tx2(wi2), ty2(whipVals[wi2]));
            } else {
              var fracW = maxSeg - (wi2 - 1);
              if (fracW > 0) {
                ctx.lineTo(lerp(tx2(wi2 - 1), tx2(wi2), fracW), lerp(ty2(whipVals[wi2 - 1]), ty2(whipVals[wi2]), fracW));
              }
              break;
            }
          }
          ctx.stroke();
          setDashSafe(ctx, []);

          // Draw smooth two-period path
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (var smi = 0; smi < tSteps.length; smi++) {
            if (smi === 0) {
              ctx.moveTo(tx2(0), ty2(smoothVals[0]));
            } else if (smi <= maxSeg) {
              ctx.lineTo(tx2(smi), ty2(smoothVals[smi]));
            } else {
              var fracS = maxSeg - (smi - 1);
              if (fracS > 0) {
                ctx.lineTo(lerp(tx2(smi - 1), tx2(smi), fracS), lerp(ty2(smoothVals[smi - 1]), ty2(smoothVals[smi]), fracS));
              }
              break;
            }
          }
          ctx.stroke();

          // Highlight one whipsaw round-trip cost arc
          var arcA = easeOutCubic(seg(p, 0.48, 0.58));
          if (arcA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * arcA;
            drawGlowDot(ctx, tx2(1), ty2(whipVals[1]), 4.5, C.crimsonBright, 0.7);
            drawGlowDot(ctx, tx2(2), ty2(whipVals[2]), 4.5, C.orangeBright, 0.7);
            drawArrow(ctx, tx2(1) + 4, ty2(whipVals[1]) + 8, tx2(2) - 4, ty2(whipVals[2]) - 8, C.goldBright, 2.2, 8, null);
            drawPill(ctx, 152, 108, 136, 26, C.gold, 6);
            drawMath(ctx, '返程平仓费 $0.80\\times$', 152, 108, {
              size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Opaque dark pills drawn last
          drawPill(ctx, 260, 52, 368, 32, C.orangeBright, 8);
          drawMath(ctx, '传导链 ②：$0.80$ 第 $2$ 期返程换手惩罚抑制噪声锯齿', 260, 52, {
            size: 12.8, color: C.orangeBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 362, 108, 174, 24, C.crimson, 6);
          drawMath(ctx, '单期短视：高频来回锯齿', 362, 108, {
            size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 340, 294, 196, 24, C.emerald, 6);
          drawMath(ctx, '两期前瞻：今日主动克制滤波', 340, 294, {
            size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Right side equation & mechanism pills
          drawPill(ctx, 616, 118, 246, 76, C.blueBright, 9);
          drawMath(ctx, '非换月日跨期状态方程 ($r = 0$)', 616, 96, {
            size: 11.8, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$x_{t+1} = x_t + u_{t+1}^+ - u_{t+1}^-$', 616, 130, {
            size: 13.4, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 616, 224, 246, 80, C.orange, 9);
          drawMath(ctx, '第 ④ 项返程折扣惩罚', 616, 200, {
            size: 11.8, color: C.orangeBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$0.80\\,\\alpha c_t^\\top (u_{t+1}^+ + u_{t+1}^-)$', 616, 234, {
            size: 12.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 616, 336, 246, 74, C.emerald, 9);
          drawMath(ctx, '今日盲目拉高 → 明日必付返程费', 616, 318, {
            size: 11.5, color: C.text, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$\\implies$ 源头过滤无效折返调仓', 616, 348, {
            size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 260, 366, 116, 14, act2A);
          drawMath(ctx, '交易日推进（$|x_t|$ 仓位轨迹）', 260, 366, {
            size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): Chain 3 — T-5 Rollover r_j=1 & Empirical Payoff
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          // Left diagram: T-6 -> T-5 rollover switch & 3-fee chain vs smart skip
          drawPill(ctx, 238, 50, 386, 32, C.purple, 8);
          drawMath(ctx, '传导链 ③：$T-5$ 换月开关 $r_j = 1$ 与实证降换手', 238, 50, {
            size: 13, color: C.purple, align: 'center', baseline: 'middle'
          });

          // Timeline bar
          var tY = 148;
          drawArrow(ctx, 56, tY, 424, tY, C.axis, 1.8, 8, null);
          drawGlowDot(ctx, 118, tY, 5.5, C.orangeBright, 0.7);
          drawGlowDot(ctx, 264, tY, 6.2, C.crimsonBright, 0.8);
          drawGlowDot(ctx, 388, tY, 5.5, C.emeraldBright, 0.7);

          drawPill(ctx, 118, 112, 86, 26, C.orange, 6);
          drawMath(ctx, '$T-6$ 日', 118, 112, { size: 12, color: C.orangeBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 264, 112, 134, 26, C.crimsonBright, 6);
          drawMath(ctx, '$T-5$（$r_j = 1$）', 264, 112, { size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 388, 112, 86, 26, C.emerald, 6);
          drawMath(ctx, '新合约', 388, 112, { size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle' });

          // Cut inheritance marker at T-5
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.0;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(264, 158);
          ctx.lineTo(264, 214);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Top path (naive 3 fees)
          drawPill(ctx, 240, 214, 372, 66, C.crimson, 8);
          drawMath(ctx, '若在 $T-6$ 建旧约 → 触发三笔串联费用：', 240, 198, {
            size: 11.6, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '③ 建旧约 $+$ ⑤ 强平旧约 $1.00\\,\\alpha c_{t,j}|x_{t,j}|$ $+$ ④ 重开新约', 240, 228, {
            size: 11.2, color: C.text, align: 'center', baseline: 'middle'
          });

          // Bottom path (two-period smart skip)
          var skipA = easeOutCubic(seg(p, 0.75, 0.84));
          if (skipA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * skipA;
            drawPill(ctx, 240, 326, 372, 74, C.emerald, 8);
            drawMath(ctx, '两期优化器透视 $(1 - r_j)x_{t,j} = 0$ 断连约束', 240, 308, {
              size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$T-6$ 自动跳过旧约 → $T-5$ 一步建新约（仅付 1 笔）', 240, 342, {
              size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Right side: Empirical Dual Bar Charts (Turnover & Cost)
          var bProg = easeOutCubic(seg(p, 0.76, 0.90));
          var rBase1 = 216;
          var rBase2 = 382;

          // Group 1: Annual Turnover 27.11x -> 14.25x
          drawMath(ctx, '年化换手率（单期 → 两期）', 606, 62, {
            size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(494, rBase1);
          ctx.lineTo(722, rBase1);
          ctx.stroke();

          var hTurn1 = 114 * bProg;
          var hTurn2 = (14.25 / 27.11) * 114 * bProg;
          ctx.fillStyle = 'rgba(251,113,133,0.58)';
          ctx.fillRect(528, rBase1 - hTurn1, 56, hTurn1);
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(528, rBase1 - hTurn1, 56, hTurn1);

          ctx.fillStyle = 'rgba(52,211,153,0.62)';
          ctx.fillRect(628, rBase1 - hTurn2, 56, hTurn2);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(628, rBase1 - hTurn2, 56, hTurn2);

          if (bProg > 0.5) {
            drawMath(ctx, '$27.11\\times$', 556, rBase1 - hTurn1 - 14, { size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$14.25\\times$', 656, rBase1 - hTurn2 - 14, { size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawArrow(ctx, 592, rBase1 - hTurn1 + 18, 624, rBase1 - hTurn2 - 6, C.goldBright, 1.8, 7, null);
          }

          // Group 2: Annual Trading Cost 0.48% -> 0.28%
          drawMath(ctx, '年化交易成本（单期 → 两期）', 606, 246, {
            size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(494, rBase2);
          ctx.lineTo(722, rBase2);
          ctx.stroke();

          var hCost1 = 96 * bProg;
          var hCost2 = (0.28 / 0.48) * 96 * bProg;
          ctx.fillStyle = 'rgba(251,146,60,0.58)';
          ctx.fillRect(528, rBase2 - hCost1, 56, hCost1);
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(528, rBase2 - hCost1, 56, hCost1);

          ctx.fillStyle = 'rgba(52,211,153,0.62)';
          ctx.fillRect(628, rBase2 - hCost2, 56, hCost2);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(628, rBase2 - hCost2, 56, hCost2);

          if (bProg > 0.5) {
            drawMath(ctx, '$0.48\\%$', 556, rBase2 - hCost1 - 14, { size: 12, color: C.orangeBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$0.28\\%$', 656, rBase2 - hCost2 - 14, { size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawArrow(ctx, 592, rBase2 - hCost1 + 16, 624, rBase2 - hCost2 - 6, C.goldBright, 1.8, 7, null);
          }

          drawMath(ctx, '单期模型', 556, rBase2 + 16, { size: 11, color: C.slate, align: 'center', baseline: 'middle' });
          drawMath(ctx, '两期前瞻', 656, rBase2 + 16, { size: 11, color: C.emeraldBright, align: 'center', baseline: 'middle' });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
