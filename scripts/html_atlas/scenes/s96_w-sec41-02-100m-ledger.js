/**
 * Scene 96 (#w-sec41-02-100m-ledger): 1 亿元三日逐日盯市账本
 * Section 4.1.2 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Day 1 常态日
 *   - 净值从 100,000,000.00 升至 100,350,000.00（+0.3500%），交易成本 0。
 *
 * Act 2 (p = 0.34..0.68): Day 2 急跌与加仓对冲
 *   - 现货 -3.00% 被对冲收益 +0.95% 缓冲至毛收益 -2.05%，扣除 0.35 bps 调仓成本，
 *     净值结算为 98,289,312.75 元。
 *
 * Act 3 (p = 0.68..1.00): Day 3 T-5 强制换月
 *   - 毛收益 +0.40%，扣除 0.70 bps 换月成本与 0.525 bps 调仓成本，
 *     净值结算为 98,670,429.56 元。
 *
 * Registers: window.SCENE_STUDIO['w-sec41-02-100m-ledger']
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
      text: '第 1 日（常态日）：初始净值 $100,000,000.00$ 元，现货上涨 $+0.3500\\%$ 且未触发调仓（成本 $0$），日终净值升至 $100,350,000.00$ 元。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '第 2 日（急跌加仓）：现货暴跌 $-3.00\\%$，对冲头寸贡献 $+0.95\\%$ 将毛收益缓冲至 $-2.05\\%$，再扣除 $0.35\\text{ bps}$ 调仓成本，日终净值 $98,289,312.75$ 元。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '第 3 日（$T-5$ 强制换月）：组合录得 $+0.40\\%$ 毛收益，依次扣除 $0.70\\text{ bps}$ 换月成本与 $0.525\\text{ bps}$ 调仓成本，日终净值 $98,670,429.56$ 元。'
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
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var a = alpha !== undefined ? alpha : 1;
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.82 * a).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.45 * a).toFixed(3) + ')');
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

  function drawPill(ctx, cx, cy, w, h, borderColor, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 1;
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = Math.min(12, h * 0.5);
    ctx.fillStyle = C.pillBg;
    ctx.strokeStyle = borderColor || C.axis;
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
  }

  // Exact ledger checkpoints (in million RMB for Y-axis mapping)
  var NAV_PTS = [100.00, 100.35, 98.28931275, 98.67042956];
  var SPOT_ONLY_PTS = [100.00, 100.35, 97.3395]; // Day 2 unhedged -3.00% reference

  root.SCENE_STUDIO['w-sec41-02-100m-ledger'] = function (el) {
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

        var bgGrad = ctx.createRadialGradient(390, 210, 30, 390, 210, 450);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // Left Panel: 3-Day Equity Curve (x in [72, 415], y in [78, 336])
        // ===================================================================
        var leftX = 78;
        var rightX = 408;
        var topY = 82;
        var botY = 330;
        var minV = 97.0;
        var maxV = 100.8;

        function xForDay(d) {
          return lerp(leftX + 12, rightX - 16, d / 3);
        }
        function yForVal(v) {
          return lerp(botY, topY, (v - minV) / (maxV - minV));
        }

        // Subtle horizontal grid
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var gridVals = [97.5, 98.5, 99.5, 100.0, 100.5];
        for (var gi = 0; gi < gridVals.length; gi++) {
          var gy = yForVal(gridVals[gi]);
          ctx.beginPath();
          ctx.moveTo(leftX, gy);
          ctx.lineTo(rightX, gy);
          ctx.stroke();
        }

        // 100M baseline dashed reference
        var y100 = yForVal(100.0);
        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.lineWidth = 1.2;
        setDashSafe(ctx, [4, 4]);
        ctx.beginPath();
        ctx.moveTo(leftX, y100);
        ctx.lineTo(rightX, y100);
        ctx.stroke();
        setDashSafe(ctx, []);

        // Axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(leftX, topY - 10);
        ctx.lineTo(leftX, botY);
        ctx.lineTo(rightX + 8, botY);
        ctx.stroke();

        // Day ticks
        var dayLabels = ['Day 0', 'Day 1', 'Day 2', 'Day 3'];
        for (var di = 0; di < 4; di++) {
          var dx = xForDay(di);
          ctx.strokeStyle = C.axis;
          ctx.beginPath();
          ctx.moveTo(dx, botY);
          ctx.lineTo(dx, botY + 5);
          ctx.stroke();
          drawDarkHalo(ctx, dx, botY + 19, 28, 12, 0.9);
          drawMath(ctx, dayLabels[di], dx, botY + 19, {
            size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
          });
        }

        // Unhedged spot ghost line for Day 2
        var pDay2 = easeOutCubic(seg(p, 0.36, 0.54));
        if (pDay2 > 0.01) {
          ctx.save();
          ctx.strokeStyle = 'rgba(251,113,133,0.60)';
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(xForDay(1), yForVal(NAV_PTS[1]));
          ctx.lineTo(lerp(xForDay(1), xForDay(2), pDay2), lerp(yForVal(NAV_PTS[1]), yForVal(SPOT_ONLY_PTS[2]), pDay2));
          ctx.stroke();
          setDashSafe(ctx, []);
          if (pDay2 > 0.85) {
            drawDarkHalo(ctx, xForDay(2) + 2, yForVal(SPOT_ONLY_PTS[2]) + 14, 58, 12, seg(pDay2, 0.85, 1));
            drawMath(ctx, '无对冲 $-3.00\\%$', xForDay(2) + 2, yForVal(SPOT_ONLY_PTS[2]) + 14, {
              size: 11.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // Hedged NAV segments
        var pDay1 = easeOutCubic(seg(p, 0.04, 0.22));
        var pDay3 = easeOutCubic(seg(p, 0.70, 0.88));

        // D0 dot
        drawGlowDot(ctx, xForDay(0), yForVal(NAV_PTS[0]), 4.2, C.ivory, 0.45);

        // Segment 0 -> 1
        if (pDay1 > 0.01) {
          var x1 = lerp(xForDay(0), xForDay(1), pDay1);
          var y1 = lerp(yForVal(NAV_PTS[0]), yForVal(NAV_PTS[1]), pDay1);
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(xForDay(0), yForVal(NAV_PTS[0]));
          ctx.lineTo(x1, y1);
          ctx.stroke();
          drawGlowDot(ctx, x1, y1, 4.6, C.emeraldBright, 0.65);

          if (pDay1 > 0.85) {
            drawDarkHalo(ctx, xForDay(1), yForVal(NAV_PTS[1]) - 18, 56, 13, seg(pDay1, 0.85, 1));
            drawMath(ctx, '$100.35$ M', xForDay(1), yForVal(NAV_PTS[1]) - 18, {
              size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }
        }

        // Segment 1 -> 2
        if (pDay2 > 0.01) {
          var x2 = lerp(xForDay(1), xForDay(2), pDay2);
          var y2 = lerp(yForVal(NAV_PTS[1]), yForVal(NAV_PTS[2]), pDay2);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(xForDay(1), yForVal(NAV_PTS[1]));
          ctx.lineTo(x2, y2);
          ctx.stroke();
          drawGlowDot(ctx, x2, y2, 4.6, C.goldBright, 0.65);

          if (pDay2 > 0.85) {
            drawDarkHalo(ctx, xForDay(2) - 4, yForVal(NAV_PTS[2]) - 18, 60, 13, seg(pDay2, 0.85, 1));
            drawMath(ctx, '$98.29$ M', xForDay(2) - 4, yForVal(NAV_PTS[2]) - 18, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
          }
        }

        // Segment 2 -> 3
        if (pDay3 > 0.01) {
          var x3 = lerp(xForDay(2), xForDay(3), pDay3);
          var y3 = lerp(yForVal(NAV_PTS[2]), yForVal(NAV_PTS[3]), pDay3);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(xForDay(2), yForVal(NAV_PTS[2]));
          ctx.lineTo(x3, y3);
          ctx.stroke();
          drawGlowDot(ctx, x3, y3, 4.6, C.blueBright, 0.65);

          if (pDay3 > 0.85) {
            drawDarkHalo(ctx, xForDay(3) - 6, yForVal(NAV_PTS[3]) - 18, 60, 13, seg(pDay3, 0.85, 1));
            drawMath(ctx, '$98.67$ M', xForDay(3) - 6, yForVal(NAV_PTS[3]) - 18, {
              size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle'
            });
          }
        }

        // ===================================================================
        // Right Panel: Active Day Return & Cost Waterfall (x in [450, 740])
        // ===================================================================
        var wfZeroY = 195;
        var wfLeft = 456;
        var wfRight = 738;
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(wfLeft, wfZeroY);
        ctx.lineTo(wfRight, wfZeroY);
        ctx.stroke();

        // Act 1 Waterfall: Day 1 (+0.35% spot, 0 cost)
        var a1 = easeOutCubic(seg(p, 0.04, 0.14)) * (1 - easeInOutCubic(seg(p, 0.30, 0.35)));
        if (a1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a1;
          var barGrow1 = easeOutCubic(seg(p, 0.08, 0.22));
          var h1 = 68 * barGrow1;
          ctx.fillStyle = 'rgba(52,211,153,0.48)';
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.5;
          ctx.fillRect(510, wfZeroY - h1, 56, h1);
          ctx.strokeRect(510, wfZeroY - h1, 56, h1);

          // Cost bar = 0
          ctx.fillStyle = C.slate;
          ctx.fillRect(618, wfZeroY - 2, 56, 2);

          drawDarkHalo(ctx, 538, wfZeroY - h1 - 16, 46, 13, a1);
          drawMath(ctx, '$+0.3500\\%$', 538, wfZeroY - h1 - 16, {
            size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, 538, wfZeroY + 18, 42, 12, a1);
          drawMath(ctx, '现货收益', 538, wfZeroY + 18, {
            size: 11.5, color: C.text, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 646, wfZeroY - 16, 42, 12, a1);
          drawMath(ctx, '$0$ bps', 646, wfZeroY - 16, {
            size: 12.0, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, 646, wfZeroY + 18, 42, 12, a1);
          drawMath(ctx, '交易成本', 646, wfZeroY + 18, {
            size: 11.5, color: C.text, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 596, 66, 132, 18, a1);
          drawMath(ctx, 'Day 1：常态持仓（无换仓）', 596, 66, {
            size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 596, 286, 146, 18, a1);
          drawMath(ctx, '$V_1 = 100,350,000.00$ 元', 596, 286, {
            size: 13.8, color: C.ivory, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Act 2 Waterfall: Day 2 (-3.00% spot + 0.95% hedge = -2.05% gross, -0.35 bps rebal)
        var a2 = easeOutCubic(seg(p, 0.35, 0.42)) * (1 - easeInOutCubic(seg(p, 0.64, 0.69)));
        if (a2 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a2;
          var g2 = easeOutCubic(seg(p, 0.38, 0.56));
          var spotH = 112 * g2;   // -3.00%
          var hedgeH = 35.5 * g2; // +0.95%
          var netH = 76.5 * g2;   // -2.05%

          // Spot drop bar (downward)
          ctx.fillStyle = 'rgba(251,113,133,0.45)';
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.4;
          ctx.fillRect(472, wfZeroY, 50, spotH);
          ctx.strokeRect(472, wfZeroY, 50, spotH);

          // Hedge cushion bar (upward from bottom of spot)
          ctx.fillStyle = 'rgba(52,211,153,0.52)';
          ctx.strokeStyle = C.emeraldBright;
          ctx.fillRect(548, wfZeroY + netH, 50, hedgeH);
          ctx.strokeRect(548, wfZeroY + netH, 50, hedgeH);

          // Net bar (downward)
          ctx.fillStyle = 'rgba(247,183,49,0.50)';
          ctx.strokeStyle = C.goldBright;
          ctx.fillRect(624, wfZeroY, 50, netH);
          ctx.strokeRect(624, wfZeroY, 50, netH);

          drawDarkHalo(ctx, 497, wfZeroY - 16, 40, 12, a2);
          drawMath(ctx, '$-3.00\\%$', 497, wfZeroY - 16, {
            size: 11.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, 573, wfZeroY - 16, 40, 12, a2);
          drawMath(ctx, '$+0.95\\%$', 573, wfZeroY - 16, {
            size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, 649, wfZeroY - 16, 44, 12, a2);
          drawMath(ctx, '$-2.05\\%$', 649, wfZeroY - 16, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 596, 66, 138, 18, a2);
          drawMath(ctx, 'Day 2：急跌缓冲与加仓（$0.35$ bps）', 596, 66, {
            size: 13.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 596, 332, 146, 16, a2);
          drawMath(ctx, '$V_2 = 98,289,312.75$ 元', 596, 332, {
            size: 13.6, color: C.ivory, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Act 3 Waterfall: Day 3 T-5 forced rollover (+0.40% gross, -0.70 bps roll, -0.525 bps rebal)
        var a3 = easeOutCubic(seg(p, 0.69, 0.76));
        if (a3 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a3;
          var g3 = easeOutCubic(seg(p, 0.72, 0.88));
          var grossH = 82 * g3;
          var rollH = 16 * g3;
          var rebH = 12 * g3;

          // Gross bar
          ctx.fillStyle = 'rgba(96,165,250,0.48)';
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.4;
          ctx.fillRect(472, wfZeroY - grossH, 50, grossH);
          ctx.strokeRect(472, wfZeroY - grossH, 50, grossH);

          // Roll cost bar (downward)
          ctx.fillStyle = 'rgba(251,146,60,0.52)';
          ctx.strokeStyle = C.orangeBright;
          ctx.fillRect(548, wfZeroY, 50, rollH);
          ctx.strokeRect(548, wfZeroY, 50, rollH);

          // Rebal cost bar (downward)
          ctx.fillStyle = 'rgba(251,113,133,0.52)';
          ctx.strokeStyle = C.crimsonBright;
          ctx.fillRect(624, wfZeroY, 50, rebH);
          ctx.strokeRect(624, wfZeroY, 50, rebH);

          drawDarkHalo(ctx, 497, wfZeroY - grossH - 16, 42, 12, a3);
          drawMath(ctx, '$+0.40\\%$', 497, wfZeroY - grossH - 16, {
            size: 11.8, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, 573, wfZeroY + rollH + 16, 48, 12, a3);
          drawMath(ctx, '$-0.70$ bps', 573, wfZeroY + rollH + 16, {
            size: 11.2, color: C.orangeBright, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, 649, wfZeroY + rebH + 16, 52, 12, a3);
          drawMath(ctx, '$-0.525$ bps', 649, wfZeroY + rebH + 16, {
            size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 596, 66, 142, 18, a3);
          drawMath(ctx, 'Day 3：$T-5$ 强制换月双项扣费', 596, 66, {
            size: 13.0, color: C.blueBright, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 596, 286, 146, 18, a3);
          drawMath(ctx, '$V_3 = 98,670,429.56$ 元', 596, 286, {
            size: 13.6, color: C.ivory, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // ===================================================================
        // Opaque Status Pill (drawn AFTER curves, zero overlap)
        // ===================================================================
        var pillText = 'Day 1 常态日：100,000,000.00 → 100,350,000.00（成本 0）';
        var pillColor = C.emeraldBright;
        if (p >= 0.34 && p < 0.68) {
          pillText = 'Day 2 急跌对冲：-2.05% 扣 0.35 bps → 98,289,312.75 元';
          pillColor = C.goldBright;
        } else if (p >= 0.68) {
          pillText = 'Day 3 T-5 换月：+0.40% 扣 1.225 bps → 98,670,429.56 元';
          pillColor = C.blueBright;
        }
        drawPill(ctx, 390, 394, 460, 30, pillColor, 0.96);
        drawMath(ctx, pillText, 390, 394, {
          size: 12.4, color: pillColor, align: 'center', baseline: 'middle'
        });

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
