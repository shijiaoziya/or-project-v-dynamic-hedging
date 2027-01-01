/**
 * Scene 99 (#w-sec42-02-hwm-maxdd-walk): 100M 账本 3 日高水位与最大回撤演进
 * Section 4.2.2 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Day 0 (100.00M) -> Day 1 (100.35M)
 *   - 净值上涨创新高，金色高水位棘轮 HWM 同步抬升至 100.35M，当日回撤 D_1 = 0%。
 *
 * Act 2 (p = 0.34..0.68): Day 2 跌至 98.289M
 *   - HWM 棘轮保持 100.35M 不回退，撕开深红水下缺口 D_2 = -2.0535%，锁定 MaxDD。
 *
 * Act 3 (p = 0.68..1.01): Day 3 反弹至 98.670M
 *   - 水下缺口收窄至 D_3 = -1.6737%，HWM 仍停留在 100.35M，历史 MaxDD 保持 -2.0535%。
 *
 * Registers: window.SCENE_STUDIO['w-sec42-02-hwm-maxdd-walk']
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
      text: '初始账本为 $100.00\\mathrm{M}$；第 $1$ 日净值升至 $100.35\\mathrm{M}$，金色高水位棘轮 $\\mathrm{HWM}$ 随之上推至 $100.35\\mathrm{M}$，此时水下回撤 $D_{1} = 0\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '第 $2$ 日净值回落至 $98.289\\mathrm{M}$，而高水位棘轮 $\\mathrm{HWM}$ 只能升不能降，仍在 $100.35\\mathrm{M}$；深红水下缺口打开至 $D_{2} = -2.0535\\%$，历史最大回撤 $\\mathrm{MaxDD}$ 由此定格。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '第 $3$ 日净值反弹至 $98.670\\mathrm{M}$，水下缺口收窄为 $D_{3} = -1.6737\\%$；在未重新突破 $100.35\\mathrm{M}$ 之前，高水位线保持平直，最大回撤记录仍为 $-2.0535\\%$。'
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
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

  function drawPill(ctx, cx, cy, w, h, borderColor, drawMathFn, text, textOpts) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = Math.min(10, h * 0.5);
    ctx.save();
    ctx.fillStyle = C.pillBg;
    ctx.strokeStyle = borderColor || 'rgba(148,163,184,0.45)';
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
    if (drawMathFn && text) {
      drawMathFn(ctx, text, cx, cy, textOpts || { size: 13, color: C.ivory, align: 'center', baseline: 'middle' });
    }
  }

  root.SCENE_STUDIO['w-sec42-02-hwm-maxdd-walk'] = function (el) {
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

        // Coordinate system for the 3-day walk (continuous across all 3 acts)
        var chartL = 105, chartR = 675, chartB = 360, chartT = 82;
        var xs = [135, 305, 475, 645]; // Day 0, Day 1, Day 2, Day 3
        var navs = [100.00, 100.35, 98.289, 98.670];

        function valY(v) {
          // Map [97.5, 101.0] -> [chartB, chartT]
          return chartB - ((v - 97.5) / (101.0 - 97.5)) * (chartB - chartT);
        }

        var ys = [valY(navs[0]), valY(navs[1]), valY(navs[2]), valY(navs[3])];
        var yHwm0 = ys[0];
        var yHwm1 = ys[1];

        // Grid lines
        var yTicks = [98.0, 98.5, 99.0, 99.5, 100.0, 100.5];
        for (var gi = 0; gi < yTicks.length; gi++) {
          var gy = valY(yTicks[gi]);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(chartL, gy);
          ctx.lineTo(chartR, gy);
          ctx.stroke();

          ctx.fillStyle = C.muted;
          ctx.font = '11.5px monospace';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(yTicks[gi].toFixed(1) + 'M', chartL - 10, gy);
        }

        // Axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(chartL, chartT - 10);
        ctx.lineTo(chartL, chartB);
        ctx.lineTo(chartR, chartB);
        ctx.stroke();

        // Day ticks
        var dayNames = ['Day 0', 'Day 1', 'Day 2', 'Day 3'];
        for (var di = 0; di < 4; di++) {
          ctx.strokeStyle = C.grid;
          ctx.beginPath();
          ctx.moveTo(xs[di], chartT);
          ctx.lineTo(xs[di], chartB);
          ctx.stroke();

          ctx.fillStyle = C.slate;
          ctx.font = '12.5px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(dayNames[di], xs[di], chartB + 12);
        }

        // Animation progress per act
        var pDay1 = easeOutCubic(seg(p, 0.05, 0.22));
        var pDay2 = easeOutCubic(seg(p, 0.36, 0.54));
        var pDay3 = easeOutCubic(seg(p, 0.70, 0.86));

        // 1. Shaded underwater polygon for Day 1 -> Day 2 -> Day 3
        if (pDay2 > 0.01) {
          var x2Cur = lerp(xs[1], xs[2], pDay2);
          var y2Cur = lerp(ys[1], ys[2], pDay2);
          ctx.fillStyle = 'rgba(251,113,133,0.16)';
          ctx.beginPath();
          ctx.moveTo(xs[1], yHwm1);
          ctx.lineTo(x2Cur, yHwm1);
          ctx.lineTo(x2Cur, y2Cur);
          ctx.lineTo(xs[1], ys[1]);
          ctx.closePath();
          ctx.fill();
        }
        if (pDay3 > 0.01) {
          var x3Cur = lerp(xs[2], xs[3], pDay3);
          var y3Cur = lerp(ys[2], ys[3], pDay3);
          ctx.fillStyle = 'rgba(251,113,133,0.12)';
          ctx.beginPath();
          ctx.moveTo(xs[2], yHwm1);
          ctx.lineTo(x3Cur, yHwm1);
          ctx.lineTo(x3Cur, y3Cur);
          ctx.lineTo(xs[2], ys[2]);
          ctx.closePath();
          ctx.fill();
        }

        // 2. Gold HWM ratchet line
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.6;
        setDashSafe(ctx, [7, 4]);
        ctx.beginPath();
        ctx.moveTo(xs[0], yHwm0);
        if (pDay1 > 0.01) {
          var h1x = lerp(xs[0], xs[1], pDay1);
          var h1y = lerp(yHwm0, yHwm1, pDay1);
          ctx.lineTo(h1x, h1y);
        }
        if (pDay2 > 0.01) {
          ctx.lineTo(lerp(xs[1], xs[2], pDay2), yHwm1);
        }
        if (pDay3 > 0.01) {
          ctx.lineTo(lerp(xs[2], xs[3], pDay3), yHwm1);
        }
        ctx.stroke();
        setDashSafe(ctx, []);

        // 3. NAV trajectory segments
        if (pDay1 > 0.01) {
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(xs[0], ys[0]);
          ctx.lineTo(lerp(xs[0], xs[1], pDay1), lerp(ys[0], ys[1], pDay1));
          ctx.stroke();
        }
        if (pDay2 > 0.01) {
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(xs[1], ys[1]);
          ctx.lineTo(lerp(xs[1], xs[2], pDay2), lerp(ys[1], ys[2], pDay2));
          ctx.stroke();
        }
        if (pDay3 > 0.01) {
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(xs[2], ys[2]);
          ctx.lineTo(lerp(xs[2], xs[3], pDay3), lerp(ys[2], ys[3], pDay3));
          ctx.stroke();
        }

        // 4. Underwater drawdown arrows at Day 2 and Day 3
        var pDd2Arrow = easeOutCubic(seg(p, 0.52, 0.62));
        if (pDd2Arrow > 0.01) {
          ctx.save();
          ctx.globalAlpha = pDd2Arrow;
          drawArrow(ctx, xs[2], yHwm1 + 4, xs[2], ys[2] - 4, C.crimsonBright, 2.2, 8, null);
          drawArrow(ctx, xs[2], ys[2] - 4, xs[2], yHwm1 + 4, C.crimsonBright, 2.2, 8, null);
          ctx.restore();
        }

        var pDd3Arrow = easeOutCubic(seg(p, 0.84, 0.93));
        if (pDd3Arrow > 0.01) {
          ctx.save();
          ctx.globalAlpha = pDd3Arrow;
          drawArrow(ctx, xs[3], yHwm1 + 4, xs[3], ys[3] - 4, C.blueBright, 2.2, 8, null);
          drawArrow(ctx, xs[3], ys[3] - 4, xs[3], yHwm1 + 4, C.blueBright, 2.2, 8, null);
          ctx.restore();
        }

        // 5. Glowing vertices
        drawGlowDot(ctx, xs[0], ys[0], 4.5, C.ivory, 0.5);
        if (pDay1 > 0.98) drawGlowDot(ctx, xs[1], ys[1], 5.0, C.goldBright, 0.65);
        if (pDay2 > 0.98) drawGlowDot(ctx, xs[2], ys[2], 5.0, C.crimsonBright, 0.7);
        if (pDay3 > 0.98) drawGlowDot(ctx, xs[3], ys[3], 5.0, C.blueBright, 0.65);

        // 6. Opaque status pills AFTER all curves & dots (zero overlap)
        drawPill(ctx, xs[0] + 22, ys[0] + 28, 86, 24, C.slate, drawMath, '$100.00\\mathrm{M}$', {
          size: 12, color: C.ivory, align: 'center', baseline: 'middle'
        });

        if (pDay1 > 0.6) {
          var a1 = easeOutCubic(seg(p, 0.16, 0.25));
          ctx.save();
          ctx.globalAlpha = a1;
          drawPill(ctx, xs[1], ys[1] - 32, 138, 26, C.gold, drawMath, '$100.35\\mathrm{M}$ ($D_{1}=0\\%$)', {
            size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        if (pDay2 > 0.75) {
          var a2 = easeOutCubic(seg(p, 0.50, 0.60));
          ctx.save();
          ctx.globalAlpha = a2;
          drawPill(ctx, xs[2], ys[2] + 32, 102, 24, C.crimson, drawMath, '$98.289\\mathrm{M}$', {
            size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawPill(ctx, 335, 248, 132, 28, C.crimsonBright, drawMath, '$D_{2} = -2.0535\\%$', {
            size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawPill(ctx, 225, 48, 220, 28, C.crimsonBright, drawMath, '历史最大回撤：$\\mathrm{MaxDD} = -2.0535\\%$', {
            size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        if (pDay3 > 0.75) {
          var a3 = easeOutCubic(seg(p, 0.82, 0.92));
          ctx.save();
          ctx.globalAlpha = a3;
          drawPill(ctx, xs[3], ys[3] + 32, 102, 24, C.blueBright, drawMath, '$98.670\\mathrm{M}$', {
            size: 12, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawPill(ctx, 560, 195, 132, 28, C.blueBright, drawMath, '$D_{3} = -1.6737\\%$', {
            size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawPill(ctx, 565, 48, 225, 28, C.gold, drawMath, '高水位 $\\mathrm{HWM}$ 维持 $100.35\\mathrm{M}$ 不变', {
            size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
