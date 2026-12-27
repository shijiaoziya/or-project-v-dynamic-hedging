/**
 * Scene 62 (#w-sec33-03-ball-tail-20x): 分布球与尾部集中：ρ = ρ̃/(1−β) = 20 × 0.0025 = 0.05
 * Section 3.3.3 — 3-Act, 24.0s Visual Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：同样花掉 0.0025 的预算，全部集中到最差 15 个情景上，尾部会被推动 0.05，
 * 是均匀平移的 20 倍，并且再怎么集中也超不过 0.05。
 *
 * Act 1 (p = 0.00..0.28, 6.7s): 分布空间里的球 — B_{rho_tilde}(P_hat) (r = 120px at (240, 220))
 * Act 2 (p = 0.28..0.66, 9.1s): 同样预算，两种花法 — 300 排序条带，均匀平移 (+0.00125) vs 集中尾部 (+0.025, 20x)
 * Act 3 (p = 0.66..1.00, 8.2s): 平台：再集中也超不过 0.05 — 对数 m 平台图 + GOLD 0.05 天花板扫出圆盘交接第 4 幕
 *
 * Registers: window.SCENE_STUDIO['w-sec33-03-ball-tail-20x']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  // Unified Visual Bible §1.2 Color-to-Math-Object Mapping
  var C = {
    bg: '#060910',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    amber: '#f59e0b',
    amberBright: '#fcd34d',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    gold: '#f7b731',
    goldBright: '#fde68a',
    text: '#e2e8f0',
    muted: '#64748b',
    axis: 'rgba(148,163,184,0.45)',
    grid: 'rgba(148,163,184,0.10)'
  };

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.18,
      text: '以 $\\hat{P}$ 为球心、传输预算 $\\tilde{\\rho} = 0.0025$ 为半径，所有 $W_1 \\le 0.0025$ 的分布组成 Wasserstein 分布球。'
    },
    {
      p0: 0.18, p1: 0.28,
      text: '球内有无穷多个分布：预算可以按任意方式分给 300 个情景。'
    },
    {
      p0: 0.28, p1: 0.40,
      text: '同一个尾部情景：在 $W_1$ 中权重 $\\frac{1}{300}$，在 CVaR 中权重 $\\frac{1}{15}$，相差 $20$ 倍。'
    },
    {
      p0: 0.40, p1: 0.54,
      text: '均匀平移：300 个情景各移 $0.0025$，CVaR 只上升 $0.00125$。'
    },
    {
      p0: 0.54, p1: 0.66,
      text: '集中尾部：只移最差 15 个，每个可移 $0.05$，成本仍是 $0.0025$，CVaR 上升 $0.025$，是 20 倍。'
    },
    {
      p0: 0.66, p1: 0.86,
      text: '预算撒得越广越浪费；一旦集中到 15 个以内，尾部平移就停在 $0.05$ 的平台上。'
    },
    {
      p0: 0.86, p1: 1.01,
      text: '这就是有效鲁棒半径 $\\rho = \\frac{\\tilde{\\rho}}{1-\\beta} = 0.05$：最坏情况下，最差 5% 被整体推离 5 个百分点。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Easing Helpers
  // ---------------------------------------------------------------------------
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
    t = clamp01(t);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // Deterministic LCG for 60 interior micro-dots in Act 1
  function buildMicroDots() {
    var seed = 20260303;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    var dots = [];
    for (var i = 0; i < 60; i++) {
      var r = 18 + Math.sqrt(rand()) * 94;
      var ang = rand() * Math.PI * 2;
      dots.push({
        x: 240 + Math.cos(ang) * r,
        y: 220 + Math.sin(ang) * r,
        phase: rand(),
        rad: 1.5 + rand() * 1.4
      });
    }
    return dots;
  }

  // Precompute 300 sorted baseline loss bar heights (px) and exact baseline CVaR average
  function buildSortedBars() {
    var bars = [];
    var tailSum = 0;
    for (var i = 0; i < 300; i++) {
      var u = i / 299;
      var tailBoost = u > 0.72 ? Math.pow((u - 0.72) / 0.28, 2.1) * 58 : 0;
      var h = 24 + 52 * Math.pow(u, 1.35) + tailBoost;
      bars.push(h);
      if (i >= 285) tailSum += h;
    }
    return {
      heights: bars,
      tailAvg: tailSum / 15
    };
  }

  // Soft feather dark radial halo behind labels (NO boxes, NO borders)
  function drawSoftHalo(ctx, cx, cy, rx, ry, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    var g = ctx.createRadialGradient(0, 0, 0.15, 0, 0, 1.0);
    var a = alpha !== undefined ? alpha : 0.72;
    g.addColorStop(0, 'rgba(6,9,16,' + a.toFixed(3) + ')');
    g.addColorStop(0.6, 'rgba(6,9,16,' + (a * 0.45).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.0);
    g.addColorStop(0, color);
    g.addColorStop(0.4, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.40);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, color, lineWidth, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 2) return;
    var ux = dx / dist;
    var uy = dy / dist;
    var hl = Math.min(headLen || 7, dist * 0.45);
    var hw = hl * 0.52;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.6, y2 - uy * hl * 0.6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-03-ball-tail-20x'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var microDots = buildMicroDots();
    var barData = buildSortedBars();

    // Plateau data points (m = 300 -> 1, from right to left on log axis)
    var PLATEAU_PTS = [
      { m: 300, val: 0.0025, valStr: '$0.0025$' },
      { m: 60,  val: 0.0125, valStr: '$0.0125$' },
      { m: 30,  val: 0.025,  valStr: '$0.025$' },
      { m: 15,  val: 0.05,   valStr: '$0.05$' },
      { m: 5,   val: 0.05,   valStr: '$0.05$' },
      { m: 1,   val: 0.05,   valStr: '' }
    ];

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync subtitle bar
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

        // Uniform 780x440 world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle deep-space radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.00..0.28): 分布空间里的球
        // Opening frame matches Scene 2 end frame: P_hat at (240, 220),
        // VIOLET ball r = 120px, horizontal radius labeled rho_tilde = 0.0025.
        // =====================================================================
        var act1Out = 1 - easeInOutCubic(seg(p, 0.262, 0.280));
        if (act1Out > 0.005 && p < 0.280) {
          ctx.save();
          ctx.globalAlpha = act1Out;

          var bCx = 240;
          var bCy = 220;
          var bR = 120;

          // Ball translucent interior
          var ballGrad = ctx.createRadialGradient(bCx, bCy, 6, bCx, bCy, bR);
          ballGrad.addColorStop(0, 'rgba(167,139,250,0.10)');
          ballGrad.addColorStop(0.75, 'rgba(167,139,250,0.055)');
          ballGrad.addColorStop(1, 'rgba(167,139,250,0.14)');
          ctx.fillStyle = ballGrad;
          ctx.beginPath();
          ctx.arc(bCx, bCy, bR, 0, Math.PI * 2);
          ctx.fill();

          // Ball VIOLET boundary
          ctx.strokeStyle = C.violet;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(bCx, bCy, bR, 0, Math.PI * 2);
          ctx.stroke();

          // Horizontal VIOLET radius line from (240,220) to (360,220)
          ctx.strokeStyle = C.violetBright;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(bCx, bCy);
          ctx.lineTo(bCx + bR, bCy);
          ctx.stroke();

          // End tick at rim
          ctx.beginPath();
          ctx.moveTo(bCx + bR, bCy - 4);
          ctx.lineTo(bCx + bR, bCy + 4);
          ctx.stroke();

          drawSoftHalo(ctx, 300, 204, 46, 14, 0.65);
          root.drawMath(ctx, '$\\tilde{\\rho} = 0.0025$', 300, 206, {
            size: 13, color: C.violetBright, align: 'center', baseline: 'middle'
          });

          // 60 AMBER micro-dots flashing inside ball (p = 0.18..0.262)
          var microP = seg(p, 0.180, 0.258);
          if (microP > 0.005) {
            for (var mi = 0; mi < microDots.length; mi++) {
              var md = microDots[mi];
              var localT = clamp01((microP - md.phase * 0.42) / 0.58);
              var pulse = Math.sin(localT * Math.PI);
              if (pulse > 0.02) {
                ctx.save();
                ctx.globalAlpha = act1Out * pulse * 0.72;
                ctx.fillStyle = C.amberBright;
                ctx.beginPath();
                ctx.arc(md.x, md.y, md.rad, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            }
          }

          // Center CYAN point P_hat at (240, 220)
          drawGlowDot(ctx, bCx, bCy, 6.5, C.cyan, 0.45);
          root.drawMath(ctx, '$\\hat{P}$', bCx - 14, bCy - 12, {
            size: 15, color: C.cyanBright, align: 'right', baseline: 'middle'
          });

          // Main Ball Definition Formula (upper right, x = 400, y = 88)
          var f1A = easeOutCubic(seg(p, 0.012, 0.058));
          if (f1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1Out * f1A;
            root.drawMath(ctx, '$\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P}) = \\{Q : W_1(\\hat{P}, Q) \\le 0.0025\\}$', 400, 88, {
              size: 15, color: C.text, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Candidate 1: Q_1 (inside ball, dist = 58px at -120 deg)
          var q1A = easeOutCubic(seg(p, 0.060, 0.095));
          if (q1A > 0.01) {
            var q1Ang = -120 * Math.PI / 180;
            var q1x = bCx + 58 * Math.cos(q1Ang);
            var q1y = bCy + 58 * Math.sin(q1Ang);

            ctx.save();
            ctx.globalAlpha = act1Out * q1A;
            ctx.strokeStyle = 'rgba(167,139,250,0.55)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(bCx, bCy);
            ctx.lineTo(q1x, q1y);
            ctx.stroke();
            ctx.setLineDash([]);

            drawGlowDot(ctx, q1x, q1y, 5.2, C.amber, 0.42);
            drawSoftHalo(ctx, q1x + 4, q1y - 22, 62, 14, 0.70);
            root.drawMath(ctx, '$Q_1:\\ W_1 = 0.0012$', q1x + 4, q1y - 22, {
              size: 12.5, color: C.amberBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Candidate 2: Q_2 (exactly on circumference, dist = 120px at +58 deg)
          var q2A = easeOutCubic(seg(p, 0.100, 0.135));
          if (q2A > 0.01) {
            var q2Ang = 58 * Math.PI / 180;
            var q2x = bCx + bR * Math.cos(q2Ang);
            var q2y = bCy + bR * Math.sin(q2Ang);

            ctx.save();
            ctx.globalAlpha = act1Out * q2A;
            ctx.strokeStyle = 'rgba(167,139,250,0.55)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(bCx, bCy);
            ctx.lineTo(q2x, q2y);
            ctx.stroke();
            ctx.setLineDash([]);

            drawGlowDot(ctx, q2x, q2y, 5.8, C.amber, 0.48);
            root.drawMath(ctx, '$Q_2:\\ W_1 = 0.0025$', q2x + 16, q2y - 4, {
              size: 13, color: C.amberBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '上一幕的 3 点分布', q2x + 16, q2y + 16, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Candidate 3: Q_out (outside ball, dist = 240px at -6 deg, REJECT style: MUTED + dashed + thin x)
          var q3A = easeOutCubic(seg(p, 0.132, 0.152));
          var q3Reject = easeInOutCubic(seg(p, 0.144, 0.162));
          if (q3A > 0.01) {
            var q3Ang = -6 * Math.PI / 180;
            var q3x = bCx + 240 * Math.cos(q3Ang);
            var q3y = bCy + 240 * Math.sin(q3Ang);
            var rim3x = bCx + bR * Math.cos(q3Ang);
            var rim3y = bCy + bR * Math.sin(q3Ang);

            ctx.save();
            ctx.globalAlpha = act1Out * q3A;

            // Dashed tether from ball rim to Q_out (MUTED when rejected)
            ctx.strokeStyle = q3Reject > 0.5 ? 'rgba(100,116,139,0.55)' : 'rgba(245,158,11,0.50)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(rim3x, rim3y);
            ctx.lineTo(q3x, q3y);
            ctx.stroke();
            ctx.setLineDash([]);

            // Point fades from AMBER into MUTED REJECT dot
            var dotCol = q3Reject > 0.5 ? C.muted : C.amber;
            ctx.fillStyle = dotCol;
            ctx.beginPath();
            ctx.arc(q3x, q3y, 5.0, 0, Math.PI * 2);
            ctx.fill();

            // Thin MUTED cross (x) over Q_out
            if (q3Reject > 0.05) {
              ctx.save();
              ctx.globalAlpha = act1Out * q3A * q3Reject;
              ctx.strokeStyle = C.muted;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(q3x - 9, q3y - 9);
              ctx.lineTo(q3x + 9, q3y + 9);
              ctx.moveTo(q3x + 9, q3y - 9);
              ctx.lineTo(q3x - 9, q3y + 9);
              ctx.stroke();
              ctx.restore();
            }

            var lblCol = q3Reject > 0.5 ? C.muted : C.amberBright;
            var mQ3 = root.drawMath(ctx, '$Q_{\\text{out}}:\\ W_1 = 0.0050$', q3x + 16, q3y - 6, {
              size: 13, color: lblCol, align: 'left', baseline: 'middle'
            });
            // Subtle strikethrough on rejected label
            if (q3Reject > 0.25 && mQ3 && mQ3.width > 0) {
              ctx.strokeStyle = C.muted;
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(q3x + 15, q3y - 6);
              ctx.lineTo(q3x + 17 + mQ3.width * q3Reject, q3y - 6);
              ctx.stroke();
            }
            root.drawMath(ctx, '球外（被排除）', q3x + 16, q3y + 15, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Caption: infinitely many distributions inside ball (p = 0.185..0.262)
          var infA = easeOutCubic(seg(p, 0.185, 0.215));
          if (infA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1Out * infA;
            root.drawMath(ctx, '球内有无穷多个分布', bCx, 386, {
              size: 14, color: C.amberBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.28..0.66): 同样预算，两种花法
        // 300 sorted bars (x in [60, 540]), VIOLET budget bar at (700, 120..220),
        // Weight scales (0.34..0.40), Uniform +5px (0.40..0.52), Reset (0.52..0.56),
        // Tail concentration +100px (0.56..0.66).
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.280, 0.312));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.642, 0.660));
        var act2A = act2In * act2Out;

        if (act2A > 0.005 && p >= 0.280 && p < 0.660) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var barLeft = 60;
          var barBaseY = 368;
          var barPitch = 1.6; // 300 * 1.6 = 480px -> [60, 540]
          var barW = 1.25;

          // Compute experiment progress values
          var uniRise = easeInOutCubic(seg(p, 0.405, 0.478));
          var uniReset = easeInOutCubic(seg(p, 0.520, 0.545));
          var uniAmt = uniRise * (1 - uniReset); // 0 -> 1 -> 0

          var tailRise = easeInOutCubic(seg(p, 0.560, 0.610)); // 0 -> 1

          // Budget spent ratio (0 -> 1 during uniform, resets to 0, 0 -> 1 during tail)
          var spentRatio = clamp01(uniAmt + tailRise);
          var isTailPhase = tailRise > 0.01;

          // Bar baseline axis
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(barLeft - 4, barBaseY);
          ctx.lineTo(barLeft + 486, barBaseY);
          ctx.stroke();

          // Draw 300 vertical bars
          for (var bi = 0; bi < 300; bi++) {
            var isTail = bi >= 285;
            var baseH = barData.heights[bi];
            var extraH = uniAmt * 5 + (isTail ? tailRise * 100 : 0);
            var totalH = baseH + extraH;
            var bx = barLeft + bi * barPitch;

            // Base segment
            ctx.fillStyle = isTail ? 'rgba(239,83,80,0.68)' : 'rgba(34,211,238,0.42)';
            ctx.fillRect(bx, barBaseY - baseH, barW, baseH);

            // Highlighted shift increment segment
            if (extraH > 0.25) {
              ctx.fillStyle = isTail ? C.crimsonBright : C.cyanBright;
              ctx.fillRect(bx, barBaseY - totalH, barW, extraH);
            }
          }

          // Baseline CVaR level and dynamic shifted CVaR level
          var baseCvarY = barBaseY - barData.tailAvg;
          var curCvarShiftPx = uniAmt * 5 + tailRise * 100;
          var curCvarY = baseCvarY - curCvarShiftPx;

          // Ghost baseline CVaR reference when shifted
          if (curCvarShiftPx > 1.5) {
            ctx.save();
            ctx.strokeStyle = 'rgba(239,83,80,0.35)';
            ctx.lineWidth = 1.0;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(barLeft, baseCvarY);
            ctx.lineTo(548, baseCvarY);
            ctx.stroke();
            ctx.setLineDash([]);

            // Shaded delta band across the 15 tail bars
            ctx.fillStyle = 'rgba(239,83,80,0.14)';
            ctx.fillRect(barLeft + 285 * barPitch, curCvarY, 15 * barPitch, curCvarShiftPx);
            ctx.restore();
          }

          // Active CVaR waterline
          ctx.save();
          ctx.strokeStyle = 'rgba(239,83,80,0.32)';
          ctx.lineWidth = 1.0;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(barLeft, curCvarY);
          ctx.lineTo(504, curCvarY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(504, curCvarY);
          ctx.lineTo(560, curCvarY);
          ctx.stroke();
          ctx.restore();

          root.drawMath(ctx, '$\\text{CVaR}_{0.95}$', 566, curCvarY, {
            size: 12.5, color: C.crimsonBright, align: 'left', baseline: 'middle'
          });

          // Bottom axis labels & tail bracket
          root.drawMath(ctx, '300 个情景（按损失从小到大排序）', 280, 394, {
            size: 12, color: C.muted, align: 'center', baseline: 'middle'
          });

          // Tail bracket under bars 285..299 (x = 516..540)
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(516, 372);
          ctx.lineTo(516, 377);
          ctx.lineTo(540, 377);
          ctx.lineTo(540, 372);
          ctx.stroke();

          root.drawMath(ctx, '最差 15 个', 528, 394, {
            size: 11.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          // VIOLET / GOLD Spent Budget Meter at (700, 120..220)
          var budX = 688;
          var budW = 24;
          var budTop = 120;
          var budH = 100;
          var budBot = budTop + budH;

          // Base pool (available budget ceiling)
          ctx.fillStyle = 'rgba(167,139,250,0.20)';
          ctx.fillRect(budX, budTop, budW, budH);

          // Vivid spent fill rising from bottom to 100% (VIOLET for uniform, VIOLET->GOLD for tail)
          var spentH = budH * spentRatio;
          if (spentH > 0.5) {
            var bGrad = ctx.createLinearGradient(0, budBot - spentH, 0, budBot);
            if (isTailPhase) {
              bGrad.addColorStop(0, C.gold);
              bGrad.addColorStop(0.55, C.violetBright);
              bGrad.addColorStop(1, C.violet);
            } else {
              bGrad.addColorStop(0, C.violetBright);
              bGrad.addColorStop(1, C.violet);
            }
            ctx.fillStyle = bGrad;
            ctx.fillRect(budX, budBot - spentH, budW, spentH);

            // Crisp luminous meniscus line at current spent level
            ctx.strokeStyle = isTailPhase ? C.goldBright : C.violetBright;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(budX - 2, budBot - spentH);
            ctx.lineTo(budX + budW + 2, budBot - spentH);
            ctx.stroke();
          }

          // Top and bottom graduation ticks on budget meter
          ctx.strokeStyle = spentRatio > 0.96 ? (isTailPhase ? C.gold : C.violetBright) : C.violet;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(budX - 4, budTop);
          ctx.lineTo(budX + budW + 4, budTop);
          ctx.moveTo(budX - 4, budBot);
          ctx.lineTo(budX + budW + 4, budBot);
          ctx.stroke();

          root.drawMath(ctx, '传输预算', 700, 84, {
            size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
          });
          root.drawMath(ctx, '$\\tilde{\\rho} = 0.0025$', 700, 105, {
            size: 12.5, color: C.violetBright, align: 'center', baseline: 'middle'
          });
          if (spentRatio >= 0.96) {
            root.drawMath(ctx, '预算 $0.0025$', 700, 238, {
              size: 11.5, color: isTailPhase ? C.goldBright : C.violetBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '已全部投入', 700, 256, {
              size: 11.5, color: isTailPhase ? C.goldBright : C.violetBright, align: 'center', baseline: 'middle'
            });
          } else if (spentRatio > 0.02) {
            root.drawMath(ctx, '已投入 $' + (0.0025 * spentRatio).toFixed(4) + '$', 700, 238, {
              size: 11.5, color: C.violetBright, align: 'center', baseline: 'middle'
            });
          } else {
            root.drawMath(ctx, '可用 $0.0025$', 700, 238, {
              size: 11.5, color: C.violet, align: 'center', baseline: 'middle'
            });
          }

          // Weight Comparison Scales (p = 0.340..0.400, clean exit before Exp 1)
          var wScaleIn = easeOutCubic(seg(p, 0.336, 0.358));
          var wScaleOut = 1 - easeInOutCubic(seg(p, 0.394, 0.408));
          var wScaleA = wScaleIn * wScaleOut;
          if (wScaleA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * wScaleA;

            // Positioned cleanly in open canvas above left-mid bars (x = 72..440, y = 76..154)
            // plus visual 2px vs 40px bars side-by-side in right open space (y = 290..346)
            root.drawMath(ctx, '$W_1$ 中每个情景：$\\frac{1}{300}$', 574, 292, {
              size: 11.5, color: C.violetBright, align: 'left', baseline: 'middle'
            });
            ctx.fillStyle = C.violet;
            ctx.fillRect(696, 287, 2, 10);

            root.drawMath(ctx, 'CVaR 尾部情景：$\\frac{1}{15}$', 574, 324, {
              size: 11.5, color: C.crimsonBright, align: 'left', baseline: 'middle'
            });
            ctx.fillStyle = C.crimson;
            ctx.fillRect(696, 319, 40, 10);

            root.drawMath(ctx, '$\\frac{1}{15} = 20 \\times \\frac{1}{300}$', 574, 356, {
              size: 12.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });

            ctx.restore();
          }

          // Experiment 1: Uniform Shift (p = 0.400..0.535)
          var exp1In = easeOutCubic(seg(p, 0.402, 0.422));
          var exp1Out = 1 - easeInOutCubic(seg(p, 0.520, 0.538));
          var exp1A = exp1In * exp1Out;
          if (exp1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * exp1A;

            root.drawMath(ctx, '均匀平移：全部 300 个情景各移 $0.0025$', 66, 62, {
              size: 14, color: C.cyanBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '成本：$300 \\times \\frac{1}{300} \\times 0.0025 = 0.0025$', 66, 94, {
              size: 13, color: C.violetBright, align: 'left', baseline: 'middle'
            });
            var exp1ResA = easeOutCubic(seg(p, 0.445, 0.478));
            if (exp1ResA > 0.01) {
              ctx.save();
              ctx.globalAlpha = act2A * exp1A * exp1ResA;
              root.drawMath(ctx, '$\\Delta\\text{CVaR} = 0.0025 \\times 0.50$（持仓长度）$= 0.00125$', 66, 130, {
                size: 14.5, color: C.text, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            // Subtle upward indicators across bar strip showing uniform tiny lift
            var arrXs = [130, 230, 330, 430];
            for (var ai = 0; ai < arrXs.length; ai++) {
              var idx = Math.round((arrXs[ai] - barLeft) / barPitch);
              var topY = barBaseY - barData.heights[idx] - uniAmt * 5;
              drawArrowHead(ctx, arrXs[ai], topY - 4, arrXs[ai], topY - 22, C.cyan, 1.3, 5);
            }

            ctx.restore();
          }

          // Experiment 2: Tail Concentration (p = 0.560..0.658)
          var exp2In = easeOutCubic(seg(p, 0.560, 0.578));
          if (exp2In > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * exp2In;

            root.drawMath(ctx, '集中尾部：仅移最差 15 个情景，各移 $0.05$', 66, 62, {
              size: 14, color: C.crimsonBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$15 \\times \\frac{1}{300} \\times 0.05 = 0.0025$', 66, 96, {
              size: 14, color: C.violetBright, align: 'left', baseline: 'middle'
            });

            var exp2ResA = easeOutCubic(seg(p, 0.592, 0.618));
            if (exp2ResA > 0.01) {
              ctx.save();
              ctx.globalAlpha = act2A * exp2In * exp2ResA;
              root.drawMath(ctx, '$\\Delta\\text{CVaR} = 0.05 \\times 0.50 = 0.025 = 20 \\times 0.00125$', 66, 132, {
                size: 15, color: C.crimsonBright, align: 'left', baseline: 'middle'
              });
              root.drawMath(ctx, '（其中 $0.50$ 为持仓长度 $\\|x_k\\|_2$）', 66, 158, {
                size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            // Vertical CRIMSON rise arrow showing 100px (20x) jump next to tail
            if (tailRise > 0.12) {
              drawArrowHead(ctx, 502, baseCvarY - 2, 502, curCvarY + 2, C.crimsonBright, 1.8, 7);
              if (tailRise > 0.55) {
                var tagA = clamp01((tailRise - 0.55) / 0.35);
                ctx.save();
                ctx.globalAlpha = act2A * exp2In * tagA;
                root.drawMath(ctx, '$+0.025\\ (20\\times)$', 494, (baseCvarY + curCvarY) * 0.5, {
                  size: 12.5, color: C.crimsonBright, align: 'right', baseline: 'middle'
                });
                ctx.restore();
              }
            }

            ctx.restore();
          }

          // Impact Flash when tail concentration reaches +100px (p = 0.606..0.638)
          var flash2P = seg(p, 0.606, 0.638);
          if (flash2P > 0.005 && flash2P < 0.995) {
            if (typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, 528, baseCvarY - 100, 46, flash2P, {
                color: C.crimson, sparks: 10
              });
            }
            if (typeof root.drawVignettePulse === 'function') {
              root.drawVignettePulse(ctx, WORLD_W, WORLD_H, Math.sin(flash2P * Math.PI) * 0.35, C.crimson);
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.66..1.00): 平台：再集中也超不过 0.05
        // Log-scale m decreasing right-to-left (300 -> 1), y in [0, 0.06] (240px),
        // GOLD ceiling at 0.05, then 110px segment sweeps 360 deg into GOLD disk
        // centered at (250, 225) with radius 110px for seamless Scene 4 handoff.
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.660, 0.688));
        if (act3In > 0.005 && p >= 0.660) {
          var plotOut = 1 - easeInOutCubic(seg(p, 0.935, 0.956));
          var plotA = act3In * plotOut;

          var pLeft = 84;
          var pRight = 496;
          var pBottom = 350;
          var pTop = 110; // height = 240px = 0.06 (4000 px/unit)
          var logMax = Math.log(300);

          function xOfM(m) {
            return pLeft + (Math.log(m) / logMax) * (pRight - pLeft);
          }

          function yOfVal(v) {
            return pBottom - v * 4000;
          }

          var ceilY = yOfVal(0.05); // 150
          var xM15 = xOfM(15);      // ~279.6

          // --- Plateau Chart (fades out cleanly before disk sweep completes) ---
          if (plotA > 0.005) {
            ctx.save();
            ctx.globalAlpha = plotA;

            // Subtle horizontal gridlines (0.01..0.06)
            var yTicks = [0.00, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06];
            for (var yi = 0; yi < yTicks.length; yi++) {
              var yv = yTicks[yi];
              var yy = yOfVal(yv);
              if (yv > 0) {
                ctx.strokeStyle = C.grid;
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(pLeft, yy);
                ctx.lineTo(pRight, yy);
                ctx.stroke();
              }
              var is005 = Math.abs(yv - 0.05) < 1e-6;
              root.drawMath(ctx, '$' + yv.toFixed(2) + '$', pLeft - 10, yy, {
                size: is005 ? 12 : 11,
                color: is005 ? C.goldBright : C.muted,
                align: 'right',
                baseline: 'middle'
              });
            }

            // Axes
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(pLeft, pTop - 12);
            ctx.lineTo(pLeft, pBottom);
            ctx.lineTo(pRight + 14, pBottom);
            ctx.stroke();

            // Y-axis title
            root.drawMath(ctx, '尾部等效平移', pLeft, 84, {
              size: 12.5, color: C.text, align: 'left', baseline: 'middle'
            });

            // X-axis ticks (log scale decreasing right-to-left: 300 -> 1)
            for (var xi = 0; xi < PLATEAU_PTS.length; xi++) {
              var xm = xOfM(PLATEAU_PTS[xi].m);
              ctx.strokeStyle = C.axis;
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(xm, pBottom);
              ctx.lineTo(xm, pBottom + 5);
              ctx.stroke();

              var is15 = PLATEAU_PTS[xi].m === 15;
              root.drawMath(ctx, '$' + PLATEAU_PTS[xi].m + '$', xm, pBottom + 18, {
                size: is15 ? 12 : 11,
                color: is15 ? C.goldBright : C.muted,
                align: 'center',
                baseline: 'middle'
              });
            }

            // X-axis caption + directional arrow pointing left (more concentrated)
            root.drawMath(ctx, '被移动的情景数 $m$（越往左越集中）', 290, 396, {
              size: 12.5, color: C.text, align: 'center', baseline: 'middle'
            });
            drawArrowHead(ctx, 165, 396, 112, 396, C.gold, 1.4, 6);

            // Continuous theoretical curve revealed from right (m=300) to left (m=1)
            var dropSpan = seg(p, 0.675, 0.785);
            if (dropSpan > 0.005) {
              var minDrawnX = lerp(pRight, pLeft, easeInOutCubic(dropSpan));

              // Transport-limited ramp (m >= 15, x >= xM15) in VIOLET
              if (minDrawnX < pRight) {
                ctx.save();
                ctx.strokeStyle = C.violet;
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                var rampStart = Math.max(minDrawnX, xM15);
                var steps = 48;
                for (var s = 0; s <= steps; s++) {
                  var sx = lerp(pRight, rampStart, s / steps);
                  var sm = Math.exp(((sx - pLeft) / (pRight - pLeft)) * logMax);
                  var sv = Math.min(0.05, 0.0025 * 300 / sm);
                  var sy = yOfVal(sv);
                  if (s === 0) ctx.moveTo(sx, sy);
                  else ctx.lineTo(sx, sy);
                }
                ctx.stroke();
                ctx.restore();
              }

              // Horizontal GOLD plateau segment (m <= 15, x <= xM15)
              if (minDrawnX < xM15) {
                ctx.save();
                ctx.strokeStyle = C.gold;
                ctx.lineWidth = 2.8;
                ctx.beginPath();
                ctx.moveTo(xM15, ceilY);
                ctx.lineTo(minDrawnX, ceilY);
                ctx.stroke();
                ctx.restore();
              }
            }

            // Vertical reference hairline at m = 15 once reached
            var m15Reach = easeOutCubic(seg(p, 0.730, 0.750));
            if (m15Reach > 0.01) {
              ctx.save();
              ctx.globalAlpha = plotA * m15Reach * 0.55;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.1;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.moveTo(xM15, ceilY);
              ctx.lineTo(xM15, pBottom);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            }

            // 6 Points dropping onto the curve in sequence (m = 300 -> 60 -> 30 -> 15 -> 5 -> 1)
            for (var pi = 0; pi < PLATEAU_PTS.length; pi++) {
              var pt = PLATEAU_PTS[pi];
              var t0 = 0.678 + pi * 0.018;
              var ptProg = easeOutCubic(seg(p, t0, t0 + 0.020));
              if (ptProg <= 0.005) continue;

              var px = xOfM(pt.m);
              var pyTarget = yOfVal(pt.val);
              var py = lerp(pyTarget - 18, pyTarget, ptProg);
              var onPlateau = pt.m <= 15;
              var ptCol = onPlateau ? C.gold : C.violetBright;

              ctx.save();
              ctx.globalAlpha = plotA * ptProg;
              drawGlowDot(ctx, px, py, onPlateau ? 5.2 : 4.4, ptCol, 0.42);

              // Carefully staggered non-overlapping numeric labels
              if (pt.valStr) {
                var lx = px;
                var ly = pyTarget - 17;
                var lAlign = 'center';
                if (pt.m === 60) { lx = px + 10; ly = pyTarget - 12; lAlign = 'left'; }
                else if (pt.m === 30) { lx = px + 11; ly = pyTarget - 10; lAlign = 'left'; }
                else if (pt.m === 300) { lx = px; ly = pyTarget - 17; lAlign = 'center'; }
                else if (pt.m === 15) { lx = px; ly = pyTarget - 18; lAlign = 'center'; }
                else if (pt.m === 5) { lx = px; ly = pyTarget - 18; lAlign = 'center'; }

                root.drawMath(ctx, pt.valStr, lx, ly, {
                  size: onPlateau ? 12 : 11,
                  color: onPlateau ? C.goldBright : C.violetBright,
                  align: lAlign,
                  baseline: 'middle'
                });
              }
              ctx.restore();
            }

            // GOLD Dashed Ceiling Line across whole plot (complete by p = 0.80)
            var ceilProg = easeOutCubic(seg(p, 0.768, 0.802));
            if (ceilProg > 0.01) {
              ctx.save();
              ctx.globalAlpha = plotA * ceilProg;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.6;
              ctx.setLineDash([7, 5]);
              ctx.beginPath();
              ctx.moveTo(pLeft, ceilY);
              ctx.lineTo(lerp(pLeft, pRight, ceilProg), ceilY);
              ctx.stroke();
              ctx.setLineDash([]);

              // Top Hero Formula (alpha = 1.0 by p = 0.80)
              root.drawMath(ctx, '$\\rho = \\frac{\\tilde{\\rho}}{1-\\beta} = 20 \\times 0.0025 = 0.05$', 336, 48, {
                size: 16, color: C.goldBright, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            // Right-half 20x Amplification & Plateau Bridge Block (p = 0.72..0.935, alpha >= 0.96 by p = 0.81)
            var bridgeA1 = easeOutCubic(seg(p, 0.720, 0.752));
            var bridgeA2 = easeOutCubic(seg(p, 0.755, 0.785));
            var bridgeA3 = easeOutCubic(seg(p, 0.782, 0.812));

            if (bridgeA1 > 0.01) {
              ctx.save();
              ctx.globalAlpha = plotA * bridgeA1;
              root.drawMath(ctx, '最差 $15/300\\ (5\\%) \\Rightarrow 20\\times$ 放大', 526, 130, {
                size: 12.5, color: C.crimsonBright, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            if (bridgeA2 > 0.01) {
              ctx.save();
              ctx.globalAlpha = plotA * bridgeA2;
              root.drawMath(ctx, '$m = 5:\\ 0.15 \\times \\frac{5}{15} = 0.05$', 526, 168, {
                size: 12.5, color: C.text, align: 'left', baseline: 'middle'
              });
              root.drawMath(ctx, '尾部均值封顶，再集中也不增', 526, 194, {
                size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            if (bridgeA3 > 0.01) {
              ctx.save();
              ctx.globalAlpha = plotA * bridgeA3;
              // Clean gold hairline separator (no box)
              ctx.strokeStyle = 'rgba(247,183,49,0.42)';
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(526, 224);
              ctx.lineTo(742, 224);
              ctx.stroke();

              root.drawMath(ctx, '$\\rho = 20 \\times \\tilde{\\rho}$', 526, 254, {
                size: 14.5, color: C.goldBright, align: 'left', baseline: 'middle'
              });
              root.drawMath(ctx, '$= 20 \\times 0.0025 = 0.05$', 526, 286, {
                size: 14.5, color: C.goldBright, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            // Subtle GOLD impact flash at m = 15 corner when ceiling locks
            var flash3P = seg(p, 0.785, 0.818);
            if (flash3P > 0.005 && flash3P < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, xM15, ceilY, 34, flash3P, {
                color: C.gold, sparks: 8
              });
            }

            ctx.restore();
          }

          // --- Handoff to Scene 4 (p = 0.935..1.000) ---
          // 110px GOLD segment carved from plateau ceiling glides pivot to (250, 225)
          // and sweeps 360 degrees into GOLD disk r = 110px centered at (250, 225).
          var handoffP = seg(p, 0.935, 1.000);
          if (handoffP > 0.002) {
            var moveP = easeInOutCubic(seg(p, 0.938, 0.964));
            var sweepP = easeInOutCubic(seg(p, 0.952, 0.988));
            var lbl4A = easeOutCubic(seg(p, 0.978, 0.994));

            var diskR = 110;
            var pivotX = lerp(xM15 - diskR, 250, moveP); // starts at (189.4, 150) -> (250, 225)
            var pivotY = lerp(ceilY, 225, moveP);
            var sweepAng = sweepP * Math.PI * 2;

            ctx.save();

            // Filled GOLD swept sector / full disk
            if (sweepAng > 0.01) {
              var diskGrad = ctx.createRadialGradient(pivotX, pivotY, 4, pivotX, pivotY, diskR);
              diskGrad.addColorStop(0, 'rgba(247,183,49,0.13)');
              diskGrad.addColorStop(0.78, 'rgba(247,183,49,0.08)');
              diskGrad.addColorStop(1, 'rgba(247,183,49,0.16)');
              ctx.fillStyle = diskGrad;

              ctx.beginPath();
              if (sweepP >= 0.999) {
                ctx.arc(pivotX, pivotY, diskR, 0, Math.PI * 2);
              } else {
                ctx.moveTo(pivotX, pivotY);
                ctx.arc(pivotX, pivotY, diskR, 0, sweepAng, false);
                ctx.closePath();
              }
              ctx.fill();

              // Swept outer GOLD circumference arc
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.arc(pivotX, pivotY, diskR, 0, sweepAng, false);
              ctx.stroke();
            }

            // Rotating 110px radius arm (rests horizontally at angle 0 / 2pi at end)
            var armX = pivotX + Math.cos(sweepAng) * diskR;
            var armY = pivotY + Math.sin(sweepAng) * diskR;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(pivotX, pivotY);
            ctx.lineTo(armX, armY);
            ctx.stroke();

            // Center pivot dot
            drawGlowDot(ctx, pivotX, pivotY, 3.8, C.gold, 0.45);

            // Sweeping glowing tip while rotating
            if (sweepP > 0.01 && sweepP < 0.995) {
              drawGlowDot(ctx, armX, armY, 4.0, C.goldBright, 0.55);
            }

            // Final handoff label matching Scene 4 opening frame
            if (lbl4A > 0.01) {
              ctx.save();
              ctx.globalAlpha = lbl4A;
              drawSoftHalo(ctx, pivotX + diskR * 0.5, pivotY - 14, 38, 13, 0.65);
              root.drawMath(ctx, '$\\rho = 0.05$', pivotX + diskR * 0.5, pivotY - 14, {
                size: 14, color: C.goldBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }

            ctx.restore();
          }
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
