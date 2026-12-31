(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    put: '#a78bfa',
    thresh: '#fb923c',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (!o.align) o.align = 'center';
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, o);
    }
  }

  function drawPill(ctx, x, y, w, h, r, fill) {
    ctx.save();
    ctx.fillStyle = fill || 'rgba(11,15,25,0.88)';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r || 4);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.fill();
    ctx.restore();
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(ang - 0.42), y2 - size * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - size * Math.cos(ang + 0.42), y2 - size * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHatchRect(ctx, x, y, w, h, step, color) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    var span = w + h;
    ctx.beginPath();
    for (var d = -h; d < span; d += step) {
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d - h, y + h);
    }
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-constraint-sculptor'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var SUBTITLES = [
      { p0: 0.000, p1: 1.010, text: '为了防止对冲组合异化为方向性投机，纯防守约束禁止做多期货（$C_1:-1\\le x_{\\text{fut}}\\le 0$）和裸卖认沽期权（$C_2:0\\le x_{\\text{put}}\\le 1$），从而将可行域限定在第二象限的单位正方形内。在此基础上，再叠加 $30\\%$（即 $3{,}000$ 万元）的资金占用上限 $C_3:0.12|x_{\\text{fut}}|+(P/S)x_{\\text{put}}\\le 0.30$；当危机时期权权利金率升至 $P/S=24\\%$ 时，资金约束斜线沿 $(-1,0.75)$ 与 $(-0.50,1)$ 切角，形成一个凸五边形可行域。例如在边界组合 $(-0.72,0.89)$ 处，右侧资金占用柱分解为期货 $9\\%$ 与期权 $21\\%$，合计 $30.0\\%$ 恰好触及红线，并与前期有效持仓 $x_{t-1}^{\\text{eff}}=-0.20$ 自然衔接调仓。' }
    ];

    var keyframes = [
      { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
    ];

    var state = root.createStudioStage(el, {
      height: 440,
      duration: 16.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, 720, 440, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Map Acts 1-3 (0.00..0.92 original) losslessly into p in [0.00, 0.78]
        var q = clamp01(p / 0.848);

        // Guarded impact shake during tank burst & C3 slice (q in 0.58..0.72)
        var shakeImp = 0;
        if (q > 0.58 && q < 0.72) {
          shakeImp = Math.sin(seg(q, 0.58, 0.72) * Math.PI) * 0.75;
        }
        var shake = (shakeImp > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.2, freq: 38 })
          : null;

        // Left/Center 4-quadrant plane (x: 56..496, y: 36..396)
        var pL = 56, pR = 224, pT = 36, pB = 44;
        var pw = 720 - pL - pR; // 440
        var ph = 440 - pT - pB; // 360
        var xMin = -1.35, xMax = 0.65;
        var yMin = -0.45, yMax = 1.35;

        function mapX(x) { return pL + ((x - xMin) / (xMax - xMin)) * pw; }
        function mapY(y) { return pT + ph - ((y - yMin) / (yMax - yMin)) * ph; }

        var ox = mapX(0), oy = mapY(0);

        // Subtle grid
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        ctx.lineWidth = 1;
        [-1.0, -0.5, 0.0, 0.5].forEach(function (gx) {
          var px = mapX(gx);
          ctx.beginPath(); ctx.moveTo(px, pT); ctx.lineTo(px, pT + ph); ctx.stroke();
        });
        [0.0, 0.5, 1.0].forEach(function (gy) {
          var py = mapY(gy);
          ctx.beginPath(); ctx.moveTo(pL, py); ctx.lineTo(pL + pw, py); ctx.stroke();
        });
        ctx.restore();

        // Main axes (visible from t=0)
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.45)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pL, oy); ctx.lineTo(pL + pw, oy);
        ctx.moveTo(ox, pT); ctx.lineTo(ox, pT + ph);
        ctx.stroke();

        drawArrowHead(ctx, pL, oy, pL + pw, oy, 6, 'rgba(148,163,184,0.6)');
        drawArrowHead(ctx, ox, pT + ph, ox, pT, 6, 'rgba(148,163,184,0.6)');

        drawMathSafe(ctx, '$-1$', mapX(-1), oy + 14, { size: 10, color: C.muted, align: 'center' });
        drawMathSafe(ctx, '$0$', ox + 9, oy + 14, { size: 10, color: C.muted, align: 'left' });
        drawMathSafe(ctx, '$+1$', ox + 10, mapY(1), { size: 10, color: C.muted, align: 'left', baseline: 'middle' });
        drawMathSafe(ctx, '$x_{\\text{fut}}$', pL + pw - 2, oy - 12, { size: 11.5, color: C.fut, align: 'right' });
        drawMathSafe(ctx, '$x_{\\text{put}}$', ox - 10, pT + 10, { size: 11.5, color: C.put, align: 'right' });
        ctx.restore();

        // Act progress variables (Acts 1-3 mapped via q; C8 L1 turnover in p in [0.78, 1.00])
        var pLaser = easeOutCubic(seg(q, 0.02, 0.20));
        var pCarve = easeOutCubic(seg(q, 0.08, 0.26));
        var pTankIn = easeOutCubic(seg(q, 0.26, 0.34));
        var pPush = easeInOutCubic(seg(q, 0.30, 0.46));
        var pSurge = easeInOutCubic(seg(q, 0.52, 0.64));
        var pKnife = easeInOutCubic(seg(q, 0.62, 0.72));
        var pDetach = seg(q, 0.70, 0.80);
        var pGlide = easeInOutCubic(seg(q, 0.76, 0.92));

        // Act 1: Forbidden quadrant hatching (bright in Act 1, dimmed cleanly in Acts 2-3)
        var hatchAlpha = q < 0.28 ? pLaser : lerp(1.0, 0.16, seg(q, 0.26, 0.36));
        if (hatchAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = hatchAlpha;
          var sweepW = (pL + pw - ox) * pLaser;
          var sweepH = (pT + ph - oy) * pLaser;

          // Quadrant I + IV (x_fut > 0: 做多期货 ✕)
          drawHatchRect(ctx, ox + 2, pT, Math.max(0, sweepW - 2), ph, 12, 'rgba(239,83,80,0.22)');
          // Quadrant III (x_put < 0, x_fut < 0: 裸卖认沽 ✕)
          drawHatchRect(ctx, pL, oy + 2, Math.max(0, ox - pL - 2), Math.max(0, sweepH - 2), 12, 'rgba(239,83,80,0.22)');

          // Laser boundary beams on x=0 and y=0
          ctx.strokeStyle = 'rgba(239,83,80,0.75)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(ox, pT); ctx.lineTo(ox, pT + ph * pLaser);
          ctx.moveTo(pL, oy); ctx.lineTo(pL + pw * pLaser, oy);
          ctx.stroke();

          if (q < 0.36) {
            drawTag(ctx, '做多期货 ✕', (ox + pL + pw) * 0.5, mapY(0.50), { size: 11, color: C.up, align: 'center' });
            drawTag(ctx, '裸卖认沽 ✕', mapX(-0.55), (oy + pT + ph) * 0.5, { size: 11, color: C.up, align: 'center' });
          }
          ctx.restore();
        }

        // Dynamic P/S & C3 cut geometry
        var ps = lerp(0.03, 0.24, pSurge);
        var knifeProg = pKnife;
        // Effective C3 cut line sweeps from outside down to 0.12(-x) + 0.24 y = 0.30
        var psCut = lerp(0.12, 0.24, knifeProg);
        var yAtNeg1 = Math.min(1.0, (0.30 - 0.12) / psCut);
        var xAt1 = Math.max(-1.0, -(0.30 - psCut) / 0.12);
        var isSliced = knifeProg > 0.01 && yAtNeg1 < 0.999 && xAt1 > -0.999;

        // Feasible Region (Quadrant II square -> pentagon)
        ctx.save();
        ctx.globalAlpha = lerp(0.35, 1.0, pCarve);
        ctx.fillStyle = 'rgba(247,183,49,0.14)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(mapX(-1), oy);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox, mapY(1));
        if (isSliced) {
          ctx.lineTo(mapX(xAt1), mapY(1));
          ctx.lineTo(mapX(-1), mapY(yAtNeg1));
        } else {
          ctx.lineTo(mapX(-1), mapY(1));
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // C1 & C2 micro-tags (C1 shifted left over x=-0.85 so zero collision with (-0.50, 1))
        ctx.save();
        ctx.globalAlpha = q < 0.28 ? pCarve : (knifeProg > 0.4 ? 0.25 : 0.45);
        drawMathSafe(ctx, '$C_1:\\,-1 \\le x_{\\text{fut}} \\le 0$', mapX(-0.85), mapY(1) - 26, {
          size: 10, color: C.fut, align: 'center'
        });
        drawMathSafe(ctx, '$C_2:\\,0 \\le x_{\\text{put}} \\le 1$', mapX(-1) - 10, mapY(0.50), {
          size: 10, color: C.put, align: 'right', baseline: 'middle'
        });
        ctx.restore();

        // Discarded corner detaching & tumbling away
        if (isSliced && (1 - pDetach) > 0.01) {
          var tx0 = mapX(-1), ty0 = mapY(1);
          var tx1 = mapX(xAt1), ty1 = mapY(1);
          var tx2 = mapX(-1), ty2 = mapY(yAtNeg1);
          var tcx = (tx0 + tx1 + tx2) / 3;
          var tcy = (ty0 + ty1 + ty2) / 3;
          ctx.save();
          ctx.globalAlpha = clamp01(1.1 - pDetach * 1.1);
          ctx.translate(tcx - 34 * pDetach, tcy + 42 * pDetach * pDetach + 12 * pDetach);
          ctx.rotate(-0.34 * pDetach);
          ctx.translate(-tcx, -tcy);
          ctx.fillStyle = 'rgba(239,83,80,0.34)';
          ctx.strokeStyle = 'rgba(239,83,80,0.8)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(tx0, ty0); ctx.lineTo(tx1, ty1); ctx.lineTo(tx2, ty2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // C3 Laser Guillotine & Pentagon Vertices
        if (knifeProg > 0.01) {
          ctx.save();
          ctx.globalAlpha = clamp01(knifeProg * 2.0);
          var xLineA = -1.24;
          var yLineA = (0.30 - 0.12 * Math.abs(xLineA)) / psCut;
          var xLineB = 0.08;
          var yLineB = (0.30 - 0.12 * Math.abs(xLineB)) / psCut;
          if (yLineA > yMax) { yLineA = yMax; xLineA = -(0.30 - psCut * yLineA) / 0.12; }
          if (yLineB > yMax) { yLineB = yMax; xLineB = -(0.30 - psCut * yLineB) / 0.12; }

          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.4;
          ctx.setLineDash([7, 4]);
          ctx.beginPath();
          ctx.moveTo(mapX(xLineA), mapY(yLineA));
          ctx.lineTo(mapX(xLineB), mapY(yLineB));
          ctx.stroke();
          ctx.setLineDash([]);

          drawMathSafe(ctx, '$C_3:\\,0.12|x_{\\text{fut}}| + (P/S)x_{\\text{put}} \\le 0.30$', pL + 4, pT + 10, {
            size: 10.5, color: C.up, align: 'left'
          });

          if (isSliced) {
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(mapX(-1), mapY(yAtNeg1), 4.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(mapX(xAt1), mapY(1), 4.2, 0, Math.PI * 2); ctx.fill();
          }
          if (knifeProg > 0.72) {
            drawMathSafe(ctx, '$(-1,\\,0.75)$', mapX(-1) - 6, mapY(0.75), {
              size: 10, color: C.spot, align: 'right', baseline: 'middle'
            });
            drawMathSafe(ctx, '$(-0.50,\\,1)$', mapX(-0.50), mapY(1) - 13, {
              size: 10, color: C.spot, align: 'center'
            });
          }
          ctx.restore();

          if (q > 0.65 && q < 0.76 && typeof root.drawImpactFlash === 'function') {
            var fCut = seg(q, 0.65, 0.76);
            root.drawImpactFlash(ctx, mapX(-0.50), mapY(1.0), 30, fCut, { color: C.up, sparks: 7 });
            root.drawImpactFlash(ctx, mapX(-1.0), mapY(0.75), 26, fCut, { color: C.spot, sparks: 6 });
          }
        }

        // Active Cyan Portfolio Bead (Acts 2 & 3)
        var beadX = -0.40, beadY = 0.40;
        if (q >= 0.28) {
          if (q < 0.64) {
            beadX = lerp(-0.40, -1.0, pPush);
            beadY = lerp(0.40, 1.0, pPush);
          } else if (q < 0.76) {
            var pSnapIn = easeOutCubic(seg(q, 0.64, 0.74));
            beadX = -1.0;
            beadY = lerp(1.0, 0.75, pSnapIn);
          } else {
            // Glide smoothly along freshly cut edge (-1, 0.75) -> (-0.50, 1) -> (-0.65, 0.925)
            if (pGlide <= 0.65) {
              var g1 = pGlide / 0.65;
              beadX = lerp(-1.0, -0.50, g1);
              beadY = lerp(0.75, 1.0, g1);
            } else {
              var g2 = (pGlide - 0.65) / 0.35;
              beadX = lerp(-0.50, -0.72, g2);
              beadY = lerp(1.0, 0.89, g2);
            }
          }

          var bxPx = mapX(beadX), byPx = mapY(beadY);

          // Right-Side 3,000万 (30%) Dual-Fluid Margin Tank
          var tankX = 548, tankY = 76, tankW = 78, tankH = 290;
          var maxPct = 0.40;
          function pctToY(pct) { return tankY + tankH - (Math.min(maxPct, Math.max(0, pct)) / maxPct) * tankH; }

          var futCost = 0.12 * Math.abs(beadX);
          var putCost = ps * beadY;
          var totCost = futCost + putCost;
          var overBudget = totCost > 0.305;

          ctx.save();
          ctx.globalAlpha = pTankIn;

          // Conduit pipe connecting active bead to right tank
          ctx.strokeStyle = overBudget ? 'rgba(239,83,80,0.65)' : 'rgba(56,189,248,0.45)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(bxPx, byPx);
          ctx.lineTo(tankX - 8, pctToY(totCost));
          ctx.stroke();
          ctx.setLineDash([]);

          // Tank vessel outline
          ctx.fillStyle = 'rgba(15,23,42,0.82)';
          ctx.strokeStyle = overBudget ? C.up : 'rgba(148,163,184,0.45)';
          ctx.lineWidth = overBudget ? 2.0 : 1.4;
          ctx.fillRect(tankX, tankY, tankW, tankH);
          ctx.strokeRect(tankX, tankY, tankW, tankH);

          // Blue fluid (Futures 12% margin) at bottom
          var yBot = pctToY(0);
          var yFutTop = pctToY(futCost);
          ctx.fillStyle = 'rgba(56,189,248,0.62)';
          ctx.fillRect(tankX + 2, yFutTop, tankW - 4, yBot - yFutTop);

          // Purple fluid (Option P/S premium) stacked on top
          var yTotTop = pctToY(totCost);
          ctx.fillStyle = overBudget ? 'rgba(239,83,80,0.72)' : 'rgba(167,139,250,0.68)';
          ctx.fillRect(tankX + 2, yTotTop, tankW - 4, yFutTop - yTotTop);

          // Crisp laser-flat liquid top surface line
          ctx.strokeStyle = overBudget ? C.up : C.spot;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(tankX + 1, yTotTop);
          ctx.lineTo(tankX + tankW - 1, yTotTop);
          ctx.stroke();

          // 30% (3,000万) Red Valve Line
          var y30 = pctToY(0.30);
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.0;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(tankX - 10, y30);
          ctx.lineTo(tankX + tankW + 10, y30);
          ctx.stroke();
          ctx.setLineDash([]);

          drawTag(ctx, '30% 红线', tankX + tankW * 0.5, y30 - 12, { size: 10, color: C.up, align: 'center' });
          drawTag(ctx, '3,000万', tankX + tankW * 0.5, tankY - 14, { size: 10.5, color: C.text, align: 'center' });

          // Live fluid component labels (exact integer sum so stacked bars always match total)
          var futPctInt = Math.round(futCost * 100);
          var putPctInt = Math.round(putCost * 100);
          var totPctStr = (futPctInt + putPctInt).toFixed(1) + '%';

          if (yBot - yFutTop > 15) {
            drawTag(ctx, '期货 ' + futPctInt + '%', tankX + tankW * 0.5, (yBot + yFutTop) * 0.5, {
              size: 10, color: '#e0f2fe', align: 'center', mono: true
            });
          }
          if (yFutTop - yTotTop > 15) {
            drawTag(ctx, '期权 ' + putPctInt + '%', tankX + tankW * 0.5, (yFutTop + yTotTop) * 0.5, {
              size: 10, color: '#f3e8ff', align: 'center', mono: true
            });
          }

          // Total percentage & P/S readout below tank
          drawTag(ctx, totPctStr + (overBudget ? ' 超限!' : ''), tankX + tankW * 0.5, tankY + tankH + 16, {
            size: 11.5, color: overBudget ? C.up : C.spot, align: 'center', mono: true
          });
          drawMathSafe(ctx, '$P/S=' + (ps * 100).toFixed(0) + '\\%$', tankX + tankW * 0.5, tankY + tankH + 34, {
            size: 10, color: C.put, align: 'center'
          });

          // Guarded Impact Flash on 30% valve when fluid bursts past 30%
          if (q > 0.58 && q < 0.68 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, tankX + tankW * 0.5, y30, 34, seg(q, 0.58, 0.68), { color: C.up, sparks: 8 });
          }

          // Draw active cyan bead on top
          ctx.fillStyle = overBudget ? C.up : C.fut;
          ctx.strokeStyle = C.bg;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(bxPx, byPx, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          drawPill(ctx, bxPx + 8, byPx - 19, 64, 16, 4);
          drawMathSafe(ctx, '$(' + beadX.toFixed(2) + ',' + beadY.toFixed(2) + ')$', bxPx + 40, byPx - 11, {
            size: 9.5, color: overBudget ? C.up : C.fut, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // C8 L1 Turnover Linearization (p in 0.78..1.00)
        if (p >= 0.78) {
          var pAnchor = easeOutCubic(seg(p, 0.78, 0.85));
          var pDecomp = easeInOutCubic(seg(p, 0.85, 0.93));
          var pC8Formula = easeOutCubic(seg(p, 0.90, 0.98));

          var xPrevPx = mapX(-0.20);
          var xNextPx = mapX(-0.72);
          var yNextPx = mapY(0.89);

          // 0.78..0.85: Gold anchor dot x_{t-1}^{eff} = (-0.20, 0) drops into Q-II
          if (pAnchor > 0.01) {
            var handTopY = mapY(0.45);
            var dropY = lerp(handTopY, oy, pAnchor);

            ctx.save();
            ctx.globalAlpha = pAnchor;
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(xPrevPx, handTopY);
            ctx.lineTo(xPrevPx, dropY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = C.spot;
            ctx.strokeStyle = C.bg;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(xPrevPx, dropY, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            if (pAnchor > 0.20) {
              drawPill(ctx, xPrevPx - 58, oy + 10, 116, 17, 4);
              drawMathSafe(ctx, '$x_{t-1}^{\\text{eff}}=(-0.20,0)$', xPrevPx, oy + 18.5, {
                size: 9.5, color: C.spot, align: 'center', baseline: 'middle'
              });
            }
            ctx.restore();
          }

          // 0.85..0.93: Orthogonal turnover decomposition arrows u_fut^- & u_put^+
          if (pDecomp > 0.01) {
            var hProg = clamp01(pDecomp / 0.55);
            var vProg = clamp01((pDecomp - 0.35) / 0.65);

            ctx.save();
            if (hProg > 0.01) {
              var curX = lerp(xPrevPx, xNextPx, hProg);
              ctx.strokeStyle = C.up;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(xPrevPx, oy);
              ctx.lineTo(curX, oy);
              ctx.stroke();
              if (hProg > 0.15) {
                drawArrowHead(ctx, xPrevPx, oy, curX, oy, 6.5, C.up);
              }
              if (hProg > 0.55) {
                var midHx = (xPrevPx + xNextPx) * 0.5;
                ctx.save();
                ctx.globalAlpha = clamp01((hProg - 0.55) / 0.45);
                drawPill(ctx, midHx - 40, oy - 25, 80, 16, 4);
                drawMathSafe(ctx, '$u_{\\text{fut}}^- = 0.52$', midHx, oy - 17, {
                  size: 9.5, color: C.up, align: 'center', baseline: 'middle'
                });
                ctx.restore();
              }
            }

            if (vProg > 0.01) {
              var curY = lerp(oy, yNextPx, vProg);
              ctx.strokeStyle = C.down;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(xNextPx, oy);
              ctx.lineTo(xNextPx, curY);
              ctx.stroke();
              if (vProg > 0.15) {
                drawArrowHead(ctx, xNextPx, oy, xNextPx, curY, 6.5, C.down);
              }
              if (vProg > 0.55) {
                var midVy = (oy + yNextPx) * 0.5 + 8;
                ctx.save();
                ctx.globalAlpha = clamp01((vProg - 0.55) / 0.45);
                drawPill(ctx, xNextPx + 7, midVy - 8, 82, 16, 4);
                drawMathSafe(ctx, '$u_{\\text{put}}^+ = 0.89$', xNextPx + 48, midVy, {
                  size: 9.5, color: C.down, align: 'center', baseline: 'middle'
                });
                ctx.restore();
              }
            }
            ctx.restore();
          }

          // 0.90..1.00: C8 formula callout in open Quadrant I area (x: 362..528, y: 174..250)
          if (pC8Formula > 0.01) {
            ctx.save();
            ctx.globalAlpha = pC8Formula;
            drawPill(ctx, 362, 174, 166, 76, 6, 'rgba(11,15,25,0.92)');
            ctx.strokeStyle = 'rgba(247,183,49,0.45)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') {
              ctx.roundRect(362, 174, 166, 76, 6);
            } else {
              ctx.rect(362, 174, 166, 76);
            }
            ctx.stroke();

            drawTag(ctx, 'C8 · L1 换手线性化', 445, 188, {
              size: 10, color: C.spot, align: 'center'
            });
            drawMathSafe(ctx, '$x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-$', 445, 207, {
              size: 9.8, color: C.text, align: 'center'
            });
            drawMathSafe(ctx, '$\\|x_t - x_{t-1}^{\\text{eff}}\\|_1 = u_t^+ + u_t^-$', 445, 224, {
              size: 9.8, color: C.spot, align: 'center'
            });
            drawMathSafe(ctx, '$u_t^+,\\,u_t^- \\ge 0$', 445, 240, {
              size: 9.5, color: C.title, align: 'center'
            });
            ctx.restore();
          }
        }

        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }
        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
