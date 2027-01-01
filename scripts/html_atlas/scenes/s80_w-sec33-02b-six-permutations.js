/**
 * Scene 80 (#w-sec33-02b-six-permutations): 3! = 6 种全排列与最优顶点匹配
 * Section 3.3.2b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 恒等匹配
 *   - 3 个蓝色经验点 ξ_1(-0.02, +0.01), ξ_2(0, 0), ξ_3(+0.02, -0.01) 与
 *     3 个金色候选点 ξ'_1(-0.0176, +0.0082), ξ'_2(+0.0016, -0.0012), ξ'_3(+0.0220, -0.0115)，
 *     恒等匹配箭头长度分别为 0.0030, 0.0020, 0.0025，平均距离精确为 0.0025。
 *
 * Act 2 (p = 0.34..0.68): 交叉错配代价暴增
 *   - 将 ξ_2 -> ξ'_3 与 ξ_3 -> ξ'_2 交换，产生交叉箭头，平均运输代价跃升至 0.0161。
 *
 * Act 3 (p = 0.68..1.01): 6 种全排列排行榜
 *   - 展示 3! = 6 种全排列的柱状排行榜（0.0025 vs 0.0154..0.0303），
 *     揭示为何顶点匹配严格最优且拆分质量无法更优。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-02b-six-permutations']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    grid: 'rgba(148,163,184,0.08)',
    axis: 'rgba(148,163,184,0.44)',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    orange: '#fb923c',
    text: '#e2e8f0',
    muted: '#94a3b8',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '平面上有 $3$ 个蓝色经验点 $\\xi_1, \\xi_2, \\xi_3$ 与 $3$ 个金色候选点 $\\xi\'_1, \\xi\'_2, \\xi\'_3$。按恒等顺序一一对应时，三段位移长度分别为 $0.0030, 0.0020, 0.0025$，平均运输代价精确等于 $0.0025$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '若把匹配顺序改为交叉连线 $\\xi_2 \\to \\xi\'_3$ 与 $\\xi_3 \\to \\xi\'_2$，箭头在空中发生长距离交叉，平均运输代价瞬间从 $0.0025$ 暴增至 $0.0161$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '穷举全部 $3! = 6$ 种排列可见：恒等顶点匹配 $(1,2,3)$ 以 $0.0025$ 遥遥领先，其余五种排列代价高达 $0.0154 \\sim 0.0303$；由于运输代价是线性的，任何质量拆分都只是它们的凸组合，绝不可能比最优顶点更低。'
    }
  ];

  // Empirical & candidate points
  var XI = [
    { name: '\\xi_1', x: -0.0200, y: 0.0100 },
    { name: '\\xi_2', x: 0.0000, y: 0.0000 },
    { name: '\\xi_3', x: 0.0200, y: -0.0100 }
  ];

  var XIP = [
    { name: "\\xi'_1", x: -0.0176, y: 0.0082 },
    { name: "\\xi'_2", x: 0.0016, y: -0.0012 },
    { name: "\\xi'_3", x: 0.0220, y: -0.0115 }
  ];

  // Exact Euclidean averages for all 3! = 6 permutations
  var PERMS = [
    { label: '(1, 2, 3)', cost: 0.0025, opt: true },
    { label: '(2, 1, 3)', cost: 0.0154, opt: false },
    { label: '(1, 3, 2)', cost: 0.0161, opt: false },
    { label: '(3, 1, 2)', cost: 0.0280, opt: false },
    { label: '(3, 2, 1)', cost: 0.0293, opt: false },
    { label: '(2, 3, 1)', cost: 0.0303, opt: false }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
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

  function drawDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var rad = Math.max(20, rx, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rad, ry / rad);
    var grad = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.82 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.48 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, glowAlpha) {
    var ga = glowAlpha === undefined ? 0.45 : glowAlpha;
    ctx.save();
    var grad = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= ga;
    ctx.fillStyle = grad;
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

  function drawRoundRectPath(ctx, x, y, w, h, r) {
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

  function drawPill(ctx, x, y, w, h, borderColor, text, textColor, fontSize) {
    ctx.save();
    drawRoundRectPath(ctx, x, y, w, h, 8);
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = textColor || C.text;
    ctx.font = '600 ' + (fontSize || 12) + 'px ' + SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w * 0.5, y + h * 0.5 + 0.5);
    ctx.restore();
  }

  function drawM(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 13;
    var color = o.color || C.text;
    var align = o.align || 'left';
    var baseline = o.baseline || 'middle';
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.01) return null;

    ctx.save();
    ctx.globalAlpha *= a;
    if (o.halo) {
      var mw = sz * 4.2;
      var mh = sz * 1.4;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz });
        if (m && isFinite(m.width) && m.width > 0) {
          mw = m.width;
          mh = Math.max(mh, m.height || mh);
        }
      }
      var hcx = align === 'left' ? x + mw * 0.5 : (align === 'right' ? x - mw * 0.5 : x);
      var hcy = baseline === 'top' ? y + mh * 0.5 : (baseline === 'bottom' ? y - mh * 0.5 : y);
      drawDarkHalo(ctx, hcx, hcy, mw * 0.62 + 14, mh * 0.68 + 12, 1.0);
    }

    var res = null;
    if (typeof root.drawMath === 'function') {
      res = root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline
      });
    }
    ctx.restore();
    return res;
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 2) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.45;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.65, y2 - uy * hl * 0.65);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec33-02b-six-permutations'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    return root.createStudioStage(el, {
      height: WORLD_W ? WORLD_H : 440,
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
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.18)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // Left 2D Plane (persists across Acts 1-2, shifts slightly left in Act 3)
        // =====================================================================
        var act3T = easeInOutCubic(seg(p, 0.67, 0.75));
        var planeCx = lerp(268, 206, act3T);
        var planeCy = 216;
        var scaleX = lerp(8200, 6200, act3T);
        var scaleY = lerp(10800, 8200, act3T);

        function mapPt(pt) {
          return {
            x: planeCx + pt.x * scaleX,
            y: planeCy - pt.y * scaleY
          };
        }

        var planeL = planeCx - 205 * lerp(1, 0.78, act3T);
        var planeR = planeCx + 215 * lerp(1, 0.78, act3T);
        var planeT = 62;
        var planeB = 368;

        // Subtle grid & axes
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(planeL, planeT, planeR - planeL, planeB - planeT);

        setDashSafe(ctx, [4, 4]);
        ctx.strokeStyle = C.axis;
        ctx.beginPath();
        ctx.moveTo(planeL, planeCy);
        ctx.lineTo(planeR, planeCy);
        ctx.moveTo(planeCx, planeT);
        ctx.lineTo(planeCx, planeB);
        ctx.stroke();
        setDashSafe(ctx, []);

        drawM(ctx, 'r_{\\text{fut}}', planeR - 8, planeCy - 14, {
          size: 11,
          color: C.muted,
          align: 'right'
        });
        drawM(ctx, 'r_{\\text{put}}', planeCx + 10, planeT + 14, {
          size: 11,
          color: C.muted,
          align: 'left'
        });

        // Swap interpolation in Act 2 (p = 0.36..0.52), revert to identity in Act 3
        var swapIn = easeInOutCubic(seg(p, 0.36, 0.48));
        var swapOut = easeInOutCubic(seg(p, 0.67, 0.74));
        var swapAmt = swapIn * (1 - swapOut);

        var pXi = XI.map(mapPt);
        var pXip = XIP.map(mapPt);

        // Draw arrows (either identity or interpolated swap)
        var arrowProg = easeOutCubic(seg(p, 0.08, 0.22));
        if (arrowProg > 0.01) {
          // Pair 1 -> 1' (always identity)
          var a1x = lerp(pXi[0].x, pXip[0].x, arrowProg);
          var a1y = lerp(pXi[0].y, pXip[0].y, arrowProg);
          drawArrow(ctx, pXi[0].x, pXi[0].y, a1x, a1y, C.emeraldBright, 2.2, 7);

          // Pair 2 -> lerp(2', 3', swapAmt)
          var t2x = lerp(pXip[1].x, pXip[2].x, swapAmt);
          var t2y = lerp(pXip[1].y, pXip[2].y, swapAmt);
          var a2x = lerp(pXi[1].x, t2x, arrowProg);
          var a2y = lerp(pXi[1].y, t2y, arrowProg);
          drawArrow(ctx, pXi[1].x, pXi[1].y, a2x, a2y, swapAmt > 0.2 ? C.crimsonBright : C.emeraldBright, 2.2, 8);

          // Pair 3 -> lerp(3', 2', swapAmt)
          var t3x = lerp(pXip[2].x, pXip[1].x, swapAmt);
          var t3y = lerp(pXip[2].y, pXip[1].y, swapAmt);
          var a3x = lerp(pXi[2].x, t3x, arrowProg);
          var a3y = lerp(pXi[2].y, t3y, arrowProg);
          drawArrow(ctx, pXi[2].x, pXi[2].y, a3x, a3y, swapAmt > 0.2 ? C.crimsonBright : C.emeraldBright, 2.2, 8);
        }

        // Draw points
        var ptsReveal = easeOutCubic(seg(p, 0.00, 0.08));
        for (var i = 0; i < 3; i++) {
          ctx.save();
          ctx.globalAlpha = ptsReveal;
          drawGlowDot(ctx, pXi[i].x, pXi[i].y, 5.2, C.blueBright, 0.5);
          drawGlowDot(ctx, pXip[i].x, pXip[i].y, 5.2, C.goldBright, 0.5);

          // Labels carefully offset to avoid overlap
          drawM(ctx, XI[i].name, pXi[i].x - 10, pXi[i].y - 16, {
            size: 13,
            color: C.blueBright,
            align: 'right',
            halo: true
          });
          drawM(ctx, XIP[i].name, pXip[i].x + 10, pXip[i].y + 18, {
            size: 13,
            color: C.goldBright,
            align: 'left',
            halo: true
          });
          ctx.restore();
        }

        // =====================================================================
        // Right Panel: Act 1 & Act 2 Readouts
        // =====================================================================
        var right12A = 1 - act3T;
        if (right12A > 0.01) {
          ctx.save();
          ctx.globalAlpha = right12A;

          var isSwap = swapAmt > 0.4;
          drawM(ctx, isSwap ? '\\text{交叉错配 }(1,3,2)' : '\\text{恒等匹配 }(1,2,3)', 618, 92, {
            size: 15,
            color: isSwap ? C.crimsonBright : C.emeraldBright,
            align: 'center',
            halo: true
          });

          if (!isSwap) {
            drawM(ctx, 'd_1 = 0.0030', 618, 138, { size: 13, color: C.text, align: 'center', halo: true });
            drawM(ctx, 'd_2 = 0.0020', 618, 166, { size: 13, color: C.text, align: 'center', halo: true });
            drawM(ctx, 'd_3 = 0.0025', 618, 194, { size: 13, color: C.text, align: 'center', halo: true });
            drawM(ctx, '\\bar{d} = 0.0025', 618, 240, { size: 18, color: C.emeraldBright, align: 'center', halo: true });
            drawPill(ctx, 512, 286, 212, 36, C.emerald, '平均位移精确为 0.0025', C.emeraldBright, 12);
          } else {
            drawM(ctx, '\\xi_2 \\to \\xi\'_3 \\quad (0.0248)', 618, 140, { size: 13, color: C.crimsonBright, align: 'center', halo: true });
            drawM(ctx, '\\xi_3 \\to \\xi\'_2 \\quad (0.0204)', 618, 170, { size: 13, color: C.crimsonBright, align: 'center', halo: true });
            drawM(ctx, '\\bar{d} = 0.0161 \\;(6.4\\times)', 618, 224, { size: 17, color: C.crimsonBright, align: 'center', halo: true });
            drawPill(ctx, 512, 278, 212, 38, C.crimson, '交叉连线导致代价暴增至 0.0161', C.crimsonBright, 12);
          }

          ctx.restore();
        }

        // =====================================================================
        // Right Panel: Act 3 (p = 0.68..1.01) 6-Bar Leaderboard
        // =====================================================================
        if (act3T > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3T;

          var lbL = 424;
          var lbW = 248;
          var rowStart = 88;
          var rowStep = 40;
          var barH = 22;
          var maxCost = 0.032;

          drawM(ctx, '3! = 6\\text{ 种全排列运输代价对比}', 572, 54, {
            size: 14,
            color: C.text,
            align: 'center',
            halo: true
          });

          for (var pi = 0; pi < PERMS.length; pi++) {
            var item = PERMS[pi];
            var rGrow = easeOutCubic(seg(p, 0.72 + pi * 0.025, 0.82 + pi * 0.025));
            var ry = rowStart + pi * rowStep;
            var bw = Math.max(8, (item.cost / maxCost) * lbW * rGrow);

            // Label
            ctx.fillStyle = item.opt ? C.emeraldBright : C.muted;
            ctx.font = (item.opt ? '700 ' : '500 ') + '12px ' + SANS;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.label, lbL - 10, ry + barH * 0.5);

            // Bar
            ctx.fillStyle = item.opt ? 'rgba(52,211,153,0.85)' : 'rgba(251,113,133,0.52)';
            ctx.fillRect(lbL, ry, bw, barH);
            ctx.strokeStyle = item.opt ? C.emeraldBright : C.crimson;
            ctx.lineWidth = item.opt ? 1.8 : 1.0;
            ctx.strokeRect(lbL, ry, bw, barH);

            // Value
            ctx.fillStyle = item.opt ? C.emeraldBright : C.text;
            ctx.font = (item.opt ? '700 ' : '500 ') + '12px ' + SANS;
            ctx.textAlign = 'left';
            ctx.fillText(item.cost.toFixed(4), lbL + bw + 8, ry + barH * 0.5);
          }

          var pillA = easeOutCubic(seg(p, 0.86, 0.94));
          if (pillA > 0.02) {
            ctx.save();
            ctx.globalAlpha = act3T * pillA;
            drawPill(ctx, 412, 340, 326, 40, C.emerald, '线性目标必在顶点取极值：拆分质量无法超越 0.0025', C.emeraldBright, 12);
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
