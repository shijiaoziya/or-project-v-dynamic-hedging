/**
 * Scene 87 (#w-sec34-02b-unit-circle-race): 单位圆竞赛与门槛净收益
 * Section 3.4.2b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 单位圆上的单腿试探
 *   - 单位圆 ||u||_2 = 1，风险梯度 g = (+0.0576, -0.0432)^T。
 *   - 纯空期货 u = (-1, 0) 削减尾损 5.76%；纯买认沽 u = (0, +1) 削减 4.32%。
 *
 * Act 2 (p = 0.34..0.68): 旋转至最佳对冲方向 -g/||g||_2
 *   - 单位向量 u 沿单位圆旋转至 (-0.8, +0.6)，两项贡献叠加至峰值
 *     4.608% + 2.592% = 7.20% = ||g||_2。
 *
 * Act 3 (p = 0.68..1.01): 扣除 ρ = 5.00% 惩罚柱
 *   - 直接减去 ρ = 5.00% 惩罚柱：平静期 1.80% - 5.00% = -3.20%（保持零仓位），
 *     危机期 7.20% - 5.00% = +2.20%（激活对冲）。
 *
 * Registers: window.SCENE_STUDIO['w-sec34-02b-unit-circle-race']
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
      text: '在单位圆 $\\|u\\|_2 = 1$ 上比较各方向的尾损削减能力，梯度 $g = (+0.0576, -0.0432)^\\top$：纯做空期货 $u = (-1, 0)$ 可削减 $5.76\\%$，纯买入认沽 $u = (0, +1)$ 可削减 $4.32\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '让 $u$ 沿单位圆旋转至 $-g/\\|g\\|_2 = (-0.8, +0.6)^\\top$，期货贡献 $4.608\\%$ 与认沽贡献 $2.592\\%$ 同步叠加，在对齐瞬间达到峰值 $7.20\\% = \\|g\\|_2$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '直接扣除 $\\rho = 5.00\\%$ 惩罚柱：平静期净收益 $1.80\\% - 5.00\\% = -3.20\\%$，维持零仓位；危机期净收益 $7.20\\% - 5.00\\% = +2.20\\% > 0$，立即启动对冲。'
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
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.3);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.3, 0, Math.PI * 2);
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

  root.SCENE_STUDIO['w-sec34-02b-unit-circle-race'] = function (el) {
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
        // ACT 1 & ACT 2 (p = 0.00..0.68): Unit Circle & Rotation to -g/||g||_2
        // ===================================================================
        var act12Out = 1 - easeInOutCubic(seg(p, 0.64, 0.685));
        if (act12Out > 0.01) {
          ctx.save();
          ctx.globalAlpha = act12Out;

          var cx = 220;
          var cy = 224;
          var R = 114;

          // Subtle grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gi = -1; gi <= 1; gi++) {
            if (gi === 0) continue;
            ctx.beginPath();
            ctx.moveTo(cx + gi * R * 0.5, cy - R - 28);
            ctx.lineTo(cx + gi * R * 0.5, cy + R + 28);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - R - 28, cy - gi * R * 0.5);
            ctx.lineTo(cx + R + 28, cy - gi * R * 0.5);
            ctx.stroke();
          }

          // Axes
          drawArrow(ctx, cx - R - 34, cy, cx + R + 34, cy, C.axis, 1.4, 7, null);
          drawArrow(ctx, cx, cy + R + 34, cx, cy - R - 34, C.axis, 1.4, 7, null);

          drawDarkHalo(ctx, cx + R + 50, cy, 34, 14, act12Out);
          drawMath(ctx, '$u_{\\text{fut}}$', cx + R + 50, cy, {
            size: 12.5, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, cx, cy - R - 46, 36, 14, act12Out);
          drawMath(ctx, '$u_{\\text{put}}$', cx, cy - R - 46, {
            size: 12.5, color: C.slate, align: 'center', baseline: 'middle'
          });

          // Unit circle ||u||_2 = 1
          var pCircle = easeOutCubic(seg(p, 0.01, 0.08));
          ctx.strokeStyle = 'rgba(148,163,184,0.52)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(cx, cy, R, 0, Math.PI * 2 * pCircle);
          ctx.stroke();

          // Gradient g = (+0.0576, -0.0432) -> unit direction (+0.8, -0.6) in Q-IV
          var pGrad = easeOutCubic(seg(p, 0.04, 0.11));
          if (pGrad > 0.01) {
            var gx = cx + 0.8 * R * 0.78 * pGrad;
            var gy = cy + 0.6 * R * 0.78 * pGrad;
            drawArrow(ctx, cx, cy, gx, gy, C.orange, 2.6, 9, null);
            drawGlowDot(ctx, gx, gy, 3.8, C.orangeBright, 0.55);
            drawDarkHalo(ctx, gx + 40, gy + 16, 48, 14, act12Out * pGrad);
            drawMath(ctx, '$g$', gx + 20, gy + 12, {
              size: 13.5, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
          }

          // Act 1: Pure futures u = (-1, 0) & Pure put u = (0, +1)
          var pAct1Fade = 1 - easeInOutCubic(seg(p, 0.34, 0.40));
          var pFut = easeOutCubic(seg(p, 0.08, 0.16));
          var pPut = easeOutCubic(seg(p, 0.16, 0.24));

          if (pFut > 0.01) {
            ctx.save();
            ctx.globalAlpha = act12Out * lerp(0.32, 1.0, pAct1Fade);
            var fx = cx - R * pFut;
            drawArrow(ctx, cx, cy, fx, cy, C.blue, 2.8, 9, null);
            drawGlowDot(ctx, fx, cy, 4.2, C.blueBright, 0.6);
            drawDarkHalo(ctx, cx - R - 26, cy + 20, 46, 14, act12Out);
            drawMath(ctx, '$(-1, 0)$', cx - R - 26, cy + 20, {
              size: 12, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          if (pPut > 0.01) {
            ctx.save();
            ctx.globalAlpha = act12Out * lerp(0.32, 1.0, pAct1Fade);
            var py = cy - R * pPut;
            drawArrow(ctx, cx, cy, cx, py, C.violet, 2.8, 9, null);
            drawGlowDot(ctx, cx, py, 4.2, C.violetBright, 0.6);
            drawDarkHalo(ctx, cx + 38, cy - R - 14, 42, 14, act12Out);
            drawMath(ctx, '$(0, +1)$', cx + 38, cy - R - 14, {
              size: 12, color: C.violetBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Act 2: Rotating vector u along unit circle from (-1, 0) to (-0.8, +0.6)
          // Angle in standard (u_fut, u_put): (-1, 0) is pi, (-0.8, +0.6) is pi - atan2(0.6, 0.8) = 2.4981 rad
          var rotIn = easeOutCubic(seg(p, 0.34, 0.39));
          var rotT = easeInOutCubic(seg(p, 0.39, 0.56));
          var thetaOpt = Math.atan2(0.6, -0.8); // ~2.4981 rad
          var thetaCur = lerp(Math.PI, thetaOpt, rotT);
          var uFut = Math.cos(thetaCur);
          var uPut = Math.sin(thetaCur);
          var redFut = 0.0576 * (-uFut);
          var redPut = 0.0432 * uPut;
          var redTot = redFut + redPut;

          if (rotIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = act12Out * rotIn;

            // Sweep arc from (-1, 0) to current angle
            ctx.strokeStyle = 'rgba(52,211,153,0.45)';
            ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.arc(cx, cy, R, Math.PI, -thetaCur, true);
            ctx.stroke();

            var ux = cx + uFut * R;
            var uy = cy - uPut * R;

            // Projection dashed lines
            ctx.strokeStyle = 'rgba(52,211,153,0.35)';
            ctx.lineWidth = 1.1;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(ux, uy);
            ctx.lineTo(ux, cy);
            ctx.moveTo(ux, uy);
            ctx.lineTo(cx, uy);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawArrow(ctx, cx, cy, ux, uy, C.emerald, 3.2, 10, null);
            drawGlowDot(ctx, ux, uy, 4.8, C.emeraldBright, 0.72);

            drawDarkHalo(ctx, ux - 36, uy - 20, 68, 16, act12Out * rotIn);
            drawMath(
              ctx,
              '$u = (' + uFut.toFixed(2) + ', +' + uPut.toFixed(2) + ')^\\top$',
              ux - 36,
              uy - 20,
              { size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle' }
            );
            ctx.restore();
          }

          drawGlowDot(ctx, cx, cy, 3.4, C.ivory, 0.45);

          // Right Panel: Act 1 bars vs Act 2 live stacked bar
          var barBaseY = 344;
          var barMaxH = 225; // corresponds to 8.0%
          var maxPct = 0.080;
          var rxLeft = 420;
          var rxRight = 735;

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(rxLeft, barBaseY - barMaxH - 12);
          ctx.lineTo(rxLeft, barBaseY);
          ctx.lineTo(rxRight, barBaseY);
          ctx.stroke();

          // Grid lines at 2%, 4%, 6%, 7.2%
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gPct = 0.02; gPct <= 0.07; gPct += 0.02) {
            var gyPct = barBaseY - (gPct / maxPct) * barMaxH;
            ctx.beginPath();
            ctx.moveTo(rxLeft, gyPct);
            ctx.lineTo(rxRight, gyPct);
            ctx.stroke();
          }

          if (p < 0.36) {
            // Act 1 Bars: Pure Futures (5.76%) vs Pure Put (4.32%)
            var bA1 = 1 - easeInOutCubic(seg(p, 0.32, 0.36));
            ctx.save();
            ctx.globalAlpha = act12Out * bA1;

            var hFutOnly = (0.0576 / maxPct) * barMaxH * pFut;
            var hPutOnly = (0.0432 / maxPct) * barMaxH * pPut;
            var bw1 = 72;
            var xB1 = 470;
            var xB2 = 602;

            ctx.fillStyle = 'rgba(96,165,250,0.52)';
            ctx.fillRect(xB1, barBaseY - hFutOnly, bw1, hFutOnly);
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(xB1, barBaseY - hFutOnly, bw1, hFutOnly);

            ctx.fillStyle = 'rgba(167,139,250,0.52)';
            ctx.fillRect(xB2, barBaseY - hPutOnly, bw1, hPutOnly);
            ctx.strokeStyle = C.violetBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(xB2, barBaseY - hPutOnly, bw1, hPutOnly);

            if (pFut > 0.4) {
              drawDarkHalo(ctx, xB1 + bw1 * 0.5, barBaseY - hFutOnly - 16, 44, 14, act12Out * bA1);
              drawMath(ctx, '$5.76\\%$', xB1 + bw1 * 0.5, barBaseY - hFutOnly - 16, {
                size: 13.5, color: C.blueBright, align: 'center', baseline: 'middle'
              });
              drawMath(ctx, '纯空期货', xB1 + bw1 * 0.5, barBaseY + 20, {
                size: 12.8, color: C.text, align: 'center', baseline: 'middle'
              });
            }
            if (pPut > 0.4) {
              drawDarkHalo(ctx, xB2 + bw1 * 0.5, barBaseY - hPutOnly - 16, 44, 14, act12Out * bA1);
              drawMath(ctx, '$4.32\\%$', xB2 + bw1 * 0.5, barBaseY - hPutOnly - 16, {
                size: 13.5, color: C.violetBright, align: 'center', baseline: 'middle'
              });
              drawMath(ctx, '纯买认沽', xB2 + bw1 * 0.5, barBaseY + 20, {
                size: 12.8, color: C.text, align: 'center', baseline: 'middle'
              });
            }

            drawDarkHalo(ctx, 575, 58, 130, 18, act12Out * bA1);
            drawMath(ctx, '单腿方向尾损削减', 575, 58, {
              size: 14, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          } else {
            // Act 2 Stacked Live Bar: Futures part + Put part -> 7.20% = ||g||_2
            var bA2 = easeOutCubic(seg(p, 0.35, 0.40));
            ctx.save();
            ctx.globalAlpha = act12Out * bA2;

            var hF = (redFut / maxPct) * barMaxH;
            var hP = (redPut / maxPct) * barMaxH;
            var hT = hF + hP;
            var bxS = 528;
            var bwS = 96;

            // Peak reference dashed line at 7.20%
            var yPeak = barBaseY - (0.072 / maxPct) * barMaxH;
            ctx.strokeStyle = 'rgba(247,183,49,0.48)';
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [5, 4]);
            ctx.beginPath();
            ctx.moveTo(rxLeft, yPeak);
            ctx.lineTo(rxRight, yPeak);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawMath(ctx, '$\\|g\\|_2 = 7.20\\%$', rxRight - 4, yPeak - 14, {
              size: 12, color: C.goldBright, align: 'right', baseline: 'middle'
            });

            // Futures segment (blue)
            ctx.fillStyle = 'rgba(96,165,250,0.58)';
            ctx.fillRect(bxS, barBaseY - hF, bwS, hF);
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 1.4;
            ctx.strokeRect(bxS, barBaseY - hF, bwS, hF);

            // Put segment (violet) stacked on top
            if (hP > 1) {
              ctx.fillStyle = 'rgba(167,139,250,0.58)';
              ctx.fillRect(bxS, barBaseY - hT, bwS, hP);
              ctx.strokeStyle = C.violetBright;
              ctx.lineWidth = 1.4;
              ctx.strokeRect(bxS, barBaseY - hT, bwS, hP);
            }

            // Component labels
            if (hF > 22) {
              drawMath(ctx, (redFut * 100).toFixed(3) + '\\%', bxS + bwS * 0.5, barBaseY - hF * 0.5, {
                size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
              });
            }
            if (hP > 18) {
              drawMath(ctx, '+' + (redPut * 100).toFixed(3) + '\\%', bxS + bwS * 0.5, barBaseY - hF - hP * 0.5, {
                size: 11.8, color: C.ivory, align: 'center', baseline: 'middle'
              });
            }

            drawDarkHalo(ctx, bxS + bwS * 0.5, barBaseY - hT - 20, 68, 16, act12Out * bA2);
            drawMath(
              ctx,
              '$' + (redTot * 100).toFixed(2) + '\\%$',
              bxS + bwS * 0.5,
              barBaseY - hT - 20,
              { size: 15, color: rotT > 0.96 ? C.emeraldBright : C.ivory, align: 'center', baseline: 'middle' }
            );

            drawDarkHalo(ctx, 576, 54, 152, 18, act12Out * bA2);
            drawMath(ctx, '对齐 $-g/\\|g\\|_2$：叠加达到峰值', 576, 54, {
              size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });

            if (rotT > 0.92) {
              var pillA = easeOutCubic(seg(rotT, 0.92, 1.0));
              ctx.save();
              ctx.globalAlpha = act12Out * bA2 * pillA;
              drawPill(ctx, 576, 386, 260, 30, C.emeraldBright);
              drawMath(ctx, '$4.608\\% + 2.592\\% = 7.20\\% = \\|g\\|_2$', 576, 386, {
                size: 12.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): Subtracting rho = 5.00% Penalty Bar
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var zeroY = 264;
          var pxLeft = 90;
          var pxRight = 690;
          var pxPerPct = 24.5; // 7.20% -> 176.4 px; -3.20% -> 78.4 px below zeroY

          // Zero baseline
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pxLeft, zeroY);
          ctx.lineTo(pxRight, zeroY);
          ctx.stroke();

          drawMath(ctx, '$0\\%$', pxLeft - 14, zeroY, {
            size: 12, color: C.slate, align: 'right', baseline: 'middle'
          });

          // Subtle horizontal grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var gLevels = [-0.04, 0.02, 0.05, 0.072];
          for (var li = 0; li < gLevels.length; li++) {
            var ly = zeroY - gLevels[li] * 100 * pxPerPct;
            ctx.beginPath();
            ctx.moveTo(pxLeft, ly);
            ctx.lineTo(pxRight, ly);
            ctx.stroke();
          }

          var pBars = easeOutCubic(seg(p, 0.70, 0.77));
          var pSub = easeInOutCubic(seg(p, 0.79, 0.89));
          var barW = 76;

          // Left group: Calm period (1.80% - 5.00% = -3.20%)
          var calmGrossX = 180;
          var calmPenX = 272;
          var calmGrossH = 1.80 * pxPerPct * pBars;
          var calmPenH = 5.00 * pxPerPct * pBars;

          ctx.fillStyle = 'rgba(96,165,250,0.48)';
          ctx.fillRect(calmGrossX, zeroY - calmGrossH, barW, calmGrossH);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(calmGrossX, zeroY - calmGrossH, barW, calmGrossH);

          // Penalty bar (gold)
          ctx.fillStyle = 'rgba(247,183,49,0.28)';
          ctx.fillRect(calmPenX, zeroY - calmPenH, barW, calmPenH);
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.5;
          setDashSafe(ctx, [4, 3]);
          ctx.strokeRect(calmPenX, zeroY - calmPenH, barW, calmPenH);
          setDashSafe(ctx, []);

          // Net calm bar (-3.20%) sliding below zeroY
          if (pSub > 0.01) {
            var calmNetH = 3.20 * pxPerPct * pSub;
            ctx.fillStyle = 'rgba(251,113,133,0.42)';
            ctx.fillRect(calmGrossX + 46, zeroY, barW, calmNetH);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(calmGrossX + 46, zeroY, barW, calmNetH);

            drawDarkHalo(ctx, calmGrossX + 46 + barW * 0.5, zeroY + calmNetH + 16, 48, 14, act3In * pSub);
            drawMath(ctx, '$-3.20\\%$', calmGrossX + 46 + barW * 0.5, zeroY + calmNetH + 16, {
              size: 13.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }

          drawMath(ctx, '$1.80\\%$', calmGrossX + barW * 0.5, zeroY - calmGrossH - 14, {
            size: 12.5, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$-5.00\\%$', calmPenX + barW * 0.5, zeroY - calmPenH - 14, {
            size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Right group: Crisis period (7.20% - 5.00% = +2.20%)
          var criGrossX = 442;
          var criPenX = 534;
          var criGrossH = 7.20 * pxPerPct * pBars;
          var criPenH = 5.00 * pxPerPct * pBars;

          var criGrad = ctx.createLinearGradient(0, zeroY - criGrossH, 0, zeroY);
          criGrad.addColorStop(0, C.emerald);
          criGrad.addColorStop(1, 'rgba(52,211,153,0.28)');
          ctx.fillStyle = criGrad;
          ctx.fillRect(criGrossX, zeroY - criGrossH, barW, criGrossH);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(criGrossX, zeroY - criGrossH, barW, criGrossH);

          ctx.fillStyle = 'rgba(247,183,49,0.28)';
          ctx.fillRect(criPenX, zeroY - criPenH, barW, criPenH);
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.5;
          setDashSafe(ctx, [4, 3]);
          ctx.strokeRect(criPenX, zeroY - criPenH, barW, criPenH);
          setDashSafe(ctx, []);

          // Net crisis surplus (+2.20%) above zeroY
          if (pSub > 0.01) {
            var criNetH = 2.20 * pxPerPct * pSub;
            ctx.fillStyle = 'rgba(52,211,153,0.68)';
            ctx.fillRect(criGrossX + 46, zeroY - criNetH, barW, criNetH);
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 2.0;
            ctx.strokeRect(criGrossX + 46, zeroY - criNetH, barW, criNetH);

            drawDarkHalo(ctx, criGrossX + 46 + barW * 0.5, zeroY - criNetH - 16, 48, 14, act3In * pSub);
            drawMath(ctx, '$+2.20\\%$', criGrossX + 46 + barW * 0.5, zeroY - criNetH - 16, {
              size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }

          drawMath(ctx, '$7.20\\%$', criGrossX + barW * 0.5, zeroY - criGrossH - 14, {
            size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$-5.00\\%$', criPenX + barW * 0.5, zeroY - criPenH - 14, {
            size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Top header
          drawDarkHalo(ctx, 390, 44, 175, 16, act3In);
          drawMath(ctx, '直接扣除惩罚柱 $\\rho = 5.00\\%$', 390, 44, {
            size: 14.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Final opaque decision pills drawn AFTER all bars/curves
          var pDec = easeOutCubic(seg(p, 0.87, 0.94));
          if (pDec > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pDec;

            drawPill(ctx, 264, 386, 206, 30, C.blueBright);
            drawMath(ctx, '平静期 $-3.20\\%$：保持零仓位', 264, 386, {
              size: 12.4, color: C.blueBright, align: 'center', baseline: 'middle'
            });

            drawPill(ctx, 526, 386, 206, 30, C.emeraldBright);
            drawMath(ctx, '危机期 $+2.20\\%$：激活对冲', 526, 386, {
              size: 12.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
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
