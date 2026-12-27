/**
 * Scene 32 (#w-margin-l1-poly): 换手不对倒 — u± 线性化拆解与命题 2 几何证明
 * 3-Act Single-Focal-Point 3Blue1Brown Showpiece (duration = 16.0, zoom = 1.0, ZERO PPT boxes)
 *
 * Strictly teaches docs/study_guide.md §3.2 Item 2 using exact textbook futures rebalancing:
 *   x_{t-1}^{eff} = -0.20  -->  x_t = -0.35  (net Δx = -0.15)
 *   Shared visual grammar with #34 (s31):
 *     Gold dot = x_{t-1}^{eff}, Cyan dot = x_t, Green right = u^+ >= 0 (buy), Red left = u^- >= 0 (sell)
 *
 * Act 1 (p = 0.00..0.28) — |Δx| V-Kink Bounces Off LP Straightedge -> Unzips into u^+, u^- Ratchets:
 *   Picks up gold anchor x_{t-1}^{eff} = -0.20 handed off from #34 on horizontal x_fut rail.
 *   Rigid LP linear straightedge strikes the sharp |Δx| apex at 0 and rebounds (尖角非线性 ✕),
 *   then unzips into green one-way buy ratchet u^+ >= 0 and red one-way sell ratchet u^- >= 0,
 *   locking pure linear equation x_t = x_{t-1}^{eff} + u^+ - u^-.
 *
 * Act 2 (p = 0.28..0.64) — Wash-Trade Counterexample vs Simultaneous Golden Caliper Pinch:
 *   Steel lock-pin bolts destination x_t = -0.35. First builds wash-trade path (-0.20 -> -0.15 -> -0.35):
 *   u^+ = 0.05 right, u^- = 0.20 left, double-treaded [-0.20, -0.15] crimson hatched waste ribbons,
 *   pushing right fee piston to 0.25 (多交 2δ = 0.10 ✕). Then golden calipers pinch δ = 0.05 off BOTH
 *   u^+ and u^- simultaneously: steel pin -0.35 stays 100% motionless while fee piston drops 0.25 -> 0.15 (立省 2αcδ ✓).
 *
 * Act 3 (p = 0.64..1.00) — (u^+, u^-) Quadrant 45° Ramp & Descending Press-Beam Proving Proposition 2:
 *   window.tweenTransform docks 1D rail top-left (<= 28% width, alpha = 0.22). Main stage opens
 *   equal-scale (u^+, u^-) quadrant: 45° equal-net-change rail u^+ - u^- = -0.15 carries wash-trade
 *   marble (0.05, 0.20); descending -45° golden press-beam min(u^+ + u^-) pushes marble down the rail
 *   until it clanks into solid red u^- wall at (0, 0.15) with guarded Impact FX, locking u^+ · u^- = 0 (绝无对倒 ✓).
 *
 * Registers: window.SCENE_STUDIO['w-margin-l1-poly']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',       // Gold: x_{t-1}^{eff}, calipers, press-beam
    spotSoft: 'rgba(247,183,49,0.22)',
    fut: '#38bdf8',        // Cyan: target x_t, 45° equal-net-change rail
    buy: '#22c55e',        // Green: u^+ >= 0 (buy right)
    buySoft: 'rgba(34,197,94,0.20)',
    sell: '#ef5350',       // Red: u^- >= 0 (sell left)
    sellSoft: 'rgba(239,83,80,0.22)',
    steel: '#94a3b8',      // Rigid LP straightedge & steel lock-pin
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.46)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 440;

  // Exact textbook §3.2 Item 2 numbers (docs/study_guide.md L668-680)
  var X_PREV = -0.20;
  var X_TARGET = -0.35;
  var NET_DX = -0.15;         // X_TARGET - X_PREV
  var NET_SELL = 0.15;        // |NET_DX|
  var WASH_DELTA = 0.05;      // default wash-trade excess δ

  // 1D rail domain & stage rectangles for smooth tweenTransform docking
  var RAIL_ACT1_RECT = { x: 76, y: 294, w: 568, h: 98 };
  var RAIL_ACT2_RECT = { x: 52, y: 122, w: 432, h: 204 };
  var RAIL_DOCK_RECT = { x: 16, y: 42,  w: 174, h: 86 }; // 24.2% <= 28% width

  // Act 3 equal-scale (u^+, u^-) first quadrant (center-right focal stage)
  var Q3 = {
    ox: 280, oy: 368,
    scale: 880,
    uMax: 0.34, vMax: 0.32
  };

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

  function mapQU(uPlus) { return Q3.ox + uPlus * Q3.scale; }
  function mapQV(uMinus) { return Q3.oy - uMinus * Q3.scale; }

  function computeTweenRect(ctx, progress, fromRect, toRect) {
    if (typeof root.tweenTransform === 'function') {
      return root.tweenTransform(ctx, progress, fromRect, toRect);
    }
    var e = easeInOutCubic(clamp01(progress));
    return {
      x: lerp(fromRect.x, toRect.x, e),
      y: lerp(fromRect.y, toRect.y, e),
      w: lerp(fromRect.w, toRect.w, e),
      h: lerp(fromRect.h, toRect.h, e)
    };
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.halo) {
      ctx.lineWidth = o.haloWidth || 3.5;
      ctx.strokeStyle = C.bg;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = o.color || C.text;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var drawOpts = {
      size: o.size || 11.5,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    };
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, drawOpts);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, drawOpts);
    }
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    if (dx * dx + dy * dy < 1e-4) return;
    var ang = Math.atan2(dy, dx);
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

  function drawVectorArrow(ctx, x1, y1, x2, y2, color, lw, headSize, dashed) {
    var dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist < 2) return;
    var hs = Math.min(headSize || 7.5, dist * 0.45);
    var ux = (x2 - x1) / dist;
    var uy = (y2 - y1) / dist;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.6;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash(dashed);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * (hs * 0.65), y2 - uy * (hs * 0.65));
    ctx.stroke();
    ctx.setLineDash([]);
    drawArrowHead(ctx, x1, y1, x2, y2, hs, color);
    ctx.restore();
  }

  function safeImpactFlash(ctx, x, y, radius, progress, opts) {
    if (typeof root.drawImpactFlash === 'function' && typeof ctx.createRadialGradient === 'function') {
      root.drawImpactFlash(ctx, x, y, radius, progress, opts);
    }
  }

  // Draw one-way ratcheted arrow (tiny sawtooth notches along shaft showing >= 0 non-negativity)
  function drawRatchetArrow(ctx, x1, y1, x2, y2, color, lw, headSize) {
    var dx = x2 - x1;
    var dist = Math.abs(dx);
    if (dist < 3) return;
    var dir = dx > 0 ? 1 : -1;
    drawVectorArrow(ctx, x1, y1, x2, y2, color, lw, headSize);

    // Subtle directional ratchet teeth along the shaft
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha *= 0.72;
    ctx.lineWidth = 1.25;
    var teeth = Math.min(5, Math.floor((dist - headSize - 8) / 14));
    for (var i = 1; i <= teeth; i++) {
      var tx = x1 + dir * (i * 14);
      ctx.beginPath();
      ctx.moveTo(tx - dir * 4, y1 - 4.5);
      ctx.lineTo(tx, y1);
      ctx.lineTo(tx - dir * 4, y1 + 4.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw steel lock-pin anchored at x_t = -0.35 (bolted motionless during caliper pinch)
  function drawSteelLockPin(ctx, x, yRail, yTop, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    // Vertical steel bolt rod
    ctx.strokeStyle = 'rgba(148,163,184,0.55)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x, yTop);
    ctx.lineTo(x, yRail);
    ctx.stroke();

    // Metallic bolt head at top
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = C.fut;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 8, yTop - 6);
    ctx.lineTo(x + 8, yTop - 6);
    ctx.lineTo(x + 8, yTop + 2);
    ctx.lineTo(x, yTop + 6);
    ctx.lineTo(x - 8, yTop + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cyan target ring on rail
    ctx.fillStyle = 'rgba(56,189,248,0.24)';
    ctx.beginPath(); ctx.arc(x, yRail, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.fut;
    ctx.strokeStyle = C.ivory;
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.arc(x, yRail, 5.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Draw diagonal crimson hatched waste zone over double-treaded [-0.20, -0.20 + delta]
  function drawWasteRibbon(ctx, xLeft, xRight, yTop, yBot, alpha) {
    var w = xRight - xLeft;
    if (w < 2 || alpha <= 0.01) return;
    var h = yBot - yTop;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = 'rgba(239,83,80,0.16)';
    ctx.fillRect(xLeft, yTop, w, h);

    ctx.beginPath();
    ctx.rect(xLeft, yTop, w, h);
    ctx.clip();
    ctx.strokeStyle = 'rgba(239,83,80,0.48)';
    ctx.lineWidth = 1.2;
    for (var d = xLeft - h; d < xRight + h; d += 9) {
      ctx.beginPath();
      ctx.moveTo(d, yBot);
      ctx.lineTo(d + h, yTop);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= alpha * 0.8;
    ctx.strokeStyle = 'rgba(239,83,80,0.62)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(xLeft, yTop, w, h);
    ctx.restore();
  }

  // Draw golden caliper jaws pinching off delta from both u^+ and u^-
  function drawGoldenCalipers(ctx, xLeft, xRight, yTop, yBot, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = C.spot;
    ctx.fillStyle = C.spot;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var midY = (yTop + yBot) * 0.5;
    // Left jaw anchored at x = -0.20
    ctx.beginPath();
    ctx.moveTo(xLeft - 5, yTop - 8);
    ctx.lineTo(xLeft, yTop - 8);
    ctx.lineTo(xLeft, yBot + 8);
    ctx.lineTo(xLeft - 5, yBot + 8);
    ctx.stroke();

    // Right jaw sliding inward from -0.15 toward -0.20
    ctx.beginPath();
    ctx.moveTo(xRight + 5, yTop - 8);
    ctx.lineTo(xRight, yTop - 8);
    ctx.lineTo(xRight, yBot + 8);
    ctx.lineTo(xRight + 5, yBot + 8);
    ctx.stroke();

    // Pinching arrow pressing right jaw inward
    if (xRight - xLeft > 4) {
      drawVectorArrow(ctx, xRight + 22, midY, xRight + 3, midY, C.spot, 2.0, 5.5);
    }
    ctx.restore();
  }

  // Declarative spoken subtitles aligned 1-to-1 with the 3-act choreography
  var SUBTITLES = [
    { p0: 0.000, p1: 0.140, text: '接过上一幕的昨日底仓 $-0.20$，如果今天要加空到 $-0.35$，净变动是 $-0.15$。但换手成本里的绝对值 $|\\Delta x|$ 在零点存在尖锐折角，线性规划无法直接处理。' },
    { p0: 0.140, p1: 0.280, text: '解法很干脆：把双向调仓拆成两个非负单向变量——买入量 $u_t^+ \\ge 0$ 与卖出量 $u_t^- \\ge 0$，写成纯线性等式 $x_t = x_{t-1}^{\\text{eff}} + u_t^+ - u_t^-$，总换手就是 $u_t^+ + u_t^-$。' },
    { p0: 0.280, p1: 0.420, text: '但拆分后会不会出现同一天又买又卖的对倒？看这个反例：先买 $u_t^+=0.05$ 到 $-0.15$，再卖 $u_t^-=0.20$ 到 $-0.35$，终点没变，总换手却飙到 $0.25$，白白多出 $0.10$ 的往返重叠。' },
    { p0: 0.420, p1: 0.640, text: '目标函数里的换手惩罚写成 $\\alpha c (u_t^+ + u_t^-)$，其中 $\\alpha = 10$ 是换手成本惩罚权重，$c$ 是单边交易费率。只要把 $u_t^+$ 和 $u_t^-$ 同时减去多余的 $0.05$，终点 $-0.35$ 纹丝不动，目标成本却立刻省下 $2\\alpha c \\times 0.05$。' },
    { p0: 0.640, p1: 0.860, text: '放到 $(u_t^+, u_t^-)$ 第一象限里更直观：所有能到达 $-0.35$ 的方案都落在 $45^\\circ$ 斜线 $u_t^+ - u_t^- = -0.15$ 上，而最小化成本 $\\min(u_t^+ + u_t^-)$ 相当于把金色等值线不断向左下方压低。' },
    { p0: 0.860, p1: 1.010, text: '可行点最终死死撞停在纵轴 $(0, 0.15)$ 上，严格满足互补条件 $u_t^+ \\cdot u_t^- = 0$。也就是说，只要费率与惩罚权重为正，线性规划的最优解天生杜绝左手倒右手的对倒。' }
  ];

  root.SCENE_STUDIO['w-margin-l1-poly'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: WORLD_W * 0.5, cy: WORLD_H * 0.5, zoom: 1.0 },
      { p: 1.00, cx: WORLD_W * 0.5, cy: WORLD_H * 0.5, zoom: 1.0 }
    ];

    // Interactive wash-trade excess δ slider (null = follow 3-act choreography)
    var userDelta = null;
    var deltaSliderEl = null;
    var readoutEl = null;

    function syncControls(deltaVal) {
      var uP = deltaVal;
      var uM = NET_SELL + deltaVal;
      var tot = uP + uM;
      if (deltaSliderEl && userDelta === null) {
        deltaSliderEl.value = deltaVal.toFixed(2);
      }
      if (readoutEl) {
        readoutEl.textContent =
          'δ=' + deltaVal.toFixed(2) +
          ' | u⁺=' + uP.toFixed(2) +
          ' u⁻=' + uM.toFixed(2) +
          ' | 换手=' + tot.toFixed(2);
      }
    }

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: 16.0,
      subtitles: SUBTITLES,
      buildControls: function (stage, st, renderNow) {
        if (typeof document === 'undefined' || !stage || typeof stage.appendChild !== 'function') return;
        var bar = document.createElement('div');
        bar.style.cssText = [
          'display:flex',
          'align-items:center',
          'gap:10px',
          'padding:6px 14px',
          'background:rgba(15,23,42,0.88)',
          'border-top:1px solid rgba(148,163,184,0.16)',
          'font-family:' + MONO,
          'font-size:11.5px',
          'color:' + C.text
        ].join(';');

        var lbl = document.createElement('span');
        lbl.textContent = '对倒余量 δ';
        lbl.style.cssText = 'color:' + C.slate + ';font-weight:600;font-family:' + SANS + ';white-space:nowrap;';

        deltaSliderEl = document.createElement('input');
        deltaSliderEl.type = 'range';
        deltaSliderEl.min = '0.00';
        deltaSliderEl.max = '0.10';
        deltaSliderEl.step = '0.01';
        deltaSliderEl.value = '0.05';
        deltaSliderEl.setAttribute('aria-label', '对倒余量 delta');
        deltaSliderEl.style.cssText = 'flex:1;max-width:170px;accent-color:#f7b731;cursor:pointer;';

        readoutEl = document.createElement('span');
        readoutEl.style.cssText = 'font-weight:700;color:' + C.spot + ';margin-left:auto;white-space:nowrap;';

        bar.appendChild(lbl);
        bar.appendChild(deltaSliderEl);
        bar.appendChild(readoutEl);
        stage.appendChild(bar);

        if (typeof deltaSliderEl.addEventListener === 'function') {
          deltaSliderEl.addEventListener('input', function () {
            st.paused = true;
            userDelta = clamp(parseFloat(deltaSliderEl.value) || 0, 0, 0.10);
            // Snap into Act 2/3 interactive inspection window if currently in Act 1
            if (st.t < st.duration * 0.32) {
              st.t = st.duration * 0.45;
            }
            renderNow();
          });
        }
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && !st.paused && userDelta !== null) {
          userDelta = null;
        }

        // =====================================================================
        // 3-ACT TIMING & MOTION CURVES (duration = 16.0s)
        // =====================================================================
        // Act 1 (0.00..0.28): V-kink hits LP straightedge (0.02..0.13) -> unzips into u^+, u^- (0.13..0.26)
        var pAct1Fade = 1 - easeInOutCubic(seg(p, 0.25, 0.30));
        var pWallDrop = easeOutCubic(seg(p, 0.02, 0.08));
        var pWallBounce = easeOutCubic(seg(p, 0.08, 0.14));
        var pKinkFlash = seg(p, 0.075, 0.14);
        var pUnzip = easeInOutCubic(seg(p, 0.13, 0.23));

        // Act 2 (0.28..0.64): Wash-trade built (0.28..0.36) -> Golden calipers pinch δ: 0.05 -> 0 (0.42..0.54)
        var pAct2Alpha = easeOutCubic(seg(p, 0.27, 0.32)) * (1 - easeInOutCubic(seg(p, 0.63, 0.69)));
        var pWashGrow = easeOutCubic(seg(p, 0.28, 0.35));
        var pCalipersIn = easeOutCubic(seg(p, 0.39, 0.44));
        var pPinch = easeInOutCubic(seg(p, 0.43, 0.54));
        var pPinchFlash = seg(p, 0.52, 0.60);

        // Act 3 (0.64..1.00): Dock 1D rail top-left (0.64..0.72), press-beam slides marble (0.74..0.88) -> clanks wall!
        var pDock = seg(p, 0.64, 0.72);
        var pAct3Alpha = easeOutCubic(seg(p, 0.68, 0.74));
        var pSlide3 = easeInOutCubic(seg(p, 0.74, 0.88));
        var pClankFlash = seg(p, 0.86, 0.96);

        // Subtle guarded Impact Shake impulses
        var bounceShake = (p >= 0.075 && p <= 0.115) ? Math.sin(seg(p, 0.075, 0.115) * Math.PI) * 0.55 : 0;
        var clankShake = (userDelta === null && p >= 0.87 && p <= 0.92) ? Math.sin(seg(p, 0.87, 0.92) * Math.PI) * 0.68 : 0;
        var shakeImpulse = Math.max(bounceShake, clankShake);

        // Live wash-trade delta for Act 2 & Act 3
        var liveDeltaAct2 = userDelta !== null ? userDelta : WASH_DELTA * (1 - pPinch);
        var liveDeltaAct3 = userDelta !== null ? userDelta : WASH_DELTA * (1 - pSlide3);
        var activeDelta = p >= 0.64 ? liveDeltaAct3 : (p >= 0.28 ? liveDeltaAct2 : WASH_DELTA);

        syncControls(activeDelta);

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        var shake = null;
        if (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function') {
          shake = root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 3.4, freq: 44 });
        }

        // =====================================================================
        // ACT 1 (0.00..0.28): |Δx| V-KINK BOUNCES OFF LP STRAIGHTEDGE -> UNZIPS
        // =====================================================================
        if (pAct1Fade > 0.01) {
          ctx.save();
          ctx.globalAlpha = pAct1Fade;

          var vx0 = 360;
          var vy0 = 214;
          var vHalfW = 148;
          var vHeight = 128;
          var unzipGap = 42 * pUnzip; // left & right rays split apart horizontally when unzipping

          // Top clean formula: transitions from |Δx| kink problem -> linear u^+ - u^- equation
          if (pUnzip < 0.35) {
            ctx.save();
            ctx.globalAlpha = pAct1Fade * (1 - seg(pUnzip, 0.10, 0.35));
            drawMathSafe(ctx, '$|\\Delta x| = |x_t - x_{t-1}^{\\text{eff}}|$', 360, 30, {
              size: 13.5, color: C.spot, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }
          if (pUnzip > 0.20) {
            ctx.save();
            ctx.globalAlpha = pAct1Fade * seg(pUnzip, 0.20, 0.65);
            drawMathSafe(ctx, '$x_t = x_{t-1}^{\\text{eff}} + u^+ - u^- \\quad (u^+,\\,u^- \\ge 0)$', 360, 30, {
              size: 13, color: C.text, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          // Open V-kink axes
          ctx.save();
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(vx0 - vHalfW - 14, vy0); ctx.lineTo(vx0 + vHalfW + 18, vy0);
          ctx.moveTo(vx0, vy0 + 6); ctx.lineTo(vx0, vy0 - vHeight - 16);
          ctx.stroke();
          drawArrowHead(ctx, vx0 - vHalfW, vy0, vx0 + vHalfW + 18, vy0, 6, 'rgba(148,163,184,0.65)');
          drawArrowHead(ctx, vx0, vy0, vx0, vy0 - vHeight - 16, 6, 'rgba(148,163,184,0.65)');
          drawMathSafe(ctx, '$\\Delta x$', vx0 + vHalfW + 24, vy0, { size: 11, color: C.slate, align: 'left' });
          drawMathSafe(ctx, '$0$', vx0, vy0 + 14, { size: 10, color: C.muted, align: 'center' });
          ctx.restore();

          // Left V-ray (red u^-) & Right V-ray (green u^+) — physically unzip apart!
          var leftApexX = vx0 - unzipGap;
          var rightApexX = vx0 + unzipGap;

          ctx.save();
          ctx.lineWidth = 3.0;
          ctx.lineCap = 'round';
          // Left sell ray
          ctx.strokeStyle = C.sell;
          ctx.beginPath();
          ctx.moveTo(leftApexX, vy0);
          ctx.lineTo(leftApexX - vHalfW * 0.78, vy0 - vHeight * 0.86);
          ctx.stroke();
          // Right buy ray
          ctx.strokeStyle = C.buy;
          ctx.beginPath();
          ctx.moveTo(rightApexX, vy0);
          ctx.lineTo(rightApexX + vHalfW * 0.78, vy0 - vHeight * 0.86);
          ctx.stroke();
          ctx.restore();

          // Sharp apex spark before unzip
          if (pUnzip < 0.75) {
            ctx.save();
            ctx.globalAlpha = pAct1Fade * (1 - seg(pUnzip, 0.25, 0.75));
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(vx0, vy0, 5.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }

          // Rigid LP linear straightedge descending & bouncing off the sharp 0 apex!
          var wallAlpha = (1 - seg(pUnzip, 0.05, 0.45));
          if (wallAlpha > 0.02) {
            var yWall = lerp(vy0 - 82, vy0 - 6, pWallDrop) - 34 * pWallBounce;
            ctx.save();
            ctx.globalAlpha = pAct1Fade * wallAlpha;
            ctx.strokeStyle = C.steel;
            ctx.lineWidth = 4.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(vx0 - 94, yWall);
            ctx.lineTo(vx0 + 94, yWall);
            ctx.stroke();
            // Ruler graduations along straightedge
            ctx.strokeStyle = 'rgba(226,232,240,0.6)';
            ctx.lineWidth = 1.2;
            for (var tk = -4; tk <= 4; tk++) {
              var tx = vx0 + tk * 20;
              ctx.beginPath(); ctx.moveTo(tx, yWall); ctx.lineTo(tx, yWall - (tk % 2 === 0 ? 7 : 4)); ctx.stroke();
            }
            drawTag(ctx, 'LP 线性直尺', vx0, yWall - 17, { size: 10.5, color: C.steel, align: 'center', halo: true });
            if (pWallBounce > 0.15) {
              drawTag(ctx, '尖角非线性 ✕', vx0 + 114, yWall + 2, { size: 10.5, color: C.sell, align: 'left', halo: true });
            }
            ctx.restore();
          }

          if (pKinkFlash > 0.01 && pKinkFlash < 0.99) {
            safeImpactFlash(ctx, vx0, vy0, 34, pKinkFlash, { color: '#ef5350', sparks: 8 });
          }

          // Unzipped dual linear branch labels & energy drops down to the 1D rail
          if (pUnzip > 0.25) {
            var uzA = seg(pUnzip, 0.25, 0.70);
            ctx.save();
            ctx.globalAlpha = pAct1Fade * uzA;
            drawMathSafe(ctx, '$u^- \\ge 0$', leftApexX - 58, vy0 - 116, {
              size: 11.5, color: C.sell, align: 'right'
            });
            drawTag(ctx, '左卖', leftApexX - 44, vy0 - 94, {
              size: 10, color: C.sell, align: 'right'
            });
            drawMathSafe(ctx, '$u^+ \\ge 0$', rightApexX + 58, vy0 - 116, {
              size: 11.5, color: C.buy, align: 'left'
            });
            drawTag(ctx, '右买', rightApexX + 44, vy0 - 94, {
              size: 10, color: C.buy, align: 'left'
            });

            // Subtle vertical arrows bridging unzipped rays to the 1D rail below
            ctx.strokeStyle = 'rgba(239,83,80,0.45)';
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(leftApexX, vy0 + 8); ctx.lineTo(290, 298); ctx.stroke();
            ctx.strokeStyle = 'rgba(34,197,94,0.45)';
            ctx.beginPath(); ctx.moveTo(rightApexX, vy0 + 8); ctx.lineTo(430, 298); ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // SHARED 1D FUTURES RAIL ([-0.45, 0.00]) — ACT 1 -> ACT 2 -> DOCKED ACT 3
        // =====================================================================
        var railRect;
        if (pDock > 0.001) {
          railRect = computeTweenRect(ctx, pDock, RAIL_ACT2_RECT, RAIL_DOCK_RECT);
        } else if (p > 0.25) {
          railRect = computeTweenRect(ctx, seg(p, 0.25, 0.31), RAIL_ACT1_RECT, RAIL_ACT2_RECT);
        } else {
          railRect = RAIL_ACT1_RECT;
        }

        var isRailDocked = pDock > 0.35;
        var railAlpha = lerp(1.0, 0.22, easeInOutCubic(pDock));
        var rMin = p >= 0.28 ? -0.42 : -0.45;
        var rMax = p >= 0.28 ? -0.04 : 0.02;
        function mapRailX(v) {
          return railRect.x + ((v - rMin) / (rMax - rMin)) * railRect.w;
        }
        var yAxis = railRect.y + railRect.h * (isRailDocked ? 0.68 : 0.72);

        ctx.save();
        ctx.globalAlpha = railAlpha;

        // Horizontal 1D futures axis
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = isRailDocked ? 1.2 : 1.6;
        ctx.beginPath();
        ctx.moveTo(railRect.x, yAxis);
        ctx.lineTo(railRect.x + railRect.w, yAxis);
        ctx.stroke();
        drawArrowHead(ctx, railRect.x, yAxis, railRect.x + railRect.w, yAxis, isRailDocked ? 4.5 : 6.5, 'rgba(148,163,184,0.68)');

        if (!isRailDocked) {
          var ticks = p >= 0.28 ? [-0.40, -0.35, -0.20, -0.15, -0.10] : [-0.40, -0.35, -0.20, -0.10, 0.00];
          ticks.forEach(function (tv) {
            var tx = mapRailX(tv);
            var isKey = (Math.abs(tv - X_PREV) < 1e-4 || Math.abs(tv - X_TARGET) < 1e-4);
            ctx.strokeStyle = isKey ? C.text : 'rgba(148,163,184,0.45)';
            ctx.lineWidth = isKey ? 1.5 : 1.0;
            ctx.beginPath(); ctx.moveTo(tx, yAxis - 5); ctx.lineTo(tx, yAxis + 5); ctx.stroke();
            drawMathSafe(ctx, '$' + tv.toFixed(2) + '$', tx, yAxis + 17, {
              size: isKey ? 10.8 : 9.8,
              color: Math.abs(tv - X_PREV) < 1e-4 ? C.spot : (Math.abs(tv - X_TARGET) < 1e-4 ? C.fut : C.muted),
              align: 'center',
              weight: isKey ? 'bold' : 'normal'
            });
          });
          drawMathSafe(ctx, '$x_{\\text{fut}}$', railRect.x + railRect.w + 8, yAxis, {
            size: 11.5, color: C.fut, align: 'left'
          });
        } else {
          drawTag(ctx, '-0.20 → -0.35', railRect.x + railRect.w * 0.5, railRect.y + railRect.h + 12, {
            size: 9.5, color: C.slate, align: 'center'
          });
        }
        ctx.restore();

        var xPrevPx = mapRailX(X_PREV);
        var xTgtPx = mapRailX(X_TARGET);

        // Act 1 dual one-way ratchets sprouting from gold anchor -0.20 on the 1D rail
        if (pAct1Fade > 0.01 && pUnzip > 0.15) {
          var rSprout = seg(pUnzip, 0.15, 0.85);
          ctx.save();
          ctx.globalAlpha = railAlpha * pAct1Fade * rSprout;
          var rLen = 78 * rSprout;
          drawRatchetArrow(ctx, xPrevPx + 7, yAxis - 22, xPrevPx + 7 + rLen, yAxis - 22, C.buy, 3.0, 8);
          drawRatchetArrow(ctx, xPrevPx - 7, yAxis - 22, xPrevPx - 7 - rLen, yAxis - 22, C.sell, 3.0, 8);
          drawMathSafe(ctx, '$+u^+$', xPrevPx + 7 + rLen * 0.5, yAxis - 38, { size: 10.5, color: C.buy, align: 'center' });
          drawMathSafe(ctx, '$-u^-$', xPrevPx - 7 - rLen * 0.5, yAxis - 38, { size: 10.5, color: C.sell, align: 'center' });
          ctx.restore();
        }

        // Act 1 cyan target preview dot at -0.35
        if (p < 0.29) {
          ctx.save();
          ctx.globalAlpha = railAlpha * pAct1Fade;
          ctx.fillStyle = C.fut;
          ctx.beginPath(); ctx.arc(xTgtPx, yAxis, 4.6, 0, Math.PI * 2); ctx.fill();
          drawMathSafe(ctx, '$x_t$', xTgtPx, yAxis + 33, { size: 10.5, color: C.fut, align: 'center' });
          ctx.restore();
        }

        // Docked Act 3 minimal arrow silhouette on the top-left reference strip
        if (isRailDocked) {
          drawVectorArrow(ctx, xPrevPx, yAxis - 14, xTgtPx, yAxis - 14, C.sell, 2.2, 6);
          ctx.fillStyle = C.fut;
          ctx.beginPath(); ctx.arc(xTgtPx, yAxis, 3.2, 0, Math.PI * 2); ctx.fill();
        }

        // Gold inherited anchor dot x_{t-1}^{eff} = -0.20 (baton pass from #34!)
        ctx.save();
        ctx.fillStyle = C.bg;
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = isRailDocked ? 1.6 : 2.5;
        ctx.beginPath(); ctx.arc(xPrevPx, yAxis, isRailDocked ? 3.2 : 5.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!isRailDocked) {
          drawMathSafe(ctx, '$x_{t-1}^{\\text{eff}}$', xPrevPx, yAxis + 35, {
            size: 11, color: C.spot, align: 'center', weight: 'bold'
          });
        }
        ctx.restore();

        ctx.restore(); // end shared 1D rail alpha group

        // =====================================================================
        // ACT 2 (0.28..0.64): WASH-TRADE COUNTEREXAMPLE vs GOLDEN CALIPER PINCH
        // =====================================================================
        if (pAct2Alpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = pAct2Alpha;

          var d2 = liveDeltaAct2;
          var uPlus2 = d2;
          var uMinus2 = NET_SELL + d2;
          var total2 = uPlus2 + uMinus2;
          var xTurnPx = mapRailX(X_PREV + d2);
          var xOrigTurnPx = mapRailX(X_PREV + WASH_DELTA);

          var yBuyTrack = yAxis - 84;
          var ySellTrack = yAxis - 44;

          // Act 2 crisp top formula (left-center, well clear of || pause icon)
          drawMathSafe(ctx, '$x_t = -0.20 + u^+ - u^- = -0.35$', 268, 30, {
            size: 13, color: C.text, align: 'center', weight: 'bold'
          });

          // Ghost dashed outline of cancelled [-0.20, -0.15] waste zone after pinch
          if (d2 < WASH_DELTA - 0.005) {
            ctx.save();
            ctx.globalAlpha = pAct2Alpha * 0.25;
            ctx.strokeStyle = C.sell;
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1.1;
            ctx.strokeRect(xPrevPx, yBuyTrack - 12, xOrigTurnPx - xPrevPx, (ySellTrack + 12) - (yBuyTrack - 12));
            ctx.restore();
          }

          // Active double-treaded crimson waste ribbon over [-0.20, -0.20 + d2]
          if (d2 > 0.003 && pWashGrow > 0.45) {
            drawWasteRibbon(ctx, xPrevPx, xTurnPx, yBuyTrack - 12, ySellTrack + 12, seg(pWashGrow, 0.45, 0.90));
            drawTag(ctx, '往返重叠', (xPrevPx + xTurnPx) * 0.5, yBuyTrack - 25, {
              size: 10, color: C.sell, align: 'center', halo: true
            });
          }

          // Vertical guide at -0.20 anchor
          ctx.save();
          ctx.strokeStyle = 'rgba(247,183,49,0.34)';
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(xPrevPx, yBuyTrack - 14); ctx.lineTo(xPrevPx, yAxis); ctx.stroke();
          ctx.restore();

          // Steel lock-pin bolted at destination x_t = -0.35 (100% motionless!)
          drawSteelLockPin(ctx, xTgtPx, yAxis, ySellTrack - 18, 1.0);
          drawTag(ctx, '终点锁死', xTgtPx, ySellTrack - 36, {
            size: 10, color: C.fut, align: 'center', halo: true
          });
          drawMathSafe(ctx, '$x_t$', xTgtPx, yAxis + 35, {
            size: 11, color: C.fut, align: 'center', weight: 'bold'
          });

          // Green buy arrow u^+ (grows right in Beat 2A, shrinks to 0 under calipers in Beat 2B)
          var buyEndPx = lerp(xPrevPx, xTurnPx, clamp01(pWashGrow * 1.6));
          if (buyEndPx - xPrevPx > 2.5) {
            drawRatchetArrow(ctx, xPrevPx, yBuyTrack, buyEndPx, yBuyTrack, C.buy, 3.2, 8.0);
            drawMathSafe(ctx, '$u^+=' + uPlus2.toFixed(2) + '$', buyEndPx + 8, yBuyTrack, {
              size: 10.5, color: C.buy, align: 'left'
            });
            // Turnaround dashed connector down to sell track
            ctx.save();
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(buyEndPx, yBuyTrack); ctx.lineTo(buyEndPx, ySellTrack); ctx.stroke();
            ctx.restore();
          }

          // Red sell arrow u^- (shoots left from turnaround to bolted pin -0.35)
          var sellFrac = seg(pWashGrow, 0.30, 1.0);
          var sellStartPx = xTurnPx;
          var sellEndPx = lerp(sellStartPx, xTgtPx, sellFrac);
          if (sellStartPx - sellEndPx > 3) {
            drawRatchetArrow(ctx, sellStartPx, ySellTrack, sellEndPx, ySellTrack, C.sell, 3.4, 8.5);
            drawMathSafe(ctx, '$u^-=' + uMinus2.toFixed(2) + '$', (sellStartPx + sellEndPx) * 0.5, ySellTrack + 20, {
              size: 10.8, color: C.sell, align: 'center', weight: 'bold'
            });
          }

          // Golden calipers pinching off δ = 0.05 simultaneously from BOTH arrows!
          if (pCalipersIn > 0.02 || userDelta !== null) {
            var calAlpha = userDelta !== null ? 0.75 : pCalipersIn;
            drawGoldenCalipers(ctx, xPrevPx, xTurnPx, yBuyTrack - 10, ySellTrack + 10, calAlpha);
            if (d2 > 0.008) {
              drawMathSafe(ctx, '$-\\delta$', xTurnPx + 32, (yBuyTrack + ySellTrack) * 0.5, {
                size: 10.5, color: C.spot, align: 'left', weight: 'bold'
              });
            } else {
              drawMathSafe(ctx, '$u^+=0$', xPrevPx + 14, yBuyTrack, {
                size: 10.5, color: C.buy, align: 'left', weight: 'bold'
              });
            }
          }

          if (userDelta === null && pPinchFlash > 0.01 && pPinchFlash < 0.99) {
            safeImpactFlash(ctx, xPrevPx, (yBuyTrack + ySellTrack) * 0.5, 34, pPinchFlash, { color: '#22c55e', sparks: 8 });
          }

          // --- Right-Side Hydraulic Fee Piston (u^+ + u^- = 0.15 + 2δ) ---
          var barX = 562;
          var barW = 48;
          var barBot = 338;
          var barScale = 820; // 0.25 -> 205px tall, 0.15 -> 123px tall
          var hBase = NET_SELL * barScale;
          var hWaste = (2 * d2) * barScale;
          var hOrigWaste = (2 * WASH_DELTA) * barScale;
          var yBaseTop = barBot - hBase;
          var yWasteTop = yBaseTop - hWaste;
          var yOrigTop = yBaseTop - hOrigWaste;

          // Piston header (well clear of || pause icon)
          drawMathSafe(ctx, '$u^+ + u^- = ' + total2.toFixed(2) + '$', barX + barW * 0.5, 66, {
            size: 12.5, color: d2 > 0.005 ? C.sell : C.buy, align: 'center', weight: 'bold'
          });
          drawTag(ctx, '总换手成本', barX + barW * 0.5, 86, {
            size: 10.2, color: C.slate, align: 'center'
          });

          // Baseline
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(barX - 16, barBot); ctx.lineTo(barX + barW + 20, barBot); ctx.stroke();
          drawMathSafe(ctx, '$0$', barX - 22, barBot, { size: 10, color: C.muted, align: 'right' });

          // Ghost cap showing the saved 2δ = 0.10 waste after piston drops
          if (d2 < WASH_DELTA - 0.004) {
            ctx.save();
            ctx.strokeStyle = 'rgba(239,83,80,0.45)';
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 1.2;
            ctx.strokeRect(barX, yOrigTop, barW, hOrigWaste);
            ctx.restore();
          }

          // Unavoidable net sell base block (0.15)
          ctx.fillStyle = 'rgba(56,189,248,0.78)';
          ctx.fillRect(barX, yBaseTop, barW, hBase);
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(barX, yBaseTop, barW, hBase);
          drawMathSafe(ctx, '$0.15$', barX - 10, yBaseTop, { size: 10.2, color: C.fut, align: 'right' });

          // Collapsible crimson wash-trade waste block (2δ)
          if (hWaste > 1.5) {
            ctx.fillStyle = 'rgba(239,83,80,0.86)';
            ctx.fillRect(barX, yWasteTop, barW, hWaste);
            ctx.strokeStyle = C.sell;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(barX, yWasteTop, barW, hWaste);
          }

          // Dynamic piston verdict tag on right of bar
          if (d2 > 0.01) {
            drawMathSafe(ctx, '$0.25$', barX - 10, yWasteTop, { size: 10.2, color: C.sell, align: 'right' });
            drawTag(ctx, '多交 ' + (2 * d2).toFixed(2) + ' ✕', barX + barW + 8, (yWasteTop + yBaseTop) * 0.5, {
              size: 10.2, color: C.sell, align: 'left', halo: true
            });
          } else {
            drawTag(ctx, '立省 2αcδ ✓', barX + barW + 8, yBaseTop - 16, {
              size: 10.5, color: C.buy, align: 'left', halo: true
            });
            drawVectorArrow(ctx, barX + barW * 0.5, yOrigTop + 8, barX + barW * 0.5, yBaseTop - 6, C.buy, 2.0, 6);
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (0.64..1.00): (u^+, u^-) 45° RAMP & DESCENDING PRESS-BEAM (PROP 2)
        // =====================================================================
        if (pAct3Alpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = pAct3Alpha;

          var d3 = liveDeltaAct3;
          var uLive = d3;                 // 0.05 -> 0.00
          var vLive = NET_SELL + d3;      // 0.20 -> 0.15
          var costLive = uLive + vLive;   // 0.25 -> 0.15

          var qx0 = Q3.ox, qy0 = Q3.oy;
          var qxMax = mapQU(Q3.uMax), qyMax = mapQV(Q3.vMax);

          // Top equation (using standard arrow glyph)
          drawMathSafe(ctx, '$u^+ - u^- = -0.15 \\quad\\Rightarrow\\quad \\min\\,(u^+ + u^-)$', 452, 26, {
            size: 12.8, color: C.text, align: 'center', weight: 'bold'
          });

          // Subtle coordinate grid & faint -45° cost contour family
          ctx.save();
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          [0.10, 0.20, 0.30].forEach(function (g) {
            ctx.beginPath(); ctx.moveTo(mapQU(g), qy0); ctx.lineTo(mapQU(g), qyMax); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(qx0, mapQV(g)); ctx.lineTo(qxMax, mapQV(g)); ctx.stroke();
          });
          ctx.strokeStyle = 'rgba(247,183,49,0.14)';
          ctx.setLineDash([3, 4]);
          [0.15, 0.20, 0.25, 0.30].forEach(function (rIso) {
            ctx.beginPath();
            ctx.moveTo(mapQU(0), mapQV(rIso));
            ctx.lineTo(mapQU(rIso), mapQV(0));
            ctx.stroke();
          });
          ctx.restore();

          // Solid non-negativity barrier walls along u^+ >= 0 (green) & u^- >= 0 (red)
          ctx.save();
          ctx.strokeStyle = C.buy;
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(qx0, qy0); ctx.lineTo(qxMax + 14, qy0); ctx.stroke();
          drawArrowHead(ctx, qx0, qy0, qxMax + 14, qy0, 7.5, C.buy);

          ctx.strokeStyle = C.sell;
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(qx0, qy0); ctx.lineTo(qx0, qyMax - 14); ctx.stroke();
          drawArrowHead(ctx, qx0, qy0, qx0, qyMax - 14, 7.5, C.sell);

          drawMathSafe(ctx, '$u^+$', qxMax + 24, qy0, { size: 12.5, color: C.buy, align: 'left' });
          drawTag(ctx, '买 ≥ 0', qxMax + 10, qy0 + 18, { size: 10, color: C.buy, align: 'right' });
          drawMathSafe(ctx, '$u^-$', qx0 - 10, qyMax - 16, { size: 12.5, color: C.sell, align: 'right' });
          drawTag(ctx, '卖 ≥ 0', qx0 - 16, qyMax + 10, { size: 10, color: C.sell, align: 'right' });

          drawMathSafe(ctx, '$0$', qx0 - 10, qy0 + 14, { size: 10, color: C.muted, align: 'center' });
          drawMathSafe(ctx, '$0.05$', mapQU(0.05), qy0 + 15, { size: 9.8, color: C.muted, align: 'center' });
          drawMathSafe(ctx, '$0.15$', mapQU(0.15), qy0 + 15, { size: 10, color: C.spot, align: 'center' });
          drawMathSafe(ctx, '$0.25$', mapQU(0.25), qy0 + 15, { size: 9.8, color: C.muted, align: 'center' });
          drawMathSafe(ctx, '$0.15$', qx0 - 10, mapQV(0.15), { size: 10.5, color: C.sell, align: 'right', weight: 'bold' });
          drawMathSafe(ctx, '$0.25$', qx0 - 10, mapQV(0.25), { size: 9.8, color: C.muted, align: 'right' });
          ctx.restore();

          // Cyan 45° equal-net-change rail: u^+ - u^- = -0.15  <=>  u^- = u^+ + 0.15
          var rx0 = mapQU(0), ry0 = mapQV(NET_SELL);
          var rx1 = mapQU(0.14), ry1 = mapQV(NET_SELL + 0.14);
          ctx.save();
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(rx0, ry0); ctx.lineTo(rx1, ry1); ctx.stroke();
          drawMathSafe(ctx, '$u^+ - u^- = -0.15$', rx1 + 10, ry1 + 2, {
            size: 10.8, color: C.fut, align: 'left'
          });
          ctx.restore();

          // Descending -45° golden press-beam: u^+ + u^- = costLive
          var bxA = mapQU(0), byA = mapQV(costLive);
          var bxB = mapQU(costLive), byB = mapQV(0);
          ctx.save();
          // Beam glow backing on upper-right side
          ctx.strokeStyle = 'rgba(247,183,49,0.22)';
          ctx.lineWidth = 9.0;
          ctx.beginPath(); ctx.moveTo(bxA, byA); ctx.lineTo(bxB, byB); ctx.stroke();

          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(bxA, byA); ctx.lineTo(bxB, byB); ctx.stroke();

          // Pressure arrows pushing beam down-left (minimizing u^+ + u^-)
          var bMidX = lerp(bxA, bxB, 0.66);
          var bMidY = lerp(byA, byB, 0.66);
          drawVectorArrow(ctx, bMidX + 22, bMidY - 22, bMidX + 4, bMidY - 4, C.spot, 2.0, 6);
          drawMathSafe(ctx, '$u^+ + u^- = ' + costLive.toFixed(2) + '$', bMidX + 26, bMidY - 26, {
            size: 11, color: C.spot, align: 'left', weight: 'bold'
          });
          ctx.restore();

          // Ghost start wash-trade marble at (0.05, 0.20)
          var gxStart = mapQU(WASH_DELTA);
          var gyStart = mapQV(NET_SELL + WASH_DELTA);
          ctx.save();
          ctx.globalAlpha = pAct3Alpha * lerp(0.92, 0.36, pSlide3);
          ctx.fillStyle = C.sell;
          ctx.beginPath(); ctx.arc(gxStart, gyStart, 4.4, 0, Math.PI * 2); ctx.fill();
          drawMathSafe(ctx, '$(0.05,\\,0.20)$', gxStart + 10, gyStart - 10, {
            size: 9.8, color: C.sell, align: 'left'
          });
          ctx.restore();

          // Live sliding marble along 45° rail
          var mx = mapQU(uLive);
          var my = mapQV(vLive);
          var isLocked = d3 <= 0.002;

          if (d3 > 0.004) {
            drawVectorArrow(ctx, mx, my, rx0 + 6, ry0 - 6, C.spot, 2.2, 6.5);
          }

          ctx.save();
          ctx.fillStyle = isLocked ? 'rgba(34,197,94,0.30)' : 'rgba(247,183,49,0.26)';
          ctx.beginPath(); ctx.arc(mx, my, 11.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = isLocked ? C.buy : C.spot;
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(mx, my, 5.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();

          // Impact Flash when marble clanks into solid red u^- wall at (0, 0.15)
          if (userDelta === null && pClankFlash > 0.01 && pClankFlash < 0.99) {
            safeImpactFlash(ctx, rx0, ry0, 40, pClankFlash, { color: '#22c55e', sparks: 10 });
          }

          // Final complementarity lock callout cleanly in open right area
          var lockAlpha = userDelta !== null ? (isLocked ? 1.0 : 0.0) : seg(pSlide3, 0.72, 1.0);
          if (lockAlpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = pAct3Alpha * lockAlpha;
            drawMathSafe(ctx, '$(0,\\,0.15)$', rx0 - 12, ry0 - 18, {
              size: 10.5, color: C.buy, align: 'right', weight: 'bold'
            });
            drawMathSafe(ctx, '$u^+ \\cdot u^- = 0$', 548, 224, {
              size: 14, color: C.buy, align: 'center', weight: 'bold'
            });
            drawTag(ctx, '绝无对倒 ✓', 548, 250, {
              size: 12, color: C.buy, align: 'center', halo: true
            });
            ctx.restore();
          }

          ctx.restore();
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
