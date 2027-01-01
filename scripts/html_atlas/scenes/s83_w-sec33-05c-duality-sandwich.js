/**
 * Scene 83 (#w-sec33-05c-duality-sandwich): Wasserstein 鲁棒对偶夹逼
 * Section 3.3.5 — 3-Beat, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Lower Bound (Constructive Shift)
 *   - Worst 15 of 300 points shifted by delta* = (-0.04, +0.03)
 *   - Uses exact budget (15/300) * 0.05 = 0.0025 and lifts CVaR by +0.025.
 *
 * Act 2 (p = 0.34..0.68): Upper Bound (Cauchy-Schwarz Cap)
 *   - Any feasible distribution satisfies tail shift <= 0.05 and unit damage <= ||x_k||_2 = 0.50,
 *     capping lift at <= +0.025.
 *
 * Act 3 (p = 0.68..1.01): Zero Duality Gap Clamp
 *   - Lower and upper jaws clamp tightly onto 0.025 = rho ||x_k||_2 with zero duality gap,
 *     collapsing sup_Q into a single norm term.
 *
 * Registers: window.SCENE_STUDIO['w-sec33-05c-duality-sandwich']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    grid: 'rgba(148,163,184,0.075)',
    axis: 'rgba(148,163,184,0.44)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8',
    badgeBg: 'rgba(8,13,24,0.96)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '构造性下界：将 $300$ 个情景中最差的 $15$ 个点统一平移 $\\delta^* = (-0.04, +0.03)$，恰好耗尽预算 $(15/300)\\times 0.05 = 0.0025$，并把 CVaR 精确抬升 $+0.025$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '柯西-施瓦茨上界：任意可行分布 $Q$ 都满足「尾部平均位移 $\\le 0.05$」与「单位损伤 $\\le \\|x_k\\|_2 = 0.50$」，因此风险抬升被严格封顶在 $\\le +0.025$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '上下两界在 $0.025 = \\rho\\|x_k\\|_2$ 处精确重合，对偶间隙为零；原本难以直接求解的内层 $\\sup_Q$ 直接等价化简为单个范数项 $\\rho\\|x_k\\|_2$。'
    }
  ];

  // Deterministic 15 worst tail points in 2D perturbation space
  var TAIL_PTS = [
    { x: -0.026, y: 0.018 }, { x: -0.018, y: 0.024 }, { x: -0.031, y: 0.009 },
    { x: -0.012, y: 0.015 }, { x: -0.024, y: 0.028 }, { x: -0.008, y: 0.022 },
    { x: -0.029, y: 0.021 }, { x: -0.016, y: 0.010 }, { x: -0.022, y: 0.013 },
    { x: -0.010, y: 0.027 }, { x: -0.027, y: 0.016 }, { x: -0.019, y: 0.019 },
    { x: -0.014, y: 0.025 }, { x: -0.025, y: 0.007 }, { x: -0.020, y: 0.021 }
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
    var ha = haloAlpha !== undefined ? haloAlpha : 0.45;
    ctx.save();
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen, dash) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 9, len * 0.48);
    var hw = hl * 0.46;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    if (dash && dash.length) setDashSafe(ctx, dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.65, y2 - uy * hl * 0.65);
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

  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawM(ctx, drawMath, expr, x, y, opts) {
    if (typeof drawMath !== 'function') return;
    var o = opts || {};
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= a;
    if (o.halo) {
      drawDarkHalo(ctx, x, y, o.haloRx || 90, o.haloRy || 18, 1);
    }
    drawMath(ctx, expr, x, y, {
      size: o.size || 13,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    });
    ctx.restore();
  }

  function drawStatusBadge(ctx, drawMath, x, y, w, h, text, dotCol, borderCol, textCol, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    drawRoundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = C.badgeBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawGlowDot(ctx, x + 15, y + h * 0.5, 3.8, dotCol, 0.5);
    drawM(ctx, drawMath, text, x + 28, y + h * 0.5, {
      size: 12.2, color: textCol, align: 'left', weight: 'bold'
    });
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec33-05c-duality-sandwich'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;
    var drawMath = root.drawMath;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, _t, p, st) {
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

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): Constructive Lower Bound
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.06));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          // Left 2D plane: Worst 15 points shifted by delta* = (-0.04, +0.03)
          var cx1 = 235;
          var cy1 = 238;
          var sc1 = 2400; // 0.05 -> 120 px

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var g1 = -2; g1 <= 2; g1++) {
            if (g1 === 0) continue;
            var gx1 = cx1 + g1 * 0.025 * sc1;
            var gy1 = cy1 - g1 * 0.025 * sc1;
            ctx.beginPath();
            ctx.moveTo(gx1, 76);
            ctx.lineTo(gx1, 386);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(76, gy1);
            ctx.lineTo(394, gy1);
            ctx.stroke();
          }

          drawArrow(ctx, 82, cy1, 392, cy1, C.axis, 1.4, 7, null);
          drawArrow(ctx, cx1, 384, cx1, 78, C.axis, 1.4, 7, null);

          // Radius 0.05 circle around origin showing ||delta*||_2 = 0.05
          ctx.strokeStyle = 'rgba(247,183,49,0.42)';
          ctx.lineWidth = 1.5;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.arc(cx1, cy1, 0.05 * sc1, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Shift progress
          var shiftT = easeInOutCubic(seg(p, 0.07, 0.21));
          var dxStar = -0.04 * shiftT;
          var dyStar = 0.03 * shiftT;

          // Draw 15 worst points before & after shift
          for (var ti = 0; ti < TAIL_PTS.length; ti++) {
            var pt = TAIL_PTS[ti];
            var px0 = cx1 + pt.x * sc1;
            var py0 = cy1 - pt.y * sc1;
            var px1 = cx1 + (pt.x + dxStar) * sc1;
            var py1 = cy1 - (pt.y + dyStar) * sc1;

            // Faint original ghost
            ctx.fillStyle = 'rgba(148,163,184,0.34)';
            ctx.beginPath();
            ctx.arc(px0, py0, 2.8, 0, Math.PI * 2);
            ctx.fill();

            if (shiftT > 0.04) {
              ctx.strokeStyle = 'rgba(52,211,153,0.34)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(px0, py0);
              ctx.lineTo(px1, py1);
              ctx.stroke();
            }
            drawGlowDot(ctx, px1, py1, 3.6, C.crimsonBright, 0.42);
          }

          // Master shift arrow delta* = (-0.04, +0.03) from origin
          if (shiftT > 0.02) {
            var tipX = cx1 + dxStar * sc1;
            var tipY = cy1 - dyStar * sc1;
            drawArrow(ctx, cx1, cy1, tipX, tipY, C.emerald, 3.0, 10, null);
            drawGlowDot(ctx, tipX, tipY, 4.5, C.emeraldBright, 0.65);
          }

          drawM(ctx, drawMath, '最差 $15/300$ 个点平移 $\\delta^* = (-0.04, +0.03)$', 235, 52, {
            size: 13.5, color: C.emeraldBright, halo: true, haloRx: 155
          });
          drawRoundRect(ctx, 274, 93, 104, 26, 7);
          ctx.fillStyle = C.badgeBg;
          ctx.fill();
          ctx.strokeStyle = 'rgba(247,183,49,0.58)';
          ctx.lineWidth = 1.25;
          ctx.stroke();
          drawM(ctx, drawMath, '$\\|\\delta^*\\|_2 = 0.05$', 326, 106, {
            size: 12.2, color: C.goldBright
          });

          // Right side: Budget meter & CVaR lift bar
          var meterX = 468;
          var meterW = 248;
          var budgetRatio = shiftT;

          drawM(ctx, drawMath, 'Wasserstein 预算消耗', meterX + meterW * 0.5, 108, {
            size: 13.2, color: C.text, halo: true, haloRx: 96
          });
          ctx.fillStyle = 'rgba(148,163,184,0.16)';
          drawRoundRect(ctx, meterX, 128, meterW, 20, 6);
          ctx.fill();

          if (budgetRatio > 0.01) {
            var fillGrad = ctx.createLinearGradient(meterX, 0, meterX + meterW, 0);
            fillGrad.addColorStop(0, C.gold);
            fillGrad.addColorStop(1, C.emerald);
            ctx.fillStyle = fillGrad;
            drawRoundRect(ctx, meterX, 128, meterW * budgetRatio, 20, 6);
            ctx.fill();
          }
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.2;
          drawRoundRect(ctx, meterX, 128, meterW, 20, 6);
          ctx.stroke();

          drawM(ctx, drawMath, '$(15/300)\\times 0.05 = 0.0025$', meterX + meterW * 0.5, 168, {
            size: 12.8, color: C.goldBright, halo: true, haloRx: 112
          });

          // CVaR Lift Bar
          var liftBaseY = 352;
          var liftMaxH = 118;
          var liftH = liftMaxH * shiftT;
          var barX = 548;
          var barW = 88;

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(476, liftBaseY);
          ctx.lineTo(708, liftBaseY);
          ctx.stroke();

          var barGrad = ctx.createLinearGradient(0, liftBaseY - liftH, 0, liftBaseY);
          barGrad.addColorStop(0, C.emerald);
          barGrad.addColorStop(1, 'rgba(52,211,153,0.28)');
          ctx.fillStyle = barGrad;
          ctx.fillRect(barX, liftBaseY - liftH, barW, liftH);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(barX, liftBaseY - liftH, barW, liftH);

          var valLbl = '+' + (0.025 * shiftT).toFixed(3);
          drawM(ctx, drawMath, '$\\Delta\\text{CVaR} = ' + valLbl + '$', barX + barW * 0.5, liftBaseY - liftH - 18, {
            size: 13.5, color: C.emeraldBright, halo: true, haloRx: 80
          });

          drawStatusBadge(
            ctx, drawMath, 456, 376, 272, 30,
            '下界成立：最坏抬升 ≥ +0.025',
            C.emerald, 'rgba(52,211,153,0.65)', C.emeraldBright,
            easeOutCubic(seg(p, 0.16, 0.24))
          );

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): Upper Bound (Cauchy-Schwarz Cap)
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.385));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // Left: Feasible shift ball ||delta_tail||_2 <= 0.05 & direction x_k = (-0.40, +0.30)
          var cx2 = 225;
          var cy2 = 230;
          var rBall = 112; // 0.05 radius

          drawArrow(ctx, 76, cy2, 374, cy2, C.axis, 1.3, 6, null);
          drawArrow(ctx, cx2, 372, cx2, 84, C.axis, 1.3, 6, null);

          // Shaded feasible ball
          var ballGrad = ctx.createRadialGradient(cx2, cy2, 8, cx2, cy2, rBall);
          ballGrad.addColorStop(0, 'rgba(96,165,250,0.22)');
          ballGrad.addColorStop(1, 'rgba(96,165,250,0.04)');
          ctx.fillStyle = ballGrad;
          ctx.beginPath();
          ctx.arc(cx2, cy2, rBall, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 2.0;
          setDashSafe(ctx, [6, 4]);
          ctx.beginPath();
          ctx.arc(cx2, cy2, rBall, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Sweeping arbitrary feasible tail shift delta inside ball
          var theta = lerp(-0.4, 2.49, easeInOutCubic(seg(p, 0.38, 0.56)));
          var mag = 0.85 * rBall;
          var dTipX = cx2 + Math.cos(theta) * mag;
          var dTipY = cy2 - Math.sin(theta) * mag;
          drawArrow(ctx, cx2, cy2, dTipX, dTipY, C.orange, 2.6, 9, null);
          drawGlowDot(ctx, dTipX, dTipY, 4.2, C.orangeBright, 0.55);

          // Reference x_k direction (-0.40, +0.30)
          drawArrow(ctx, cx2, cy2, cx2 - 0.8 * rBall, cy2 - 0.6 * rBall, C.cyan, 2.2, 8, [4, 3]);

          drawM(ctx, drawMath, '任意可行分布 $Q$：尾部平均位移 $\\le 0.05$', 225, 52, {
            size: 13.2, color: C.blueBright, halo: true, haloRx: 148
          });
          drawM(ctx, drawMath, '$x_k = (-0.40, +0.30)$', 112, 118, {
            size: 12.2, color: C.cyanBright, halo: true, haloRx: 78
          });

          // Right: Cauchy-Schwarz two-factor ceiling opaque dark pill
          var pCards = easeOutCubic(seg(p, 0.40, 0.52));
          if (pCards > 0.01) {
            ctx.save();
            ctx.globalAlpha *= pCards;
            drawRoundRect(ctx, 434, 92, 314, 64, 9);
            ctx.fillStyle = C.badgeBg;
            ctx.fill();
            ctx.strokeStyle = 'rgba(251,146,60,0.52)';
            ctx.lineWidth = 1.25;
            ctx.stroke();
            drawM(ctx, drawMath, '$\\Delta\\text{CVaR}(Q) \\le \\|\\bar{\\delta}_{\\text{tail}}\\|_2 \\cdot \\|x_k\\|_2$', 591, 112, {
              size: 13.0, color: C.ivory
            });
            drawM(ctx, drawMath, '$\\le 0.05 \\times 0.50 = 0.025$', 591, 138, {
              size: 13.2, color: C.orangeBright, weight: 'bold'
            });
            ctx.restore();
          }

          // Ceiling bar at 0.025
          var ceilY = 232;
          var floorY = 342;
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 2.4;
          setDashSafe(ctx, [7, 4]);
          ctx.beginPath();
          ctx.moveTo(446, ceilY);
          ctx.lineTo(712, ceilY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Candidate lift oscillating below ceiling
          var curProj = Math.max(0.15, Math.abs(Math.cos(theta - 2.49)) * 0.85);
          var candH = (floorY - ceilY) * curProj;
          ctx.fillStyle = 'rgba(251,146,60,0.45)';
          ctx.fillRect(542, floorY - candH, 76, candH);
          ctx.strokeStyle = C.orange;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(542, floorY - candH, 76, candH);

          drawM(ctx, drawMath, '上界封顶：$+0.025$', 580, ceilY - 18, {
            size: 13.5, color: C.orangeBright, halo: true, haloRx: 90
          });

          drawStatusBadge(
            ctx, drawMath, 446, 376, 282, 30,
            '上界成立：任意可行抬升 ≤ +0.025',
            C.orange, 'rgba(251,146,60,0.68)', C.orangeBright,
            easeOutCubic(seg(p, 0.48, 0.56))
          );

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Zero Duality Gap Clamp
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var clampT = easeInOutCubic(seg(p, 0.71, 0.85));
          var targetY = 205;
          var lowerY = lerp(310, targetY + 6, clampT);
          var upperY = lerp(100, targetY - 6, clampT);

          // Left-center: Vertical Sandwich Clamp Axis
          var axisX = 240;
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(axisX, 74);
          ctx.lineTo(axisX, 346);
          ctx.stroke();

          // Target line 0.025 = rho ||x_k||_2
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          setDashSafe(ctx, [6, 4]);
          ctx.beginPath();
          ctx.moveTo(96, targetY);
          ctx.lineTo(384, targetY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Upper Jaw (Orange)
          ctx.strokeStyle = C.orangeBright;
          ctx.fillStyle = 'rgba(251,146,60,0.18)';
          ctx.lineWidth = 2.6;
          ctx.fillRect(108, upperY - 26, 264, 26);
          ctx.strokeRect(108, upperY - 26, 264, 26);
          drawArrow(ctx, axisX, upperY - 46, axisX, upperY - 28, C.orangeBright, 2.2, 8, null);
          drawM(ctx, drawMath, '上界 $\\le 0.05 \\times 0.50$', 240, upperY - 13, {
            size: 12.6, color: C.orangeBright
          });

          // Lower Jaw (Emerald)
          ctx.strokeStyle = C.emeraldBright;
          ctx.fillStyle = 'rgba(52,211,153,0.18)';
          ctx.lineWidth = 2.6;
          ctx.fillRect(108, lowerY, 264, 26);
          ctx.strokeRect(108, lowerY, 264, 26);
          drawArrow(ctx, axisX, lowerY + 46, axisX, lowerY + 28, C.emeraldBright, 2.2, 8, null);
          drawM(ctx, drawMath, '下界 $\\ge (15/15) \\times 0.05 \\times 0.50 = 0.025$', 240, lowerY + 13, {
            size: 11.4, color: C.emeraldBright
          });

          if (clampT > 0.85) {
            drawGlowDot(ctx, axisX, targetY, 6.0, C.goldBright, 0.8);
          }

          drawM(ctx, drawMath, '$0.025 = \\rho\\|x_k\\|_2$', 240, 50, {
            size: 14.5, color: C.goldBright, halo: true, haloRx: 95
          });

          // Right side: Collapse of sup_Q into a single norm term
          var colA = easeOutCubic(seg(p, 0.77, 0.88));
          drawM(ctx, drawMath, '$\\sup_{Q \\in \\mathcal{B}_\\rho} \\text{CVaR}_Q(L)$', 575, 132, {
            size: 15.5, color: C.crimsonBright, alpha: colA, halo: true, haloRx: 120
          });
          drawArrow(ctx, 575, 158, 575, 198, C.goldBright, 2.4, 9, null);
          drawM(ctx, drawMath, '$\\text{CVaR}_{P_N}(L) + \\rho\\|x_k\\|_2$', 575, 224, {
            size: 16.5, color: C.goldBright, alpha: colA, halo: true, haloRx: 135
          });
          drawM(ctx, drawMath, '无需内层优化，化为单个范数项', 575, 266, {
            size: 13.0, color: C.text, alpha: colA, halo: true, haloRx: 125
          });

          drawStatusBadge(
            ctx, drawMath, 434, 344, 294, 32,
            '零对偶间隙：上下界精确夹逼至 0.025',
            C.gold, 'rgba(247,183,49,0.72)', C.goldBright,
            easeOutCubic(seg(p, 0.84, 0.92))
          );

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
