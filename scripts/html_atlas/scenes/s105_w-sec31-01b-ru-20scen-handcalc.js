/**
 * Scene 105 (#w-sec31-01b-ru-20scen-handcalc): 20 情景 Rockafellar-Uryasev 手工验算
 * Section 3.1.2 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 20 sorted scenario losses highlighting #20 (12%) and #19 (9%)
 * Act 2 (p = 0.34..0.68): Sliding threshold eta across 6%, 7%, 9%, 10%, 12%, tracing F(eta)
 * Act 3 (p = 0.68..1.01): Flat bottom plateau [9%, 12%] locking F* = 12.00% & beta=0.90 check (10.50%)
 *
 * Registers: window.SCENE_STUDIO['w-sec31-01b-ru-20scen-handcalc']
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
      text: '将 $20$ 个等概率情景损失率从小到大排序：在置信水平 $\\beta = 0.95$ 下，最差 $5\\%$ 尾部恰含 $(1-0.95)\\times 20 = 1$ 个情景，即最右端 $12\\%$ 红柱，次差为 $9\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '沿横轴滑动阈值 $\\eta$ 依次经过 $6\\%, 7\\%, 9\\%, 10\\%, 12\\%$：当有 $k$ 个情景超过 $\\eta$ 时，分段斜率为 $F\'(\\eta) = 1 - k$，函数值从 $16\\%$ 经 $14\\%$ 一路降至 $12\\%$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '在 $\\eta \\in [9\\%, 12\\%]$ 区间内 $k = 1$、斜率 $F\'(\\eta) = 0$，平底谷底精确锁定 $F^* = 12.00\\% = \\mathrm{CVaR}_{0.95}$；换用 $\\beta = 0.90$ 验算亦得 $F_{0.90}(7\\%) = 10.50\\%$。'
    }
  ];

  // 20 sorted scenario losses in percent
  var LOSSES = [-4, -3, -2, -2, -1, -1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 9, 12];
  var TOP6 = [4, 5, 6, 7, 9, 12];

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
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var a = alpha !== undefined ? alpha : 1;
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.85 * a).toFixed(3) + ')');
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

  function drawPill(ctx, cx, cy, w, h, stroke, radius) {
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
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.25;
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

  function evalF95(eta) {
    var s = 0;
    for (var i = 0; i < LOSSES.length; i++) {
      if (LOSSES[i] > eta) s += (LOSSES[i] - eta);
    }
    return eta + s;
  }

  function evalF90(eta) {
    var s = 0;
    for (var i = 0; i < LOSSES.length; i++) {
      if (LOSSES[i] > eta) s += (LOSSES[i] - eta);
    }
    return eta + 0.5 * s;
  }

  function countExceed(eta) {
    var k = 0;
    for (var i = 0; i < LOSSES.length; i++) {
      if (LOSSES[i] > eta + 1e-6) k++;
    }
    return k;
  }

  // Smooth waypoint path for eta in Act 2: 6 -> 7 -> 9 -> 10 -> 12
  function getAct2Eta(p) {
    var u = seg(p, 0.37, 0.64);
    var pts = [6, 7, 9, 10, 12];
    var scaled = u * (pts.length - 1);
    var idx = Math.min(pts.length - 2, Math.floor(scaled));
    var frac = easeInOutCubic(scaled - idx);
    return lerp(pts[idx], pts[idx + 1], frac);
  }

  root.SCENE_STUDIO['w-sec31-01b-ru-20scen-handcalc'] = function (el) {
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

        // ===================================================================
        // ACT 1 (p = 0.00..0.34): 20 Sorted Scenario Losses & Top-1 Tail
        // ===================================================================
        var act1A = easeOutCubic(seg(p, 0.00, 0.05)) * (1 - easeInOutCubic(seg(p, 0.30, 0.345)));
        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var zeroY = 304;
          var xLeft = 64;
          var xRight = 724;
          var barW = 24;
          var barGap = 8.5;
          var pxPerPct = 17.5; // +12% -> 210px up (y=94), -4% -> 70px down (y=374)

          // Horizontal grid lines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var ticks1 = [-4, 0, 3, 6, 9, 12];
          for (var ti = 0; ti < ticks1.length; ti++) {
            var ty = zeroY - ticks1[ti] * pxPerPct;
            ctx.beginPath();
            ctx.moveTo(xLeft - 6, ty);
            ctx.lineTo(xRight, ty);
            ctx.stroke();
            drawMath(ctx, '$' + ticks1[ti] + '\\%$', 40, ty, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          // Zero baseline
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(xLeft - 8, zeroY);
          ctx.lineTo(xRight + 6, zeroY);
          ctx.stroke();

          var x19 = 0;
          var x20 = 0;
          for (var bi = 0; bi < LOSSES.length; bi++) {
            var val = LOSSES[bi];
            var grow = easeOutCubic(seg(p, 0.01 + bi * 0.004, 0.07 + bi * 0.004));
            var bx = xLeft + bi * (barW + barGap);
            var bh = Math.abs(val) * pxPerPct * grow;
            var by = val >= 0 ? zeroY - bh : zeroY;

            if (bi === 18) x19 = bx + barW * 0.5;
            if (bi === 19) x20 = bx + barW * 0.5;

            if (bi === 19) {
              var g20 = ctx.createLinearGradient(0, by, 0, zeroY);
              g20.addColorStop(0, C.crimson);
              g20.addColorStop(1, 'rgba(251,113,133,0.38)');
              ctx.fillStyle = g20;
              ctx.fillRect(bx, by, barW, Math.max(2, bh));
              ctx.strokeStyle = C.crimsonBright;
              ctx.lineWidth = 1.8;
              ctx.strokeRect(bx, by, barW, Math.max(2, bh));
            } else if (bi === 18) {
              var g19 = ctx.createLinearGradient(0, by, 0, zeroY);
              g19.addColorStop(0, C.gold);
              g19.addColorStop(1, 'rgba(247,183,49,0.32)');
              ctx.fillStyle = g19;
              ctx.fillRect(bx, by, barW, Math.max(2, bh));
              ctx.strokeStyle = C.goldBright;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(bx, by, barW, Math.max(2, bh));
            } else if (val < 0) {
              ctx.fillStyle = 'rgba(52,211,153,0.38)';
              ctx.fillRect(bx, by, barW, Math.max(2, bh));
              ctx.strokeStyle = 'rgba(110,231,183,0.55)';
              ctx.lineWidth = 0.9;
              ctx.strokeRect(bx, by, barW, Math.max(2, bh));
            } else {
              ctx.fillStyle = 'rgba(96,165,250,0.34)';
              ctx.fillRect(bx, by, barW, Math.max(2, bh));
              ctx.strokeStyle = 'rgba(147,197,253,0.48)';
              ctx.lineWidth = 0.9;
              ctx.strokeRect(bx, by, barW, Math.max(2, bh));
            }
          }

          // Highlight tail box around #20
          var hiA = easeOutCubic(seg(p, 0.12, 0.20));
          if (hiA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * hiA;
            var boxX = x20 - barW * 0.5 - 6;
            var boxY = zeroY - 12 * pxPerPct - 10;
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.8;
            setDashSafe(ctx, [5, 4]);
            ctx.strokeRect(boxX, boxY, barW + 12, 12 * pxPerPct + 16);
            setDashSafe(ctx, []);

            // Threshold dashed line at 9%
            var y9 = zeroY - 9 * pxPerPct;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [6, 4]);
            ctx.beginPath();
            ctx.moveTo(xLeft, y9);
            ctx.lineTo(xRight, y9);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Labels drawn last as opaque pills
            drawPill(ctx, 250, 62, 344, 34, C.crimsonBright, 8);
            drawMath(ctx, '$\\beta = 0.95 \\implies$ 最差 $5\\%$ 含 $(1-0.95)\\times 20 = 1$ 个情景', 250, 62, {
              size: 13, color: C.ivory, align: 'center', baseline: 'middle'
            });

            drawPill(ctx, 250, 108, 300, 30, C.gold, 8);
            drawMath(ctx, '次差 $\\#19 = 9\\%$ ｜ 最差 $\\#20 = 12\\% = \\mathrm{CVaR}_{0.95}$', 250, 108, {
              size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });

            drawPill(ctx, x19 - 26, y9 - 22, 74, 24, C.gold, 6);
            drawMath(ctx, '$\\#19: 9\\%$', x19 - 26, y9 - 22, {
              size: 11.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });

            drawPill(ctx, x20 - 18, zeroY - 12 * pxPerPct - 28, 86, 24, C.crimsonBright, 6);
            drawMath(ctx, '$\\#20: 12\\%$', x20 - 18, zeroY - 12 * pxPerPct - 28, {
              size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });

            drawDarkHalo(ctx, xLeft + 52, 396, 66, 14, act1A * hiA);
            drawMath(ctx, '盈利情景 ($< 0$)', xLeft + 52, 396, {
              size: 11.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawDarkHalo(ctx, 410, 396, 110, 14, act1A * hiA);
            drawMath(ctx, '$20$ 个情景按损失升序排列', 410, 396, {
              size: 12, color: C.slate, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Sliding Threshold eta & Piecewise-Linear F(eta)
        // ===================================================================
        var act2A = easeOutCubic(seg(p, 0.335, 0.38)) * (1 - easeInOutCubic(seg(p, 0.645, 0.685)));
        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var curEta = getAct2Eta(p);
          var curF = evalF95(curEta);
          var curK = countExceed(curEta);
          var curSlope = 1 - curK;

          // Left panel: Top-6 scenario bars with horizontal eta laser
          var lBaseY = 344;
          var lX0 = 58;
          var lX1 = 332;
          var lMaxH = 228; // 13%
          var lBarW = 30;
          var lGap = 13;

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(lX0 - 8, lBaseY);
          ctx.lineTo(lX1 + 6, lBaseY);
          ctx.moveTo(lX0 - 8, lBaseY + 4);
          ctx.lineTo(lX0 - 8, lBaseY - lMaxH - 12);
          ctx.stroke();

          var yLaser = lBaseY - (curEta / 13) * lMaxH;

          for (var ti2 = 0; ti2 < TOP6.length; ti2++) {
            var lv = TOP6[ti2];
            var bx2 = lX0 + 8 + ti2 * (lBarW + lGap);
            var bh2 = (lv / 13) * lMaxH;
            var by2 = lBaseY - bh2;
            var exceeds = lv > curEta + 1e-6;

            // Base portion below eta
            var baseTop = Math.max(by2, yLaser);
            ctx.fillStyle = 'rgba(100,116,139,0.34)';
            ctx.fillRect(bx2, baseTop, lBarW, lBaseY - baseTop);
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx2, by2, lBarW, bh2);

            // Glowing excess above eta
            if (exceeds) {
              var exH = yLaser - by2;
              var exG = ctx.createLinearGradient(0, by2, 0, yLaser);
              exG.addColorStop(0, C.crimson);
              exG.addColorStop(1, C.orange);
              ctx.fillStyle = exG;
              ctx.fillRect(bx2, by2, lBarW, exH);
              ctx.strokeStyle = C.crimsonBright;
              ctx.lineWidth = 1.6;
              ctx.strokeRect(bx2, by2, lBarW, exH);
            }

            drawMath(ctx, '$' + lv + '\\%$', bx2 + lBarW * 0.5, lBaseY + 16, {
              size: 11, color: exceeds ? C.crimsonBright : C.slate, align: 'center', baseline: 'middle'
            });
          }

          // Sliding gold laser line
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.2;
          setDashSafe(ctx, [7, 4]);
          ctx.beginPath();
          ctx.moveTo(lX0 - 10, yLaser);
          ctx.lineTo(lX1 + 6, yLaser);
          ctx.stroke();
          setDashSafe(ctx, []);
          drawGlowDot(ctx, lX0 - 8, yLaser, 4.2, C.goldBright, 0.6);

          // Right panel: Piecewise-linear convex F(eta) curve (eta: 5..14%, F: 10..18.5%)
          var rX0 = 408;
          var rX1 = 730;
          var rY0 = 344;
          var rY1 = 104;

          function toRX(eVal) {
            return rX0 + ((eVal - 5) / 9) * (rX1 - rX0);
          }
          function toRY(fVal) {
            return rY0 - ((fVal - 10) / 8.5) * (rY0 - rY1);
          }

          // Grid lines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var fTicks = [12, 14, 16, 18];
          for (var fi = 0; fi < fTicks.length; fi++) {
            var fy = toRY(fTicks[fi]);
            ctx.beginPath();
            ctx.moveTo(rX0, fy);
            ctx.lineTo(rX1, fy);
            ctx.stroke();
            drawMath(ctx, '$' + fTicks[fi] + '\\%$', rX0 - 22, fy, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
          }
          var eTicks = [6, 7, 9, 10, 12];
          for (var ei = 0; ei < eTicks.length; ei++) {
            var ex = toRX(eTicks[ei]);
            ctx.beginPath();
            ctx.moveTo(ex, rY1);
            ctx.lineTo(ex, rY0);
            ctx.stroke();
            drawMath(ctx, '$' + eTicks[ei] + '\\%$', ex, rY0 + 16, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          drawArrow(ctx, rX0 - 8, rY0, rX1 + 14, rY0, C.axis, 1.5, 7, null);
          drawArrow(ctx, rX0, rY0 + 8, rX0, rY1 - 16, C.axis, 1.5, 7, null);
          drawMath(ctx, '$\\eta$', rX1 + 18, rY0, { size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$F(\\eta)$', rX0 + 16, rY1 - 22, { size: 12.5, color: C.ivory, align: 'center', baseline: 'middle' });

          // Faint full reference polyline
          var knots = [5, 6, 7, 9, 12, 14];
          ctx.strokeStyle = 'rgba(148,163,184,0.28)';
          ctx.lineWidth = 1.6;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          for (var ki = 0; ki < knots.length; ki++) {
            var kx = toRX(knots[ki]);
            var ky = toRY(evalF95(knots[ki]));
            if (ki === 0) ctx.moveTo(kx, ky);
            else ctx.lineTo(kx, ky);
          }
          ctx.stroke();
          setDashSafe(ctx, []);

          // Active traced curve up to curEta
          ctx.strokeStyle = C.orange;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          var started = false;
          var steps = 80;
          for (var si2 = 0; si2 <= steps; si2++) {
            var ev = lerp(6, curEta, si2 / steps);
            var px2 = toRX(ev);
            var py2 = toRY(evalF95(ev));
            if (!started) { ctx.moveTo(px2, py2); started = true; }
            else ctx.lineTo(px2, py2);
          }
          ctx.stroke();

          // Key sample dots reached so far
          var sampleEtas = [6, 7, 9, 10, 12];
          for (var wi = 0; wi < sampleEtas.length; wi++) {
            var se = sampleEtas[wi];
            if (curEta >= se - 0.05) {
              var sx = toRX(se);
              var sy = toRY(evalF95(se));
              var colDot = se >= 9 ? C.emeraldBright : C.orangeBright;
              drawGlowDot(ctx, sx, sy, 4.0, colDot, 0.55);
            }
          }

          // Current moving point & drop guide
          var curX = toRX(curEta);
          var curY = toRY(curF);
          ctx.strokeStyle = 'rgba(247,183,49,0.5)';
          ctx.lineWidth = 1.2;
          setDashSafe(ctx, [3, 3]);
          ctx.beginPath();
          ctx.moveTo(curX, curY);
          ctx.lineTo(curX, rY0);
          ctx.stroke();
          setDashSafe(ctx, []);
          drawGlowDot(ctx, curX, curY, 5.5, C.goldBright, 0.72);

          // Opaque dark pills drawn last
          drawPill(ctx, 194, 52, 290, 32, C.gold, 8);
          drawMath(ctx, '超额情景数 $k = ' + curK + '$ ｜ 斜率 $F\'(\\eta) = 1 - k = ' + curSlope + '$', 194, 52, {
            size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 566, 52, 316, 32, C.orangeBright, 8);
          drawMath(ctx, '$\\eta = ' + curEta.toFixed(1) + '\\% \\implies F(\\eta) = ' + curF.toFixed(2) + '\\%$', 566, 52, {
            size: 13, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 194, 398, 292, 44, 'rgba(148,163,184,0.35)', 7);
          drawMath(ctx, '$F(\\eta) = \\eta + \\sum_{s=1}^{20}\\max(L^{(s)}-\\eta, 0)$', 194, 398, {
            size: 11.4, color: C.text, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 566, 398, 286, 28, C.emerald, 6);
          drawMath(ctx, '$16\\% \\to 14\\% \\to 12\\%$（$k \\ge 2$ 时持续下坡）', 566, 398, {
            size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): Flat Bottom Plateau [9%, 12%] & beta=0.90 Check
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          var cX0 = 76;
          var cX1 = 468;
          var cY0 = 336;
          var cY1 = 92;

          function toCX(eVal) {
            return cX0 + ((eVal - 5) / 10) * (cX1 - cX0); // 5..15%
          }
          function toCY(fVal) {
            return cY0 - ((fVal - 9.5) / 9.0) * (cY0 - cY1); // 9.5..18.5%
          }

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yGrid3 = [10.5, 12, 14, 16, 18];
          for (var yi3 = 0; yi3 < yGrid3.length; yi3++) {
            var gy3 = toCY(yGrid3[yi3]);
            ctx.beginPath();
            ctx.moveTo(cX0, gy3);
            ctx.lineTo(cX1, gy3);
            ctx.stroke();
            drawMath(ctx, '$' + yGrid3[yi3] + '\\%$', cX0 - 26, gy3, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
          }
          var xGrid3 = [6, 7, 9, 12, 14];
          for (var xi3 = 0; xi3 < xGrid3.length; xi3++) {
            var gx3 = toCX(xGrid3[xi3]);
            ctx.beginPath();
            ctx.moveTo(gx3, cY1);
            ctx.lineTo(gx3, cY0);
            ctx.stroke();
            drawMath(ctx, '$' + xGrid3[xi3] + '\\%$', gx3, cY0 + 16, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          drawArrow(ctx, cX0 - 8, cY0, cX1 + 14, cY0, C.axis, 1.5, 7, null);
          drawArrow(ctx, cX0, cY0 + 8, cX0, cY1 - 16, C.axis, 1.5, 7, null);
          drawMath(ctx, '$\\eta$', cX1 + 18, cY0, { size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle' });

          // Highlight flat bottom plateau [9%, 12%] vertical band
          var platA = easeOutCubic(seg(p, 0.70, 0.78));
          var x9 = toCX(9);
          var x12 = toCX(12);
          var y12 = toCY(12);
          ctx.save();
          ctx.globalAlpha = act3A * platA;
          ctx.fillStyle = 'rgba(52,211,153,0.14)';
          ctx.fillRect(x9, y12, x12 - x9, cY0 - y12);
          ctx.restore();

          // Full F_0.95(eta) curve
          var knots3 = [5, 6, 7, 9, 12, 14.5];
          ctx.strokeStyle = C.orange;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var k3 = 0; k3 < knots3.length; k3++) {
            var px3 = toCX(knots3[k3]);
            var py3 = toCY(evalF95(knots3[k3]));
            if (k3 === 0) ctx.moveTo(px3, py3);
            else ctx.lineTo(px3, py3);
          }
          ctx.stroke();

          // Glowing emerald plateau segment [9%, 12%]
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(x9, y12);
          ctx.lineTo(x12, y12);
          ctx.stroke();
          drawGlowDot(ctx, x9, y12, 5.2, C.goldBright, 0.75);
          drawGlowDot(ctx, x12, y12, 4.6, C.emeraldBright, 0.65);

          // Optional F_0.90(eta) verification curve appearing in second half of Act 3
          var b90A = easeOutCubic(seg(p, 0.80, 0.89));
          if (b90A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * b90A;
            var knots90 = [5, 6, 7, 9, 12, 14.5];
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 2.3;
            setDashSafe(ctx, [6, 4]);
            ctx.beginPath();
            for (var k9 = 0; k9 < knots90.length; k9++) {
              var px9 = toCX(knots90[k9]);
              var py9 = toCY(evalF90(knots90[k9]));
              if (k9 === 0) ctx.moveTo(px9, py9);
              else ctx.lineTo(px9, py9);
            }
            ctx.stroke();
            setDashSafe(ctx, []);

            var x7 = toCX(7);
            var y105 = toCY(10.5);
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 3.8;
            ctx.beginPath();
            ctx.moveTo(x7, y105);
            ctx.lineTo(x9, y105);
            ctx.stroke();
            drawGlowDot(ctx, x7, y105, 4.6, C.blueBright, 0.7);
            ctx.restore();
          }

          // Opaque dark pills on left curve (zero overlap)
          drawPill(ctx, 276, 52, 344, 32, C.emeraldBright, 8);
          drawMath(ctx, '平底谷底 $\\eta \\in [9\\%, 12\\%]$：$F\'(\\eta)=0$，$F^* = 12.00\\%$', 276, 52, {
            size: 12.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 228, 188, 108, 24, C.orange, 6);
          drawMath(ctx, '下坡 $F\' < 0$', 228, 188, {
            size: 11.2, color: C.orangeBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 376, 174, 102, 24, C.crimson, 6);
          drawMath(ctx, '上坡 $F\' = +1$', 376, 174, {
            size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 272, 386, 330, 28, C.gold, 7);
          drawMath(ctx, '左端点 $\\eta^* = \\mathrm{VaR}_{0.95} = 9\\%$ ｜ 谷底 $= \\mathrm{CVaR}_{0.95} = 12\\%$', 272, 386, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Right verification column: beta=0.95 & beta=0.90 summary pills
          drawPill(ctx, 620, 118, 236, 90, C.emerald, 9);
          drawMath(ctx, '$\\beta = 0.95$（尾部 $1$ 情景）', 620, 92, {
            size: 12.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$\\eta^* = 9\\%$，$k = 1$', 620, 118, {
            size: 12, color: C.text, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$F^*(9\\%) = 9\\% + 3\\% = 12.00\\%$', 620, 144, {
            size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          if (b90A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * b90A;
            drawPill(ctx, 620, 266, 236, 122, C.blueBright, 9);
            drawMath(ctx, '$\\beta = 0.90$ 交叉验算（尾部 $2$ 情景）', 620, 224, {
              size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '斜率 $F\'(\\eta) = 1 - k/2 = 0 \\implies \\eta^* = 7\\%$', 620, 252, {
              size: 11.2, color: C.text, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$F_{0.90}(7\\%) = 7\\% + \\frac{2\\%+5\\%}{2} = 10.50\\%$', 620, 282, {
              size: 12, color: C.ivory, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '直算均值 $\\frac{9\\%+12\\%}{2} = 10.50\\%$ ✓', 620, 310, {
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
