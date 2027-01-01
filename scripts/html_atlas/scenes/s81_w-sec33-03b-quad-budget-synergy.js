/**
 * Scene 81 (#w-sec33-03b-quad-budget-synergy): 二次预算协同攻击与共线极值
 * Section 3.3.3b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 纯期货攻击
 *   - 二次预算圆 δ_fut^2 + δ_put^2 <= 0.05^2；对仓位 x = (-0.40, +0.30) 施加
 *     纯期货攻击 δ = (-0.05, 0)，产生损失 +0.0200。
 *
 * Act 2 (p = 0.34..0.68): 圆弧滑动与预算解锁
 *   - δ 沿半径 0.05 的圆弧从 (-0.05, 0) 滑向 (-0.04, +0.03)，高亮
 *     Δδ_fut = 0.01 通过 0.05^2 - 0.04^2 = 0.03^2 解锁 Δδ_put = 0.03（3 倍空间）。
 *
 * Act 3 (p = 0.68..1.01): 共线堆叠分解
 *   - 损失分解柱状图由 0.0200 跃升至 0.0160 + 0.0090 = 0.0250，达到共线极值 δ* || x_k。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-03b-quad-budget-synergy']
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
    gold: '#f7b731',
    goldBright: '#fde68a',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    text: '#e2e8f0',
    muted: '#94a3b8',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在二次不确定集 $\\delta_{\\text{fut}}^2 + \\delta_{\\text{put}}^2 \\le 0.05^2$ 中，若只对仓位 $x = (-0.40, +0.30)$ 施加纯期货打击 $\\delta = (-0.05, 0)$，仅产生损失 $+0.0200$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '将 $\\delta$ 沿半径 $0.05$ 的圆弧滑向 $(-0.04, +0.03)$：期货端仅退让 $\\Delta\\delta_{\\text{fut}} = 0.01$，由勾股定理 $0.05^2 - 0.04^2 = 0.03^2$ 立即在认沽端解锁了 $3$ 倍的攻击幅度 $\\Delta\\delta_{\\text{put}} = 0.03$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '当 $\\delta^*$ 与仓位向量 $x_k$ 完全共线时，期货损失 $0.0160$ 与认沽损失 $0.0090$ 同向叠加，总损失跃升至柯西-施瓦茨极值 $0.0250$。'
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen, dash) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 2) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.46;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.2;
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

  root.SCENE_STUDIO['w-sec33-03b-quad-budget-synergy'] = function (el) {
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
        // Left Circle Geometry (Quadratic budget R = 0.05 -> 136px)
        // =====================================================================
        var cx = 236;
        var cy = 232;
        var R = 136;

        // Subtle axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - R - 34, cy);
        ctx.lineTo(cx + R + 34, cy);
        ctx.moveTo(cx, cy - R - 34);
        ctx.lineTo(cx, cy + R + 34);
        ctx.stroke();

        drawM(ctx, '\\delta_{\\text{fut}}', cx + R + 22, cy - 14, {
          size: 12,
          color: C.muted,
          align: 'center'
        });
        drawM(ctx, '\\delta_{\\text{put}}', cx + 18, cy - R - 20, {
          size: 12,
          color: C.muted,
          align: 'left'
        });

        // Budget circle
        ctx.save();
        ctx.fillStyle = 'rgba(247,183,49,0.06)';
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawM(ctx, '\\delta_{\\text{fut}}^2 + \\delta_{\\text{put}}^2 \\le 0.05^2', cx, cy + R + 24, {
          size: 13,
          color: C.goldBright,
          align: 'center',
          halo: true
        });

        // Reference position ray x = (-0.40, +0.30) along direction (-0.8, +0.6)
        drawArrow(ctx, cx, cy, cx - R * 1.15 * 0.8, cy - R * 1.15 * 0.6, 'rgba(34,211,238,0.45)', 1.8, 7, [5, 4]);
        drawM(ctx, 'x = (-0.40, +0.30)', cx - R * 0.92 - 12, cy - R * 0.72 - 10, {
          size: 12,
          color: C.cyanBright,
          align: 'center',
          halo: true
        });

        // Slide progress along circle from (-0.05, 0) [angle PI] to (-0.04, +0.03) [angle PI - atan2(0.03, 0.04)]
        var slideT = easeInOutCubic(seg(p, 0.36, 0.56));
        var targetAng = Math.atan2(0.03, -0.04); // ~ 2.498 rad (in 2nd quadrant: y up means sin > 0)
        var curAng = lerp(Math.PI, targetAng, slideT);
        var df = 0.05 * Math.cos(curAng); // negative: -0.05 -> -0.04
        var dp = 0.05 * Math.sin(curAng); // positive: 0 -> +0.03
        var px = cx + (df / 0.05) * R;
        var py = cy - (dp / 0.05) * R;

        // Arc trail from (-0.05, 0) to current angle
        if (slideT > 0.01) {
          ctx.save();
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 4.0;
          ctx.beginPath();
          ctx.arc(cx, cy, R, Math.PI, Math.PI + (Math.PI - curAng), false);
          ctx.stroke();
          ctx.restore();
        }

        // Right-triangle projections when sliding
        if (slideT > 0.05) {
          ctx.save();
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px, cy);
          ctx.lineTo(px, py);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Highlight Δδ_fut = 0.01 on x-axis from -0.05 to px
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 4.0;
          ctx.beginPath();
          ctx.moveTo(cx - R, cy);
          ctx.lineTo(px, cy);
          ctx.stroke();
          ctx.restore();

          if (slideT > 0.65) {
            var lblA = seg(slideT, 0.65, 1.0);
            drawM(ctx, '\\Delta\\delta_{\\text{fut}} = 0.01', cx - R * 0.88, cy + 18, {
              size: 11,
              color: C.crimsonBright,
              align: 'center',
              halo: true,
              alpha: lblA
            });
            drawM(ctx, '\\Delta\\delta_{\\text{put}} = 0.03', px - 42, (cy + py) * 0.5, {
              size: 12,
              color: C.emeraldBright,
              align: 'right',
              halo: true,
              alpha: lblA
            });
          }
        }

        // Vector δ
        drawArrow(ctx, cx, cy, px, py, C.orangeBright, 2.8, 9);
        drawGlowDot(ctx, px, py, 5.5, C.orangeBright, 0.55);

        // =====================================================================
        // Right Panel: Act 1/2 Readout + Act 3 Stacked Loss Comparison
        // =====================================================================
        var futLoss = (-0.40) * df;
        var putLoss = (0.30) * dp;
        var totLoss = futLoss + putLoss;

        var a12 = 1 - easeInOutCubic(seg(p, 0.67, 0.72));
        if (a12 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a12;

          drawM(ctx, '\\delta = (' + df.toFixed(2) + ',\\; +' + dp.toFixed(2) + ')', 575, 96, {
            size: 16,
            color: C.orangeBright,
            align: 'center',
            halo: true
          });

          if (slideT < 0.25) {
            drawM(ctx, '\\text{损失 } = (-0.40)(-0.05) = +0.0200', 575, 150, {
              size: 14,
              color: C.text,
              align: 'center',
              halo: true
            });
            drawPill(ctx, 456, 200, 238, 38, C.gold, '纯期货打击仅触及损失 +0.0200', C.goldBright, 12);
          } else {
            drawM(ctx, '0.05^2 - 0.04^2 = 0.03^2', 575, 148, {
              size: 17,
              color: C.emeraldBright,
              align: 'center',
              halo: true
            });
            drawM(ctx, '\\text{总损失 } = ' + futLoss.toFixed(4) + ' + ' + putLoss.toFixed(4) + ' = ' + totLoss.toFixed(4), 575, 196, {
              size: 14,
              color: C.text,
              align: 'center',
              halo: true
            });
            drawPill(ctx, 452, 244, 246, 38, C.emerald, '让出 0.01 期货额度 → 解锁 0.03 认沽', C.emeraldBright, 12);
          }

          ctx.restore();
        }

        // Act 3: Stacked Loss Decomposition Bar
        var a3 = easeOutCubic(seg(p, 0.68, 0.75));
        if (a3 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a3;

          var bBase = 318;
          var bMaxH = 210; // 0.026
          var bar1X = 486;
          var bar2X = 612;
          var barW = 58;

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(454, bBase);
          ctx.lineTo(712, bBase);
          ctx.stroke();

          // Bar 1: Pure futures 0.0200
          var h1 = (0.0200 / 0.026) * bMaxH;
          ctx.fillStyle = 'rgba(247,183,49,0.55)';
          ctx.fillRect(bar1X, bBase - h1, barW, h1);
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bar1X, bBase - h1, barW, h1);

          drawM(ctx, '0.0200', bar1X + barW * 0.5, bBase - h1 - 14, {
            size: 13,
            color: C.goldBright,
            align: 'center',
            halo: true
          });
          drawM(ctx, '\\text{纯期货}', bar1X + barW * 0.5, bBase + 16, {
            size: 12,
            color: C.muted,
            align: 'center'
          });

          // Bar 2: Collinear stacked 0.0160 + 0.0090 = 0.0250
          var grow2 = easeOutCubic(seg(p, 0.72, 0.85));
          var hFut = (0.0160 / 0.026) * bMaxH * grow2;
          var hPut = (0.0090 / 0.026) * bMaxH * grow2;

          ctx.fillStyle = 'rgba(251,146,60,0.68)';
          ctx.fillRect(bar2X, bBase - hFut, barW, hFut);
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bar2X, bBase - hFut, barW, hFut);

          ctx.fillStyle = 'rgba(52,211,153,0.75)';
          ctx.fillRect(bar2X, bBase - hFut - hPut, barW, hPut);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bar2X, bBase - hFut - hPut, barW, hPut);

          if (grow2 > 0.5) {
            drawM(ctx, '0.0160', bar2X + barW * 0.5, bBase - hFut * 0.5, { size: 11, color: C.text, align: 'center' });
            drawM(ctx, '0.0090', bar2X + barW * 0.5, bBase - hFut - hPut * 0.5, { size: 11, color: C.bg, align: 'center' });
          }

          drawM(ctx, '0.0250', bar2X + barW * 0.5, bBase - hFut - hPut - 14, {
            size: 14,
            color: C.emeraldBright,
            align: 'center',
            halo: true
          });
          drawM(ctx, '\\delta^* \\parallel x_k', bar2X + barW * 0.5, bBase + 16, {
            size: 12,
            color: C.emeraldBright,
            align: 'center'
          });

          drawPill(ctx, 444, 354, 286, 38, C.emerald, '共线极值：0.0160 + 0.0090 = 0.0250 (+25%)', C.emeraldBright, 12);

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
