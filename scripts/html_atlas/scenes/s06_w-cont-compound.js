/**
 * Scene 06 Studio (#w-cont-compound) — 连续复利的极限
 * Continuous geometric morphing: n = 1 -> 2 -> 4 -> 8 -> 16 -> 64 -> 252 -> ∞ (e^{0.04τ}),
 * miniature zooming caliper at τ = 1.0 highlighting the 0.000004 gap,
 * and two-arc multiplicative translation (τ_1 = 0.4年, τ_2 = 0.6年).
 *
 * Registers: window.SCENE_STUDIO['w-cont-compound']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    panel: 'rgba(8,13,24,0.96)',
    border: 'rgba(148,163,184,0.18)',
    spot: '#f7b731',
    fut: '#38bdf8',
    put: '#a78bfa',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8',
    dim: '#64748b',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.35)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(hexA, hexB, t) {
    var u = clamp01(t);
    var a = parseInt(hexA.slice(1), 16);
    var b = parseInt(hexB.slice(1), 16);
    var r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, u));
    var g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, u));
    var bl = Math.round(lerp(a & 255, b & 255, u));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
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

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
      return;
    }
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 12) + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    ctx.restore();
  }

  // Continuous step function at time tau in [0, 1] for integer n
  function stepVal(n, r, tau) {
    if (tau >= 1.0) return Math.pow(1 + r / n, n);
    var k = Math.min(n - 1, Math.max(0, Math.floor(tau * n)));
    return Math.pow(1 + r / n, k);
  }

  root.SCENE_STUDIO['w-cont-compound'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: 360, cy: 200, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 200, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '衍生品定价广泛采用连续复利简化跨期折现。在年利率 $r=4\\%$ 下不断加密计息频率，本息和 $(1+r/n)^n$ 从年复利 $1.040000$、季复利 $1.040604$ 向指数曲线单调收敛。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '按交易日复利（$n=252$）算得 $1.040807$，与连续复利极限 $e^{r\\tau}=1.040811$ 仅相差 $0.000004$，在放大镜下两条曲线的终点几乎完全重合。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '连续复利满足跨期可乘性 $e^{r\\tau_1}\\cdot e^{r\\tau_2}=e^{r(\\tau_1+\\tau_2)}$，将 $\\tau_1=0.4$ 年与 $\\tau_2=0.6$ 年两段期限首尾衔接，即可保持严格的时间一致性。'
      }
    ];

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var sIdx = 0; sIdx < SUBTITLES.length; sIdx++) {
            if (p >= SUBTITLES[sIdx].p0 && p < SUBTITLES[sIdx].p1) {
              subText = SUBTITLES[sIdx].text;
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

        var r = 0.04;
        var pL = 70;
        var pR = 200;
        var pT = 40;
        var pB = 62;
        var pw = WORLD_W - pL - pR;
        var ph = WORLD_H - pT - pB;
        var vMin = 1.000;
        var vMax = 1.045;

        function mapX(tau) {
          return pL + tau * pw;
        }

        function mapY(v) {
          return pT + ph - ((v - vMin) / (vMax - vMin)) * ph;
        }

        // ---------------------------------------------------------------------
        // Axes & Gridlines (ALWAYS visible from t = 0)
        // ---------------------------------------------------------------------
        var yTicks = [1.00, 1.01, 1.02, 1.03, 1.04, 1.045];
        ctx.save();
        for (var yi = 0; yi < yTicks.length; yi++) {
          var yv = yTicks[yi];
          var gy = mapY(yv);
          ctx.strokeStyle = yv === 1.00 ? C.axis : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pL, gy);
          ctx.lineTo(pL + pw, gy);
          ctx.stroke();

          var yLbl = yv === 1.045 ? '1.045' : yv.toFixed(2);
          drawMathSafe(ctx, yLbl, pL - 8, gy, {
            size: 10.5,
            color: C.muted,
            align: 'right',
            baseline: 'middle'
          });
        }

        var xTicks = [0, 0.25, 0.50, 0.75, 1.0];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var xv = xTicks[xi];
          var gx = mapX(xv);
          ctx.strokeStyle = xv === 0 ? C.axis : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx, pT);
          ctx.lineTo(gx, pT + ph);
          ctx.stroke();

          ctx.strokeStyle = C.axis;
          ctx.beginPath();
          ctx.moveTo(gx, pT + ph);
          ctx.lineTo(gx, pT + ph + 4);
          ctx.stroke();

          drawMathSafe(ctx, xv === 0 ? '0' : (xv === 1 ? '1.0' : xv.toFixed(2)), gx, pT + ph + 15, {
            size: 10.5,
            color: C.muted,
            align: 'center',
            baseline: 'middle'
          });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pL, pT);
        ctx.lineTo(pL, pT + ph);
        ctx.lineTo(pL + pw, pT + ph);
        ctx.stroke();
        ctx.restore();

        drawMathSafe(ctx, '\\text{本息和}', pL + 4, pT - 15, {
          size: 11,
          color: C.muted,
          align: 'left',
          baseline: 'middle'
        });
        drawMathSafe(ctx, '\\tau \\in [0, 1\\text{ 年}]', pL + pw * 0.5, pT + ph + 35, {
          size: 11,
          color: C.muted,
          align: 'center',
          baseline: 'middle'
        });

        // Faint dashed n=1 reference once subdivision starts
        if (p >= 0.06) {
          ctx.save();
          ctx.strokeStyle = 'rgba(148,163,184,0.18)';
          ctx.lineWidth = 1.0;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(mapX(0), mapY(1.0));
          ctx.lineTo(mapX(1.0), mapY(1.0));
          ctx.lineTo(mapX(1.0), mapY(1.04));
          ctx.stroke();
          ctx.restore();
        }

        // Subtle continuous limit guide curve e^{0.04τ} (ghost target before melting into solid gold)
        if (p >= 0.03 && p < 0.56) {
          var ghostA = easeOutCubic(seg(p, 0.03, 0.10)) * (1 - seg(p, 0.48, 0.56));
          if (ghostA > 0.01) {
            ctx.save();
            ctx.globalAlpha = ghostA * 0.42;
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            for (var gi = 0; gi <= 80; gi++) {
              var gTau = gi / 80;
              var gxG = mapX(gTau);
              var gyG = mapY(Math.exp(r * gTau));
              if (gi === 0) ctx.moveTo(gxG, gyG);
              else ctx.lineTo(gxG, gyG);
            }
            ctx.stroke();
            ctx.restore();
          }
        }

        // ---------------------------------------------------------------------
        // Continuous Geometric Morphing:
        // n = 1 -> 2 -> 4 -> 8 -> 16 -> 64 -> 252 -> ∞ (e^{0.04τ})
        // ---------------------------------------------------------------------
        var sweepMax = 1.0;
        var nA = 1;
        var nB = 1;
        var morphU = 0;
        var meltToExp = 0;
        var curCol = C.muted;
        var curWidth = 2.0;
        var curNLabel = 'n=1';

        if (p < 0.05) {
          sweepMax = easeOutCubic(seg(p, 0.00, 0.05));
          nA = 1; nB = 1; morphU = 0;
          curCol = C.muted;
          curNLabel = 'n=1';
        } else if (p < 0.10) {
          nA = 1; nB = 2;
          morphU = easeInOutCubic(seg(p, 0.05, 0.10));
          curCol = lerpColor(C.muted, C.put, morphU);
          curNLabel = morphU < 0.95 ? 'n=1 \\to 2' : 'n=2';
        } else if (p < 0.16) {
          nA = 2; nB = 4;
          morphU = easeInOutCubic(seg(p, 0.10, 0.16));
          curCol = C.put;
          curNLabel = morphU < 0.95 ? 'n=2 \\to 4' : 'n=4';
        } else if (p < 0.21) {
          // Settle cleanly at exact n=4 (1.040604) across p=0.18
          nA = 4; nB = 4; morphU = 1.0;
          curCol = C.put;
          curNLabel = 'n=4';
        } else if (p < 0.27) {
          nA = 4; nB = 8;
          morphU = easeInOutCubic(seg(p, 0.21, 0.27));
          curCol = lerpColor(C.put, C.fut, morphU);
          curNLabel = morphU < 0.95 ? 'n=4 \\to 8' : 'n=8';
        } else if (p < 0.32) {
          nA = 8; nB = 16;
          morphU = easeInOutCubic(seg(p, 0.27, 0.32));
          curCol = C.fut;
          curNLabel = morphU < 0.95 ? 'n=8 \\to 16' : 'n=16';
        } else if (p < 0.38) {
          nA = 16; nB = 64;
          morphU = easeInOutCubic(seg(p, 0.32, 0.38));
          curCol = lerpColor(C.fut, C.text, morphU);
          curNLabel = morphU < 0.95 ? 'n=16 \\to 64' : 'n=64';
        } else if (p < 0.46) {
          nA = 64; nB = 252;
          morphU = easeInOutCubic(seg(p, 0.38, 0.46));
          curCol = C.text;
          curWidth = 1.7;
          curNLabel = morphU < 0.95 ? 'n=64 \\to 252' : 'n=252';
        } else {
          nA = 252; nB = 252; morphU = 1.0;
          meltToExp = easeInOutCubic(seg(p, 0.46, 0.56));
          curCol = lerpColor(C.text, C.spot, meltToExp);
          curWidth = lerp(1.7, 2.8, meltToExp);
          curNLabel = meltToExp < 0.95 ? 'n=252 \\to \\infty' : 'e^{0.04\\tau}';
        }

        var curveAlpha = p < 0.68 ? 0.96 : lerp(0.96, 0.42, easeInOutCubic(seg(p, 0.68, 0.76)));

        // Pre-sample dense curve points along τ ∈ [0, sweepMax]
        var totalSamples = 504;
        var maxSample = Math.max(1, Math.floor(totalSamples * sweepMax));
        var sampleXs = new Array(maxSample + 1);
        var sampleYs = new Array(maxSample + 1);
        var sampleExpYs = new Array(maxSample + 1);
        var lastY = mapY(1.0);
        for (var si = 0; si <= maxSample; si++) {
          var tauS = (si / totalSamples) * sweepMax;
          var vStepA = stepVal(nA, r, tauS);
          var vStepB = stepVal(nB, r, tauS);
          var vMorph = lerp(vStepA, vStepB, morphU);
          var vExp = Math.exp(r * tauS);
          var vFinal = meltToExp > 0 ? lerp(vMorph, vExp, meltToExp) : vMorph;
          sampleXs[si] = mapX(tauS);
          sampleYs[si] = mapY(vFinal);
          sampleExpYs[si] = mapY(vExp);
          lastY = sampleYs[si];
        }

        // 1) Subtle accumulated-value gradient under the current curve (adds richness & depth)
        if (maxSample >= 2) {
          ctx.save();
          var underAlpha = p < 0.68 ? 1.0 : lerp(1.0, 0.28, easeInOutCubic(seg(p, 0.68, 0.76)));
          var fillGrad = ctx.createLinearGradient(0, pT + 16, 0, pT + ph);
          if (meltToExp > 0.35) {
            fillGrad.addColorStop(0, 'rgba(247,183,49,' + (0.16 * underAlpha).toFixed(3) + ')');
            fillGrad.addColorStop(0.75, 'rgba(247,183,49,' + (0.04 * underAlpha).toFixed(3) + ')');
            fillGrad.addColorStop(1, 'rgba(247,183,49,0)');
          } else {
            fillGrad.addColorStop(0, 'rgba(167,139,250,' + (0.13 * underAlpha).toFixed(3) + ')');
            fillGrad.addColorStop(0.75, 'rgba(56,189,248,' + (0.04 * underAlpha).toFixed(3) + ')');
            fillGrad.addColorStop(1, 'rgba(56,189,248,0)');
          }
          ctx.fillStyle = fillGrad;
          ctx.beginPath();
          ctx.moveTo(sampleXs[0], pT + ph);
          for (var ufi = 0; ufi <= maxSample; ufi++) {
            ctx.lineTo(sampleXs[ufi], sampleYs[ufi]);
          }
          ctx.lineTo(sampleXs[maxSample], pT + ph);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // 2) Subtle shaded "interest-on-interest" step wedges between discrete stairs and continuous e^{0.04τ}
        //    Visibly subdivides & shrinks toward zero area as n = 1 -> 2 -> 4 -> 8 -> 16 -> 64 -> 252 -> ∞!
        if (p >= 0.02 && meltToExp < 0.99 && maxSample >= 2) {
          var wedgeStrength = (1 - meltToExp) * easeOutCubic(seg(p, 0.02, 0.07));
          if (wedgeStrength > 0.01) {
            ctx.save();
            var wedgeGrad = ctx.createLinearGradient(pL, pT + ph, pL + pw, pT + 20);
            wedgeGrad.addColorStop(0, 'rgba(247,183,49,' + (0.13 * wedgeStrength).toFixed(3) + ')');
            wedgeGrad.addColorStop(0.55, 'rgba(167,139,250,' + (0.19 * wedgeStrength).toFixed(3) + ')');
            wedgeGrad.addColorStop(1, 'rgba(247,183,49,' + (0.24 * wedgeStrength).toFixed(3) + ')');
            ctx.fillStyle = wedgeGrad;
            ctx.beginPath();
            ctx.moveTo(sampleXs[0], sampleExpYs[0]);
            for (var wi = 1; wi <= maxSample; wi++) {
              ctx.lineTo(sampleXs[wi], sampleExpYs[wi]);
            }
            for (var wj = maxSample; wj >= 0; wj--) {
              ctx.lineTo(sampleXs[wj], sampleYs[wj]);
            }
            ctx.closePath();
            ctx.fill();

            // Delicate diagonal hatch micro-ribs inside the discrete wedges for crisp tactile richness (n <= 16)
            if (nB <= 16 && p < 0.34) {
              var hatchA = (1 - seg(p, 0.28, 0.34)) * wedgeStrength * 0.24;
              if (hatchA > 0.01) {
                ctx.clip();
                ctx.strokeStyle = 'rgba(247,183,49,' + hatchA.toFixed(3) + ')';
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                for (var hx = pL - ph; hx < pL + pw + ph; hx += 12) {
                  ctx.moveTo(hx, pT + ph);
                  ctx.lineTo(hx + ph * 0.65, pT);
                }
                ctx.stroke();
              }
            }
            ctx.restore();

            // Subtle micro-callout on the shrinking wedge gap during early discrete steps (n=1..4)
            if (p >= 0.05 && p < 0.25) {
              var wTagA = easeOutCubic(seg(p, 0.05, 0.09)) * (1 - seg(p, 0.21, 0.25));
              if (wTagA > 0.02) {
                var wTau = 0.62;
                var wTopY = mapY(Math.exp(r * wTau));
                var wBotY = mapY(lerp(stepVal(nA, r, wTau), stepVal(nB, r, wTau), morphU));
                var wMidY = (wTopY + wBotY) * 0.5;
                var wX = mapX(wTau);
                ctx.save();
                ctx.globalAlpha = wTagA * 0.85;
                drawMathSafe(ctx, '\\text{利滚利差额}', wX - 18, wTopY - 16, {
                  size: 10,
                  color: C.spot,
                  align: 'right',
                  baseline: 'middle'
                });
                ctx.strokeStyle = 'rgba(247,183,49,0.55)';
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(wX - 14, wTopY - 14);
                ctx.lineTo(wX, wMidY);
                ctx.stroke();
                ctx.restore();
              }
            }
          }
        }

        // 3) Main physically morphing staircase -> glowing golden continuous curve
        ctx.save();
        ctx.globalAlpha = curveAlpha;
        ctx.strokeStyle = curCol;
        ctx.lineWidth = curWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        if (meltToExp > 0.2) {
          ctx.shadowColor = 'rgba(247,183,49,' + (0.55 * meltToExp).toFixed(3) + ')';
          ctx.shadowBlur = 9 * meltToExp;
        }
        ctx.beginPath();
        for (var di = 0; di <= maxSample; di++) {
          if (di === 0) ctx.moveTo(sampleXs[di], sampleYs[di]);
          else ctx.lineTo(sampleXs[di], sampleYs[di]);
        }
        if (sweepMax >= 0.999) {
          var endA = Math.pow(1 + r / nA, nA);
          var endB = Math.pow(1 + r / nB, nB);
          var endMorph = lerp(endA, endB, morphU);
          var endFinal = meltToExp > 0 ? lerp(endMorph, Math.exp(r), meltToExp) : endMorph;
          lastY = mapY(endFinal);
          ctx.lineTo(mapX(1.0), lastY);
        }
        ctx.stroke();

        // Subtle subdivision cut-ticks during discrete morphs (n=1..64)
        if (p >= 0.06 && p < 0.38 && morphU > 0.04 && morphU < 0.96 && nB <= 64) {
          var pulse = Math.sin(morphU * Math.PI);
          ctx.globalAlpha = 0.50 * pulse;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.1;
          var tickStride = nB === 64 ? 4 : 1;
          for (var tk = tickStride; tk < nB; tk += tickStride) {
            var tTau = tk / nB;
            var tVal = lerp(stepVal(nA, r, tTau), stepVal(nB, r, tTau), morphU);
            var tx = mapX(tTau);
            var ty = mapY(tVal);
            ctx.beginPath();
            ctx.moveTo(tx, ty - 6);
            ctx.lineTo(tx, ty + 6);
            ctx.stroke();
          }
        }
        ctx.restore();

        // Live endpoint dot & value readout during Beat 1 & early Beat 2
        if (p < 0.56) {
          var endValA = Math.pow(1 + r / nA, nA);
          var endValB = Math.pow(1 + r / nB, nB);
          var endValNow = lerp(endValA, endValB, morphU);
          if (meltToExp > 0) endValNow = lerp(endValNow, Math.exp(r), meltToExp);
          var tipX = mapX(sweepMax);
          var tipY = sweepMax >= 0.999 ? mapY(endValNow) : lastY;
          var tipVal = sweepMax >= 0.999 ? endValNow : 1.000000;
          var tipFade = p < 0.50 ? 1.0 : 1.0 - seg(p, 0.50, 0.56);

          ctx.save();
          ctx.globalAlpha = tipFade;
          ctx.fillStyle = curCol;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
          ctx.fill();
          if (sweepMax >= 0.98) {
            drawMathSafe(ctx, curNLabel + '\\;(' + tipVal.toFixed(6) + ')', tipX - 10, tipY - 14, {
              size: 11,
              color: curCol,
              align: 'right',
              baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Beat 2 (0.52..0.68): Miniature Zooming Caliper at τ = 1.0 (0.000004 gap)
        // ---------------------------------------------------------------------
        if (p >= 0.52 && p < 0.72) {
          var pZoom = easeOutCubic(seg(p, 0.52, 0.60));
          var zoomFadeOut = p < 0.66 ? 1.0 : 1.0 - seg(p, 0.66, 0.72);
          var zAlpha = pZoom * zoomFadeOut;

          var anchorX = mapX(1.0);
          var anchorY = mapY(Math.exp(r));
          var lensCx = 426;
          var lensCy = 136;
          var lensR = lerp(12, 48, pZoom);

          ctx.save();
          ctx.globalAlpha = zAlpha;

          // Target ring at τ = 1.0
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(anchorX, anchorY, 7.5, 0, Math.PI * 2);
          ctx.stroke();

          // Leader line from τ = 1.0 target to zooming lens
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(anchorX - 6, anchorY - 5);
          ctx.lineTo(lensCx + lensR * 0.68, lensCy - lensR * 0.58);
          ctx.stroke();
          ctx.setLineDash([]);

          // Zooming circular lens backdrop
          ctx.fillStyle = C.panel;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(lensCx, lensCy, lensR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Clipped zoomed interior showing n=252 (1.040807) vs e^{0.04} (1.040811)
          ctx.save();
          ctx.beginPath();
          ctx.arc(lensCx, lensCy, Math.max(1, lensR - 2), 0, Math.PI * 2);
          ctx.clip();

          var yTopExp = lensCy - 14;
          var yBot252 = lensCy + 14;

          // n=252 step inside lens
          ctx.strokeStyle = C.text;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(lensCx - 44, yBot252 + 4);
          ctx.lineTo(lensCx - 10, yBot252 + 4);
          ctx.lineTo(lensCx - 10, yBot252);
          ctx.lineTo(lensCx + 24, yBot252);
          ctx.stroke();

          // e^{0.04τ} gold curve inside lens
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(lensCx - 44, yTopExp + 10);
          ctx.quadraticCurveTo(lensCx - 10, yTopExp + 4, lensCx + 24, yTopExp);
          ctx.stroke();

          // Miniature caliper jaws between 1.040807 and 1.040811
          var calX = lensCx + 16;
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(calX - 5, yTopExp);
          ctx.lineTo(calX, yTopExp);
          ctx.lineTo(calX, yBot252);
          ctx.lineTo(calX - 5, yBot252);
          ctx.stroke();

          ctx.restore();

          // Crisp 0.000004 gap label beside the lens (no verbose text)
          if (pZoom > 0.45) {
            drawMathSafe(ctx, '0.000004', lensCx - lensR - 8, lensCy, {
              size: 11.5,
              color: C.spot,
              align: 'right',
              baseline: 'middle',
              weight: 'bold'
            });
          }
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Beat 3 (0.68..1.00): Two Physical Compounding Arcs Sliding Together
        // ---------------------------------------------------------------------
        if (p >= 0.68) {
          var tau1 = 0.4;
          var tau2 = 0.6;
          var x0 = mapX(0);
          var xSplit = mapX(tau1);
          var x1 = mapX(1.0);
          var yBase = pT + ph;
          var vSplit = Math.exp(r * tau1);
          var ySplit = mapY(vSplit);

          var pSplit = easeOutCubic(seg(p, 0.68, 0.76));
          var pArc1 = easeOutCubic(seg(p, 0.70, 0.80));
          var pArc2Draw = easeOutCubic(seg(p, 0.72, 0.80));
          var pArc2Slide = easeInOutCubic(seg(p, 0.78, 0.92));
          var pEq = easeOutCubic(seg(p, 0.90, 0.98));

          // Vertical split line dropping from curve to x-axis at τ_1 = 0.4
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(xSplit, ySplit);
          ctx.lineTo(xSplit, lerp(ySplit, yBase, pSplit));
          ctx.stroke();
          ctx.setLineDash([]);

          // Bracket 1: [0, 0.4]
          var bY1 = yBase - 12;
          var b1Right = lerp(x0, xSplit - 3, pSplit);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x0 + 2, bY1 - 5);
          ctx.lineTo(x0 + 2, bY1);
          ctx.lineTo(b1Right, bY1);
          ctx.lineTo(b1Right, bY1 - 5);
          ctx.stroke();
          if (pSplit > 0.35) {
            drawMathSafe(ctx, '\\tau_1 = 0.4\\text{年}', (x0 + b1Right) * 0.5, bY1 - 12, {
              size: 10.5,
              color: C.spot,
              align: 'center',
              baseline: 'middle',
              weight: 'bold'
            });
          }

          // Bracket 2: [0.4, 1.0]
          var b2Right = lerp(xSplit + 3, x1 - 2, pSplit);
          ctx.strokeStyle = C.fut;
          ctx.beginPath();
          ctx.moveTo(xSplit + 3, bY1 - 5);
          ctx.lineTo(xSplit + 3, bY1);
          ctx.lineTo(b2Right, bY1);
          ctx.lineTo(b2Right, bY1 - 5);
          ctx.stroke();
          if (pSplit > 0.35) {
            drawMathSafe(ctx, '\\tau_2 = 0.6\\text{年}', (xSplit + 3 + b2Right) * 0.5, bY1 - 12, {
              size: 10.5,
              color: C.fut,
              align: 'center',
              baseline: 'middle',
              weight: 'bold'
            });
          }
          ctx.restore();

          // Arc 1: gold segment over [0, 0.4]
          if (pArc1 > 0.01) {
            ctx.save();
            // Subtle shaded gold ribbon beneath Arc 1
            var a1Segs = 40;
            var a1Lim = Math.max(1, Math.floor(a1Segs * pArc1));
            var tip1Tau = tau1 * pArc1;
            ctx.fillStyle = 'rgba(247,183,49,0.09)';
            ctx.beginPath();
            ctx.moveTo(mapX(0), yBase);
            for (var f1 = 0; f1 <= a1Lim; f1++) {
              var fu1 = (f1 / a1Segs) * tau1 * pArc1;
              ctx.lineTo(mapX(fu1), mapY(Math.exp(r * fu1)));
            }
            ctx.lineTo(mapX(tip1Tau), yBase);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 3.8;
            ctx.lineCap = 'round';
            ctx.shadowColor = 'rgba(247,183,49,0.55)';
            ctx.shadowBlur = 7;
            ctx.beginPath();
            for (var i1 = 0; i1 <= a1Lim; i1++) {
              var u1 = (i1 / a1Segs) * tau1 * pArc1;
              var px1 = mapX(u1);
              var py1 = mapY(Math.exp(r * u1));
              if (i1 === 0) ctx.moveTo(px1, py1);
              else ctx.lineTo(px1, py1);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;

            ctx.fillStyle = C.spot;
            ctx.beginPath();
            ctx.arc(mapX(tip1Tau), mapY(Math.exp(r * tip1Tau)), 5, 0, Math.PI * 2);
            ctx.fill();

            var lbl1Alpha = easeOutCubic(seg(tip1Tau, 0.18, 0.34));
            if (lbl1Alpha > 0.01) {
              ctx.globalAlpha = lbl1Alpha;
              drawMathSafe(ctx, '\\times e^{r\\tau_1}', mapX(tau1 * 0.5), mapY(Math.exp(r * tau1 * 0.5)) - 20, {
                size: 11.5,
                color: C.spot,
                align: 'center',
                baseline: 'middle',
                weight: 'bold'
              });
            }
            ctx.restore();
          }

          // Arc 2: cyan segment anchored cleanly over τ_2 = [0.4, 1.0],
          // drawing independently from base 1.0 then lifting multiplicatively onto Arc 1's gold tip (e^{rτ_1})
          if (pArc2Draw > 0.01) {
            var multBase = lerp(1.0, vSplit, pArc2Slide);
            var end2Tau = tau2 * pArc2Draw;
            var curTip2Tau = tau1 + end2Tau;

            ctx.save();
            // Vertical multiplicative lift guide arrow at τ = 0.4 during Beat 5 slide
            if (pArc2Slide > 0.02 && pArc2Slide < 0.99) {
              var liftY = mapY(multBase);
              ctx.save();
              ctx.globalAlpha = Math.sin(pArc2Slide * Math.PI) * 0.78;
              ctx.strokeStyle = C.fut;
              ctx.lineWidth = 1.6;
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(xSplit, yBase - 4);
              ctx.lineTo(xSplit, liftY + 6);
              ctx.stroke();
              ctx.restore();
            }

            // Subtle shaded cyan ribbon beneath Arc 2 (from baseline multBase to Arc 2)
            var a2Segs = 60;
            var a2Lim = Math.max(1, Math.floor(a2Segs * pArc2Draw));
            var base2Y = mapY(multBase);
            ctx.fillStyle = 'rgba(56,189,248,0.10)';
            ctx.beginPath();
            ctx.moveTo(mapX(tau1), base2Y);
            for (var f2 = 0; f2 <= a2Lim; f2++) {
              var fu2 = (f2 / a2Segs) * tau2 * pArc2Draw;
              ctx.lineTo(mapX(tau1 + fu2), mapY(multBase * Math.exp(r * fu2)));
            }
            ctx.lineTo(mapX(curTip2Tau), base2Y);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 3.8;
            ctx.lineCap = 'round';
            ctx.shadowColor = 'rgba(56,189,248,0.55)';
            ctx.shadowBlur = 7;
            ctx.beginPath();
            for (var i2 = 0; i2 <= a2Lim; i2++) {
              var u2 = (i2 / a2Segs) * tau2 * pArc2Draw;
              var px2 = mapX(tau1 + u2);
              var py2 = mapY(multBase * Math.exp(r * u2));
              if (i2 === 0) ctx.moveTo(px2, py2);
              else ctx.lineTo(px2, py2);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;

            var start2X = mapX(tau1);
            var start2Y = mapY(multBase);
            var end2X = mapX(curTip2Tau);
            var end2Y = mapY(multBase * Math.exp(r * end2Tau));

            ctx.fillStyle = C.fut;
            ctx.beginPath();
            ctx.arc(start2X, start2Y, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(end2X, end2Y, 5.2, 0, Math.PI * 2);
            ctx.fill();

            // Anchor × e^{rτ_2} cleanly over the τ_2 midpoint (τ = 0.70), fading in ONLY after cyan trace passes 0.55
            var lbl2Alpha = easeOutCubic(seg(curTip2Tau, 0.55, 0.78));
            if (lbl2Alpha > 0.01) {
              var mid2X = mapX(tau1 + tau2 * 0.5); // exact τ = 0.70
              var mid2Y = mapY(multBase * Math.exp(r * tau2 * 0.5));
              ctx.globalAlpha = lbl2Alpha;
              drawMathSafe(ctx, '\\times e^{r\\tau_2}', mid2X, mid2Y - 20, {
                size: 11.5,
                color: C.fut,
                align: 'center',
                baseline: 'middle',
                weight: 'bold'
              });
            }
            ctx.restore();
          }

          // Final locked multiplicative identity (borderless)
          if (pEq > 0.01) {
            var eqShiftX = (1 - pEq) * -18;
            ctx.save();
            ctx.globalAlpha = pEq;
            drawMathSafe(ctx, 'e^{r\\tau_1} \\cdot e^{r\\tau_2} = e^{r(\\tau_1+\\tau_2)}', pL + 16 + eqShiftX, pT + 22, {
              size: 13,
              color: C.ivory,
              align: 'left',
              baseline: 'middle',
              weight: 'bold'
            });
            ctx.restore();
          }
        }

        // ---------------------------------------------------------------------
        // Right Comparison Ledger (borderless, with asymptotic convergence micro-bars)
        // ---------------------------------------------------------------------
        var rows = [
          { tag: '\\text{年复利}', val: '1.040000', sub: 'n=1',   start: 0.02, end: 0.16, pct: 0.06, col: C.muted },
          { tag: '\\text{季复利}', val: '1.040604', sub: 'n=4',   start: 0.16, end: 0.28, pct: 0.745, col: C.put },
          { tag: '\\text{十六分}', val: '1.040759', sub: 'n=16',  start: 0.28, end: 0.42, pct: 0.936, col: C.fut },
          { tag: '\\text{日复利}', val: '1.040807', sub: 'n=252', start: 0.42, end: 0.52, pct: 0.995, col: C.text },
          { tag: '\\text{连续复利}', val: '1.040811', sub: 'e^{0.04}', start: 0.52, end: 1.01, pct: 1.00, col: C.spot }
        ];

        for (var ri = 0; ri < rows.length; ri++) {
          var row = rows[ri];
          var rp = easeOutCubic(seg(p, row.start, row.start + 0.05));
          if (rp <= 0.01) continue;
          var ry = pT + 22 + ri * 46;
          var rxShift = (1 - rp) * 14;
          var cardX = 596 + rxShift;
          var isActive = (p >= row.start && p < row.end) || (ri === 4 && p >= 0.52);

          ctx.save();
          ctx.globalAlpha = rp;

          // Subtle active highlight strip (borderless studio glow, replaces dry spreadsheet look)
          if (isActive) {
            ctx.fillStyle = ri === 4 ? 'rgba(247,183,49,0.085)' : 'rgba(148,163,184,0.065)';
            ctx.fillRect(cardX - 4, ry - 14, 148, 37);
            ctx.fillStyle = row.col;
            ctx.fillRect(cardX - 4, ry - 14, 2.2, 37);
          }

          ctx.fillStyle = row.col;
          ctx.beginPath();
          ctx.arc(cardX + 3, ry - 2, 2.8, 0, Math.PI * 2);
          ctx.fill();

          drawMathSafe(ctx, row.tag, cardX + 11, ry - 2, {
            size: 10.5,
            color: row.col,
            align: 'left',
            baseline: 'middle'
          });
          drawMathSafe(ctx, row.sub, cardX + 11, ry + 13, {
            size: 9.5,
            color: C.dim,
            align: 'left',
            baseline: 'middle'
          });
          drawMathSafe(ctx, row.val, cardX + 140, ry + 4, {
            size: 11.5,
            color: row.col,
            align: 'right',
            baseline: 'middle',
            weight: 'bold'
          });

          // Track + asymptotic convergence fill micro-bar (1.040000 -> 1.040811)
          ctx.fillStyle = 'rgba(148,163,184,0.14)';
          ctx.fillRect(cardX, ry + 21, 140, 2);
          var barFillW = 140 * row.pct * rp;
          if (barFillW > 0.5) {
            ctx.fillStyle = row.col;
            ctx.globalAlpha = rp * (isActive ? 0.92 : 0.55);
            ctx.fillRect(cardX, ry + 21, barFillW, 2);
          }
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
