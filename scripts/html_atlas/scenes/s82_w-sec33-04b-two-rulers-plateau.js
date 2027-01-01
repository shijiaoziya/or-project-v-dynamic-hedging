/**
 * Scene 82 (#w-sec33-04b-two-rulers-plateau): 两把权重标尺与 0.05 天花板平台
 * Section 3.3.4b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 两把权重标尺并排对比
 *   - W_1 对每个点收取 1/300 的运输权重，CVaR_0.95 对尾部 15 点计分 1/15，杠杆倍率 20×。
 *
 * Act 2 (p = 0.34..0.68): 收缩扰动点数量 m = 300 -> 60 -> 30 -> 15
 *   - 有效尾部偏移量随之攀升：0.0025 -> 0.0125 -> 0.025 -> 0.05。
 *
 * Act 3 (p = 0.68..1.01): 进一步压缩至 m = 5 与 m = 1，锁定 0.05 平台
 *   - m = 5（5 点各 0.15 + 10 点为 0）与 m = 1（1 点 0.75 + 14 点为 0），
 *     在 m <= 15 区间绘制出平坦的 0.05 天花板平台曲线。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-04b-two-rulers-plateau']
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
    orange: '#fb923c',
    orangeBright: '#fdba74',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    text: '#e2e8f0',
    muted: '#94a3b8',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '对比两把标尺：$W_1$ 运输成本按全体 $N=300$ 均摊，每个点仅计 $1/300$；而 $\\text{CVaR}_{0.95}$ 只统计最差 $15$ 个尾部点，每点权重高达 $1/15$——两者存在 $20\\times$ 杠杆倍率。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '把相同总预算集中到更少的扰动点 $m = 300 \\to 60 \\to 30 \\to 15$，单点振幅成倍放大，有效尾部偏移随之攀升：$0.0025 \\to 0.0125 \\to 0.025 \\to 0.05$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '继续压缩至 $m = 5$（$5$ 点各 $0.15$）甚至 $m = 1$（单点 $0.75$），虽然局部尖峰更高，但分母仍是 $15$ 个尾部名额：当 $m \\le 15$ 时有效尾部偏移被牢牢锁在平坦的 $0.05$ 天花板平台。'
    }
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
      var mw = sz * 4.5;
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

  root.SCENE_STUDIO['w-sec33-04b-two-rulers-plateau'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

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
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.18)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): Two Weight Rulers Side-by-Side (20x ratio)
        // =====================================================================
        var a1 = easeOutCubic(seg(p, 0.00, 0.06)) * (1 - easeInOutCubic(seg(p, 0.31, 0.355)));
        if (a1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a1;

          var rulerL = 110;
          var rulerW = 560;

          // Ruler 1: W_1 (1/300 per point)
          var r1Y = 126;
          drawM(ctx, 'W_1\\text{ 标尺：全体 } N = 300 \\text{ 均摊}', rulerL, r1Y - 28, {
            size: 14,
            color: C.blueBright,
            align: 'left',
            halo: true
          });
          ctx.fillStyle = 'rgba(96,165,250,0.20)';
          ctx.fillRect(rulerL, r1Y, rulerW, 28);
          ctx.strokeStyle = C.blue;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(rulerL, r1Y, rulerW, 28);

          // Fine ticks for 300
          ctx.strokeStyle = 'rgba(147,197,253,0.35)';
          ctx.lineWidth = 1;
          for (var ti = 1; ti < 60; ti++) {
            var tx = rulerL + (ti / 60) * rulerW;
            ctx.beginPath();
            ctx.moveTo(tx, r1Y);
            ctx.lineTo(tx, r1Y + 28);
            ctx.stroke();
          }

          // Highlight 1/300 unit
          var u1W = rulerW / 300;
          ctx.fillStyle = C.blueBright;
          ctx.fillRect(rulerL, r1Y, Math.max(4, u1W), 28);
          drawM(ctx, '\\frac{1}{300}', rulerL + 16, r1Y + 46, {
            size: 14,
            color: C.blueBright,
            align: 'center',
            halo: true
          });

          // Ruler 2: CVaR_0.95 (1/15 per tail point)
          var r2Y = 260;
          drawM(ctx, '\\text{CVaR}_{0.95}\\text{ 标尺：仅尾部 } 15 \\text{ 点计分}', rulerL, r2Y - 28, {
            size: 14,
            color: C.goldBright,
            align: 'left',
            halo: true
          });
          ctx.fillStyle = 'rgba(247,183,49,0.16)';
          ctx.fillRect(rulerL, r2Y, rulerW, 28);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(rulerL, r2Y, rulerW, 28);

          for (var tj = 1; tj < 15; tj++) {
            var tjx = rulerL + (tj / 15) * rulerW;
            ctx.strokeStyle = 'rgba(253,230,138,0.45)';
            ctx.beginPath();
            ctx.moveTo(tjx, r2Y);
            ctx.lineTo(tjx, r2Y + 28);
            ctx.stroke();
          }

          var u2W = rulerW / 15;
          ctx.fillStyle = 'rgba(247,183,49,0.85)';
          ctx.fillRect(rulerL, r2Y, u2W, 28);
          drawM(ctx, '\\frac{1}{15}', rulerL + u2W * 0.5, r2Y + 48, {
            size: 14,
            color: C.goldBright,
            align: 'center',
            halo: true
          });

          // 20x Bridge
          var ratioA = easeOutCubic(seg(p, 0.14, 0.24));
          if (ratioA > 0.02) {
            drawPill(ctx, 270, 344, 240, 40, C.emerald, '单点尾部杠杆倍率：(1/15) ÷ (1/300) = 20×', C.emeraldBright, 12);
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 & 3 (p = 0.34..1.01): 15 Tail Bars + Plateau Curve m <= 15
        // =====================================================================
        var a23 = easeOutCubic(seg(p, 0.33, 0.39));
        if (a23 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a23;

          // Determine current m stage
          // Act 2: 300 -> 60 -> 30 -> 15
          // Act 3: 15 -> 5 -> 1
          var mVal = 300;
          var activeBars = 15;
          var perBarShift = 0.0025;
          var effShift = 0.0025;

          if (p < 0.44) {
            mVal = 300; activeBars = 15; perBarShift = 0.0025; effShift = 0.0025;
          } else if (p < 0.52) {
            mVal = 60; activeBars = 15; perBarShift = 0.0125; effShift = 0.0125;
          } else if (p < 0.60) {
            mVal = 30; activeBars = 15; perBarShift = 0.0250; effShift = 0.0250;
          } else if (p < 0.72) {
            mVal = 15; activeBars = 15; perBarShift = 0.0500; effShift = 0.0500;
          } else if (p < 0.84) {
            mVal = 5; activeBars = 5; perBarShift = 0.1500; effShift = 0.0500;
          } else {
            mVal = 1; activeBars = 1; perBarShift = 0.7500; effShift = 0.0500;
          }

          // Left side: 15 tail slots
          var slotL = 62;
          var slotBase = 342;
          var slotW = 16;
          var slotGap = 6;
          var maxBarPx = 230; // corresponds to 0.75 in Act 3, or scaled smoothly

          // Use sqrt or log-like visual compression above 0.05 so 0.0025..0.75 all read clearly
          function shiftToPx(val) {
            if (val <= 0.05) {
              return (val / 0.05) * 86;
            }
            return 86 + ((Math.log(val / 0.05) / Math.log(15)) * 144);
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(slotL - 8, slotBase);
          ctx.lineTo(slotL + 15 * (slotW + slotGap), slotBase);
          ctx.stroke();

          // Reference 0.05 ceiling line on left bars
          var y05 = slotBase - shiftToPx(0.05);
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(52,211,153,0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(slotL - 8, y05);
          ctx.lineTo(slotL + 15 * (slotW + slotGap), y05);
          ctx.stroke();
          setDashSafe(ctx, []);

          for (var si = 0; si < 15; si++) {
            var sx = slotL + si * (slotW + slotGap);
            var isActive = si < activeBars;
            var bh = isActive ? shiftToPx(perBarShift) : 0;

            if (isActive) {
              ctx.fillStyle = mVal <= 15 ? 'rgba(251,146,60,0.78)' : 'rgba(247,183,49,0.72)';
              ctx.fillRect(sx, slotBase - bh, slotW, bh);
              ctx.strokeStyle = mVal <= 15 ? C.orangeBright : C.goldBright;
              ctx.lineWidth = 1.2;
              ctx.strokeRect(sx, slotBase - bh, slotW, bh);
            } else {
              ctx.fillStyle = 'rgba(148,163,184,0.12)';
              ctx.fillRect(sx, slotBase - 4, slotW, 4);
            }
          }

          drawM(ctx, 'm = ' + mVal + '\\quad (\\text{单点 } ' + perBarShift.toFixed(mVal <= 5 ? 2 : 4) + ')', 225, 62, {
            size: 15,
            color: C.goldBright,
            align: 'center',
            halo: true
          });

          drawM(ctx, '\\text{尾部 } 15 \\text{ 槽位分布}', 225, slotBase + 22, {
            size: 12,
            color: C.muted,
            align: 'center'
          });

          // Right side: Effective tail shift vs m (log-like x-axis from 300 down to 1)
          var cL = 438;
          var cR = 730;
          var cW = cR - cL;
          var cTop = 94;
          var cBot = 326;
          var cH = cBot - cTop;

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.strokeRect(cL, cTop, cW, cH);

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cL, cBot);
          ctx.lineTo(cR, cBot);
          ctx.moveTo(cL, cTop);
          ctx.lineTo(cL, cBot);
          ctx.stroke();

          // Map m in [300..1] to x in [cL..cR] via log(300/m)/log(300)
          function mapM(m) {
            var u = Math.log(300 / Math.max(1, m)) / Math.log(300);
            return cL + u * cW;
          }

          function mapShift(val) {
            return cBot - (val / 0.06) * cH;
          }

          // 0.05 ceiling horizontal dashed line
          var yCeil = mapShift(0.05);
          setDashSafe(ctx, [5, 4]);
          ctx.strokeStyle = 'rgba(52,211,153,0.55)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cL, yCeil);
          ctx.lineTo(cR, yCeil);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawM(ctx, '0.05\\text{ 天花板}', cL + 8, yCeil - 14, {
            size: 12,
            color: C.emeraldBright,
            align: 'left',
            halo: true
          });

          // Draw curve up to current mVal
          var uCur = Math.log(300 / Math.max(1, mVal)) / Math.log(300);
          var pts = 90;
          var nPts = Math.max(2, Math.floor(pts * uCur));

          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          for (var k = 0; k <= nPts; k++) {
            var uk = k / pts;
            var mk = 300 / Math.pow(300, uk);
            var yVal = mk >= 15 ? (0.75 / mk) : 0.05;
            var px = cL + uk * cW;
            var py = mapShift(yVal);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          var curPx = mapM(mVal);
          var curPy = mapShift(effShift);
          drawGlowDot(ctx, curPx, curPy, 5.2, mVal <= 15 ? C.emeraldBright : C.goldBright, 0.55);

          // X-axis tick labels
          var ticks = [300, 60, 30, 15, 5, 1];
          ctx.fillStyle = C.muted;
          ctx.font = '11px ' + SANS;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          for (var tk = 0; tk < ticks.length; tk++) {
            var txp = mapM(ticks[tk]);
            ctx.fillText('' + ticks[tk], txp, cBot + 6);
          }

          drawM(ctx, '\\text{扰动点数量 } m', (cL + cR) * 0.5, cBot + 26, {
            size: 12,
            color: C.muted,
            align: 'center'
          });

          // Bottom status pill (drawn after curves)
          if (mVal <= 15) {
            drawPill(ctx, 434, 368, 300, 36, C.emerald, 'm ≤ 15 时总偏移锁死在 0.05 平台', C.emeraldBright, 12);
          } else {
            drawPill(ctx, 434, 368, 300, 36, C.gold, '有效尾部偏移 = 0.75 / m = ' + effShift.toFixed(4), C.goldBright, 12);
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
