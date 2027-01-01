/**
 * Scene 79 (#w-sec33-01b-tail-noise-churn): 尾部噪声与名义优化器虚警换仓
 * Section 3.3.1b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 15 样本尾部均值微扰
 *   - 15 个最差尾部期货收益样本（-6.0% 等）；其中 1 个样本由 -6.0% 跳变至 -4.5%，
 *     使 15 样本尾部均值精确漂移 (6.0% - 4.5%) / 15 = 0.10%。
 *
 * Act 2 (p = 0.34..0.68): 名义优化器虚警振荡 vs DRO 静默持仓
 *   - 名义优化器将 0.10% 的样本噪声误判为真实信号，在平静期反复换仓
 *     0 -> -0.18 -> 0 -> -0.15；DRO 门槛始终稳守 x = 0。
 *
 * Act 3 (p = 0.68..1.01): 摩擦成本累计攀升
 *   - 往返手续费 + 期货基差收敛损耗 + 期权 Theta 时间衰减三层叠加持续向上，
 *     对比 DRO 门槛过滤后的零摩擦持仓。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-01b-tail-noise-churn']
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
    orange: '#fb923c',
    orangeBright: '#fdba74',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    cyan: '#22d3ee',
    blue: '#60a5fa',
    text: '#e2e8f0',
    muted: '#94a3b8',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在 $15$ 个最差尾部期货收益样本中，只要有 $1$ 个样本从 $-6.0\\%$ 微幅跳变为 $-4.5\\%$，尾部均值就会随之漂移 $(6.0\\% - 4.5\\%)/15 = 0.10\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '名义优化器把这 $0.10\\%$ 的抽样噪声误当作真实信号，在平静日里反复振荡调仓 $0 \\to -0.18 \\to 0 \\to -0.15$；而 DRO 门槛过滤器始终保持 $x = \\mathbf{0}$ 静默持仓。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '无效换仓持续积累往返手续费、期货基差收敛损耗与期权 Theta 时间衰减，累计成本不断攀升；相比之下，DRO 门槛将微弱噪声挡在门外，实现零摩擦稳守。'
    }
  ];

  // 15 tail futures returns (initial: #1 is -6.0%, mean = -5.10%)
  var TAIL_RETURNS = [
    -0.060, -0.058, -0.056, -0.055, -0.054,
    -0.053, -0.052, -0.051, -0.050, -0.049,
    -0.048, -0.047, -0.046, -0.044, -0.042
  ];

  // Nominal optimizer oscillation across 12 calm days
  var NOMINAL_POS = [0, -0.18, -0.18, 0, 0, -0.15, -0.15, 0, -0.17, -0.17, 0, 0];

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
    var ga = glowAlpha === undefined ? 0.42 : glowAlpha;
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.46;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.65, y2 - uy * hl * 0.65);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec33-01b-tail-noise-churn'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): 15 worst tail futures returns & 0.10% shift
        // =====================================================================
        var a1 = easeOutCubic(seg(p, 0.00, 0.06)) * (1 - easeInOutCubic(seg(p, 0.31, 0.355)));
        if (a1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a1;

          var zeroY = 82;
          var chartL = 72;
          var chartR = 492;
          var maxDepth = 252; // corresponds to -6.5%
          var maxRet = 0.065;
          var barW = 19;
          var barGap = 8.5;

          // Subtle grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var g = 1; g <= 3; g++) {
            var gy = zeroY + (g * 0.02 / maxRet) * maxDepth;
            ctx.beginPath();
            ctx.moveTo(chartL - 8, gy);
            ctx.lineTo(chartR + 6, gy);
            ctx.stroke();

            ctx.fillStyle = C.muted;
            ctx.font = '11px ' + SANS;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText('-' + (g * 2) + '.0%', chartL - 12, gy);
          }

          // Zero baseline
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(chartL - 8, zeroY);
          ctx.lineTo(chartR + 10, zeroY);
          ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.font = '11px ' + SANS;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText('0%', chartL - 12, zeroY);

          // Flip progress for scenario #1 (-6.0% -> -4.5%)
          var flipT = easeInOutCubic(seg(p, 0.12, 0.24));
          var r1 = lerp(-0.060, -0.045, flipT);
          var tailMean = (-0.0510) + (0.0010 * flipT);

          // Mean line across the 15 bars
          var meanY0 = zeroY + (0.0510 / maxRet) * maxDepth;
          var meanY = zeroY + (-tailMean / maxRet) * maxDepth;

          for (var i = 0; i < 15; i++) {
            var reveal = easeOutCubic(seg(p, 0.01 + i * 0.005, 0.07 + i * 0.005));
            var bx = chartL + 6 + i * (barW + barGap);
            var retVal = (i === 0) ? r1 : TAIL_RETURNS[i];
            var bh = (-retVal / maxRet) * maxDepth * reveal;

            // Ghost outline for #1 original -6.0%
            if (i === 0 && flipT > 0.02) {
              var origH = (0.060 / maxRet) * maxDepth;
              ctx.save();
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(251,113,133,0.55)';
              ctx.lineWidth = 1.2;
              ctx.strokeRect(bx, zeroY, barW, origH);
              ctx.restore();
            }

            var barGrad = ctx.createLinearGradient(0, zeroY, 0, zeroY + bh);
            if (i === 0 && flipT > 0.02) {
              barGrad.addColorStop(0, 'rgba(247,183,49,0.28)');
              barGrad.addColorStop(1, 'rgba(247,183,49,0.92)');
            } else {
              barGrad.addColorStop(0, 'rgba(251,113,133,0.22)');
              barGrad.addColorStop(1, 'rgba(251,113,133,0.78)');
            }
            ctx.fillStyle = barGrad;
            ctx.fillRect(bx, zeroY, barW, bh);

            ctx.strokeStyle = (i === 0 && flipT > 0.02) ? C.goldBright : C.crimson;
            ctx.lineWidth = (i === 0) ? 1.6 : 1.0;
            ctx.strokeRect(bx, zeroY, barW, bh);

            ctx.fillStyle = C.muted;
            ctx.font = '10px ' + SANS;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText('#' + (i + 1), bx + barW * 0.5, zeroY - 6);
          }

          // Tail mean dashed line
          ctx.save();
          setDashSafe(ctx, [6, 4]);
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(chartL, meanY0);
          ctx.lineTo(chartR, meanY0);
          ctx.stroke();

          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(chartL, meanY);
          ctx.lineTo(chartR, meanY);
          ctx.stroke();
          ctx.restore();

          // Label for #1 flip
          if (flipT > 0.05) {
            var x1 = chartL + 6 + barW * 0.5;
            var yOrig = zeroY + (0.060 / maxRet) * maxDepth;
            var yNew = zeroY + (-r1 / maxRet) * maxDepth;
            drawArrow(ctx, x1, yOrig + 18, x1, yNew + 4, C.goldBright, 2.0, 7);
            drawM(ctx, '-6.0\\% → -4.5\\%', x1 + 42, yOrig + 28, {
              size: 12,
              color: C.goldBright,
              align: 'center',
              halo: true,
              alpha: flipT
            });
          }

          // Right side analytical readout
          drawM(ctx, '15\\text{ 个最差尾部期货样本}', 622, 92, {
            size: 14,
            color: C.text,
            align: 'center',
            halo: true
          });

          drawM(ctx, '\\mu_{\\text{tail}} = ' + (tailMean * 100).toFixed(2) + '\\%', 622, 142, {
            size: 17,
            color: C.cyan,
            align: 'center',
            halo: true
          });

          var shiftA = easeOutCubic(seg(p, 0.16, 0.27));
          if (shiftA > 0.02) {
            drawM(ctx, '\\Delta \\mu_{\\text{tail}} = \\frac{6.0\\% - 4.5\\%}{15} = +0.10\\%', 622, 206, {
              size: 14,
              color: C.goldBright,
              align: 'center',
              halo: true,
              alpha: shiftA
            });
          }

          drawPill(ctx, 516, 268, 212, 36, C.gold, '单点微扰 → 尾部均值漂移 0.10%', C.goldBright, 12);
          drawPill(ctx, 516, 318, 212, 36, C.crimson, '信号极其脆弱，极易触发误判', C.crimsonBright, 12);

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): Nominal Oscillation vs DRO Holding x = 0
        // =====================================================================
        var a2 = easeOutCubic(seg(p, 0.33, 0.39)) * (1 - easeInOutCubic(seg(p, 0.65, 0.695)));
        if (a2 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a2;

          var pL = 78;
          var pR = 500;
          var pW = pR - pL;

          // Top panel: Tiny noise signal hovering around 0.10%
          var nTop = 58;
          var nMid = 104;
          var nBot = 148;
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.strokeRect(pL, nTop, pW, nBot - nTop);

          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = C.axis;
          ctx.beginPath();
          ctx.moveTo(pL, nMid);
          ctx.lineTo(pR, nMid);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawM(ctx, '\\text{噪声微扰 } \\pm 0.10\\%', pL + 6, nTop + 14, {
            size: 12,
            color: C.goldBright,
            align: 'left',
            halo: true
          });

          var sweepT = easeOutCubic(seg(p, 0.38, 0.64));
          var maxIdx = Math.floor(sweepT * 11.99);

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          for (var ni = 0; ni <= 60 * sweepT; ni++) {
            var nt = ni / 60;
            var nx = pL + nt * pW;
            var ny = nMid - 22 * Math.sin(nt * Math.PI * 6.5) * Math.cos(nt * Math.PI * 1.8);
            if (ni === 0) ctx.moveTo(nx, ny);
            else ctx.lineTo(nx, ny);
          }
          ctx.stroke();

          // Main panel: Position x_t trajectory
          var xTop = 186;
          var xZero = 220;
          var xBot = 368; // corresponds to -0.22
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.strokeRect(pL, xTop, pW, xBot - xTop);

          // Horizontal reference lines for 0, -0.15, -0.18
          var yPos0 = xZero;
          var yPos15 = xZero + (0.15 / 0.22) * (xBot - xZero);
          var yPos18 = xZero + (0.18 / 0.22) * (xBot - xZero);

          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = C.grid;
          ctx.beginPath();
          ctx.moveTo(pL, yPos15);
          ctx.lineTo(pR, yPos15);
          ctx.moveTo(pL, yPos18);
          ctx.lineTo(pR, yPos18);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.fillStyle = C.muted;
          ctx.font = '11px ' + SANS;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText('0', pL - 8, yPos0);
          ctx.fillText('-0.15', pL - 8, yPos15);
          ctx.fillText('-0.18', pL - 8, yPos18);

          // DRO flat line at x = 0
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(pL, yPos0);
          ctx.lineTo(pL + pW * sweepT, yPos0);
          ctx.stroke();

          // Nominal jagged step trajectory
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          var prevX = pL;
          var prevY = yPos0;
          ctx.moveTo(prevX, prevY);
          for (var di = 1; di <= maxIdx; di++) {
            var dx = pL + (di / 11) * pW;
            var dy = yPos0 + (-NOMINAL_POS[di] / 0.22) * (xBot - xZero);
            ctx.lineTo(dx, prevY);
            ctx.lineTo(dx, dy);
            prevX = dx;
            prevY = dy;
          }
          ctx.stroke();

          // Glowing dots at trade transitions
          for (var dj = 1; dj <= maxIdx; dj++) {
            if (NOMINAL_POS[dj] !== NOMINAL_POS[dj - 1]) {
              var tx = pL + (dj / 11) * pW;
              var ty = yPos0 + (-NOMINAL_POS[dj] / 0.22) * (xBot - xZero);
              drawGlowDot(ctx, tx, ty, 4.2, C.orangeBright, 0.5);
            }
          }

          drawM(ctx, '\\text{平静交易日 } t', (pL + pR) * 0.5, xBot + 20, {
            size: 12,
            color: C.muted,
            align: 'center'
          });

          // Right-hand status pills (drawn after curves)
          drawM(ctx, '\\text{名义优化器仓位 } x_t', 632, 118, {
            size: 14,
            color: C.crimsonBright,
            align: 'center',
            halo: true
          });
          drawM(ctx, '0 \\to -0.18 \\to 0 \\to -0.15', 632, 152, {
            size: 15,
            color: C.orangeBright,
            align: 'center',
            halo: true
          });

          drawPill(ctx, 524, 200, 214, 38, C.crimson, '把 0.10% 噪声当信号：高频虚警换仓', C.crimsonBright, 12);
          drawPill(ctx, 524, 256, 214, 38, C.emerald, 'DRO 门槛过滤：稳守 x = 0 不动', C.emeraldBright, 12);

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Cumulative Friction Bleeding vs DRO Zero Cost
        // =====================================================================
        var a3 = easeOutCubic(seg(p, 0.67, 0.73));
        if (a3 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a3;

          var cL = 78;
          var cR = 502;
          var cW = cR - cL;
          var cTop = 64;
          var cBot = 362;
          var cH = cBot - cTop;

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gi = 0; gi <= 4; gi++) {
            var cy = cBot - (gi / 4) * cH;
            ctx.beginPath();
            ctx.moveTo(cL, cy);
            ctx.lineTo(cR, cy);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cL, cBot);
          ctx.lineTo(cR, cBot);
          ctx.moveTo(cL, cTop);
          ctx.lineTo(cL, cBot);
          ctx.stroke();

          var prog = easeOutCubic(seg(p, 0.71, 0.94));
          var steps = 80;
          var nSteps = Math.max(2, Math.floor(steps * prog));

          // Stacked areas:
          // Layer 1: Round-trip fee (0 -> 0.28)
          // Layer 2: Basis convergence (0 -> 0.30, cum 0.58)
          // Layer 3: Option Theta decay (0 -> 0.32, cum 0.90)
          function layerVals(u) {
            var l1 = 0.28 * Math.pow(u, 1.05) + 0.015 * Math.sin(u * 14);
            var l2 = 0.30 * Math.pow(u, 1.15);
            var l3 = 0.32 * Math.pow(u, 1.25);
            return [Math.max(0, l1), Math.max(0, l1 + l2), Math.max(0, l1 + l2 + l3)];
          }

          // Fill Layer 3 (Theta)
          ctx.fillStyle = 'rgba(251,113,133,0.34)';
          ctx.beginPath();
          ctx.moveTo(cL, cBot);
          for (var k3 = 0; k3 <= nSteps; k3++) {
            var u3 = k3 / steps;
            ctx.lineTo(cL + u3 * cW, cBot - layerVals(u3)[2] * cH);
          }
          ctx.lineTo(cL + (nSteps / steps) * cW, cBot);
          ctx.closePath();
          ctx.fill();

          // Fill Layer 2 (Basis)
          ctx.fillStyle = 'rgba(251,146,60,0.38)';
          ctx.beginPath();
          ctx.moveTo(cL, cBot);
          for (var k2 = 0; k2 <= nSteps; k2++) {
            var u2 = k2 / steps;
            ctx.lineTo(cL + u2 * cW, cBot - layerVals(u2)[1] * cH);
          }
          ctx.lineTo(cL + (nSteps / steps) * cW, cBot);
          ctx.closePath();
          ctx.fill();

          // Fill Layer 1 (Fee)
          ctx.fillStyle = 'rgba(247,183,49,0.42)';
          ctx.beginPath();
          ctx.moveTo(cL, cBot);
          for (var k1 = 0; k1 <= nSteps; k1++) {
            var u1 = k1 / steps;
            ctx.lineTo(cL + u1 * cW, cBot - layerVals(u1)[0] * cH);
          }
          ctx.lineTo(cL + (nSteps / steps) * cW, cBot);
          ctx.closePath();
          ctx.fill();

          // Top boundary stroke
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var kt = 0; kt <= nSteps; kt++) {
            var ut = kt / steps;
            var px = cL + ut * cW;
            var py = cBot - layerVals(ut)[2] * cH;
            if (kt === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          var endU = nSteps / steps;
          var endX = cL + endU * cW;
          var endY = cBot - layerVals(endU)[2] * cH;
          drawGlowDot(ctx, endX, endY, 4.5, C.crimsonBright, 0.55);

          // DRO flat zero line
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(cL, cBot);
          ctx.lineTo(cL + endU * cW, cBot);
          ctx.stroke();
          drawGlowDot(ctx, cL + endU * cW, cBot, 4.5, C.emeraldBright, 0.55);

          drawM(ctx, '\\text{累计交易摩擦成本}', cL + 10, cTop + 14, {
            size: 13,
            color: C.text,
            align: 'left',
            halo: true
          });

          drawM(ctx, '\\text{时间 } t \\text{（平静期连续交易）}', (cL + cR) * 0.5, cBot + 22, {
            size: 12,
            color: C.muted,
            align: 'center'
          });

          // Right side breakdown pills (drawn after curves)
          drawPill(ctx, 524, 92, 214, 34, C.crimson, '③ 期权 Theta 时间衰减 ↑', C.crimsonBright, 12);
          drawPill(ctx, 524, 138, 214, 34, C.orange, '② 期货基差收敛损耗 ↑', C.orangeBright, 12);
          drawPill(ctx, 524, 184, 214, 34, C.gold, '① 往返手续费与冲击成本 ↑', C.goldBright, 12);

          drawPill(ctx, 524, 260, 214, 40, C.emerald, 'DRO 门槛过滤：稳守 x = 0，零摩擦', C.emeraldBright, 12);

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
