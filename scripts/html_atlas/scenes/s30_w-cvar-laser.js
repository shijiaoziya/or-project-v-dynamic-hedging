/**
 * Scene 30 (#w-cvar-laser): Rockafellar–Uryasev CVaR 线性化与分段导数证明
 * Pure 3Blue1Brown Mathematical & Linear-Algebra Studio Stage
 * (duration: 24.0, zoom = 1.0, ZERO PPT boxes, ZERO canvas top title bar,
 *  ZERO childish analogies, explicit align on every drawMath):
 *
 *   Act 1 (0.00..0.30): 20 sorted losses L^(1) <= ... <= L^(20) (L^(19)=9.0%,
 *                       L^(20)=12.0%); sorting is non-linear/non-differentiable ->
 *                       introduce threshold η and linear slacks z_s = max(L^(s)-η, 0)
 *                       (z_s >= L^(s)-η, z_s >= 0), defining
 *                       F_0.95(η) = η + (1/((1-0.95)*20)) sum z_s = η + sum z_s.
 *   Act 2 (0.30..0.68): Exact piecewise derivative F'(η) = 1 - k:
 *                       - η = 6.7% (k=3): +Δη raises η by +Δη and shrinks 3 slacks
 *                         by -3Δη -> F'(η) = 1 - 3 = -2 < 0 (strictly decreasing).
 *                       - η = 14.8% (k=0): F'(η) = 1 - 0 = +1 > 0 (strictly increasing).
 *   Act 3 (0.68..1.00): Exact first-order optimality F'(η) = 1 - 1 = 0 on
 *                       η in [9.0%, 12.0%] (exact 5% = 1/20 excess): left endpoint
 *                       locks η* = 9.0% = VaR_0.95; horizontal golden "=" beam +
 *                       drawImpactFlash aligns F(η*) = 9.0% + 3.0% = 12.0% directly
 *                       with worst-5% loss 12.0% = CVaR_0.95 (纯线性规划精确等价 ✓).
 *
 * Interactive: preserves η slider in buildControls with smooth idle auto-play.
 * Registers  : window.SCENE_STUDIO['w-cvar-laser']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.44)',
    gold: '#f7b731',
    goldLight: '#fde68a',
    red: '#ef5350',
    redBright: '#ff7961',
    teal: '#26a69a',
    tealBright: '#5eead4',
    tealSoft: 'rgba(38,166,154,0.62)',
    barSafe: 'rgba(100,116,139,0.50)',
    barSafeEdge: 'rgba(148,163,184,0.34)',
    cyan: '#38bdf8',
    orange: '#fb923c',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var DEFAULT_LOSSES = [-4, -3, -2, -2, -1, -1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 9, 12];
  var BETA = 0.95;

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.15,
      text: '先定义 Rockafellar–Uryasev 线性规划的两组核心辅助变量：标量阈值 $\\eta \\in \\mathbb{R}$（候选 VaR 临界线）与非负松弛 $z_s=\\max(L^{(s)}-\\eta,0) \\ge 0$，等价于纯线性约束 $z_s \\ge L^{(s)}-\\eta,\\; z_s \\ge 0$。'
    },
    {
      p0: 0.15,
      p1: 0.26,
      text: '20 个升序情景损失 $L^{(1)} \\le \\cdots \\le L^{(20)}$ 中，最差 $5\\%$ 为 $L^{(20)}=12.0\\%$（$L^{(19)}=9.0\\%$）。但直接排序属于非线性不可微算子，无法直接写入凸优化。'
    },
    {
      p0: 0.26,
      p1: 0.405,
      text: '引入阈值变量 $\\eta$ 与非负线性松弛 $z_s=\\max(L^{(s)}-\\eta,0)$（$z_s \\ge L^{(s)}-\\eta,\\; z_s \\ge 0$），构造辅助函数 $F_{0.95}(\\eta)=\\eta+\\frac{1}{(1-0.95)\\cdot 20}\\sum_{s=1}^{20} z_s=\\eta+\\sum z_s$。'
    },
    {
      p0: 0.405,
      p1: 0.562,
      text: '考察分段导数 $F\'(\\eta)=1-k$：当 $\\eta=6.7\\%$ 时有 $k=3$ 个情景超额，$\\eta$ 增加 $+\\Delta\\eta$ 会令 $3$ 个松弛各缩 $-\\Delta\\eta$，故 $F\'(\\eta)=1-3=-2<0$，严格递减。'
    },
    {
      p0: 0.562,
      p1: 0.732,
      text: '当 $\\eta=14.8\\%$ 时，全部情景均低于阈值（$k=0,\\; \\sum z_s=0$），$F_{0.95}(\\eta)=\\eta$ 沿对角线 $y=\\eta$ 上升，导数 $F\'(\\eta)=1-0=+1>0$，严格递增。'
    },
    {
      p0: 0.732,
      p1: 0.83,
      text: '当 $\\eta \\in [9.0\\%, 12.0\\%]$ 时，恰有 $k=1$ 个情景（$5\\% \\times 20$）超额，一阶导数精确为零 $F\'(\\eta)=1-1=0$，形成全局最小平台；左端点锁定 $\\eta^*=9.0\\%=\\text{VaR}_{0.95}$。'
    },
    {
      p0: 0.83,
      p1: 1.01,
      text: '水平等号线验证：全局极小值 $F(\\eta^*)=9.0\\%+3.0\\%=12.0\\%$ 精确等于最差 $5\\%$ 真实损失均值 $\\text{CVaR}_{0.95}$——Rockafellar–Uryasev 线性规划无需排序即可精确等价求解！'
    }
  ];

  function getSubtitle(p) {
    for (var i = 0; i < SUBTITLES.length; i++) {
      if (p >= SUBTITLES[i].p0 && p < SUBTITLES[i].p1) return SUBTITLES[i].text;
    }
    return SUBTITLES[SUBTITLES.length - 1].text;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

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
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var safeOpts = {
      size: o.size || 11,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    };
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, safeOpts);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]|\\text/g, ''), x, y, safeOpts);
    }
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

  function drawPointBead(ctx, cx, cy, r, color, glowAlpha) {
    ctx.save();
    if (glowAlpha > 0.01) {
      ctx.fillStyle = color;
      ctx.globalAlpha = glowAlpha * 0.30;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    var grad = ctx.createRadialGradient(cx - r * 0.30, cy - r * 0.32, r * 0.12, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.40, color);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function extractLosses(data) {
    var arr = (data && data.cvar_20_toy && Array.isArray(data.cvar_20_toy.sorted_losses_pct) && data.cvar_20_toy.sorted_losses_pct.length >= 10)
      ? data.cvar_20_toy.sorted_losses_pct.slice()
      : DEFAULT_LOSSES.slice();
    arr.sort(function (a, b) { return a - b; });
    return arr;
  }

  function evalRU(losses, eta, beta) {
    var n = losses.length;
    var denom = (1 - beta) * n; // = 1.0 for n = 20, beta = 0.95
    var sumZ = 0;
    var k = 0;
    var slices = [];
    for (var i = 0; i < n; i++) {
      var z = losses[i] - eta;
      if (z > 1e-9) {
        sumZ += z;
        k++;
        slices.push({ idx: i, loss: losses[i], z: z });
      }
    }
    var excess = sumZ / denom;
    var F = eta + excess;
    var slope = 1 - k / denom;
    return {
      eta: eta,
      k: k,
      pctAbove: (k / n) * 100,
      sumZ: sumZ,
      excess: excess,
      F: F,
      slope: slope,
      slices: slices
    };
  }

  // 24-second 3-act mathematical proof trajectory:
  //   0.00..0.13 : sorted losses L^(1)..L^(20) + non-differentiable sorting diagnosis
  //   0.13..0.30 : threshold η & linear slacks z_s = max(L^(s) - η, 0) introduced (7.8% -> 6.73%)
  //   0.30..0.485: Act 2a hold at η = 6.73% (k = 3, F'(η) = 1 - 3 = -2 < 0, F = 14.5%)
  //   0.485..0.58: smooth sweep 6.73% -> 14.8% plotting full piecewise-linear convex curve
  //   0.58..0.685: Act 2b hold at η = 14.8% (k = 0, F'(η) = 1 - 0 = +1 > 0, F = 14.8%)
  //   0.685..0.79: Act 3a smooth convergence 14.8% -> η* = 9.0% (k = 1, F'(η) = 1 - 1 = 0)
  //   0.79..1.00 : Act 3b locked at η* = 9.0% = VaR_0.95 + horizontal "=" beam -> 12.0% = CVaR_0.95
  function autoEtaAt(p, var95, maxLoss) {
    var etaLow = 6.73;
    var etaHigh = maxLoss + 2.8; // 14.8%
    if (p < 0.13) return 7.8;
    if (p < 0.27) return lerp(7.8, etaLow, easeInOutCubic(seg(p, 0.13, 0.27)));
    if (p < 0.485) return etaLow;
    if (p < 0.58) return lerp(etaLow, etaHigh, easeInOutCubic(seg(p, 0.485, 0.58)));
    if (p < 0.685) return etaHigh;
    if (p < 0.79) return lerp(etaHigh, var95, easeInOutCubic(seg(p, 0.685, 0.79)));
    return var95;
  }

  root.SCENE_STUDIO['w-cvar-laser'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var losses = extractLosses(data);
    var S = losses.length;
    var tailCount = Math.max(1, Math.round((1 - BETA) * S)); // 1
    var var95 = losses[S - tailCount - 1];                   // 9.0
    var maxLoss = losses[S - 1];                             // 12.0
    var cvar95 = evalRU(losses, var95, BETA).F;              // 12.0

    var WORLD_W = 760;
    var WORLD_H = 420;
    var KEYFRAMES = [
      { p: 0.00, cx: 380, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 380, cy: 210, zoom: 1.0 }
    ];

    var SLIDER_MIN = 4.0;
    var SLIDER_MAX = 15.5;

    var userEta = null;
    var sliderEl = null;
    var readoutEl = null;

    function fmtConsistent(ru) {
      var etaR = Math.round(ru.eta * 10) / 10;
      var excR = Math.round(ru.excess * 10) / 10;
      var fR = Math.round((etaR + excR) * 10) / 10;
      return {
        etaStr: etaR.toFixed(1),
        excStr: excR.toFixed(1),
        fStr: fR.toFixed(1)
      };
    }

    function syncControls(ru, fmt, hideReadout) {
      if (sliderEl && userEta === null) {
        sliderEl.value = clamp(ru.eta, SLIDER_MIN, SLIDER_MAX).toFixed(1);
      }
      if (readoutEl) {
        if (hideReadout) {
          readoutEl.style.visibility = 'hidden';
          readoutEl.textContent = '';
          return;
        }
        readoutEl.style.visibility = 'visible';
        var isOpt = ru.eta >= var95 - 0.15 && ru.eta <= maxLoss + 0.15;
        var isVarLock = Math.abs(ru.eta - var95) <= 0.15;
        var slopeInt = Math.round(ru.slope);
        var slopeStr = slopeInt === 0 ? '0' : (slopeInt > 0 ? ('+' + slopeInt) : String(slopeInt));
        var f = fmt || fmtConsistent(ru);
        readoutEl.textContent =
          'η = ' + f.etaStr + '% · ' +
          '超标 k = ' + ru.k + ' · ' +
          'F\' = ' + slopeStr + ' · ' +
          'F = ' + f.fStr + '%' +
          (isVarLock ? ' ★ VaR/CVaR' : '');
        readoutEl.style.color = isOpt ? C.tealBright : (ru.k > tailCount ? C.redBright : C.gold);
      }
    }

    // Act 0 (p = 0.00..0.15): Clean Rockafellar–Uryasev LP Variable Definition Beat
    // Zero PPT boxes, zero top title bar, explicit align on every drawMath
    function drawAct0(ctx, p, t) {
      var u0 = seg(p, 0.00, 0.15);
      var fadeOut = 1 - easeOutCubic(seg(p, 0.132, 0.15));
      if (fadeOut <= 0.001) return;

      var aDiag = easeOutCubic(seg(u0, 0.00, 0.14)) * fadeOut;
      var aVar1 = easeOutCubic(seg(u0, 0.04, 0.22)) * fadeOut;
      var aVar2 = easeOutCubic(seg(u0, 0.22, 0.44)) * fadeOut;
      var aLP = easeOutCubic(seg(u0, 0.46, 0.68)) * fadeOut;

      ctx.save();
      ctx.globalAlpha = fadeOut;

      // Subtle vertical hairline separating geometry (left) and definitions (right)
      ctx.strokeStyle = 'rgba(148,163,184,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(366, 36);
      ctx.lineTo(366, 386);
      ctx.stroke();

      // -----------------------------------------------------------------------
      // LEFT SIDE (x = 46..346): Sorting vs. Auxiliary Variables (η, z_s)
      // -----------------------------------------------------------------------
      ctx.save();
      ctx.globalAlpha = aDiag;

      drawTag(ctx, '排序求 Top-5% 均值：非线性、非凸 ✕', 196, 46, {
        size: 11, color: C.redBright, align: 'center', weight: '700'
      });
      drawMathSafe(ctx, '$\\downarrow\\;\\text{引入辅助变量 }(\\eta,\\, z_s)\\text{ 转化为纯线性规划 (LP)}$', 196, 72, {
        size: 10, color: C.tealBright, align: 'center', baseline: 'middle', weight: 'bold'
      });

      // Clean open-axis 8-bar sample loss diagram
      var axX = 62;
      var axW = 268;
      var axTop = 104;
      var axBot = 310;
      var axZero = 286;
      var sampleL = [-1, 0.5, 2.0, 3.2, 4.5, 6.2, 9.0, 12.0];
      var demoEta = 6.8;
      var scY = (axZero - axTop - 16) / 13.0;
      function dMapY(v) { return axZero - v * scY; }

      // Open axes
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(axX, axTop);
      ctx.lineTo(axX, axBot);
      ctx.moveTo(axX, axZero);
      ctx.lineTo(axX + axW + 6, axZero);
      ctx.stroke();
      drawArrowHead(ctx, axX, axTop + 10, axX, axTop - 2, 5.5, C.axis);
      drawArrowHead(ctx, axX + axW - 6, axZero, axX + axW + 8, axZero, 5.5, C.axis);

      drawMathSafe(ctx, '$L^{(s)}$', axX - 8, axTop + 8, {
        size: 10.5, color: C.slate, align: 'right', baseline: 'middle'
      });
      drawMathSafe(ctx, '$s$', axX + axW + 14, axZero, {
        size: 10.5, color: C.muted, align: 'left', baseline: 'middle'
      });

      var dSlot = axW / sampleL.length;
      var dBarW = dSlot * 0.58;
      var yDemoEta = dMapY(demoEta);

      for (var bi = 0; bi < sampleL.length; bi++) {
        var lv = sampleL[bi];
        var bcx = axX + (bi + 0.5) * dSlot;
        var bx0 = bcx - dBarW * 0.5;
        var yTopB = dMapY(lv);
        if (lv < 0) {
          ctx.fillStyle = C.tealSoft;
          ctx.fillRect(bx0, axZero, dBarW, Math.max(2, yTopB - axZero));
        } else if (lv <= demoEta) {
          ctx.fillStyle = C.barSafe;
          ctx.fillRect(bx0, yTopB, dBarW, axZero - yTopB);
          ctx.strokeStyle = C.barSafeEdge;
          ctx.lineWidth = 0.8;
          ctx.strokeRect(bx0, yTopB, dBarW, axZero - yTopB);
        } else {
          // Base below η
          ctx.fillStyle = C.barSafe;
          ctx.fillRect(bx0, yDemoEta, dBarW, axZero - yDemoEta);
          // Protruding slack z_s > 0 in crimson
          var exH = Math.max(2, yDemoEta - yTopB);
          var sg = ctx.createLinearGradient(0, yTopB, 0, yDemoEta);
          sg.addColorStop(0, '#ff8a80');
          sg.addColorStop(1, C.red);
          ctx.fillStyle = sg;
          ctx.fillRect(bx0, yTopB, dBarW, exH);
          ctx.fillStyle = '#ffcdd2';
          ctx.fillRect(bx0, yTopB, dBarW, 2);
        }
      }

      // Horizontal golden threshold line η (stops strictly at axX)
      ctx.strokeStyle = 'rgba(247,183,49,0.24)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(axX, yDemoEta);
      ctx.lineTo(axX + axW + 4, yDemoEta);
      ctx.stroke();

      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(axX, yDemoEta);
      ctx.lineTo(axX + axW + 4, yDemoEta);
      ctx.stroke();

      drawMathSafe(ctx, '$\\eta$', axX + 12, yDemoEta - 12, {
        size: 12, color: C.gold, align: 'left', baseline: 'middle', weight: 'bold'
      });

      // Vertical caliper on bar 8 highlighting z_s = L^(s) - η > 0
      var lastX = axX + 7.5 * dSlot;
      var lastTop = dMapY(12.0);
      var calX = lastX - dBarW * 0.5 - 8;
      ctx.strokeStyle = C.redBright;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(calX - 3, lastTop);
      ctx.lineTo(calX, lastTop);
      ctx.lineTo(calX, yDemoEta);
      ctx.lineTo(calX - 3, yDemoEta);
      ctx.stroke();

      drawMathSafe(ctx, '$z_s = L^{(s)}-\\eta > 0$', calX - 8, (lastTop + yDemoEta) * 0.5, {
        size: 10, color: C.redBright, align: 'right', baseline: 'middle', weight: 'bold'
      });
      drawMathSafe(ctx, '$z_s = 0$', axX + 2.5 * dSlot, yDemoEta + 18, {
        size: 9.5, color: C.slate, align: 'center', baseline: 'middle'
      });

      // Bottom equivalence formula on left
      drawMathSafe(ctx, '$\\min_{\\eta,\\, z \\ge 0}\\;\\eta + \\frac{1}{(1-\\beta)S}\\sum_{s=1}^S z_s$', 196, 354, {
        size: 11, color: C.gold, align: 'center', baseline: 'middle', weight: 'bold'
      });
      drawTag(ctx, '纯线性目标 + 纯线性约束 ✓', 196, 384, {
        size: 10, color: C.tealBright, align: 'center', weight: '700'
      });
      ctx.restore();

      // -----------------------------------------------------------------------
      // RIGHT SIDE (x = 386..742): Formal Variable Definition Ledger
      // -----------------------------------------------------------------------
      var rx = 388;

      // Variable 1: η ∈ ℝ
      if (aVar1 > 0.01) {
        ctx.save();
        ctx.globalAlpha = aVar1;
        ctx.fillStyle = C.gold;
        ctx.beginPath();
        ctx.arc(rx + 4, 62, 4, 0, Math.PI * 2);
        ctx.fill();

        drawMathSafe(ctx, '$\\eta \\in \\mathbb{R}$', rx + 16, 62, {
          size: 13.5, color: C.gold, align: 'left', baseline: 'middle', weight: 'bold'
        });
        drawTag(ctx, '候选尾部阈值 / VaR 临界线变量', rx + 16, 90, {
          size: 11.5, color: C.ivory, align: 'left', weight: '700'
        });
        drawMathSafe(ctx, '将排序切点化为连续标量，最优解锚定 $\\eta^*=\\text{VaR}_{0.95}$', rx + 16, 116, {
          size: 10, color: C.slate, align: 'left', baseline: 'middle'
        });

        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, 142);
        ctx.lineTo(742, 142);
        ctx.stroke();
        ctx.restore();
      }

      // Variable 2: z_s = max(L^(s) - η, 0) >= 0
      if (aVar2 > 0.01) {
        ctx.save();
        ctx.globalAlpha = aVar2;
        ctx.fillStyle = C.redBright;
        ctx.beginPath();
        ctx.arc(rx + 4, 170, 4, 0, Math.PI * 2);
        ctx.fill();

        drawMathSafe(ctx, '$z_s = \\max(L^{(s)} - \\eta,\\, 0) \\ge 0$', rx + 16, 170, {
          size: 13, color: C.redBright, align: 'left', baseline: 'middle', weight: 'bold'
        });
        drawMathSafe(ctx, '第 $s$ 个情景超出阈值的线性松弛量', rx + 16, 198, {
          size: 11.5, color: C.ivory, align: 'left', baseline: 'middle', weight: 'bold'
        });
        drawTag(ctx, '等价于两条纯线性不等式约束：', rx + 16, 226, {
          size: 10, color: C.slate, align: 'left', weight: '600'
        });
        drawMathSafe(ctx, '$z_s \\ge L^{(s)} - \\eta,\\quad z_s \\ge 0\\quad (s=1,\\dots,S)$', rx + 16, 254, {
          size: 11, color: C.cyan, align: 'left', baseline: 'middle', weight: 'bold'
        });

        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, 282);
        ctx.lineTo(742, 282);
        ctx.stroke();
        ctx.restore();
      }

      // Summary LP equivalence
      if (aLP > 0.01) {
        ctx.save();
        ctx.globalAlpha = aLP;
        ctx.fillStyle = C.tealBright;
        ctx.beginPath();
        ctx.arc(rx + 4, 314, 4, 0, Math.PI * 2);
        ctx.fill();

        drawTag(ctx, 'Rockafellar–Uryasev 凸辅助函数', rx + 16, 314, {
          size: 11.5, color: C.tealBright, align: 'left', weight: '700'
        });
        drawMathSafe(ctx, '$F_{\\beta}(\\eta) = \\eta + \\frac{1}{(1-\\beta)S}\\sum_{s=1}^S z_s$', rx + 16, 348, {
          size: 12, color: C.gold, align: 'left', baseline: 'middle', weight: 'bold'
        });
        drawTag(ctx, '消除排序算子，求极小值即得精确 CVaR ✓', rx + 16, 380, {
          size: 10.5, color: C.slate, align: 'left', weight: '600'
        });
        ctx.restore();
      }

      ctx.restore();
    }

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: 27.0,
      subtitles: SUBTITLES,
      buildControls: function (stage, st, renderNow) {
        var bar = document.createElement('div');
        bar.style.cssText = [
          'display:flex',
          'align-items:center',
          'gap:10px',
          'padding:6px 14px',
          'background:rgba(15,23,42,0.88)',
          'border-top:1px solid rgba(148,163,184,0.16)',
          'font-family:' + MONO,
          'font-size:12px',
          'color:' + C.text
        ].join(';');

        var lbl = document.createElement('span');
        lbl.textContent = '阈值变量 η';
        lbl.style.color = C.gold;
        lbl.style.fontWeight = '700';
        lbl.style.fontFamily = SANS;

        sliderEl = document.createElement('input');
        sliderEl.type = 'range';
        sliderEl.min = String(SLIDER_MIN);
        sliderEl.max = String(SLIDER_MAX);
        sliderEl.step = '0.1';
        sliderEl.value = String(var95);
        sliderEl.setAttribute('aria-label', '阈值变量 η');
        sliderEl.style.cssText = 'flex:1;max-width:240px;accent-color:#f7b731;cursor:pointer;';

        readoutEl = document.createElement('span');
        readoutEl.style.cssText = 'font-weight:700;min-width:316px;text-align:right;';

        bar.appendChild(lbl);
        bar.appendChild(sliderEl);
        bar.appendChild(readoutEl);
        stage.appendChild(bar);

        sliderEl.addEventListener('input', function () {
          st.paused = true;
          userEta = clamp(parseFloat(sliderEl.value), SLIDER_MIN, SLIDER_MAX);
          renderNow();
        });

        syncControls(evalRU(losses, 6.73, BETA), null, true);
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Release manual override whenever auto-play resumes
        if (st && !st.paused && userEta !== null) {
          userEta = null;
        }

        var manual = userEta !== null;
        var inAct0 = !manual && p < 0.15;
        var pMain = manual ? p : seg(p, 0.15, 1.00);
        var eta = manual ? userEta : autoEtaAt(pMain, var95, maxLoss);
        var ru = evalRU(losses, eta, BETA);
        var fmt = fmtConsistent(ru);
        syncControls(ru, fmt, inAct0);

        if (inAct0) {
          if (st && typeof st.setSubtitle === 'function') {
            st.setSubtitle(getSubtitle(p));
          }
          var cam0 = typeof root.applyTrackCamera === 'function'
            ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
            : { apply: function () {}, reset: function () {} };
          cam0.apply(ctx);

          var wash0 = ctx.createRadialGradient(380, 210, 40, 380, 210, 440);
          wash0.addColorStop(0, 'rgba(30,41,59,0.22)');
          wash0.addColorStop(1, 'rgba(11,15,25,0)');
          ctx.fillStyle = wash0;
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);

          drawAct0(ctx, p, t);
          cam0.reset(ctx);
          return;
        }

        // Reveal weights for 3-act mathematical proof (cleanly remapped into p = 0.15..1.00 via pMain)
        var cutA = manual ? 1.0 : easeOutCubic(seg(pMain, 0.14, 0.19));
        var sumA = manual ? 1.0 : easeOutCubic(seg(pMain, 0.16, 0.24));
        var noSortA = manual ? 0.0 : (easeOutCubic(seg(pMain, 0.025, 0.06)) * (1 - easeOutCubic(seg(pMain, 0.11, 0.138))));
        var lowTagA = manual
          ? (ru.k > tailCount ? 1.0 : 0.0)
          : (easeOutCubic(seg(pMain, 0.29, 0.33)) * (1 - easeOutCubic(seg(pMain, 0.485, 0.515))));
        var highTagA = manual
          ? (ru.k === 0 && eta > maxLoss + 0.2 ? 1.0 : 0.0)
          : (easeOutCubic(seg(pMain, 0.57, 0.60)) * (1 - easeOutCubic(seg(pMain, 0.685, 0.715))));

        var isOptFloor = eta >= var95 - 0.18 && eta <= maxLoss + 0.18;
        var isVarLock = Math.abs(eta - var95) <= 0.18;
        var beamProg = manual
          ? (isVarLock ? 1.0 : 0.0)
          : easeOutCubic(seg(pMain, 0.80, 0.86));
        var flashProg = manual
          ? 0.0
          : seg(pMain, 0.80, 0.91);
        var lockBadgeA = manual
          ? (isOptFloor ? 1.0 : 0.0)
          : easeOutCubic(seg(pMain, 0.82, 0.88));

        // Update rigorous Chinese subtitle
        if (st && typeof st.setSubtitle === 'function') {
          if (!manual) {
            st.setSubtitle(getSubtitle(p));
          } else if (isVarLock) {
            st.setSubtitle('最优左端点 $\\eta^*=' + var95.toFixed(1) + '\\%=\\text{VaR}_{0.95}$：恰有 $k=1$ 个情景超额，$F\'(\\eta)=1-1=0$，$F(\\eta^*)=' + var95.toFixed(1) + '\\%+' + ru.excess.toFixed(1) + '\\%=' + cvar95.toFixed(1) + '\\%=\\text{CVaR}_{0.95}$。');
          } else if (isOptFloor) {
            st.setSubtitle('全局最小平台 $\\eta \\in [' + var95.toFixed(1) + '\\%, ' + maxLoss.toFixed(1) + '\\%]$：$k=1 \\implies F\'(\\eta)=1-1=0$，目标值恒为 $F_{0.95}(\\eta)=' + cvar95.toFixed(1) + '\\%$。');
          } else if (ru.k > tailCount) {
            st.setSubtitle('阈值 $\\eta=' + fmt.etaStr + '\\%$ 处有 $k=' + ru.k + '$ 个情景超额：分段导数 $F\'(\\eta)=1-' + ru.k + '=' + (1 - ru.k) + '<0$，$F_{0.95}(\\eta)=' + fmt.etaStr + '\\%+' + fmt.excStr + '\\%=' + fmt.fStr + '\\%$ 严格递减。');
          } else {
            st.setSubtitle('阈值 $\\eta=' + fmt.etaStr + '\\%$ 高于最大损失（$k=0,\\; \\sum z_s=0$）：分段导数 $F\'(\\eta)=1-0=+1>0$，$F_{0.95}(\\eta)=' + fmt.fStr + '\\%$ 严格递增。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Deep-space radial ambient wash (ZERO PPT boxes/cards)
        var wash = ctx.createRadialGradient(380, 210, 40, 380, 210, 440);
        wash.addColorStop(0, 'rgba(30,41,59,0.22)');
        wash.addColorStop(1, 'rgba(11,15,25,0)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // UNIFIED 1:1 VERTICAL SCALE ACROSS ALL THREE ZONES:
        //   y(v%) = yZero - v * pxPerPct  (1% = 11.5 px)
        //   -> 12.0% is at EXACT SAME y = 166.0 on Left L^(20) AND Right minimum!
        // =====================================================================
        var topY = 44;
        var yZero = 304;
        var pxPerPct = 11.5;
        var botLeft = 356;

        function mapY(pct) {
          return yZero - pct * pxPerPct;
        }

        // Left: 20 sorted scenario losses
        var leftX = 46;
        var leftW = 280;
        var slotW = leftW / S;
        var barW = Math.max(6, slotW - 4.0);
        function barCenterX(idx) {
          return leftX + (idx + 0.5) * slotW;
        }

        // Center: Clean linear-sum stacked bar column ∑ z_s (exact 1:1 vertical scale!)
        var sumX = 368;
        var sumW = 38;
        var sumCenterX = sumX + sumW * 0.5; // 387
        var sumTopY = 116;
        var sumBotY = yZero;
        var sumMaxPct = (sumBotY - sumTopY - 4) / pxPerPct;

        // Right: Piecewise-linear convex function F_0.95(η) = η + ∑ z_s
        var rightX = 466;
        var rightW = 266;
        var etaAxisMin = 3.5;
        var etaAxisMax = 16.0;
        function mapEtaX(eVal) {
          return rightX + ((eVal - etaAxisMin) / (etaAxisMax - etaAxisMin)) * rightW;
        }

        var yEta = mapY(eta);
        var y12 = mapY(cvar95);       // 166.0 on BOTH panels!
        var bar19X = barCenterX(S - 2);
        var bar20X = barCenterX(S - 1); // 319.0
        var optX = mapEtaX(var95);      // 583.0

        // =====================================================================
        // 1. LEFT ZONE: 20 Sorted Losses L^(1) <= ... <= L^(20) & Linear Slacks
        // =====================================================================
        ctx.save();
        var leftTicks = [-4, 0, 6, 9, 12, 15];
        for (var lt = 0; lt < leftTicks.length; lt++) {
          var lv = leftTicks[lt];
          var ly = mapY(lv);
          ctx.strokeStyle = lv === 0 ? 'rgba(148,163,184,0.34)' : C.grid;
          ctx.lineWidth = lv === 0 ? 1.1 : 1;
          ctx.beginPath();
          ctx.moveTo(leftX, ly);
          ctx.lineTo(leftX + leftW, ly);
          ctx.stroke();

          drawTag(ctx, lv + '%', leftX - 6, ly, {
            size: 9.5,
            color: lv === Math.round(cvar95) ? C.redBright : (lv === 0 ? C.slate : C.muted),
            align: 'right',
            mono: true,
            weight: lv === Math.round(cvar95) ? '700' : '600'
          });
        }

        // Left Y & bottom axes (always visible from t=0)
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(leftX, topY);
        ctx.lineTo(leftX, botLeft);
        ctx.lineTo(leftX + leftW + 4, botLeft);
        ctx.stroke();
        drawArrowHead(ctx, leftX, topY + 12, leftX, topY - 2, 5.5, C.axis);
        ctx.restore();

        // Subtle 5% tail vertical zone shading behind L^(20) (1/20 = 5%)
        var tailX0 = leftX + (S - tailCount) * slotW;
        var tailW = tailCount * slotW;
        ctx.save();
        ctx.fillStyle = beamProg > 0.3 ? 'rgba(239,83,80,0.16)' : 'rgba(239,83,80,0.08)';
        ctx.fillRect(tailX0, topY, tailW, botLeft - topY);
        ctx.strokeStyle = 'rgba(239,83,80,0.32)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(tailX0, topY);
        ctx.lineTo(tailX0, botLeft);
        ctx.stroke();
        ctx.restore();

        // Left zone mathematical header (ZERO top title bar)
        drawTag(ctx, '升序情景损失', leftX + 2, 24, { size: 11, color: C.slate, align: 'left' });
        drawMathSafe(ctx, '$L^{(1)} \\le \\cdots \\le L^{(20)}$', leftX + 78, 24, {
          size: 10.5, color: C.text, align: 'left', baseline: 'middle'
        });

        // L^(20) = 12.0% worst-5% anchor cleanly above bar 20
        drawMathSafe(ctx, '$L^{(20)}=12.0\\%$', bar20X + 2, y12 - 14, {
          size: 9.5, color: C.redBright, align: 'right', baseline: 'middle', weight: 'bold'
        });
        // Show L^(19)=9.0% reference during Act 1 before levee/cut enters
        if (noSortA > 0.05) {
          ctx.save();
          ctx.globalAlpha = noSortA;
          drawMathSafe(ctx, '$L^{(19)}=9.0\\%$', bar19X - 8, mapY(var95) - 6, {
            size: 9.5, color: C.gold, align: 'right', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // X-axis scenario index ticks
        [1, 5, 10, 15, 20].forEach(function (idxNum) {
          drawTag(ctx, String(idxNum), barCenterX(idxNum - 1), botLeft + 13, {
            size: 9.5,
            color: idxNum === S ? C.redBright : C.muted,
            align: 'center',
            mono: true,
            weight: idxNum === S ? '700' : '600'
          });
        });

        // Draw 20 sorted scenario loss bars
        var activeSlices = [];
        for (var i = 0; i < S; i++) {
          var val = losses[i];
          var bx = barCenterX(i) - barW * 0.5;
          var yVal = mapY(val);

          if (val < 0) {
            ctx.fillStyle = C.tealSoft;
            ctx.fillRect(bx, yZero, barW, Math.max(1, yVal - yZero));
          } else if (val === 0) {
            ctx.fillStyle = C.barSafeEdge;
            ctx.fillRect(bx, yZero - 1.5, barW, 3);
          } else {
            var isWorstBar = (i === S - 1);
            var isExcess = cutA > 0.05 && val > eta + 1e-6;

            if (!isExcess) {
              ctx.fillStyle = (isWorstBar && cutA < 0.3) ? 'rgba(239,83,80,0.78)' : C.barSafe;
              ctx.fillRect(bx, yVal, barW, Math.max(1, yZero - yVal));
              ctx.strokeStyle = (isWorstBar && cutA < 0.3) ? C.redBright : C.barSafeEdge;
              ctx.lineWidth = 0.8;
              ctx.strokeRect(bx + 0.4, yVal + 0.4, barW - 0.8, Math.max(0, yZero - yVal - 0.8));
            } else {
              var baseTop = Math.min(yZero, yEta);
              var baseH = Math.max(0, yZero - baseTop);
              if (baseH > 0.5) {
                ctx.fillStyle = C.barSafe;
                ctx.fillRect(bx, baseTop, barW, baseH);
                ctx.strokeStyle = C.barSafeEdge;
                ctx.lineWidth = 0.8;
                ctx.strokeRect(bx + 0.4, baseTop + 0.4, barW - 0.8, Math.max(0, baseH - 0.8));
              }

              // Linear slack variable z_s = max(L^(s) - η, 0) glowing crimson
              var exTop = yVal;
              var exBot = Math.min(yZero, yEta);
              var exH = Math.max(1.5, exBot - exTop);

              ctx.save();
              ctx.globalAlpha = cutA;
              ctx.shadowColor = 'rgba(239,83,80,0.75)';
              ctx.shadowBlur = 8;
              var gSlice = ctx.createLinearGradient(0, exTop, 0, exBot);
              gSlice.addColorStop(0, '#ff8a80');
              gSlice.addColorStop(0.4, C.red);
              gSlice.addColorStop(1, '#c62828');
              ctx.fillStyle = gSlice;
              ctx.fillRect(bx, exTop, barW, exH);
              ctx.restore();

              ctx.fillStyle = '#ffcdd2';
              ctx.fillRect(bx, exTop, barW, Math.min(2, exH));

              // Act 2a (+Δη perturbation strip): visually proves each active slack shrinks by -Δη!
              if (lowTagA > 0.05 && exH > 3) {
                var dH = Math.min(exH, 0.85 * pxPerPct);
                ctx.save();
                ctx.globalAlpha = lowTagA * 0.72;
                ctx.fillStyle = 'rgba(56,189,248,0.45)';
                ctx.fillRect(bx, exBot - dH, barW, dH);
                ctx.strokeStyle = C.cyan;
                ctx.lineWidth = 1;
                ctx.strokeRect(bx + 0.5, exBot - dH + 0.5, barW - 1, Math.max(0, dH - 1));
                ctx.restore();
              }

              activeSlices.push({
                idx: i,
                cx: barCenterX(i),
                topY: exTop,
                cutY: exBot,
                z: val - eta
              });
            }
          }
        }

        // Act 1a mathematical diagnosis: why direct sorting fails in convex optimization
        if (noSortA > 0.02) {
          ctx.save();
          ctx.globalAlpha = noSortA;
          ctx.strokeStyle = C.redBright;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          for (var j = 10; j < S; j++) {
            var sx = barCenterX(j) - slotW * 0.5;
            var sy = mapY(losses[j]) - 6;
            if (j === 10) ctx.moveTo(sx, sy);
            else {
              ctx.lineTo(sx, mapY(losses[j - 1]) - 6);
              ctx.lineTo(sx, sy);
            }
          }
          ctx.stroke();
          ctx.setLineDash([]);

          drawTag(ctx, '直接排序非线性、不可微 ✕', leftX + leftW * 0.44, 102, {
            size: 12, color: C.redBright, align: 'center', weight: '700'
          });
          drawMathSafe(ctx, '$\\to$ 引入阈值 $\\eta$ 与线性松弛 $z_s \\ge 0$', leftX + leftW * 0.44, 124, {
            size: 10, color: C.gold, align: 'center', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // =====================================================================
        // 2. HORIZONTAL THRESHOLD CUT LINE (η) — STOPS STRICTLY AT leftX = 46!
        // =====================================================================
        if (cutA > 0.01) {
          var bladeX0 = leftX;
          var bladeX1 = leftX + leftW + 14;
          var bladeColor = isVarLock ? C.tealBright : C.gold;

          ctx.save();
          ctx.globalAlpha = cutA;

          // Ambient glow halo (butt cap so it NEVER crosses left of leftX to slice Y ticks)
          ctx.strokeStyle = isVarLock ? 'rgba(94,234,212,0.22)' : 'rgba(247,183,49,0.22)';
          ctx.lineWidth = 9;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(bladeX0, yEta);
          ctx.lineTo(bladeX1, yEta);
          ctx.stroke();

          ctx.strokeStyle = bladeColor;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(bladeX0, yEta);
          ctx.lineTo(bladeX1, yEta);
          ctx.stroke();

          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bladeX0, yEta);
          ctx.lineTo(bladeX1, yEta);
          ctx.stroke();

          // Pointer marker strictly inside right of left Y-axis spine
          ctx.fillStyle = bladeColor;
          ctx.beginPath();
          ctx.moveTo(bladeX0, yEta - 5);
          ctx.lineTo(bladeX0 + 8, yEta);
          ctx.lineTo(bladeX0, yEta + 5);
          ctx.closePath();
          ctx.fill();

          // Active cut sparks on bars exceeding η
          for (var sp = 0; sp < activeSlices.length; sp++) {
            var spt = activeSlices[sp];
            var pulse = 0.8 + 0.2 * Math.sin(t * 12 + spt.idx * 1.7);
            var sg = ctx.createRadialGradient(spt.cx, spt.cutY, 0.5, spt.cx, spt.cutY, 6.8 * pulse);
            sg.addColorStop(0, 'rgba(255,255,255,0.95)');
            sg.addColorStop(0.45, 'rgba(247,183,49,0.72)');
            sg.addColorStop(1, 'rgba(239,83,80,0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(spt.cx, spt.cutY, 6.8 * pulse, 0, Math.PI * 2);
            ctx.fill();
          }

          // Floating threshold math label (flips cleanly below blade when near top)
          var etaLblY = yEta < topY + 28 ? yEta + 14 : yEta - 13;
          drawMathSafe(ctx, '$\\eta=' + fmt.etaStr + '\\%$', leftX + 10, etaLblY, {
            size: 10.5, color: bladeColor, align: 'left', baseline: 'middle', weight: 'bold'
          });
          drawMathSafe(ctx, '超标 $k=' + ru.k + '$', leftX + 78, etaLblY, {
            size: 10.5,
            color: isVarLock ? C.tealBright : (ru.k > tailCount ? C.redBright : C.goldLight),
            align: 'left',
            baseline: 'middle',
            weight: 'bold'
          });

          // Show +Δη -> -3Δη micro-annotation in Act 2a
          if (lowTagA > 0.05) {
            ctx.save();
            ctx.globalAlpha = cutA * lowTagA;
            drawMathSafe(ctx, '$+\\Delta\\eta \\implies -' + ru.k + '\\Delta\\eta$', leftX + 140, etaLblY, {
              size: 9.5, color: C.cyan, align: 'left', baseline: 'middle', weight: 'bold'
            });
            ctx.restore();
          }

          // Linear slack definition cleanly in open sky left of L^(20) label
          if (activeSlices.length > 0 && !isVarLock) {
            drawMathSafe(ctx, '$z_s=\\max(L^{(s)}-\\eta,0)$', bar20X - 66, topY + 34, {
              size: 9.5, color: C.redBright, align: 'right', baseline: 'middle', weight: 'bold'
            });
            drawMathSafe(ctx, '$z_s \\ge L^{(s)}-\\eta,\\; z_s \\ge 0$', bar20X - 66, topY + 52, {
              size: 9, color: C.slate, align: 'right', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // 3. CENTER ZONE: CLEAN LINEAR SUM STACK ∑ z_s (NO WATER TANK!)
        // =====================================================================
        if (sumA > 0.01) {
          var stackH = clamp(ru.excess, 0, sumMaxPct) * pxPerPct;
          var stackTopY = sumBotY - stackH;

          ctx.save();
          ctx.globalAlpha = sumA;

          // Clean geometric projection arcs transferring each slack z_s into the linear sum stack
          if (activeSlices.length > 0 && cutA > 0.2) {
            var nAct = activeSlices.length;
            for (var stIdx = 0; stIdx < nAct; stIdx++) {
              var src = activeSlices[stIdx];
              var srcX = src.cx;
              var srcY = (src.topY + src.cutY) * 0.5;
              var dstX = lerp(sumX + 6, sumX + sumW - 6, (stIdx + 0.5) / nAct);
              var dstY = Math.max(sumTopY + 6, Math.min(stackTopY, sumBotY - 6));
              var ctrlX = lerp(srcX, dstX, 0.56);
              var ctrlY = Math.min(srcY, sumTopY) - 16 - Math.min(20, src.z * 1.8);

              ctx.strokeStyle = 'rgba(239,83,80,0.28)';
              ctx.lineWidth = clamp(1.5 + src.z * 0.25, 1.6, 4.2);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(srcX, srcY);
              ctx.quadraticCurveTo(ctrlX, ctrlY, dstX, dstY);
              ctx.stroke();

              ctx.strokeStyle = 'rgba(255,138,128,0.80)';
              ctx.lineWidth = 1.1;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(srcX, srcY);
              ctx.quadraticCurveTo(ctrlX, ctrlY, dstX, dstY);
              ctx.stroke();
              ctx.setLineDash([]);

              // Deterministic transfer node along projection path
              var u = ((t * 0.75 + stIdx * 0.27) % 1 + 1) % 1;
              var omt = 1 - u;
              var dx = omt * omt * srcX + 2 * omt * u * ctrlX + u * u * dstX;
              var dy = omt * omt * srcY + 2 * omt * u * ctrlY + u * u * dstY;
              ctx.fillStyle = '#ffebee';
              ctx.beginPath();
              ctx.arc(dx, dy, 2.0, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Minimal column header (pure math)
          drawMathSafe(ctx, '$\\sum_{s=1}^{20} z_s$', sumCenterX, sumTopY - 14, {
            size: 10.5, color: C.redBright, align: 'center', baseline: 'middle', weight: 'bold'
          });

          // Subtle baseline & left vertical ruler spine (NO glass tank vessel!)
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sumX - 4, sumBotY);
          ctx.lineTo(sumX + sumW + 4, sumBotY);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(148,163,184,0.24)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(sumX, sumTopY);
          ctx.lineTo(sumX, sumBotY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Stacked linear slack segments z_20, z_19, z_18, ... (exact 1:1 vertical scale!)
          if (ru.excess > 1e-6) {
            var accum = 0;
            var slicesDesc = ru.slices.slice().reverse();
            for (var si = 0; si < slicesDesc.length; si++) {
              var sl = slicesDesc[si];
              var contrib = sl.z / ((1 - BETA) * S);
              var yLo = sumBotY - clamp(accum, 0, sumMaxPct) * pxPerPct;
              var yHi = sumBotY - clamp(accum + contrib, 0, sumMaxPct) * pxPerPct;
              var segH = yLo - yHi;
              if (segH > 0.4) {
                var sGrad = ctx.createLinearGradient(sumX, yHi, sumX + sumW, yHi);
                sGrad.addColorStop(0, '#c62828');
                sGrad.addColorStop(0.5, C.red);
                sGrad.addColorStop(1, '#ff7961');
                ctx.fillStyle = sGrad;
                ctx.fillRect(sumX + 1, yHi, sumW - 2, segH);

                ctx.strokeStyle = 'rgba(255,235,238,0.55)';
                ctx.lineWidth = 0.9;
                ctx.strokeRect(sumX + 1, yHi, sumW - 2, segH);
              }
              accum += contrib;
              if (accum >= sumMaxPct) break;
            }
          }

          // Numeric sum readout cleanly centered INSIDE the red stacked bar
          // (all projection arcs land at stackTopY above, so ZERO arcs slice the digits!)
          var excTxt = '+' + fmt.excStr + '%';
          var inStack = stackH >= 20;
          var excY = inStack ? (stackTopY + sumBotY) * 0.5 : (sumBotY - 12);
          if (inStack) {
            ctx.fillStyle = 'rgba(69, 10, 10, 0.78)';
            ctx.fillRect(sumX + 2, excY - 7.5, sumW - 4, 15);
          }
          drawTag(ctx, excTxt, sumCenterX, excY, {
            size: 10,
            color: ru.excess > 0.01 ? '#ffffff' : C.muted,
            align: 'center',
            mono: true,
            weight: '700'
          });

          // Exact coefficient cancellation cleanly below baseline
          drawMathSafe(ctx, '$\\frac{1}{(1-0.95)\\cdot 20}\\sum z_s$', sumCenterX, yZero + 22, {
            size: 9, color: C.redBright, align: 'center', baseline: 'middle'
          });
          drawMathSafe(ctx, '$= \\sum_{s=1}^{20} z_s$', sumCenterX, yZero + 54, {
            size: 9.5, color: C.slate, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // =====================================================================
        // 4. RIGHT ZONE: PIECEWISE-LINEAR CONVEX FUNCTION F_0.95(η) = η + ∑ z_s
        // =====================================================================
        ctx.save();
        var rYTicks = [0, 6, 12, 18];
        for (var rt = 0; rt < rYTicks.length; rt++) {
          var rv = rYTicks[rt];
          var ry = mapY(rv);
          ctx.strokeStyle = rv === 0 ? C.axis : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(rightX, ry);
          ctx.lineTo(rightX + rightW, ry);
          ctx.stroke();

          drawTag(ctx, rv + '%', rightX - 6, ry, {
            size: 9.5,
            color: rv === Math.round(cvar95) ? C.tealBright : C.muted,
            align: 'right',
            mono: true,
            weight: rv === Math.round(cvar95) ? '700' : '600'
          });
        }

        var rXTicks = [6, 9, 12, 15];
        for (var xt = 0; xt < rXTicks.length; xt++) {
          var xv = rXTicks[xt];
          var xx = mapEtaX(xv);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(xx, topY);
          ctx.lineTo(xx, yZero);
          ctx.stroke();

          drawTag(ctx, xv + '%', xx, yZero + 13, {
            size: 9.5,
            color: xv === Math.round(var95) ? C.tealBright : C.muted,
            align: 'center',
            mono: true,
            weight: xv === Math.round(var95) ? '700' : '600'
          });
        }

        // Right axes spines (always visible from t=0)
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rightX, topY);
        ctx.lineTo(rightX, yZero);
        ctx.lineTo(rightX + rightW + 4, yZero);
        ctx.stroke();
        drawArrowHead(ctx, rightX, topY + 12, rightX, topY - 2, 5.5, C.axis);
        drawArrowHead(ctx, rightX + rightW - 6, yZero, rightX + rightW + 6, yZero, 5.5, C.axis);
        ctx.restore();

        // Right panel exact mathematical equation header (ZERO top title bar!)
        drawMathSafe(ctx, '$F_{0.95}(\\eta) = \\eta + \\sum_{s=1}^{20} z_s$', rightX + rightW * 0.5 + 6, 24, {
          size: 11, color: C.gold, align: 'center', baseline: 'middle', weight: 'bold'
        });
        drawMathSafe(ctx, '$\\eta$', rightX + rightW + 10, yZero, {
          size: 11, color: C.gold, align: 'left', baseline: 'middle'
        });

        // Faint dashed identity diagonal y = η (clear of both 14.8% bar and 12.0% beam)
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(247,183,49,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mapEtaX(etaAxisMin), mapY(etaAxisMin));
        ctx.lineTo(mapEtaX(etaAxisMax), mapY(etaAxisMax));
        ctx.stroke();
        ctx.setLineDash([]);
        drawMathSafe(ctx, '$y=\\eta$', mapEtaX(13.0), mapY(10.5), {
          size: 9.5, color: 'rgba(247,183,49,0.62)', align: 'center', baseline: 'middle'
        });
        ctx.restore();

        // Clip curve & decomposition column inside Right plot bounds
        ctx.save();
        ctx.beginPath();
        ctx.rect(rightX, topY - 2, rightW + 2, yZero - topY + 4);
        ctx.clip();

        // 1. Faint ghost silhouette of F_0.95(η) (visible from t=0)
        var stepE = 0.1;
        ctx.strokeStyle = 'rgba(247,183,49,0.18)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        var started = false;
        for (var eG = etaAxisMin; eG <= etaAxisMax + 1e-6; eG += stepE) {
          var fG = evalRU(losses, eG, BETA).F;
          var gx = mapEtaX(eG);
          var gy = mapY(fG);
          if (!started) { ctx.moveTo(gx, gy); started = true; }
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();

        // 2. Dynamically traced glowing gold convex curve
        var sweepMaxEta = manual ? etaAxisMax : (pMain < 0.14 ? etaAxisMin : (pMain < 0.58 ? Math.max(7.2, eta) : etaAxisMax));
        if (sweepMaxEta > etaAxisMin + 0.05) {
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.6;
          ctx.shadowColor = 'rgba(247,183,49,0.45)';
          ctx.shadowBlur = 7;
          ctx.beginPath();
          started = false;
          for (var eA = etaAxisMin; eA <= sweepMaxEta + 1e-6; eA += stepE) {
            var fA = evalRU(losses, eA, BETA).F;
            var ax = mapEtaX(eA);
            var ay = mapY(fA);
            if (!started) { ctx.moveTo(ax, ay); started = true; }
            else ctx.lineTo(ax, ay);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // 3. Highlight exact optimal plateau [9.0%, 12.0%] where F'(η) = 0
        if (sweepMaxEta >= var95) {
          var floorEnd = Math.min(sweepMaxEta, maxLoss);
          ctx.strokeStyle = C.teal;
          ctx.lineWidth = isOptFloor ? 4.4 : 2.8;
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(mapEtaX(floorEnd), y12);
          ctx.stroke();
        }

        // 4. Stacked vertical decomposition at current η:
        //    Gold [0 -> η] + Crimson [η -> η + ∑ z_s = F_0.95(η)]
        var curX = mapEtaX(clamp(eta, etaAxisMin, etaAxisMax));
        var curYEta = mapY(eta);
        var curYF = mapY(ru.F);

        if (cutA > 0.05) {
          var colW = 14;
          ctx.save();
          ctx.globalAlpha = cutA;

          ctx.fillStyle = 'rgba(247,183,49,0.34)';
          ctx.fillRect(curX - colW * 0.5, curYEta, colW, Math.max(0, yZero - curYEta));
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(curX - colW * 0.5, curYEta, colW, Math.max(0, yZero - curYEta));

          if (ru.excess > 0.02) {
            var redTop = Math.max(topY, curYF);
            var redH = Math.max(0, curYEta - redTop);
            ctx.fillStyle = 'rgba(239,83,80,0.48)';
            ctx.fillRect(curX - colW * 0.5, redTop, colW, redH);
            ctx.strokeStyle = C.redBright;
            ctx.lineWidth = 1.4;
            ctx.strokeRect(curX - colW * 0.5, redTop, colW, redH);
          }

          // Live tangent line visualizing exact piecewise derivative F'(η) = 1 - k
          if (ru.F <= 19.5) {
            var dE = 1.35;
            ctx.strokeStyle = isOptFloor ? C.tealBright : C.cyan;
            ctx.lineWidth = 1.8;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(mapEtaX(eta - dE), mapY(ru.F - ru.slope * dE));
            ctx.lineTo(mapEtaX(eta + dE), mapY(ru.F + ru.slope * dE));
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.restore();
        }
        ctx.restore(); // end Right clip

        // Live point bead on (η, F_0.95(η))
        if (cutA > 0.05) {
          var beadY = clamp(curYF, topY + 2, yZero - 2);
          drawPointBead(ctx, curX, beadY, isVarLock ? 6.6 : 5.6, isOptFloor ? C.tealBright : C.gold, isVarLock ? 1.0 : 0.65);
        }

        // =====================================================================
        // 5. ACT 2 EXACT PIECEWISE DERIVATIVE CALLOUTS: F'(η) = 1 - k
        // =====================================================================
        // Act 2a: η = 6.7% (k = 3 -> F'(η) = 1 - 3 = -2 < 0, strictly decreasing)
        if (lowTagA > 0.02) {
          ctx.save();
          ctx.globalAlpha = lowTagA;
          drawMathSafe(ctx, '$F=' + fmt.etaStr + '\\%+' + fmt.excStr + '\\%=' + fmt.fStr + '\\%$', rightX + rightW - 2, 72, {
            size: 10, color: C.ivory, align: 'right', baseline: 'middle', weight: 'bold'
          });
          drawMathSafe(ctx, '$F\'(\\eta)=1-' + ru.k + '=' + (1 - ru.k) + ' < 0$', rightX + rightW - 2, 94, {
            size: 10.5, color: C.cyan, align: 'right', baseline: 'middle', weight: 'bold'
          });
          drawTag(ctx, '严格递减，右移 →', curX + 26, Math.max(116, curYF - 12), {
            size: 9.5, color: C.redBright, align: 'left', weight: '700'
          });
          ctx.restore();
        }

        // Act 2b: η = 14.8% (k = 0 -> F'(η) = 1 - 0 = +1 > 0, strictly increasing)
        if (highTagA > 0.02) {
          ctx.save();
          ctx.globalAlpha = highTagA;
          drawMathSafe(ctx, '$F=' + fmt.etaStr + '\\%+0.0\\%=' + fmt.fStr + '\\%$', rightX + rightW * 0.48, 72, {
            size: 10, color: C.ivory, align: 'center', baseline: 'middle', weight: 'bold'
          });
          drawMathSafe(ctx, '$F\'(\\eta)=1-0=+1 > 0$', rightX + rightW * 0.48, 94, {
            size: 10.5, color: C.orange, align: 'center', baseline: 'middle', weight: 'bold'
          });
          drawTag(ctx, '← 严格递增，左移', curX - 16, Math.max(116, curYF - 12), {
            size: 9.5, color: C.orange, align: 'right', weight: '700'
          });
          ctx.restore();
        }

        // =====================================================================
        // 6. ACT 3: OPTIMALITY F'(η) = 0 + GOLDEN HORIZONTAL "=" ALIGNMENT BEAM
        // =====================================================================
        if (beamProg > 0.01 || lockBadgeA > 0.01) {
          ctx.save();
          ctx.globalAlpha = Math.max(beamProg, lockBadgeA);
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(94,234,212,0.82)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(optX, yZero);
          ctx.stroke();
          ctx.setLineDash([]);

          drawMathSafe(ctx, '$\\eta^*=' + var95.toFixed(1) + '\\%=\\text{VaR}_{0.95}$', optX, yZero + 32, {
            size: 10.5, color: C.tealBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // Horizontal golden "=" beam aligning Right minimum (optX, y12) with Left L^(20) top (bar20X, y12)
        if (beamProg > 0.01) {
          var beamEndX = lerp(optX, bar20X, beamProg);
          ctx.save();
          ctx.strokeStyle = 'rgba(247,183,49,0.28)';
          ctx.lineWidth = 9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(beamEndX, y12);
          ctx.stroke();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(beamEndX, y12);
          ctx.stroke();

          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(beamEndX, y12);
          ctx.stroke();

          ctx.fillStyle = C.gold;
          ctx.beginPath();
          ctx.arc(optX, y12, 4.2, 0, Math.PI * 2);
          ctx.fill();
          if (beamProg > 0.92) {
            ctx.fillStyle = C.tealBright;
            ctx.beginPath();
            ctx.arc(bar20X, y12, 4.6, 0, Math.PI * 2);
            ctx.fill();
          }

          // Opaque dark pill protecting Right Y-axis '12%' tick so golden '=' beam never slices it
          ctx.fillStyle = 'rgba(11,15,25,0.96)';
          ctx.fillRect(rightX - 31, y12 - 7, 29, 14);
          drawTag(ctx, Math.round(cvar95) + '%', rightX - 6, y12, {
            size: 9.5,
            color: C.tealBright,
            align: 'right',
            mono: true,
            weight: '700'
          });

          // Glowing "=" emblem cleanly centered in the clear gap between Left L^(20) & Center ∑ z_s
          if (beamProg > 0.72) {
            var eqA = easeOutCubic(seg(beamProg, 0.72, 1.0));
            var eqX = (bar20X + sumX) * 0.5;
            ctx.globalAlpha = eqA;
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(eqX, y12, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawTag(ctx, '=', eqX, y12 + 0.5, {
              size: 14, color: C.gold, align: 'center', mono: true, weight: '700'
            });
          }
          ctx.restore();
        }

        // Cinematic drawImpactFlash at both 12.0% endpoints when beam locks
        if (flashProg > 0 && flashProg < 1 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, optX, y12, 34, flashProg, { color: '#f7b731', sparks: 10 });
          var hitProg = seg(flashProg, 0.25, 1.0);
          if (hitProg > 0 && hitProg < 1) {
            root.drawImpactFlash(ctx, bar20X, y12, 32, hitProg, { color: '#26a69a', sparks: 10 });
          }
        }

        // Final formal LP equivalence callout right-aligned with generous 26px right margin
        if (lockBadgeA > 0.02) {
          ctx.save();
          ctx.globalAlpha = lockBadgeA;
          var proofRightX = WORLD_W - 26; // 734 (26px generous right margin, left edge >= 558, >55px clear of yellow curve!)
          drawMathSafe(ctx, '$F\'(\\eta)=1-1=0,\\; \\eta \\in [9.0\\%,12.0\\%]$', proofRightX, 68, {
            size: 9.5, color: C.tealBright, align: 'right', baseline: 'middle', weight: 'bold'
          });
          drawMathSafe(ctx, '$F(\\eta^*)=9.0\\%+3.0\\%=12.0\\%=\\text{CVaR}_{0.95}$', proofRightX, 89, {
            size: 9.5, color: C.gold, align: 'right', baseline: 'middle', weight: 'bold'
          });
          drawTag(ctx, '纯线性规划精确等价 ✓', proofRightX, 110, {
            size: 10, color: C.tealBright, align: 'right', weight: '700'
          });
          ctx.restore();
        }

        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
