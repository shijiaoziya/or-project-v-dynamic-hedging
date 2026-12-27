/**
 * Scene 44 Studio (#w-ablation-vss-regimes) — 消融阶梯与四周期
 * Single-Focal-Point Cinema Overhaul (zoom = 1.0, full open axes from t = 0,
 * ZERO static PPT cards, ZERO side-by-side sprawl, ONE lit focal point per beat):
 *   - Act 1 (0.00..0.42): Full-screen SR-only staircase (0.412 -> 0.412 -> 0.461 -> 0.614,
 *                         ghost OOS 0.887 cap) lighting strictly 1 bar per beat (inactive
 *                         bars dimmed to <= 0.15 opacity), then morphing via
 *                         window.tweenTransform into a tiny top-left `SR 0.614` corner chip.
 *   - Act 2 (0.44..1.00): Full-screen 4 Market Regimes (2018 熊市, 2020 疫情, 21-23 结构,
 *                         24-26 慢牛) appearing one-by-one with strictly 1 lit regime at a
 *                         time (inactive dimmed to 0.14), climaxing on the 2020 疫情 spotlight
 *                         with the drawdown bar physically compressing in half (-17.13% -> -9.38%)
 *                         and ONE headline callout: VSS = +0.63%.
 *
 * Registers: window.SCENE_STUDIO['w-ablation-vss-regimes']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    fut: '#38bdf8',
    model: '#f8fafc',
    up: '#ef5350',
    down: '#26a69a',
    muted: '#64748b',
    slate: '#94a3b8',
    text: '#e2e8f0',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.34)',
    pillBg: 'rgba(11,15,25,0.95)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  // Verified Full-Sample (1,995d) SR Ablation Ladder (study_guide.md §5.3 + champion_v3_summary.csv)
  // All 4 bars complete cleanly by p=0.165 (+ OOS 0.887 by p=0.175) so Frame 1 (p=0.18) shows the full 4-bar step-up
  var ABLATION_STEPS = [
    { tag: '裸现货', sr: 0.4124, prevSr: 0.0, col: C.spot, a: 0.00, b: 0.04, litEnd: 0.04 },
    { tag: '基准EV', sr: 0.4124, prevSr: 0.4124, col: '#94a3b8', a: 0.04, b: 0.08, litEnd: 0.08 },
    { tag: 'DRO', sr: 0.4609, prevSr: 0.4124, col: C.fut, a: 0.08, b: 0.12, litEnd: 0.12 },
    { tag: 'FHS滞回', sr: 0.6137, prevSr: 0.4609, col: C.model, a: 0.12, b: 0.165, litEnd: 0.39 }
  ];

  // Verified 4-Regime cumulative returns & max drawdowns (study_guide.md §5.3 + screenplay)
  var REGIMES = [
    { yearMath: '2018', tag: '熊市', sRet: -15.24, sDd: -23.63, mRet: -11.41, mDd: -20.31, a: 0.44, b: 0.475, litEnd: 0.51 },
    { yearMath: '2020', tag: '疫情', sRet: 0.42, sDd: -17.13, mRet: 13.47, mDd: -9.38, a: 0.51, b: 0.54, litEnd: 0.585 },
    { yearMath: '21\\text{-}23', tag: '结构', sRet: 10.04, sDd: -11.10, mRet: 11.26, mDd: -11.10, a: 0.585, b: 0.615, litEnd: 0.655 },
    { yearMath: '24\\text{-}26', tag: '慢牛', sRet: 28.07, sDd: -13.61, mRet: 31.32, mDd: -13.61, a: 0.655, b: 0.685, litEnd: 0.73 }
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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var plain = String(expr).replace(/[$\\{}]/g, '');
    drawTag(ctx, plain, x, y, opts);
    return { width: plain.length * ((opts && opts.size) || 10) * 0.6, height: ((opts && opts.size) || 10) };
  }

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    var r = radius || 5;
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
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMathPill(ctx, expr, cx, cy, opts) {
    var o = opts || {};
    var sz = o.size || 11;
    var padX = o.padX || 8;
    var padY = o.padY || 4;
    var m = (typeof root.measureMath === 'function')
      ? root.measureMath(ctx, expr, { size: sz, weight: o.weight || 'bold' })
      : { width: String(expr).length * sz * 0.55, height: sz };
    var pw = m.width + padX * 2;
    var ph = Math.max(18, m.height + padY * 2);
    drawPill(ctx, cx - pw * 0.5, cy - ph * 0.5, pw, ph, o.bg || C.pillBg, o.border || 'rgba(148,163,184,0.40)', o.radius || 5);
    drawMathSafe(ctx, expr, cx, cy, {
      size: sz,
      color: o.color || C.text,
      align: 'center',
      baseline: 'middle',
      weight: o.weight || 'bold'
    });
    return { w: pw, h: ph };
  }

  function getActiveAblationIdx(p) {
    for (var i = ABLATION_STEPS.length - 1; i >= 0; i--) {
      if (p >= ABLATION_STEPS[i].a) return i;
    }
    return 0;
  }

  // Act 1: Full-screen SR-only staircase -> morphs cleanly into tiny top-left `SR 0.614` corner chip
  function drawAct1Staircase(ctx, rect, p, shrinkP) {
    var chartAlpha = clamp01(1 - shrinkP * 1.45);
    var chipAlpha = clamp01((shrinkP - 0.55) / 0.45);

    // 1) Full-screen SR Staircase (fades completely to 0 before Act 2 opens — NEVER side-by-side!)
    if (chartAlpha > 0.01) {
      var x0 = rect.x;
      var y0 = rect.y;
      var rw = rect.w;
      var rh = rect.h;
      var baseY = y0 + rh;
      var maxSR = 0.95;
      var activeIdx = getActiveAblationIdx(p);

      ctx.save();
      ctx.globalAlpha *= chartAlpha;

      // Clean open SR Y-axis & gridlines (visible at 100% from t = 0)
      var srTicks = [0.0, 0.3, 0.6, 0.9];
      for (var ti = 0; ti < srTicks.length; ti++) {
        var sv = srTicks[ti];
        var ty = baseY - (sv / maxSR) * rh;
        ctx.strokeStyle = sv === 0 ? C.axis : C.grid;
        ctx.lineWidth = sv === 0 ? 1.3 : 1;
        ctx.beginPath();
        ctx.moveTo(x0, ty);
        ctx.lineTo(x0 + rw, ty);
        ctx.stroke();

        drawMathSafe(ctx, sv.toFixed(1), x0 - 8, ty, {
          size: 10.5,
          color: sv === 0 ? C.slate : C.muted,
          align: 'right',
          baseline: 'middle'
        });
      }

      // Left vertical spine
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0, baseY);
      ctx.stroke();

      drawMathSafe(ctx, '\\text{SR}', x0 - 6, y0 - 16, {
        size: 11.5,
        color: C.text,
        align: 'right',
        baseline: 'middle',
        weight: 'bold'
      });

      var slotW = rw / ABLATION_STEPS.length;
      var barW = Math.min(78, slotW * 0.52);
      var allDone = p >= 0.165;

      for (var i = 0; i < ABLATION_STEPS.length; i++) {
        var stp = ABLATION_STEPS[i];
        var cx = x0 + (i + 0.5) * slotW;
        var bx = cx - barW * 0.5;
        var isLit = (i === activeIdx);
        var isBuilt = (p >= stp.b);

        // X-axis micro-tags visible from t = 0; once all 4 complete, every bar label is crisp
        drawTag(ctx, stp.tag, cx, baseY + 20, {
          size: 12,
          color: (isLit || allDone) ? (i === 3 ? C.model : stp.col) : (isBuilt ? 'rgba(226,232,240,0.55)' : 'rgba(148,163,184,0.28)'),
          weight: (isLit || (allDone && i === 3)) ? '700' : '600'
        });

        if (p < stp.a && i > 0) continue;

        var pRise = easeOutCubic(seg(p, stp.a, stp.b));
        if (i === 0 && pRise < 0.08) pRise = 0.08;

        // Physically stack lift delta atop previous stage height
        var inheritedSr = i === 0 ? stp.sr * pRise : stp.prevSr;
        var deltaSr = i === 0 ? 0 : Math.max(0, stp.sr - stp.prevSr) * pRise;
        var baseH = (inheritedSr / maxSR) * rh * (i === 0 ? 1 : clamp01(pRise * 2.2));
        var liftH = (deltaSr / maxSR) * rh;
        var totalH = baseH + liftH;
        var topY = baseY - totalH;

        // Sequential build spotlight -> complete 4-bar Sharpe step-up once all 4 finish at p=0.165
        var barAlpha = isLit ? 1.0 : (allDone ? (i === 2 ? 0.86 : (i === 0 ? 0.80 : 0.72)) : 0.45);

        ctx.save();
        ctx.globalAlpha *= barAlpha;

        // Step connector hairline from previous bar into current bar
        if (i > 0 && (isLit || allDone) && pRise > 0.2) {
          var prevCx = x0 + (i - 0.5) * slotW + barW * 0.5;
          var prevY = baseY - (stp.prevSr / maxSR) * rh;
          ctx.strokeStyle = isLit ? 'rgba(148,163,184,0.45)' : 'rgba(148,163,184,0.26)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(prevCx, prevY);
          ctx.lineTo(bx, prevY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Inherited base block
        if (baseH > 0.5) {
          ctx.fillStyle = i === 0 ? C.spot : (i === 1 ? '#94a3b8' : (i === 2 ? 'rgba(56,189,248,0.42)' : 'rgba(248,250,252,0.55)'));
          ctx.fillRect(bx, baseY - baseH, barW, baseH);
        }

        // Physically stacked lift cap
        if (liftH > 0.5) {
          if (i === 3 && isLit) {
            ctx.shadowColor = 'rgba(247,183,49,0.55)';
            ctx.shadowBlur = 14;
          }
          ctx.fillStyle = stp.col;
          ctx.fillRect(bx, topY, barW, liftH);
          ctx.shadowBlur = 0;

          // Clean seam line between inherited base and new module lift
          ctx.strokeStyle = C.bg;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(bx, baseY - baseH);
          ctx.lineTo(bx + barW, baseY - baseH);
          ctx.stroke();
        }

        // Ghost OOS 0.887 crown atop Stage 3 (locks cleanly by p=0.175 before Frame 1 p=0.18!)
        var pOos = i === 3 ? easeOutCubic(seg(p, 0.155, 0.175)) : 0;
        if (i === 3 && pOos > 0.02) {
          var oosY = baseY - (0.8867 / maxSR) * rh;
          var curOosY = lerp(topY, oosY, pOos);
          var capH = Math.max(0, topY - curOosY);
          ctx.fillStyle = 'rgba(247,183,49,0.16)';
          ctx.fillRect(bx, curOosY, barW, capH);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(bx, curOosY, barW, capH);
          ctx.setLineDash([]);

          var oosLblA = clamp01((pOos - 0.85) / 0.15);
          if (isLit && oosLblA > 0.02) {
            ctx.save();
            ctx.globalAlpha *= oosLblA;
            drawMathSafe(ctx, '\\text{OOS}\\;0.887', cx, oosY - 14, {
              size: 12,
              color: C.spot,
              align: 'center',
              baseline: 'middle',
              weight: 'bold'
            });
            ctx.restore();
          }
        }

        // Crisp SR readout on every built/active bar (live during rise, locked at true final SR once complete)
        var lblA = (p > 0.005) ? clamp01(pRise / 0.15) : 0;
        var liveSr = pRise >= 0.98 ? stp.sr : ((totalH / rh) * maxSR);
        if ((isLit || isBuilt || allDone) && lblA > 0.02) {
          ctx.save();
          ctx.globalAlpha *= lblA;
          if (i === 3 && pOos > 0.05) {
            drawMathPill(ctx, liveSr.toFixed(3), cx, topY - 13, {
              size: 13,
              color: C.model,
              bg: C.pillBg,
              border: 'rgba(247,183,49,0.60)',
              padX: 7,
              padY: 3
            });
          } else {
            drawMathSafe(ctx, liveSr.toFixed(3), cx, topY - 14, {
              size: isLit ? 14 : 12,
              color: i === 3 ? C.model : stp.col,
              align: 'center',
              baseline: 'middle',
              weight: 'bold'
            });
          }
          ctx.restore();
        }

        ctx.restore();
      }

      ctx.restore();
    }

    // 2) Docked tiny top-left corner chip (`SR 0.614`) persisting quietly in Act 2
    if (chipAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha *= chipAlpha;
      drawPill(ctx, rect.x, rect.y, rect.w, rect.h, 'rgba(15,23,42,0.88)', 'rgba(247,183,49,0.45)', 5);
      drawMathSafe(ctx, '\\text{SR}\\;0.614', rect.x + rect.w * 0.5, rect.y + rect.h * 0.5, {
        size: 11,
        color: C.spot,
        align: 'center',
        baseline: 'middle',
        weight: 'bold'
      });
      ctx.restore();
    }
  }

  function getActiveRegimeIdx(p) {
    if (p >= 0.73) return 1; // Climax spotlight returns to 2020 疫情
    for (var i = REGIMES.length - 1; i >= 0; i--) {
      if (p >= REGIMES[i].a) return i;
    }
    return 0;
  }

  // Act 2: Full-screen 4 Market Regimes appearing one-by-one (ONE lit at a time) -> 2020 climax
  function drawAct2Regimes(ctx, p) {
    var pEnter = easeOutCubic(seg(p, 0.42, 0.48));
    if (pEnter <= 0.01) return;

    var rx0 = 84;
    var rw = 592; // x = 84..676, centered & strictly clear of top-right || pause icon (x=702..730)
    var gw = rw / 4;
    var rZero = 232;
    var scaleR = 4.15; // px per 1%

    var isClimax = (p >= 0.73);
    var activeIdx = getActiveRegimeIdx(p);
    var pShrinkDd = easeInOutCubic(seg(p, 0.75, 0.86));
    var pClimaxBadge = easeOutCubic(seg(p, 0.84, 0.91));

    ctx.save();
    ctx.globalAlpha *= pEnter;

    // Clean full-screen horizontal gridlines & Y-ticks (-30% .. +30%)
    var rTicks = [-30, -15, 0, 15, 30];
    for (var ti = 0; ti < rTicks.length; ti++) {
      var rv = rTicks[ti];
      var ry = rZero - rv * scaleR;
      ctx.strokeStyle = rv === 0 ? C.axis : C.grid;
      ctx.lineWidth = rv === 0 ? 1.3 : 1;
      ctx.beginPath();
      ctx.moveTo(rx0, ry);
      ctx.lineTo(rx0 + rw, ry);
      ctx.stroke();

      var tExpr = (rv > 0 ? '+' : '') + rv + '\\%';
      drawMathSafe(ctx, tExpr, rx0 - 8, ry, {
        size: 10,
        color: rv === 0 ? C.slate : C.muted,
        align: 'right',
        baseline: 'middle'
      });
    }

    // Left vertical axis spine + minimal `+收益` / `-回撤` Y-axis semantic hints
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(rx0, rZero - 35 * scaleR);
    ctx.lineTo(rx0, rZero + 31 * scaleR);
    ctx.stroke();

    drawTag(ctx, '+收益', rx0 - 8, rZero - 35 * scaleR - 12, {
      size: 10,
      color: C.slate,
      align: 'right',
      weight: '700'
    });
    drawTag(ctx, '-回撤', rx0 - 8, rZero + 31 * scaleR + 12, {
      size: 10,
      color: C.down,
      align: 'right',
      weight: '700'
    });

    // Top summary bar: in Climax (p >= 0.73), show `VSS = +0.63%（2020 尾部价值）` cleanly beside `SR 0.614`
    if (isClimax && pClimaxBadge > 0.02) {
      var vssExpr = '\\text{VSS}=+0.63\\%\\text{（2020 尾部价值）}';
      var vssSz = 11;
      var vssM = (typeof root.measureMath === 'function')
        ? root.measureMath(ctx, vssExpr, { size: vssSz, weight: 'bold' })
        : { width: 196, height: 12 };
      var vssX = 132;
      var vssY = 14;
      var vssW = vssM.width + 18;
      var vssH = 24;
      ctx.save();
      ctx.globalAlpha *= pClimaxBadge;
      drawPill(ctx, vssX, vssY, vssW, vssH, 'rgba(15,23,42,0.92)', 'rgba(247,183,49,0.75)', 5);
      drawMathSafe(ctx, vssExpr, vssX + vssW * 0.5, vssY + vssH * 0.5, {
        size: vssSz,
        color: C.spot,
        align: 'center',
        baseline: 'middle',
        weight: 'bold'
      });
      ctx.restore();
    }

    // Draw 4 regime columns sequentially — spotlight active regime while keeping context legible!
    for (var r = 0; r < REGIMES.length; r++) {
      var rg = REGIMES[r];
      var colCenter = rx0 + (r + 0.5) * gw;
      var isLit = (r === activeIdx);
      var isCovid = (r === 1);

      // Regime bottom label: bright when lit, clearly legible in Frame 3 climax (0.74) and soft context during sweep (0.42)
      var inactiveLblCol = isClimax ? 'rgba(226,232,240,0.74)' : 'rgba(148,163,184,0.42)';
      drawMathSafe(ctx, rg.yearMath, colCenter - 16, 396, {
        size: 11,
        color: isLit ? (isCovid && isClimax ? C.spot : C.text) : inactiveLblCol,
        align: 'center',
        baseline: 'middle',
        weight: 'bold'
      });
      drawTag(ctx, rg.tag, colCenter + 22, 396, {
        size: 11,
        color: isLit ? (isCovid && isClimax ? C.spot : C.slate) : inactiveLblCol,
        weight: isLit ? '700' : '600'
      });

      if (p < rg.a) continue;

      var barW = 30;
      var barGap = 10;
      var sX = colCenter - barW - barGap * 0.5;
      var mX = colCenter + barGap * 0.5;

      // Minimal inline `现货` / `模型` footers rendered crisply under WHICHEVER regime pair is active
      if (isLit) {
        var footY = (rg.mRet < 0) ? (rZero - 12) : 368;
        drawTag(ctx, '现货', sX + barW * 0.5, footY, {
          size: 10,
          color: C.spot,
          weight: '600'
        });
        drawTag(ctx, '模型', mX + barW * 0.5, footY, {
          size: 10,
          color: C.model,
          weight: '600'
        });
      }

      var pCol = easeOutCubic(seg(p, rg.a, rg.b));
      // Keep inactive regimes clearly legible in Frame 3 climax (0.48) while 2020 shines at 1.0!
      var colAlpha = isLit ? 1.0 : (isClimax ? 0.48 : 0.28);

      ctx.save();
      ctx.globalAlpha *= pCol * colAlpha;

      // Subtle vertical spotlight column aura during 2020 Climax
      if (isCovid && isClimax) {
        var auraA = 0.08 * easeOutCubic(seg(p, 0.73, 0.80));
        ctx.fillStyle = 'rgba(247,183,49,' + auraA.toFixed(3) + ')';
        ctx.fillRect(colCenter - gw * 0.44, 62, gw * 0.88, 314);
      }

      // 1) Drawdown bars below 0% axis
      var sDdH = Math.abs(rg.sDd) * scaleR * pCol;
      var rawMDdPct = Math.abs(rg.mDd);
      // In 2020 climax, physically animate the Model drawdown compressing in half: -17.13% -> -9.38%
      var animMDdPct = (isCovid && p >= 0.73)
        ? lerp(Math.abs(rg.sDd), rawMDdPct, pShrinkDd)
        : (isCovid ? Math.abs(rg.sDd) : rawMDdPct);
      var mDdH = animMDdPct * scaleR * pCol;

      // Spot drawdown bar (faint teal reference)
      ctx.fillStyle = 'rgba(38,166,154,0.28)';
      ctx.fillRect(sX, rZero, barW, sDdH);

      // In 2020 climax, show dashed ghost footprint of original -17.13% drawdown on Model bar
      if (isCovid && isClimax && pShrinkDd > 0.02) {
        var fullDdH = Math.abs(rg.sDd) * scaleR;
        ctx.save();
        ctx.strokeStyle = 'rgba(38,166,154,0.45)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(mX, rZero, barW, fullDdH);
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Model drawdown bar
      ctx.fillStyle = 'rgba(38,166,154,0.72)';
      ctx.fillRect(mX, rZero, barW, mDdH);

      // Crisp bottom tick on Model drawdown bar (only when lit so inactive regimes stay <= 0.14)
      if (isLit) {
        ctx.strokeStyle = C.down;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mX, rZero + mDdH);
        ctx.lineTo(mX + barW, rZero + mDdH);
        ctx.stroke();
      }

      // Upward physical compression arrow + `-9.38%` & `回撤减半` cleanly OUTSIDE the dashed box to the right!
      if (isCovid && isClimax && pShrinkDd > 0.08) {
        var fullBotY = rZero + Math.abs(rg.sDd) * scaleR;
        var curBotY = rZero + mDdH;
        var arrowX = mX + barW + 10;
        if (fullBotY - curBotY > 8) {
          ctx.save();
          ctx.strokeStyle = C.spot;
          ctx.fillStyle = C.spot;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(arrowX, fullBotY - 2);
          ctx.lineTo(arrowX, curBotY + 4);
          ctx.stroke();
          // Arrowhead pointing UP
          ctx.beginPath();
          ctx.moveTo(arrowX, curBotY);
          ctx.lineTo(arrowX - 4.5, curBotY + 7);
          ctx.lineTo(arrowX + 4.5, curBotY + 7);
          ctx.closePath();
          ctx.fill();

          if (pClimaxBadge > 0.02) {
            ctx.globalAlpha *= pClimaxBadge;
            // `-9.38%` aligned with the compressed bar tip, strictly clear right of dashed box (`x = arrowX + 7 = 358`)
            drawMathSafe(ctx, '-9.38\\%', arrowX + 7, curBotY, {
              size: 11,
              color: C.down,
              align: 'left',
              baseline: 'middle',
              weight: 'bold'
            });
            drawTag(ctx, '回撤减半', arrowX + 7, curBotY + 18, {
              size: 10,
              color: C.spot,
              align: 'left',
              weight: '700'
            });
          }
          ctx.restore();
        }
        // Subtle golden flash right when 2020 drawdown snaps in half
        if (typeof root.drawImpactFlash === 'function') {
          var fProg = seg(p, 0.84, 0.90);
          if (fProg > 0 && fProg < 1) {
            root.drawImpactFlash(ctx, mX + barW * 0.5, curBotY, 24, fProg, {
              color: C.spot,
              sparks: 6
            });
          }
        }
      }

      // 2) Cumulative Return bars (Spot gold left, Model ivory right)
      var sRetH = Math.abs(rg.sRet) * scaleR * pCol;
      var mRetH = Math.abs(rg.mRet) * scaleR * pCol;

      if (rg.sRet >= 0) {
        ctx.fillStyle = C.spot;
        ctx.fillRect(sX, rZero - Math.max(2, sRetH), barW, Math.max(2, sRetH));
      } else if (isLit || isClimax) {
        ctx.fillStyle = 'rgba(247,183,49,0.85)';
        ctx.fillRect(sX + 4, rZero, barW - 8, sRetH);
      }

      if (rg.mRet >= 0) {
        ctx.save();
        if (isLit) {
          ctx.shadowColor = isCovid && isClimax ? 'rgba(247,183,49,0.55)' : 'rgba(248,250,252,0.30)';
          ctx.shadowBlur = isCovid && isClimax ? 14 : 6;
        }
        ctx.fillStyle = C.model;
        ctx.fillRect(mX, rZero - mRetH, barW, mRetH);
        ctx.restore();
      } else if (isLit || isClimax) {
        // 2018 negative return bar
        ctx.fillStyle = C.model;
        ctx.fillRect(mX + 4, rZero, barW - 8, mRetH);
      }

      // 3) Single-Focal Numeric Readout (ONLY on the currently lit regime once locked!)
      var lockA = clamp01((pCol - 0.88) / 0.12);
      if (isLit && lockA > 0.02) {
        ctx.save();
        ctx.globalAlpha *= lockA;

        if (rg.mRet >= 0) {
          // ALWAYS keep the bar's own return (`+13.47%` on 2020!) cleanly above the white Model bar
          drawMathPill(ctx, '+' + rg.mRet.toFixed(2) + '\\%', mX + barW * 0.5, rZero - mRetH - 16, {
            size: isCovid && isClimax ? 12.5 : 11.5,
            color: C.model,
            bg: C.pillBg,
            border: isCovid && isClimax ? 'rgba(247,183,49,0.85)' : 'rgba(248,250,252,0.40)',
            padX: isCovid && isClimax ? 8 : 6,
            padY: isCovid && isClimax ? 4 : 3
          });
        } else {
          // 2018 Bear Market spotlight: `-11.41%` cleanly BELOW the entire negative bar (ZERO collision)
          var lowestNegY = rZero + Math.abs(rg.sDd) * scaleR;
          var pillY = lowestNegY + 18;
          ctx.strokeStyle = 'rgba(248,250,252,0.45)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(mX + barW * 0.5, rZero + mRetH + 1);
          ctx.lineTo(mX + barW * 0.5, pillY - 10);
          ctx.stroke();
          ctx.setLineDash([]);

          drawMathPill(ctx, rg.mRet.toFixed(2) + '\\%', colCenter + 4, pillY, {
            size: 11.5,
            color: C.model,
            bg: C.pillBg,
            border: 'rgba(248,250,252,0.50)',
            padX: 7,
            padY: 3.5
          });
        }

        ctx.restore();
      }

      ctx.restore();
    }

    ctx.restore();
  }

  root.SCENE_STUDIO['w-ablation-vss-regimes'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: 370, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 370, cy: 210, zoom: 1.0 }
    ];

    var act1From = { x: 76, y: 54, w: 592, h: 298 };
    var act1Chip = { x: 26, y: 14, w: 94, h: 24 };

    var SUBTITLES = [
      {
        p0: 0.00, p1: 0.42,
        text: '把各模块逐层叠加到消融阶梯上：裸现货全样本夏普是 $0.412$，纯点期望基准因抹平左尾直接锁零，加入分布鲁棒 DRO 后升至 $0.461$，再叠加两期前瞻与滞回带跃升到 $0.614$，严格样本外更达到 $0.887$。'
      },
      {
        p0: 0.42, p1: 0.73,
        text: '放到四大市场周期里逐段检验：2018 年熊市帮底仓少亏近四个点，2020 年疫情脉冲中逆势取得 $+13.47\\%$ 净收益，而在 2021 到 2026 年的结构与慢牛行情中以极低换手稳健跟涨。'
      },
      {
        p0: 0.73, p1: 1.01,
        text: '聚焦最险的 2020 年疫情急跌：最大回撤直接从 $-17.13\\%$ 压缩近半至 $-9.38\\%$，两期随机解相对确定性均值解的 2020 尾部价值 $\\text{VSS}=+0.63\\%$ 切实兑现。'
      }
    ];

    return root.createStudioStage(el, {
      title: '消融阶梯与四周期',
      height: 420,
      duration: 11.5,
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

        var cam = root.applyTrackCamera(ctx, w, h, 740, 420, keyframes, p);
        cam.apply(ctx);

        // Act 1 -> tiny corner chip via window.tweenTransform (starts at 0.39 after full hold!)
        var pShrink = seg(p, 0.39, 0.445);
        if (typeof root.tweenTransform === 'function') {
          root.tweenTransform(ctx, pShrink, act1From, act1Chip, function (c, rect, sp) {
            drawAct1Staircase(c, rect, p, sp);
          });
        } else {
          var sp = easeInOutCubic(pShrink);
          drawAct1Staircase(ctx, {
            x: lerp(act1From.x, act1Chip.x, sp),
            y: lerp(act1From.y, act1Chip.y, sp),
            w: lerp(act1From.w, act1Chip.w, sp),
            h: lerp(act1From.h, act1Chip.h, sp)
          }, p, sp);
        }

        // Act 2: Full-screen 4 Market Regimes -> 2020 Climax
        drawAct2Regimes(ctx, p);

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
