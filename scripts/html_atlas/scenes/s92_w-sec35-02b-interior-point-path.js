/**
 * Scene 92 (#w-sec35-02b-interior-point-path): 对数障碍函数与内点法中心路径
 * Section 3.5.2b — 3-Act, 24.0s 3Blue1Brown Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 标准梯度下降在尖点处来回震荡
 *   - 展示二维截面 V 形锥尖 |x_1| <= t_1，次梯度在原点两侧符号突变，
 *     普通梯度下降沿左右两壁来回锯齿弹跳，始终无法收敛。
 * Act 2 (p = 0.34..0.68): 对数障碍函数将边界变成光滑等高线
 *   - 引入对数障碍 -μ ln(t_1^2 - x_1^2)，在锥体严格内部形成光滑嵌套等高线，
 *     边界处势能趋于无穷，中心路径 x*(μ) 沿内部平滑下行。
 * Act 3 (p = 0.68..1.01): 牛顿迭代沿中心路径毫秒级直达全局最优
 *   - 展示 k = 1, 5, 12, 24, 32 次牛顿迭代大步跃迁至最优解，
 *     对偶间隙呈超线性坍缩，Clarabel / ECOS / MOSEK 毫秒级求解。
 *
 * Registers: window.SCENE_STUDIO['w-sec35-02b-interior-point-path']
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
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    violet: '#a78bfa',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在圆锥尖点或 V 形折角处，目标函数不可微，斜率在两侧发生跳变。普通的梯度下降只能沿着左右两壁来回锯齿震荡，始终无法在尖点处停稳。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '内点法不走棱角，而是加入对数障碍函数 $-\\mu\\ln(t_1^2 - \\|x_t\\|_2^2)$：越靠近锥壁势能越高，从而在锥体严格内部织出一族光滑等高线，并引导出一条平滑的中心路径。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '随着障碍系数 $\\mu \\to 0$，牛顿迭代仅需 $k = 1, 5, 12, 24, 32$ 步便沿着中心路径快速收拢，Clarabel、ECOS 与 MOSEK 等求解器在数毫秒内即可锁定全局最优。'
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
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.84 * a).toFixed(3) + ')');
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
    var ha = haloAlpha !== undefined ? haloAlpha : 0.45;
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

  function drawPillBadge(ctx, cx, cy, w, h, borderColor) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = Math.min(10, h * 0.5);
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
    ctx.fillStyle = 'rgba(8,13,24,0.96)';
    ctx.fill();
    ctx.strokeStyle = borderColor || 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Zig-zag points bouncing across V-kink near (0,0) in normalized (x, t) coords
  var ZIGZAG_PTS = [
    { x: -0.64, t: 0.78 },
    { x: 0.52, t: 0.56 },
    { x: -0.44, t: 0.46 },
    { x: 0.38, t: 0.40 },
    { x: -0.34, t: 0.36 },
    { x: 0.31, t: 0.33 },
    { x: -0.29, t: 0.31 },
    { x: 0.28, t: 0.30 },
    { x: -0.27, t: 0.29 },
    { x: 0.26, t: 0.28 }
  ];

  // Smooth central path inside cone interior towards optimum (x* = -0.18, t* = 0.18)
  // Parametric curve x(s), t(s) strictly satisfying |x(s)| < t(s)
  function centralPathPt(s) {
    var u = clamp01(s);
    // Start at (0.04, 0.86) and curve smoothly to (-0.18, 0.20)
    var x = lerp(0.06, -0.18, Math.pow(u, 0.72)) + 0.12 * Math.sin(u * Math.PI) * (1 - u);
    var t = lerp(0.86, 0.205, Math.pow(u, 0.88));
    return { x: x, t: t };
  }

  var NEWTON_STEPS = [
    { k: 1, s: 0.08, gap: '1.2e0' },
    { k: 5, s: 0.32, gap: '1.8e-1' },
    { k: 12, s: 0.62, gap: '1.4e-3' },
    { k: 24, s: 0.86, gap: '3.2e-6' },
    { k: 32, s: 1.00, gap: '4.1e-9' }
  ];

  root.SCENE_STUDIO['w-sec35-02b-interior-point-path'] = function (el) {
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

        var bgGrad = ctx.createRadialGradient(250, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Left-center cone geometry coordinate system:
        // Apex at (245, 368), scale = 290 px per unit
        var cx = 245;
        var cy = 368;
        var scale = 290;
        var toX = function (xv) { return cx + xv * scale; };
        var toY = function (tv) { return cy - tv * scale; };

        // Cone interior fill
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(toX(-0.96), toY(0.96));
        ctx.lineTo(toX(0.96), toY(0.96));
        ctx.closePath();
        var coneGrad = ctx.createLinearGradient(cx, toY(0.96), cx, cy);
        coneGrad.addColorStop(0, 'rgba(247,183,49,0.10)');
        coneGrad.addColorStop(1, 'rgba(247,183,49,0.03)');
        ctx.fillStyle = coneGrad;
        ctx.fill();

        // Axes
        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - 210, cy);
        ctx.lineTo(cx + 210, cy);
        ctx.moveTo(cx, cy + 16);
        ctx.lineTo(cx, cy - 308);
        ctx.stroke();

        // V-cone boundary walls |x_1| <= t_1
        ctx.strokeStyle = 'rgba(247,183,49,0.78)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(toX(-0.96), toY(0.96));
        ctx.lineTo(cx, cy);
        ctx.lineTo(toX(0.96), toY(0.96));
        ctx.stroke();
        ctx.restore();

        drawMath(ctx, '$x_1$', cx + 218, cy, { size: 12, color: C.slate, align: 'left', baseline: 'middle' });
        drawMath(ctx, '$t_1$', cx + 10, cy - 308, { size: 12, color: C.ivory, align: 'left', baseline: 'middle' });

        // ===================================================================
        // ACT 1 (p = 0.00..0.34): Standard GD Zig-Zag Bouncing Across Tip
        // ===================================================================
        var act1A = easeOutCubic(seg(p, 0.01, 0.07)) * (1 - easeInOutCubic(seg(p, 0.31, 0.38)));
        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var prog = seg(p, 0.06, 0.30) * (ZIGZAG_PTS.length - 1);
          var fullSegs = Math.floor(prog);
          var frac = prog - fullSegs;

          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(toX(ZIGZAG_PTS[0].x), toY(ZIGZAG_PTS[0].t));
          for (var zi = 1; zi <= fullSegs && zi < ZIGZAG_PTS.length; zi++) {
            ctx.lineTo(toX(ZIGZAG_PTS[zi].x), toY(ZIGZAG_PTS[zi].t));
          }
          var curZx = ZIGZAG_PTS[Math.min(fullSegs, ZIGZAG_PTS.length - 1)].x;
          var curZt = ZIGZAG_PTS[Math.min(fullSegs, ZIGZAG_PTS.length - 1)].t;
          if (fullSegs < ZIGZAG_PTS.length - 1) {
            curZx = lerp(ZIGZAG_PTS[fullSegs].x, ZIGZAG_PTS[fullSegs + 1].x, frac);
            curZt = lerp(ZIGZAG_PTS[fullSegs].t, ZIGZAG_PTS[fullSegs + 1].t, frac);
            ctx.lineTo(toX(curZx), toY(curZt));
          }
          ctx.stroke();

          // Vertices
          for (var vj = 0; vj <= fullSegs && vj < ZIGZAG_PTS.length; vj++) {
            drawGlowDot(ctx, toX(ZIGZAG_PTS[vj].x), toY(ZIGZAG_PTS[vj].t), 3.0, C.crimsonBright, 0.25);
          }
          drawGlowDot(ctx, toX(curZx), toY(curZt), 5.0, C.crimsonBright, 0.55);

          // Non-differentiable apex warning
          drawGlowDot(ctx, cx, cy, 4.5, C.goldBright, 0.45);
          drawDarkHalo(ctx, cx, cy + 24, 92, 14, act1A);
          drawMath(ctx, '尖点不可微：左右斜率跳变', cx, cy + 24, {
            size: 11.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          // Right-side Act 1 explanation
          drawMath(ctx, '普通梯度下降（一阶法）', 592, 128, {
            size: 14.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '次梯度在 $x_1 = 0$ 两侧符号突变', 592, 168, {
            size: 12.5, color: C.text, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$\\partial |x_1| = \\{-1\\} \\leftrightarrow \\{+1\\}$', 592, 204, {
            size: 13.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawPillBadge(ctx, 592, 266, 204, 30, C.crimson);
          drawMath(ctx, '沿两壁来回震荡 · 无法停稳', 592, 266, {
            size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 & 3 (p = 0.34..1.01): Log Barrier Contours + Central Path
        // ===================================================================
        var barrierA = easeOutCubic(seg(p, 0.34, 0.44));
        if (barrierA > 0.01) {
          ctx.save();
          ctx.globalAlpha = barrierA;

          // Draw smooth hyperbolic/parabolic level curves of -μ ln(t^2 - x^2)
          // Hyperbolas t^2 - x^2 = c^2 => t = sqrt(x^2 + c^2)
          var cVals = [0.16, 0.28, 0.42, 0.58];
          for (var ci = 0; ci < cVals.length; ci++) {
            var cv = cVals[ci];
            ctx.strokeStyle = ci === 0 ? 'rgba(52,211,153,0.52)' : 'rgba(96,165,250,0.28)';
            ctx.lineWidth = ci === 0 ? 1.5 : 1.05;
            ctx.beginPath();
            var started = false;
            for (var xi = -0.88; xi <= 0.88; xi += 0.04) {
              var ti = Math.sqrt(xi * xi + cv * cv);
              if (ti > 0.96) continue;
              if (!started) {
                ctx.moveTo(toX(xi), toY(ti));
                started = true;
              } else {
                ctx.lineTo(toX(xi), toY(ti));
              }
            }
            ctx.stroke();
          }

          // Smooth central path curve
          var pathDraw = easeInOutCubic(seg(p, 0.44, 0.64));
          if (pathDraw > 0.01) {
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            var steps = 40;
            var maxStep = Math.floor(steps * pathDraw);
            for (var si2 = 0; si2 <= maxStep; si2++) {
              var pt = centralPathPt(si2 / steps);
              if (si2 === 0) ctx.moveTo(toX(pt.x), toY(pt.t));
              else ctx.lineTo(toX(pt.x), toY(pt.t));
            }
            ctx.stroke();

            var headPt = centralPathPt(pathDraw);
            if (p < 0.68) {
              drawGlowDot(ctx, toX(headPt.x), toY(headPt.t), 4.5, C.goldBright, 0.5);
            }
          }

          // Label for central path
          if (p >= 0.50) {
            var lblA = easeOutCubic(seg(p, 0.50, 0.58));
            ctx.save();
            ctx.globalAlpha = barrierA * lblA;
            var midPt = centralPathPt(0.45);
            drawDarkHalo(ctx, toX(midPt.x) + 74, toY(midPt.t) - 6, 56, 13, lblA);
            drawMath(ctx, '中心路径 $x^*(\\mu)$', toX(midPt.x) + 22, toY(midPt.t) - 6, {
              size: 12, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // Act 2 Right-Side Explanation (fades out as Act 3 enters)
        var act2RightA = easeOutCubic(seg(p, 0.36, 0.44)) * (1 - easeInOutCubic(seg(p, 0.65, 0.72)));
        if (act2RightA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2RightA;
          drawMath(ctx, '对数障碍函数（严格内点）', 592, 122, {
            size: 14.5, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$-\\mu \\ln(t_1^2 - \\|x_t\\|_2^2) \\to +\\infty$（贴壁处）', 592, 166, {
            size: 12.5, color: C.text, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '内部等高线全程无限可微', 592, 206, {
            size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawPillBadge(ctx, 592, 266, 204, 30, C.gold);
          drawMath(ctx, '避开尖点 · 沿中心路径滑行', 592, 266, {
            size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): Newton Iterations (k = 1, 5, 12, 24, 32)
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.68, 0.74));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          var newtonProg = seg(p, 0.72, 0.90);
          var activeIdx = Math.min(NEWTON_STEPS.length - 1, Math.floor(newtonProg * NEWTON_STEPS.length));

          for (var ni = 0; ni <= activeIdx; ni++) {
            var ns = NEWTON_STEPS[ni];
            var nPt = centralPathPt(ns.s);
            var isLast = (ni === NEWTON_STEPS.length - 1 && newtonProg >= 0.85);
            drawGlowDot(
              ctx,
              toX(nPt.x),
              toY(nPt.t),
              isLast ? 5.8 : 3.8,
              isLast ? C.emeraldBright : C.ivory,
              isLast ? 0.65 : 0.35
            );
          }

          var curStep = NEWTON_STEPS[activeIdx];
          var optPt = centralPathPt(1.0);
          if (activeIdx === NEWTON_STEPS.length - 1) {
            drawDarkHalo(ctx, toX(optPt.x) - 52, toY(optPt.t) + 18, 56, 13, act3A);
            drawMath(ctx, '全局最优 $x^*$', toX(optPt.x) - 12, toY(optPt.t) + 18, {
              size: 12.2, color: C.emeraldBright, align: 'right', baseline: 'middle'
            });
          }

          // Right-side Newton convergence ledger
          drawMath(ctx, '牛顿迭代步（$\\mu \\to 0$）', 592, 92, {
            size: 14.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          for (var ri = 0; ri < NEWTON_STEPS.length; ri++) {
            var rowY = 140 + ri * 34;
            var reached = ri <= activeIdx;
            var rowA = reached ? 1.0 : 0.25;
            ctx.save();
            ctx.globalAlpha = act3A * rowA;
            var stObj = NEWTON_STEPS[ri];
            drawMath(ctx, '$k = ' + stObj.k + '$', 524, rowY, {
              size: 13.0, color: ri === activeIdx ? C.goldBright : C.ivory, align: 'left', baseline: 'middle'
            });
            drawMath(ctx, '对偶间隙 $\\approx ' + stObj.gap + '$', 672, rowY, {
              size: 12.2, color: ri === NEWTON_STEPS.length - 1 && reached ? C.emeraldBright : C.slate, align: 'right', baseline: 'middle'
            });
            ctx.restore();
          }

          // Final solver badge
          var badgeA = easeOutCubic(seg(p, 0.88, 0.94));
          if (badgeA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * badgeA;
            drawPillBadge(ctx, 592, 342, 232, 32, C.emerald);
            drawMath(ctx, 'Clarabel / ECOS / MOSEK · 毫秒级收敛', 592, 342, {
              size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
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
