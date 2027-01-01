/**
 * Scene 91 (#w-sec35-01b-epigraph-slider-press): Epigraph 滑块压紧与锥面双截面
 * Section 3.5.1b — 3-Act, 24.0s 3Blue1Brown Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 可行内点与松弛余量
 *   - 展示三维二阶锥 Q^3 内的可行点 x_t = (-0.40, +0.30)，||x_t||_2 = 0.50，
 *     标量高度 t_1 = 0.80 悬空于锥面上方（严格满足 ||x_t||_2 < t_1）。
 * Act 2 (p = 0.34..0.68): 目标函数 min ρ t_1 向下压紧滑块
 *   - t_1 从 0.80 -> 0.65 -> 0.50 一路压低，目标函数节省 0.05 * 0.30 = 0.015，
 *     直到紧贴锥面边界 t_1* = 0.50。
 * Act 3 (p = 0.68..1.01): 竖切与横切双截面还原几何本质
 *   - 竖直切片 x_2 = 0 还原一维 V 形折角 |x_1| <= t_1；
 *   - 水平切片 t_1 = 0.50 还原半径 0.50 的二维圆盘。
 *
 * Registers: window.SCENE_STUDIO['w-sec35-01b-epigraph-slider-press']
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
    cyan: '#22d3ee',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在三维二阶锥 $\\mathcal{Q}^3$ 中，取仓位向量 $x_t = (-0.40, +0.30)$，其欧氏范数 $\\|x_t\\|_2 = 0.50$。若高度变量取 $t_1 = 0.80$，该点悬空在锥体内部上方，存在 $0.30$ 的冗余高度。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '目标函数 $\\min\\ \\rho t_1$ 像一只无形的手将滑块 $t_1$ 向下压紧：高度从 $0.80$ 降至 $0.65$ 再到 $0.50$，当 $\\rho = 0.05$ 时目标值净降 $0.05 \\times 0.30 = 0.015$，直到死死贴合在锥面边界 $t_1^* = 0.50$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '沿 $x_2 = 0$ 竖直切开圆锥，我们重新看到一维绝对值那样的 V 形尖角 $|x_1| \\le t_1$；而沿 $t_1 = 0.50$ 水平切开，则得到半径为 $0.50$ 的二维实心圆盘。'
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 9, len * 0.48);
    var hw = hl * 0.45;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * (hl * 0.7), y2 - uy * (hl * 0.7));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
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

  function project3D(x1, x2, t, cx, cy, s, phi) {
    var cp = Math.cos(phi);
    var sp = Math.sin(phi);
    var xCam = x1 * cp - x2 * sp;
    var yCam = x1 * sp + x2 * cp;
    return {
      u: cx + s * xCam,
      v: cy - s * (0.92 * t - 0.30 * yCam),
      depth: yCam
    };
  }

  function drawCone3D(ctx, cx, cy, s, phi, tMax, activeT, activeColor) {
    var nGen = 24;
    var nLat = 5;
    var i, k, ang, x1, x2, pt;
    var topV = cy - s * 0.92 * tMax;
    var topRx = s * tMax;
    var topRy = s * 0.30 * tMax;

    ctx.save();

    // Translucent cone body
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - topRx, topV);
    ctx.ellipse(cx, topV, topRx, topRy, 0, Math.PI, 0, true);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    var grad = ctx.createLinearGradient(cx, topV - topRy, cx, cy);
    grad.addColorStop(0, 'rgba(247,183,49,0.10)');
    grad.addColorStop(0.7, 'rgba(247,183,49,0.06)');
    grad.addColorStop(1, 'rgba(247,183,49,0.02)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Open rim fill
    ctx.beginPath();
    ctx.ellipse(cx, topV, topRx, topRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(247,183,49,0.045)';
    ctx.fill();

    // Generatrices
    for (i = 0; i < nGen; i++) {
      ang = (i / nGen) * Math.PI * 2;
      x1 = tMax * Math.cos(ang);
      x2 = tMax * Math.sin(ang);
      pt = project3D(x1, x2, tMax, cx, cy, s, phi);
      ctx.strokeStyle = pt.depth >= 0 ? 'rgba(247,183,49,0.26)' : 'rgba(247,183,49,0.10)';
      ctx.lineWidth = pt.depth >= 0 ? 1.0 : 0.7;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pt.u, pt.v);
      ctx.stroke();
    }

    // Outer silhouette edges
    ctx.strokeStyle = 'rgba(247,183,49,0.68)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - topRx, topV);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + topRx, topV);
    ctx.stroke();

    // Latitude rings
    for (k = 1; k <= nLat; k++) {
      var rk = (k / nLat) * tMax;
      var kv = cy - s * 0.92 * rk;
      ctx.strokeStyle = k === nLat ? 'rgba(247,183,49,0.58)' : 'rgba(247,183,49,0.18)';
      ctx.lineWidth = k === nLat ? 1.4 : 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, kv, s * rk, s * 0.30 * rk, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active height ring
    if (activeT > 0.05) {
      var av = cy - s * 0.92 * activeT;
      ctx.strokeStyle = activeColor || C.emeraldBright;
      ctx.lineWidth = 1.8;
      setDashSafe(ctx, [5, 4]);
      ctx.beginPath();
      ctx.ellipse(cx, av, s * activeT, s * 0.30 * activeT, 0, 0, Math.PI * 2);
      ctx.stroke();
      setDashSafe(ctx, []);
    }

    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec35-01b-epigraph-slider-press'] = function (el) {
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

        // Subtle radial background
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 450);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.18)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Smooth cone center shift in Act 3 to make room for dual cross-sections
        var shiftT = easeInOutCubic(seg(p, 0.66, 0.76));
        var coneCx = lerp(265, 225, shiftT);
        var coneCy = 358;
        var coneS = lerp(275, 235, shiftT);
        var phi = 20 * Math.PI / 180;
        var tMax = 0.88;

        // Current t_1 value across Acts 1 -> 2 -> 3
        // Act 1: 0.80
        // Act 2: 0.80 -> 0.65 (p=0.36..0.48), hold slightly, 0.65 -> 0.50 (p=0.52..0.63)
        var t1Val = 0.80;
        if (p >= 0.36 && p < 0.50) {
          t1Val = lerp(0.80, 0.65, easeInOutCubic(seg(p, 0.36, 0.47)));
        } else if (p >= 0.50) {
          t1Val = lerp(0.65, 0.50, easeInOutCubic(seg(p, 0.51, 0.62)));
        }

        var isTight = t1Val <= 0.502;
        var ptColor = isTight ? C.emeraldBright : C.crimsonBright;

        // Draw 3D Cone
        drawCone3D(ctx, coneCx, coneCy, coneS, phi, tMax, t1Val, isTight ? C.emerald : C.gold);

        // Base axes on t = 0
        var ax1Neg = project3D(-0.92, 0, 0, coneCx, coneCy, coneS, phi);
        var ax1Pos = project3D(0.92, 0, 0, coneCx, coneCy, coneS, phi);
        var ax2Neg = project3D(0, -0.92, 0, coneCx, coneCy, coneS, phi);
        var ax2Pos = project3D(0, 0.92, 0, coneCx, coneCy, coneS, phi);
        var tTop = project3D(0, 0, 0.96, coneCx, coneCy, coneS, phi);

        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(ax1Neg.u, ax1Neg.v);
        ctx.lineTo(ax1Pos.u, ax1Pos.v);
        ctx.moveTo(ax2Neg.u, ax2Neg.v);
        ctx.lineTo(ax2Pos.u, ax2Pos.v);
        ctx.stroke();
        drawArrow(ctx, coneCx, coneCy, tTop.u, tTop.v, 'rgba(248,250,252,0.55)', 1.3, 7);
        ctx.restore();

        drawMath(ctx, '$x_1$', ax1Pos.u + 10, ax1Pos.v + 2, { size: 12.5, color: C.slate, align: 'left', baseline: 'middle' });
        drawMath(ctx, '$x_2$', ax2Pos.u - 10, ax2Pos.v + 6, { size: 12.5, color: C.slate, align: 'right', baseline: 'middle' });
        drawMath(ctx, '$t_1$', tTop.u + 10, tTop.v + 4, { size: 13, color: C.ivory, align: 'left', baseline: 'middle' });

        // Act 3: Highlight slice planes on the 3D cone
        var sliceVis = easeOutCubic(seg(p, 0.69, 0.77));
        if (sliceVis > 0.01) {
          ctx.save();
          ctx.globalAlpha = sliceVis;

          // Vertical slice x_2 = 0 (cyan V-outline)
          var vLeft = project3D(-tMax, 0, tMax, coneCx, coneCy, coneS, phi);
          var vRight = project3D(tMax, 0, tMax, coneCx, coneCy, coneS, phi);
          ctx.fillStyle = 'rgba(34,211,238,0.12)';
          ctx.beginPath();
          ctx.moveTo(coneCx, coneCy);
          ctx.lineTo(vLeft.u, vLeft.v);
          ctx.lineTo(vRight.u, vRight.v);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(vLeft.u, vLeft.v);
          ctx.lineTo(coneCx, coneCy);
          ctx.lineTo(vRight.u, vRight.v);
          ctx.stroke();

          // Horizontal slice t_1 = 0.50 (emerald disk)
          var hCenterV = coneCy - coneS * 0.92 * 0.50;
          ctx.fillStyle = 'rgba(52,211,153,0.18)';
          ctx.beginPath();
          ctx.ellipse(coneCx, hCenterV, coneS * 0.50, coneS * 0.30 * 0.50, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.ellipse(coneCx, hCenterV, coneS * 0.50, coneS * 0.30 * 0.50, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.restore();
        }

        // Feasible point x_t = (-0.40, +0.30) and vertical drop line
        var x1Val = -0.40;
        var x2Val = 0.30;
        var basePt = project3D(x1Val, x2Val, 0, coneCx, coneCy, coneS, phi);
        var coneWallPt = project3D(x1Val, x2Val, 0.50, coneCx, coneCy, coneS, phi);
        var sliderPt = project3D(x1Val, x2Val, t1Val, coneCx, coneCy, coneS, phi);

        // Base radius line from origin to x_t
        ctx.save();
        ctx.strokeStyle = 'rgba(96,165,250,0.65)';
        ctx.lineWidth = 1.4;
        setDashSafe(ctx, [4, 3]);
        ctx.beginPath();
        ctx.moveTo(coneCx, coneCy);
        ctx.lineTo(basePt.u, basePt.v);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Vertical drop line from sliderPt down to basePt
        ctx.save();
        ctx.strokeStyle = isTight ? 'rgba(52,211,153,0.75)' : 'rgba(251,113,133,0.75)';
        ctx.lineWidth = 1.8;
        setDashSafe(ctx, [4, 3]);
        ctx.beginPath();
        ctx.moveTo(sliderPt.u, sliderPt.v);
        ctx.lineTo(basePt.u, basePt.v);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Base dot x_t
        drawGlowDot(ctx, basePt.u, basePt.v, 4.0, C.blueBright, 0.38);
        drawDarkHalo(ctx, basePt.u - 12, basePt.v + 18, 66, 13, 0.9);
        drawMath(ctx, '$x_t = (-0.40, +0.30)$', basePt.u - 8, basePt.v + 18, {
          size: 11.5, color: C.blueBright, align: 'center', baseline: 'middle'
        });

        // Cone wall contact marker at t = 0.50
        drawGlowDot(ctx, coneWallPt.u, coneWallPt.v, 3.6, C.goldBright, 0.4);

        // Pressing arrow in Act 2
        var pressA = easeOutCubic(seg(p, 0.34, 0.40)) * (1 - easeInOutCubic(seg(p, 0.62, 0.68)));
        if (pressA > 0.01 && !isTight) {
          ctx.save();
          ctx.globalAlpha = pressA;
          drawArrow(ctx, sliderPt.u, sliderPt.v - 34, sliderPt.u, sliderPt.v - 10, C.goldBright, 2.4, 8);
          drawDarkHalo(ctx, sliderPt.u + 42, sliderPt.v - 24, 42, 13, pressA);
          drawMath(ctx, '$\\min\\ \\rho t_1$', sliderPt.u + 14, sliderPt.v - 24, {
            size: 12.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // Slider dot (x_t, t_1)
        drawGlowDot(ctx, sliderPt.u, sliderPt.v, 5.5, ptColor, 0.55);

        // ===================================================================
        // ACT 1 & 2 RIGHT PANEL (p = 0.00..0.68): Vertical Gauge + Live Readout
        // ===================================================================
        var panel12A = easeOutCubic(seg(p, 0.02, 0.10)) * (1 - easeInOutCubic(seg(p, 0.65, 0.72)));
        if (panel12A > 0.01) {
          ctx.save();
          ctx.globalAlpha = panel12A;

          // Vertical t_1 slider gauge at x = 502
          var gx = 502;
          var gyTop = 82;
          var gyBot = 342; // t=0..0.90
          var tToY = function (tv) {
            return lerp(gyBot, gyTop, tv / 0.90);
          };

          // Gauge track
          ctx.strokeStyle = 'rgba(148,163,184,0.28)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(gx, gyTop);
          ctx.lineTo(gx, gyBot);
          ctx.stroke();

          // Cone floor tick at t = 0.50
          var yFloor = tToY(0.50);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(gx - 12, yFloor);
          ctx.lineTo(gx + 12, yFloor);
          ctx.stroke();

          // Forbidden zone below 0.50
          ctx.fillStyle = 'rgba(251,113,133,0.10)';
          ctx.fillRect(gx - 8, yFloor, 16, gyBot - yFloor);

          // Slack bar between t1Val and 0.50
          var yCur = tToY(t1Val);
          if (yCur < yFloor - 1) {
            ctx.fillStyle = 'rgba(247,183,49,0.28)';
            ctx.fillRect(gx - 4, yCur, 8, yFloor - yCur);
          }

          drawGlowDot(ctx, gx, yCur, 6.0, ptColor, 0.5);

          // Gauge labels (kept strictly in x = 516..592, separated from right column)
          var yT1Label = Math.min(yCur, yFloor - 8);
          drawMath(ctx, '$t_1 = ' + t1Val.toFixed(2) + '$', gx + 14, yT1Label, {
            size: 13.0, color: ptColor, align: 'left', baseline: 'middle'
          });
          drawMath(ctx, '$\\|x_t\\|_2 = 0.50$', gx + 14, yFloor + 18, {
            size: 11.8, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          drawMath(ctx, '禁区 ($t_1 < 0.50$)', gx - 14, lerp(yFloor, gyBot, 0.55), {
            size: 11.2, color: C.crimson, align: 'right', baseline: 'middle'
          });

          // Right-side clean equations in dedicated right column (align: 'right' at x = 760)
          var rxRight = 760;
          var rxCenter = 656;
          drawMath(ctx, '$\\|x_t\\|_2 = \\sqrt{(-0.40)^2 + 0.30^2} = 0.50$', rxRight, 92, {
            size: 11.8, color: C.text, align: 'right', baseline: 'middle'
          });

          var slackVal = Math.max(0, t1Val - 0.50);
          var objVal = 0.05 * t1Val;
          var savedVal = 0.05 * (0.80 - t1Val);

          drawMath(ctx, '冗余高度 $t_1 - \\|x_t\\|_2 = ' + slackVal.toFixed(2) + '$', rxRight, 142, {
            size: 11.8, color: isTight ? C.emeraldBright : C.goldBright, align: 'right', baseline: 'middle'
          });

          drawMath(ctx, '惩罚项 $\\rho t_1 = 0.05 \\times ' + t1Val.toFixed(2) + ' = ' + objVal.toFixed(4) + '$', rxRight, 192, {
            size: 11.8, color: C.ivory, align: 'right', baseline: 'middle'
          });

          if (p >= 0.36) {
            var savA = easeOutCubic(seg(p, 0.36, 0.44));
            ctx.save();
            ctx.globalAlpha = panel12A * savA;
            drawMath(ctx, '已节省惩罚 $0.05 \\times ' + (0.80 - t1Val).toFixed(2) + ' = ' + savedVal.toFixed(3) + '$', rxRight, 242, {
              size: 12.0, color: C.emeraldBright, align: 'right', baseline: 'middle'
            });
            ctx.restore();
          }

          // Status badge drawn last with opaque dark fill
          drawPillBadge(ctx, rxCenter, 312, 208, 30, isTight ? C.emerald : C.gold);
          drawMath(ctx, isTight ? '紧贴锥面：$t_1^* = \\|x_t\\|_2 = 0.50$' : '严格内点：$\\|x_t\\|_2 < t_1$', rxCenter, 312, {
            size: 12.0, color: isTight ? C.emeraldBright : C.goldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 RIGHT PANELS (p = 0.68..1.01): Vertical V-kink + Horizontal Disk
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.70, 0.78));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          // Top-right: Vertical slice x_2 = 0 -> 1D V-kink |x_1| <= t_1
          var vx = 580;
          var vy = 178;
          var vScale = 128;

          // Axes
          ctx.strokeStyle = 'rgba(148,163,184,0.42)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(vx - 110, vy);
          ctx.lineTo(vx + 110, vy);
          ctx.moveTo(vx, vy + 10);
          ctx.lineTo(vx, vy - 122);
          ctx.stroke();

          // Shaded V region |x_1| <= t_1
          ctx.fillStyle = 'rgba(34,211,238,0.14)';
          ctx.beginPath();
          ctx.moveTo(vx, vy);
          ctx.lineTo(vx - 0.85 * vScale, vy - 0.85 * vScale);
          ctx.lineTo(vx + 0.85 * vScale, vy - 0.85 * vScale);
          ctx.closePath();
          ctx.fill();

          // V-kink edges
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(vx - 0.85 * vScale, vy - 0.85 * vScale);
          ctx.lineTo(vx, vy);
          ctx.lineTo(vx + 0.85 * vScale, vy - 0.85 * vScale);
          ctx.stroke();

          drawGlowDot(ctx, vx, vy, 4.0, C.goldBright, 0.45);
          drawMath(ctx, '竖切 $x_2 = 0$：$|x_1| \\le t_1$（V 形折角）', vx, 40, {
            size: 12.5, color: C.cyan, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$x_1$', vx + 116, vy, { size: 11.5, color: C.slate, align: 'left', baseline: 'middle' });
          drawMath(ctx, '$t_1$', vx + 8, vy - 124, { size: 11.5, color: C.ivory, align: 'left', baseline: 'middle' });

          // Bottom-right: Horizontal slice t_1 = 0.50 -> Disk ||x_t||_2 <= 0.50
          var hx = 580;
          var hy = 314;
          var hR = 64; // represents 0.50

          // Axes
          ctx.strokeStyle = 'rgba(148,163,184,0.38)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(hx - 95, hy);
          ctx.lineTo(hx + 95, hy);
          ctx.moveTo(hx, hy - 78);
          ctx.lineTo(hx, hy + 78);
          ctx.stroke();

          // Filled disk
          ctx.fillStyle = 'rgba(52,211,153,0.16)';
          ctx.beginPath();
          ctx.arc(hx, hy, hR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(hx, hy, hR, 0, Math.PI * 2);
          ctx.stroke();

          // Point (-0.40, +0.30) on boundary of radius-0.50 disk
          var px = hx + (-0.40 / 0.50) * hR;
          var py = hy - (0.30 / 0.50) * hR;
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(px, py);
          ctx.stroke();
          drawGlowDot(ctx, px, py, 4.5, C.emeraldBright, 0.55);

          drawMath(ctx, '横切 $t_1 = 0.50$：半径 $0.50$ 实心圆盘', hx, 224, {
            size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$r = 0.50$', hx + hR + 10, hy - 14, {
            size: 11.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          drawMath(ctx, '$x_t$', px - 14, py - 10, {
            size: 11.8, color: C.emeraldBright, align: 'right', baseline: 'middle'
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
