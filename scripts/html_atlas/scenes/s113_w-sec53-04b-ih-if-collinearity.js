/**
 * Scene 113 (#w-sec53-04b-ih-if-collinearity): 跨品种期货选型实证（IH vs IF 与共线性陷阱）
 * Section 5.3.4 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Head-to-head comparison of IH vs IF against 510880 spot:
 *   daily correlation 0.669 vs 0.594 and monthly backwardation -0.16%/月 vs -0.32%/月.
 * Act 2 (p = 0.34..0.68): Mixing IH + IF in one pool — high collinearity causes rapid
 *   flip-flopping between the two futures, sending annual turnover skyrocketing to 58.9x.
 * Act 3 (p = 0.68..1.01): Sharpe ratio collapse (0.083 for mixed IH+IF vs 0.614 for single
 *   IH + ATM put), proving why clean dual-instrument orthogonal division wins.
 *
 * Registers: window.SCENE_STUDIO['w-sec53-04b-ih-if-collinearity']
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
      text: '正面对比上证 50 期货（IH）与沪深 300 期货（IF）：IH 与 510880 现货日度相关性更高（$0.669$ 对比 $0.594$），且月均贴水成本仅 $-0.16\\%/\\text{月}$，只有 IF（$-0.32\\%/\\text{月}$）的一半。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '若把 IH 与 IF 混入同一优化池，两份宽基期货高度共线，微小数值扰动即可让边际性价比互换，诱发优化器在 IH 与 IF 之间高频反复对倒换仓，年化换手率飙升至 $58.9\\times$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '高昂的双边滑点与手续费将混合池夏普比率直接拖垮至 $0.083$；反观「单一低贴水 IH 期货 + 平值认沽期权」正交分工体系，夏普稳居 $0.614$，印证精简架构的不可替代性。'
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

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var r = Math.min(8, w * 0.5, h * 0.5);
    ctx.save();
    ctx.globalAlpha *= a;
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
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.48;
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
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.46;
    var sx = x2 - ux * (hl * 0.72);
    var sy = y2 - uy * (hl * 0.72);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.8;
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

  // Deterministic 18-day collinear flip-flop weight sequence (IH + IF sum stays near -0.45)
  var FLIP_DAYS = [
    { ih: 0.44, ifw: 0.02 },
    { ih: 0.03, ifw: 0.43 },
    { ih: 0.46, ifw: 0.01 },
    { ih: 0.02, ifw: 0.44 },
    { ih: 0.42, ifw: 0.04 },
    { ih: 0.45, ifw: 0.01 },
    { ih: 0.04, ifw: 0.42 },
    { ih: 0.43, ifw: 0.03 },
    { ih: 0.02, ifw: 0.45 },
    { ih: 0.44, ifw: 0.02 },
    { ih: 0.03, ifw: 0.43 },
    { ih: 0.41, ifw: 0.04 },
    { ih: 0.02, ifw: 0.44 },
    { ih: 0.45, ifw: 0.02 },
    { ih: 0.04, ifw: 0.42 },
    { ih: 0.43, ifw: 0.03 },
    { ih: 0.02, ifw: 0.44 },
    { ih: 0.44, ifw: 0.02 }
  ];

  root.SCENE_STUDIO['w-sec53-04b-ih-if-collinearity'] = function (el) {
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

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): Head-to-Head IH vs IF vs 510880 Spot
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          // --- Left Chart: Daily Correlation with 510880 (0.669 vs 0.594) ---
          var lX0 = 64;
          var lX1 = 354;
          var lBaseY = 322;
          var lMaxH = 196; // corresponds to corr = 0.80

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var cGrid = [0.2, 0.4, 0.6, 0.8];
          for (var cg = 0; cg < cGrid.length; cg++) {
            var cgy = lBaseY - (cGrid[cg] / 0.80) * lMaxH;
            ctx.beginPath();
            ctx.moveTo(lX0, cgy);
            ctx.lineTo(lX1, cgy);
            ctx.stroke();
            drawMath(ctx, '$' + cGrid[cg].toFixed(1) + '$', lX0 - 18, cgy, {
              size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(lX0, lBaseY - lMaxH - 12);
          ctx.lineTo(lX0, lBaseY);
          ctx.lineTo(lX1, lBaseY);
          ctx.stroke();

          var pCorr = easeOutCubic(seg(p, 0.04, 0.16));
          var cw1 = 74;
          var cIHx = 112;
          var cIFx = 232;
          var hIH = (0.669 / 0.80) * lMaxH * pCorr;
          var hIF = (0.594 / 0.80) * lMaxH * pCorr;

          var gCIH = ctx.createLinearGradient(0, lBaseY - hIH, 0, lBaseY);
          gCIH.addColorStop(0, C.emerald);
          gCIH.addColorStop(1, 'rgba(52,211,153,0.24)');
          ctx.fillStyle = gCIH;
          ctx.fillRect(cIHx, lBaseY - hIH, cw1, hIH);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(cIHx, lBaseY - hIH, cw1, hIH);

          var gCIF = ctx.createLinearGradient(0, lBaseY - hIF, 0, lBaseY);
          gCIF.addColorStop(0, 'rgba(96,165,250,0.72)');
          gCIF.addColorStop(1, 'rgba(96,165,250,0.20)');
          ctx.fillStyle = gCIF;
          ctx.fillRect(cIFx, lBaseY - hIF, cw1, hIF);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cIFx, lBaseY - hIF, cw1, hIF);

          var pLbl1 = easeOutCubic(seg(p, 0.13, 0.21));
          if (pLbl1 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pLbl1;
            drawMath(ctx, '$0.669$', cIHx + cw1 * 0.5, lBaseY - hIH - 15, {
              size: 14.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$0.594$', cIFx + cw1 * 0.5, lBaseY - hIF - 15, {
              size: 13.6, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'IH（上证 50）', cIHx + cw1 * 0.5, lBaseY + 18, {
              size: 11.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'IF（沪深 300）', cIFx + cw1 * 0.5, lBaseY + 18, {
              size: 11.6, color: C.slate, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // --- Right Chart: Monthly Backwardation (-0.16%/月 vs -0.32%/月) ---
          var rX0 = 434;
          var rX1 = 724;
          var rZeroY = 136;
          var rMaxH = 172; // corresponds to -0.40%/月

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var bGrid = [0.10, 0.20, 0.30, 0.40];
          for (var bg = 0; bg < bGrid.length; bg++) {
            var bgy = rZeroY + (bGrid[bg] / 0.40) * rMaxH;
            ctx.beginPath();
            ctx.moveTo(rX0, bgy);
            ctx.lineTo(rX1, bgy);
            ctx.stroke();
            drawMath(ctx, '$-' + bGrid[bg].toFixed(1) + '\\%$', rX0 - 24, bgy, {
              size: 10.4, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          // Zero baseline at top of downward bleed bars
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(rX0, rZeroY);
          ctx.lineTo(rX1, rZeroY);
          ctx.moveTo(rX0, rZeroY);
          ctx.lineTo(rX0, rZeroY + rMaxH + 10);
          ctx.stroke();
          drawMath(ctx, '$0\\%$', rX0 - 18, rZeroY, {
            size: 10.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          var pBleed = easeOutCubic(seg(p, 0.11, 0.23));
          var bIHx = 480;
          var bIFx = 600;
          var dIH = (0.16 / 0.40) * rMaxH * pBleed; // 68.8 px -> bottom y=205
          var dIF = (0.32 / 0.40) * rMaxH * pBleed; // 137.6 px -> bottom y=274

          var gBIH = ctx.createLinearGradient(0, rZeroY, 0, rZeroY + dIH);
          gBIH.addColorStop(0, 'rgba(247,183,49,0.28)');
          gBIH.addColorStop(1, C.gold);
          ctx.fillStyle = gBIH;
          ctx.fillRect(bIHx, rZeroY, cw1, dIH);
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(bIHx, rZeroY, cw1, dIH);

          var gBIF = ctx.createLinearGradient(0, rZeroY, 0, rZeroY + dIF);
          gBIF.addColorStop(0, 'rgba(251,113,133,0.28)');
          gBIF.addColorStop(1, C.crimson);
          ctx.fillStyle = gBIF;
          ctx.fillRect(bIFx, rZeroY, cw1, dIF);
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(bIFx, rZeroY, cw1, dIF);

          var pLbl1R = easeOutCubic(seg(p, 0.19, 0.26));
          if (pLbl1R > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pLbl1R;
            drawMath(ctx, '$-0.16\\%/\\text{月}$', bIHx + cw1 * 0.5, rZeroY + dIH + 18, {
              size: 13.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$-0.32\\%/\\text{月}$', bIFx + cw1 * 0.5, rZeroY + dIF + 18, {
              size: 13.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'IH（贴水减半）', bIHx + cw1 * 0.5, rZeroY - 16, {
              size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'IF（双倍贴水）', bIFx + cw1 * 0.5, rZeroY - 16, {
              size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });

            // 2x bleed arrow between IH bottom and IF bottom
            ctx.strokeStyle = 'rgba(251,113,133,0.58)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(bIHx + cw1, rZeroY + dIH);
            ctx.lineTo(bIFx - 8, rZeroY + dIH);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawArrow(ctx, bIFx - 20, rZeroY + dIH, bIFx - 20, rZeroY + dIF, C.crimsonBright, 1.8, 6, null);
            drawMath(ctx, '$2\\times$', bIFx - 36, rZeroY + (dIH + dIF) * 0.5, {
              size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          drawPill(ctx, 56, 28, 304, 36, 'rgba(52,211,153,0.56)', act1A);
          drawMath(ctx, '与 510880 现货日度相关性（越高越优）', 208, 46, {
            size: 12.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 422, 28, 320, 36, 'rgba(251,113,133,0.56)', act1A);
          drawMath(ctx, '月均期货贴水成本（贴水损耗越低越优）', 582, 46, {
            size: 12.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          var pBot1 = easeOutCubic(seg(p, 0.22, 0.28));
          if (pBot1 > 0.01) {
            drawPill(ctx, 64, 374, 664, 36, 'rgba(247,183,49,0.58)', act1A * pBot1);
            ctx.save();
            ctx.globalAlpha = act1A * pBot1;
            drawMath(ctx, 'IH 结构优势显著：相关性更高（$0.669 > 0.594$），月均贴水成本减半（$-0.16\\%$ vs $-0.32\\%$）', 396, 392, {
              size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): IH+IF Collinearity Flip-Flop & 58.9x Turnover
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.385));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // --- Left Panel: Dual-Track Daily Weight Flip-Flop Oscillogram ---
          var fX0 = 66;
          var fX1 = 428;
          var track1BaseY = 186; // IH track baseline (upward bars represent short weight magnitude)
          var track2BaseY = 304; // IF track baseline
          var trackH = 74;       // corresponds to |x| = 0.50

          // Track labels
          drawMath(ctx, '$|x_{\\mathrm{IH}}|$', 44, track1BaseY - 36, {
            size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$|x_{\\mathrm{IF}}|$', 44, track2BaseY - 36, {
            size: 12.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          // Track baselines
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(fX0, track1BaseY);
          ctx.lineTo(fX1, track1BaseY);
          ctx.moveTo(fX0, track2BaseY);
          ctx.lineTo(fX1, track2BaseY);
          ctx.stroke();

          var pFlip = easeInOutCubic(seg(p, 0.36, 0.58));
          var nFlip = Math.max(1, Math.floor(pFlip * FLIP_DAYS.length));
          var stepW = (fX1 - fX0 - 12) / FLIP_DAYS.length;
          var colW = stepW * 0.64;

          for (var fi = 0; fi < nFlip; fi++) {
            var fd = FLIP_DAYS[fi];
            var fx = fX0 + 6 + fi * stepW;
            var ihH = (fd.ih / 0.50) * trackH;
            var ifH = (fd.ifw / 0.50) * trackH;

            // IH bar
            ctx.fillStyle = fd.ih > 0.2 ? 'rgba(247,183,49,0.72)' : 'rgba(247,183,49,0.18)';
            ctx.fillRect(fx, track1BaseY - ihH, colW, ihH);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.0;
            ctx.strokeRect(fx, track1BaseY - ihH, colW, ihH);

            // IF bar
            ctx.fillStyle = fd.ifw > 0.2 ? 'rgba(251,113,133,0.76)' : 'rgba(251,113,133,0.18)';
            ctx.fillRect(fx, track2BaseY - ifH, colW, ifH);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.0;
            ctx.strokeRect(fx, track2BaseY - ifH, colW, ifH);

            // Swap connector line whenever dominant contract flips from previous day
            if (fi > 0) {
              var prev = FLIP_DAYS[fi - 1];
              if ((prev.ih > 0.2) !== (fd.ih > 0.2)) {
                var cxMid = fx + colW * 0.5;
                ctx.strokeStyle = 'rgba(251,146,60,0.62)';
                ctx.lineWidth = 1.2;
                setDashSafe(ctx, [2, 2]);
                ctx.beginPath();
                ctx.moveTo(cxMid, track1BaseY + 4);
                ctx.lineTo(cxMid, track2BaseY - trackH - 2);
                ctx.stroke();
                setDashSafe(ctx, []);
              }
            }
          }

          // Active scan glow on latest flip day
          var curIdx = nFlip - 1;
          var curX = fX0 + 6 + curIdx * stepW + colW * 0.5;
          drawGlowDot(ctx, curX, track1BaseY - (FLIP_DAYS[curIdx].ih / 0.50) * trackH, 3.6, C.goldBright, 0.65);
          drawGlowDot(ctx, curX, track2BaseY - (FLIP_DAYS[curIdx].ifw / 0.50) * trackH, 3.6, C.crimsonBright, 0.65);

          // Center swap callout between tracks
          drawMath(ctx, '微扰触发反复对倒：总空头几乎不变，双边滑点暴增', (fX0 + fX1) * 0.5, 330, {
            size: 11.4, color: C.orangeBright, align: 'center', baseline: 'middle'
          });

          // --- Right Panel: Annual Turnover Comparison (14.25x vs 58.9x) ---
          var tLeft = 472;
          var tRight = 734;
          var tBaseY = 326;
          var tMaxH = 200; // corresponds to 65x

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var tGuides = [20, 40, 60];
          for (var tg = 0; tg < tGuides.length; tg++) {
            var tgy = tBaseY - (tGuides[tg] / 65.0) * tMaxH;
            ctx.beginPath();
            ctx.moveTo(tLeft, tgy);
            ctx.lineTo(tRight, tgy);
            ctx.stroke();
            drawMath(ctx, '$' + tGuides[tg] + '\\times$', tLeft - 18, tgy, {
              size: 10.4, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tLeft, tBaseY - tMaxH - 12);
          ctx.lineTo(tLeft, tBaseY);
          ctx.lineTo(tRight, tBaseY);
          ctx.stroke();

          var pTurn = easeOutCubic(seg(p, 0.44, 0.59));
          var tw = 74;
          var tSingleX = 506;
          var tMixX = 626;
          var hSingle = (14.25 / 65.0) * tMaxH * pTurn;
          var hMix = (58.9 / 65.0) * tMaxH * pTurn;

          // Keep X-axis category labels visible continuously with axes
          drawMath(ctx, '单一 IH 方案', tSingleX + tw * 0.5, tBaseY + 18, {
            size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, 'IH+IF 混合池', tMixX + tw * 0.5, tBaseY + 18, {
            size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          // Single IH + Put bar (14.25x)
          if (hSingle > 0.5) {
            var gTS = ctx.createLinearGradient(0, tBaseY - hSingle, 0, tBaseY);
            gTS.addColorStop(0, C.emerald);
            gTS.addColorStop(1, 'rgba(52,211,153,0.24)');
            ctx.fillStyle = gTS;
            ctx.fillRect(tSingleX, tBaseY - hSingle, tw, hSingle);
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(tSingleX, tBaseY - hSingle, tw, hSingle);
          }

          // Mixed IH+IF bar (58.9x)
          if (hMix > 0.5) {
            var gTM = ctx.createLinearGradient(0, tBaseY - hMix, 0, tBaseY);
            gTM.addColorStop(0, C.crimson);
            gTM.addColorStop(1, 'rgba(251,146,60,0.28)');
            ctx.fillStyle = gTM;
            ctx.fillRect(tMixX, tBaseY - hMix, tw, hMix);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(tMixX, tBaseY - hMix, tw, hMix);
          }

          var pLbl2 = easeOutCubic(seg(p, 0.46, 0.52));
          if (pLbl2 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pLbl2;
            drawMath(ctx, '$14.25\\times$', tSingleX + tw * 0.5, tBaseY - hSingle - 15, {
              size: 13.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$58.9\\times$', tMixX + tw * 0.5, tBaseY - hMix - 16, {
              size: 14.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });

            // Surge arrow from 14.25x to 58.9x
            drawArrow(ctx, tSingleX + tw + 18, tBaseY - hSingle - 6, tMixX - 10, tBaseY - hMix + 10, C.crimsonBright, 2.0, 8, [4, 3]);
            drawMath(ctx, '$4.1\\times$', tSingleX + tw + 4, tBaseY - (hSingle + hMix) * 0.5 - 18, {
              size: 12.6, color: C.orangeBright, align: 'right', baseline: 'middle'
            });
            ctx.restore();
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          drawPill(ctx, 48, 28, 384, 36, 'rgba(251,146,60,0.58)', act2A);
          drawMath(ctx, '共线性震荡：IH 与 IF 边际性价比微扰互换', 240, 46, {
            size: 12.2, color: C.orangeBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 470, 28, 272, 36, 'rgba(251,113,133,0.62)', act2A);
          drawMath(ctx, '年化换手率飙升对比', 606, 46, {
            size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          var pBot2 = easeOutCubic(seg(p, 0.57, 0.63));
          if (pBot2 > 0.01) {
            drawPill(ctx, 64, 374, 664, 36, 'rgba(251,113,133,0.62)', act2A * pBot2);
            ctx.save();
            ctx.globalAlpha = act2A * pBot2;
            drawMath(ctx, '混合池高度共线 $\\implies$ 频繁日内对倒换仓，年化换手率冲高至 $58.9\\times$', 396, 392, {
              size: 12.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Sharpe Collapse (0.083 vs 0.614) & Orthogonality
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          // --- Left Panel: Sharpe Ratio Collapse Bar Chart (0.083 vs 0.614) ---
          var sX0 = 66;
          var sX1 = 376;
          var sBaseY = 326;
          var sMaxH = 204; // corresponds to Sharpe = 0.70

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var sGrid = [0.2, 0.4, 0.6];
          for (var sg = 0; sg < sGrid.length; sg++) {
            var sgy = sBaseY - (sGrid[sg] / 0.70) * sMaxH;
            ctx.beginPath();
            ctx.moveTo(sX0, sgy);
            ctx.lineTo(sX1, sgy);
            ctx.stroke();
            drawMath(ctx, '$' + sGrid[sg].toFixed(1) + '$', sX0 - 18, sgy, {
              size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sX0, sBaseY - sMaxH - 12);
          ctx.lineTo(sX0, sBaseY);
          ctx.lineTo(sX1, sBaseY);
          ctx.stroke();

          var pBars3 = easeOutCubic(seg(p, 0.70, 0.83));
          var bw3 = 82;
          var xMix3 = 104;
          var xClean3 = 246;
          var hMix3 = (0.083 / 0.70) * sMaxH * pBars3;     // ~24.2 px
          var hClean3 = (0.614 / 0.70) * sMaxH * pBars3;   // ~178.9 px

          // Collapsed mixed IH+IF bar (0.083)
          ctx.fillStyle = 'rgba(251,113,133,0.72)';
          ctx.fillRect(xMix3, sBaseY - hMix3, bw3, hMix3);
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.7;
          ctx.strokeRect(xMix3, sBaseY - hMix3, bw3, hMix3);

          // Ghost drop arrow showing collapse into 0.083
          var pDrop = easeOutCubic(seg(p, 0.74, 0.84));
          if (pDrop > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pDrop;
            var dropStartY = sBaseY - 122;
            var dropEndY = sBaseY - hMix3 - 34;
            drawArrow(ctx, xMix3 + bw3 * 0.5, dropStartY, xMix3 + bw3 * 0.5, dropEndY, C.crimsonBright, 2.2, 8, [4, 3]);
            ctx.restore();
          }

          // Clean single IH + ATM Put bar (0.614)
          var gClean = ctx.createLinearGradient(0, sBaseY - hClean3, 0, sBaseY);
          gClean.addColorStop(0, C.emerald);
          gClean.addColorStop(1, 'rgba(52,211,153,0.26)');
          ctx.fillStyle = gClean;
          ctx.fillRect(xClean3, sBaseY - hClean3, bw3, hClean3);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.0;
          ctx.strokeRect(xClean3, sBaseY - hClean3, bw3, hClean3);

          var pLbl3 = easeOutCubic(seg(p, 0.79, 0.87));
          if (pLbl3 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pLbl3;
            drawMath(ctx, '$0.083$', xMix3 + bw3 * 0.5, sBaseY - hMix3 - 15, {
              size: 14.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$0.614$', xClean3 + bw3 * 0.5, sBaseY - hClean3 - 16, {
              size: 14.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'IH+IF 混合池', xMix3 + bw3 * 0.5, sBaseY + 18, {
              size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '单一 IH + 平值认沽', xClean3 + bw3 * 0.5, sBaseY + 18, {
              size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // --- Right Panel: Orthogonal Payoff Division (Linear IH + Convex Put) ---
          var px0 = 434;
          var px1 = 730;
          var pMidX = (px0 + px1) * 0.5; // 582
          var pMidY = 216;
          var pHalfW = 136; // r_S in [-10%, +10%]
          var pHalfH = 84;

          // Subtle quadrant axes
          drawArrow(ctx, px0, pMidY, px1 + 6, pMidY, C.axis, 1.3, 6, null);
          drawArrow(ctx, pMidX, pMidY + pHalfH + 10, pMidX, pMidY - pHalfH - 12, C.axis, 1.3, 6, null);
          drawMath(ctx, '现货跌幅', px0 + 26, pMidY + 16, {
            size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '现货涨幅', px1 - 24, pMidY - 14, {
            size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
          });

          var pCurves = easeOutCubic(seg(p, 0.74, 0.87));
          if (pCurves > 0.01) {
            // 1. Linear Short IH Futures payoff: straight sloped line (gold)
            var xEndL = lerp(pMidX, pMidX - pHalfW, pCurves);
            var yEndL = lerp(pMidY, pMidY - 0.78 * pHalfH, pCurves);
            var xEndR = lerp(pMidX, pMidX + pHalfW, pCurves);
            var yEndR = lerp(pMidY, pMidY + 0.78 * pHalfH, pCurves);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.4;
            setDashSafe(ctx, [6, 4]);
            ctx.beginPath();
            ctx.moveTo(xEndL, yEndL);
            ctx.lineTo(xEndR, yEndR);
            ctx.stroke();
            setDashSafe(ctx, []);

            // 2. Nonlinear Convex ATM Put payoff: bends up sharply on left, flat near -premium on right (emerald)
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            var nPts = 60;
            for (var ci = 0; ci <= nPts; ci++) {
              var u = -1 + 2 * (ci / nPts); // -1..+1
              if (Math.abs(u) > pCurves) continue;
              var cx = pMidX + u * pHalfW;
              // Smooth BS-like convex put payoff
              var putVal = 0.52 * (Math.sqrt(u * u + 0.09) - u) - 0.16;
              var cy = pMidY - putVal * pHalfH * 0.92;
              if (ci === 0 || Math.abs(-1 + 2 * ((ci - 1) / nPts)) > pCurves) ctx.moveTo(cx, cy);
              else ctx.lineTo(cx, cy);
            }
            ctx.stroke();

            // Endpoint labels cleanly tucked in quadrants
            if (pCurves > 0.75) {
              drawMath(ctx, '平值认沽（左尾凸性）', pMidX - 74, pMidY - 82, {
                size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
              });
              drawMath(ctx, 'IH 空头（线性对称）', pMidX + 76, pMidY + 76, {
                size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
              });
            }
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          drawPill(ctx, 56, 28, 326, 36, 'rgba(52,211,153,0.58)', act3In);
          drawMath(ctx, '全样本净夏普比率对比（含真实摩擦）', 219, 46, {
            size: 12.0, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 422, 28, 320, 36, 'rgba(247,183,49,0.58)', act3In);
          drawMath(ctx, '双工具正交分工：线性 IH + 凸性认沽', 582, 46, {
            size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Collapse badge above 0.083 bar: x=76..214, y=148..198
          if (pDrop > 0.01) {
            drawPill(ctx, 76, 148, 138, 50, 'rgba(251,113,133,0.65)', act3In * pDrop);
            ctx.save();
            ctx.globalAlpha = act3In * pDrop;
            drawMath(ctx, '$58.9\\times$ 对倒磨损', 145, 165, {
              size: 11.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '夏普坍塌至 $0.083$', 145, 185, {
              size: 11.4, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Orthogonality role summary pill under right chart: x=422..742, y=318..354
          drawPill(ctx, 422, 318, 320, 36, 'rgba(52,211,153,0.48)', act3In);
          drawMath(ctx, '形态正交零对倒：期货担常规、期权护左尾', 582, 336, {
            size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Bottom verdict pill: x=60..724, y=374..410
          var pFinal3 = easeOutCubic(seg(p, 0.85, 0.91));
          if (pFinal3 > 0.01) {
            drawPill(ctx, 60, 374, 664, 36, 'rgba(52,211,153,0.66)', act3In * pFinal3);
            ctx.save();
            ctx.globalAlpha = act3In * pFinal3;
            drawMath(ctx, '实证胜出：单一 IH + 平值认沽夏普 $0.614$ 对比混合池 $0.083$（领先 $7.4\\times$）', 392, 392, {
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
