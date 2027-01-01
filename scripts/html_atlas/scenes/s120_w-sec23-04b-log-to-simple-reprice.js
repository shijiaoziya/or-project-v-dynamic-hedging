/**
 * Scene 120 (#w-sec23-04b-log-to-simple-reprice): 对数情景还原、期货盯市与 BS 期权全重定价矩阵
 * Section 2.3.4 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Exact exponential mapping h = exp(r) - 1 from log-return
 *   scenarios to simple discrete spot returns (-4.60% -> -4.50%, -24.99% -> -22.11%)
 *   for strict portfolio NAV conservation.
 * Act 2 (p = 0.34..0.68): Dual-derivative repricing per scenario: Futures MTM P&L (-5.00%)
 *   and Black-Scholes Put full repricing (+4.25%) from updated (S_{t+5}=2.85, IV=25.68%).
 * Act 3 (p = 0.68..1.01): Two-period payoff matrix assembly (h_{1,t}, Sigma_{1,t}) and
 *   (h_{2,t}, Sigma_{2,t}) across S = 300 scenarios delivered to Chapter 3 optimizer.
 *
 * Registers: window.SCENE_STUDIO['w-sec23-04b-log-to-simple-reprice']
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
      text: '对数收益率必须经精确指数映射 $h = \\exp(r) - 1$ 还原为现货简单收益率：在 $-24.99\\%$ 极端暴跌情景下，简单收益率为 $-22.11\\%$，确保下游组合净值计算严格守恒。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '针对每条情景同步重定价两类衍生品：期货按持有成本盯市算出单位损益 $\\Sigma_{1,t,s,\\text{fut}} = -5.00\\%$，看跌期权代入 $(2.85\\text{ 元}, 25.68\\%)$ 经 BS 全重定价得 $+4.25\\%$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '两期各自组装 $300 \\times 1$ 现货向量与 $300 \\times 2$ 衍生品损益矩阵 $(h_{1,t}, \\Sigma_{1,t})$ 与 $(h_{2,t}, \\Sigma_{2,t})$，直接交付第 3 章两期前瞻凸优化器求解最优对冲权重。'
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

  root.SCENE_STUDIO['w-sec23-04b-log-to-simple-reprice'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Exact Log-Return to Simple-Return Mapping
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var gx0 = 76;
          var gx1 = 426;
          var gy0 = 96;
          var gy1 = 326;

          function rToX(r) { return lerp(gx0, gx1, (r + 0.30) / 0.45); }
          function hToY(hv) { return lerp(gy1, gy0, (hv + 0.30) / 0.45); }

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var ticks = [-0.20, -0.10, 0.0, 0.10];
          for (var ti = 0; ti < ticks.length; ti++) {
            var tx = rToX(ticks[ti]);
            var ty = hToY(ticks[ti]);
            ctx.beginPath();
            ctx.moveTo(tx, gy0);
            ctx.lineTo(tx, gy1);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(gx0, ty);
            ctx.lineTo(gx1, ty);
            ctx.stroke();
          }

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(gx0, gy0 - 8);
          ctx.lineTo(gx0, gy1);
          ctx.lineTo(gx1, gy1);
          ctx.stroke();

          // Linear y = x (dashed)
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1.4;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(rToX(-0.28), hToY(-0.28));
          ctx.lineTo(rToX(0.14), hToY(0.14));
          ctx.stroke();
          setDashSafe(ctx, []);

          // Exact exponential curve h = exp(r) - 1
          var pCurve = easeOutCubic(seg(p, 0.04, 0.22));
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          var N = 40;
          var maxN = Math.floor(pCurve * N);
          for (var i = 0; i <= maxN; i++) {
            var rv = lerp(-0.28, 0.14, i / N);
            var hv = Math.exp(rv) - 1;
            if (i === 0) ctx.moveTo(rToX(rv), hToY(hv));
            else ctx.lineTo(rToX(rv), hToY(hv));
          }
          ctx.stroke();

          // Highlight (-0.2499, -0.2211) & (-0.0460, -0.0450)
          if (pCurve > 0.75) {
            drawGlowDot(ctx, rToX(-0.2499), hToY(-0.2211), 4.2, C.crimsonBright, 0.75);
            drawGlowDot(ctx, rToX(-0.0460), hToY(-0.0450), 3.8, C.goldBright, 0.7);
          }

          drawMath(ctx, '对数收益 $r$', gx1 - 24, gy1 + 16, { size: 11.0, color: C.slate, align: 'center', baseline: 'middle' });
          drawMath(ctx, '简单收益 $h$', gx0 - 10, gy0, { size: 11.0, color: C.slate, align: 'right', baseline: 'middle' });

          // Right cards & top pill (drawn AFTER curves)
          drawPill(ctx, 76, 36, 350, 38, 'rgba(52,211,153,0.58)', act1A);
          drawMath(ctx, '精确指数还原：$h = \\exp(r) - 1$', 251, 55, {
            size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 456, 84, 278, 108, 'rgba(247,183,49,0.58)', act1A);
          drawMath(ctx, '常规情景（小幅波动近似）', 595, 108, { size: 11.6, color: C.goldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$r = -4.60\\%$', 595, 136, { size: 12.0, color: C.text, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$h = \\exp(-0.0460) - 1 \\approx -4.50\\%$', 595, 164, { size: 11.4, color: C.ivory, align: 'center', baseline: 'middle' });

          drawPill(ctx, 456, 212, 278, 114, 'rgba(251,113,133,0.68)', act1A);
          drawMath(ctx, '极端暴跌（必须精确映射）', 595, 236, { size: 11.6, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$r = -24.99\\%$', 595, 264, { size: 12.0, color: C.text, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$h = \\exp(-0.2499) - 1 \\approx -22.11\\%$', 595, 294, { size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 76, 360, 658, 38, 'rgba(52,211,153,0.55)', act1A);
          drawMath(ctx, '极端左尾下线性近似会高估现货跌幅 $2.88\\%$，精确指数映射保证组合净值守恒', 405, 379, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): Dual-Derivative Repricing (Futures + BS Put)
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.34, 0.395));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var pArrows2 = easeOutCubic(seg(p, 0.39, 0.54));
          if (pArrows2 > 0.05) {
            drawArrow(ctx, 250, 186, 378, 128, C.blueBright, 2.2, 8, null);
            drawArrow(ctx, 250, 224, 378, 282, C.goldBright, 2.2, 8, null);
          }

          // Input scenario pill
          drawPill(ctx, 44, 126, 204, 158, 'rgba(251,113,133,0.65)', act2A);
          drawMath(ctx, '第 $s$ 组情景演进状态', 146, 150, { size: 11.8, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$r_{\\text{spot}}^{(1)} = -4.60\\%$', 146, 182, { size: 11.5, color: C.text, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$S_{t+5}^{(s)} = 2.85$ 元', 146, 212, { size: 12.0, color: C.ivory, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$\\Delta\\ln\\sigma = +0.25 \\to 25.68\\%$', 146, 242, { size: 11.0, color: C.goldBright, align: 'center', baseline: 'middle' });

          // Top right: Futures MTM branch
          drawPill(ctx, 380, 56, 356, 124, 'rgba(96,165,250,0.65)', act2A * pArrows2);
          if (pArrows2 > 0.1) {
            drawMath(ctx, '股指期货持有成本盯市定价（§1.2）', 558, 82, { size: 12.0, color: C.blueBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '空头期货对冲收益：$\\Sigma_{1,t,s,\\text{fut}} = -5.00\\%$', 558, 114, { size: 11.6, color: C.ivory, align: 'center', baseline: 'middle' });
            drawMath(ctx, '按名义本金标准化，空头方向盈利 $+5.00\\%$', 558, 144, { size: 11.0, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          }

          // Bottom right: BS Put full repricing branch
          drawPill(ctx, 380, 216, 356, 128, 'rgba(247,183,49,0.68)', act2A * pArrows2);
          if (pArrows2 > 0.1) {
            drawMath(ctx, 'Black–Scholes 看跌期权全重定价（§1.3）', 558, 242, { size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '代入 $(S_{t+5}^{(s)}=2.85,\\; \\sigma_{\\text{contract}}=25.68\\%)$', 558, 274, { size: 11.4, color: C.text, align: 'center', baseline: 'middle' });
            drawMath(ctx, '认沽期权单位损益：$\\Sigma_{1,t,s,\\text{put}} = +4.25\\%$', 558, 306, { size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          }

          drawPill(ctx, 64, 366, 652, 38, 'rgba(52,211,153,0.58)', act2A);
          drawMath(ctx, '组装为衍生品单位名义本金损益行向量 $\\Sigma_{1,t,s} = [\\Sigma_{1,t,s,\\text{fut}},\\; \\Sigma_{1,t,s,\\text{put}}] \\in \\mathbb{R}^{1\\times 2}$', 390, 385, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Two-Period Payoff Matrix Assembly (S = 300)
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.68, 0.735));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          // Draw Period 1 & Period 2 matrix blocks
          var pMat = easeOutCubic(seg(p, 0.71, 0.86));

          // Period 1 h_1 (300x1) & Sigma_1 (300x2)
          ctx.fillStyle = 'rgba(52,211,153,0.22)';
          fillRectSafe(ctx, 56, 108, 64, 196 * pMat);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 56, 108, 64, 196 * pMat);

          ctx.fillStyle = 'rgba(96,165,250,0.22)';
          fillRectSafe(ctx, 134, 108, 128, 196 * pMat);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 134, 108, 128, 196 * pMat);

          // Arrow from Period 1 to Period 2
          if (pMat > 0.4) {
            drawArrow(ctx, 272, 206, 336, 206, C.goldBright, 2.2, 8, null);
          }

          // Period 2 h_2 (300x1) & Sigma_2 (300x2)
          ctx.fillStyle = 'rgba(52,211,153,0.22)';
          fillRectSafe(ctx, 348, 108, 64, 196 * pMat);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 348, 108, 64, 196 * pMat);

          ctx.fillStyle = 'rgba(167,139,250,0.24)';
          fillRectSafe(ctx, 426, 108, 128, 196 * pMat);
          ctx.strokeStyle = C.violetBright;
          ctx.lineWidth = 1.6;
          strokeRectSafe(ctx, 426, 108, 128, 196 * pMat);

          // Arrow from Period 2 to Optimizer
          if (pMat > 0.7) {
            drawArrow(ctx, 564, 206, 614, 206, C.emeraldBright, 2.4, 8, null);
          }

          // Matrix header & cell pills (drawn AFTER matrix rects)
          drawPill(ctx, 56, 46, 206, 44, 'rgba(96,165,250,0.62)', act3In);
          drawMath(ctx, '第 1 期 $[t, t+5]$ 情景矩阵', 159, 68, { size: 12.0, color: C.blueBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 348, 46, 206, 44, 'rgba(167,139,250,0.62)', act3In);
          drawMath(ctx, '第 2 期 $[t+5, t+10]$ 矩阵', 451, 68, { size: 12.0, color: C.violetBright, align: 'center', baseline: 'middle' });

          if (pMat > 0.5) {
            drawMath(ctx, '$h_{1,t}^{(s)}$', 88, 146, { size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$300\\times 1$', 88, 178, { size: 10.6, color: C.text, align: 'center', baseline: 'middle' });
            drawMath(ctx, '现货', 88, 206, { size: 10.6, color: C.slate, align: 'center', baseline: 'middle' });

            drawMath(ctx, '$\\Sigma_{1,t,s}$', 198, 146, { size: 12.5, color: C.blueBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$300\\times 2$', 198, 178, { size: 10.6, color: C.text, align: 'center', baseline: 'middle' });
            drawMath(ctx, '期货 | 认沽', 198, 206, { size: 10.6, color: C.slate, align: 'center', baseline: 'middle' });

            drawMath(ctx, '$h_{2,t}^{(s)}$', 380, 146, { size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$300\\times 1$', 380, 178, { size: 10.6, color: C.text, align: 'center', baseline: 'middle' });
            drawMath(ctx, '现货', 380, 206, { size: 10.6, color: C.slate, align: 'center', baseline: 'middle' });

            drawMath(ctx, '$\\Sigma_{2,t,s}$', 490, 146, { size: 12.5, color: C.violetBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$300\\times 2$', 490, 178, { size: 10.6, color: C.text, align: 'center', baseline: 'middle' });
            drawMath(ctx, '期货 | 认沽', 490, 206, { size: 10.6, color: C.slate, align: 'center', baseline: 'middle' });
          }

          drawPill(ctx, 616, 132, 122, 148, 'rgba(52,211,153,0.72)', act3In * pMat);
          if (pMat > 0.7) {
            drawMath(ctx, '第 3 章', 677, 162, { size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '两期前瞻', 677, 192, { size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '凸优化器', 677, 222, { size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$14\\text{:}57$ 求解', 677, 252, { size: 10.8, color: C.ivory, align: 'center', baseline: 'middle' });
          }

          drawPill(ctx, 56, 356, 682, 42, 'rgba(52,211,153,0.62)', act3In);
          drawMath(ctx, '两期矩阵均以 $(S_{t+5}^{(s)}, \\sigma_{\\text{contract},t+5}^{(s)})$ 连续承接，实现无偏差联合情景输入', 397, 377, {
            size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });

    if (stage) stage.duration = DURATION;
    return stage;
  };
})(typeof window !== 'undefined' ? window : globalThis);
