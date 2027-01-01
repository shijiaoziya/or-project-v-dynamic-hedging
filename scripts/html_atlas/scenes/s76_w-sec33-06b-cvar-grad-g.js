/**
 * Scene 76 (#w-sec33-06b-cvar-grad-g): 原点处的 CVaR 次梯度 g
 * Section 3.4.4 — 3-Beat, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 尾部名单稳定不变
 *   - 25 个情景按损失排序的柱状图，最差 15 个（#1..#15）以深红/橙色高亮，
 *     与 #16 之间存在明显断层（L_(15) > L_(16)）。
 *   - 原点附近微幅摆动 x_t = 0 ± Δx，柱高轻微晃动，但最差 15 名边框始终不变。
 *
 * Act 2 (p = 0.34..0.68): 提炼梯度 g 与对冲方向 -g
 *   - 将最差 15 个情景的衍生品收益向量（平均期货 -5.76%、认沽 +4.32%）投射到二维平面，
 *     求平均并取负，生长出橙色梯度箭头 g = (+0.0576, -0.0432)^T 与相反方向的
 *     翡翠色对冲箭头 -g = (-0.0576, +0.0432)^T（做空期货 + 买入认沽）。
 *
 * Act 3 (p = 0.68..1.00): 单位对冲收益 vs 5% 鲁棒惩罚成本门槛
 *   - 沿 -g 放置单位长度对冲 x_t = (-0.8, +0.6)^T（||x_t||_2 = 1），
 *     右侧并排柱状对比：危机期尾损削减 0.0576*0.8 + 0.0432*0.6 = 0.072 = ||g||_2，
 *     平静期 0.018，金色门槛线 ρ = 0.05（鲁棒惩罚成本 5%）。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-06b-cvar-grad-g']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  // Visual Bible Section 1.2 lifetime color mapping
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
      text: '在零仓位 $x_t = (0, 0)^\\top$ 附近，将各情景按损失从大到小排序：最差 $15$ 个情景 $L_{(1)} \\dots L_{(15)}$ 与第 $16$ 名之间存在清晰断层。即使仓位在原点附近微幅摆动 $\\pm\\Delta x$，尾部 $15$ 个情景的成员集合依然保持不变。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '把这 $15$ 个最差情景的衍生品收益向量（平均期货 $-5.76\\%$、认沽 $+4.32\\%$）投射到二维平面，求平均并取负，就得到唯一的 CVaR 梯度 $g = (+0.0576, -0.0432)^\\top$；而相反的对冲方向 $-g$ 正好指向「做空期货 + 买入认沽」。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '沿 $-g$ 放置单位长度对冲 $x_t = (-0.8, +0.6)^\\top$（$\\|x_t\\|_2 = 1$）：危机期每单位可削减尾损 $0.0576\\times 0.8 + 0.0432\\times 0.6 = 0.072 = \\|g\\|_2$，远超 $\\rho = 5\\%$ 的鲁棒惩罚成本门槛；平静期仅 $0.018$，因此保持零仓位。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Math & Easing Utilities
  // ---------------------------------------------------------------------------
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

  // Borderless radial dark halo behind floating text
  function drawDarkHalo(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var a = alpha !== undefined ? alpha : 1;
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.80 * a).toFixed(3) + ')');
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

  // Deterministic 25 ranked scenario losses (clear gap between #15 and #16)
  // Top 15: 0.088 down to 0.056; #16..#25: 0.041 down to 0.019
  var SCEN_LOSSES = [
    0.088, 0.085, 0.082, 0.079, 0.077,
    0.074, 0.072, 0.070, 0.068, 0.065,
    0.063, 0.061, 0.059, 0.057, 0.055,
    0.040, 0.038, 0.035, 0.033, 0.030,
    0.028, 0.025, 0.023, 0.021, 0.019
  ];

  // Deterministic wiggle sensitivities for Act 1 oscillation
  var SCEN_SENS = [
    0.18, -0.14, 0.22, -0.19, 0.12,
    -0.21, 0.16, -0.11, 0.20, -0.15,
    0.13, -0.18, 0.14, -0.12, 0.10,
    -0.14, 0.17, -0.12, 0.15, -0.16,
    0.11, -0.13, 0.15, -0.10, 0.12
  ];

  // 15 worst scenarios' derivative return vectors (futures, put)
  // Exact mean = (-0.0576, +0.0432)
  var TAIL_VECTORS = [
    { rf: -0.072, rp: 0.056 },
    { rf: -0.068, rp: 0.051 },
    { rf: -0.065, rp: 0.049 },
    { rf: -0.063, rp: 0.046 },
    { rf: -0.061, rp: 0.048 },
    { rf: -0.059, rp: 0.044 },
    { rf: -0.058, rp: 0.042 },
    { rf: -0.057, rp: 0.043 },
    { rf: -0.056, rp: 0.041 },
    { rf: -0.055, rp: 0.043 },
    { rf: -0.054, rp: 0.039 },
    { rf: -0.052, rp: 0.040 },
    { rf: -0.051, rp: 0.037 },
    { rf: -0.049, rp: 0.036 },
    { rf: -0.044, rp: 0.033 }
  ];

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-06b-cvar-grad-g'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var drawMath = root.drawMath;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync subtitle bar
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

        // Uniform 780x440 fit
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial deep-space atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // ACT 1 (p = 0.00..0.34): Ranked Loss Bars & Locked Top-15 Tail Set
        // ===================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.06));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.30, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var baseY = 360;
          var chartLeft = 66;
          var chartRight = 724;
          var barW = 18;
          var barGap = 5.5;
          var extraGap15 = 24; // clear gap between #15 and #16
          var maxH = 240;      // corresponds to loss = 0.095

          // Gentle oscillation x_t = 0 ± Δx after p = 0.11
          var oscAmp = easeOutCubic(seg(p, 0.11, 0.16));
          var dxOsc = oscAmp * 0.008 * Math.sin((p - 0.11) * Math.PI * 10.0);

          // Subtle horizontal grid lines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gi = 1; gi <= 4; gi++) {
            var gy = baseY - (gi * 0.02 / 0.095) * maxH;
            ctx.beginPath();
            ctx.moveTo(chartLeft - 8, gy);
            ctx.lineTo(chartRight, gy);
            ctx.stroke();
          }

          // Baseline axis
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(chartLeft - 10, baseY);
          ctx.lineTo(chartRight + 6, baseY);
          ctx.stroke();

          // Draw 25 ranked bars
          var x15Right = 0;
          var x16Left = 0;
          var y15Top = 0;
          var y16Top = 0;

          for (var bi = 0; bi < SCEN_LOSSES.length; bi++) {
            var barGrow = easeOutCubic(seg(p, 0.01 + bi * 0.003, 0.06 + bi * 0.003));
            var lossVal = SCEN_LOSSES[bi] + SCEN_SENS[bi] * dxOsc;
            var bh = Math.max(4, (lossVal / 0.095) * maxH * barGrow);
            var bx = chartLeft + bi * (barW + barGap) + (bi >= 15 ? extraGap15 : 0);
            var by = baseY - bh;
            var isTail = bi < 15;

            if (bi === 14) {
              x15Right = bx + barW;
              y15Top = by;
            }
            if (bi === 15) {
              x16Left = bx;
              y16Top = by;
            }

            if (isTail) {
              var grad = ctx.createLinearGradient(0, by, 0, baseY);
              grad.addColorStop(0, C.crimson);
              grad.addColorStop(1, 'rgba(251,146,60,0.48)');
              ctx.fillStyle = grad;
              ctx.fillRect(bx, by, barW, bh);
              ctx.strokeStyle = C.orangeBright;
              ctx.lineWidth = 1.0;
              ctx.strokeRect(bx, by, barW, bh);
            } else {
              ctx.fillStyle = 'rgba(100,116,139,0.38)';
              ctx.fillRect(bx, by, barW, bh);
              ctx.strokeStyle = 'rgba(148,163,184,0.42)';
              ctx.lineWidth = 0.8;
              ctx.strokeRect(bx, by, barW, bh);
            }
          }

          // Top-15 lock-in dashed box
          var boxAppear = easeOutCubic(seg(p, 0.07, 0.13));
          if (boxAppear > 0.01) {
            var lockX0 = chartLeft - 8;
            var lockX1 = x15Right + 8;
            var lockY0 = 112;
            var lockY1 = baseY + 6;
            ctx.save();
            ctx.globalAlpha = act1A * boxAppear;
            ctx.fillStyle = 'rgba(251,113,133,0.05)';
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.8;
            setDashSafe(ctx, [6, 4]);
            ctx.fillRect(lockX0, lockY0, lockX1 - lockX0, lockY1 - lockY0);
            ctx.strokeRect(lockX0, lockY0, lockX1 - lockX0, lockY1 - lockY0);
            setDashSafe(ctx, []);

            // Label above locked box
            var lockCx = (lockX0 + lockX1) * 0.5;
            drawPill(ctx, lockCx - 134, 68, 268, 30, 'rgba(251,113,133,0.58)', 1.0);
            drawMath(ctx, '最差 $15$ 个情景：尾部成员不变', lockCx, 83, {
              size: 13.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });

            // Gap marker between #15 and #16
            var gapX = (x15Right + x16Left) * 0.5;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(x15Right + 2, y15Top);
            ctx.lineTo(gapX + 12, y15Top);
            ctx.moveTo(x16Left - 2, y16Top);
            ctx.lineTo(gapX - 12, y16Top);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Vertical double-arrow showing gap
            drawArrow(ctx, gapX, y16Top - 2, gapX, y15Top + 2, C.goldBright, 1.8, 6, null);
            drawArrow(ctx, gapX, y15Top + 2, gapX, y16Top - 2, C.goldBright, 1.8, 6, null);

            drawPill(ctx, gapX + 10, (y15Top + y16Top) * 0.5 - 38, 108, 26, 'rgba(247,183,49,0.58)', 1.0);
            drawMath(ctx, '$L_{(15)} > L_{(16)}$', gapX + 64, (y15Top + y16Top) * 0.5 - 25, {
              size: 13.4, color: C.goldBright, align: 'center', baseline: 'middle'
            });

            // #15 and #16 tick labels under axis
            drawMath(ctx, '#15', x15Right - barW * 0.5, baseY + 22, {
              size: 11.8, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '#16', x16Left + barW * 0.5, baseY + 22, {
              size: 11.8, color: C.slate, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '#1', chartLeft + barW * 0.5, baseY + 22, {
              size: 11.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Origin oscillation opaque pill (top-right, drawn last)
          var oscLabelA = easeOutCubic(seg(p, 0.11, 0.17));
          if (oscLabelA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * oscLabelA;
            drawPill(ctx, 484, 34, 264, 110, 'rgba(251,146,60,0.52)', 1.0);
            drawMath(ctx, '原点微扰：$x_t = 0 \\pm \\Delta x$', 616, 56, {
              size: 13.4, color: C.ivory, align: 'center', baseline: 'middle'
            });
            // Mini oscillation bar
            var trackX = 556;
            var trackW = 120;
            var trackY = 86;
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(trackX, trackY);
            ctx.lineTo(trackX + trackW, trackY);
            ctx.stroke();
            var dotX = trackX + trackW * 0.5 + (dxOsc / 0.008) * 44;
            drawGlowDot(ctx, dotX, trackY, 4.2, C.goldBright, 0.55);

            drawMath(ctx, '局部线性化 $\\implies g$ 唯一确定', 616, 122, {
              size: 12.6, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): 2D Axis Plane -> g and Hedge Direction -g
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.385));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var axX = 390;
          var axY = 220;
          var scale2 = 2200; // 0.0576 -> ~126.7 px, 0.0432 -> ~95.0 px (clears top-left pill cleanly)

          function toP2(vx, vy) {
            return { x: axX + vx * scale2, y: axY - vy * scale2 };
          }

          // Subtle grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var g2 = -2; g2 <= 2; g2++) {
            if (g2 === 0) continue;
            var gx2 = axX + g2 * 0.04 * scale2;
            var gy2 = axY - g2 * 0.04 * scale2;
            ctx.beginPath();
            ctx.moveTo(gx2, 42);
            ctx.lineTo(gx2, 398);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(90, gy2);
            ctx.lineTo(690, gy2);
            ctx.stroke();
          }

          // Axes
          drawArrow(ctx, 110, axY, 675, axY, C.axis, 1.5, 7, null);
          drawArrow(ctx, axX, 395, axX, 45, C.axis, 1.5, 7, null);

          drawDarkHalo(ctx, 694, axY, 56, 16, act2A);
          drawMath(ctx, '期货分量', 694, axY, {
            size: 12.5, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, axX, 32, 56, 14, act2A);
          drawMath(ctx, '认沽分量', axX, 32, {
            size: 12.5, color: C.slate, align: 'center', baseline: 'middle'
          });

          // 15 worst scenarios' derivative return vectors in Q-II
          var pVecs = easeOutCubic(seg(p, 0.36, 0.44));
          if (pVecs > 0.01) {
            for (var vi = 0; vi < TAIL_VECTORS.length; vi++) {
              var tv = TAIL_VECTORS[vi];
              var pt = toP2(tv.rf * pVecs, tv.rp * pVecs);
              ctx.strokeStyle = 'rgba(251,113,133,0.34)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(axX, axY);
              ctx.lineTo(pt.x, pt.y);
              ctx.stroke();
              drawGlowDot(ctx, pt.x, pt.y, 2.8, C.crimsonBright, 0.35);
            }
          }

          // Average return vector r_bar = (-0.0576, +0.0432)
          var pAvg = easeOutCubic(seg(p, 0.43, 0.49));
          if (pAvg > 0.01) {
            var avgTip = toP2(-0.0576 * pAvg, 0.0432 * pAvg);
            drawArrow(ctx, axX, axY, avgTip.x, avgTip.y, C.crimson, 2.4, 9, [5, 3]);
            drawGlowDot(ctx, avgTip.x, avgTip.y, 4.0, C.crimsonBright, 0.55);

            var lblA = easeOutCubic(seg(p, 0.45, 0.49));
            if (lblA > 0.01) {
              drawPill(ctx, 26, 22, 286, 30, 'rgba(251,113,133,0.52)', act2A * lblA);
              ctx.save();
              ctx.globalAlpha = act2A * lblA;
              drawMath(ctx, '最差 $15$ 名平均收益：$(-5.76\\%, +4.32\\%)$', 169, 37, {
                size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Negate to grow ORANGE gradient g = (+0.0576, -0.0432) in Q-IV
          var pGrad = easeOutCubic(seg(p, 0.49, 0.57));
          if (pGrad > 0.01) {
            var gTip = toP2(0.0576 * pGrad, -0.0432 * pGrad);
            drawArrow(ctx, axX, axY, gTip.x, gTip.y, C.orange, 3.2, 11, null);
            drawGlowDot(ctx, gTip.x, gTip.y, 4.5, C.orangeBright, 0.65);

            var gLblA = easeOutCubic(seg(p, 0.52, 0.57));
            if (gLblA > 0.01) {
              drawPill(ctx, 492, 342, 256, 62, 'rgba(251,146,60,0.62)', act2A * gLblA);
              ctx.save();
              ctx.globalAlpha = act2A * gLblA;
              drawMath(ctx, '$g = (+0.0576, -0.0432)^\\top$', 620, 362, {
                size: 13.6, color: C.orangeBright, align: 'center', baseline: 'middle'
              });
              drawMath(ctx, '取负平均 $\\implies$ 尾部风险梯度', 620, 388, {
                size: 11.8, color: C.text, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Opposite EMERALD hedge arrow -g = (-0.0576, +0.0432) in Q-II
          var pHedge = easeOutCubic(seg(p, 0.56, 0.63));
          if (pHedge > 0.01) {
            var rTip = toP2(-0.0576 * pHedge, 0.0432 * pHedge);
            drawArrow(ctx, axX, axY, rTip.x, rTip.y, C.emerald, 3.4, 11, null);
            drawGlowDot(ctx, rTip.x, rTip.y, 4.8, C.emeraldBright, 0.7);

            var rLblA = easeOutCubic(seg(p, 0.58, 0.63));
            if (rLblA > 0.01) {
              drawPill(ctx, 26, 248, 256, 62, 'rgba(52,211,153,0.62)', act2A * rLblA);
              ctx.save();
              ctx.globalAlpha = act2A * rLblA;
              drawMath(ctx, '$-g = (-0.0576, +0.0432)^\\top$', 154, 268, {
                size: 13.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
              });
              drawMath(ctx, '最优对冲方向：做空期货 + 买入认沽', 154, 294, {
                size: 12.0, color: C.ivory, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          drawGlowDot(ctx, axX, axY, 3.5, C.ivory, 0.45);
          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.00): Unit Hedge x_t = (-0.8, +0.6) & Bar Comparison
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          // Left Panel: Unit Circle ||x_t||_2 = 1 and x_t = (-0.8, +0.6)^T along -g
          var cx3 = 205;
          var cy3 = 235;
          var rUnit = 104;

          // Axes for unit circle
          drawArrow(ctx, cx3 - 135, cy3, cx3 + 135, cy3, C.axis, 1.3, 6, null);
          drawArrow(ctx, cx3, cy3 + 135, cx3, cy3 - 135, C.axis, 1.3, 6, null);

          // Unit circle
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1.6;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.arc(cx3, cy3, rUnit, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Faint -g reference ray
          var pUnitVec = easeOutCubic(seg(p, 0.70, 0.77));
          var ux = cx3 - 0.8 * rUnit * pUnitVec;
          var uy = cy3 - 0.6 * rUnit * pUnitVec;

          // Dashed projection lines to (-0.8, +0.6)
          if (pUnitVec > 0.5) {
            ctx.strokeStyle = 'rgba(52,211,153,0.35)';
            ctx.lineWidth = 1.1;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(ux, uy);
            ctx.lineTo(ux, cy3);
            ctx.moveTo(ux, uy);
            ctx.lineTo(cx3, uy);
            ctx.stroke();
            setDashSafe(ctx, []);
          }

          drawArrow(ctx, cx3, cy3, ux, uy, C.emerald, 3.2, 10, null);
          drawGlowDot(ctx, ux, uy, 4.6, C.emeraldBright, 0.65);
          drawGlowDot(ctx, cx3, cy3, 3.2, C.ivory, 0.4);

          drawDarkHalo(ctx, cx3, 56, 138, 22, act3In);
          drawMath(ctx, '沿 $-g$ 取单位对冲：$x_t = (-0.8, +0.6)^\\top$', cx3, 56, {
            size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, cx3, 84, 96, 16, act3In);
          drawMath(ctx, '$\\|x_t\\|_2 = \\sqrt{0.8^2 + 0.6^2} = 1$', cx3, 84, {
            size: 12.5, color: C.text, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, cx3 + 52, cy3 + 122, 86, 15, act3In);
          drawMath(ctx, '单位圆 $\\|x\\|_2 = 1$', cx3 + 52, cy3 + 122, {
            size: 12, color: C.slate, align: 'center', baseline: 'middle'
          });

          // Right Panel: Side-by-side Bar Comparison vs rho = 0.05
          var barBaseY = 342;
          var barAreaLeft = 425;
          var barAreaRight = 720;
          var barAreaMaxH = 230; // corresponds to 0.085
          var maxVal = 0.085;

          // Y-axis and X-axis
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(barAreaLeft, barBaseY - barAreaMaxH - 12);
          ctx.lineTo(barAreaLeft, barBaseY);
          ctx.lineTo(barAreaRight, barBaseY);
          ctx.stroke();

          // Calm bar (0.018)
          var pCalmBar = easeOutCubic(seg(p, 0.74, 0.81));
          var calmH = (0.018 / maxVal) * barAreaMaxH * pCalmBar;
          var calmX = 472;
          var compBarW = 68;
          ctx.fillStyle = 'rgba(96,165,250,0.52)';
          ctx.fillRect(calmX, barBaseY - calmH, compBarW, calmH);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(calmX, barBaseY - calmH, compBarW, calmH);

          // Crisis bar (0.072)
          var pCrisisBar = easeOutCubic(seg(p, 0.77, 0.86));
          var crisisH = (0.072 / maxVal) * barAreaMaxH * pCrisisBar;
          var crisisX = 598;
          var crisisGrad = ctx.createLinearGradient(0, barBaseY - crisisH, 0, barBaseY);
          crisisGrad.addColorStop(0, C.emerald);
          crisisGrad.addColorStop(1, 'rgba(52,211,153,0.32)');
          ctx.fillStyle = crisisGrad;
          ctx.fillRect(crisisX, barBaseY - crisisH, compBarW, crisisH);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(crisisX, barBaseY - crisisH, compBarW, crisisH);

          // Gold threshold line rho = 0.05
          var pThresh = easeOutCubic(seg(p, 0.79, 0.85));
          if (pThresh > 0.01) {
            var rhoY = barBaseY - (0.05 / maxVal) * barAreaMaxH;
            ctx.save();
            ctx.globalAlpha = act3In * pThresh;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.2;
            setDashSafe(ctx, [7, 4]);
            ctx.beginPath();
            ctx.moveTo(barAreaLeft, rhoY);
            ctx.lineTo(lerp(barAreaLeft, barAreaRight, pThresh), rhoY);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Right edge 434 + 152 = 586 <= 590, strictly left of crisisX = 598 over calm bar whitespace
            drawPill(ctx, 434, rhoY - 46, 152, 40, 'rgba(247,183,49,0.65)', 1.0);
            drawMath(ctx, '鲁棒惩罚成本 $5\\%$', 510, rhoY - 34, {
              size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '（$\\rho = 0.05$）', 510, rhoY - 16, {
              size: 11.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Bar value labels & bottom labels
          var pBarLbl = easeOutCubic(seg(p, 0.82, 0.87));
          if (pBarLbl > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pBarLbl;

            drawDarkHalo(ctx, calmX + compBarW * 0.5, barBaseY - calmH - 16, 36, 14, act3In * pBarLbl);
            drawMath(ctx, '$0.018$', calmX + compBarW * 0.5, barBaseY - calmH - 16, {
              size: 13.5, color: C.blueBright, align: 'center', baseline: 'middle'
            });

            drawDarkHalo(ctx, crisisX + compBarW * 0.5, barBaseY - crisisH - 16, 56, 15, act3In * pBarLbl);
            drawMath(ctx, '$0.072 = \\|g\\|_2$', crisisX + compBarW * 0.5, barBaseY - crisisH - 16, {
              size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });

            drawDarkHalo(ctx, calmX + compBarW * 0.5, barBaseY + 20, 42, 14, act3In * pBarLbl);
            drawMath(ctx, '平静期', calmX + compBarW * 0.5, barBaseY + 20, {
              size: 13, color: C.text, align: 'center', baseline: 'middle'
            });

            drawDarkHalo(ctx, crisisX + compBarW * 0.5, barBaseY + 20, 42, 14, act3In * pBarLbl);
            drawMath(ctx, '危机期', crisisX + compBarW * 0.5, barBaseY + 20, {
              size: 13, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Final dot-product & decision opaque pills drawn LAST
          var pFinal = easeOutCubic(seg(p, 0.83, 0.885));
          if (pFinal > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pFinal;
            drawPill(ctx, 412, 40, 326, 32, 'rgba(248,250,252,0.40)', 1.0);
            drawMath(ctx, '$0.0576 \\times 0.8 + 0.0432 \\times 0.6 = 0.072$', 575, 56, {
              size: 13.0, color: C.ivory, align: 'center', baseline: 'middle'
            });

            drawPill(ctx, 396, 378, 358, 32, 'rgba(247,183,49,0.62)', 1.0);
            drawMath(ctx, '平静期 $0.018 < 0.05$（零仓） ｜ 危机期 $0.072 > 0.05$（建仓）', 575, 394, {
              size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle'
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
