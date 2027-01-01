/**
 * Scene 88 (#w-sec34-03b-danskin-tie-subdiff): Danskin 定理：严格断层 vs 并列次微分线段
 * Section 3.4.3b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 严格断层 L_(15) > L_(16)
 *   - 原点附近微扰 ±Δx，尾部前 15 名完全不变，平面上只有唯一的梯度点 g。
 *
 * Act 2 (p = 0.34..0.68): 并列情形 L_(15) = L_(16)
 *   - 第 15 名与第 16 名损失相等。向一侧微扰激活情景 #15（梯度点 g_A），
 *     向另一侧微扰激活情景 #16（梯度点 g_B）。
 *
 * Act 3 (p = 0.68..1.01): 凸包线段 conv{g_A, g_B}
 *   - 高亮连接 g_A 与 g_B 的线段，展示线段上每一点都是 ∂f_CVaR(0) 中的合法次梯度。
 *
 * Registers: window.SCENE_STUDIO['w-sec34-03b-danskin-tie-subdiff']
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
    violet: '#a78bfa',
    violetBright: '#ddd6fe',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    slate: '#94a3b8',
    axis: 'rgba(148,163,184,0.44)',
    grid: 'rgba(148,163,184,0.075)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '当存在严格断层 $L_{(15)} > L_{(16)}$ 时，原点附近微幅扰动 $\\pm\\Delta x$ 不会改变前 $15$ 名名单，Danskin 定理给出唯一的梯度点 $g$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '一旦出现并列 $L_{(15)} = L_{(16)}$：向一侧微扰激活情景 $\\#15$，对应梯度 $g_A$；向相反方向微扰激活情景 $\\#16$，对应梯度 $g_B$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '在断点处，连接 $g_A$ 与 $g_B$ 的整条凸包线段 $\\operatorname{conv}\\{g_A, g_B\\}$ 上的每一个点，都是 $\\partial f_{\\mathrm{CVaR}}(\\mathbf{0})$ 中的合法次梯度。'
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
    var g = ctx.createRadialGradient(0, 0, rx * 0.14, 0, 0, rx);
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

  function drawPill(ctx, cx, cy, w, h, borderColor) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = h * 0.5;
    ctx.save();
    ctx.fillStyle = 'rgba(8,13,24,0.96)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec34-03b-danskin-tie-subdiff'] = function (el) {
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

        // -------------------------------------------------------------------
        // Timeline State
        // Act 1 (0.00..0.34): Strict gap L_(15) > L_(16), wiggle ±Δx
        // Act 2 (0.34..0.68): Tie L_(15) = L_(16), nudge +Δx -> g_A, nudge -Δx -> g_B
        // Act 3 (0.68..1.01): Highlight convex hull segment conv{g_A, g_B}
        // -------------------------------------------------------------------
        var isTie = p >= 0.34;
        var pTieBlend = easeInOutCubic(seg(p, 0.33, 0.39));

        // Perturbation delta in [-1, +1]
        var deltaX = 0;
        if (p < 0.34) {
          deltaX = easeOutCubic(seg(p, 0.08, 0.14)) * Math.sin((p - 0.08) * Math.PI * 10);
        } else if (p < 0.68) {
          // 0.40..0.51 -> +1 (activates #15 -> g_A)
          // 0.53..0.64 -> -1 (activates #16 -> g_B)
          var nudgeA = easeInOutCubic(seg(p, 0.40, 0.46)) * (1 - easeInOutCubic(seg(p, 0.49, 0.53)));
          var nudgeB = easeInOutCubic(seg(p, 0.53, 0.59)) * (1 - easeInOutCubic(seg(p, 0.63, 0.67)));
          deltaX = nudgeA - nudgeB;
        } else {
          deltaX = 0;
        }

        // -------------------------------------------------------------------
        // LEFT PANEL: Boundary Scenarios #13..#18 around the Top-15 Cutoff
        // Region: x in [48, 355], y in [58, 360]
        // -------------------------------------------------------------------
        var baseY = 338;
        var barLeft = 64;
        var barW = 34;
        var barGap = 14;
        var maxH = 220; // loss = 0.080

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(barLeft - 14, baseY);
        ctx.lineTo(barLeft + 6 * (barW + barGap) + 4, baseY);
        ctx.stroke();

        // Scenario base losses (#13..#18)
        // Strict gap: #15 = 0.056, #16 = 0.041
        // Tie case:   #15 = 0.052, #16 = 0.052
        var loss15Base = lerp(0.056, 0.052, pTieBlend);
        var loss16Base = lerp(0.041, 0.052, pTieBlend);
        var losses = [
          0.066 + 0.0018 * deltaX,
          0.061 - 0.0015 * deltaX,
          loss15Base + (isTie ? 0.0065 * deltaX : 0.0022 * deltaX),
          loss16Base + (isTie ? -0.0065 * deltaX : -0.0018 * deltaX),
          0.035 + 0.0014 * deltaX,
          0.029 - 0.0012 * deltaX
        ];
        var labels = ['#13', '#14', '#15', '#16', '#17', '#18'];

        // Determine active tail membership for #15 and #16
        var active15 = !isTie || deltaX >= -0.05;
        var active16 = isTie && deltaX < -0.05;

        var y15 = 0;
        var y16 = 0;
        var x15 = 0;
        var x16 = 0;

        for (var bi = 0; bi < 6; bi++) {
          var bx = barLeft + bi * (barW + barGap);
          var bh = (losses[bi] / 0.080) * maxH;
          var by = baseY - bh;
          var inTail = bi < 2 || (bi === 2 && active15) || (bi === 3 && active16);

          if (bi === 2) { x15 = bx; y15 = by; }
          if (bi === 3) { x16 = bx; y16 = by; }

          if (bi === 2 && isTie) {
            ctx.fillStyle = inTail ? 'rgba(251,146,60,0.72)' : 'rgba(100,116,139,0.34)';
            ctx.strokeStyle = inTail ? C.orangeBright : 'rgba(148,163,184,0.45)';
          } else if (bi === 3 && isTie) {
            ctx.fillStyle = inTail ? 'rgba(167,139,250,0.72)' : 'rgba(100,116,139,0.34)';
            ctx.strokeStyle = inTail ? C.violetBright : 'rgba(148,163,184,0.45)';
          } else if (inTail) {
            ctx.fillStyle = 'rgba(251,113,133,0.58)';
            ctx.strokeStyle = C.crimsonBright;
          } else {
            ctx.fillStyle = 'rgba(100,116,139,0.34)';
            ctx.strokeStyle = 'rgba(148,163,184,0.42)';
          }

          ctx.lineWidth = 1.5;
          ctx.fillRect(bx, by, barW, bh);
          ctx.strokeRect(bx, by, barW, bh);

          drawMath(ctx, labels[bi], bx + barW * 0.5, baseY + 18, {
            size: 11.5, color: inTail ? C.ivory : C.muted, align: 'center', baseline: 'middle'
          });
        }

        // Gap or Tie indicator between #15 and #16
        if (!isTie) {
          drawArrow(ctx, x15 + barW + 7, y16, x15 + barW + 7, y15, C.goldBright, 1.8, 6, null);
          drawDarkHalo(ctx, 206, 84, 118, 18, 0.9);
          drawMath(ctx, '严格断层：$L_{(15)} > L_{(16)}$', 206, 84, {
            size: 13.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });
        } else {
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.4;
          setDashSafe(ctx, [4, 3]);
          var tieLineY = baseY - (0.052 / 0.080) * maxH;
          ctx.beginPath();
          ctx.moveTo(x15 - 8, tieLineY);
          ctx.lineTo(x16 + barW + 8, tieLineY);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawDarkHalo(ctx, 206, 84, 118, 18, 0.9);
          drawMath(ctx, '并列情形：$L_{(15)} = L_{(16)}$', 206, 84, {
            size: 13.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });
        }

        // Perturbation indicator under left chart
        var trackX = 112;
        var trackW = 188;
        var trackY = 382;
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(trackX, trackY);
        ctx.lineTo(trackX + trackW, trackY);
        ctx.stroke();
        var dotTrackX = trackX + trackW * 0.5 + deltaX * 72;
        drawGlowDot(ctx, dotTrackX, trackY, 4.2, C.goldBright, 0.55);
        drawMath(ctx, '扰动 $\\Delta x$', trackX + trackW * 0.5, trackY + 18, {
          size: 12, color: C.slate, align: 'center', baseline: 'middle'
        });

        // -------------------------------------------------------------------
        // RIGHT PANEL: 2D Gradient / Subdifferential Plane
        // Center at (565, 225)
        // -------------------------------------------------------------------
        var gx0 = 565;
        var gy0 = 230;

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var rg = -2; rg <= 2; rg++) {
          if (rg === 0) continue;
          ctx.beginPath();
          ctx.moveTo(gx0 + rg * 55, 64);
          ctx.lineTo(gx0 + rg * 55, 360);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(410, gy0 + rg * 55);
          ctx.lineTo(725, gy0 + rg * 55);
          ctx.stroke();
        }

        drawArrow(ctx, 415, gy0, 725, gy0, C.axis, 1.3, 6, null);
        drawArrow(ctx, gx0, 364, gx0, 62, C.axis, 1.3, 6, null);
        drawGlowDot(ctx, gx0, gy0, 3.0, C.ivory, 0.4);

        // Unique gradient dot g in Act 1
        var gUniqueX = gx0 + 78;
        var gUniqueY = gy0 - 54;

        // Tie endpoints g_A and g_B in Act 2 & Act 3
        var gAx = gx0 + 96;
        var gAy = gy0 - 82;
        var gBx = gx0 + 52;
        var gBy = gy0 + 46;

        if (!isTie) {
          var pG1 = easeOutCubic(seg(p, 0.06, 0.14));
          drawArrow(ctx, gx0, gy0, lerp(gx0, gUniqueX, pG1), lerp(gy0, gUniqueY, pG1), C.orange, 2.8, 9, null);
          drawGlowDot(ctx, lerp(gx0, gUniqueX, pG1), lerp(gy0, gUniqueY, pG1), 5.2, C.orangeBright, 0.72);
          drawDarkHalo(ctx, gUniqueX + 26, gUniqueY - 18, 48, 16, pG1);
          drawMath(ctx, '唯一梯度 $g$', gUniqueX + 26, gUniqueY - 18, {
            size: 13.5, color: C.orangeBright, align: 'center', baseline: 'middle'
          });

          var pPill1 = easeOutCubic(seg(p, 0.18, 0.25));
          if (pPill1 > 0.01) {
            ctx.save();
            ctx.globalAlpha = pPill1;
            drawPill(ctx, 565, 392, 224, 30, C.emeraldBright);
            drawMath(ctx, '前 $15$ 名锁死 $\\implies$ 单点梯度', 565, 392, {
              size: 12.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
        } else {
          // Act 2 & Act 3: g_A and g_B
          var pShowA = easeOutCubic(seg(p, 0.38, 0.44));
          var pShowB = easeOutCubic(seg(p, 0.52, 0.58));

          // Act 3: Convex hull segment conv{g_A, g_B}
          var pHull = easeInOutCubic(seg(p, 0.69, 0.80));
          if (pHull > 0.01) {
            var hx2 = lerp(gAx, gBx, pHull);
            var hy2 = lerp(gAy, gBy, pHull);

            ctx.save();
            ctx.strokeStyle = 'rgba(247,183,49,0.28)';
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(gAx, gAy);
            ctx.lineTo(hx2, hy2);
            ctx.stroke();

            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(gAx, gAy);
            ctx.lineTo(hx2, hy2);
            ctx.stroke();
            ctx.restore();
          }

          if (pShowA > 0.01) {
            var activeA = deltaX > 0.1;
            drawArrow(ctx, gx0, gy0, gAx, gAy, C.orange, activeA ? 3.0 : 1.6, 8, activeA ? null : [4, 3]);
            drawGlowDot(ctx, gAx, gAy, activeA ? 5.6 : 4.2, C.orangeBright, activeA ? 0.85 : 0.45);
            drawDarkHalo(ctx, gAx + 30, gAy - 14, 38, 14, pShowA);
            drawMath(ctx, '$g_A$', gAx + 24, gAy - 14, {
              size: 13.5, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
          }

          if (pShowB > 0.01) {
            var activeB = deltaX < -0.1;
            drawArrow(ctx, gx0, gy0, gBx, gBy, C.violet, activeB ? 3.0 : 1.6, 8, activeB ? null : [4, 3]);
            drawGlowDot(ctx, gBx, gBy, activeB ? 5.6 : 4.2, C.violetBright, activeB ? 0.85 : 0.45);
            drawDarkHalo(ctx, gBx + 30, gBy + 14, 38, 14, pShowB);
            drawMath(ctx, '$g_B$', gBx + 24, gBy + 14, {
              size: 13.5, color: C.violetBright, align: 'center', baseline: 'middle'
            });
          }

          // Sliding point on segment in Act 3
          if (p >= 0.78) {
            var slideT = 0.5 + 0.42 * Math.sin((p - 0.78) * Math.PI * 6.5);
            var sx = lerp(gAx, gBx, slideT);
            var sy = lerp(gAy, gBy, slideT);
            drawArrow(ctx, gx0, gy0, sx, sy, C.emeraldBright, 2.2, 7, null);
            drawGlowDot(ctx, sx, sy, 4.8, C.emeraldBright, 0.75);
          }

          if (pHull > 0.45) {
            ctx.save();
            ctx.globalAlpha = pHull;
            drawPill(ctx, 712, 206, 114, 26, C.goldBright);
            drawMath(ctx, 'conv$(g_A, g_B)$', 712, 206, {
              size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          var pPill3 = easeOutCubic(seg(p, 0.82, 0.89));
          if (pPill3 > 0.01) {
            ctx.save();
            ctx.globalAlpha = pPill3;
            drawPill(ctx, 565, 392, 260, 30, C.goldBright);
            drawMath(ctx, '线段上每一点 $\\in \\partial f_{\\mathrm{CVaR}}(0)$', 565, 392, {
              size: 12.4, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
