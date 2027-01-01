/**
 * Scene 78 (#w-sec33-07b-crisis-brakes): 危机期的两道刹车：尾部情景动态替换刹停 vs 撞上 30% 保证金硬墙
 * Section 3.4.6 — 3-Beat, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.58, 13.92s): 第一道刹车——尾部情景动态替换与坡度降至 0.05
 *   - 左侧：第二象限仓位平面 (x_fut <= 0, x_put >= 0)，翠绿点 x_t 从原点沿 -g 滑入第二象限。
 *   - 右上：动态最差 15 个情景损失排序柱状图。x_t=0 时几乎全为绯红（同跌暴跌日）；
 *     随着 x_t 外滑，绯红柱迅速萎缩，紫罗兰柱（基差逆风日：红利跌、50涨）上升并反超进入前 15。
 *   - 右下：实时坡度仪 ||g(x_t)||_2 从 0.072 -> 0.061 -> 0.054 -> 0.050 平滑下降，
 *     抵达金色门槛线 rho = 0.05 后，在 x_t* 处绘出等长反向平衡箭头 g(x_t*) 与 rho x_t^* / ||x_t^*||_2，
 *     翠绿点锁定内生最优点 x_t*（第一道刹车：内生刹停）。
 *
 * Act 2 (p = 0.58..1.00, 10.08s): 第二道刹车——极端系统性暴跌撞上 30% 保证金硬墙
 *   - 情景切换为"极端系统性暴跌（如 2020-02-03）"：即使重仓对冲，坡度仪仍停留在 0.05 以上
 *     (0.095 -> 0.068 > 0.05)。
 *   - 左侧绘出 3.2 节绯红可行五边形硬墙（30% 保证金斜线 0.12|x_fut| + (P/S)x_put <= 0.30 与持仓上限 x_fut >= -1）。
 *   - 翠绿点沿 -g 持续外滑直至撞上 30% 保证金斜线，触发冲击光环与向内法向箭头，贴墙停住
 *     （第二道刹车：撞上 30% 保证金硬墙贴墙停住）。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-07b-crisis-brakes']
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
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#f43f5e',
    crimsonBright: '#fda4af',
    violet: '#a78bfa',
    violetBright: '#ddd6fe',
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
      p0: 0.000, p1: 0.280,
      text: '危机期风险拉力 $\\|g\\|_2=0.072$ 冲破圆盘后，翠绿仓位 $x_t$ 沿 $-g$ 方向滑入第二象限（做空期货 $x_{\\text{fut}}\\le 0$、买入看跌 $x_{\\text{put}}\\ge 0$）。那么优化器为什么不会把仓位无限推向 $-\\infty$ 呢？'
    },
    {
      p0: 0.280, p1: 0.580,
      text: '答案在右上角的“尾部情景动态替换”：零仓时最差 15 天几乎全是“同跌暴跌日”；随着对冲加深，暴跌日损失迅速萎缩，而“基差逆风日（红利跌、50涨）”悄然升入前 15。尾部的多空拉锯使坡度 $\\|g(x_t)\\|_2$ 从 $0.072$ 降至 $0.050$，与 $\\rho x_t^*/\\|x_t^*\\|_2$ 精确抵消，触发第一道刹车：内生刹停。'
    },
    {
      p0: 0.580, p1: 1.010,
      text: '但在类似 2020-02-03 的极端系统性暴跌中，即使重仓对冲，坡度仍停在 $0.068 > 0.05$，第一道刹车无法刹停；此时 $x_t$ 继续沿 $-g$ 外滑，直到撞上 $0.12|x_{\\text{fut}}|+\\frac{P}{S}x_{\\text{put}}\\le 0.30$ 的 30% 保证金斜线，在向内法向约束力下贴墙停住——这就是第二道硬刹车。'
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

  function drawDarkHalo(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var a = alpha !== undefined ? alpha : 1;
    var g = ctx.createRadialGradient(0, 0, rx * 0.14, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.82 * a).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.46 * a).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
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

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var rad = Math.max(2, r * 3.2);
    var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.40);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0 + x, 0 + y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Tail Scenario Pool (14 crash + 10 basis headwind) for dynamic top-15 sort
  // ---------------------------------------------------------------------------
  var CRASH_BASE = [0.96, 0.91, 0.87, 0.83, 0.79, 0.75, 0.72, 0.68, 0.65, 0.62, 0.59, 0.56, 0.53, 0.48];
  var BASIS_BASE = [0.51, 0.47, 0.44, 0.41, 0.39, 0.36, 0.34, 0.32, 0.29, 0.26];

  function getTop15Scenarios(uAct1, uAct2) {
    var list = [];
    var i;
    if (uAct2 <= 0.001) {
      for (i = 0; i < CRASH_BASE.length; i++) {
        // Crimson crash bars shrink rapidly as hedge uAct1 increases
        var vc = CRASH_BASE[i] * (1 - 0.66 * uAct1);
        list.push({ id: 'c' + i, kind: 'crash', val: vc });
      }
      for (i = 0; i < BASIS_BASE.length; i++) {
        // Violet basis-headwind bars rise as short-futures / long-put position grows
        var vb = BASIS_BASE[i] + (0.31 - 0.012 * i) * uAct1;
        list.push({ id: 'b' + i, kind: 'basis', val: vb });
      }
    } else {
      // Act 2: Systemic crash regime (2020-02-03), crimson losses surge & stay dominant
      for (i = 0; i < CRASH_BASE.length; i++) {
        var vc2 = lerp(
          CRASH_BASE[i] * 0.34,
          Math.min(0.99, (CRASH_BASE[i] * 1.04) * (1 - 0.20 * uAct2)),
          easeOutCubic(clamp01(uAct2 * 2.2))
        );
        list.push({ id: 'c' + i, kind: 'crash', val: vc2 });
      }
      for (i = 0; i < BASIS_BASE.length; i++) {
        var vb2 = BASIS_BASE[i] * 0.65 + 0.14;
        list.push({ id: 'b' + i, kind: 'basis', val: vb2 });
      }
    }
    list.sort(function (a, b) { return b.val - a.val; });
    return list.slice(0, 15);
  }

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-07b-crisis-brakes'] = function (el) {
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

        // Subtle radial deep-space atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // -------------------------------------------------------------------
        // Timeline & Phase Factors
        // Act 1: p = 0.00..0.58
        //   - Intro & slide: p = 0.04..0.44
        //   - Interior brake lock: p = 0.44..0.58
        // Act 2: p = 0.58..1.00
        //   - Switch to systemic crash + pentagon walls appear: p = 0.58..0.66
        //   - Slide from origin/interior to 30% margin wall: p = 0.66..0.84
        //   - Impact ring + inward normal & hold: p = 0.84..1.00
        // -------------------------------------------------------------------
        var isAct2 = p >= 0.58;
        var uSlide1 = easeInOutCubic(seg(p, 0.05, 0.43));
        var pBrake1Lock = easeOutCubic(seg(p, 0.43, 0.49));
        var pAct1Fade = 1 - easeInOutCubic(seg(p, 0.56, 0.60));

        var pAct2In = easeOutCubic(seg(p, 0.58, 0.65));
        var uSlide2 = easeInOutCubic(seg(p, 0.65, 0.84));
        var pWallHit = seg(p, 0.84, 0.91);
        var pBrake2Lock = easeOutCubic(seg(p, 0.84, 0.89));

        // Impact shake on wall collision
        var shakeImpulse = (p >= 0.84 && p <= 0.875)
          ? Math.sin(seg(p, 0.84, 0.875) * Math.PI) * 1.0
          : 0;
        var shakeHandle = null;
        if (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function') {
          shakeHandle = root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 2.0, freq: 46 });
        }

        // -------------------------------------------------------------------
        // LEFT PANEL: Quadrant-II Position Plane (x_fut <= 0, x_put >= 0)
        // Origin (0, 0) at (360, 355); scaleX = 240 px/unit, scaleY = 84 px/unit
        // -------------------------------------------------------------------
        var oxPlane = 360;
        var oyPlane = 355;
        var sxPlane = 240;
        var syPlane = 84;

        function toPlane(xf, xp) {
          return {
            x: oxPlane + xf * sxPlane,
            y: oyPlane - xp * syPlane
          };
        }

        // Subtle Q-II tint & grid
        ctx.save();
        ctx.fillStyle = 'rgba(52,211,153,0.032)';
        ctx.fillRect(60, 74, oxPlane - 60, oyPlane - 74);

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var gx, gy;
        for (gx = -1.0; gx <= 0; gx += 0.25) {
          var pxLine = oxPlane + gx * sxPlane;
          ctx.beginPath();
          ctx.moveTo(pxLine, 74);
          ctx.lineTo(pxLine, oyPlane);
          ctx.stroke();
        }
        for (gy = 0.5; gy <= 3.0; gy += 0.5) {
          var pyLine = oyPlane - gy * syPlane;
          ctx.beginPath();
          ctx.moveTo(60, pyLine);
          ctx.lineTo(oxPlane, pyLine);
          ctx.stroke();
        }

        // Coordinate Axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(54, oyPlane);
        ctx.lineTo(384, oyPlane);
        ctx.moveTo(oxPlane, 382);
        ctx.lineTo(oxPlane, 62);
        ctx.stroke();

        // Axis ticks & labels (strictly inside [24,756] x [22,418])
        drawDarkHalo(ctx, 210, 36, 152, 16, 0.85);
        drawMath(ctx, '第二象限仓位平面：$x_{\\text{fut}} \\le 0,\\; x_{\\text{put}} \\ge 0$', 42, 36, {
          size: 13.5, color: C.ivory, align: 'left', baseline: 'middle'
        });

        drawMath(ctx, '$x_{\\text{put}}$', 368, 56, {
          size: 12, color: C.slate, align: 'left', baseline: 'middle'
        });
        drawMath(ctx, '$x_{\\text{fut}}$', 50, 370, {
          size: 12, color: C.slate, align: 'left', baseline: 'middle'
        });
        drawMath(ctx, '$(0,0)$', 364, 370, {
          size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
        });
        drawMath(ctx, '$-1$', 120, 370, {
          size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
        });
        ctx.restore();

        // -------------------------------------------------------------------
        // Act 2 Feasible Pentagon Walls (Section 3.2)
        // x_fut <= 0, x_put >= 0, x_fut >= -1, x_put <= 3.0,
        // 0.12|x_fut| + (P/S)x_put <= 0.30 (with P/S = 0.08 -> (-1, 2.25) to (-0.5, 3.0))
        // -------------------------------------------------------------------
        if (pAct2In > 0.01) {
          ctx.save();
          ctx.globalAlpha = pAct2In;

          var v0 = toPlane(0, 0);
          var v1 = toPlane(-1.0, 0);
          var v2 = toPlane(-1.0, 2.25);
          var v3 = toPlane(-0.5, 3.0);
          var v4 = toPlane(0, 3.0);

          // Feasible pentagon interior fill
          ctx.fillStyle = 'rgba(244,63,94,0.065)';
          ctx.beginPath();
          ctx.moveTo(v0.x, v0.y);
          ctx.lineTo(v1.x, v1.y);
          ctx.lineTo(v2.x, v2.y);
          ctx.lineTo(v3.x, v3.y);
          ctx.lineTo(v4.x, v4.y);
          ctx.closePath();
          ctx.fill();

          // Soft boundary for x_put <= 3.0 and axes
          ctx.strokeStyle = 'rgba(244,63,94,0.35)';
          ctx.lineWidth = 1.3;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(v3.x, v3.y);
          ctx.lineTo(v4.x, v4.y);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Hard wall 1: position cap x_fut >= -1
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(v1.x, v1.y);
          ctx.lineTo(v2.x, v2.y);
          ctx.stroke();

          // Hard wall 2: 30% margin diagonal 0.12|x_fut| + (P/S)x_put <= 0.30
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(v2.x, v2.y);
          ctx.lineTo(v3.x, v3.y);
          ctx.stroke();

          // Labels for the two §3.2 hard walls
          drawDarkHalo(ctx, 82, 248, 36, 15, pAct2In);
          drawMath(ctx, '$x_{\\text{fut}} \\ge -1$', 114, 248, {
            size: 11.8, color: C.crimsonBright, align: 'right', baseline: 'middle'
          });

          // Leader line to 30% margin diagonal (starts cleanly below fraction denominator S)
          var diagMid = toPlane(-0.66, 2.76);
          ctx.strokeStyle = 'rgba(253,164,175,0.65)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(diagMid.x, diagMid.y);
          ctx.lineTo(212, 87);
          ctx.stroke();

          drawDarkHalo(ctx, 212, 65, 134, 16, pAct2In);
          drawMath(ctx, '$0.12|x_{\\text{fut}}| + \\frac{P}{S}x_{\\text{put}} \\le 0.30$', 212, 65, {
            size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // Emerald Position Dot x_t & Trajectory along -g
        // Act 1: (0,0) -> x_t* = (-0.48, 1.05)
        // Act 2: restarts from (0,0) -> collides with diagonal at (-0.78, 2.58)
        // -------------------------------------------------------------------
        var xfCur, xpCur;
        var xfStar = -0.48;
        var xpStar = 1.05;
        var xfWall = -0.78;
        var xpWall = 2.58; // 0.12*0.78 + 0.08*2.58 = 0.0936 + 0.2064 = 0.30

        if (!isAct2) {
          xfCur = lerp(0, xfStar, uSlide1);
          xpCur = lerp(0, xpStar, uSlide1);
        } else {
          xfCur = lerp(0, xfWall, uSlide2);
          xpCur = lerp(0, xpWall, uSlide2);
        }

        var ptOrigin = toPlane(0, 0);
        var ptCur = toPlane(xfCur, xpCur);

        // Trajectory trail along -g
        ctx.save();
        ctx.strokeStyle = 'rgba(52,211,153,0.48)';
        ctx.lineWidth = 2.0;
        setDashSafe(ctx, [5, 4]);
        ctx.beginPath();
        ctx.moveTo(ptOrigin.x, ptOrigin.y);
        ctx.lineTo(ptCur.x, ptCur.y);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // While sliding, show -g driving arrow ahead of x_t
        if ((!isAct2 && uSlide1 > 0.03 && uSlide1 < 0.96) || (isAct2 && uSlide2 > 0.03 && uSlide2 < 0.98)) {
          var dirX = isAct2 ? (xfWall * sxPlane) : (xfStar * sxPlane);
          var dirY = isAct2 ? (-xpWall * syPlane) : (-xpStar * syPlane);
          var dLen = Math.sqrt(dirX * dirX + dirY * dirY);
          var ux = dirX / dLen;
          var uy = dirY / dLen;
          var driveLen = isAct2 ? 48 : 38;
          drawArrow(ctx, ptCur.x, ptCur.y, ptCur.x + ux * driveLen, ptCur.y + uy * driveLen, C.orangeBright, 2.2, 8, null);
          drawDarkHalo(ctx, ptCur.x + ux * (driveLen + 14), ptCur.y + uy * (driveLen + 8), 20, 13, 0.9);
          drawMath(ctx, '$-g$', ptCur.x + ux * (driveLen + 14), ptCur.y + uy * (driveLen + 8), {
            size: 12.5, color: C.orangeBright, align: 'center', baseline: 'middle'
          });
        }

        // Act 1 Lock: opposing balanced arrows g(x_t*) vs rho x_t*/||x_t*||_2
        if (!isAct2 && pBrake1Lock > 0.02) {
          ctx.save();
          ctx.globalAlpha = pBrake1Lock * pAct1Fade;

          var dxStar = ptCur.x - ptOrigin.x;
          var dyStar = ptCur.y - ptOrigin.y;
          var lenStar = Math.sqrt(dxStar * dxStar + dyStar * dyStar);
          var uxStar = dxStar / lenStar;
          var uyStar = dyStar / lenStar;
          var balLen = 54 * pBrake1Lock;

          // Outward: rho x_t* / ||x_t*||_2 (GOLD)
          drawArrow(ctx, ptCur.x, ptCur.y, ptCur.x + uxStar * balLen, ptCur.y + uyStar * balLen, C.goldBright, 2.5, 8.5, null);
          // Inward: g(x_t*) (ORANGE)
          drawArrow(ctx, ptCur.x, ptCur.y, ptCur.x - uxStar * balLen, ptCur.y - uyStar * balLen, C.orangeBright, 2.5, 8.5, null);

          drawDarkHalo(ctx, ptCur.x + uxStar * (balLen + 12) - 10, ptCur.y + uyStar * (balLen + 10) - 12, 58, 15, pBrake1Lock * pAct1Fade);
          drawMath(ctx, '$\\rho \\frac{x_t^*}{\\|x_t^*\\|_2}$', ptCur.x + uxStar * (balLen + 12) - 10, ptCur.y + uyStar * (balLen + 10) - 12, {
            size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 320, 280, 36, 14, pBrake1Lock * pAct1Fade);
          drawMath(ctx, '$g(x_t^*)$', 320, 280, {
            size: 12.5, color: C.orangeBright, align: 'center', baseline: 'middle'
          });

          // Brake 1 interior opaque dark pill
          drawPill(ctx, 84, 300, 204, 28, 'rgba(52,211,153,0.62)', 1.0);
          drawMath(ctx, '第一道刹车：内生刹停', 186, 314, {
            size: 13.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // Act 2 Wall Collision: impact ring + inward normal arrow + Brake 2 label
        if (isAct2 && pWallHit > 0.005) {
          var ringR = 8 + 38 * easeOutCubic(pWallHit);
          var ringA = (1 - pWallHit) * 0.85;
          if (ringA > 0.02) {
            ctx.save();
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 2.4;
            ctx.globalAlpha = ringA;
            ctx.beginPath();
            ctx.arc(ptCur.x, ptCur.y, ringR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (isAct2 && pBrake2Lock > 0.02) {
          ctx.save();
          ctx.globalAlpha = pBrake2Lock;

          // Inward normal to 0.12(-x_fut) + 0.08(x_put) = 0.30 is (+0.12, -0.08) in data space
          // In screen space: dx = +0.12 * sxPlane, dy = +0.08 * syPlane (down-right into pentagon)
          var nxScr = 0.12 * sxPlane;
          var nyScr = 0.08 * syPlane;
          var nLen = Math.sqrt(nxScr * nxScr + nyScr * nyScr);
          var unx = nxScr / nLen;
          var uny = nyScr / nLen;
          var normArrowLen = 50 * pBrake2Lock;

          drawArrow(ctx, ptCur.x, ptCur.y, ptCur.x + unx * normArrowLen, ptCur.y + uny * normArrowLen, C.crimsonBright, 2.8, 9, null);

          drawDarkHalo(ctx, ptCur.x + unx * normArrowLen + 48, ptCur.y + uny * normArrowLen + 4, 48, 14, pBrake2Lock);
          drawMath(ctx, '向内法向约束力', ptCur.x + unx * normArrowLen + 48, ptCur.y + uny * normArrowLen + 4, {
            size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 50, 386, 300, 28, 'rgba(244,63,94,0.68)', 1.0);
          drawMath(ctx, '第二道刹车：撞上 30% 保证金硬墙贴墙停住', 200, 400, {
            size: 12.4, color: C.ivory, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // Emerald Dot x_t
        drawGlowDot(ctx, ptCur.x, ptCur.y, 6.0, C.emeraldBright, 0.55);
        var dotTag = (!isAct2 && pBrake1Lock > 0.5) ? '$x_t^*$' : '$x_t$';
        var tagDx = (isAct2 && pBrake2Lock > 0.02) ? -18 : 20;
        var tagDy = (isAct2 && pBrake2Lock > 0.02) ? -18 : -20;
        drawDarkHalo(ctx, ptCur.x + tagDx, ptCur.y + tagDy, 18, 13, 0.9);
        drawMath(ctx, dotTag, ptCur.x + tagDx, ptCur.y + tagDy, {
          size: 13, color: C.emeraldBright, align: 'center', baseline: 'middle'
        });

        // -------------------------------------------------------------------
        // RIGHT-TOP PANEL: Dynamic Ranked Worst-15 Scenario Bar Chart
        // Region: x in [420, 748], y in [36, 232]
        // -------------------------------------------------------------------
        var rtLeft = 424;
        var rtRight = 746;
        var rtBarW = rtRight - rtLeft - 24;
        var uAct2Bar = isAct2 ? easeOutCubic(seg(p, 0.58, 0.84)) : 0;
        var top15 = getTop15Scenarios(uSlide1, uAct2Bar);

        ctx.save();
        // Subtle divider line between left plane and right panels
        ctx.strokeStyle = 'rgba(148,163,184,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(404, 34);
        ctx.lineTo(404, 408);
        ctx.stroke();

        // Header
        var rtTitle = isAct2
          ? '极端系统性暴跌（如 2020-02-03）'
          : '最差 15 个情景损失排序（尾部情景动态替换）';
        var rtTitleColor = isAct2 ? C.crimsonBright : C.ivory;
        drawDarkHalo(ctx, 584, 36, 156, 16, 0.85);
        drawMath(ctx, rtTitle, 424, 36, {
          size: 12.4, color: rtTitleColor, align: 'left', baseline: 'middle'
        });

        // Legend swatches
        ctx.fillStyle = C.crimson;
        ctx.fillRect(424, 53, 10, 8);
        drawMath(ctx, '同跌暴跌日', 438, 57, {
          size: 11.2, color: C.crimsonBright, align: 'left', baseline: 'middle'
        });

        ctx.fillStyle = C.violet;
        ctx.fillRect(520, 53, 10, 8);
        drawMath(ctx, '基差逆风日：红利跌、50涨', 534, 57, {
          size: 11.2, color: C.violetBright, align: 'left', baseline: 'middle'
        });

        // 15 Ranked Horizontal Bars
        var barStartY = 74;
        var barStepY = 10.2;
        var barH = 6.4;
        for (var bi = 0; bi < top15.length; bi++) {
          var item = top15[bi];
          var by = barStartY + bi * barStepY;
          var bw = Math.max(4, item.val * rtBarW);

          // Subtle track
          ctx.fillStyle = 'rgba(148,163,184,0.06)';
          ctx.fillRect(rtLeft + 22, by, rtBarW, barH);

          // Colored bar
          ctx.fillStyle = item.kind === 'crash' ? C.crimson : C.violet;
          ctx.fillRect(rtLeft + 22, by, bw, barH);

          // Rank index #1..#15
          ctx.fillStyle = C.muted;
          ctx.font = '10px monospace';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText('#' + (bi + 1), rtLeft + 17, by + barH * 0.5 + 0.5);
        }
        ctx.restore();

        // -------------------------------------------------------------------
        // RIGHT-BOTTOM GAUGE: Live Slope Meter ||g(x_t)||_2 vs rho = 0.05
        // Region: x in [424, 746], y in [256, 404]
        // -------------------------------------------------------------------
        var slopeVal;
        if (!isAct2) {
          // 0.072 -> 0.061 -> 0.054 -> 0.050
          slopeVal = lerp(0.072, 0.050, uSlide1);
        } else {
          // Jumps to 0.095 at crash onset, drops to 0.068 > 0.05
          slopeVal = lerp(0.095, 0.068, uSlide2);
        }

        ctx.save();
        drawDarkHalo(ctx, 496, 266, 86, 15, 0.85);
        drawMath(ctx, '实时坡度仪 $\\|g(x_t)\\|_2$', 424, 266, {
          size: 13.5, color: C.ivory, align: 'left', baseline: 'middle'
        });

        var slopeStr = slopeVal.toFixed(3);
        var slopeColor = slopeVal <= 0.0505 ? C.emeraldBright : C.orangeBright;
        drawDarkHalo(ctx, 706, 266, 48, 15, 0.85);
        drawMath(ctx, '$\\|g\\|_2 = ' + slopeStr + '$', 746, 266, {
          size: 13.5, color: slopeColor, align: 'right', baseline: 'middle'
        });

        // Gauge Track (range 0.000 .. 0.105)
        var gLeft = 428;
        var gRight = 740;
        var gW = gRight - gLeft;
        var gTop = 294;
        var gH = 26;
        var maxSlope = 0.105;

        function slopeToX(val) {
          return gLeft + clamp01(val / maxSlope) * gW;
        }

        // Background track
        ctx.fillStyle = 'rgba(148,163,184,0.10)';
        ctx.fillRect(gLeft, gTop, gW, gH);
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(gLeft, gTop, gW, gH);

        // Filled slope bar
        var xCurSlope = slopeToX(slopeVal);
        var barGrad = ctx.createLinearGradient(gLeft, 0, xCurSlope, 0);
        if (slopeVal <= 0.0505) {
          barGrad.addColorStop(0, 'rgba(52,211,153,0.45)');
          barGrad.addColorStop(1, C.emerald);
        } else {
          barGrad.addColorStop(0, 'rgba(251,146,60,0.45)');
          barGrad.addColorStop(1, isAct2 ? C.crimson : C.orange);
        }
        ctx.fillStyle = barGrad;
        ctx.fillRect(gLeft, gTop + 2, Math.max(2, xCurSlope - gLeft), gH - 4);

        // Gold threshold line at rho = 0.050
        var xRho = slopeToX(0.050);
        ctx.strokeStyle = C.goldBright;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(xRho, gTop - 7);
        ctx.lineTo(xRho, gTop + gH + 7);
        ctx.stroke();

        // Glow marker at current slope tip
        drawGlowDot(ctx, xCurSlope, gTop + gH * 0.5, 4.5, slopeColor, 0.55);

        // Gauge scale labels
        drawMath(ctx, '$0.00$', gLeft, gTop + gH + 18, {
          size: 11, color: C.muted, align: 'left', baseline: 'middle'
        });
        drawMath(ctx, '$\\rho = 0.050$', xRho, gTop + gH + 18, {
          size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
        });
        drawMath(ctx, '$0.10$', gRight, gTop + gH + 18, {
          size: 11, color: C.muted, align: 'right', baseline: 'middle'
        });

        // Bottom status readout opaque dark pill drawn LAST
        var statusMsg, statusCol, statusBorder;
        if (!isAct2) {
          if (pBrake1Lock > 0.5) {
            statusMsg = '$0.072 \\to 0.061 \\to 0.054 \\to 0.050$（内生刹停）';
            statusCol = C.emeraldBright;
            statusBorder = 'rgba(52,211,153,0.58)';
          } else {
            statusMsg = '尾部情景动态替换：$0.072 \\to 0.050$';
            statusCol = C.orangeBright;
            statusBorder = 'rgba(251,146,60,0.55)';
          }
        } else {
          statusMsg = '$0.095 \\to 0.068 > 0.05$（未刹停，撞向硬墙）';
          statusCol = C.crimsonBright;
          statusBorder = 'rgba(244,63,94,0.62)';
        }
        drawPill(ctx, 424, 370, 322, 28, statusBorder, 1.0);
        drawMath(ctx, statusMsg, 585, 384, {
          size: 12.2, color: statusCol, align: 'center', baseline: 'middle'
        });

        ctx.restore();

        if (shakeHandle) {
          shakeHandle.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
