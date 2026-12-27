/**
 * Scene 30 (#w-cvar-laser): CVaR 激光切片 — 「防洪堤高度 η + 漫堤 20 倍罚水缸」
 * Canvas-Only Manim Studio Stage (duration: 24.0, zoom = 1.0, ZERO PPT boxes,
 * ZERO canvas top title bar, explicit align on every drawMath):
 *
 *   Act 1 (0.00..0.30): Why not sort directly? ("直接排序无法求导 ✕") ->
 *                       Introduce adjustable golden flood-levee η & 20x penalty
 *                       tank (最差 5% -> 1/(1-0.95) = 20 倍放大).
 *   Act 2 (0.30..0.68): Levee too low (η = 6.7% -> 黄堤 6.7% + 红罚水 7.8% = 14.5%,
 *                       "堤升 1%，少罚 3%，净省 2%") vs Levee too high
 *                       (η = 14.9% -> 罚水 0.0%, "纯白花造堤费").
 *   Act 3 (0.68..1.00): Marble rolls into convex V-valley floor η* = 9.0%
 *                       (9.0% + 3.0% = 12.0%), firing a glowing horizontal golden
 *                       "=" alignment beam + drawImpactFlash straight to the top
 *                       of the worst-5% bar (12.0%) on a unified 1:1 vertical scale!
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
      p1: 0.13,
      text: '20 个历史情景按亏损从小到大排开，最右 1 根红柱 $12.0\\%$ 就是最差 $5\\%$。但优化求解时「直接排序无法求导」，必须换一种不用排序的等价写法。'
    },
    {
      p0: 0.13,
      p1: 0.30,
      text: '引入可升降的金色防洪堤 $\\eta$：漫过堤顶的红柱超额水 $z_s=\\max(L^{(s)}-\\eta,0)$，按最差 $5\\%$ 放大 $20$ 倍（$\\frac{1}{1-0.95}=20$）倒进中间罚水缸。'
    },
    {
      p0: 0.30,
      p1: 0.48,
      text: '堤太低（$\\eta=6.7\\%$）：3 根红柱漫堤导致红罚水暴涨 $+7.8\\%$，总代价高达 $14.5\\%$！此时堤每升高 $1\\%$，少罚 $3\\%$，净省 $2\\%$，说明堤必须再加高。'
    },
    {
      p0: 0.48,
      p1: 0.68,
      text: '堤太高（$\\eta=14.9\\%$）：虽然 1 滴漫水也没有（罚水 $=0$），但修高堤本身就要白花 $14.9\\%$ 造堤费，总代价反而又沿对角线爬上去了！'
    },
    {
      p0: 0.68,
      p1: 0.81,
      text: '放手让弹珠滚进凸碗最低谷：稳稳停在 $\\eta^*=9.0\\%$！此时恰有最差 $5\\%$（1 根红柱）漫堤 $3.0\\%$，黄堤 $9.0\\%$ 加红罚水 $3.0\\%$ 压出最低总代价 $12.0\\%$。'
    },
    {
      p0: 0.81,
      p1: 1.01,
      text: '金色水平等号线一锤定音：谷底最低总代价 $12.0\\%$ 与左图最差 $5\\%$ 真实高度完全齐平——不用排序，纯线性规划即可锁定 $\\text{VaR}_{95}=9\\%$ 与 $\\text{CVaR}_{95}=12\\%$！'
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

  function drawMarble(ctx, cx, cy, r, color, glowAlpha) {
    ctx.save();
    if (glowAlpha > 0.01) {
      ctx.fillStyle = color;
      ctx.globalAlpha = glowAlpha * 0.30;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    var grad = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.35, r * 0.12, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.38, color);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.60)';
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
    return {
      eta: eta,
      k: k,
      pctAbove: (k / n) * 100,
      sumZ: sumZ,
      excess: excess,
      F: F,
      slices: slices
    };
  }

  // 24-second 3-act choreography:
  //   0.00..0.13: sorted bars + "直接排序无法求导 ✕" (levee intro not active yet)
  //   0.13..0.30: levee glides in 7.8% -> 6.73% introducing 20x penalty tank
  //   0.30..0.48: Act 2a hold at η = 6.73% (黄堤 6.7% + 红罚水 7.8% = 14.5%)
  //   0.48..0.58: smooth rise 6.73% -> 14.9% tracing full V-valley
  //   0.58..0.68: Act 2b hold at η = 14.9% (黄堤 14.9% + 红罚水 0.0%, 纯白花造堤费)
  //   0.68..0.79: Act 3a marble rolls naturally 14.9% -> η* = 9.0%
  //   0.79..1.00: Act 3b locked at η* = 9.0% + golden horizontal "=" beam & flash
  function autoEtaAt(p, var95, maxLoss) {
    var etaLow = 6.73;
    var etaHigh = maxLoss + 2.9; // 14.9%
    if (p < 0.13) return 7.8;
    if (p < 0.27) return lerp(7.8, etaLow, easeInOutCubic(seg(p, 0.13, 0.27)));
    if (p < 0.48) return etaLow;
    if (p < 0.58) return lerp(etaLow, etaHigh, easeInOutCubic(seg(p, 0.48, 0.58)));
    if (p < 0.68) return etaHigh;
    if (p < 0.79) {
      var u = seg(p, 0.68, 0.79);
      var base = lerp(etaHigh, var95, easeInOutCubic(u));
      // Subtle physical roll-settle oscillation near the valley floor
      var wobble = Math.sin(u * Math.PI * 2.5) * 0.18 * (1 - u) * Math.sin(u * Math.PI);
      return base + wobble;
    }
    return var95;
  }

  root.SCENE_STUDIO['w-cvar-laser'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var losses = extractLosses(data);
    var S = losses.length;
    var tailCount = Math.max(1, Math.round((1 - BETA) * S)); // 1
    var mult20 = Math.round(1 / (1 - BETA));                 // 20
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

    function syncControls(ru) {
      if (sliderEl && userEta === null) {
        sliderEl.value = clamp(ru.eta, SLIDER_MIN, SLIDER_MAX).toFixed(1);
      }
      if (readoutEl) {
        var isOpt = ru.eta >= var95 - 0.15 && ru.eta <= maxLoss + 0.15;
        var isVarLock = Math.abs(ru.eta - var95) <= 0.15;
        readoutEl.textContent =
          '防洪堤 η = ' + ru.eta.toFixed(1) + '% · ' +
          '漫堤 ' + ru.k + '/' + S + ' · ' +
          '总代价 ' + ru.F.toFixed(1) + '%' +
          (isVarLock ? ' ★ 谷底' : '');
        readoutEl.style.color = isOpt ? C.tealBright : (ru.k > tailCount ? C.redBright : C.gold);
      }
    }

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: 24.0,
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
        lbl.textContent = '防洪堤高度 η';
        lbl.style.color = C.gold;
        lbl.style.fontWeight = '700';
        lbl.style.fontFamily = SANS;

        sliderEl = document.createElement('input');
        sliderEl.type = 'range';
        sliderEl.min = String(SLIDER_MIN);
        sliderEl.max = String(SLIDER_MAX);
        sliderEl.step = '0.1';
        sliderEl.value = String(var95);
        sliderEl.setAttribute('aria-label', '防洪堤高度 η');
        sliderEl.style.cssText = 'flex:1;max-width:240px;accent-color:#f7b731;cursor:pointer;';

        readoutEl = document.createElement('span');
        readoutEl.style.cssText = 'font-weight:700;min-width:270px;text-align:right;';

        bar.appendChild(lbl);
        bar.appendChild(sliderEl);
        bar.appendChild(readoutEl);
        stage.appendChild(bar);

        sliderEl.addEventListener('input', function () {
          st.paused = true;
          userEta = clamp(parseFloat(sliderEl.value), SLIDER_MIN, SLIDER_MAX);
          renderNow();
        });

        syncControls(evalRU(losses, 6.73, BETA));
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Release manual override whenever auto-play resumes
        if (st && !st.paused && userEta !== null) {
          userEta = null;
        }

        var manual = userEta !== null;
        var eta = manual ? userEta : autoEtaAt(p, var95, maxLoss);
        var ru = evalRU(losses, eta, BETA);
        syncControls(ru);

        // Reveal weights for 3-act cinema (all active immediately in manual mode)
        var leveeA = manual ? 1.0 : easeOutCubic(seg(p, 0.125, 0.18));
        var tankA = manual ? 1.0 : easeOutCubic(seg(p, 0.16, 0.24));
        var noSortA = manual ? 0.0 : (easeOutCubic(seg(p, 0.025, 0.06)) * (1 - easeOutCubic(seg(p, 0.115, 0.155))));
        var lowTagA = manual
          ? (ru.k > tailCount ? 1.0 : 0.0)
          : (easeOutCubic(seg(p, 0.29, 0.33)) * (1 - easeOutCubic(seg(p, 0.485, 0.515))));
        var highTagA = manual
          ? (ru.k === 0 && eta > maxLoss + 0.2 ? 1.0 : 0.0)
          : (easeOutCubic(seg(p, 0.57, 0.60)) * (1 - easeOutCubic(seg(p, 0.685, 0.715))));

        var isOptFloor = eta >= var95 - 0.18 && eta <= maxLoss + 0.18;
        var isVarLock = Math.abs(eta - var95) <= 0.18;
        var beamProg = manual
          ? (isVarLock ? 1.0 : 0.0)
          : easeOutCubic(seg(p, 0.80, 0.86));
        var flashProg = manual
          ? 0.0
          : seg(p, 0.80, 0.91);
        var lockBadgeA = manual
          ? (isOptFloor ? 1.0 : 0.0)
          : easeOutCubic(seg(p, 0.82, 0.88));

        // Update documentary subtitle
        if (st && typeof st.setSubtitle === 'function') {
          if (!manual) {
            st.setSubtitle(getSubtitle(p));
          } else if (isVarLock) {
            st.setSubtitle('手动锁定谷底 $\\eta^*=' + var95.toFixed(1) + '\\%$：仅最差 $5\\%$ 红柱漫堤 $' + ru.excess.toFixed(1) + '\\%$，黄堤加红罚水 $= ' + cvar95.toFixed(1) + '\\% \\equiv \\text{CVaR}_{95}$！');
          } else if (isOptFloor) {
            st.setSubtitle('手动停在最优平底 $[' + var95.toFixed(1) + '\\%, ' + maxLoss.toFixed(1) + '\\%]$：黄堤每增 $1\\%$，红罚水恰减 $1\\%$，最低总代价恒为 $' + cvar95.toFixed(1) + '\\%$。');
          } else if (ru.k > tailCount) {
            st.setSubtitle('手动调低防洪堤 $\\eta=' + eta.toFixed(1) + '\\%$：' + ru.k + ' 根红柱漫堤，红罚水缸暴涨 $+ ' + ru.excess.toFixed(1) + '\\%$，总代价升至 $' + ru.F.toFixed(1) + '\\%$（堤升 $1\\%$ 可净省 $' + (ru.k - 1) + '\\%$）。');
          } else {
            st.setSubtitle('手动调高防洪堤 $\\eta=' + eta.toFixed(1) + '\\%$：零漫堤（罚水 $=0$），但纯白花 $' + eta.toFixed(1) + '\\%$ 造堤费，总代价反而更高！');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Deep-space radial wash (ZERO PPT boxes/cards)
        var wash = ctx.createRadialGradient(380, 210, 40, 380, 210, 440);
        wash.addColorStop(0, 'rgba(30,41,59,0.22)');
        wash.addColorStop(1, 'rgba(11,15,25,0)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // UNIFIED 1:1 VERTICAL SCALE ACROSS ALL THREE ZONES:
        //   y(v%) = yZero - v * pxPerPct  (1% = 11.5 px)
        //   -> 12.0% is at EXACT SAME y = 166.0 on Left bar 20 AND Right valley!
        // =====================================================================
        var topY = 44;
        var yZero = 304;
        var pxPerPct = 11.5;
        var botLeft = 356;

        function mapY(pct) {
          return yZero - pct * pxPerPct;
        }

        // Left: 20 sorted loss bars
        var leftX = 46;
        var leftW = 280;
        var slotW = leftW / S;
        var barW = Math.max(6, slotW - 4.0);
        function barCenterX(idx) {
          return leftX + (idx + 0.5) * slotW;
        }

        // Center: 20x open-top glass penalty tank (exact 1:1 height scale!)
        var troughX = 362;
        var troughW = 48;
        var troughCenterX = troughX + troughW * 0.5; // 386
        var troughTopY = 116; // holds up to ~16.3% on 1:1 scale
        var troughBotY = yZero;
        var troughMaxPct = (troughBotY - troughTopY - 4) / pxPerPct;

        // Right: V-shaped convex bowl + stacked total cost bar (黄堤 + 红罚水)
        var rightX = 466;
        var rightW = 266;
        var etaAxisMin = 3.5;
        var etaAxisMax = 16.0;
        function mapEtaX(eVal) {
          return rightX + ((eVal - etaAxisMin) / (etaAxisMax - etaAxisMin)) * rightW;
        }

        var yEta = mapY(eta);
        var y12 = mapY(cvar95); // 166.0 on BOTH panels!
        var bar20X = barCenterX(S - 1); // 319.0
        var optX = mapEtaX(var95);      // 583.0

        // =====================================================================
        // 1. LEFT ZONE: 20 Sorted Loss Bars + Golden Flood-Levee η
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

        // Subtle 5% tail vertical zone highlight behind bar 20 (1/20 = 5%)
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

        // Compact Left zone micro-tag (ZERO canvas title bar!)
        drawTag(ctx, '20 情景亏损', leftX + 2, 24, { size: 11, color: C.slate, align: 'left' });
        drawMathSafe(ctx, '$L^{(1)} \\le \\cdots \\le L^{(20)}$', leftX + 74, 24, {
          size: 10.5, color: C.text, align: 'left', baseline: 'middle'
        });

        // Worst 5% bar micro-tag cleanly above bar 20
        drawTag(ctx, '最差 5%', bar20X - 2, y12 - 20, {
          size: 9.5, color: C.redBright, align: 'right', weight: '700'
        });
        drawTag(ctx, '12.0%', bar20X - 2, y12 - 8, {
          size: 9.5, color: C.ivory, align: 'right', mono: true, weight: '700'
        });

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
        var sparkPositions = [];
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
            var activeSlice = leveeA > 0.05 && val > eta + 1e-6;

            if (!activeSlice) {
              // Before levee enters, highlight worst-5% bar softly in crimson
              ctx.fillStyle = (isWorstBar && leveeA < 0.3) ? 'rgba(239,83,80,0.78)' : C.barSafe;
              ctx.fillRect(bx, yVal, barW, Math.max(1, yZero - yVal));
              ctx.strokeStyle = (isWorstBar && leveeA < 0.3) ? C.redBright : C.barSafeEdge;
              ctx.lineWidth = 0.8;
              ctx.strokeRect(bx + 0.4, yVal + 0.4, barW - 0.8, Math.max(0, yZero - yVal - 0.8));
            } else {
              // Lower clipped portion below golden levee
              var baseTop = Math.min(yZero, yEta);
              var baseH = Math.max(0, yZero - baseTop);
              if (baseH > 0.5) {
                ctx.fillStyle = C.barSafe;
                ctx.fillRect(bx, baseTop, barW, baseH);
                ctx.strokeStyle = C.barSafeEdge;
                ctx.lineWidth = 0.8;
                ctx.strokeRect(bx + 0.4, baseTop + 0.4, barW - 0.8, Math.max(0, baseH - 0.8));
              }

              // Protruding excess overflow z_s = max(L^(s) - η, 0) glowing crimson!
              var exTop = yVal;
              var exBot = Math.min(yZero, yEta);
              var exH = Math.max(1.5, exBot - exTop);

              ctx.save();
              ctx.globalAlpha = leveeA;
              ctx.shadowColor = 'rgba(239,83,80,0.78)';
              ctx.shadowBlur = 9;
              var gSlice = ctx.createLinearGradient(0, exTop, 0, exBot);
              gSlice.addColorStop(0, '#ff8a80');
              gSlice.addColorStop(0.4, C.red);
              gSlice.addColorStop(1, '#c62828');
              ctx.fillStyle = gSlice;
              ctx.fillRect(bx, exTop, barW, exH);
              ctx.restore();

              ctx.fillStyle = '#ffcdd2';
              ctx.fillRect(bx, exTop, barW, Math.min(2, exH));

              sparkPositions.push({
                idx: i,
                cx: barCenterX(i),
                topY: exTop,
                cutY: exBot,
                z: val - eta
              });
            }
          }
        }

        // Act 1a flash: why can't we just sort? ("直接排序无法求导 ✕")
        if (noSortA > 0.02) {
          ctx.save();
          ctx.globalAlpha = noSortA;
          // Draw jagged non-differentiable staircase silhouette above the mid bars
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

          drawTag(ctx, '直接排序无法求导 ✕', leftX + leftW * 0.46, 108, {
            size: 13, color: C.redBright, align: 'center', weight: '700'
          });
          drawTag(ctx, '改用可升降防洪堤 →', leftX + leftW * 0.46, 128, {
            size: 10.5, color: C.gold, align: 'center', weight: '600'
          });
          ctx.restore();
        }

        // =====================================================================
        // 2. GOLDEN HORIZONTAL FLOOD-LEVEE / LASER BLADE (η)
        // =====================================================================
        if (leveeA > 0.01) {
          var bladeX0 = leftX;
          var bladeX1 = leftX + leftW + 14;
          var bladeColor = isVarLock ? C.tealBright : C.gold;

          ctx.save();
          ctx.globalAlpha = leveeA;

          // Ambient glow halo (butt cap so it stops strictly at left Y-axis spine, never slicing ticks)
          ctx.strokeStyle = isVarLock ? 'rgba(94,234,212,0.22)' : 'rgba(247,183,49,0.22)';
          ctx.lineWidth = 10;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(bladeX0, yEta);
          ctx.lineTo(bladeX1, yEta);
          ctx.stroke();

          // Levee crest core beam
          ctx.strokeStyle = bladeColor;
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.moveTo(bladeX0, yEta);
          ctx.lineTo(bladeX1, yEta);
          ctx.stroke();

          // White-hot razor center
          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(bladeX0, yEta);
          ctx.lineTo(bladeX1, yEta);
          ctx.stroke();

          // Emitter / levee gate handle strictly inside right of left Y-axis spine
          ctx.fillStyle = bladeColor;
          ctx.beginPath();
          ctx.moveTo(bladeX0, yEta - 5);
          ctx.lineTo(bladeX0 + 8, yEta);
          ctx.lineTo(bladeX0, yEta + 5);
          ctx.closePath();
          ctx.fill();

          // Cut sparks where protruding bars cross the levee
          for (var sp = 0; sp < sparkPositions.length; sp++) {
            var spt = sparkPositions[sp];
            var pulse = 0.8 + 0.2 * Math.sin(t * 14 + spt.idx * 1.7);
            var sg = ctx.createRadialGradient(spt.cx, spt.cutY, 0.5, spt.cx, spt.cutY, 7.2 * pulse);
            sg.addColorStop(0, 'rgba(255,255,255,0.95)');
            sg.addColorStop(0.45, 'rgba(247,183,49,0.72)');
            sg.addColorStop(1, 'rgba(239,83,80,0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(spt.cx, spt.cutY, 7.2 * pulse, 0, Math.PI * 2);
            ctx.fill();
          }

          // Floating levee label (flips below blade if near top)
          var etaLblY = yEta < topY + 28 ? yEta + 14 : yEta - 13;
          drawTag(ctx, '防洪堤', leftX + 8, etaLblY, {
            size: 10.5, color: bladeColor, align: 'left', weight: '700'
          });
          drawMathSafe(ctx, '$\\eta=' + eta.toFixed(1) + '\\%$', leftX + 46, etaLblY, {
            size: 10.5, color: bladeColor, align: 'left', baseline: 'middle', weight: 'bold'
          });

          // Overflow count micro-tag on levee right
          if (ru.k > 0) {
            drawTag(ctx, ru.k + ' 根漫堤', leftX + 128, etaLblY, {
              size: 10,
              color: isVarLock ? C.tealBright : C.redBright,
              align: 'left',
              weight: '700'
            });
          } else {
            drawTag(ctx, '零漫堤', leftX + 128, etaLblY, {
              size: 10, color: C.goldLight, align: 'left', weight: '700'
            });
          }

          // Excess water math micro-tag cleanly in open sky left of worst-5% label
          if (sparkPositions.length > 0 && !isVarLock) {
            var tallest = sparkPositions[sparkPositions.length - 1];
            drawMathSafe(ctx, '$z_s=\\max(L^{(s)}-\\eta,0)$', tallest.cx - 58, Math.max(topY + 18, tallest.topY - 30), {
              size: 9.5, color: C.redBright, align: 'right', baseline: 'middle', weight: 'bold'
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // 3. CENTER ZONE: POURING STREAMS -> 20x PENALTY TANK (漫堤 20 倍罚水缸)
        // =====================================================================
        if (tankA > 0.01) {
          var liquidH = clamp(ru.excess, 0, troughMaxPct) * pxPerPct;
          var liquidSurfaceY = troughBotY - liquidH;

          ctx.save();
          ctx.globalAlpha = tankA;

          // Parabolic water streams from every overflowing red bar into the 20x tank
          if (sparkPositions.length > 0 && leveeA > 0.2) {
            var maxStreams = sparkPositions.length;
            for (var stIdx = 0; stIdx < maxStreams; stIdx++) {
              var src = sparkPositions[stIdx];
              var srcX = src.cx;
              var srcY = (src.topY + src.cutY) * 0.5;
              var dstX = lerp(troughX + 9, troughX + troughW - 9, (stIdx + 0.5) / maxStreams);
              var dstY = Math.max(troughTopY + 6, Math.min(liquidSurfaceY, troughBotY - 6));
              var ctrlX = lerp(srcX, dstX, 0.58);
              var ctrlY = Math.min(srcY, troughTopY) - 18 - Math.min(22, src.z * 2.0);

              ctx.strokeStyle = 'rgba(239,83,80,0.30)';
              ctx.lineWidth = clamp(1.8 + src.z * 0.32, 2.0, 5.2);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(srcX, srcY);
              ctx.quadraticCurveTo(ctrlX, ctrlY, dstX, dstY);
              ctx.stroke();

              ctx.strokeStyle = 'rgba(255,138,128,0.85)';
              ctx.lineWidth = clamp(0.9 + src.z * 0.14, 1.0, 2.2);
              ctx.beginPath();
              ctx.moveTo(srcX, srcY);
              ctx.quadraticCurveTo(ctrlX, ctrlY, dstX, dstY);
              ctx.stroke();

              var dropCount = src.z >= 2.5 ? 3 : 2;
              for (var d = 0; d < dropCount; d++) {
                var u = ((t * 0.90 + stIdx * 0.23 + d / dropCount) % 1 + 1) % 1;
                var omt = 1 - u;
                var dx = omt * omt * srcX + 2 * omt * u * ctrlX + u * u * dstX;
                var dy = omt * omt * srcY + 2 * omt * u * ctrlY + u * u * dstY;
                ctx.fillStyle = '#ffebee';
                ctx.beginPath();
                ctx.arc(dx, dy, clamp(1.5 + src.z * 0.11, 1.5, 2.8), 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          // Tank header tag (0-5 char crisp label)
          drawTag(ctx, '20倍罚水缸', troughCenterX, troughTopY - 14, {
            size: 10.5, color: C.redBright, align: 'center', weight: '700'
          });

          // Subtle glass water-tank interior (open-top U vessel, NOT a PPT box)
          ctx.fillStyle = 'rgba(15,23,42,0.40)';
          ctx.fillRect(troughX, troughTopY, troughW, troughBotY - troughTopY);

          // Stacked red excess layers inside tank (1:1 vertical scale!)
          if (ru.excess > 1e-6) {
            var accum = 0;
            var slicesDesc = ru.slices.slice().reverse();
            for (var si = 0; si < slicesDesc.length; si++) {
              var sl = slicesDesc[si];
              var contrib = sl.z / ((1 - BETA) * S);
              var yLo = troughBotY - clamp(accum, 0, troughMaxPct) * pxPerPct;
              var yHi = troughBotY - clamp(accum + contrib, 0, troughMaxPct) * pxPerPct;
              var segH = yLo - yHi;
              if (segH > 0.4) {
                var sGrad = ctx.createLinearGradient(troughX, yHi, troughX + troughW, yHi);
                sGrad.addColorStop(0, '#c62828');
                sGrad.addColorStop(0.45, C.red);
                sGrad.addColorStop(1, '#ff7961');
                ctx.fillStyle = sGrad;
                ctx.fillRect(troughX + 2, yHi, troughW - 4, segH);

                ctx.strokeStyle = 'rgba(255,235,238,0.45)';
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(troughX + 2, yHi);
                ctx.lineTo(troughX + troughW - 2, yHi);
                ctx.stroke();
              }
              accum += contrib;
              if (accum >= troughMaxPct) break;
            }

            // Bright meniscus line
            ctx.strokeStyle = '#ffcdd2';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(troughX + 2, liquidSurfaceY);
            ctx.lineTo(troughX + troughW - 2, liquidSurfaceY);
            ctx.stroke();
          }

          // Open-top U glass vessel rim
          ctx.strokeStyle = 'rgba(148,163,184,0.65)';
          ctx.lineWidth = 1.6;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(troughX - 4, troughTopY);
          ctx.lineTo(troughX, troughTopY + 5);
          ctx.lineTo(troughX, troughBotY);
          ctx.lineTo(troughX + troughW, troughBotY);
          ctx.lineTo(troughX + troughW, troughTopY + 5);
          ctx.lineTo(troughX + troughW + 4, troughTopY);
          ctx.stroke();

          // Graduated tick marks at 3%, 6%, 9%, 12%
          ctx.strokeStyle = 'rgba(148,163,184,0.36)';
          ctx.lineWidth = 1;
          [3, 6, 9, 12].forEach(function (tv) {
            var ty = troughBotY - tv * pxPerPct;
            if (ty > troughTopY + 4) {
              ctx.beginPath();
              ctx.moveTo(troughX, ty);
              ctx.lineTo(troughX + 6, ty);
              ctx.stroke();
            }
          });

          // Live collected penalty readout centered INSIDE the red liquid column
          // (all pouring arcs land at liquidSurfaceY above, so ZERO arcs slice the digits!)
          var excTxt = '+' + ru.excess.toFixed(1) + '%';
          var inLiquid = liquidH >= 20;
          var excY = inLiquid ? (liquidSurfaceY + troughBotY) * 0.5 : (troughBotY - 12);
          if (inLiquid) {
            ctx.fillStyle = 'rgba(69, 10, 10, 0.72)';
            ctx.fillRect(troughX + 4, excY - 7.5, troughW - 8, 15);
          }
          drawTag(ctx, excTxt, troughCenterX, excY, {
            size: 10.5,
            color: ru.excess > 0.01 ? '#ffffff' : C.muted,
            align: 'center',
            mono: true,
            weight: '700'
          });

          // Plain-intuition 20x explanation cleanly below tank base
          drawMathSafe(ctx, '$' + mult20 + ' \\times \\frac{1}{' + S + '}\\sum z_s$', troughCenterX, yZero + 20, {
            size: 9.5, color: C.redBright, align: 'center', baseline: 'middle'
          });
          drawTag(ctx, '最差 5% → 20×', troughCenterX, yZero + 38, {
            size: 9.5, color: C.slate, align: 'center', weight: '600'
          });
          ctx.restore();
        }

        // =====================================================================
        // 4. RIGHT ZONE: V-SHAPED CONVEX BOWL + STACKED TOTAL BAR (黄堤 + 红罚水)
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

        // Right zone plain-Chinese formula header (ZERO canvas title bar!)
        drawTag(ctx, '总代价 = 黄堤 + 红罚水', rightX + rightW * 0.5 + 8, 24, {
          size: 11, color: C.gold, align: 'center', weight: '700'
        });
        drawMathSafe(ctx, '$\\eta$', rightX + rightW + 10, yZero, {
          size: 11, color: C.gold, align: 'left', baseline: 'middle'
        });

        // Faint dashed diagonal y = η (pure levee cost with zero overflow)
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(247,183,49,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mapEtaX(etaAxisMin), mapY(etaAxisMin));
        ctx.lineTo(mapEtaX(etaAxisMax), mapY(etaAxisMax));
        ctx.stroke();
        ctx.setLineDash([]);
        drawTag(ctx, '纯堤费', mapEtaX(13.1), mapY(10.6), {
          size: 9, color: 'rgba(247,183,49,0.62)', align: 'center', weight: '600'
        });
        ctx.restore();

        // Clip bowl curves & stacked bar inside Right plot bounds
        ctx.save();
        ctx.beginPath();
        ctx.rect(rightX, topY - 2, rightW + 2, yZero - topY + 4);
        ctx.clip();

        // 1. Faint ghost silhouette of V-bowl (full context from t=0)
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

        // 2. Dynamically traced glowing gold convex bowl
        var sweepMaxEta = manual ? etaAxisMax : (p < 0.14 ? etaAxisMin : (p < 0.58 ? Math.max(7.2, eta) : etaAxisMax));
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

        // 3. Highlight flat emerald optimal valley floor [9.0%, 12.0%]
        if (sweepMaxEta >= var95) {
          var floorEnd = Math.min(sweepMaxEta, maxLoss);
          ctx.strokeStyle = C.teal;
          ctx.lineWidth = isOptFloor ? 4.4 : 2.8;
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(mapEtaX(floorEnd), y12);
          ctx.stroke();
        }

        // 4. Stacked Total Cost Bar right at current η:
        //    Bottom GOLD bar (0 -> η) + Top RED bar (η -> η + excess = F)
        var curX = mapEtaX(clamp(eta, etaAxisMin, etaAxisMax));
        var curYEta = mapY(eta);
        var curYF = mapY(ru.F);

        if (leveeA > 0.05) {
          var colW = 14;
          ctx.save();
          ctx.globalAlpha = leveeA;

          // Gold levee segment (0 -> η)
          ctx.fillStyle = 'rgba(247,183,49,0.34)';
          ctx.fillRect(curX - colW * 0.5, curYEta, colW, Math.max(0, yZero - curYEta));
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(curX - colW * 0.5, curYEta, colW, Math.max(0, yZero - curYEta));

          // Red penalty water segment (η -> F) — identical 1:1 height to center 20x tank!
          if (ru.excess > 0.02) {
            var redTop = Math.max(topY, curYF);
            var redH = Math.max(0, curYEta - redTop);
            ctx.fillStyle = 'rgba(239,83,80,0.48)';
            ctx.fillRect(curX - colW * 0.5, redTop, colW, redH);
            ctx.strokeStyle = C.redBright;
            ctx.lineWidth = 1.4;
            ctx.strokeRect(curX - colW * 0.5, redTop, colW, redH);
          }

          ctx.restore();
        }
        ctx.restore(); // end Right clip

        // Live golden marble riding the convex bowl
        if (leveeA > 0.05) {
          var beadY = clamp(curYF, topY + 2, yZero - 2);
          drawMarble(ctx, curX, beadY, isVarLock ? 6.8 : 5.8, isOptFloor ? C.tealBright : C.gold, isVarLock ? 1.0 : 0.65);
        }

        // =====================================================================
        // 5. ACT 2 PLAIN-CHINESE CALLOUTS (ZERO cryptic F'=-2 / F'=+1!)
        // =====================================================================
        // Act 2a: Levee too low (η = 6.7%)
        if (lowTagA > 0.02) {
          ctx.save();
          ctx.globalAlpha = lowTagA;
          var lowTxt = '黄堤 ' + eta.toFixed(1) + '% + 红罚水 ' + ru.excess.toFixed(1) + '% = ' + ru.F.toFixed(1) + '%';
          drawTag(ctx, lowTxt, rightX + rightW - 2, 74, {
            size: 10, color: C.ivory, align: 'right', mono: true, weight: '700'
          });
          var netSave = Math.max(1, ru.k - 1);
          drawTag(ctx, '堤升 1%，少罚 ' + ru.k + '%，净省 ' + netSave + '%', rightX + rightW - 2, 95, {
            size: 10.5, color: C.tealBright, align: 'right', weight: '700'
          });
          drawTag(ctx, '太低! 漫堤太贵', curX + 26, Math.max(116, curYF - 12), {
            size: 9.5, color: C.redBright, align: 'left', weight: '700'
          });
          ctx.restore();
        }

        // Act 2b: Levee too high (η = 14.9%)
        if (highTagA > 0.02) {
          ctx.save();
          ctx.globalAlpha = highTagA;
          var hiTxt = '黄堤 ' + eta.toFixed(1) + '% + 红罚水 0.0% = ' + ru.F.toFixed(1) + '%';
          drawTag(ctx, hiTxt, rightX + rightW * 0.48, 74, {
            size: 10, color: C.ivory, align: 'center', mono: true, weight: '700'
          });
          drawTag(ctx, '纯白花造堤费', rightX + rightW * 0.48, 95, {
            size: 11, color: C.orange, align: 'center', weight: '700'
          });
          drawTag(ctx, '太高!', curX - 12, Math.max(118, curYF - 8), {
            size: 10, color: C.orange, align: 'right', weight: '700'
          });
          ctx.restore();
        }

        // =====================================================================
        // 6. ACT 3: VALLEY LOCK + GOLDEN HORIZONTAL "=" ALIGNMENT BEAM + FLASH
        // =====================================================================
        if (beamProg > 0.01 || lockBadgeA > 0.01) {
          // Vertical drop-line to η* = VaR_95 = 9.0%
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

          drawMathSafe(ctx, '$\\eta^*=\\text{VaR}_{95}=' + var95.toFixed(1) + '\\%$', optX, yZero + 32, {
            size: 10.5, color: C.tealBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // Glowing horizontal golden "=" alignment beam shooting from Right valley floor (optX, y12)
        // dead-level straight across to Left worst-5% bar top (bar20X, y12)!
        if (beamProg > 0.01) {
          var beamEndX = lerp(optX, bar20X, beamProg);
          ctx.save();
          // Outer golden beam aura
          ctx.strokeStyle = 'rgba(247,183,49,0.28)';
          ctx.lineWidth = 9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(beamEndX, y12);
          ctx.stroke();

          // Bright gold core
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(beamEndX, y12);
          ctx.stroke();

          // White-hot filament
          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(optX, y12);
          ctx.lineTo(beamEndX, y12);
          ctx.stroke();

          // Endpoint lock dots on both 12.0% heights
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

          // Opaque dark pill protecting right Y-axis '12%' tick so golden '=' beam never slices it
          ctx.fillStyle = 'rgba(11,15,25,0.96)';
          ctx.fillRect(rightX - 31, y12 - 7, 29, 14);
          drawTag(ctx, Math.round(cvar95) + '%', rightX - 6, y12, {
            size: 9.5,
            color: C.tealBright,
            align: 'right',
            mono: true,
            weight: '700'
          });

          // Glowing "=" emblem cleanly centered in the clear gap between Left bar 20 & Center tank (x=344)
          if (beamProg > 0.72) {
            var eqA = easeOutCubic(seg(beamProg, 0.72, 1.0));
            var eqX = (bar20X + troughX) * 0.5 + 2; // ~342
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

        // Cinematic drawImpactFlash at both endpoints when beam locks!
        if (flashProg > 0 && flashProg < 1 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, optX, y12, 34, flashProg, { color: '#f7b731', sparks: 10 });
          var hitProg = seg(flashProg, 0.25, 1.0);
          if (hitProg > 0 && hitProg < 1) {
            root.drawImpactFlash(ctx, bar20X, y12, 32, hitProg, { color: '#26a69a', sparks: 10 });
          }
        }

        // Final equivalence proof callout cleanly in the wide-open sky above the Right V-bowl
        if (lockBadgeA > 0.02) {
          ctx.save();
          ctx.globalAlpha = lockBadgeA;
          var proofCx = rightX + rightW * 0.50; // 599
          drawTag(ctx, '最低总代价 12.0% ≡ 最差 5% 真实均值', proofCx, 72, {
            size: 10.5, color: C.tealBright, align: 'center', weight: '700'
          });
          drawMathSafe(ctx, '$\\text{CVaR}_{95} = 9.0\\% + 3.0\\% = 12.0\\%$', proofCx - 8, 94, {
            size: 10.5, color: C.gold, align: 'center', baseline: 'middle', weight: 'bold'
          });
          drawTag(ctx, '✓', proofCx + 84, 94, {
            size: 12, color: C.tealBright, align: 'left', weight: '700'
          });
          ctx.restore();
        }

        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
