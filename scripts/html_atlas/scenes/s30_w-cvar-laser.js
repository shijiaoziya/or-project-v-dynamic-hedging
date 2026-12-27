/**
 * Scene 30 (#w-cvar-laser): Rockafellar–Uryasev CVaR 线性化与物理堆叠证明
 * Duration: 28.0s | Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：用 1:1 统一纵轴的「左柱尖 → 中堆叠 → 右曲线」物理联动，零废话直观看懂 F(η) = η + Σz_s 为何在 η* = VaR 处精确等于 CVaR。
 *
 * Act 1 (p = 0.00..0.28, 7.8s): η、z_s 与 F(η) 的物理诞生 — 乱序柱归位升序、η=6% 切出 3 块红柱尖 (1%,3%,6%) 飞跃堆叠至 16%，点亮右图 (6%,16%)。
 * Act 2 (p = 0.28..0.70, 11.8s): 拖动 η 直观证明斜率 F'(η) = 1 - k — k=3 (F'=-2) 下坡 → k=1 (F'=0) 12% 水平谷底 → k=0 (F'=+1) 上坡。
 * Act 3 (p = 0.70..1.00, 8.4s): 精确锁定与 S=300 纯 LP — 回落 η*=9.0%=VaR，金色 "=" 激光贯通三区 12.0%=CVaR，底部给出 S=300 纯线性规划。
 *
 * Interactive: preserves η slider (4.0%..15.5%) in buildControls driving all 3 zones live.
 * Registers  : window.SCENE_STUDIO['w-cvar-laser']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 28.0;

  var C = {
    bg: '#060910',
    grid: 'rgba(148,163,184,0.075)',
    axis: 'rgba(148,163,184,0.48)',
    gold: '#f7b731',
    goldLight: '#fde68a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    teal: '#26a69a',
    tealBright: '#5eead4',
    cyan: '#38bdf8',
    barBase: 'rgba(100,116,139,0.52)',
    barDim: 'rgba(100,116,139,0.24)',
    barEdge: 'rgba(148,163,184,0.36)',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var DEFAULT_LOSSES = [-4, -3, -2, -2, -1, -1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 9, 12];
  // Deterministic shuffled permutation for Act 1 opening (0.00..0.07)
  var SHUFFLE_SLOTS = [14, 6, 18, 1, 11, 19, 3, 9, 16, 0, 12, 4, 15, 7, 2, 17, 8, 13, 5, 10];
  var BETA = 0.95;

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.08,
      text: '承接第 2 章的 $300\\times 6$ 情景矩阵 $(h, \\Sigma)$，乘以仓位得到组合损失 $L^{(s)}$；先缩放到 $S=20$ 个情景看原理，直接排序找最差 $5\\%$（$12\\%$）无法写进线性规划。'
    },
    {
      p0: 0.08, p1: 0.17,
      text: '改画一条阈值线 $\\eta = 6\\%$：高出它的 $3$ 根柱尖就是超额松弛 $z_s = \\max(L^{(s)}-\\eta, 0)$，只需纯线性不等式 $z_s \\ge L^{(s)}-\\eta,\\ z_s \\ge 0$。'
    },
    {
      p0: 0.17, p1: 0.28,
      text: '因为 $S=20,\\ \\beta=0.95$ 时系数 $\\frac{1}{(1-\\beta)S} = 1$，把 $3$ 块红柱尖（$1\\%, 3\\%, 6\\%$）直接叠在金色 $\\eta$ 上，总高即 $F(\\eta) = \\eta + \\sum z_s = 16\\%$。'
    },
    {
      p0: 0.28, p1: 0.44,
      text: '上移 $\\eta$ 时有 $k=3$ 根超标：金色底增 $+\\Delta\\eta$，上方 $3$ 块红柱各缩 $-\\Delta\\eta$，总高净降，斜率 $F\'(\\eta) = 1-3 = -2$。'
    },
    {
      p0: 0.44, p1: 0.58,
      text: '进入 $[9\\%, 12\\%]$ 时恰有 $k=1$ 根超标：金色增 $+\\Delta\\eta$、唯一红柱缩 $-\\Delta\\eta$，总高纹丝不动，斜率 $F\'(\\eta) = 0$。'
    },
    {
      p0: 0.58, p1: 0.70,
      text: '超过 $12\\%$ 后再无超标柱（$k=0$），红块归零，总高随 $\\eta$ 同步上升，斜率变为 $F\'(\\eta) = 1-0 = +1$。'
    },
    {
      p0: 0.70, p1: 1.01,
      text: '回落谷底左端即锁定 $\\eta^* = 9.0\\% = \\text{VaR}_{0.95}$、谷底 $12.0\\% = \\text{CVaR}_{0.95}$；放回 $S=300$ 情景、系数换为 $\\frac{1}{15}$ 便是纯线性规划。'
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function drawSoftHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha == null ? 0.78 : alpha);
    if (a <= 0.005 || rx <= 2 || ry <= 2) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    var grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    grad.addColorStop(0, 'rgba(6,9,16,' + a.toFixed(3) + ')');
    grad.addColorStop(0.62, 'rgba(6,9,16,' + (a * 0.55).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrowHead(ctx, x, y, ang, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.44);
    ctx.lineTo(-size * 0.74, 0);
    ctx.lineTo(-size, size * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBead(ctx, cx, cy, r, color) {
    ctx.save();
    var grad = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.28, r * 0.12, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 1.0;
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
      sumZ: sumZ,
      excess: excess,
      F: F,
      slope: slope,
      slices: slices
    };
  }

  // Exact 28-second 3-Act eta trajectory
  function autoEtaAt(p, var95, maxLoss) {
    if (p < 0.30) return 6.0;
    if (p < 0.40) return lerp(6.0, 7.0, easeInOutCubic(seg(p, 0.30, 0.40)));
    if (p < 0.44) return 7.0;
    if (p < 0.49) return lerp(7.0, var95, easeInOutCubic(seg(p, 0.44, 0.49)));
    if (p < 0.56) return lerp(var95, maxLoss, easeInOutCubic(seg(p, 0.49, 0.56)));
    if (p < 0.58) return maxLoss;
    if (p < 0.66) return lerp(maxLoss, 15.0, easeInOutCubic(seg(p, 0.58, 0.66)));
    if (p < 0.70) return 15.0;
    if (p < 0.80) return lerp(15.0, var95, easeInOutCubic(seg(p, 0.70, 0.80)));
    return var95;
  }

  root.SCENE_STUDIO['w-cvar-laser'] = function (el, data) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var losses = extractLosses(data);
    var S = losses.length;
    var tailCount = Math.max(1, Math.round((1 - BETA) * S)); // 1
    var var95 = losses[S - tailCount - 1];                   // 9.0
    var maxLoss = losses[S - 1];                             // 12.0
    var cvar95 = evalRU(losses, var95, BETA).F;              // 12.0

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

    function syncControls(ru, fmt) {
      if (sliderEl && userEta === null) {
        sliderEl.value = clamp(ru.eta, SLIDER_MIN, SLIDER_MAX).toFixed(1);
      }
      if (readoutEl) {
        var isOpt = ru.eta >= var95 - 0.12 && ru.eta <= maxLoss + 0.12;
        var isVarLock = Math.abs(ru.eta - var95) <= 0.12;
        var slopeInt = Math.round(ru.slope);
        var slopeStr = slopeInt === 0 ? '0' : (slopeInt > 0 ? ('+' + slopeInt) : String(slopeInt));
        var f = fmt || fmtConsistent(ru);
        readoutEl.textContent =
          'η = ' + f.etaStr + '% · ' +
          'k = ' + ru.k + ' · ' +
          'F\' = ' + slopeStr + ' · ' +
          'F = ' + f.fStr + '%' +
          (isVarLock ? ' ★ VaR/CVaR' : '');
        readoutEl.style.color = isOpt ? C.tealBright : (ru.k > tailCount ? C.crimsonBright : C.gold);
      }
    }

    // Unified 1:1 vertical scale across all 3 borderless zones
    var yZero = 314;
    var pxPerPct = 12.0; // 12.0% -> y = 170 across Left, Center, Right!
    function valToY(pct) {
      return yZero - pct * pxPerPct;
    }

    // Left Zone geometry (x = 34..304)
    var leftPlotL = 48;
    var leftPlotR = 302;
    var slotW = (leftPlotR - leftPlotL) / S; // 12.7 px
    var barW = 8.4;
    function slotCx(slotIdx) {
      return leftPlotL + (slotIdx + 0.5) * slotW;
    }

    // Center Zone geometry (x = 336..414)
    var stackCx = 375;
    var stackW = 44;
    var stackL = stackCx - stackW * 0.5; // 353
    var stackR = stackCx + stackW * 0.5; // 397

    // Right Zone geometry (x = 456..748)
    var rightAxisX = 472;
    var rightEndX = 736;
    var etaMinPlot = 4.0;
    var etaMaxPlot = 16.0;
    function etaToX(e) {
      return rightAxisX + ((e - etaMinPlot) / (etaMaxPlot - etaMinPlot)) * (rightEndX - rightAxisX);
    }

    // Sample piecewise curve knots (exact linear segments between consecutive distinct losses)
    var curvePts = [];
    for (var ce = 40; ce <= 160; ce += 2) {
      var ev = ce / 10;
      curvePts.push({ eta: ev, F: evalRU(losses, ev, BETA).F });
    }

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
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
        readoutEl.style.cssText = 'font-weight:700;min-width:296px;text-align:right;';

        bar.appendChild(lbl);
        bar.appendChild(sliderEl);
        bar.appendChild(readoutEl);
        stage.appendChild(bar);

        sliderEl.addEventListener('input', function () {
          st.paused = true;
          userEta = clamp(parseFloat(sliderEl.value), SLIDER_MIN, SLIDER_MAX);
          renderNow();
        });

        syncControls(evalRU(losses, 6.0, BETA), null);
      },
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark canvas
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && !st.paused && userEta !== null) {
          userEta = null;
        }
        var manual = userEta !== null;

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        var eta = manual ? userEta : autoEtaAt(p, var95, maxLoss);
        var ru = evalRU(losses, eta, BETA);
        var fmt = fmtConsistent(ru);
        syncControls(ru, fmt);

        // Uniform 780x440 fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial ambient depth
        var bgGrad = ctx.createRadialGradient(390, 215, 34, 390, 215, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // -------------------------------------------------------------------
        // Phase envelopes (clean handoffs, ZERO overlapping prose)
        // -------------------------------------------------------------------
        var sortU = manual ? 1 : easeInOutCubic(seg(p, 0.032, 0.068));
        var sortErrA = manual ? 0 : (easeOutCubic(seg(p, 0.004, 0.016)) * (1 - easeInOutCubic(seg(p, 0.030, 0.042))));
        var l20HintA = manual ? 0 : (easeOutCubic(seg(p, 0.064, 0.076)) * (1 - easeInOutCubic(seg(p, 0.095, 0.112))));

        var etaLineA = manual ? 1 : easeOutCubic(seg(p, 0.080, 0.108));
        var tipIgniteA = manual ? 1 : easeOutCubic(seg(p, 0.104, 0.135));
        var tipNumsA = manual ? 0 : (easeOutCubic(seg(p, 0.125, 0.148)) * (1 - easeInOutCubic(seg(p, 0.258, 0.280))));
        var zDefA = manual ? 0 : (easeOutCubic(seg(p, 0.118, 0.145)) * (1 - easeInOutCubic(seg(p, 0.258, 0.280))));

        var centerBaseA = manual ? 1 : easeOutCubic(seg(p, 0.170, 0.198));
        var rightZoneA = manual ? 1 : easeOutCubic(seg(p, 0.236, 0.268));
        var denomNoteA = manual ? 0 : (easeOutCubic(seg(p, 0.245, 0.272)) * (1 - easeInOutCubic(seg(p, 0.780, 0.810))));

        // Slope labels in Act 2 (clean spatial separation, gentle dim in Act 3 lock)
        var slope3A = manual
          ? (ru.k >= 3 ? 1 : 0.35)
          : (easeOutCubic(seg(p, 0.330, 0.370)) * lerp(1.0, 0.26, easeInOutCubic(seg(p, 0.800, 0.840))));
        var slope1A = manual
          ? (ru.k === 1 ? 1 : 0.45)
          : easeOutCubic(seg(p, 0.515, 0.550));
        var slope0A = manual
          ? (ru.k === 0 ? 1 : 0.35)
          : (easeOutCubic(seg(p, 0.610, 0.645)) * lerp(1.0, 0.26, easeInOutCubic(seg(p, 0.800, 0.840))));

        // Act 3 lock & laser beam & S=300 LP footer
        var varDropA = manual
          ? (Math.abs(eta - var95) <= 0.15 ? 1 : 0)
          : easeOutCubic(seg(p, 0.785, 0.820));
        var beamProg = manual
          ? ((eta >= var95 - 0.12 && eta <= maxLoss + 0.12) ? 1 : 0)
          : easeOutCubic(seg(p, 0.820, 0.878));
        var flashProg = manual ? 0 : seg(p, 0.865, 0.920);
        var lockBadgeA = manual
          ? ((eta >= var95 - 0.12 && eta <= maxLoss + 0.12) ? 1 : 0)
          : easeOutCubic(seg(p, 0.850, 0.885));
        var lpFooterA = manual ? 0.92 : easeOutCubic(seg(p, 0.918, 0.950));

        // -------------------------------------------------------------------
        // Shared Faint Horizontal Reference Grid (1:1 scale across zones)
        // -------------------------------------------------------------------
        ctx.save();
        var gridLevels = [6, 9, 12, 16];
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gi = 0; gi < gridLevels.length; gi++) {
          var gy = valToY(gridLevels[gi]);
          ctx.beginPath();
          ctx.moveTo(leftPlotL, gy);
          ctx.lineTo(rightZoneA > 0.05 ? rightEndX : leftPlotR, gy);
          ctx.stroke();
        }
        ctx.restore();

        // -------------------------------------------------------------------
        // ZONE 1 (LEFT, x = 34..304): 20 Scenario Bars + GOLD η + CRIMSON z_s
        // -------------------------------------------------------------------
        ctx.save();
        // Left baseline (0%) & Y axis
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(leftPlotL - 2, yZero);
        ctx.lineTo(leftPlotR + 4, yZero);
        ctx.moveTo(leftPlotL - 2, valToY(-4.5));
        ctx.lineTo(leftPlotL - 2, valToY(16.8));
        ctx.stroke();
        drawArrowHead(ctx, leftPlotL - 2, valToY(16.8), -Math.PI * 0.5, 6, C.axis);

        // Left Y ticks (0%, 6%, 12%)
        var leftTicks = [
          { v: 0, s: '$0\\%$' },
          { v: 6, s: '$6\\%$' },
          { v: 12, s: '$12\\%$' }
        ];
        for (var lt = 0; lt < leftTicks.length; lt++) {
          var lty = valToY(leftTicks[lt].v);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(leftPlotL - 5, lty);
          ctx.lineTo(leftPlotL - 2, lty);
          ctx.stroke();
          root.drawMath(ctx, leftTicks[lt].s, leftPlotL - 7, lty, {
            size: 9.5, color: C.muted, align: 'right', baseline: 'middle'
          });
        }
        root.drawMath(ctx, '$L^{(s)}$', leftPlotL - 2, valToY(17.7), {
          size: 11, color: C.slate, align: 'center', baseline: 'middle'
        });

        // Draw 20 scenario bars (interpolating shuffled -> sorted)
        var yEta = valToY(eta);
        for (var i = 0; i < S; i++) {
          var lossVal = losses[i];
          var shufSlot = SHUFFLE_SLOTS[i % SHUFFLE_SLOTS.length];
          var bx = lerp(slotCx(shufSlot), slotCx(i), sortU);
          var yVal = valToY(lossVal);
          var isExceed = etaLineA > 0.05 && lossVal > eta + 1e-6;
          var isTopBar = (i === S - 1);

          // Main bar body (up to min(lossVal, eta) when eta line is active)
          var bodyTopVal = isExceed ? eta : lossVal;
          var yBodyTop = valToY(bodyTopVal);
          var bodyTop = Math.min(yZero, yBodyTop);
          var bodyH = Math.abs(yZero - yBodyTop);

          ctx.fillStyle = (tipIgniteA > 0.05 && !isExceed)
            ? C.barDim
            : ((l20HintA > 0.05 && isTopBar) ? 'rgba(38,166,154,0.68)' : C.barBase);
          if (bodyH > 0.5) {
            ctx.fillRect(bx - barW * 0.5, bodyTop, barW, bodyH);
            ctx.strokeStyle = (l20HintA > 0.05 && isTopBar) ? C.tealBright : C.barEdge;
            ctx.lineWidth = 0.8;
            ctx.strokeRect(bx - barW * 0.5, bodyTop, barW, bodyH);
          }

          // Protruding CRIMSON tip z_s = max(L^(s) - eta, 0)
          if (isExceed) {
            var tipH = Math.max(0.5, yEta - yVal);
            ctx.save();
            ctx.globalAlpha = tipIgniteA;
            ctx.fillStyle = C.crimson;
            ctx.fillRect(bx - barW * 0.5, yVal, barW, tipH);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.0;
            ctx.strokeRect(bx - barW * 0.5, yVal, barW, tipH);
            ctx.restore();
          }
        }

        // Act 1.0 brief shuffled "排序? ✕" flash
        if (sortErrA > 0.01) {
          ctx.save();
          ctx.globalAlpha = sortErrA;
          root.drawMath(ctx, '排序? $\\times$', 174, 58, {
            size: 14, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Act 1.05 brief L^(20)=12% target tag after glide-sort
        if (l20HintA > 0.01) {
          ctx.save();
          ctx.globalAlpha = l20HintA;
          root.drawMath(ctx, '$L^{(20)} = 12\\%$', slotCx(S - 1), valToY(maxLoss) - 16, {
            size: 11.5, color: C.tealBright, align: 'right', baseline: 'middle'
          });
          ctx.restore();
        }

        // GOLD horizontal threshold line eta across Left Zone
        if (etaLineA > 0.01) {
          ctx.save();
          ctx.globalAlpha = etaLineA;
          var lineEndX = lerp(leftPlotL, leftPlotR + 6, etaLineA);
          ctx.strokeStyle = 'rgba(247,183,49,0.24)';
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          ctx.moveTo(leftPlotL - 2, yEta);
          ctx.lineTo(lineEndX, yEta);
          ctx.stroke();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(leftPlotL - 2, yEta);
          ctx.lineTo(lineEndX, yEta);
          ctx.stroke();

          // Live eta label cleanly to the left-inside open area above bars 1..6 (never collides with bars 17..20!)
          var etaLblY = yEta - 13;
          drawSoftHalo(ctx, 94, etaLblY, 44, 13, 0.78 * etaLineA);
          root.drawMath(ctx, '$\\eta = ' + fmt.etaStr + '\\%$', 54, etaLblY, {
            size: 11.5, color: C.goldLight, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // Act 1.1 crisp protruding tip heights (1%, 3%, 6%) staggered vertically (ZERO overlap!)
        if (tipNumsA > 0.01 && ru.slices.length === 3) {
          ctx.save();
          ctx.globalAlpha = tipNumsA;
          var t0 = ru.slices[0]; // 7% -> z=1%
          var t1 = ru.slices[1]; // 9% -> z=3%
          var t2 = ru.slices[2]; // 12% -> z=6%
          root.drawMath(ctx, '$1\\%$', slotCx(t0.idx) - 6, valToY(t0.loss) - 11, {
            size: 10, color: C.crimsonBright, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$3\\%$', slotCx(t1.idx) - 3, valToY(t1.loss) - 12, {
            size: 10, color: C.crimsonBright, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$6\\%$', slotCx(t2.idx) + 2, valToY(t2.loss) - 13, {
            size: 10.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Act 1.1 compact linear slack equivalence (no prose!)
        if (zDefA > 0.01) {
          ctx.save();
          ctx.globalAlpha = zDefA;
          drawSoftHalo(ctx, 212, 42, 184, 18, 0.76 * zDefA);
          root.drawMath(ctx, '$z_s = \\max(L^{(s)}-\\eta,\\,0) \\leftrightarrow z_s \\ge L^{(s)}-\\eta,\\; z_s \\ge 0$', 34, 42, {
            size: 11.5, color: C.crimsonBright, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }
        ctx.restore();

        // -------------------------------------------------------------------
        // ZONE 2 (CENTER, x = 336..414): Physical Stacked Column (GOLD η + CRIMSON Σz_s)
        // -------------------------------------------------------------------
        var yStackTop = valToY(ru.F);
        var stackLanded = manual ? 1 : seg(p, 0.244, 0.256);

        if (centerBaseA > 0.01) {
          ctx.save();
          ctx.globalAlpha = centerBaseA;

          // Subtle baseline tick under Center column
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(stackL - 10, yZero);
          ctx.lineTo(stackR + 10, yZero);
          ctx.stroke();

          // GOLD base block = eta (slides from left eta line into Center during 0.170..0.198)
          var goldSlideU = manual ? 1 : easeOutCubic(seg(p, 0.170, 0.198));
          var goldX = lerp(leftPlotR - stackW * 0.5, stackL, goldSlideU);
          var goldH = Math.max(2, eta * pxPerPct);
          var goldTop = yZero - goldH;

          ctx.fillStyle = 'rgba(247,183,49,0.28)';
          ctx.fillRect(goldX, goldTop, stackW, goldH);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(goldX, goldTop, stackW, goldH);

          if (goldH >= 22) {
            root.drawMath(ctx, '$\\eta$', goldX + stackW * 0.5, goldTop + goldH * 0.5, {
              size: 12, color: C.goldLight, align: 'center', baseline: 'middle'
            });
          }

          // CRIMSON blocks = individual z_s slices flying over & stacking on top of GOLD base!
          var curTopY = goldTop;
          var sliceCount = ru.slices.length;
          for (var si = 0; si < sliceCount; si++) {
            var sl = ru.slices[si];
            var slH = Math.max(1.2, sl.z * pxPerPct);
            var targetTopY = curTopY - slH;

            // Physical parabolic arc during Act 1.2 (0.195..0.248)
            var flyStart = 0.195 + si * 0.012;
            var flyEnd = flyStart + 0.028;
            var flyU = manual ? 1 : easeInOutCubic(seg(p, flyStart, flyEnd));

            if (flyU > 0.001) {
              var srcX = slotCx(sl.idx) - barW * 0.5;
              var srcY = valToY(sl.loss);
              var curW = lerp(barW, stackW, flyU);
              var arcLift = Math.sin(flyU * Math.PI) * (24 + si * 7);
              var curX = lerp(srcX, stackL, flyU);
              var curY = lerp(srcY, targetTopY, flyU) - arcLift;

              // Faint arc trail while block is mid-flight
              if (flyU > 0.05 && flyU < 0.96) {
                ctx.save();
                ctx.globalAlpha = centerBaseA * 0.36;
                setDashSafe(ctx, [3, 3]);
                ctx.strokeStyle = C.crimsonBright;
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(srcX + barW * 0.5, srcY + slH * 0.5);
                ctx.quadraticCurveTo(
                  0.5 * (srcX + stackCx),
                  Math.min(srcY, targetTopY) - 34,
                  stackCx,
                  targetTopY + slH * 0.5
                );
                ctx.stroke();
                setDashSafe(ctx, []);
                ctx.restore();
              }

              ctx.fillStyle = 'rgba(239,83,80,0.44)';
              ctx.fillRect(curX, curY, curW, slH);
              ctx.strokeStyle = C.crimsonBright;
              ctx.lineWidth = 1.3;
              ctx.strokeRect(curX, curY, curW, slH);

              // Show crisp value inside tall enough crimson blocks during Act 1/2
              if (flyU > 0.85 && slH >= 15) {
                var slStr = (Math.round(sl.z * 10) / 10).toFixed(sl.z % 1 === 0 ? 0 : 1);
                root.drawMath(ctx, '$' + slStr + '\\%$', curX + curW * 0.5, curY + slH * 0.5, {
                  size: 9.5, color: C.ivory, align: 'center', baseline: 'middle'
                });
              }
            }
            curTopY = targetTopY;
          }

          // Center stack top live readout F(η) once stacked (keep clear of Act 3 laser at y=170)
          if (stackLanded > 0.05) {
            var isOptFlat = Math.abs(ru.F - cvar95) < 0.12 && beamProg > 0.5;
            var stackLblY = Math.max(30, yStackTop - 15);
            ctx.save();
            ctx.globalAlpha = centerBaseA * stackLanded;
            drawSoftHalo(ctx, stackCx, stackLblY, 34, 13, 0.78);
            root.drawMath(ctx, '$' + fmt.fStr + '\\%$', stackCx, stackLblY, {
              size: 12,
              color: isOptFlat ? C.goldLight : C.ivory,
              align: 'center',
              baseline: 'middle'
            });
            ctx.restore();
          }

          // Live Center column bottom label: η + Σz_s
          root.drawMath(ctx, '$\\eta + \\sum z_s$', stackCx, yZero + 16, {
            size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
          });

          // Live Act 2 differential arrows beside stack (+Δη vs -kΔη)
          if (!manual && p >= 0.305 && p <= 0.665) {
            var inMove1 = seg(p, 0.305, 0.398) * (1 - seg(p, 0.395, 0.425));
            var inMoveFlat = seg(p, 0.495, 0.558) * (1 - seg(p, 0.555, 0.578));
            var diffA = Math.max(inMove1, inMoveFlat);
            if (diffA > 0.05) {
              ctx.save();
              ctx.globalAlpha = diffA;
              // Up arrow beside GOLD base (+Δη)
              var gxTick = stackR + 7;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(gxTick, goldTop + 16);
              ctx.lineTo(gxTick, goldTop + 2);
              ctx.stroke();
              drawArrowHead(ctx, gxTick, goldTop + 2, -Math.PI * 0.5, 4.5, C.gold);

              // Down arrow beside CRIMSON stack (-kΔη)
              if (ru.k > 0) {
                var cxTick = stackR + 7;
                ctx.strokeStyle = C.crimsonBright;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(cxTick, yStackTop + 2);
                ctx.lineTo(cxTick, yStackTop + 16);
                ctx.stroke();
                drawArrowHead(ctx, cxTick, yStackTop + 16, Math.PI * 0.5, 4.5, C.crimsonBright);
              }
              ctx.restore();
            }
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // ZONE 3 (RIGHT, x = 456..748): Live (η, F(η)) Piecewise-Linear Convex Curve
        // -------------------------------------------------------------------
        if (rightZoneA > 0.01) {
          ctx.save();
          ctx.globalAlpha = rightZoneA;

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(rightAxisX, yZero);
          ctx.lineTo(rightEndX + 10, yZero);
          ctx.moveTo(rightAxisX, yZero + 8);
          ctx.lineTo(rightAxisX, valToY(19.6));
          ctx.stroke();
          drawArrowHead(ctx, rightEndX + 10, yZero, 0, 6, C.axis);
          drawArrowHead(ctx, rightAxisX, valToY(19.6), -Math.PI * 0.5, 6, C.axis);

          // Axis names
          root.drawMath(ctx, '$F(\\eta)$', rightAxisX, valToY(20.7), {
            size: 11.5, color: C.goldLight, align: 'center', baseline: 'middle'
          });
          root.drawMath(ctx, '$\\eta$', rightEndX + 12, yZero + 15, {
            size: 11.5, color: C.goldLight, align: 'right', baseline: 'middle'
          });

          // Right X ticks (6%, 9%, 12%, 15%)
          var rxTicks = [6, 9, 12, 15];
          for (var rxi = 0; rxi < rxTicks.length; rxi++) {
            var rtx = etaToX(rxTicks[rxi]);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(rtx, yZero - 3);
            ctx.lineTo(rtx, yZero + 3);
            ctx.stroke();
            root.drawMath(ctx, '$' + rxTicks[rxi] + '\\%$', rtx, yZero + 15, {
              size: 9.5, color: C.muted, align: 'center', baseline: 'middle'
            });
          }

          // Right Y ticks (6%, 12%, 16%)
          var ryTicks = [6, 12, 16];
          for (var ryi = 0; ryi < ryTicks.length; ryi++) {
            var rty = valToY(ryTicks[ryi]);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(rightAxisX - 3, rty);
            ctx.lineTo(rightAxisX + 3, rty);
            ctx.stroke();
            var isCvarTick = (ryTicks[ryi] === 12 && beamProg > 0.3);
            if (!(ryTicks[ryi] === 12 && beamProg > 0.01)) {
              root.drawMath(ctx, '$' + ryTicks[ryi] + '\\%$', rightAxisX - 7, rty, {
                size: 9.5,
                color: isCvarTick ? C.tealBright : C.muted,
                align: 'right',
                baseline: 'middle'
              });
            }
          }

          // Top-right hero formula F(η) = η + Σz_s
          root.drawMath(ctx, '$F(\\eta) = \\eta + \\sum z_s$', 610, 40, {
            size: 13.5, color: C.goldLight, align: 'center', baseline: 'middle'
          });
          if (denomNoteA > 0.01) {
            ctx.save();
            ctx.globalAlpha = rightZoneA * denomNoteA;
            root.drawMath(ctx, '$(1-0.95)\\times 20 = 1$', 610, 62, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Trace maximum reached eta in auto-play (6.0 -> 15.0) or full curve in manual mode
          var maxTracedEta = manual
            ? 15.6
            : (p < 0.30 ? 6.0 : (p < 0.66 ? eta : 15.0));

          // Faint dashed preview of full curve once sweeping starts
          if (manual || p >= 0.28) {
            ctx.save();
            setDashSafe(ctx, [3, 4]);
            ctx.strokeStyle = 'rgba(148,163,184,0.22)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (var ci = 0; ci < curvePts.length; ci++) {
              var cp = curvePts[ci];
              if (cp.eta < 5.4 || cp.eta > 15.6) continue;
              var cxp = etaToX(cp.eta);
              var cyp = valToY(cp.F);
              if (cp.eta <= 5.6) ctx.moveTo(cxp, cyp);
              else ctx.lineTo(cxp, cyp);
            }
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          // Bright live-traced piecewise-linear curve colored by slope regime
          if (maxTracedEta > 6.01) {
            var segMinEta = manual ? 5.2 : 6.0;
            for (var si2 = 0; si2 < curvePts.length - 1; si2++) {
              var aPt = curvePts[si2];
              var bPt = curvePts[si2 + 1];
              if (bPt.eta < segMinEta || aPt.eta > maxTracedEta) continue;
              var tEnd = Math.min(bPt.eta, maxTracedEta);
              var frac = (tEnd - aPt.eta) / (bPt.eta - aPt.eta);
              var endF = lerp(aPt.F, bPt.F, frac);
              var midEta = 0.5 * (aPt.eta + tEnd);
              var segCol = midEta < var95 - 0.01
                ? C.crimsonBright
                : (midEta <= maxLoss + 0.01 ? C.tealBright : C.gold);

              ctx.strokeStyle = segCol;
              ctx.lineWidth = (midEta >= var95 - 0.01 && midEta <= maxLoss + 0.01) ? 3.2 : 2.4;
              ctx.beginPath();
              ctx.moveTo(etaToX(aPt.eta), valToY(aPt.F));
              ctx.lineTo(etaToX(tEnd), valToY(endF));
              ctx.stroke();
            }
          }

          // Horizontal dashed hairline connecting Center stack top -> live dot (η, F(η))
          var liveDotX = etaToX(eta);
          var liveDotY = valToY(ru.F);
          if (beamProg < 0.95) {
            ctx.save();
            ctx.globalAlpha = rightZoneA * (1 - beamProg * 0.85) * 0.72;
            setDashSafe(ctx, [4, 4]);
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(stackR + 2, liveDotY);
            ctx.lineTo(liveDotX - 5, liveDotY);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          // Live dot on curve
          var dotCol = ru.k === tailCount ? C.tealBright : (ru.k > tailCount ? C.crimsonBright : C.gold);
          drawBead(ctx, liveDotX, liveDotY, 5.0, dotCol);

          // Act 1.3 first dot coordinate label (6%, 16%)
          var dot6A = manual ? 0 : (easeOutCubic(seg(p, 0.252, 0.275)) * (1 - easeInOutCubic(seg(p, 0.305, 0.330))));
          if (dot6A > 0.01) {
            ctx.save();
            ctx.globalAlpha = dot6A;
            root.drawMath(ctx, '$(6\\%,\\,16\\%)$', etaToX(6.0) + 10, valToY(16.0) - 2, {
              size: 11, color: C.ivory, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Act 2 ultra-compact slope callouts (zero overlap, 3 distinct regions!)
          if (slope3A > 0.01) {
            ctx.save();
            ctx.globalAlpha = rightZoneA * slope3A;
            drawSoftHalo(ctx, 540, 100, 56, 13, 0.72 * slope3A);
            root.drawMath(ctx, '$k=3:\\; F\'=1-3=-2$', 492, 100, {
              size: 11, color: C.crimsonBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          if (slope1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = rightZoneA * slope1A;
            drawSoftHalo(ctx, 616, 198, 56, 13, 0.76 * slope1A);
            root.drawMath(ctx, '$k=1:\\; F\'=1-1=0$', 616, 198, {
              size: 11.5, color: C.tealBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          if (slope0A > 0.01) {
            ctx.save();
            ctx.globalAlpha = rightZoneA * slope0A;
            drawSoftHalo(ctx, 700, 100, 56, 13, 0.72 * slope0A);
            root.drawMath(ctx, '$k=0:\\; F\'=1-0=+1$', 750, 100, {
              size: 11, color: C.goldLight, align: 'right', baseline: 'middle'
            });
            ctx.restore();
          }

          // Act 3 vertical drop at η* = 9.0% = VaR_0.95
          if (varDropA > 0.01) {
            var optX = etaToX(var95);
            var yOpt = valToY(cvar95);
            ctx.save();
            ctx.globalAlpha = rightZoneA * varDropA;
            setDashSafe(ctx, [4, 3]);
            ctx.strokeStyle = C.tealBright;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(optX, yOpt + 5);
            ctx.lineTo(optX, yZero);
            ctx.stroke();
            setDashSafe(ctx, []);

            root.drawMath(ctx, '$\\eta^* = 9.0\\% = \\text{VaR}_{0.95}$', optX, yZero + 38, {
              size: 11.5, color: C.tealBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // ACT 3: Horizontal GOLD "=" Laser Across ALL THREE Zones at y = 170 (12.0%)
        // -------------------------------------------------------------------
        if (beamProg > 0.01) {
          var y12 = valToY(cvar95); // exact y = 170!
          var startX = etaToX(var95); // 582
          var endTargetX = slotCx(S - 1); // 293.65 (bar 20 top)
          var curEndX = lerp(startX, endTargetX, beamProg);

          ctx.save();
          // Soft golden glow halo
          ctx.strokeStyle = 'rgba(247,183,49,0.28)';
          ctx.lineWidth = 8.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(startX, y12);
          ctx.lineTo(curEndX, y12);
          ctx.stroke();

          // Core gold beam
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(startX, y12);
          ctx.lineTo(curEndX, y12);
          ctx.stroke();

          // Ivory center filament
          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(startX, y12);
          ctx.lineTo(curEndX, y12);
          ctx.stroke();

          // Endpoint locks
          drawBead(ctx, startX, y12, 4.6, C.gold);
          if (beamProg > 0.92) {
            drawBead(ctx, endTargetX, y12, 4.6, C.tealBright);
          }

          // Glowing "=" emblem in gap between Left bar 20 (294) and Center stack (353)
          if (beamProg > 0.72) {
            var eqA = easeOutCubic(seg(beamProg, 0.72, 1.0));
            var eqX = 324;
            ctx.save();
            ctx.globalAlpha = eqA;
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.arc(eqX, y12, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            root.drawMath(ctx, '$=$', eqX, y12, {
              size: 13.5, color: C.goldLight, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Re-protect Right Y-axis 12% tick label cleanly on dark halo so beam never obscures it
          drawSoftHalo(ctx, rightAxisX - 18, y12, 18, 10, 0.94);
          root.drawMath(ctx, '$12\\%$', rightAxisX - 7, y12, {
            size: 9.5, color: C.tealBright, align: 'right', baseline: 'middle'
          });
          ctx.restore();
        }

        // Impact flashes at both 12.0% endpoints upon beam lock
        if (flashProg > 0.005 && flashProg < 0.995 && typeof root.drawImpactFlash === 'function') {
          var y12f = valToY(cvar95);
          root.drawImpactFlash(ctx, etaToX(var95), y12f, 34, flashProg, { color: C.gold, sparks: 10 });
          var hitU = seg(flashProg, 0.22, 1.0);
          if (hitU > 0.005 && hitU < 0.995) {
            root.drawImpactFlash(ctx, slotCx(S - 1), y12f, 30, hitU, { color: C.teal, sparks: 10 });
          }
        }

        // Crisp Act 3 minimum identity badge (cleanly at (610, 68), right below F(η)=η+Σz_s at y=40)
        if (lockBadgeA > 0.01) {
          ctx.save();
          ctx.globalAlpha = lockBadgeA;
          drawSoftHalo(ctx, 610, 68, 126, 15, 0.80 * lockBadgeA);
          root.drawMath(ctx, '$\\min F(\\eta) = 12.0\\% = \\text{CVaR}_{0.95}$', 610, 68, {
            size: 12.5, color: C.goldLight, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Clean 1-line S = 300 LP footer (y = 394 + tiny tag at y = 416, inside [20, 424]!)
        if (lpFooterA > 0.01) {
          ctx.save();
          ctx.globalAlpha = lpFooterA;
          drawSoftHalo(ctx, 390, 402, 290, 26, 0.78 * lpFooterA);
          root.drawMath(ctx, '$S=300:\\;\\min_{\\eta,z\\ge 0}\\,\\eta + \\frac{1}{15}\\sum_{s=1}^{300} z_s\\quad (z_s \\ge L^{(s)}-\\eta)$', 390, 392, {
            size: 13.0, color: C.ivory, align: 'center', baseline: 'middle'
          });
          root.drawMath(ctx, '无需排序 $\\cdot$ 纯 LP', 390, 416, {
            size: 10.5, color: C.tealBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
