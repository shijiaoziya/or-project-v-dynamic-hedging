/**
 * Scene 30 (#w-cvar-laser): Rockafellar–Uryasev CVaR 激光切片与凸碗线性化
 * Canvas-Only Manim Studio Stage (zoom = 1.0, zero PPT boxes/cards):
 *   Left   : 20 sorted scenario loss bars (L_1..L_20) sliced by a glowing
 *            horizontal Rockafellar–Uryasev laser blade (η); protruding tops
 *            glow crimson as excess loss z_s = max(L_s - η, 0) and physically
 *            shear off into parabolic molten streams.
 *   Center : Open-top graduated glass collector trough accumulating the stacked
 *            excess-loss strata (1 / ((1 - β) S)) * sum(z_s).
 *   Right  : Live connected V-shaped convex bowl F_β(η) = η + excess with a
 *            vertical gold (η) + red (excess) decomposition column against the
 *            y = η identity diagonal, snapping cleanly to global minimum
 *            η* = VaR_95 = 9% (exact 5% tail = 1/20 bar) -> CVaR_95 = 12%.
 *
 * Interactive: preserves η range slider in buildControls with smooth auto-play
 *              scanning when idle.
 *
 * Registers: window.SCENE_STUDIO['w-cvar-laser']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.42)',
    gold: '#f7b731',
    goldSoft: 'rgba(247,183,49,0.22)',
    red: '#ef5350',
    redBright: '#ff7961',
    redDeep: '#b71c1c',
    teal: '#26a69a',
    tealSoft: 'rgba(38,166,154,0.62)',
    barSafe: 'rgba(100,116,139,0.48)',
    barSafeEdge: 'rgba(148,163,184,0.34)',
    cyan: '#38bdf8',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var DEFAULT_LOSSES = [-4, -3, -2, -2, -1, -1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 9, 12];
  var BETA = 0.95;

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

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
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
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]|\\text/g, ''), x, y, opts);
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

  function extractLosses(data) {
    var arr = (data && data.cvar_20_toy && Array.isArray(data.cvar_20_toy.sorted_losses_pct) && data.cvar_20_toy.sorted_losses_pct.length >= 10)
      ? data.cvar_20_toy.sorted_losses_pct.slice()
      : DEFAULT_LOSSES.slice();
    arr.sort(function (a, b) { return a - b; });
    return arr;
  }

  function evalRU(losses, eta, beta) {
    var n = losses.length;
    var denom = (1 - beta) * n; // = 1.0 for n=20, beta=0.95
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

  // Smooth auto-play laser scan trajectory across p in [0, 1]:
  //   p=0.00      -> eta = 3.5% (low blade, 5 red bars, steep left descent)
  //   p=0.18      -> eta ~ 5.8% (3 red bars pouring into trough, F' = -2)
  //   p=0.55      -> eta ~ 14.5% (high blade, k=0, right wing F'= +1 plotted)
  //   p=0.78..1.0 -> snaps & locks cleanly onto eta* = VaR_95 (9.0%)!
  function autoEtaAt(p, var95, maxLoss) {
    var etaStart = 3.5;
    var etaPeak = maxLoss + 3.0; // 15.0%
    if (p < 0.56) {
      var u1 = easeInOutCubic(seg(p, 0.0, 0.56));
      return lerp(etaStart, etaPeak, u1);
    }
    if (p < 0.78) {
      var u2 = easeInOutCubic(seg(p, 0.56, 0.78));
      return lerp(etaPeak, var95, u2);
    }
    return var95;
  }

  root.SCENE_STUDIO['w-cvar-laser'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var losses = extractLosses(data);
    var S = losses.length;
    var tailCount = Math.max(1, Math.round((1 - BETA) * S)); // 1 for S=20, beta=0.95
    var var95 = losses[S - tailCount - 1]; // 9.0
    var maxLoss = losses[S - 1];           // 12.0
    var optRU = evalRU(losses, var95, BETA);
    var cvar95 = optRU.F;                  // 12.0

    var WORLD_W = 760;
    var WORLD_H = 420;
    var KEYFRAMES = [
      { p: 0.00, cx: 380, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 380, cy: 210, zoom: 1.0 }
    ];

    var SLIDER_MIN = 2.0;
    var SLIDER_MAX = 15.0;

    var userEta = null;
    var sliderEl = null;
    var readoutEl = null;

    function syncControls(ru) {
      if (sliderEl && userEta === null) {
        sliderEl.value = clamp(ru.eta, SLIDER_MIN, SLIDER_MAX).toFixed(2);
      }
      if (readoutEl) {
        var isOpt = ru.eta >= var95 - 0.15 && ru.eta <= maxLoss + 0.15;
        var isVarLock = Math.abs(ru.eta - var95) <= 0.15;
        readoutEl.textContent =
          'η = ' + ru.eta.toFixed(1) + '% · ' +
          '超额 ' + ru.k + '/' + S + ' (' + Math.round(ru.pctAbove) + '%) · ' +
          'F(η) = ' + ru.F.toFixed(1) + '%' +
          (isVarLock ? ' ★ VaR/CVaR' : '');
        readoutEl.style.color = isOpt ? C.teal : (ru.k > tailCount ? C.redBright : C.gold);
      }
    }

    var state = root.createStudioStage(el, {
      title: 'CVaR 激光切片与 Rockafellar–Uryasev 凸碗',
      height: WORLD_H,
      duration: 11.0,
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
        lbl.textContent = '激光门槛 η';
        lbl.style.color = C.gold;
        lbl.style.fontWeight = '700';
        lbl.style.fontFamily = SANS;

        sliderEl = document.createElement('input');
        sliderEl.type = 'range';
        sliderEl.min = String(SLIDER_MIN);
        sliderEl.max = String(SLIDER_MAX);
        sliderEl.step = '0.25';
        sliderEl.value = String(var95);
        sliderEl.setAttribute('aria-label', 'Rockafellar–Uryasev 激光门槛 η');
        sliderEl.style.cssText = 'flex:1;max-width:240px;accent-color:#f7b731;cursor:pointer;';

        readoutEl = document.createElement('span');
        readoutEl.style.cssText = 'font-weight:700;min-width:265px;text-align:right;';

        bar.appendChild(lbl);
        bar.appendChild(sliderEl);
        bar.appendChild(readoutEl);
        stage.appendChild(bar);

        sliderEl.addEventListener('input', function () {
          st.paused = true;
          userEta = clamp(parseFloat(sliderEl.value), SLIDER_MIN, SLIDER_MAX);
          renderNow();
        });

        syncControls(evalRU(losses, 3.5, BETA));
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Release manual override when auto-play is running
        if (st && !st.paused && userEta !== null) {
          userEta = null;
        }

        var manual = userEta !== null;
        var eta = manual ? userEta : autoEtaAt(p, var95, maxLoss);
        var ru = evalRU(losses, eta, BETA);
        syncControls(ru);

        var isOptFloor = eta >= var95 - 0.18 && eta <= maxLoss + 0.18;
        var isVarSnap = Math.abs(eta - var95) <= 0.22;
        var snapGlow = isVarSnap ? (manual ? 1.0 : easeOutCubic(seg(p, 0.72, 0.84))) : 0;

        if (st && typeof st.setSubtitle === 'function') {
          if (isVarSnap) {
            st.setSubtitle('精确锁定谷底 $\\eta^*=\\text{VaR}_{95}=' + var95.toFixed(0) + '\\%$：恰有 $5\\%$（1/20）尾部柱穿透激光，汇入 $z_{20}=' + ru.excess.toFixed(0) + '\\%$，得 $\\text{CVaR}_{95}=' + var95.toFixed(0) + '\\%+' + ru.excess.toFixed(0) + '\\%=' + cvar95.toFixed(0) + '\\%$。');
          } else if (isOptFloor) {
            st.setSubtitle('门槛落入最优平底 $[' + var95.toFixed(0) + '\\%,' + maxLoss.toFixed(0) + '\\%]$：斜率 $1-k=0$，$\\eta$ 每增 $1\\%$ 超额槽恰减 $1\\%$，总高度恒定 $F(\\eta)=' + cvar95.toFixed(0) + '\\%$。');
          } else if (ru.k > tailCount) {
            st.setSubtitle('门槛 $\\eta=' + eta.toFixed(1) + '\\%$ 偏低：' + ru.k + ' 根红柱超额汇入集液槽（$+' + ru.excess.toFixed(1) + '\\%$），斜率 $1-k=' + ru.slope.toFixed(0) + '<0$，右侧凸碗急降。');
          } else {
            st.setSubtitle('门槛 $\\eta=' + eta.toFixed(1) + '\\%$ 过高：无柱穿透激光、超额槽归零，但底盘 $\\eta$ 线性抬升（斜率 $+1$），右侧 $F_\\beta(\\eta)$ 沿对角线上爬。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // =====================================================================
        // GEOMETRY (zoom = 1.0, zero PPT boxes/cards, full axes visible at t=0)
        // =====================================================================
        var topY = 50;
        var botY = 354;
        var plotH = botY - topY; // 304px

        // Left: 20 sorted scenario loss bars
        var leftX = 48;
        var leftW = 286;
        var lossMin = -5.0;
        var lossMax = 15.5;

        function mapLossY(val) {
          return botY - ((val - lossMin) / (lossMax - lossMin)) * plotH;
        }
        function barCenterX(idx) {
          return leftX + (idx + 0.5) * (leftW / S);
        }

        // Center: Open-top glass collector trough
        var troughX = 374;
        var troughW = 46;
        var troughTopY = 120;
        var troughBotY = botY;
        var troughH = troughBotY - troughTopY; // 234px
        var troughMaxVal = 24.0; // % scale for crisp readability of 0..24%

        function troughFillY(val) {
          return troughBotY - clamp01(val / troughMaxVal) * (troughH - 6);
        }

        // Right: Connected F_β(η) convex bowl
        var rightX = 476;
        var rightW = 262;
        var etaAxisMin = 2.0;
        var etaAxisMax = 15.5;
        var fAxisMin = 0.0;
        var fAxisMax = 28.0;

        function mapEtaX(eVal) {
          return rightX + ((eVal - etaAxisMin) / (etaAxisMax - etaAxisMin)) * rightW;
        }
        function mapFY(fVal) {
          return botY - ((fVal - fAxisMin) / (fAxisMax - fAxisMin)) * plotH;
        }

        // =====================================================================
        // 1. LEFT PANEL: 20 Sorted Loss Bars + Rockafellar–Uryasev Laser Blade
        // =====================================================================
        var yZero = mapLossY(0);
        var yEta = mapLossY(eta);
        var slotW = leftW / S;
        var barW = Math.max(6, slotW - 3.6);

        // Subtle horizontal grid & Y-axis ticks (always visible from t=0)
        ctx.save();
        var lossTicks = [-4, 0, 4, 8, 12];
        for (var lt = 0; lt < lossTicks.length; lt++) {
          var lv = lossTicks[lt];
          var ly = mapLossY(lv);
          ctx.strokeStyle = lv === 0 ? 'rgba(148,163,184,0.34)' : C.grid;
          ctx.lineWidth = lv === 0 ? 1.1 : 1;
          ctx.beginPath();
          ctx.moveTo(leftX, ly);
          ctx.lineTo(leftX + leftW, ly);
          ctx.stroke();

          drawTag(ctx, lv + '%', leftX - 7, ly, {
            size: 9.5, color: lv === 0 ? C.slate : C.muted, align: 'right', mono: true, weight: '600'
          });
        }

        // Left Y & bottom axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(leftX, topY);
        ctx.lineTo(leftX, botY);
        ctx.lineTo(leftX + leftW + 4, botY);
        ctx.stroke();
        drawArrowHead(ctx, leftX, topY + 12, leftX, topY - 2, 5.5, C.axis);
        ctx.restore();

        // Subtle 5% tail vertical zone shading behind bar 20 (rightmost 1/20 = 5%)
        var tailX0 = leftX + (S - tailCount) * slotW;
        var tailW = tailCount * slotW;
        ctx.save();
        ctx.fillStyle = isVarSnap ? 'rgba(239,83,80,0.16)' : 'rgba(239,83,80,0.08)';
        ctx.fillRect(tailX0, topY, tailW, plotH);
        ctx.strokeStyle = 'rgba(239,83,80,0.30)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(tailX0, topY);
        ctx.lineTo(tailX0, botY);
        ctx.stroke();
        ctx.restore();

        // Top header micro-tags (0-4 字 + drawMath)
        drawTag(ctx, '情景损失', leftX + 2, 24, { size: 11.5, color: C.slate, align: 'left' });
        drawMathSafe(ctx, '$L_1 \\le \\cdots \\le L_{20}$', leftX + 58, 24, {
          size: 11, color: C.text, align: 'left', baseline: 'middle'
        });
        drawTag(ctx, '5% 尾部', leftX + leftW, 38, {
          size: 9.5, color: C.redBright, align: 'right', weight: '700'
        });

        // X-axis scenario index ticks
        [1, 5, 10, 15, 20].forEach(function (idxNum) {
          var cx = barCenterX(idxNum - 1);
          drawTag(ctx, String(idxNum), cx, botY + 13, {
            size: 9.5, color: idxNum === 20 ? C.redBright : C.muted, align: 'center', mono: true, weight: '600'
          });
        });
        drawMathSafe(ctx, '$s$', leftX + leftW + 10, botY + 2, { size: 10.5, color: C.muted, align: 'left', baseline: 'middle' });

        // Draw 20 sorted bars (safe lower portion + glowing red protruding excess z_s)
        var sparkPositions = [];
        for (var i = 0; i < S; i++) {
          var val = losses[i];
          var bx = barCenterX(i) - barW * 0.5;
          var yVal = mapLossY(val);

          if (val < 0) {
            // Profit bar (extends below 0%)
            ctx.fillStyle = C.tealSoft;
            ctx.fillRect(bx, yZero, barW, Math.max(1, yVal - yZero));
          } else if (val === 0) {
            ctx.fillStyle = C.barSafeEdge;
            ctx.fillRect(bx, yZero - 1.5, barW, 3);
          } else {
            // Positive loss bar
            var baseTop = val > eta ? Math.min(yZero, yEta) : yVal;
            var baseH = Math.max(0, yZero - baseTop);
            if (baseH > 0.5) {
              ctx.fillStyle = C.barSafe;
              ctx.fillRect(bx, baseTop, barW, baseH);
              ctx.strokeStyle = C.barSafeEdge;
              ctx.lineWidth = 0.8;
              ctx.strokeRect(bx + 0.4, baseTop + 0.4, barW - 0.8, Math.max(0, baseH - 0.8));
            }

            // Protruding excess loss z_s = max(L_s - eta, 0) glowing red!
            if (val > eta + 1e-6) {
              var exTop = yVal;
              var exBot = Math.min(yZero, yEta);
              var exH = Math.max(1.5, exBot - exTop);

              ctx.save();
              ctx.shadowColor = 'rgba(239,83,80,0.75)';
              ctx.shadowBlur = 9;
              var grad = ctx.createLinearGradient(0, exTop, 0, exBot);
              grad.addColorStop(0, '#ff8a80');
              grad.addColorStop(0.35, C.red);
              grad.addColorStop(1, '#d32f2f');
              ctx.fillStyle = grad;
              ctx.fillRect(bx, exTop, barW, exH);
              ctx.restore();

              // Bright specular crown on top of protruding bar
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

        // Annotate protruding excess loss formula right over the tallest slice
        if (sparkPositions.length > 0) {
          var tallest = sparkPositions[sparkPositions.length - 1];
          drawMathSafe(ctx, '$z_s=(L_s-\\eta)^+$', tallest.cx - 8, Math.max(topY + 12, tallest.topY - 14), {
            size: 10, color: C.redBright, align: 'right', baseline: 'middle', weight: 'bold'
          });
        }

        // =====================================================================
        // 2. GLOWING HORIZONTAL ROCKAFELLAR–URYASEV LASER BLADE (η)
        // =====================================================================
        var bladeX0 = leftX - 4;
        var bladeX1 = leftX + leftW + 16;

        ctx.save();
        // Outer ambient laser aura
        ctx.strokeStyle = isVarSnap ? 'rgba(38,166,154,0.22)' : 'rgba(247,183,49,0.20)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bladeX0, yEta);
        ctx.lineTo(bladeX1, yEta);
        ctx.stroke();

        // Mid hot-gold beam
        ctx.strokeStyle = isVarSnap ? '#5eead4' : C.gold;
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(bladeX0, yEta);
        ctx.lineTo(bladeX1, yEta);
        ctx.stroke();

        // Razor-sharp white-hot core
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bladeX0, yEta);
        ctx.lineTo(bladeX1, yEta);
        ctx.stroke();

        // Sleek laser emitter nozzle on left spine
        ctx.fillStyle = isVarSnap ? C.teal : C.gold;
        ctx.beginPath();
        ctx.moveTo(bladeX0 - 8, yEta - 5);
        ctx.lineTo(bladeX0 + 3, yEta);
        ctx.lineTo(bladeX0 - 8, yEta + 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bladeX0 + 1, yEta, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Laser intersection cut sparks on every protruding bar!
        for (var sp = 0; sp < sparkPositions.length; sp++) {
          var spt = sparkPositions[sp];
          var pulse = 0.78 + 0.22 * Math.sin(t * 14 + spt.idx * 1.9);
          var sg = ctx.createRadialGradient(spt.cx, spt.cutY, 0.5, spt.cx, spt.cutY, 7.5 * pulse);
          sg.addColorStop(0, 'rgba(255,255,255,0.95)');
          sg.addColorStop(0.4, 'rgba(247,183,49,0.72)');
          sg.addColorStop(1, 'rgba(239,83,80,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(spt.cx, spt.cutY, 7.5 * pulse, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Floating η tag riding smoothly with the laser blade
        var etaTagY = yEta < topY + 26 ? yEta + 14 : yEta - 13;
        drawMathSafe(ctx, '$\\eta=' + eta.toFixed(1) + '\\%$', leftX + 8, etaTagY, {
          size: 11, color: isVarSnap ? '#5eead4' : C.gold, align: 'left', baseline: 'middle', weight: 'bold'
        });

        // Micro-tag for protruding count / 5% lock right above blade
        if (isVarSnap) {
          drawTag(ctx, '恰 5% 穿透', leftX + 130, etaTagY, {
            size: 10, color: '#5eead4', align: 'left', weight: '700'
          });
        }

        // =====================================================================
        // 3. PHYSICAL SLICE-OFF POURING STREAMS -> CENTER COLLECTOR TROUGH
        // =====================================================================
        var mouthCenterX = troughX + troughW * 0.5;
        var mouthY = troughTopY + 4;
        var liquidSurfaceY = troughFillY(ru.excess);

        // Draw curved glowing molten streams from every protruding red bar into the trough!
        if (sparkPositions.length > 0) {
          var maxStreams = sparkPositions.length;
          for (var stIdx = 0; stIdx < maxStreams; stIdx++) {
            var src = sparkPositions[stIdx];
            var srcX = src.cx;
            var srcY = (src.topY + src.cutY) * 0.5;
            var dstX = lerp(troughX + 9, troughX + troughW - 9, (stIdx + 0.5) / maxStreams);
            var dstY = Math.max(mouthY, Math.min(liquidSurfaceY, troughBotY - 8));

            var ctrlX = lerp(srcX, dstX, 0.58);
            var ctrlY = Math.min(srcY, mouthY) - 24 - Math.min(28, src.z * 2.2);

            ctx.save();
            // Soft crimson stream glow
            ctx.strokeStyle = 'rgba(239,83,80,0.28)';
            ctx.lineWidth = clamp(1.8 + src.z * 0.35, 2.0, 5.5);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(srcX, srcY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, dstX, dstY);
            ctx.stroke();

            // Crisp molten core filament
            ctx.strokeStyle = 'rgba(255,138,128,0.82)';
            ctx.lineWidth = clamp(0.9 + src.z * 0.16, 1.0, 2.4);
            ctx.beginPath();
            ctx.moveTo(srcX, srcY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, dstX, dstY);
            ctx.stroke();

            // Deterministic animated droplets traveling along each parabolic arc
            var dropCount = src.z >= 3 ? 3 : 2;
            for (var d = 0; d < dropCount; d++) {
              var u = ((t * 0.95 + stIdx * 0.23 + d / dropCount) % 1 + 1) % 1;
              var omt = 1 - u;
              var dx = omt * omt * srcX + 2 * omt * u * ctrlX + u * u * dstX;
              var dy = omt * omt * srcY + 2 * omt * u * ctrlY + u * u * dstY;
              ctx.fillStyle = '#ffebee';
              ctx.beginPath();
              ctx.arc(dx, dy, clamp(1.6 + src.z * 0.12, 1.6, 3.0), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }

        // Open-top graduated glass collector trough (NOT a PPT card!)
        drawTag(ctx, '超额集液槽', mouthCenterX, troughTopY - 14, {
          size: 10, color: C.redBright, align: 'center', weight: '700'
        });

        // Subtle glass interior tint
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.45)';
        ctx.fillRect(troughX, troughTopY, troughW, troughH);

        // Stacked glowing red excess-loss strata inside the trough (largest slice at bottom)
        if (ru.excess > 1e-6) {
          var accum = 0;
          var slicesDesc = ru.slices.slice().reverse(); // L_20 at bottom, L_19 above, ...
          for (var si = 0; si < slicesDesc.length; si++) {
            var sl = slicesDesc[si];
            var contribution = sl.z / ((1 - BETA) * S);
            var yLo = troughFillY(accum);
            var yHi = troughFillY(accum + contribution);
            var segH = yLo - yHi;
            if (segH > 0.4) {
              var sGrad = ctx.createLinearGradient(troughX, yHi, troughX + troughW, yHi);
              sGrad.addColorStop(0, '#c62828');
              sGrad.addColorStop(0.45, C.red);
              sGrad.addColorStop(1, '#ff7961');
              ctx.fillStyle = sGrad;
              ctx.fillRect(troughX + 2, yHi, troughW - 4, segH);

              // Razor divider between stacked excess slices
              ctx.strokeStyle = 'rgba(255,235,238,0.45)';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(troughX + 2, yHi);
              ctx.lineTo(troughX + troughW - 2, yHi);
              ctx.stroke();
            }
            accum += contribution;
            if (accum >= troughMaxVal) break;
          }

          // Bright liquid meniscus shimmer at top surface
          ctx.strokeStyle = '#ffcdd2';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(troughX + 2, liquidSurfaceY);
          ctx.lineTo(troughX + troughW - 2, liquidSurfaceY);
          ctx.stroke();
        }

        // Open-top U-shaped glass vessel walls + flared lip
        ctx.strokeStyle = 'rgba(148,163,184,0.62)';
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

        // Graduated scale ticks on trough wall
        ctx.strokeStyle = 'rgba(148,163,184,0.36)';
        ctx.lineWidth = 1;
        [6, 12, 18].forEach(function (tv) {
          var ty = troughFillY(tv);
          ctx.beginPath();
          ctx.moveTo(troughX, ty);
          ctx.lineTo(troughX + 6, ty);
          ctx.stroke();
        });
        ctx.restore();

        // Live numeric readout of collected excess directly above liquid surface (or overflow)
        var excText = '+' + ru.excess.toFixed(1) + '%';
        var excLabelY = ru.excess > troughMaxVal * 0.88 ? troughTopY + 15 : Math.max(troughTopY + 14, liquidSurfaceY - 11);
        drawTag(ctx, excText, mouthCenterX, excLabelY, {
          size: 10.5,
          color: ru.excess > 0.01 ? '#ffcdd2' : C.muted,
          align: 'center',
          mono: true,
          weight: '700'
        });

        // Formula cleanly below trough base
        drawMathSafe(ctx, '$\\frac{1}{1-\\beta}\\frac{1}{S}\\sum z_s$', mouthCenterX, botY + 26, {
          size: 9.5, color: C.redBright, align: 'center', baseline: 'middle'
        });

        // Subtle arrow bridging collector trough -> Right F_β(η) bowl
        ctx.save();
        ctx.strokeStyle = 'rgba(239,83,80,0.45)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        var bridgeY = clamp(liquidSurfaceY, topY + 24, botY - 24);
        ctx.beginPath();
        ctx.moveTo(troughX + troughW + 4, bridgeY);
        ctx.lineTo(rightX - 24, bridgeY);
        ctx.stroke();
        ctx.setLineDash([]);
        drawArrowHead(ctx, troughX + troughW + 4, bridgeY, rightX - 22, bridgeY, 5, 'rgba(239,83,80,0.65)');
        ctx.restore();

        // =====================================================================
        // 4. RIGHT PANEL: Live Connected F_β(η) V-Shaped Convex Bowl
        // =====================================================================
        // Grid & always-visible axes
        ctx.save();
        var fTicks = [0, 6, 12, 18, 24];
        for (var ft = 0; ft < fTicks.length; ft++) {
          var fv = fTicks[ft];
          var fy = mapFY(fv);
          ctx.strokeStyle = fv === 0 ? C.axis : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(rightX, fy);
          ctx.lineTo(rightX + rightW, fy);
          ctx.stroke();

          drawTag(ctx, fv + '%', rightX - 6, fy, {
            size: 9.5, color: fv === Math.round(cvar95) ? C.teal : C.muted, align: 'right', mono: true, weight: '600'
          });
        }

        var etaTicks = [3, 6, 9, 12, 15];
        for (var et = 0; et < etaTicks.length; et++) {
          var ev = etaTicks[et];
          var ex = mapEtaX(ev);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ex, topY);
          ctx.lineTo(ex, botY);
          ctx.stroke();

          drawTag(ctx, ev + '%', ex, botY + 13, {
            size: 9.5,
            color: ev === Math.round(var95) ? C.teal : C.muted,
            align: 'center',
            mono: true,
            weight: ev === Math.round(var95) ? '700' : '600'
          });
        }

        // Right panel axes spines
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rightX, topY);
        ctx.lineTo(rightX, botY);
        ctx.lineTo(rightX + rightW + 4, botY);
        ctx.stroke();
        drawArrowHead(ctx, rightX, topY + 12, rightX, topY - 2, 5.5, C.axis);
        drawArrowHead(ctx, rightX + rightW - 6, botY, rightX + rightW + 6, botY, 5.5, C.axis);
        ctx.restore();

        // Right panel top equation & X-axis symbol
        drawMathSafe(ctx, '$F_\\beta(\\eta)=\\eta+\\frac{1}{(1-\\beta)S}\\sum z_s$', rightX + rightW * 0.5, 24, {
          size: 11, color: C.gold, align: 'center', baseline: 'middle', weight: 'bold'
        });
        drawMathSafe(ctx, '$\\eta$', rightX + rightW + 10, botY + 2, {
          size: 11, color: C.gold, align: 'left', baseline: 'middle'
        });

        // Faint dashed diagonal y = η (shows base height η directly!)
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(247,183,49,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mapEtaX(etaAxisMin), mapFY(etaAxisMin));
        ctx.lineTo(mapEtaX(etaAxisMax), mapFY(etaAxisMax));
        ctx.stroke();
        ctx.setLineDash([]);
        drawMathSafe(ctx, '$y=\\eta$', mapEtaX(14.0), mapFY(12.2), {
          size: 9.5, color: 'rgba(247,183,49,0.55)', align: 'center', baseline: 'middle'
        });
        ctx.restore();

        // Clip inside right plot area for the bowl curve so extreme low η stays clean
        ctx.save();
        ctx.beginPath();
        ctx.rect(rightX, topY - 4, rightW + 2, plotH + 6);
        ctx.clip();

        // 1. Subtle ghost silhouette of full F_β(η) convex bowl (visible from t=0)
        var stepE = 0.1;
        ctx.strokeStyle = 'rgba(247,183,49,0.20)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        var started = false;
        for (var eG = etaAxisMin; eG <= etaAxisMax + 1e-6; eG += stepE) {
          var fG = evalRU(losses, eG, BETA).F;
          var gx = mapEtaX(eG);
          var gy = mapFY(fG);
          if (!started) { ctx.moveTo(gx, gy); started = true; }
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();

        // 2. Dynamically plotted bright convex bowl up to high-water sweep (or full in manual mode)
        var maxSweptEta = manual ? etaAxisMax : (p < 0.56 ? eta : etaAxisMax);
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = 'rgba(247,183,49,0.45)';
        ctx.shadowBlur = 7;
        ctx.beginPath();
        started = false;
        for (var eA = etaAxisMin; eA <= maxSweptEta + 1e-6; eA += stepE) {
          var fA = evalRU(losses, eA, BETA).F;
          var ax = mapEtaX(eA);
          var ay = mapFY(fA);
          if (!started) { ctx.moveTo(ax, ay); started = true; }
          else ctx.lineTo(ax, ay);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 3. Highlight the exact flat optimal valley floor [VaR_95, maxLoss] = [9%, 12%]
        if (maxSweptEta >= var95) {
          var floorEnd = Math.min(maxSweptEta, maxLoss);
          ctx.strokeStyle = C.teal;
          ctx.lineWidth = isOptFloor ? 4.2 : 2.8;
          ctx.beginPath();
          ctx.moveTo(mapEtaX(var95), mapFY(cvar95));
          ctx.lineTo(mapEtaX(floorEnd), mapFY(cvar95));
          ctx.stroke();
        }

        // 4. Live vertical decomposition column at current η:
        //    [0 -> η] in GOLD (laser base η) + [η -> F(η)] in RED (collected excess!)
        var curX = mapEtaX(clamp(eta, etaAxisMin, etaAxisMax));
        var curYBase = mapFY(0);
        var curYEta = mapFY(clamp(eta, fAxisMin, fAxisMax));
        var curYF = mapFY(clamp(ru.F, fAxisMin, fAxisMax));

        // Gold base pillar (0 -> η)
        ctx.strokeStyle = 'rgba(247,183,49,0.72)';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(curX, curYBase);
        ctx.lineTo(curX, curYEta);
        ctx.stroke();

        // Red excess pillar (η -> F(η)) directly matching the collector trough!
        if (ru.excess > 0.02) {
          ctx.strokeStyle = C.red;
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(curX, curYEta);
          ctx.lineTo(curX, curYF);
          ctx.stroke();
        }

        // Live tangent slope vector at (η, F(η)) proving F'(η) = 1 - k/(1-β)S
        if (ru.F <= fAxisMax - 0.5) {
          var dEta = 1.35;
          var sX1 = mapEtaX(eta - dEta);
          var sY1 = mapFY(ru.F - ru.slope * dEta);
          var sX2 = mapEtaX(eta + dEta);
          var sY2 = mapFY(ru.F + ru.slope * dEta);
          ctx.strokeStyle = isOptFloor ? C.teal : 'rgba(248,250,252,0.68)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(sX1, sY1);
          ctx.lineTo(sX2, sY2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore(); // end clip

        // Optimal crosshairs & VaR_95 / CVaR_95 anchors when floor is visible or locked
        var optX = mapEtaX(var95);
        var optY = mapFY(cvar95);
        if (maxSweptEta >= var95 - 0.05 || isVarSnap) {
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = isOptFloor ? 'rgba(38,166,154,0.78)' : 'rgba(38,166,154,0.35)';
          ctx.lineWidth = 1.2;
          // Horizontal CVaR_95 line
          ctx.beginPath();
          ctx.moveTo(rightX, optY);
          ctx.lineTo(optX, optY);
          ctx.stroke();
          // Vertical VaR_95 drop line
          ctx.beginPath();
          ctx.moveTo(optX, optY);
          ctx.lineTo(optX, botY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Lock pulse ring at exact global minimum (η* = VaR_95 = 9%, CVaR_95 = 12%)
          if (snapGlow > 0.02) {
            var ringR = 9 + 4 * Math.sin(t * 4.5);
            ctx.strokeStyle = C.teal;
            ctx.globalAlpha = snapGlow * 0.85;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(optX, optY, ringR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }

          // Clean non-overlapping VaR_95 & CVaR_95 math labels (centered in open V-bowl interior)
          var lblAlpha = isOptFloor ? 1.0 : 0.62;
          var cvarStr = (Math.abs(cvar95 - Math.round(cvar95)) < 1e-6) ? String(Math.round(cvar95)) : cvar95.toFixed(1);
          ctx.globalAlpha = lblAlpha;
          drawMathSafe(ctx, '$\\eta^*=\\text{VaR}_{95}$', optX, botY + 29, {
            size: 10, color: C.teal, align: 'center', baseline: 'middle', weight: 'bold'
          });
          drawMathSafe(ctx, '$\\text{CVaR}_{95}=' + cvarStr + '\\%$', (optX + mapEtaX(maxLoss)) * 0.5, optY - 26, {
            size: 10.5, color: C.teal, align: 'center', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // Live bead at (η, F_β(η))
        var beadY = mapFY(clamp(ru.F, fAxisMin, fAxisMax));
        ctx.save();
        ctx.shadowColor = isOptFloor ? 'rgba(38,166,154,0.85)' : 'rgba(247,183,49,0.85)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = isOptFloor ? C.teal : C.gold;
        ctx.beginPath();
        ctx.arc(curX, beadY, isVarSnap ? 6.2 : 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(curX, beadY, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Compact live slope & value micro-readout positioned cleanly in upper-right clear zone
        var slopeStr = ru.slope === 0 ? '0' : (ru.slope > 0 ? '+' + ru.slope.toFixed(0) : ru.slope.toFixed(0));
        drawMathSafe(ctx, '$F\'=' + slopeStr + '$', rightX + rightW - 4, topY + 12, {
          size: 10.5,
          color: isOptFloor ? C.teal : (ru.slope < 0 ? C.redBright : C.gold),
          align: 'right',
          baseline: 'middle',
          weight: 'bold'
        });
        drawMathSafe(ctx, '$F=' + ru.F.toFixed(1) + '\\%$', rightX + rightW - 4, topY + 29, {
          size: 10.5,
          color: C.text,
          align: 'right',
          baseline: 'middle',
          weight: 'bold'
        });

        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
