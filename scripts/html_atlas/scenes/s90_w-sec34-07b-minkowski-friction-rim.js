/**
 * Scene 90 (#w-sec34-07b-minkowski-friction-rim): 闵可夫斯基和与换手薄边
 * Section 3.4.7b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 半径 0.05 的金色 DRO 静摩擦圆盘
 *   - 以原点为中心的金色静摩擦圆盘 ||g||_2 <= 0.05。
 *
 * Act 2 (p = 0.34..0.68): 沿 (-0.8, +0.6) 放大边界与换手矩形薄边
 *   - 沿 (-0.8, +0.6) 方向放大圆盘边界，展示薄矩形换手边
 *     [-0.00115, +0.00115] × [-0.0012, +0.0012] 将门槛向外拓宽
 *     0.8×0.00115 + 0.6×0.0012 = 0.00164，使有效半径达到 0.05164。
 *
 * Act 3 (p = 0.68..1.01): 第 1 期与第 2 期折现圆盘对比
 *   - 对比第 1 期有效圆盘（0.05164）与第 2 期折现圆盘
 *     （0.80×0.05 = 0.04，叠加折现换手薄边 0.00131，合计 0.04131）。
 *
 * Registers: window.SCENE_STUDIO['w-sec34-07b-minkowski-friction-rim']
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
      text: '仅考虑分布鲁棒惩罚时，原点周围形成一个半径为 $\\rho = 0.05$ 的金色静摩擦圆盘 $\\|g\\|_2 \\le 0.05$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '沿 $(-0.8, +0.6)^\\top$ 方向放大边界：叠加薄矩形换手边 $[-0.00115, +0.00115] \\times [-0.0012, +0.0012]$ 后，门槛向外拓宽 $0.8\\times 0.00115 + 0.6\\times 0.0012 = 0.00164$，升至 $0.05164$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '对比第 1 期有效圆盘（$0.05164$）与第 2 期折现圆盘：主圆盘缩为 $0.80 \\times 0.05 = 0.04$，叠加折现换手薄边 $0.00131$，合计 $0.04131$。'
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

  root.SCENE_STUDIO['w-sec34-07b-minkowski-friction-rim'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Radius 0.05 Gold DRO Static-Friction Disk
        // ===================================================================
        var act1Out = 1 - easeInOutCubic(seg(p, 0.30, 0.345));
        if (act1Out > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1Out;

          var cx1 = 390;
          var cy1 = 220;
          var rDisk1 = 128;

          drawArrow(ctx, cx1 - 190, cy1, cx1 + 190, cy1, C.axis, 1.4, 7, null);
          drawArrow(ctx, cx1, cy1 + 170, cx1, cy1 - 170, C.axis, 1.4, 7, null);

          var pDisk = easeOutCubic(seg(p, 0.02, 0.14));
          var rCur = rDisk1 * pDisk;

          ctx.fillStyle = 'rgba(247,183,49,0.12)';
          ctx.beginPath();
          ctx.arc(cx1, cy1, rCur, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx1, cy1, rCur, 0, Math.PI * 2);
          ctx.stroke();

          // Radius arrow along (-0.8, +0.6)
          var pRad = easeOutCubic(seg(p, 0.14, 0.24));
          if (pRad > 0.01) {
            var rx = cx1 - 0.8 * rDisk1 * pRad;
            var ry = cy1 - 0.6 * rDisk1 * pRad;
            drawArrow(ctx, cx1, cy1, rx, ry, C.goldBright, 2.2, 8, null);
            drawGlowDot(ctx, rx, ry, 4.2, C.goldBright, 0.6);
            drawDarkHalo(ctx, (cx1 + rx) * 0.5 - 24, (cy1 + ry) * 0.5 - 20, 56, 14, act1Out * pRad);
            drawMath(ctx, '$\\rho = 0.05$', (cx1 + rx) * 0.5 - 24, (cy1 + ry) * 0.5 - 20, {
              size: 13.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });
          }

          drawGlowDot(ctx, cx1, cy1, 3.8, C.ivory, 0.5);
          drawMath(ctx, '$0$', cx1 + 12, cy1 + 14, {
            size: 12, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawDarkHalo(ctx, 390, 44, 150, 16, act1Out);
          drawMath(ctx, 'DRO 静摩擦圆盘：$\\|g\\|_2 \\le 0.05$', 390, 44, {
            size: 14.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Boundary Zoom Along (-0.8, +0.6) + Rim
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.385));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.64, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // Zoomed-in view of boundary tangent along u = (-0.8, +0.6)
          // Base arc passes through P0 = (340, 236) with outward normal (-0.8, -0.6 in canvas y-down)
          var p0x = 345;
          var p0y = 242;
          var nx = -0.8;
          var ny = -0.6; // canvas y is inverted (+0.6 math = -0.6 canvas)

          // Large radius arc representing zoomed-in 0.05 disk boundary
          var Rzoom = 620;
          var arcCx = p0x - nx * Rzoom;
          var arcCy = p0y - ny * Rzoom;
          var baseAngle = Math.atan2(ny, nx);

          // Disk interior fill
          ctx.fillStyle = 'rgba(247,183,49,0.10)';
          ctx.beginPath();
          ctx.arc(arcCx, arcCy, Rzoom, baseAngle - 0.34, baseAngle + 0.34);
          ctx.lineTo(arcCx, arcCy);
          ctx.closePath();
          ctx.fill();

          // Gold disk boundary arc (0.05000)
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(arcCx, arcCy, Rzoom, baseAngle - 0.30, baseAngle + 0.30);
          ctx.stroke();

          // Thin rectangular turnover rim [-0.00115, +0.00115] x [-0.0012, +0.0012]
          // Visualized at P0 (half-width 28, half-height 29)
          var pRect = easeOutCubic(seg(p, 0.39, 0.48));
          var rw = 28 * pRect;
          var rh = 29 * pRect;

          // Expanded outer boundary (0.05164)
          var dExpand = 39 * pRect; // 0.00164 scaled to zoom
          if (pRect > 0.01) {
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 2.2;
            setDashSafe(ctx, [6, 4]);
            ctx.beginPath();
            ctx.arc(arcCx, arcCy, Rzoom + dExpand, baseAngle - 0.28, baseAngle + 0.28);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Rectangle centered on P0
            ctx.fillStyle = 'rgba(52,211,153,0.22)';
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 1.6;
            ctx.fillRect(p0x - rw, p0y - rh, rw * 2, rh * 2);
            ctx.strokeRect(p0x - rw, p0y - rh, rw * 2, rh * 2);

            // Corner (-0.00115, +0.0012) in math = (-rw, -rh) in canvas
            var cornerX = p0x - rw;
            var cornerY = p0y - rh;
            drawGlowDot(ctx, cornerX, cornerY, 4.4, C.emeraldBright, 0.7);
            drawArrow(ctx, p0x, p0y, cornerX, cornerY, C.emeraldBright, 2.0, 7, null);
          }

          drawGlowDot(ctx, p0x, p0y, 4.0, C.goldBright, 0.6);

          // Labels
          drawDarkHalo(ctx, 520, 120, 175, 20, act2A);
          drawMath(ctx, '换手薄边：$[-0.00115, +0.00115] \\times [-0.0012, +0.0012]$', 520, 120, {
            size: 12.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          var pCalc = easeOutCubic(seg(p, 0.50, 0.58));
          if (pCalc > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pCalc;
            drawDarkHalo(ctx, 530, 210, 168, 22, act2A * pCalc);
            drawMath(ctx, '$0.8\\times 0.00115 + 0.6\\times 0.0012 = 0.00164$', 530, 210, {
              size: 13.0, color: C.ivory, align: 'center', baseline: 'middle'
            });

            drawPill(ctx, 530, 272, 246, 30, C.emeraldBright);
            drawMath(ctx, '有效门槛：$0.05 + 0.00164 = 0.05164$', 530, 272, {
              size: 12.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          drawDarkHalo(ctx, 185, 368, 118, 15, act2A);
          drawMath(ctx, '原圆盘边界 $0.05000$', 185, 368, {
            size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): Period 1 (0.05164) vs Period 2 (0.04131)
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var px1 = 225;
          var px2 = 555;
          var py = 216;
          var scaleR = 2400; // 0.05164 -> 123.9 px; 0.04131 -> 99.1 px

          // Period 1 Disk
          var r1Base = 0.05000 * scaleR;
          var r1Eff = 0.05164 * scaleR;

          ctx.fillStyle = 'rgba(247,183,49,0.12)';
          ctx.beginPath();
          ctx.arc(px1, py, r1Base, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.arc(px1, py, r1Base, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(px1, py, r1Eff, 0, Math.PI * 2);
          ctx.stroke();

          drawGlowDot(ctx, px1, py, 3.2, C.ivory, 0.45);
          drawArrow(ctx, px1, py, px1 - 0.8 * r1Eff, py - 0.6 * r1Eff, C.emeraldBright, 2.0, 7, null);

          drawDarkHalo(ctx, px1, 54, 96, 16, act3In);
          drawMath(ctx, '第 $1$ 期有效圆盘', px1, 54, {
            size: 14, color: C.ivory, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, px1, 366, 118, 16, act3In);
          drawMath(ctx, '$0.05 + 0.00164 = 0.05164$', px1, 366, {
            size: 12.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Period 2 Discounted Disk (0.80 * 0.05 = 0.04 + 0.00131 = 0.04131)
          var pShrink = easeInOutCubic(seg(p, 0.72, 0.84));
          var r2Base = lerp(0.05000, 0.04000, pShrink) * scaleR;
          var r2Eff = lerp(0.05164, 0.04131, pShrink) * scaleR;

          // Faint Period 1 ghost ring for comparison
          ctx.strokeStyle = 'rgba(148,163,184,0.25)';
          ctx.lineWidth = 1.2;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.arc(px2, py, r1Eff, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.fillStyle = 'rgba(96,165,250,0.14)';
          ctx.beginPath();
          ctx.arc(px2, py, r2Base, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = C.blue;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.arc(px2, py, r2Base, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(px2, py, r2Eff, 0, Math.PI * 2);
          ctx.stroke();

          drawGlowDot(ctx, px2, py, 3.2, C.ivory, 0.45);
          drawArrow(ctx, px2, py, px2 - 0.8 * r2Eff, py - 0.6 * r2Eff, C.blueBright, 2.0, 7, null);

          drawDarkHalo(ctx, px2, 54, 108, 16, act3In);
          drawMath(ctx, '第 $2$ 期折现圆盘（$\\times 0.80$）', px2, 54, {
            size: 14, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, px2, 366, 128, 16, act3In);
          drawMath(ctx, '$0.04 + 0.00131 = 0.04131$', px2, 366, {
            size: 12.6, color: C.blueBright, align: 'center', baseline: 'middle'
          });

          // Final opaque pill
          var pPill = easeOutCubic(seg(p, 0.84, 0.91));
          if (pPill > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pPill;
            drawPill(ctx, 390, 400, 316, 28, C.goldBright);
            drawMath(ctx, '静摩擦门槛随时间折现收缩：$0.05164 \\to 0.04131$', 390, 400, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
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
