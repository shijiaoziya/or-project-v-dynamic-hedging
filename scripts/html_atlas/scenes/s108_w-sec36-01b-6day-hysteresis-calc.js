/**
 * Scene 108 (#w-sec36-01b-6day-hysteresis-calc): 6 日非对称滞回带逐日算术演练
 * Section 3.6.1 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Days 1-2 entry test (theta_{enter} = 0.15): Day 1 -0.10 blocked (0), Day 2 -0.22 enters (-0.22)
 * Act 2 (p = 0.34..0.68): Days 3-4 asymmetric step (delta_{inc} = 0.03 vs delta_{dec} = 0.20): Day 3 -0.28 adds, Day 4 -0.20 holds
 * Act 3 (p = 0.68..1.01): Days 5-6 exit test (theta_{exit} = 0.03): Day 5 -0.06 trims (0.22>=0.20), Day 6 -0.02 exits to 0.00
 *
 * Registers: window.SCENE_STUDIO['w-sec36-01b-6day-hysteresis-calc']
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
      text: '第 1–2 日严进检验（$\\theta_{enter} = 0.15$）：第 1 日建议 $-0.10$ 因 $0.10 < 0.15$ 被挡回 $0.00$；第 2 日建议 $-0.22$ 跨过 $0.15$ 门槛，执行仓位果断入场至 $-0.22$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '第 3–4 日非对称步长（$\\delta_{inc} = 0.03$ vs $\\delta_{dec} = 0.20$）：第 3 日建议 $-0.28$ 增幅 $0.06 \\ge 0.03$ 立刻加仓；第 4 日建议 $-0.20$ 缩减 $0.08 < 0.20$，稳健持仓 $-0.28$ 不动。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '第 5–6 日慢减与净退（$\\theta_{exit} = 0.03$）：第 5 日建议 $-0.06$ 降幅 $0.22 \\ge 0.20$ 执行减仓至 $-0.06$；第 6 日建议 $-0.02 \\le 0.03$，干净归零退出至 $0.00$。'
    }
  ];

  // Exact 6-day sequence from docs/study_guide.md §3.6.1
  // Stored as magnitude |x| for vertical chart clarity, with signed labels displayed
  var DAYS = [
    { day: 1, raw: 0.10, exec: 0.00, rawStr: '-0.10', execStr: '0.00', tag: '拦截', col: C.crimsonBright },
    { day: 2, raw: 0.22, exec: 0.22, rawStr: '-0.22', execStr: '-0.22', tag: '严进', col: C.emeraldBright },
    { day: 3, raw: 0.28, exec: 0.28, rawStr: '-0.28', execStr: '-0.28', tag: '快加', col: C.emeraldBright },
    { day: 4, raw: 0.20, exec: 0.28, rawStr: '-0.20', execStr: '-0.28', tag: '稳持', col: C.goldBright },
    { day: 5, raw: 0.06, exec: 0.06, rawStr: '-0.06', execStr: '-0.06', tag: '慢减', col: C.orangeBright },
    { day: 6, raw: 0.02, exec: 0.00, rawStr: '-0.02', execStr: '0.00', tag: '净退', col: C.blueBright }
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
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

  function drawPill(ctx, cx, cy, w, h, stroke, radius, tint) {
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
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.35;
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
    ctx.lineWidth = lineWidth || 1.6;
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

  root.SCENE_STUDIO['w-sec36-01b-6day-hysteresis-calc'] = function (el) {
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

        var bgGrad = ctx.createRadialGradient(360, 220, 30, 360, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Persistent Left Chart (x: 68..476, y: 84..358)
        var cX0 = 74;
        var cX1 = 470;
        var cY0 = 352;
        var cY1 = 84;
        var maxMag = 0.32;

        function dayX(idx) {
          // idx = 0..5 -> Day 1..6
          return cX0 + 34 + idx * 66;
        }
        function magY(val) {
          return cY0 - (val / maxMag) * (cY0 - cY1);
        }

        // Grid & Y-axis ticks
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var yTicks = [0.00, 0.10, 0.20, 0.30];
        for (var yi = 0; yi < yTicks.length; yi++) {
          var gy = magY(yTicks[yi]);
          ctx.beginPath();
          ctx.moveTo(cX0, gy);
          ctx.lineTo(cX1, gy);
          ctx.stroke();
          drawMath(ctx, '$' + yTicks[yi].toFixed(2) + '$', 46, gy, {
            size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
          });
        }

        // Threshold lines: theta_{enter} = 0.15 (gold) & theta_{exit} = 0.03 (blue)
        var yEnter = magY(0.15);
        var yExit = magY(0.03);

        // Subtle shaded exit zone below 0.03
        ctx.fillStyle = 'rgba(96,165,250,0.08)';
        ctx.fillRect(cX0, yExit, cX1 - cX0, cY0 - yExit);

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.6;
        setDashSafe(ctx, [6, 4]);
        ctx.beginPath();
        ctx.moveTo(cX0, yEnter);
        ctx.lineTo(cX1, yEnter);
        ctx.stroke();

        ctx.strokeStyle = C.blueBright;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cX0, yExit);
        ctx.lineTo(cX1, yExit);
        ctx.stroke();
        setDashSafe(ctx, []);

        // Axes
        drawArrow(ctx, cX0 - 6, cY0, cX1 + 14, cY0, C.axis, 1.5, 7, null);
        drawArrow(ctx, cX0, cY0 + 8, cX0, cY1 - 16, C.axis, 1.5, 7, null);
        drawMath(ctx, '$|x_t|$', cX0 - 16, cY1 - 12, {
          size: 12, color: C.ivory, align: 'center', baseline: 'middle'
        });

        // Day X labels
        for (var di = 0; di < 6; di++) {
          drawMath(ctx, 'D' + (di + 1), dayX(di), cY0 + 18, {
            size: 11.2, color: C.slate, align: 'center', baseline: 'middle'
          });
        }

        // How many days are revealed by p
        var revealTimes = [0.04, 0.17, 0.37, 0.52, 0.71, 0.84];
        var dayAlpha = [];
        for (var ri = 0; ri < 6; ri++) {
          dayAlpha[ri] = easeOutCubic(seg(p, revealTimes[ri], revealTimes[ri] + 0.06));
        }

        // Act 2 asymmetric cushion highlight on Day 4 (hold band [0.08, 0.28])
        var cushionA = easeOutCubic(seg(p, 0.48, 0.56)) * (1 - easeOutCubic(seg(p, 0.76, 0.82)));
        if (cushionA > 0.01) {
          ctx.save();
          ctx.globalAlpha = cushionA;
          var xD4 = dayX(3);
          var y28 = magY(0.28);
          var y08 = magY(0.08);
          ctx.fillStyle = 'rgba(247,183,49,0.12)';
          ctx.fillRect(xD4 - 24, y28, 48, y08 - y28);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.4;
          setDashSafe(ctx, [4, 3]);
          ctx.strokeRect(xD4 - 24, y28, 48, y08 - y28);
          setDashSafe(ctx, []);
          ctx.restore();
        }

        // Draw raw trajectory (dashed orange)
        ctx.strokeStyle = C.orange;
        ctx.lineWidth = 2.0;
        setDashSafe(ctx, [5, 4]);
        ctx.beginPath();
        var prevStarted = false;
        for (var i = 0; i < 6; i++) {
          if (dayAlpha[i] <= 0.01) break;
          var rx = dayX(i);
          var ry = magY(DAYS[i].raw);
          if (!prevStarted) {
            ctx.moveTo(cX0, magY(0));
            ctx.lineTo(lerp(cX0, rx, dayAlpha[i]), lerp(magY(0), ry, dayAlpha[i]));
            prevStarted = true;
          } else {
            var prx = dayX(i - 1);
            var pry = magY(DAYS[i - 1].raw);
            ctx.lineTo(lerp(prx, rx, dayAlpha[i]), lerp(pry, ry, dayAlpha[i]));
          }
        }
        ctx.stroke();
        setDashSafe(ctx, []);

        // Draw executed trajectory (solid bold emerald step-path)
        ctx.strokeStyle = C.emeraldBright;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cX0, magY(0));
        for (var j = 0; j < 6; j++) {
          if (dayAlpha[j] <= 0.01) break;
          var ex = dayX(j);
          var ey = magY(DAYS[j].exec);
          var prevEx = j === 0 ? cX0 : dayX(j - 1);
          var prevEy = j === 0 ? magY(0) : magY(DAYS[j - 1].exec);
          var midX = lerp(prevEx, ex, dayAlpha[j]);
          ctx.lineTo(midX, prevEy);
          if (dayAlpha[j] > 0.7) {
            var stepT = clamp01((dayAlpha[j] - 0.7) / 0.3);
            ctx.lineTo(ex, lerp(prevEy, ey, stepT));
          }
        }
        ctx.stroke();

        // Draw dots and signed values for each revealed day
        for (var k = 0; k < 6; k++) {
          var a = dayAlpha[k];
          if (a <= 0.01) continue;
          var d = DAYS[k];
          var dx = dayX(k);
          var rY = magY(d.raw);
          var eY = magY(d.exec);

          ctx.save();
          ctx.globalAlpha = a;
          // Vertical connector between raw and exec when they differ
          if (Math.abs(d.raw - d.exec) > 0.005) {
            ctx.strokeStyle = 'rgba(247,183,49,0.55)';
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(dx, rY);
            ctx.lineTo(dx, eY);
            ctx.stroke();
            setDashSafe(ctx, []);
          }

          drawGlowDot(ctx, dx, rY, 3.8, C.orangeBright, 0.5);
          drawGlowDot(ctx, dx, eY, 4.8, C.emeraldBright, 0.7);

          // Non-overlapping numeric tag per day (offset cleanly off all curves)
          var labelX = k === 0 ? dx - 16 : (k === 1 ? dx - 10 : (k === 3 ? dx - 20 : (k === 4 ? dx - 24 : (k === 5 ? dx + 22 : dx))));
          var labelY = k === 0 ? rY - 20 : (k === 1 ? eY - 18 : (k === 2 ? eY - 18 : (k === 3 ? rY + 14 : (k === 4 ? eY + 12 : rY))));
          drawMath(ctx, '$' + d.rawStr + '$', labelX, labelY, {
            size: 10.6, color: d.col, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Top Legend Pills (left chart header, no overlap with |x_t|)
        drawPill(ctx, 198, 40, 204, 26, C.orange, 7);
        drawMath(ctx, '虚线：原始建议 $x_t^{raw}$', 198, 40, {
          size: 11.4, color: C.orangeBright, align: 'center', baseline: 'middle'
        });
        drawPill(ctx, 392, 40, 168, 26, C.emerald, 7);
        drawMath(ctx, '实线：执行 $x_t^{exec}$', 392, 40, {
          size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
        });

        // Threshold tag pills in open chart whitespace (clear of D5-D6 descent)
        drawPill(ctx, 434, yEnter - 15, 96, 22, C.gold, 5);
        drawMath(ctx, '$\\theta_{enter}=0.15$', 434, yEnter - 15, {
          size: 10.2, color: C.goldBright, align: 'center', baseline: 'middle'
        });
        drawPill(ctx, 236, yExit - 15, 90, 22, C.blueBright, 5);
        drawMath(ctx, '$\\theta_{exit}=0.03$', 236, yExit - 15, {
          size: 10.2, color: C.blueBright, align: 'center', baseline: 'middle'
        });

        // Bottom rule strip under chart
        drawPill(ctx, 274, 396, 396, 28, 'rgba(148,163,184,0.38)', 7);
        drawMath(ctx, '严进 $15\\%$ ｜ 快加 $3\\%$ ｜ 慢减 $20\\%$ ｜ 净退 $3\\%$', 274, 396, {
          size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
        });

        // ===================================================================
        // RIGHT PANEL: Dynamic Act-by-Act Arithmetic Verification Cards (x: 500..750)
        // ===================================================================
        var rCx = 626;
        var act1R = easeOutCubic(seg(p, 0.00, 0.05)) * (1 - easeOutCubic(seg(p, 0.31, 0.345)));
        var act2R = easeOutCubic(seg(p, 0.34, 0.38)) * (1 - easeOutCubic(seg(p, 0.65, 0.685)));
        var act3R = easeOutCubic(seg(p, 0.68, 0.72));

        if (act1R > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1R;
          drawPill(ctx, rCx, 54, 240, 32, C.gold, 8);
          drawMath(ctx, 'Act 1：第 1–2 日严进检验', rCx, 54, { size: 12.6, color: C.goldBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, rCx, 152, 244, 122, C.crimson, 9, 'rgba(251,113,133,0.06)');
          drawMath(ctx, '第 1 日（空仓 $x_0^{eff}=0.00$）', rCx, 114, { size: 11.6, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$x_1^{raw} = -0.10$', rCx, 142, { size: 13.5, color: C.ivory, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$0.10 < \\theta_{enter}(0.15)$', rCx, 168, { size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '→ 拦截噪声，$x_1^{exec} = 0.00$', rCx, 194, { size: 11.8, color: C.text, align: 'center', baseline: 'middle' });

          var d2A = easeOutCubic(seg(p, 0.16, 0.22));
          if (d2A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1R * d2A;
            drawPill(ctx, rCx, 304, 244, 122, C.emerald, 9, 'rgba(52,211,153,0.06)');
            drawMath(ctx, '第 2 日（空仓 $x_1^{eff}=0.00$）', rCx, 266, { size: 11.6, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$x_2^{raw} = -0.22$', rCx, 294, { size: 13.5, color: C.ivory, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$0.22 \\ge \\theta_{enter}(0.15)$', rCx, 320, { size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '→ 果断入场，$x_2^{exec} = -0.22$', rCx, 346, { size: 11.8, color: C.text, align: 'center', baseline: 'middle' });
            ctx.restore();
          }
          ctx.restore();
        }

        if (act2R > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2R;
          drawPill(ctx, rCx, 54, 240, 32, C.orangeBright, 8);
          drawMath(ctx, 'Act 2：第 3–4 日非对称步长', rCx, 54, { size: 12.6, color: C.orangeBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, rCx, 152, 244, 122, C.emerald, 9, 'rgba(52,211,153,0.06)');
          drawMath(ctx, '第 3 日（快加 $\\delta_{inc}=0.03$）', rCx, 114, { size: 11.6, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$-0.22 \\to x_3^{raw} = -0.28$', rCx, 142, { size: 13, color: C.ivory, align: 'center', baseline: 'middle' });
          drawMath(ctx, '增幅 $+0.06 \\ge 0.03$', rCx, 168, { size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '→ 立即补仓，$x_3^{exec} = -0.28$', rCx, 194, { size: 11.8, color: C.text, align: 'center', baseline: 'middle' });

          var d4A = easeOutCubic(seg(p, 0.50, 0.57));
          if (d4A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2R * d4A;
            drawPill(ctx, rCx, 304, 244, 122, C.gold, 9, 'rgba(247,183,49,0.06)');
            drawMath(ctx, '第 4 日（慢减 $\\delta_{dec}=0.20$）', rCx, 266, { size: 11.6, color: C.goldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$-0.28 \\to x_4^{raw} = -0.20$', rCx, 294, { size: 13, color: C.ivory, align: 'center', baseline: 'middle' });
            drawMath(ctx, '缩减 $0.08 < 0.20$（未破 $0.03$）', rCx, 320, { size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '→ 保持原仓，$x_4^{exec} = -0.28$', rCx, 346, { size: 11.8, color: C.text, align: 'center', baseline: 'middle' });
            ctx.restore();
          }
          ctx.restore();
        }

        if (act3R > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3R;
          drawPill(ctx, rCx, 54, 240, 32, C.blueBright, 8);
          drawMath(ctx, 'Act 3：第 5–6 日慢减与净退', rCx, 54, { size: 12.6, color: C.blueBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, rCx, 152, 244, 122, C.orange, 9, 'rgba(251,146,60,0.06)');
          drawMath(ctx, '第 5 日（跨过 $\\delta_{dec}=0.20$）', rCx, 114, { size: 11.6, color: C.orangeBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$-0.28 \\to x_5^{raw} = -0.06$', rCx, 142, { size: 13, color: C.ivory, align: 'center', baseline: 'middle' });
          drawMath(ctx, '缩减 $0.22 \\ge 0.20$（$0.06 > 0.03$）', rCx, 168, { size: 11.2, color: C.orangeBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '→ 部分减仓，$x_5^{exec} = -0.06$', rCx, 194, { size: 11.8, color: C.text, align: 'center', baseline: 'middle' });

          var d6A = easeOutCubic(seg(p, 0.82, 0.89));
          if (d6A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3R * d6A;
            drawPill(ctx, rCx, 304, 244, 122, C.blueBright, 9, 'rgba(96,165,250,0.08)');
            drawMath(ctx, '第 6 日（触达 $\\theta_{exit}=0.03$）', rCx, 266, { size: 11.6, color: C.blueBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$-0.06 \\to x_6^{raw} = -0.02$', rCx, 294, { size: 13, color: C.ivory, align: 'center', baseline: 'middle' });
            drawMath(ctx, '$0.02 \\le \\theta_{exit}(0.03)$', rCx, 320, { size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle' });
            drawMath(ctx, '→ 干净退出，$x_6^{exec} = 0.00$', rCx, 346, { size: 11.8, color: C.ivory, align: 'center', baseline: 'middle' });
            ctx.restore();
          }
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
