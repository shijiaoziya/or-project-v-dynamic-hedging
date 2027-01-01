/**
 * Scene 95 (#w-sec41-01-mtm-timeline): 每日三步零前视时钟
 * Section 4.1.1 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 14:57 准收盘估值与换月判定
 *   - 14:57 节点采集准收盘价 P_t^{14:57}，检查是否触发换月集合 t ∈ R。
 *   - 若 t ∈ R，有效前日仓位重置为 x_{t-1}^{eff} = 0；否则沿用 x_{t-1}。
 *
 * Act 2 (p = 0.34..0.68): 14:57–15:00 求解、迟滞门控与尾盘成交
 *   - 三分钟执行窗口内依次完成：SOCP 凸优化求解 x_t^* → 迟滞门控检验 ||x_t^* - x_{t-1}^{eff}||_2 → 尾盘撮合锁定 x_t^{exec}。
 *
 * Act 3 (p = 0.68..1.00): 15:00+ 收盘官方结算与严格因果屏障
 *   - 15:00 收盘线形成不可逆因果屏障（严禁盘后调仓）。
 *   - 依据官方收盘价结算 R_t^{gross} → 扣除 C_t^{roll} + C_t^{rebal} → R_t^{net} → V_t。
 *
 * Registers: window.SCENE_STUDIO['w-sec41-01-mtm-timeline']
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
      text: '第一步（14:57）：采集准收盘价格并核查换月日历。若当日属于换月日 $t \\in R$，则强制重置有效前日仓位 $x_{t-1}^{eff} = 0$；常规日则沿用 $x_{t-1}^{eff} = x_{t-1}$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '第二步（14:57–15:00）：在三分钟尾盘窗口内求解 SOCP 得到目标仓位 $x_t^*$，经迟滞门控过滤微小扰动后，于收盘前完成撮合锁定执行仓位 $x_t^{exec}$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '第三步（15:00+）：跨越收盘因果屏障后严禁任何交易修改，按官方收盘价依次结算毛收益 $R_t^{gross}$、扣除换月与调仓成本 $C_t^{roll} + C_t^{rebal}$，更新净收益 $R_t^{net}$ 与账户净值 $V_t$。'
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

  function drawClockIcon(ctx, cx, cy, r, hourDeg, minDeg, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Hour hand
    var hr = (hourDeg - 90) * Math.PI / 180;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hr) * r * 0.48, cy + Math.sin(hr) * r * 0.48);
    ctx.stroke();

    // Minute hand
    var mr = (minDeg - 90) * Math.PI / 180;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(mr) * r * 0.72, cy + Math.sin(mr) * r * 0.72);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec41-01-mtm-timeline'] = function (el) {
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

        // Subtle atmospheric glow
        var bgGrad = ctx.createRadialGradient(390, 210, 25, 390, 210, 450);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Persistent main timeline backbone
        var lineY = 216;
        var xStart = 88;
        var xNode1 = 165;  // 14:57
        var xNode2 = 385;  // 14:57-15:00
        var xBarrier = 505; // 15:00 causality line
        var xNode3 = 615;  // 15:00+
        var xEnd = 716;

        // Subtle grid lines behind timeline
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gy = 96; gy <= 336; gy += 60) {
          ctx.beginPath();
          ctx.moveTo(48, gy);
          ctx.lineTo(732, gy);
          ctx.stroke();
        }

        // Base timeline axis
        var axisGrow = easeOutCubic(seg(p, 0.00, 0.08));
        var axisCurEnd = lerp(xStart, xEnd, axisGrow);
        drawArrow(ctx, xStart, lineY, axisCurEnd, lineY, C.axis, 2.0, 8, null);

        // Active pulse along timeline according to current act
        var activeX = xNode1;
        if (p < 0.34) {
          activeX = lerp(xStart, xNode1 + 40, easeOutCubic(seg(p, 0.02, 0.20)));
        } else if (p < 0.68) {
          activeX = lerp(xNode1 + 40, xNode2 + 80, easeInOutCubic(seg(p, 0.34, 0.56)));
        } else {
          activeX = lerp(xNode2 + 80, xEnd - 18, easeInOutCubic(seg(p, 0.68, 0.90)));
        }

        // Highlighted causal progress segment
        if (activeX > xStart + 4) {
          var progGrad = ctx.createLinearGradient(xStart, lineY, activeX, lineY);
          progGrad.addColorStop(0, C.blue);
          progGrad.addColorStop(0.5, C.gold);
          progGrad.addColorStop(1, C.emerald);
          ctx.strokeStyle = progGrad;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(xStart, lineY);
          ctx.lineTo(activeX, lineY);
          ctx.stroke();
        }

        // Three station nodes on timeline
        var n1A = easeOutCubic(seg(p, 0.02, 0.09));
        var n2A = easeOutCubic(seg(p, 0.33, 0.41));
        var n3A = easeOutCubic(seg(p, 0.67, 0.75));

        // Node 1: 14:57
        drawGlowDot(ctx, xNode1, lineY, 6.5 * n1A, C.blueBright, 0.55 * n1A);
        drawDarkHalo(ctx, xNode1, lineY + 26, 56, 14, n1A);
        drawMath(ctx, '$14:57$', xNode1, lineY + 26, {
          size: 13.5, color: C.blueBright, align: 'center', baseline: 'middle'
        });

        // Node 2: 14:57-15:00
        if (n2A > 0.01) {
          drawGlowDot(ctx, xNode2, lineY, 6.5 * n2A, C.goldBright, 0.55 * n2A);
          drawDarkHalo(ctx, xNode2, lineY + 26, 72, 14, n2A);
          drawMath(ctx, '$14:57$–$15:00$', xNode2, lineY + 26, {
            size: 13.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });
        }

        // Node 3: 15:00+
        if (n3A > 0.01) {
          drawGlowDot(ctx, xNode3, lineY, 6.5 * n3A, C.emeraldBright, 0.55 * n3A);
          drawDarkHalo(ctx, xNode3, lineY + 26, 58, 14, n3A);
          drawMath(ctx, '$15:00+$', xNode3, lineY + 26, {
            size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
        }

        // ===================================================================
        // ACT 1 (p = 0.00..0.34): 14:57 Quasi-Close MTM & Rollover Reset
        // ===================================================================
        var act1In = easeOutCubic(seg(p, 0.02, 0.09));
        var act1Dim = lerp(1.0, 0.30, easeInOutCubic(seg(p, 0.32, 0.38)));
        var act1A = act1In * act1Dim;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          // Clock icon above 14:57
          drawClockIcon(ctx, xNode1, 146, 20, 74, 342, C.blueBright, act1A);
          drawDarkHalo(ctx, xNode1, 108, 92, 16, act1A);
          drawMath(ctx, '准收盘估值 $P_t^{14:57}$', xNode1, 108, {
            size: 13.5, color: C.ivory, align: 'center', baseline: 'middle'
          });

          // Branching rollover check below 14:57
          var brProg = easeOutCubic(seg(p, 0.11, 0.22));
          if (brProg > 0.01) {
            var yBranchTop = 278;
            var yBranchBot = 336;
            // Branch to normal day
            drawArrow(ctx, xNode1, lineY + 38, xNode1 - 58 * brProg, yBranchTop, C.slate, 1.6, 6, [4, 3]);
            // Branch to rollover day t in R
            drawArrow(ctx, xNode1, lineY + 38, xNode1 + 52 * brProg, yBranchBot, C.crimsonBright, 2.0, 7, null);

            if (brProg > 0.5) {
              var lblA = seg(brProg, 0.5, 1.0);
              drawDarkHalo(ctx, 104, 294, 72, 14, act1A * lblA);
              drawMath(ctx, '$t \\notin R: x_{t-1}^{eff} = x_{t-1}$', 104, 294, {
                size: 11.8, color: C.slate, align: 'center', baseline: 'middle'
              });

              drawDarkHalo(ctx, 224, 354, 108, 16, act1A * lblA);
              drawMath(ctx, '$t \\in R \\implies x_{t-1}^{eff} = 0$', 224, 354, {
                size: 13.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
              });
            }
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): 14:57-15:00 SOCP + Hysteresis + Execution
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.34, 0.42));
        var act2Dim = lerp(1.0, 0.32, easeInOutCubic(seg(p, 0.66, 0.72)));
        var act2A = act2In * act2Dim;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // Execution window arc above Node 2
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 2.0;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.arc(xNode2, lineY, 54, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Three sub-steps stacked cleanly above Node 2
          var s1 = easeOutCubic(seg(p, 0.38, 0.46));
          var s2 = easeOutCubic(seg(p, 0.46, 0.54));
          var s3 = easeOutCubic(seg(p, 0.54, 0.62));

          if (s1 > 0.01) {
            drawDarkHalo(ctx, xNode2, 86, 118, 15, act2A * s1);
            drawMath(ctx, '1. SOCP 求解目标仓位 $x_t^*$', xNode2, 86, {
              size: 13.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
          }
          if (s2 > 0.01) {
            drawArrow(ctx, xNode2, 102, xNode2, 116, C.gold, 1.5, 5, null);
            drawDarkHalo(ctx, xNode2, 130, 128, 15, act2A * s2);
            drawMath(ctx, '2. 迟滞门控 $\\|x_t^* - x_{t-1}^{eff}\\|_2 > \\delta_t$', xNode2, 130, {
              size: 12.6, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
          }
          if (s3 > 0.01) {
            drawArrow(ctx, xNode2, 146, xNode2, 160, C.emerald, 1.5, 5, null);
            drawDarkHalo(ctx, xNode2, 174, 110, 15, act2A * s3);
            drawMath(ctx, '3. 尾盘撮合锁定 $x_t^{exec}$', xNode2, 174, {
              size: 13.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }

          // Hysteresis gate mini-gauge below Node 2
          var gProg = easeOutCubic(seg(p, 0.47, 0.58));
          if (gProg > 0.01) {
            var gx0 = 315;
            var gx1 = 455;
            var gy0 = 286;
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(gx0, gy0);
            ctx.lineTo(gx1, gy0);
            ctx.stroke();

            // Threshold tick
            var threshX = gx0 + 78;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(threshX, gy0 - 8);
            ctx.lineTo(threshX, gy0 + 8);
            ctx.stroke();

            var sliderX = lerp(gx0 + 18, gx1 - 18, gProg);
            drawGlowDot(ctx, sliderX, gy0, 4.5, sliderX > threshX ? C.emeraldBright : C.slate, 0.6);

            drawDarkHalo(ctx, xNode2, 314, 106, 14, act2A * gProg);
            drawMath(ctx, '门控阈值 $\\delta_t$：过滤无效微调', xNode2, 314, {
              size: 11.8, color: C.text, align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.00): 15:00+ Causality Barrier & Settlement
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.68, 0.76));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          // Vertical strict causality barrier at 15:00
          var barTop = lerp(lineY, 72, act3In);
          var barBot = lerp(lineY, 344, act3In);
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.4;
          setDashSafe(ctx, [6, 4]);
          ctx.beginPath();
          ctx.moveTo(xBarrier, barTop);
          ctx.lineTo(xBarrier, barBot);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawDarkHalo(ctx, xBarrier, 54, 114, 15, act3In);
          drawMath(ctx, '15:00 因果屏障（禁改仓位）', xBarrier, 54, {
            size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          // Settlement cascade to the right of barrier
          var c1 = easeOutCubic(seg(p, 0.73, 0.80));
          var c2 = easeOutCubic(seg(p, 0.79, 0.86));
          var c3 = easeOutCubic(seg(p, 0.85, 0.92));

          if (c1 > 0.01) {
            drawDarkHalo(ctx, xNode3 + 22, 106, 108, 16, act3In * c1);
            drawMath(ctx, '官方收盘结算：$R_t^{gross}$', xNode3 + 22, 106, {
              size: 13.4, color: C.ivory, align: 'center', baseline: 'middle'
            });
          }
          if (c2 > 0.01) {
            drawArrow(ctx, xNode3 + 22, 122, xNode3 + 22, 140, C.orangeBright, 1.8, 6, null);
            drawDarkHalo(ctx, xNode3 + 22, 156, 118, 16, act3In * c2);
            drawMath(ctx, '扣除成本：$C_t^{roll} + C_t^{rebal}$', xNode3 + 22, 156, {
              size: 13.0, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
          }
          if (c3 > 0.01) {
            drawArrow(ctx, xNode3 + 22, 260, xNode3 + 22, 282, C.emeraldBright, 1.8, 6, null);
            drawDarkHalo(ctx, xNode3 + 22, 300, 116, 16, act3In * c3);
            drawMath(ctx, '$R_t^{net} \\to V_t = V_{t-1}(1 + R_t^{net})$', xNode3 + 22, 300, {
              size: 13.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }

          // Animated one-way particle verifying strict forward causality
          var partT = ((p - 0.68) / 0.32) % 1;
          var px = lerp(xNode1, xEnd - 24, partT);
          drawGlowDot(ctx, px, lineY, 4.2, C.ivory, 0.75);

          ctx.restore();
        }

        // ===================================================================
        // Opaque Status Pill (drawn AFTER curves, zero overlap)
        // ===================================================================
        var pillText = '14:57 准收盘估值 · 零未来信息';
        var pillColor = C.blueBright;
        if (p >= 0.34 && p < 0.68) {
          pillText = '14:57–15:00 求解与尾盘成交 · 严格因果';
          pillColor = C.goldBright;
        } else if (p >= 0.68) {
          pillText = '15:00+ 官方收盘结算 · 严禁盘后调仓';
          pillColor = C.emeraldBright;
        }
        drawPill(ctx, 390, 394, 340, 30, pillColor, 0.96);
        drawMath(ctx, pillText, 390, 394, {
          size: 12.8, color: pillColor, align: 'center', baseline: 'middle'
        });

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
