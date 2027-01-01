/**
 * Scene 103 (#w-sec52-03b-dsr-multiple-testing): 多重检验偏差与 DSR 紧缩夏普门槛
 * Section 5.2.3b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Trials N grow (1 -> 10 -> 50 -> 100), pure-noise E[max SR] climbs
 * Act 2 (p = 0.34..0.68): Skewness gamma_3 < 0 & kurtosis gamma_4 > 3 widen SR variance band
 * Act 3 (p = 0.68..1.01): Observed SR vs deflated benchmark SR_0 -> DSR in [0, 1] (> 0.50 gate)
 *
 * Registers: window.SCENE_STUDIO['w-sec52-03b-dsr-multiple-testing']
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
      text: '多重检验偏差：随着回测尝试次数 $N$ 从 $1 \\to 10 \\to 50 \\to 100$ 攀升，纯零均值噪声下的期望最大夏普 $E[\\max \\mathrm{SR}]$ 持续上扬，单看表面夏普极易把运气误当能力。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '非正态尾部修正：负偏度 $\\gamma_{3} < 0$ 与高峰度 $\\gamma_{4} > 3$ 会显著拉宽夏普估计方差带 $\\hat{\\sigma}(\\widehat{\\mathrm{SR}})$，放大估计不确定性。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '紧缩夏普比率 $\\mathrm{DSR} \\in [0, 1]$ 将观测夏普与紧缩基准 $\\mathrm{SR}_{0}$ 对决：当 $\\mathrm{DSR} > 0.50$ 门限才通过显著性检验（本文策略显著越过门槛）。'
    }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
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

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    var r = radius || 6;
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
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.48;
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.5);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen) {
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
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.7, y2 - uy * hl * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Smooth approximation for E[max SR] under N independent noise trials (annualized scale ~ 0.25 * sqrt(2 ln N))
  function expectedMaxSR(n) {
    if (n <= 1) return 0.0;
    return 0.28 * Math.sqrt(2 * Math.log(n));
  }

  function normalPdf(x, mu, sigma) {
    var z = (x - mu) / sigma;
    return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  }

  root.SCENE_STUDIO['w-sec52-03b-dsr-multiple-testing'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Pure-Noise E[max SR] vs Trials N
        // ===================================================================
        var act1A = easeOutCubic(seg(p, 0.00, 0.06)) * (1 - easeInOutCubic(seg(p, 0.30, 0.35)));
        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var x0 = 96;
          var x1 = 710;
          var y0 = 64;
          var y1 = 368;

          function toX1(nVal) {
            return x0 + ((nVal - 1) / 99) * (x1 - x0);
          }
          function toY1(srVal) {
            return y1 - (srVal / 1.0) * (y1 - y0);
          }

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yG = [0.25, 0.50, 0.75];
          for (var gi = 0; gi < yG.length; gi++) {
            var gy = toY1(yG[gi]);
            ctx.beginPath();
            ctx.moveTo(x0, gy);
            ctx.lineTo(x1, gy);
            ctx.stroke();
            drawMath(ctx, '$' + yG[gi].toFixed(2) + '$', x0 - 24, gy, {
              size: 11, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          drawArrow(ctx, x0 - 8, y1, x1 + 14, y1, C.axis, 1.5, 7);
          drawArrow(ctx, x0, y1 + 8, x0, y0 - 12, C.axis, 1.5, 7);

          drawMath(ctx, '尝试次数 $N$', x1 - 40, y1 + 30, {
            size: 12.5, color: C.text, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$E[\\max \\mathrm{SR}]$', x0 + 18, y0 - 18, {
            size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Curve trace
          var drawT = easeOutCubic(seg(p, 0.03, 0.22));
          var steps = 120;
          var maxS = Math.floor(steps * drawT);
          if (maxS >= 2) {
            ctx.strokeStyle = 'rgba(251,146,60,0.28)';
            ctx.lineWidth = 6.5;
            ctx.beginPath();
            for (var s = 0; s <= maxS; s++) {
              var nv = 1 + (s / steps) * 99;
              var px = toX1(nv);
              var py = toY1(expectedMaxSR(nv));
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            ctx.strokeStyle = C.orangeBright;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            for (var s2 = 0; s2 <= maxS; s2++) {
              var nv2 = 1 + (s2 / steps) * 99;
              var px2 = toX1(nv2);
              var py2 = toY1(expectedMaxSR(nv2));
              if (s2 === 0) ctx.moveTo(px2, py2);
              else ctx.lineTo(px2, py2);
            }
            ctx.stroke();
          }

          // Milestones N = 1, 10, 50, 100
          var marks = [1, 10, 50, 100];
          for (var mi = 0; mi < marks.length; mi++) {
            var mN = marks[mi];
            var mT = (mN - 1) / 99;
            if (drawT >= mT - 0.02) {
              var mx = toX1(mN);
              var mSr = expectedMaxSR(mN);
              var my = toY1(mSr);
              drawGlowDot(ctx, mx, my, 4.5, C.goldBright, 0.65);
              drawMath(ctx, '$N=' + mN + '$', mx, y1 + 16, {
                size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
              });
              if (mN > 1) {
                drawMath(ctx, '$' + mSr.toFixed(2) + '$', mx, my - 16, {
                  size: 11.5, color: C.goldBright, align: 'center', baseline: 'middle'
                });
              }
            }
          }

          // Pill badge drawn after curve
          var p1Badge = easeOutCubic(seg(p, 0.14, 0.24));
          if (p1Badge > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * p1Badge;
            drawPill(ctx, 250, 28, 300, 44, C.pillBg, 'rgba(251,146,60,0.65)', 7);
            drawMath(ctx, '纯噪声选优：$N=100 \\implies E[\\max \\mathrm{SR}] \\approx 0.85$', 400, 50, {
              size: 12.5, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Skewness gamma_3 < 0 & Kurtosis gamma_4 > 3
        // ===================================================================
        var act2A = easeOutCubic(seg(p, 0.335, 0.40)) * (1 - easeInOutCubic(seg(p, 0.64, 0.69)));
        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var x02 = 82;
          var x12 = 700;
          var baseY2 = 358;
          var peakH2 = 240;
          var mu = 0.60;
          var sigNorm = 0.14;
          var sigFat = 0.25;
          var srMin2 = -0.15;
          var srMax2 = 1.35;

          function toX2(v) {
            return x02 + ((v - srMin2) / (srMax2 - srMin2)) * (x12 - x02);
          }

          drawArrow(ctx, x02 - 10, baseY2, x12 + 12, baseY2, C.axis, 1.5, 7);

          var maxPdfNorm = normalPdf(mu, mu, sigNorm);

          // Narrow Normal curve (gamma_3 = 0, gamma_4 = 3)
          var cNormA = easeOutCubic(seg(p, 0.36, 0.46));
          if (cNormA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * cNormA;
            ctx.beginPath();
            ctx.moveTo(toX2(srMin2), baseY2);
            for (var k = 0; k <= 120; k++) {
              var xv = srMin2 + (k / 120) * (srMax2 - srMin2);
              var yv = baseY2 - (normalPdf(xv, mu, sigNorm) / maxPdfNorm) * peakH2;
              ctx.lineTo(toX2(xv), yv);
            }
            ctx.lineTo(toX2(srMax2), baseY2);
            ctx.closePath();
            ctx.fillStyle = 'rgba(96,165,250,0.12)';
            ctx.fill();

            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            for (var k2 = 0; k2 <= 120; k2++) {
              var xv2 = srMin2 + (k2 / 120) * (srMax2 - srMin2);
              var yv2 = baseY2 - (normalPdf(xv2, mu, sigNorm) / maxPdfNorm) * peakH2;
              if (k2 === 0) ctx.moveTo(toX2(xv2), yv2);
              else ctx.lineTo(toX2(xv2), yv2);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Widened Fat-Tail & Skewed curve (gamma_3 < 0, gamma_4 > 3)
          var cFatA = easeOutCubic(seg(p, 0.45, 0.56));
          if (cFatA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * cFatA;
            ctx.beginPath();
            ctx.moveTo(toX2(srMin2), baseY2);
            for (var m = 0; m <= 120; m++) {
              var xf = srMin2 + (m / 120) * (srMax2 - srMin2);
              var yf = baseY2 - (normalPdf(xf, mu, sigFat) / maxPdfNorm) * peakH2;
              ctx.lineTo(toX2(xf), yf);
            }
            ctx.lineTo(toX2(srMax2), baseY2);
            ctx.closePath();
            ctx.fillStyle = 'rgba(251,113,133,0.15)';
            ctx.fill();

            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            for (var m2 = 0; m2 <= 120; m2++) {
              var xf2 = srMin2 + (m2 / 120) * (srMax2 - srMin2);
              var yf2 = baseY2 - (normalPdf(xf2, mu, sigFat) / maxPdfNorm) * peakH2;
              if (m2 === 0) ctx.moveTo(toX2(xf2), yf2);
              else ctx.lineTo(toX2(xf2), yf2);
            }
            ctx.stroke();

            // Variance widening arrows
            drawArrow(ctx, toX2(mu - sigNorm), baseY2 - 58, toX2(mu - sigFat), baseY2 - 58, C.crimsonBright, 1.8, 7);
            drawArrow(ctx, toX2(mu + sigNorm), baseY2 - 58, toX2(mu + sigFat), baseY2 - 58, C.crimsonBright, 1.8, 7);
            ctx.restore();
          }

          drawMath(ctx, '$\\hat{SR}$', x12 - 20, baseY2 + 22, {
            size: 12.5, color: C.text, align: 'center', baseline: 'middle'
          });

          // Pills after curves
          drawPill(ctx, 48, 30, 266, 54, C.pillBg, 'rgba(96,165,250,0.55)', 7);
          drawMath(ctx, '正态基准：$\\gamma_{3}=0,\\; \\gamma_{4}=3$', 181, 46, {
            size: 12.5, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '估计方差带较窄', 181, 68, {
            size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
          });

          if (cFatA > 0.25) {
            ctx.save();
            ctx.globalAlpha = act2A * cFatA;
            drawPill(ctx, 456, 30, 286, 58, C.pillBg, 'rgba(251,113,133,0.72)', 7);
            drawMath(ctx, '尖峰左偏：$\\gamma_{3}<0,\\; \\gamma_{4}>3$', 599, 47, {
              size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$\\hat{\\sigma}(\\hat{SR})$ 方差带显著拉宽', 599, 70, {
              size: 11.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): DSR vs SR_0 Benchmark & > 0.50 Gate
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.675, 0.74));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          var barY0 = 330;
          var barMaxH = 220;
          var srTop = 1.05;

          // Left: SR_0 vs Observed SR comparison
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(64, barY0);
          ctx.lineTo(380, barY0);
          ctx.stroke();

          var gBench = easeOutCubic(seg(p, 0.70, 0.79));
          var gObs = easeOutCubic(seg(p, 0.74, 0.84));
          var sr0Val = 0.45;
          var srObsVal = 0.8867;
          var hBench = (sr0Val / srTop) * barMaxH * gBench;
          var hObs = (srObsVal / srTop) * barMaxH * gObs;

          // SR_0 bar
          ctx.fillStyle = 'rgba(251,146,60,0.45)';
          ctx.fillRect(112, barY0 - hBench, 72, hBench);
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(112, barY0 - hBench, 72, hBench);

          // Observed SR bar
          var obsGrad = ctx.createLinearGradient(0, barY0 - hObs, 0, barY0);
          obsGrad.addColorStop(0, C.emerald);
          obsGrad.addColorStop(1, 'rgba(52,211,153,0.28)');
          ctx.fillStyle = obsGrad;
          ctx.fillRect(246, barY0 - hObs, 72, hObs);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(246, barY0 - hObs, 72, hObs);

          // Dashed SR_0 threshold across
          if (gBench > 0.4) {
            setDashSafe(ctx, [5, 4]);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(80, barY0 - hBench);
            ctx.lineTo(364, barY0 - hBench);
            ctx.stroke();
            setDashSafe(ctx, []);
          }

          drawMath(ctx, '$\\mathrm{SR}_{0}$ 门槛', 148, barY0 + 20, {
            size: 12, color: C.orangeBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '实证 $\\hat{SR}$', 282, barY0 + 20, {
            size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          if (gBench > 0.5) {
            drawMath(ctx, '$0.45$', 148, barY0 - hBench - 14, {
              size: 12.5, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
          }
          if (gObs > 0.5) {
            drawMath(ctx, '$0.8867$', 282, barY0 - hObs - 14, {
              size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }

          // Right: DSR [0, 1] Meter & 0.50 Gate
          var gaugeX = 436;
          var gaugeW = 294;
          var gaugeY = 236;
          var gaugeH = 26;

          ctx.fillStyle = 'rgba(15,23,42,0.85)';
          ctx.fillRect(gaugeX, gaugeY, gaugeW, gaugeH);
          ctx.strokeStyle = 'rgba(148,163,184,0.35)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(gaugeX, gaugeY, gaugeW, gaugeH);

          var dsrProg = easeOutCubic(seg(p, 0.78, 0.90));
          var dsrVal = 0.89;
          var fillW = gaugeW * dsrVal * dsrProg;
          var dGrad = ctx.createLinearGradient(gaugeX, 0, gaugeX + gaugeW, 0);
          dGrad.addColorStop(0, C.crimson);
          dGrad.addColorStop(0.5, C.gold);
          dGrad.addColorStop(1, C.emerald);
          ctx.fillStyle = dGrad;
          ctx.fillRect(gaugeX, gaugeY, fillW, gaugeH);

          // 0.50 gate line
          var gateX = gaugeX + gaugeW * 0.50;
          setDashSafe(ctx, [4, 3]);
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(gateX, gaugeY - 14);
          ctx.lineTo(gateX, gaugeY + gaugeH + 14);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawMath(ctx, '$0$', gaugeX, gaugeY + gaugeH + 22, {
            size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$0.50$ 门限', gateX, gaugeY - 26, {
            size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$1.00$', gaugeX + gaugeW, gaugeY + gaugeH + 22, {
            size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
          });

          // Final DSR pills (drawn last with opaque dark fill)
          drawPill(ctx, 436, 56, 294, 72, C.pillBg, 'rgba(96,165,250,0.58)', 8);
          drawMath(ctx, '$\\mathrm{DSR} = \\Phi\\!\\left(\\frac{\\hat{SR} - \\mathrm{SR}_{0}}{\\hat{\\sigma}(\\hat{SR})}\\right) \\in [0, 1]$', 583, 92, {
            size: 13.5, color: C.ivory, align: 'center', baseline: 'middle'
          });

          if (dsrProg > 0.6) {
            ctx.save();
            ctx.globalAlpha = act3A * clamp01((dsrProg - 0.6) * 2.5);
            drawPill(ctx, 456, 304, 254, 48, C.pillBg, 'rgba(52,211,153,0.75)', 7);
            drawMath(ctx, '$\\mathrm{DSR} = 0.89 > 0.50$（显著通过）', 583, 328, {
              size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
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
