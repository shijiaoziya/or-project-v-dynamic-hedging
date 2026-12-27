/**
 * Scene 62 (#w-sec33-03-ball-tail-20x): 分布球与尾部集中：ρ = ρ̃/(1−β) = 20 × 0.0025 = 0.05
 * Section 3.3.4 — 3-Act, 30.0s Visual Cinema (Scheme B + Wave R17c 3-Panel Synchronized 6-Stage Cinema)
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：承接 §3.3.3 的单点最坏方向 δ*（移 d => ΔL = 0.50 d），通过三图实时联动完整演示
 * 总位移额度 Σ d_s = 0.75 从 m = 300 -> 60 -> 30 -> 15 -> 5 -> 1 逐步集中，揭示 m = 15 时 20x 放大
 * 与有效鲁棒半径 ρ = 0.05 封顶平台的几何机制。
 *
 * Act 1 (p = 0.00..0.22, 6.6s): 分布空间里的球 — B_{rho_tilde}(P_hat) (r = 120px at (240, 220)) + 总位移额度 0.75
 * Act 2 (p = 0.22..0.90, 20.4s): 三图同步 6 阶段联动（情景分布图 + 尾 15 点放大直方图 + ΔCVaR(m) 封顶曲线）
 * Act 3 (p = 0.90..1.00, 3.0s): GOLD 0.05 封顶线扫出圆盘 (200,230) r=90 + x_k, δ* 0px 交接 §3.3.5 (s64)
 *
 * Registers: window.SCENE_STUDIO['w-sec33-03-ball-tail-20x']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 30.0;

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
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    magenta: '#e879f9',
    magentaBright: '#f5d0fe',
    text: '#e2e8f0',
    muted: '#64748b',
    axis: 'rgba(148,163,184,0.45)',
    grid: 'rgba(148,163,184,0.10)'
  };

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.13,
      text: '现在以经验分布 $\\hat{P}$ 为球心、$\\tilde{\\rho} = 0.0025$ 为半径，把所有距离不超过 $0.0025$ 的候选分布圈在一起，就画出了 Wasserstein 分布球。'
    },
    {
      p0: 0.13, p1: 0.22,
      text: '$300$ 个点的平均位移不超过 $0.0025$，换算成总位移额度就是 $\\sum d_s \\le 0.75$，而且这份预算可以在样本点之间任意重新分配。'
    },
    {
      p0: 0.22, p1: 0.38,
      text: '我们把三张图联动起来看：如果把 $0.75$ 均匀摊给全部 $m = 300$ 个点，每点只移 $0.0025$，按每单位增损 $0.50$ 折算，尾部风险 $\\Delta\\text{CVaR}$ 只增加 $0.00125$。'
    },
    {
      p0: 0.38, p1: 0.48,
      text: '可对手不会这么客气——如果让其余 $240$ 个点原地不动，把额度集中推向最差的 $m = 60$ 个点，每点位移立刻放大到 $0.0125$，$\\Delta\\text{CVaR}$ 跟着翻了 $5$ 倍来到 $0.00625$。'
    },
    {
      p0: 0.48, p1: 0.58,
      text: '进一步收缩到最差的 $m = 30$ 个点，单点步长涨到 $0.025$，尾部增损继续爬升到 $0.0125$，已经是均匀搬运时的 $10$ 倍。'
    },
    {
      p0: 0.58, p1: 0.71,
      text: '当预算刚好压进最差的 $m = 15$ 个尾点时，每个尾点都被推走 $0.05$，$\\Delta\\text{CVaR}$ 放大整整 $20$ 倍达到 $0.025$，正好触及有效半径 $\\rho = 0.05$。'
    },
    {
      p0: 0.71, p1: 0.80,
      text: '继续向更少的 $m = 5$ 个点集中已达上限——尽管这 $5$ 根红柱升至 $0.15$，其余 $10$ 根同步回落，尾 $15$ 点均值仍固定保持在 $0.05$，右侧曲线完全走平。'
    },
    {
      p0: 0.80, p1: 0.90,
      text: '即便在极端情形下将全部 $0.75$ 集中于唯一最差情景、其余 $14$ 个尾点保持不变，平均位移依然封顶于 $0.75 / 15 = 0.05$，无法继续抬升。'
    },
    {
      p0: 0.90, p1: 1.01,
      text: '这就锁定了有效鲁棒半径 $\\rho = \\frac{\\tilde{\\rho}}{1-\\beta} = 0.05$；再乘以最坏方向灵敏度 $\\|x_k\\|_2 = 0.50$，最坏损失增量正好等于 $\\rho\\|x_k\\|_2 = 0.025$。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Easing Helpers
  // ---------------------------------------------------------------------------
  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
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

  // Precompute 300 sorted baseline loss bar heights (px) for Panel 2 (yBase = 356)
  // Rightmost 15 bars (idx 285..299) have baseline average ~68px -> baseCvarY = 288
  function buildSortedBars() {
    var bars = [];
    var tailSum = 0;
    for (var i = 0; i < 300; i++) {
      var u = i / 299;
      var tailBoost = u > 0.72 ? Math.pow((u - 0.72) / 0.28, 2.0) * 32 : 0;
      var h = 14 + 28 * Math.pow(u, 1.35) + tailBoost;
      bars.push(h);
      if (i >= 285) tailSum += h;
    }
    return {
      heights: bars,
      tailAvg: tailSum / 15
    };
  }

  // Deterministic 300-point 2D scenario cloud for Panel 1 (x in [28, 248], y in [110, 362])
  // Sorted in ASCENDING loss order (idx 0 = best, idx 285..299 = 15 worst tail points in upper-left crash cluster,
  // idx 299 = single worst extreme point so m = 1 shoots it 108px diagonally across Panel 1 cleanly inside bounds).
  function buildCloudPoints() {
    var seed = 20261227;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function gauss() {
      var u1 = Math.max(1e-6, rand());
      var u2 = rand();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    var raw = [];
    for (var i = 0; i < 300; i++) {
      var z1 = gauss();
      var z2 = gauss();
      var fut = clamp(z1, -2.3, 2.3);
      var put = clamp(-0.85 * z1 + Math.sqrt(1 - 0.85 * 0.85) * z2, -2.3, 2.3);
      raw.push({
        fut: fut,
        put: put,
        x: 138 + fut * 34,
        y: 246 - put * 34
      });
    }
    // Sort DESCENDING by fut so idx 0 = best (highest futures), idx 299 = worst crash point (lowest futures)
    raw.sort(function (a, b) { return b.fut - a.fut; });
    for (var k = 0; k < raw.length; k++) {
      raw[k].idx = k;
      raw[k].isTail = k >= 285;
    }
    // Pin point #299 neatly in upper-left crash corner so 108px (+86.4, +64.8) lands center-stage
    raw[299].x = 58;
    raw[299].y = 176;
    return raw;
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
    var cloudPts = buildCloudPoints();

    // 6 Synchronized Stages in Act 2 (m = 300 -> 60 -> 30 -> 15 -> 5 -> 1)
    var STAGES = [
      {
        m: 300, dStr: '0.0025', tag: '$d = 0.0025$', dPx: 3.5, barLift: 3, cvarPx: 3, dcvar: 0.00125,
        tStart: 0.28, tSettle: 0.32, tEnd: 0.38, col: C.cyanBright,
        eq: '300 点各移 $d = 0.0025 \\;\\Rightarrow\\; \\Delta\\text{CVaR} = 0.00125$'
      },
      {
        m: 60, dStr: '0.0125', tag: '$d = 0.0125$', dPx: 12.0, barLift: 14, cvarPx: 14, dcvar: 0.00625,
        tStart: 0.38, tSettle: 0.42, tEnd: 0.48, col: C.violetBright,
        eq: '60 点各移 $d = 0.0125$（240 点不动）$\\;\\Rightarrow\\; \\Delta\\text{CVaR} = 0.00625\\ (5\\times)$'
      },
      {
        m: 30, dStr: '0.025', tag: '$d = 0.025$', dPx: 22.0, barLift: 28, cvarPx: 28, dcvar: 0.0125,
        tStart: 0.48, tSettle: 0.52, tEnd: 0.58, col: C.violetBright,
        eq: '30 点各移 $d = 0.025$（270 点不动）$\\;\\Rightarrow\\; \\Delta\\text{CVaR} = 0.0125\\ (10\\times)$'
      },
      {
        m: 15, dStr: '0.05', tag: '$d = 0.05\\ (20\\times)$', dPx: 38.0, barLift: 56, cvarPx: 56, dcvar: 0.025,
        tStart: 0.58, tSettle: 0.62, tEnd: 0.71, col: C.goldBright,
        eq: '15 个尾点各移 $d = 0.05$（285 点不动）$\\;\\Rightarrow\\; \\Delta\\text{CVaR} = 0.025\\ (20\\times,\\ \\rho = 0.05)$'
      },
      {
        m: 5, dStr: '0.15', tag: '$d = 0.15$', dPx: 68.0, barLift: 122, cvarPx: 56, dcvar: 0.025,
        tStart: 0.71, tSettle: 0.74, tEnd: 0.80, col: C.crimsonBright,
        eq: '5 点各移 $d = 0.15$，其余 10 尾点不动 $\\;\\Rightarrow\\; 0.15 \\times \\frac{5}{15} = 0.05,\\ \\Delta\\text{CVaR} = 0.025$'
      },
      {
        m: 1, dStr: '0.75', tag: '$d = 0.75$', dPx: 108.0, barLift: 186, cvarPx: 56, dcvar: 0.025,
        tStart: 0.80, tSettle: 0.84, tEnd: 0.90, col: C.goldBright,
        eq: '仅 1 点猛移 $d = 0.75$，其余 14 尾点不动 $\\;\\Rightarrow\\; \\frac{0.75}{15} = 0.05,\\ \\Delta\\text{CVaR} = 0.025$'
      }
    ];

    var REST_STATE = { m: 0, dPx: 0, barLift: 0, cvarPx: 0, dcvar: 0 };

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
        // ACT 1 (p = 0.00..0.22): 分布空间里的球 + 总位移额度 0.75
        // Exact 0px opening handoff from s63: P_hat at (240, 220), VIOLET ball
        // r = 120px, horizontal radius labeled rho_tilde = 0.0025.
        // =====================================================================
        var act1Out = 1 - easeInOutCubic(seg(p, 0.202, 0.220));
        if (act1Out > 0.005 && p < 0.220) {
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

          ctx.beginPath();
          ctx.moveTo(bCx + bR, bCy - 4);
          ctx.lineTo(bCx + bR, bCy + 4);
          ctx.stroke();

          drawSoftHalo(ctx, 300, 204, 46, 14, 0.65);
          root.drawMath(ctx, '$\\tilde{\\rho} = 0.0025$', 300, 206, {
            size: 13, color: C.violetBright, align: 'center', baseline: 'middle'
          });

          // 60 AMBER micro-dots flashing inside ball (p = 0.125..0.200)
          var microP = seg(p, 0.125, 0.200);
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

          // Main Ball Definition Formula (upper right)
          var f1A = easeOutCubic(seg(p, 0.008, 0.036));
          if (f1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1Out * f1A;
            root.drawMath(ctx, '$\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P}) = \\{Q : W_1(\\hat{P}, Q) \\le 0.0025\\}$', 400, 74, {
              size: 15, color: C.text, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Candidate 1: Q_1 (inside ball, dist = 58px at -120 deg)
          var q1A = easeOutCubic(seg(p, 0.038, 0.064));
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
          var q2A = easeOutCubic(seg(p, 0.066, 0.092));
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
            root.drawMath(ctx, '§3.3.2 的 3 点分布', q2x + 16, q2y + 16, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Candidate 3: Q_out (outside ball, dist = 240px at -6 deg, REJECT style)
          var q3A = easeOutCubic(seg(p, 0.094, 0.118));
          var q3Reject = easeInOutCubic(seg(p, 0.106, 0.124));
          if (q3A > 0.01) {
            var q3Ang = -6 * Math.PI / 180;
            var q3x = bCx + 240 * Math.cos(q3Ang);
            var q3y = bCy + 240 * Math.sin(q3Ang);
            var rim3x = bCx + bR * Math.cos(q3Ang);
            var rim3y = bCy + bR * Math.sin(q3Ang);

            ctx.save();
            ctx.globalAlpha = act1Out * q3A;

            ctx.strokeStyle = q3Reject > 0.5 ? 'rgba(100,116,139,0.55)' : 'rgba(245,158,11,0.50)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(rim3x, rim3y);
            ctx.lineTo(q3x, q3y);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = q3Reject > 0.5 ? C.muted : C.amber;
            ctx.beginPath();
            ctx.arc(q3x, q3y, 5.0, 0, Math.PI * 2);
            ctx.fill();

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

          // Total displacement budget equivalence reveal (p = 0.138..0.205)
          var eq075A = easeOutCubic(seg(p, 0.138, 0.168));
          if (eq075A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1Out * eq075A;
            root.drawMath(ctx, '$\\frac{1}{300}\\sum_{s=1}^{300} d_s \\le 0.0025 \\;\\leftrightarrow\\; \\sum_{s=1}^{300} d_s \\le 0.75$', 400, 128, {
              size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Caption: infinitely many distributions inside ball
          var infA = easeOutCubic(seg(p, 0.128, 0.155));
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
        // ACT 2 (p = 0.22..0.90): 3-Panel Synchronized m = 300->60->30->15->5->1 Cinema
        // Panel 1 (x=28..248): 2D 300-point scenario cloud
        // Panel 2 (x=274..502): Piecewise-linear sorted histogram (15 tail bars magnified)
        // Panel 3 (x=528..754): ΔCVaR(m) progressive curve hitting 0.025 (ρ = 0.05) plateau
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.220, 0.252));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.900, 0.928));
        var act2A = act2In * act2Out;

        // Shared Panel 3 ceiling coordinates (also anchor Act 3 handoff sweep)
        var p3Left = 562;
        var p3Right = 742;
        var p3Bottom = 356;
        var p3Top = 132;
        var p3ScaleY = (p3Bottom - p3Top) / 0.030;
        var p3CeilY = p3Bottom - 0.025 * p3ScaleY; // ~169.33
        var log300 = Math.log(300);

        function xOfM3(m) {
          return p3Left + (1 - Math.log(m) / log300) * (p3Right - p3Left);
        }

        function yOfDcvar(v) {
          return p3Bottom - v * p3ScaleY;
        }

        if (act2A > 0.005 && p >= 0.220 && p < 0.928) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // Determine active stage index (-1 = rest before p = 0.28, 0..5 = m = 300..1)
          var stageIdx = -1;
          for (var k = 0; k < STAGES.length; k++) {
            if (p >= STAGES[k].tStart) stageIdx = k;
          }

          var prevSt = stageIdx <= 0 ? REST_STATE : STAGES[stageIdx - 1];
          var curSt = stageIdx < 0 ? REST_STATE : STAGES[stageIdx];
          var transT = stageIdx < 0 ? 0 : easeInOutCubic(seg(p, curSt.tStart, curSt.tSettle));

          // -------------------------------------------------------------------
          // 2.0 Top Readout Strip (y = 22..84, borderless, ZERO PPT boxes)
          // -------------------------------------------------------------------
          root.drawMath(ctx, '移动最差 $m$ 个点：', 28, 34, {
            size: 12.5, color: C.text, align: 'left', baseline: 'middle'
          });

          // 6 compact inline stage numbers highlighting active m
          var stageTickXs = [158, 194, 224, 254, 282, 306];
          for (var sk = 0; sk < STAGES.length; sk++) {
            var isCur = sk === stageIdx;
            var isPast = sk < stageIdx;
            var sCol = isCur ? STAGES[sk].col : (isPast ? C.text : C.muted);
            root.drawMath(ctx, '$' + STAGES[sk].m + '$', stageTickXs[sk], 34, {
              size: isCur ? 13.5 : 11.5, color: sCol, align: 'center', baseline: 'middle',
              weight: isCur ? 'bold' : 'normal'
            });
            if (isCur) {
              ctx.strokeStyle = STAGES[sk].col;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(stageTickXs[sk] - 11, 45);
              ctx.lineTo(stageTickXs[sk] + 11, 45);
              ctx.stroke();
            }
          }

          // Top-right constant total-displacement invariant
          var invColor = stageIdx >= 3 ? C.goldBright : C.violetBright;
          var invExpr = stageIdx < 0
            ? '总位移额度上限：$\\sum d_s \\le 0.75$'
            : '总位移额度恒定：$\\sum d_s = m \\cdot d = 0.75$';
          root.drawMath(ctx, invExpr, 752, 34, {
            size: 12.5, color: invColor, align: 'right', baseline: 'middle'
          });

          // Line 2 exact stage arithmetic (y = 68, centered at 390)
          if (stageIdx < 0) {
            root.drawMath(ctx, '基准分布 $\\hat{P}$（$d = 0$）：左看点群移动，中看尾 15 点均值，右看 $\\Delta\\text{CVaR}$ 曲线', 390, 68, {
              size: 12.5, color: C.text, align: 'center', baseline: 'middle'
            });
          } else {
            var eqIn = easeOutCubic(seg(p, curSt.tStart, curSt.tStart + 0.016));
            ctx.save();
            ctx.globalAlpha = act2A * eqIn;
            root.drawMath(ctx, curSt.eq, 390, 68, {
              size: 12.5, color: curSt.col, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // -------------------------------------------------------------------
          // 2.1 Panel 1 (Left, x = 28..248, y = 110..362): ① 情景分布图 (300 点移动)
          // -------------------------------------------------------------------
          var cCx = 138;
          var cCy = 246;

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(32, cCy);
          ctx.lineTo(242, cCy);
          ctx.moveTo(cCx, 354);
          ctx.lineTo(cCx, 118);
          ctx.stroke();
          drawArrowHead(ctx, 234, cCy, 244, cCy, C.axis, 1.0, 5);
          drawArrowHead(ctx, cCx, 126, cCx, 116, C.axis, 1.0, 5);

          root.drawMath(ctx, '期货', 242, cCy + 13, {
            size: 10, color: C.muted, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '期权', cCx + 8, 122, {
            size: 10, color: C.muted, align: 'left', baseline: 'middle'
          });

          // Adverse return-shift unit vector: -delta* = (+0.04, -0.03) -> canvas (+0.8, +0.6)
          var advX = 0.8;
          var advY = 0.6;
          var prevCutoff = 300 - prevSt.m;
          var curCutoff = 300 - curSt.m;

          // Pass 1: 285 ordinary CYAN points (idx 0..284)
          for (var ci = 0; ci < 285; ci++) {
            var cp = cloudPts[ci];
            var pShift = ci >= prevCutoff ? prevSt.dPx : 0;
            var cShift = ci >= curCutoff ? curSt.dPx : 0;
            var sh = lerp(pShift, cShift, transT);
            var isMov = cShift > 0.1;

            var cxPos = clamp(cp.x + advX * sh, 34, 242);
            var cyPos = clamp(cp.y + advY * sh, 116, 354);

            if (sh > 0.8) {
              ctx.fillStyle = 'rgba(34,211,238,0.18)';
              ctx.beginPath();
              ctx.arc(cp.x, cp.y, 1.6, 0, Math.PI * 2);
              ctx.fill();

              if (sh > 6 && ci % 6 === 0) {
                ctx.strokeStyle = 'rgba(167,139,250,0.42)';
                ctx.lineWidth = 0.85;
                ctx.beginPath();
                ctx.moveTo(cp.x, cp.y);
                ctx.lineTo(cxPos, cyPos);
                ctx.stroke();
              }
            }

            var dotAlpha = stageIdx < 0 ? 0.56 : (isMov ? 0.78 : 0.26);
            ctx.fillStyle = isMov && stageIdx >= 1
              ? 'rgba(167,139,250,' + dotAlpha.toFixed(2) + ')'
              : 'rgba(34,211,238,' + dotAlpha.toFixed(2) + ')';
            ctx.beginPath();
            ctx.arc(cxPos, cyPos, isMov ? 2.0 : 1.7, 0, Math.PI * 2);
            ctx.fill();
          }

          // Pass 2: 15 worst CRIMSON tail points (idx 285..299)
          for (var ti = 285; ti < 300; ti++) {
            var tp = cloudPts[ti];
            var ptShift = ti >= prevCutoff ? prevSt.dPx : 0;
            var ctShift = ti >= curCutoff ? curSt.dPx : 0;
            var tSh = lerp(ptShift, ctShift, transT);
            var tMov = ctShift > 0.1;
            var isSingleExtreme = (ti === 299 && curSt.m === 1);

            var txPos = clamp(tp.x + advX * tSh, 34, 242);
            var tyPos = clamp(tp.y + advY * tSh, 116, 354);

            // Ghost origin ring at P_hat
            if (tSh > 0.6) {
              ctx.strokeStyle = isSingleExtreme ? 'rgba(247,183,49,0.55)' : 'rgba(239,83,80,0.40)';
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.arc(tp.x, tp.y, 2.2, 0, Math.PI * 2);
              ctx.stroke();
            }

            // Luminous displacement arrow
            if (tSh > 4.0) {
              var arrCol = isSingleExtreme ? C.goldBright : C.crimsonBright;
              ctx.strokeStyle = isSingleExtreme ? C.gold : 'rgba(239,83,80,0.72)';
              ctx.lineWidth = isSingleExtreme ? 2.0 : 1.15;
              ctx.beginPath();
              ctx.moveTo(tp.x, tp.y);
              ctx.lineTo(txPos, tyPos);
              ctx.stroke();

              if (isSingleExtreme || (curSt.m <= 5 && tMov) || (ti % 3 === 0 && tSh > 12)) {
                drawArrowHead(ctx, tp.x, tp.y, txPos, tyPos, arrCol, isSingleExtreme ? 2.0 : 1.25, isSingleExtreme ? 7 : 5);
              }
            }

            // Active point dot (bright GOLD halo on #299 during m = 1)
            if (isSingleExtreme) {
              drawGlowDot(ctx, txPos, tyPos, 3.8, C.goldBright, 0.70);
            } else {
              ctx.fillStyle = tMov ? C.crimsonBright : 'rgba(239,83,80,0.48)';
              ctx.beginPath();
              ctx.arc(txPos, tyPos, tMov ? 2.6 : 2.1, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Active arrow length tag in upper-left of Panel 1 (strictly clear of 期权 at x=146)
          if (stageIdx >= 0) {
            drawSoftHalo(ctx, 74, 126, 42, 11, 0.72);
            root.drawMath(ctx, curSt.tag, 34, 126, {
              size: 10.5, color: curSt.col, align: 'left', baseline: 'middle'
            });
          }

          root.drawMath(ctx, '① 情景分布图（300 点移动）', 138, 394, {
            size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
          });

          // -------------------------------------------------------------------
          // 2.2 Panel 2 (Center, x = 274..502, y = 110..362): ② 损失排序直方图（尾 15 点放大）
          // Piecewise-linear x: idx 0..284 in [278, 430], 95% divider at 434,
          // idx 285..299 (15 individual countable CRIMSON bars, w=3.6, gap=0.5) in [438, 499].
          // -------------------------------------------------------------------
          var p2BaseY = 356;
          var p2MinTopY = 118; // Clean ceiling cap for m=1 bar #299

          // Baseline axis
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(274, p2BaseY);
          ctx.lineTo(504, p2BaseY);
          ctx.stroke();

          // Dashed 95% divider at x = 434
          ctx.save();
          ctx.strokeStyle = 'rgba(148,163,184,0.34)';
          ctx.lineWidth = 1.0;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(434, 124);
          ctx.lineTo(434, p2BaseY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          root.drawMath(ctx, '$95\\%$', 434, 370, {
            size: 9.5, color: C.muted, align: 'center', baseline: 'middle'
          });
          root.drawMath(ctx, '最差 15 点', 474, 370, {
            size: 9.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          // Draw 285 ordinary bars (idx 0..284) in x = 278..430
          var ordPitch = 152 / 285;
          for (var oi = 0; oi < 285; oi++) {
            var oPrevLift = oi >= prevCutoff ? prevSt.barLift : 0;
            var oCurLift = oi >= curCutoff ? curSt.barLift : 0;
            var oLift = lerp(oPrevLift, oCurLift, transT);
            var oBase = barData.heights[oi];
            var oBx = 278 + oi * ordPitch;

            ctx.fillStyle = 'rgba(34,211,238,0.40)';
            ctx.fillRect(oBx, p2BaseY - oBase, 0.65, oBase);

            if (oLift > 0.2) {
              ctx.fillStyle = stageIdx >= 1 ? C.violetBright : C.cyanBright;
              ctx.fillRect(oBx, p2BaseY - oBase - oLift, 0.65, oLift);
            }
          }

          // Draw 15 individual countable CRIMSON tail bars (idx 285..299) in x = 438..499
          var bar299TopY = p2BaseY - barData.heights[299];
          for (var ri = 285; ri < 300; ri++) {
            var rPrevLift = ri >= prevCutoff ? prevSt.barLift : 0;
            var rCurLift = ri >= curCutoff ? curSt.barLift : 0;
            var rLift = lerp(rPrevLift, rCurLift, transT);
            var rBase = barData.heights[ri];
            var rBx = 438 + (ri - 285) * 4.1;
            var rawTopY = p2BaseY - rBase - rLift;
            var clampedTopY = Math.max(p2MinTopY, rawTopY);
            var drawnLift = Math.max(0, (p2BaseY - rBase) - clampedTopY);
            var isBar299Peak = (ri === 299 && curSt.m === 1);

            if (ri === 299) bar299TopY = clampedTopY;

            ctx.fillStyle = 'rgba(239,83,80,0.58)';
            ctx.fillRect(rBx, p2BaseY - rBase, 3.6, rBase);

            if (drawnLift > 0.25) {
              ctx.fillStyle = isBar299Peak ? C.gold : C.crimsonBright;
              ctx.fillRect(rBx, clampedTopY, 3.6, drawnLift);
            }
          }

          // Single-bar break arrow + ↑ 0.75 callout during m = 1
          if (curSt.m === 1 && transT > 0.45) {
            var peakA = clamp01((transT - 0.45) / 0.45);
            ctx.save();
            ctx.globalAlpha = act2A * peakA;
            drawArrowHead(ctx, 497.2, p2MinTopY + 14, 497.2, p2MinTopY - 6, C.goldBright, 1.5, 5);
            root.drawMath(ctx, '↑ $0.75$', 491, p2MinTopY + 8, {
              size: 10.5, color: C.goldBright, align: 'right', baseline: 'middle'
            });
            ctx.restore();
          }

          // Baseline & Live CVaR_{0.95} average waterline
          var p2BaseCvarY = p2BaseY - barData.tailAvg; // ~288
          var curCvarPx = lerp(prevSt.cvarPx, curSt.cvarPx, transT);
          var p2CurCvarY = p2BaseCvarY - curCvarPx;
          var cvarLocked = (stageIdx >= 3 && (stageIdx > 3 || transT > 0.85));

          // Ghost baseline CVaR reference & delta fill when elevated
          if (curCvarPx > 1.2) {
            ctx.save();
            ctx.strokeStyle = 'rgba(239,83,80,0.34)';
            ctx.lineWidth = 1.0;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(278, p2BaseCvarY);
            ctx.lineTo(502, p2BaseCvarY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = cvarLocked ? 'rgba(247,183,49,0.12)' : 'rgba(239,83,80,0.12)';
            ctx.fillRect(438, p2CurCvarY, 61, curCvarPx);
            ctx.restore();
          }

          // Active CVaR waterline (locks rock-flat at +56px for m = 15, 5, 1)
          var wlCol = cvarLocked ? C.gold : C.crimson;
          ctx.save();
          ctx.strokeStyle = cvarLocked ? 'rgba(247,183,49,0.45)' : 'rgba(239,83,80,0.35)';
          ctx.lineWidth = 1.0;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(278, p2CurCvarY);
          ctx.lineTo(436, p2CurCvarY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = wlCol;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(436, p2CurCvarY);
          ctx.lineTo(502, p2CurCvarY);
          ctx.stroke();
          ctx.restore();

          // CVaR label cleanly on left side above dashed line (zero collision with Panel 3)
          var cvarTag = cvarLocked
            ? '$\\text{CVaR}_{0.95}$（封顶 $+0.025$）'
            : '$\\text{CVaR}_{0.95}$';
          root.drawMath(ctx, cvarTag, 280, p2CurCvarY - 12, {
            size: 10.5, color: cvarLocked ? C.goldBright : C.crimsonBright, align: 'left', baseline: 'middle'
          });

          root.drawMath(ctx, '② 损失排序直方图（尾 15 点放大）', 388, 394, {
            size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
          });

          // -------------------------------------------------------------------
          // 2.3 Panel 3 (Right, x = 528..754, y = 110..362): ③ ΔCVaR 随 m 变化曲线
          // Log-spaced x ticks: 300 -> 60 -> 30 -> 15 -> 5 -> 1 left-to-right
          // -------------------------------------------------------------------
          // Subtle horizontal gridlines + Y ticks
          var p3YTicks = [
            { v: 0.00, str: '$0$' },
            { v: 0.01, str: '$0.01$' },
            { v: 0.02, str: '$0.02$' },
            { v: 0.025, str: '$0.025$' },
            { v: 0.03, str: '$0.03$' }
          ];
          for (var yi = 0; yi < p3YTicks.length; yi++) {
            var yv = p3YTicks[yi].v;
            var yy = yOfDcvar(yv);
            var isCap = Math.abs(yv - 0.025) < 1e-6;
            if (yv > 0 && !isCap) {
              ctx.strokeStyle = C.grid;
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(p3Left, yy);
              ctx.lineTo(p3Right, yy);
              ctx.stroke();
            }
            root.drawMath(ctx, p3YTicks[yi].str, p3Left - 6, yy, {
              size: isCap ? 10 : 9.5,
              color: isCap ? C.goldBright : C.muted,
              align: 'right',
              baseline: 'middle'
            });
          }

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(p3Left, p3Top - 4);
          ctx.lineTo(p3Left, p3Bottom);
          ctx.lineTo(p3Right + 8, p3Bottom);
          ctx.stroke();

          root.drawMath(ctx, '$\\Delta\\text{CVaR}$', p3Left, 118, {
            size: 11, color: C.text, align: 'left', baseline: 'middle'
          });

          // GOLD dashed ceiling line at ΔCVaR = 0.025 (y = 169.3)
          ctx.save();
          ctx.strokeStyle = stageIdx >= 3 ? C.gold : 'rgba(247,183,49,0.45)';
          ctx.lineWidth = stageIdx >= 3 ? 1.5 : 1.1;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(p3Left, p3CeilY);
          ctx.lineTo(p3Right, p3CeilY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          root.drawMath(ctx, '封顶 $0.025$（$\\rho = 0.05$）', p3Right + 2, p3CeilY - 14, {
            size: 10, color: C.goldBright, align: 'right', baseline: 'middle'
          });

          // X-axis log ticks (300 -> 60 -> 30 -> 15 -> 5 -> 1)
          for (var xi = 0; xi < STAGES.length; xi++) {
            var xm = xOfM3(STAGES[xi].m);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(xm, p3Bottom);
            ctx.lineTo(xm, p3Bottom + 4);
            ctx.stroke();

            var isActiveTick = xi === stageIdx;
            var is15Tick = STAGES[xi].m === 15;
            root.drawMath(ctx, '$' + STAGES[xi].m + '$', xm, p3Bottom + 14, {
              size: (isActiveTick || is15Tick) ? 10 : 9.5,
              color: isActiveTick ? STAGES[xi].col : (is15Tick ? C.goldBright : C.muted),
              align: 'center',
              baseline: 'middle'
            });
          }

          // Vertical dashed guide at m = 15 once reached
          if (stageIdx >= 3) {
            var x15 = xOfM3(15);
            ctx.save();
            ctx.strokeStyle = 'rgba(247,183,49,0.42)';
            ctx.lineWidth = 1.0;
            ctx.setLineDash([3, 4]);
            ctx.beginPath();
            ctx.moveTo(x15, p3CeilY);
            ctx.lineTo(x15, p3Bottom);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // Progressive theoretical curve + live glowing dot synced to stageIdx & transT
          if (stageIdx >= 0) {
            var prevX3 = stageIdx === 0 ? xOfM3(300) : xOfM3(STAGES[stageIdx - 1].m);
            var curX3 = xOfM3(STAGES[stageIdx].m);
            var liveX3 = lerp(prevX3, curX3, transT);
            var liveY3 = stageIdx === 0
              ? lerp(p3Bottom, yOfDcvar(STAGES[0].dcvar), transT)
              : yOfDcvar(Math.min(0.025, 0.00125 * 300 / Math.exp((1 - (liveX3 - p3Left) / (p3Right - p3Left)) * log300)));

            var x15Pos = xOfM3(15);

            // Rising VIOLET ramp (from m = 300 up to min(liveX3, x15Pos))
            if (liveX3 > p3Left + 0.5) {
              var rampEnd = Math.min(liveX3, x15Pos);
              ctx.save();
              ctx.strokeStyle = C.violetBright;
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              var rSteps = 44;
              for (var rs = 0; rs <= rSteps; rs++) {
                var rx = lerp(p3Left, rampEnd, rs / rSteps);
                var rm = Math.exp((1 - (rx - p3Left) / (p3Right - p3Left)) * log300);
                var rv = Math.min(0.025, 0.00125 * 300 / rm);
                var ry = yOfDcvar(rv);
                if (rs === 0) ctx.moveTo(rx, ry);
                else ctx.lineTo(rx, ry);
              }
              ctx.stroke();
              ctx.restore();
            }

            // Flat GOLD plateau (from x15Pos to liveX3 when liveX3 > x15Pos)
            if (liveX3 > x15Pos + 0.5) {
              ctx.save();
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(x15Pos, p3CeilY);
              ctx.lineTo(liveX3, p3CeilY);
              ctx.stroke();
              ctx.restore();
            }

            // Settled stage dots
            for (var dk = 0; dk < stageIdx; dk++) {
              var dx3 = xOfM3(STAGES[dk].m);
              var dy3 = yOfDcvar(STAGES[dk].dcvar);
              drawGlowDot(ctx, dx3, dy3, STAGES[dk].m <= 15 ? 4.0 : 3.4, STAGES[dk].m <= 15 ? C.gold : C.violetBright, 0.35);
            }

            // Live glowing dot at curve tip
            drawGlowDot(ctx, liveX3, liveY3, 4.8, curSt.col, 0.65);
          }

          root.drawMath(ctx, '③ CVaR 增量（m=15 起封顶）', 641, 394, {
            size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
          });

          // GOLD impact flash at Stage 4 (m = 15, p = 0.616..0.648) on BOTH Panel 2 CVaR & Panel 3 corner
          var flash15P = seg(p, 0.616, 0.648);
          if (flash15P > 0.005 && flash15P < 0.995) {
            if (typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, xOfM3(15), p3CeilY, 34, flash15P, {
                color: C.gold, sparks: 10
              });
              root.drawImpactFlash(ctx, 468, p2BaseCvarY - 56, 36, flash15P, {
                color: C.gold, sparks: 8
              });
            }
            if (typeof root.drawVignettePulse === 'function') {
              root.drawVignettePulse(ctx, WORLD_W, WORLD_H, Math.sin(flash15P * Math.PI) * 0.28, C.gold);
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 / Outgoing Handoff (p = 0.90..1.00, 3.0s) -> s64 (§3.3.5)
        // 90px GOLD ceiling segment carved from Panel 3 sweeps 360 deg into
        // exact GOLD disk (200, 230), r = 90px + locked EMERALD x_k & MAGENTA delta*
        // + GOLD readout at (308, 230) matching s64 Act 1 opening frame pixel-for-pixel.
        // =====================================================================
        var handoffP = seg(p, 0.905, 1.000);
        if (handoffP > 0.002) {
          var moveP = easeInOutCubic(seg(p, 0.912, 0.952));
          var sweepP = easeInOutCubic(seg(p, 0.934, 0.976));
          var axesIn = easeOutCubic(seg(p, 0.952, 0.980));
          var vecIn = easeOutCubic(seg(p, 0.956, 0.984));
          var lbl5A = easeOutCubic(seg(p, 0.968, 0.990));

          var diskR = 90;
          var pivotX = lerp(p3Right - diskR, 200, moveP); // (652, 169.3) -> (200, 230)
          var pivotY = lerp(p3CeilY, 230, moveP);
          var sweepAng = sweepP * Math.PI * 2;

          ctx.save();

          // Faint x-plane axes & Quadrant II EMERALD tint matching s64 p=0.00
          if (axesIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = axesIn * 0.85;
            ctx.fillStyle = 'rgba(52,211,153,0.04)';
            ctx.fillRect(40, 74, 200 - 40, 230 - 74);

            ctx.strokeStyle = 'rgba(148,163,184,0.28)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(42, 230);
            ctx.lineTo(324, 230);
            ctx.moveTo(200, 78);
            ctx.lineTo(200, 342);
            ctx.stroke();
            ctx.restore();
          }

          // Filled GOLD swept sector / full disk (matching s64 gradient & glow)
          if (sweepAng > 0.01) {
            var diskGrad = ctx.createRadialGradient(pivotX, pivotY, 4, pivotX, pivotY, diskR);
            diskGrad.addColorStop(0, 'rgba(247,183,49,0.05)');
            diskGrad.addColorStop(0.75, 'rgba(247,183,49,0.12)');
            diskGrad.addColorStop(1, 'rgba(247,183,49,0.22)');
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

            ctx.save();
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.0;
            ctx.shadowColor = C.gold;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(pivotX, pivotY, diskR, 0, sweepAng, false);
            ctx.stroke();
            ctx.restore();
          }

          // Rotating 90px GOLD radius arm
          var armX = pivotX + Math.cos(sweepAng) * diskR;
          var armY = pivotY + Math.sin(sweepAng) * diskR;
          ctx.save();
          ctx.globalAlpha = lerp(1.0, 0.55, easeInOutCubic(seg(p, 0.976, 0.992)));
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(pivotX, pivotY);
          ctx.lineTo(armX, armY);
          ctx.stroke();
          ctx.restore();

          drawGlowDot(ctx, pivotX, pivotY, 3.4, C.gold, 0.42);
          if (sweepP > 0.01 && sweepP < 0.995) {
            drawGlowDot(ctx, armX, armY, 3.8, C.goldBright, 0.55);
          }

          // Locked EMERALD x_k & MAGENTA delta* matching s64 p=0.00 pixel-for-pixel
          if (vecIn > 0.01) {
            var xkLen = 200 * (diskR / 110) * vecIn;
            var xkTipX = 200 - 0.8 * xkLen;
            var xkTipY = 230 - 0.6 * xkLen;
            var dLen = diskR * vecIn;
            var dTipX = 200 - 0.8 * dLen;
            var dTipY = 230 - 0.6 * dLen;

            ctx.save();
            ctx.globalAlpha = vecIn;
            drawArrowHead(ctx, 200, 230, xkTipX, xkTipY, C.emerald, 2.4, 9);
            drawArrowHead(ctx, 200, 230, dTipX, dTipY, C.magenta, 2.5, 9);
            drawGlowDot(ctx, dTipX, dTipY, 3.6, C.magentaBright, 0.65);
            ctx.restore();
          }

          // Final handoff labels matching s64 opening frame + readout at (308, 230)
          if (lbl5A > 0.01) {
            ctx.save();
            ctx.globalAlpha = lbl5A;
            root.drawMath(ctx, '$x_k$', 65.1, 117.8, {
              size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\delta^*$', 116, 190, {
              size: 13.5, color: C.magentaBright, align: 'right', baseline: 'middle'
            });
            drawSoftHalo(ctx, 245, 214, 34, 12, 0.65);
            root.drawMath(ctx, '$\\rho = 0.05$', 245, 214, {
              size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\delta^{*\\top} x_k = \\rho\\|x_k\\|_2 = 0.025$', 308, 230, {
              size: 14.5, color: C.goldBright, align: 'left', baseline: 'middle'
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
