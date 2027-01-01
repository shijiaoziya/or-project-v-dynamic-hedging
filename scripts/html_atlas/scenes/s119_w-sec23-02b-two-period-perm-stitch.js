/**
 * Scene 119 (#w-sec23-02b-two-period-perm-stitch): 两期交错重采样与跨期状态连续拼接
 * Section 2.3.2 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Bootstrap with replacement from 500-day Z-score pool draws
 *   S = 300 same-day locked triplets (z_spot, z_50, d_ln_sigma_50) and scales by
 *   today's Chronos-2 forecast (10.45%, 10.81%) for Period 1 [t, t+5].
 * Act 2 (p = 0.34..0.68): Independent full permutation pi(s) on {1..300} re-pairs
 *   Period 2 [t+5, t+10] without mechanical repetition; auto-rolls when tte <= 10.
 * Act 3 (p = 0.68..1.01): Continuous 10-day state stitching (S_t -> S_{t+5} -> S_{t+10},
 *   IV_t -> IV_{t+5} -> IV_{t+10}) across Scenario 1 & Scenario 6.
 *
 * Registers: window.SCENE_STUDIO['w-sec23-02b-two-period-perm-stitch']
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
      text: '第 $1$ 期从 $500$ 日标准化池中有放回抽取 $300$ 组同日锁定三元组 $(z_{\\tau_s}^{\\text{spot}}, z_{\\tau_s}^{50}, \\Delta\\ln\\sigma_{50,\\tau_s})$，并乘以今日预测尺度 $(10.45\\%, 10.81\\%)$ 放大至当前高波水平。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '第 $2$ 期对全部 $300$ 组样本施加独立随机全排列置换 $\\pi(s)$ 重新配对，既保持边缘分布一致又消除跨期机械重复；当剩余到期日 $\\text{tte} \\le 10$ 时自动切换次月合约。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '两期通过指数复利连续拼接：情景 $6$ 由 $(2.794\\text{ 元}, 41.25\\%)$ 急跌至 $(2.090\\text{ 元}, 48.10\\%)$ 后再衔接 #333 反弹至 $(2.463\\text{ 元}, 39.32\\%)$，完整保留波动率连续性。'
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

  root.SCENE_STUDIO['w-sec23-02b-two-period-perm-stitch'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): 500d Pool -> 300 Same-Day Locked Triplets
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          // Left: 500-day Z-score pool strip (20x5 grid representing 500d)
          var poolX = 48;
          var poolY = 104;
          var cellW = 11;
          var cellH = 38;
          for (var ci = 0; ci < 20; ci++) {
            for (var ri = 0; ri < 5; ri++) {
              var cx = poolX + ci * 13;
              var cy = poolY + ri * 44;
              var isCrash = (ci === 2 && ri === 1);
              var isBull = (ci === 14 && ri === 3);
              ctx.fillStyle = isCrash ? 'rgba(251,113,133,0.75)' : (isBull ? 'rgba(52,211,153,0.72)' : 'rgba(96,165,250,0.22)');
              fillRectSafe(ctx, cx, cy, cellW, cellH);
              ctx.strokeStyle = isCrash ? C.crimsonBright : (isBull ? C.emeraldBright : 'rgba(148,163,184,0.28)');
              ctx.lineWidth = 1;
              strokeRectSafe(ctx, cx, cy, cellW, cellH);
            }
          }

          // Arrow from pool to locked bundle
          var pFlow1 = easeOutCubic(seg(p, 0.06, 0.18));
          if (pFlow1 > 0.05) {
            drawArrow(ctx, 316, 210, 386, 210, C.goldBright, 2.2, 8, null);
          }

          // Right: Scaled Period 1 equation & Scenario 6 amplification
          var pBox1 = easeOutCubic(seg(p, 0.12, 0.24));
          if (pBox1 > 0.05) {
            drawArrow(ctx, 514, 210, 566, 210, C.emeraldBright, 2.2, 8, null);
          }

          // Pills drawn AFTER graphics
          drawPill(ctx, 48, 42, 260, 44, 'rgba(96,165,250,0.55)', act1A);
          drawMath(ctx, '过去 $500$ 日标准化残差池', 178, 56, {
            size: 12.0, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '有放回抽取 $S = 300$ 组同日切片', 178, 74, {
            size: 10.6, color: C.text, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 388, 128, 126, 164, 'rgba(247,183,49,0.68)', act1A * pFlow1);
          if (pFlow1 > 0.1) {
            drawMath(ctx, '同日捆绑', 451, 148, {
              size: 11.6, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$z_{\\tau_s}^{\\text{spot}}$', 451, 182, {
              size: 12.5, color: C.ivory, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$z_{\\tau_s}^{50}$', 451, 214, {
              size: 12.5, color: C.ivory, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\Delta\\ln\\sigma_{50,\\tau_s}$', 451, 248, {
              size: 12.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }

          drawPill(ctx, 568, 112, 176, 196, 'rgba(52,211,153,0.68)', act1A * pBox1);
          if (pBox1 > 0.1) {
            drawMath(ctx, '乘以今日预测尺度', 656, 134, {
              size: 11.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\hat{\\sigma}_{\\text{spot}} = 10.45\\%$', 656, 164, {
              size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\hat{\\sigma}_{50} = 10.81\\%$', 656, 188, {
              size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '情景 6（#28）放大：', 656, 224, {
              size: 11.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$(-24.99\\%, -29.04\\%)$', 656, 250, {
              size: 11.4, color: C.ivory, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\Delta\\ln\\sigma = +0.1537$', 656, 276, {
              size: 11.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }

          drawPill(ctx, 64, 356, 652, 42, 'rgba(247,183,49,0.55)', act1A);
          drawMath(ctx, '同日成对抽取保留联合尾部相关性，避免跨资产涨跌方向与隐波冲击错配', 390, 377, {
            size: 12.0, color: C.ivory, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): Independent Permutation pi(s) & Rollover
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.34, 0.395));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var pairs = [
            { s1: '情景 1 (#112)', s2: '#213 续涨震荡', col: C.emeraldBright },
            { s1: '情景 2 (#286)', s2: '#418 横盘分化', col: C.blueBright },
            { s1: '情景 3 (#380)', s2: '#392 分化回踩', col: C.goldBright },
            { s1: '情景 4 (#470)', s2: '#367 低位整理', col: C.slate },
            { s1: '情景 5 (#332)', s2: '#152 惯性冲高', col: C.violetBright },
            { s1: '情景 6 (#28)',  s2: '#333 深 V 反弹', col: C.crimsonBright }
          ];
          var permTargets = [1, 4, 0, 5, 2, 3];

          var pPerm = easeInOutCubic(seg(p, 0.39, 0.56));
          for (var pi = 0; pi < pairs.length; pi++) {
            var yLeft = 88 + pi * 42;
            var targetIdx = permTargets[pi];
            var yRight = 88 + targetIdx * 42;
            drawArrow(ctx, 242, yLeft + 15, lerp(242, 496, pPerm), lerp(yLeft + 15, yRight + 15, pPerm), pairs[pi].col, 1.8, 7, null);
          }

          // Left & Right column pills (drawn AFTER permutation arrows)
          drawPill(ctx, 52, 38, 188, 34, 'rgba(96,165,250,0.55)', act2A);
          drawMath(ctx, '第 1 期 $[t, t+5]$ 样本', 146, 55, {
            size: 11.6, color: C.blueBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 498, 38, 224, 34, 'rgba(167,139,250,0.65)', act2A);
          drawMath(ctx, '第 2 期 $\\pi(s)$ 全排列配对', 610, 55, {
            size: 11.6, color: C.violetBright, align: 'center', baseline: 'middle'
          });

          for (var pi2 = 0; pi2 < pairs.length; pi2++) {
            var yl = 88 + pi2 * 42;
            drawPill(ctx, 52, yl, 188, 30, pairs[pi2].col, act2A);
            drawMath(ctx, pairs[pi2].s1, 146, yl + 15, {
              size: 11.0, color: pairs[pi2].col, align: 'center', baseline: 'middle'
            });

            var yr = 88 + permTargets[pi2] * 42;
            drawPill(ctx, 498, yr, 224, 30, pairs[pi2].col, act2A);
            drawMath(ctx, pairs[pi2].s2, 610, yr + 15, {
              size: 11.0, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }

          // Center permutation badge & Bottom rollover banner
          drawPill(ctx, 296, 178, 146, 54, 'rgba(247,183,49,0.72)', act2A);
          drawMath(ctx, '$\\pi:\\{1\\dots 300\\}$', 369, 196, {
            size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '独立一一重排', 369, 216, {
            size: 10.8, color: C.text, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 52, 356, 670, 44, 'rgba(52,211,153,0.58)', act2A);
          drawMath(ctx, '当剩余到期日 $\\text{tte}_t \\le 10$（如 $8$ 日 $\\to 3$ 日 $\\le 5$ 日）时，第 $2$ 期自动切换至次月平值合约', 387, 378, {
            size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Continuous 10-Day Price & Volatility Stitching
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.68, 0.735));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var px0 = 86;
          var pxMid = 390;
          var px1 = 694;
          var pyTop = 94;
          var pyBot = 294;

          function sToY(sVal) {
            return lerp(pyBot, pyTop, clamp01((sVal - 1.90) / 1.70));
          }

          // Grid & axes
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var sTicks = [2.2, 2.8, 3.4];
          for (var si2 = 0; si2 < sTicks.length; si2++) {
            var sy2 = sToY(sTicks[si2]);
            ctx.beginPath();
            ctx.moveTo(px0, sy2);
            ctx.lineTo(px1, sy2);
            ctx.stroke();
            drawMath(ctx, sTicks[si2].toFixed(1) + ' 元', px0 - 10, sy2, {
              size: 10.4, color: C.slate, align: 'right', baseline: 'middle'
            });
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px0, pyTop - 10);
          ctx.lineTo(px0, pyBot);
          ctx.lineTo(px1, pyBot);
          ctx.stroke();

          // Vertical t+5 stitch line
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 1.4;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(pxMid, pyTop - 6);
          ctx.lineTo(pxMid, pyBot);
          ctx.stroke();
          setDashSafe(ctx, []);

          var pPath = easeOutCubic(seg(p, 0.72, 0.88));
          // Scenario 1: 2.794 -> 3.015 -> 3.401
          var s1_0 = { x: px0, y: sToY(2.794) };
          var s1_1 = { x: pxMid, y: sToY(3.015) };
          var s1_2 = { x: px1, y: sToY(3.401) };

          // Scenario 6: 2.794 -> 2.090 -> 2.463
          var s6_0 = { x: px0, y: sToY(2.794) };
          var s6_1 = { x: pxMid, y: sToY(2.090) };
          var s6_2 = { x: px1, y: sToY(2.463) };

          // Draw Period 1 segments
          var pSegA = clamp01(pPath * 2);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(s1_0.x, s1_0.y);
          ctx.lineTo(lerp(s1_0.x, s1_1.x, pSegA), lerp(s1_0.y, s1_1.y, pSegA));
          ctx.stroke();

          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(s6_0.x, s6_0.y);
          ctx.lineTo(lerp(s6_0.x, s6_1.x, pSegA), lerp(s6_0.y, s6_1.y, pSegA));
          ctx.stroke();

          // Draw Period 2 segments
          var pSegB = clamp01((pPath - 0.5) * 2);
          if (pSegB > 0.01) {
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(s1_1.x, s1_1.y);
            ctx.lineTo(lerp(s1_1.x, s1_2.x, pSegB), lerp(s1_1.y, s1_2.y, pSegB));
            ctx.stroke();

            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(s6_1.x, s6_1.y);
            ctx.lineTo(lerp(s6_1.x, s6_2.x, pSegB), lerp(s6_1.y, s6_2.y, pSegB));
            ctx.stroke();
          }

          drawGlowDot(ctx, s1_0.x, s1_0.y, 4.2, C.goldBright, 0.7);
          if (pSegA >= 0.99) {
            drawGlowDot(ctx, s1_1.x, s1_1.y, 4.0, C.emeraldBright, 0.7);
            drawGlowDot(ctx, s6_1.x, s6_1.y, 4.0, C.crimsonBright, 0.7);
          }
          if (pSegB >= 0.99) {
            drawGlowDot(ctx, s1_2.x, s1_2.y, 4.2, C.emeraldBright, 0.7);
            drawGlowDot(ctx, s6_2.x, s6_2.y, 4.2, C.crimsonBright, 0.7);
          }

          // X-axis labels
          drawMath(ctx, '$t$ 起点', px0, pyBot + 16, { size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$t+5$ 拼接点', pxMid, pyBot + 16, { size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$t+10$ 终点', px1, pyBot + 16, { size: 11.2, color: C.ivory, align: 'center', baseline: 'middle' });

          // State pills (drawn AFTER curves)
          drawPill(ctx, 108, 34, 564, 34, 'rgba(247,183,49,0.58)', act3In);
          drawMath(ctx, '状态连续拼接：$S_{t+5} = S_t \\exp(r^{(1)})$，$\\sigma_{t+5} = \\sigma_t \\exp(\\Delta\\ln\\sigma^{(1)})$', 390, 51, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          if (pSegA > 0.85) {
            drawPill(ctx, 304, 114, 172, 34, 'rgba(52,211,153,0.55)', act3In);
            drawMath(ctx, '情景 1：$3.015$ 元 / $38.62\\%$', 390, 131, { size: 10.6, color: C.emeraldBright, align: 'center', baseline: 'middle' });

            drawPill(ctx, 304, 226, 172, 34, 'rgba(251,113,133,0.55)', act3In);
            drawMath(ctx, '情景 6：$2.090$ 元 / $48.10\\%$', 390, 243, { size: 10.6, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          }

          if (pSegB > 0.85) {
            drawPill(ctx, 548, 76, 176, 34, 'rgba(52,211,153,0.65)', act3In);
            drawMath(ctx, '$t+10$：$3.401$ 元 / $41.25\\%$', 636, 93, { size: 10.6, color: C.emeraldBright, align: 'center', baseline: 'middle' });

            drawPill(ctx, 548, 198, 176, 34, 'rgba(251,113,133,0.65)', act3In);
            drawMath(ctx, '$t+10$：$2.463$ 元 / $39.32\\%$', 636, 215, { size: 10.6, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          }

          drawPill(ctx, 64, 360, 652, 38, 'rgba(52,211,153,0.62)', act3In);
          drawMath(ctx, '全部 $300$ 条 $10$ 日联合路径（价格与隐波同步演进）直接送入第 3 章两期前瞻优化器', 390, 379, {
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
