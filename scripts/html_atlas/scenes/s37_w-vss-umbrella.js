/**
 * Scene 37 (#w-vss-umbrella): 带伞决策的价值 — Birge–Louveaux WS ≤ RP ≤ EEV
 * Unified Connected Geometry (zoom = 1.0, shared Y-axis scale, full ticks from t=0).
 * Exact §3.5.2 2-scenario textbook walkthrough:
 *   L1(x) = 0.10 + 0.12x (暴跌), L2(x) = -0.08 - 0.10x (反弹), x ∈ [-1, 0]
 *   J(x) = max(L1(x), L2(x)) - 0.02x
 *   EEV = 10.00% (x_EV* = 0), RP = 1.82% (x* = -9/11 ≈ -0.82), WS = 0.00%
 *   VSS = EEV - RP = 8.18%, EVPI = RP - WS = 1.82%
 *   Empirical full-sample footnote: 实证全样本 VSS = 0.16%
 *
 * Registers: window.SCENE_STUDIO['w-vss-umbrella']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panelTint: 'rgba(15, 23, 42, 0.50)',
    grid: 'rgba(148, 163, 184, 0.11)',
    axis: 'rgba(148, 163, 184, 0.42)',
    zeroAxis: 'rgba(148, 163, 184, 0.56)',
    crash: '#26a69a',       // L1 暴跌情景 (CN green/teal)
    rebound: '#ef5350',     // L2 反弹情景 (CN red)
    envelope: '#f8fafc',    // J(x) 上包络线
    evLine: '#94a3b8',      // EV 均值目标线
    eev: '#ef5350',         // EEV 10.00%
    rp: '#f7b731',          // RP 1.82% & VSS 8.18%
    ws: '#38bdf8',          // WS 0.00% & EVPI 1.82%
    text: '#e2e8f0',
    sub: '#cbd5e1',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  // Exact §3.5.2 model functions
  var X_RP = -9 / 11;           // -0.8181818... -> -0.82
  var Y_EEV = 0.10;             // 10.00%
  var Y_RP = 0.20 / 11;         // 1.8181818...% -> 1.82%
  var Y_WS = 0.00;              // 0.00%

  function L1(x) {
    return 0.10 + 0.12 * x;
  }

  function L2(x) {
    return -0.08 - 0.10 * x;
  }

  function J(x) {
    return Math.max(L1(x), L2(x)) - 0.02 * x;
  }

  function Jev(x) {
    return 0.01 - 0.01 * x;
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
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, opts);
    return { width: 60, height: 14 };
  }

  function drawPill(ctx, x, y, w, h, r, fill, stroke, lw) {
    var rad = Math.min(r || 6, w * 0.5, h * 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMarble(ctx, cx, cy, r, color, glowAlpha) {
    ctx.save();
    if (glowAlpha > 0.01) {
      ctx.fillStyle = color;
      ctx.globalAlpha = glowAlpha * 0.30;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    var grad = ctx.createRadialGradient(cx - r * 0.30, cy - r * 0.35, r * 0.14, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.38, color);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  function drawLaserBeam(ctx, x1, x2, y, color, progress, activeBoost, pulsePhase) {
    if (progress <= 0.01) return;
    var curX2 = lerp(x1, x2, progress);
    var boost = clamp01(activeBoost || 0);
    ctx.save();

    // Outer soft glow corridor
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.14 + 0.22 * boost;
    ctx.lineWidth = 6.5 + 2.5 * boost;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(curX2, y);
    ctx.stroke();

    // Core laser ray
    ctx.globalAlpha = 0.55 + 0.42 * boost;
    ctx.lineWidth = 1.7 + 0.6 * boost;
    ctx.setLineDash(boost > 0.25 ? [] : [5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(curX2, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving photon packet along beam while active or freshly locked
    if (progress > 0.15) {
      var u = ((pulsePhase % 1) + 1) % 1;
      var px = lerp(x1, curX2, u);
      ctx.globalAlpha = 0.40 + 0.55 * boost;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, y, 2.2 + 1.1 * boost, 0, Math.PI * 2);
      ctx.fill();
    }

    // Impact spark at target bar top edge
    if (progress > 0.92) {
      ctx.globalAlpha = 0.45 + 0.45 * boost;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(curX2, y, 3.6 + 1.8 * boost, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCaliper(ctx, x, yTop, yBot, ticks, color, alpha) {
    if (alpha <= 0.01 || Math.abs(yBot - yTop) < 3) return;
    if (typeof root.drawPhysicalRuler === 'function') {
      root.drawPhysicalRuler(ctx, x, yTop, yBot, ticks, {
        color: color,
        side: 'left',
        jawWidth: 8,
        tickWidth: 4.5,
        lineWidth: 1.7,
        alpha: alpha
      });
      return;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x - 8, yTop);
    ctx.lineTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.lineTo(x - 8, yBot);
    ctx.stroke();
    ctx.restore();
  }

  // Minimal geometric vector icons under the 3 bars (zero emoji inconsistencies)
  function drawCrystalIcon(ctx, cx, cy, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(56,189,248,0.16)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy - 1, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Inner sparkle star
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx - 2.2, cy - 3.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Base pedestal
    ctx.beginPath();
    ctx.moveTo(cx - 5.5, cy + 7.2);
    ctx.lineTo(cx + 5.5, cy + 7.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawUmbrellaIcon(ctx, cx, cy, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(247,183,49,0.22)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    // Canopy arc
    ctx.beginPath();
    ctx.arc(cx, cy + 0.5, 8.2, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Handle & J-hook
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8.5);
    ctx.lineTo(cx, cy + 6.2);
    ctx.arc(cx + 2.2, cy + 6.2, 2.2, Math.PI, 0, true);
    ctx.stroke();
    ctx.restore();
  }

  function drawRainIcon(ctx, cx, cy, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    var drops = [
      { x: cx - 5.5, y: cy - 5.5, len: 5.5 },
      { x: cx + 0.5, y: cy - 6.5, len: 7.0 },
      { x: cx + 6.0, y: cy - 4.5, len: 5.5 },
      { x: cx - 2.5, y: cy + 1.5, len: 5.0 },
      { x: cx + 3.5, y: cy + 2.0, len: 5.0 }
    ];
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 2.2, d.y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDiamond(ctx, cx, cy, r, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  root.SCENE_STUDIO['w-vss-umbrella'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var W = 760;
    var H = 400;
    var keyframes = [
      { p: 0.00, cx: 380, cy: 200, zoom: 1.0 },
      { p: 1.00, cx: 380, cy: 200, zoom: 1.0 }
    ];

    return root.createStudioStage(el, {
      title: '带伞决策的价值',
      height: H,
      duration: 9.5,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          if (p < 0.28) {
            st.setSubtitle('均值方案把暴跌与反弹平均后受静摩擦锁死在 $x_{\\text{EV}}^*=0$，代回真实包络线承受 $\\text{EEV}=10.00\\%$ 损失。');
          } else if (p < 0.64) {
            st.setSubtitle('随机规划小球沿 $\\mathcal{J}(x)$ 滑至谷底 $x^*=-0.82$，损失压降至 $\\text{RP}=1.82\\%$，激光卡尺刻出 $\\text{VSS}=8.18\\%$。');
          } else {
            st.setSubtitle('先知按情景分取 $x_1^*=-1,x_2^*=0$ 得 $\\text{WS}=0.00\\%$；$\\text{WS}\\le\\text{RP}\\le\\text{EEV}$ 成立，$\\text{EVPI}=1.82\\%$。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : null;
        if (cam) cam.apply(ctx);

        // -------------------------------------------------------------------
        // Unified Stage Geometry (Shared Y-scale across Left & Right Zones)
        // -------------------------------------------------------------------
        var pT = 46;
        var ph = 294;
        var yBotAxis = pT + ph;       // 340
        var yMin = -0.085;
        var yMax = 0.115;

        var xL = 62;
        var xR = 374;
        var pw = xR - xL;             // 312

        // Right zone bar centers (WS <= RP <= EEV left-to-right)
        var barW = 42;
        var xWS = 452;
        var xRP = 518;
        var xEEV = 584;
        var xCaliper = 626;

        function mapX(x) {
          return xL + (x + 1.0) * pw;
        }

        function mapY(v) {
          return yBotAxis - ((v - yMin) / (yMax - yMin)) * ph;
        }

        var yZero = mapY(0.0);        // ~215.05
        var yEEV = mapY(Y_EEV);       // ~68.05
        var yRP = mapY(Y_RP);         // ~188.32
        var yWS = mapY(Y_WS);         // ~215.05

        // -------------------------------------------------------------------
        // Timeline Phases (aligned for p = 0, 0.18, 0.55, 0.90)
        // -------------------------------------------------------------------
        // Beat 1 (p = 0.01..0.17): EV friction lock at x=0 -> lift to EEV=10.00% -> red laser builds EEV bar
        var pEvLock = easeOutCubic(seg(p, 0.01, 0.08));
        var pEevLift = easeOutCubic(seg(p, 0.04, 0.11));
        var pEevBeam = easeOutCubic(seg(p, 0.07, 0.14));
        var pEevBar = easeOutCubic(seg(p, 0.10, 0.17));

        // Beat 2 (p = 0.28..0.58): Marble rolls x=0 -> x*=-0.82 along J(x), live laser carves RP & VSS caliper
        var pRollRaw = seg(p, 0.28, 0.52);
        var pRoll = easeInOutCubic(pRollRaw);
        var pRpLock = easeOutCubic(seg(p, 0.50, 0.57));
        var pVssCaliper = easeOutCubic(seg(p, 0.34, 0.55));

        // Beat 3 (p = 0.62..0.88): Oracle probes x1*=-1 & x2*=0 -> WS=0.00% cyan laser -> EVPI caliper -> summary
        var pOracle = easeOutCubic(seg(p, 0.62, 0.74));
        var pWsBeam = easeOutCubic(seg(p, 0.68, 0.79));
        var pEvpiCaliper = easeOutCubic(seg(p, 0.74, 0.85));
        var pSummary = easeOutCubic(seg(p, 0.80, 0.90));

        // Active marble state
        var marbleX = lerp(0, X_RP, pRoll);
        var marbleY = J(marbleX);
        var marblePx = mapX(marbleX);
        var marblePy = mapY(marbleY);
        var marbleColor = pRollRaw < 0.02 ? C.eev : C.rp;

        // -------------------------------------------------------------------
        // 1. Top Micro-Headers (0-4字 tags + drawMath)
        // -------------------------------------------------------------------
        drawTag(ctx, '风险包络', xL, 20, { size: 12.5, color: C.envelope, align: 'left', weight: '700' });
        drawMathSafe(ctx, '$\\mathcal{J}(x)=\\max(L_1,L_2)-0.02x$', xL + 58, 20, {
          size: 11.5, color: C.muted, align: 'left'
        });

        drawTag(ctx, '阶梯分解', xWS - 22, 20, { size: 12.5, color: C.rp, align: 'left', weight: '700' });
        drawMathSafe(ctx, '$\\text{WS} \\le \\text{RP} \\le \\text{EEV}$', xWS + 36, 20, {
          size: 11.5, color: C.sub, align: 'left'
        });

        // -------------------------------------------------------------------
        // 2. Shared Horizontal Gridlines & Full Y-Ticks (VISIBLE FROM t=0)
        // -------------------------------------------------------------------
        var yTicks = [
          { v: 0.10, lbl: '+10%' },
          { v: 0.08, lbl: '+8%' },
          { v: 0.04, lbl: '+4%' },
          { v: 0.00, lbl: '0%' },
          { v: -0.04, lbl: '-4%' },
          { v: -0.08, lbl: '-8%' }
        ];

        ctx.save();
        for (var yi = 0; yi < yTicks.length; yi++) {
          var tk = yTicks[yi];
          var gy = mapY(tk.v);
          var isZero = Math.abs(tk.v) < 1e-6;
          ctx.strokeStyle = isZero ? C.zeroAxis : C.grid;
          ctx.lineWidth = isZero ? 1.3 : 1.0;
          ctx.beginPath();
          ctx.moveTo(xL, gy);
          // Positive & zero gridlines extend seamlessly across right bar zone to unify Y scale
          ctx.lineTo(tk.v >= -1e-6 ? (xEEV + barW * 0.5 + 14) : xR, gy);
          ctx.stroke();

          // Left Y-axis tick label
          drawTag(ctx, tk.lbl, xL - 8, gy, {
            size: 10,
            color: isZero ? C.text : C.muted,
            align: 'right',
            mono: true,
            weight: isZero ? '700' : '500'
          });
        }

        // Left Y-axis spine + Left X-axis bottom baseline
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xL, pT);
        ctx.lineTo(xL, yBotAxis);
        ctx.lineTo(xR + 6, yBotAxis);
        ctx.stroke();

        // Subtle open bridge ticks (not a boxed card!)
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(404, pT + 6);
        ctx.lineTo(404, yBotAxis - 6);
        ctx.stroke();
        ctx.setLineDash([]);

        // X-axis ticks (always visible from t=0)
        var xTicks = [
          { x: -1.0, lbl: '-1.0' },
          { x: -0.5, lbl: '-0.5' },
          { x: 0.0, lbl: '0.0' }
        ];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var xt = xTicks[xi];
          var tx = mapX(xt.x);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tx, yBotAxis);
          ctx.lineTo(tx, yBotAxis + 5);
          ctx.stroke();
          drawTag(ctx, xt.lbl, tx, yBotAxis + 15, {
            size: 10, color: C.muted, align: 'center', mono: true
          });
        }
        drawMathSafe(ctx, '对冲仓位 $x$', (xL + xR) * 0.5, yBotAxis + 34, {
          size: 10.5, color: C.muted, align: 'center'
        });
        ctx.restore();

        // -------------------------------------------------------------------
        // 3. Left Zone Curves: L1 (暴跌), L2 (反弹), EV Mean Line, J(x) Envelope
        // -------------------------------------------------------------------
        // Subtle fill under J(x) down to y=0 to anchor the risk mass
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(mapX(-1), yZero);
        ctx.lineTo(mapX(-1), mapY(J(-1)));
        ctx.lineTo(mapX(X_RP), yRP);
        ctx.lineTo(mapX(0), yEEV);
        ctx.lineTo(mapX(0), yZero);
        ctx.closePath();
        var envFill = ctx.createLinearGradient(0, yEEV, 0, yZero);
        envFill.addColorStop(0, 'rgba(248, 250, 252, 0.11)');
        envFill.addColorStop(1, 'rgba(248, 250, 252, 0.02)');
        ctx.fillStyle = envFill;
        ctx.fill();
        ctx.restore();

        // L1(x): 暴跌情景 (teal)
        ctx.save();
        ctx.strokeStyle = C.crash;
        ctx.lineWidth = 1.9;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(mapX(-1), mapY(L1(-1)));
        ctx.lineTo(mapX(0), mapY(L1(0)));
        ctx.stroke();
        drawMathSafe(ctx, '$L_1$ 暴跌', mapX(-0.34), mapY(L1(-0.34)) + 20, {
          size: 10.5, color: C.crash, align: 'left'
        });
        ctx.restore();

        // L2(x): 反弹情景 (red)
        ctx.save();
        ctx.strokeStyle = C.rebound;
        ctx.lineWidth = 1.9;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(mapX(-1), mapY(L2(-1)));
        ctx.lineTo(mapX(0), mapY(L2(0)));
        ctx.stroke();
        drawMathSafe(ctx, '$L_2$ 反弹', mapX(-0.42), mapY(L2(-0.42)) + 22, {
          size: 10.5, color: C.rebound, align: 'left'
        });
        ctx.restore();

        // EV Mean-Value Line: J_EV(x) = 0.01 - 0.01x (shows why static friction locks EV at x=0)
        ctx.save();
        var evAlpha = lerp(0.45, 0.92, pEvLock) * lerp(1.0, 0.45, pRoll) * lerp(1.0, 0.65, pOracle);
        ctx.globalAlpha = evAlpha;
        ctx.strokeStyle = C.evLine;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(mapX(-1), mapY(Jev(-1)));
        ctx.lineTo(mapX(0), mapY(Jev(0)));
        ctx.stroke();
        ctx.setLineDash([]);
        // EV minimum locked dot at (0, 1%)
        ctx.fillStyle = C.evLine;
        ctx.beginPath();
        ctx.arc(mapX(0), mapY(Jev(0)), 3.2, 0, Math.PI * 2);
        ctx.fill();
        drawMathSafe(ctx, '$\\text{EV}$', mapX(-0.08), (yRP + yWS) * 0.5, {
          size: 9.5, color: C.muted, align: 'right'
        });
        ctx.restore();

        // Vertical dashed projection from EV lock (x=0, 1%) up to real EEV (x=0, 10%)
        if (pEevLift > 0.01) {
          ctx.save();
          var liftTopY = lerp(mapY(Jev(0)), yEEV, pEevLift);
          ctx.strokeStyle = C.eev;
          ctx.globalAlpha = 0.72 * lerp(1.0, 0.55, pRoll);
          ctx.lineWidth = 1.6;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(mapX(0), mapY(Jev(0)));
          ctx.lineTo(mapX(0), liftTopY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Bold J(x) upper envelope + DRO penalty curve
        ctx.save();
        ctx.strokeStyle = C.envelope;
        ctx.lineWidth = 2.8;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(mapX(-1), mapY(J(-1)));
        ctx.lineTo(mapX(X_RP), yRP);
        ctx.lineTo(mapX(0), yEEV);
        ctx.stroke();

        drawMathSafe(ctx, '$\\mathcal{J}(x)$', mapX(-0.46), mapY(J(-0.46)) - 17, {
          size: 12, color: C.envelope, align: 'center', weight: '700'
        });
        ctx.restore();

        // Motion trail along J(x) as marble rolls from x=0 to x*=-0.82
        if (pRollRaw > 0.01) {
          ctx.save();
          ctx.strokeStyle = C.rp;
          ctx.lineWidth = 3.2;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.moveTo(mapX(0), yEEV);
          ctx.lineTo(marblePx, marblePy);
          ctx.stroke();
          ctx.restore();
        }

        // Vertical drop-line & highlighted x*=-0.82 tick once marble approaches valley
        if (pRoll > 0.65) {
          var xStarA = seg(pRoll, 0.65, 1.0);
          var xRpPx = mapX(X_RP);
          ctx.save();
          ctx.globalAlpha = xStarA;
          ctx.strokeStyle = C.rp;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(xRpPx, yRP + 6);
          ctx.lineTo(xRpPx, yBotAxis);
          ctx.stroke();
          ctx.setLineDash([]);

          drawMathSafe(ctx, '$x^*=-0.82$', xRpPx, yBotAxis + 15, {
            size: 10.2, color: C.rp, align: 'center', weight: '700'
          });
          ctx.restore();
        }

        // EEV anchor ring at (0, 10%)
        if (pEvLock > 0.02) {
          ctx.save();
          ctx.globalAlpha = pEvLock;
          ctx.fillStyle = C.eev;
          ctx.beginPath();
          ctx.arc(mapX(0), yEEV, 4.4, 0, Math.PI * 2);
          ctx.fill();
          if (pRollRaw < 0.15) {
            var pulseR = 9 + 4 * Math.sin(p * Math.PI * 14);
            ctx.strokeStyle = C.eev;
            ctx.globalAlpha = pEvLock * (1 - pRollRaw / 0.15) * 0.65;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(mapX(0), yEEV, pulseR, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // RP valley pulse ring when settled at x* = -0.82
        if (pRpLock > 0.02) {
          ctx.save();
          ctx.strokeStyle = C.rp;
          ctx.globalAlpha = pRpLock * 0.72;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(mapX(X_RP), yRP, 10.5 + 2.5 * Math.sin(p * Math.PI * 10), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Oracle Wait-and-See probes on L1(-1)+0.02 = 0% and L2(0) = -8%
        if (pOracle > 0.01) {
          ctx.save();
          ctx.globalAlpha = pOracle;
          var x1Px = mapX(-1);
          var y1Oracle = mapY(0.0);    // L1(-1) + rho*|-1| = -0.02 + 0.02 = 0.00%
          var x2Px = mapX(0);
          var y2Oracle = mapY(-0.08);  // L2(0) + rho*|0| = -0.08%

          // Dotted shift from L1(-1)=-2% up to 0% (+2% DRO cost)
          ctx.strokeStyle = C.ws;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(x1Px, mapY(L1(-1)));
          ctx.lineTo(x1Px, y1Oracle);
          ctx.stroke();
          ctx.setLineDash([]);

          drawDiamond(ctx, x1Px, y1Oracle, 5.5, 'rgba(56,189,248,0.28)', C.ws);
          drawDiamond(ctx, x2Px, y2Oracle, 5.0, 'rgba(56,189,248,0.20)', C.ws);

          drawMathSafe(ctx, '$x_1^*=-1$', x1Px + 8, y1Oracle - 12, {
            size: 9.8, color: C.ws, align: 'left'
          });
          drawMathSafe(ctx, '$x_2^*=0$', x2Px - 10, y2Oracle - 20, {
            size: 9.8, color: C.ws, align: 'right'
          });
          ctx.restore();
        }

        // Live rolling marble on J(x)
        var marbleGlow = pRollRaw > 0.01 && pRollRaw < 0.98 ? 1.0 : 0.65;
        drawMarble(ctx, marblePx, marblePy, 6.8, marbleColor, marbleGlow);

        // -------------------------------------------------------------------
        // 4. Right Zone: Ghost Slots (visible at t=0) + Bars + Laser Transfer
        // -------------------------------------------------------------------
        // Subtle baseline ghost outlines so Right Zone is anchored from frame 0
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        // Ghost EEV outline
        ctx.strokeRect(xEEV - barW * 0.5, yEEV, barW, yZero - yEEV);
        // Ghost RP outline
        ctx.strokeRect(xRP - barW * 0.5, yRP, barW, yZero - yRP);
        ctx.setLineDash([]);
        ctx.restore();

        // --- BAR 3: EEV = 10.00% ---
        var eevCurTop = lerp(yZero, yEEV, pEevBar);
        if (pEevBar > 0.01) {
          ctx.save();
          var eevGrad = ctx.createLinearGradient(0, yEEV, 0, yZero);
          eevGrad.addColorStop(0, 'rgba(239, 83, 80, 0.86)');
          eevGrad.addColorStop(1, 'rgba(239, 83, 80, 0.28)');
          ctx.fillStyle = eevGrad;
          ctx.fillRect(xEEV - barW * 0.5, eevCurTop, barW, yZero - eevCurTop);

          ctx.strokeStyle = C.eev;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(xEEV - barW * 0.5, eevCurTop, barW, yZero - eevCurTop);

          // Bright laser-cut top cap
          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(xEEV - barW * 0.5, eevCurTop - 1.5, barW, 3);

          var eevVal = 10.0 * pEevBar;
          drawMathSafe(ctx, '$' + eevVal.toFixed(2) + '\\%$', xEEV, eevCurTop - 13, {
            size: 11.2, color: C.eev, align: 'center', weight: '700'
          });
          ctx.restore();
        }

        // --- BAR 2: RP = 1.82% (physically sculpted downward by live rolling marble!) ---
        var rpActive = pRollRaw > 0.01;
        var rpCurY = rpActive ? marblePy : yZero;
        if (rpActive) {
          ctx.save();
          var rpGrad = ctx.createLinearGradient(0, rpCurY, 0, yZero);
          rpGrad.addColorStop(0, 'rgba(247, 183, 49, 0.90)');
          rpGrad.addColorStop(1, 'rgba(247, 183, 49, 0.30)');
          ctx.fillStyle = rpGrad;
          ctx.fillRect(xRP - barW * 0.5, rpCurY, barW, yZero - rpCurY);

          ctx.strokeStyle = C.rp;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(xRP - barW * 0.5, rpCurY, barW, yZero - rpCurY);

          ctx.fillStyle = '#fde68a';
          ctx.fillRect(xRP - barW * 0.5, rpCurY - 1.5, barW, 3);

          var rpValPct = marbleY * 100;
          var rpValA = seg(pRollRaw, 0.14, 0.36);
          if (rpValA > 0.01) {
            ctx.globalAlpha = rpValA;
            drawMathSafe(ctx, '$' + rpValPct.toFixed(2) + '\\%$', xRP, rpCurY - 13, {
              size: 11.2, color: C.rp, align: 'center', weight: '700'
            });
          }
          ctx.restore();
        }

        // --- BAR 1: WS = 0.00% ---
        if (pWsBeam > 0.05) {
          var wsA = seg(pWsBeam, 0.05, 1.0);
          ctx.save();
          ctx.globalAlpha = wsA;
          ctx.fillStyle = C.ws;
          ctx.fillRect(xWS - barW * 0.5, yWS - 2.5, barW, 5);
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 1;
          ctx.strokeRect(xWS - barW * 0.5, yWS - 2.5, barW, 5);

          drawMathSafe(ctx, '$0.00\\%$', xWS, yWS - 11.5, {
            size: 10.5, color: C.ws, align: 'center', weight: '700'
          });
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 5. Glowing Horizontal Laser Beams (Transferring exact Y-heights!)
        // -------------------------------------------------------------------
        // Beam 1: EEV (x=0, 10.00%) -> EEV bar top
        if (pEevBeam > 0.01) {
          var eevBoost = p < 0.28 ? 1.0 : 0.25;
          drawLaserBeam(
            ctx,
            mapX(0) + 5,
            xEEV - barW * 0.5,
            yEEV,
            C.eev,
            pEevBeam,
            eevBoost,
            p * 8.0
          );
        }

        // Beam 2: Live marble on J(x) -> RP bar top (sweeps down from 10% to 1.82%!)
        if (pRollRaw > 0.01) {
          var rpBeamBoost = (p >= 0.28 && p < 0.64) ? 1.0 : 0.30;
          var rpBeamProg = easeOutCubic(seg(p, 0.28, 0.34));
          drawLaserBeam(
            ctx,
            marblePx + 6,
            xRP - barW * 0.5,
            marblePy,
            C.rp,
            rpBeamProg,
            rpBeamBoost,
            p * 9.0 + 0.3
          );
        }

        // Beam 3: Oracle WS (x1*=-1, 0.00%) -> WS bar
        if (pWsBeam > 0.01) {
          var wsBeamBoost = p >= 0.68 ? 0.90 : 0.35;
          drawLaserBeam(
            ctx,
            mapX(-1) + 6,
            xWS - barW * 0.5,
            yWS,
            C.ws,
            pWsBeam,
            wsBeamBoost,
            p * 8.5 + 0.6
          );
        }

        // -------------------------------------------------------------------
        // 6. Precision Height Guides & Physical Caliper Brackets (VSS & EVPI)
        // -------------------------------------------------------------------
        // VSS Caliper: carved between yEEV (10.00%) and marblePy -> yRP (1.82%)
        if (pVssCaliper > 0.01) {
          var calVssBot = rpActive ? marblePy : yRP;
          var vssSpan = calVssBot - yEEV;
          if (vssSpan > 6) {
            ctx.save();
            // Dashed reference rails extending to caliper spine (and slicing EEV bar at RP height)
            ctx.strokeStyle = 'rgba(247, 183, 49, 0.55)';
            ctx.lineWidth = 1.1;
            ctx.setLineDash([4, 3]);
            // Top rail from EEV bar right edge -> caliper spine
            ctx.beginPath();
            ctx.moveTo(xEEV + barW * 0.5, yEEV);
            ctx.lineTo(xCaliper - 8, yEEV);
            ctx.stroke();
            // Lower cut rail from RP bar right edge -> through EEV bar -> caliper spine
            ctx.beginPath();
            ctx.moveTo(xRP + barW * 0.5, calVssBot);
            ctx.lineTo(xCaliper - 8, calVssBot);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();

            drawCaliper(ctx, xCaliper, yEEV, calVssBot, 6, C.rp, pVssCaliper);

            // Dynamic VSS value readout beside caliper
            var vssValPct = Math.max(0, (Y_EEV - marbleY) * 100);
            var vssMidY = (yEEV + calVssBot) * 0.5;
            ctx.save();
            ctx.globalAlpha = pVssCaliper;
            drawMathSafe(ctx, '$\\text{VSS}=' + vssValPct.toFixed(2) + '\\%$', xCaliper + 10, vssMidY - 7, {
              size: 11.8, color: C.rp, align: 'left', weight: '700'
            });
            drawMathSafe(ctx, '$\\text{EEV}-\\text{RP}$', xCaliper + 10, vssMidY + 10, {
              size: 10, color: 'rgba(247,183,49,0.80)', align: 'left'
            });
            ctx.restore();
          }
        }

        // EVPI Caliper: carved between yRP (1.82%) and yWS (0.00%)
        if (pEvpiCaliper > 0.01) {
          var evpiCurBot = lerp(yRP, yWS, pEvpiCaliper);
          ctx.save();
          ctx.globalAlpha = pEvpiCaliper;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(xWS + barW * 0.5, yWS);
          ctx.lineTo(xCaliper - 8, yWS);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          drawCaliper(ctx, xCaliper, yRP, evpiCurBot, 3, C.ws, pEvpiCaliper);

          var evpiMidY = (yRP + yWS) * 0.5;
          ctx.save();
          ctx.globalAlpha = pEvpiCaliper;
          drawMathSafe(ctx, '$\\text{EVPI}=1.82\\%$', xCaliper + 10, evpiMidY - 5, {
            size: 11.2, color: C.ws, align: 'left', weight: '700'
          });
          drawMathSafe(ctx, '$\\text{RP}-\\text{WS}$', xCaliper + 10, evpiMidY + 11, {
            size: 9.8, color: 'rgba(56,189,248,0.82)', align: 'left'
          });
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 7. Bar Titles, 4-Char Micro-Tags & Minimal Geometric Icons
        // -------------------------------------------------------------------
        var wsTitleA = lerp(0.38, 1.0, pWsBeam);
        var rpTitleA = lerp(0.38, 1.0, seg(p, 0.28, 0.42));
        var eevTitleA = lerp(0.38, 1.0, pEevBar);

        ctx.save();
        ctx.globalAlpha = wsTitleA;
        drawMathSafe(ctx, '$\\text{WS}$', xWS, yZero + 19, { size: 11.5, color: C.ws, align: 'center', weight: '700' });
        drawTag(ctx, '先知下界', xWS, yZero + 36, { size: 10, color: C.muted, align: 'center' });
        drawCrystalIcon(ctx, xWS, yZero + 57, C.ws, wsTitleA);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = rpTitleA;
        drawMathSafe(ctx, '$\\text{RP}$', xRP, yZero + 19, { size: 11.5, color: C.rp, align: 'center', weight: '700' });
        drawTag(ctx, '带伞规划', xRP, yZero + 36, { size: 10, color: C.muted, align: 'center' });
        drawUmbrellaIcon(ctx, xRP, yZero + 57, C.rp, rpTitleA);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = eevTitleA;
        drawMathSafe(ctx, '$\\text{EEV}$', xEEV, yZero + 19, { size: 11.5, color: C.eev, align: 'center', weight: '700' });
        drawTag(ctx, '均值淋雨', xEEV, yZero + 36, { size: 10, color: C.muted, align: 'center' });
        drawRainIcon(ctx, xEEV, yZero + 57, C.eev, eevTitleA);
        ctx.restore();

        // -------------------------------------------------------------------
        // 8. Final Theorem Readout & Empirical Full-Sample Footnote Badge
        // -------------------------------------------------------------------
        if (pSummary > 0.01) {
          ctx.save();
          ctx.globalAlpha = pSummary;
          drawPill(ctx, 430, 304, 306, 28, 14, 'rgba(15, 23, 42, 0.78)', 'rgba(247, 183, 49, 0.34)', 1.1);
          drawMathSafe(
            ctx,
            '$\\text{WS}\\,(0.00\\%) \\le \\text{RP}\\,(1.82\\%) \\le \\text{EEV}\\,(10.00\\%)$',
            583,
            318,
            { size: 11, color: C.envelope, align: 'center', weight: '700' }
          );
          ctx.restore();
        }

        // Compact empirical footnote badge (always subtly anchored bottom-right)
        ctx.save();
        var badgeA = lerp(0.55, 0.96, pSummary);
        ctx.globalAlpha = badgeA;
        drawPill(ctx, 548, 360, 190, 24, 12, 'rgba(15, 23, 42, 0.72)', 'rgba(148, 163, 184, 0.24)', 1.0);
        drawMathSafe(ctx, '实证全样本 $\\text{VSS} = 0.16\\%$', 643, 372, {
          size: 10, color: C.muted, align: 'center'
        });
        ctx.restore();

        if (cam) cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
