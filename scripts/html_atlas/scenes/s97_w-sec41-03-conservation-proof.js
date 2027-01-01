/**
 * Scene 97 (#w-sec41-03-conservation-proof): 资金守恒恒等式与同合约无跳空检验
 * Section 4.1.3 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 双轨资金守恒检验
 *   - 资产端净值变化率 ΔV_t / V_{t-1} 与归因端 R_t^{net} = R_t^{gross} - C_t^{roll} - C_t^{rebal}
 *     逐日核对，全样本残差 < 10^{-10}。
 *
 * Act 2 (p = 0.34..0.68): 拼接连续合约伪跳空 vs 同合约收盘差分
 *   - 展示粗暴拼接连续期货在换月日注入虚假基差跳空 ΔBasis，
 *     对比同合约收盘价差分 r_t^{fut, real} 实现无跳空衔接。
 *
 * Act 3 (p = 0.68..1.00): 期权数据覆盖率与换月误差收口
 *   - 99.45% 真实交易所收盘价 + 0.55% 当日隐含波动率 BS 补全，
 *     换月日整体估值误差 < 10^{-12}。
 *
 * Registers: window.SCENE_STUDIO['w-sec41-03-conservation-proof']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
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
    axis: 'rgba(148,163,184,0.44)',
    grid: 'rgba(148,163,184,0.075)',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '第一重检验（资金守恒）：资产端净值变动与归因端 $R_t^{net} = R_t^{gross} - C_t^{roll} - C_t^{rebal}$ 双轨逐日核对，全周期对账残差严格小于 $10^{-10}$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '第二重检验（同合约无跳空）：直接拼接连续期货会在换月日注入虚假基差跳空；采用同合约收盘价差分 $r_t^{fut, real}$ 计算收益，彻底消除换月伪跳空。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '第三重检验（期权完备性）：$99.45\\%$ 采用交易所真实收盘价，仅 $0.55\\%$ 缺失报价以当日隐含波动率代入 BS 公式补全，换月结算误差小于 $10^{-12}$。'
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
    g.addColorStop(0, 'rgba(6,9,16,' + (0.82 * a).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.45 * a).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.45;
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
    var hl = Math.min(headLen || 9, len * 0.48);
    var hw = hl * 0.46;
    var sx = x2 - ux * (hl * 0.72);
    var sy = y2 - uy * (hl * 0.72);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 2.0;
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

  function drawPill(ctx, cx, cy, w, h, borderColor, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 1;
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = Math.min(12, h * 0.5);
    ctx.fillStyle = C.pillBg;
    ctx.strokeStyle = borderColor || C.axis;
    ctx.lineWidth = 1.4;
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
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec41-03-conservation-proof'] = function (el) {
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

        var bgGrad = ctx.createRadialGradient(390, 210, 30, 390, 210, 450);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // ACT 1 (p = 0.00..0.34): Dual-Track Balance Check (< 10^{-10})
        // ===================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.07));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.30, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var trackLeft = 110;
          var trackRight = 560;
          var yTrack1 = 135;
          var yTrack2 = 245;

          var flow = easeOutCubic(seg(p, 0.04, 0.20));
          drawArrow(ctx, trackLeft, yTrack1, lerp(trackLeft, trackRight, flow), yTrack1, C.blueBright, 3.0, 9, null);
          drawArrow(ctx, trackLeft, yTrack2, lerp(trackLeft, trackRight, flow), yTrack2, C.emeraldBright, 3.0, 9, null);

          drawDarkHalo(ctx, 335, yTrack1 - 24, 150, 16, act1A);
          drawMath(ctx, '轨道一（净值端）：$(V_t - V_{t-1}) / V_{t-1}$', 335, yTrack1 - 24, {
            size: 13.5, color: C.blueBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 335, yTrack2 + 26, 180, 16, act1A);
          drawMath(ctx, '轨道二（归因端）：$R_t^{net} = R_t^{gross} - C_t^{roll} - C_t^{rebal}$', 335, yTrack2 + 26, {
            size: 13.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Convergence bridge at right
          var bridgeA = easeOutCubic(seg(p, 0.16, 0.26));
          if (bridgeA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * bridgeA;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(trackRight + 10, yTrack1);
            ctx.lineTo(trackRight + 42, 190);
            ctx.lineTo(trackRight + 10, yTrack2);
            ctx.stroke();

            drawGlowDot(ctx, trackRight + 42, 190, 5.5, C.goldBright, 0.7);
            drawDarkHalo(ctx, 646, 174, 86, 16, act1A * bridgeA);
            drawMath(ctx, '逐日残差', 646, 174, {
              size: 12.5, color: C.slate, align: 'center', baseline: 'middle'
            });
            drawDarkHalo(ctx, 646, 204, 86, 18, act1A * bridgeA);
            drawMath(ctx, '$< 10^{-10}$', 646, 204, {
              size: 16.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Naive Continuous Stitch vs Same-Contract Diff
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.39));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.64, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var x0 = 96;
          var xRoll = 390;
          var x1 = 684;

          // Rollover vertical line
          ctx.strokeStyle = 'rgba(247,183,49,0.50)';
          ctx.lineWidth = 1.6;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(xRoll, 64);
          ctx.lineTo(xRoll, 342);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawDarkHalo(ctx, xRoll, 48, 72, 14, act2A);
          drawMath(ctx, '换月边界 $T_R$', xRoll, 48, {
            size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Top curve: Naive continuous stitch with fake jump
          var yTopBase = 148;
          var pCurve2 = easeOutCubic(seg(p, 0.38, 0.56));
          var xDraw = lerp(x0, x1, pCurve2);

          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(x0, yTopBase + 10);
          ctx.lineTo(Math.min(xRoll, xDraw), yTopBase - 8);
          if (xDraw > xRoll) {
            // Vertical fake basis jump
            ctx.lineTo(xRoll, yTopBase - 54);
            ctx.lineTo(xDraw, yTopBase - 68);
          }
          ctx.stroke();

          if (pCurve2 > 0.52) {
            drawGlowDot(ctx, xRoll, yTopBase - 8, 4.0, C.crimsonBright, 0.6);
            drawGlowDot(ctx, xRoll, yTopBase - 54, 4.0, C.crimsonBright, 0.6);
            drawPill(ctx, 545, 136, 256, 28, C.crimson, act2A);
            drawMath(ctx, '拼接连续合约：虚假跳空 $\\Delta$Basis', 545, 136, {
              size: 12.6, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }

          // Bottom curve: Same-contract close-to-close (zero fake jump)
          var yBotBase = 278;
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(x0, yBotBase + 10);
          ctx.lineTo(Math.min(xRoll, xDraw), yBotBase - 8);
          if (xDraw > xRoll) {
            ctx.lineTo(xDraw, yBotBase - 22);
          }
          ctx.stroke();

          if (pCurve2 > 0.52) {
            drawGlowDot(ctx, xRoll, yBotBase - 8, 4.6, C.emeraldBright, 0.7);
            drawDarkHalo(ctx, 540, 238, 146, 16, act2A);
            drawMath(ctx, '同合约收盘差分：$r_t^{fut, real}$ 平滑衔接', 540, 238, {
              size: 12.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.00): 99.45% Real + 0.55% BS Fill (< 10^{-12})
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.74));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          // Left: Stacked horizontal coverage bar
          var barX = 86;
          var barY = 148;
          var barW = 360;
          var barH = 38;
          var fillProg = easeOutCubic(seg(p, 0.72, 0.85));
          var realW = barW * 0.94 * fillProg; // visually clear 99.45% vs 0.55% sliver
          var bsW = barW * 0.06 * fillProg;

          ctx.fillStyle = 'rgba(52,211,153,0.58)';
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          ctx.fillRect(barX, barY, realW, barH);
          ctx.strokeRect(barX, barY, realW, barH);

          ctx.fillStyle = 'rgba(247,183,49,0.78)';
          ctx.strokeStyle = C.goldBright;
          ctx.fillRect(barX + realW, barY, bsW, barH);
          ctx.strokeRect(barX + realW, barY, bsW, barH);

          drawDarkHalo(ctx, barX + barW * 0.46, barY - 24, 148, 16, act3In);
          drawMath(ctx, '期权数据源：$99.45\\%$ 交易所实盘收盘', barX + barW * 0.46, barY - 24, {
            size: 13.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, barX + barW * 0.76, barY + barH + 26, 132, 16, act3In);
          drawMath(ctx, '$0.55\\%$ 活态隐波 BS 公式补全', barX + barW * 0.76, barY + barH + 26, {
            size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Right: Log-scale error convergence gauge
          var errProg = easeOutCubic(seg(p, 0.78, 0.90));
          if (errProg > 0.01) {
            var gx = 596;
            var gy = 168;
            ctx.save();
            ctx.globalAlpha = act3In * errProg;
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(gx, gy, 56, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * errProg);
            ctx.stroke();

            drawDarkHalo(ctx, gx, gy - 12, 54, 14, act3In * errProg);
            drawMath(ctx, '换月误差', gx, gy - 12, {
              size: 12.2, color: C.slate, align: 'center', baseline: 'middle'
            });
            drawDarkHalo(ctx, gx, gy + 14, 58, 16, act3In * errProg);
            drawMath(ctx, '$< 10^{-12}$', gx, gy + 14, {
              size: 16.0, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // Opaque Status Pill (drawn AFTER curves, zero overlap)
        // ===================================================================
        var pillText = '双轨对账残差 $< 10^{-10}$ · 资金严格守恒';
        var pillColor = C.goldBright;
        if (p >= 0.34 && p < 0.68) {
          pillText = '同合约差分 $r_t^{fut, real}$ · 消除换月虚假跳空';
          pillColor = C.emeraldBright;
        } else if (p >= 0.68) {
          pillText = '$99.45\\%$ 实盘 + $0.55\\%$ 活态 BS · 换月误差 $< 10^{-12}$';
          pillColor = C.blueBright;
        }
        drawPill(ctx, 390, 394, 420, 30, pillColor, 0.96);
        drawMath(ctx, pillText, 390, 394, {
          size: 12.6, color: pillColor, align: 'center', baseline: 'middle'
        });

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
