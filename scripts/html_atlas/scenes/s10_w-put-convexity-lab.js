(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(15,23,42,0.84)',
    spot: '#f7b731',
    hedged: '#f8fafc',
    fut: '#38bdf8',
    put: '#a78bfa',
    up: '#ef5350',
    down: '#26a69a',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.11)',
    axis: 'rgba(148,163,184,0.38)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(t, a, b) {
    if (b <= a) return t >= b ? 1 : 0;
    return clamp01((t - a) / (b - a));
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function normPdf(x) {
    return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  }

  function normCdf(x) {
    var s = x < 0 ? -1 : 1;
    var ax = Math.abs(x) / Math.sqrt(2);
    var t = 1 / (1 + 0.3275911 * ax);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
    return 0.5 * (1 + s * y);
  }

  function bsPutAll(S, K, tau, r, sig) {
    var rt = sig * Math.sqrt(tau);
    var d1 = (Math.log(S / K) + (r + 0.5 * sig * sig) * tau) / rt;
    var d2 = d1 - rt;
    var price = K * Math.exp(-r * tau) * normCdf(-d2) - S * normCdf(-d1);
    var delta = normCdf(d1) - 1;
    var gamma = normPdf(d1) / (S * rt);
    return { price: price, delta: delta, gamma: gamma };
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
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, opts);
    }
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
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  root.SCENE_STUDIO['w-put-convexity-lab'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var TAU = 30 / 252;
    var R = 0.02;
    var SIG = 0.20;
    var S_MIN = 2.50;
    var S_MAX = 3.50;
    var P_MAX = 0.85;
    var G_MAX = 2.35;

    var strikes = [
      { K: 2.70, tag: '虚值', prem: '0.0050', color: C.fut, isHero: false, delay: 0.00, calloutY: 0.0050, calloutOffsetY: -10 },
      { K: 3.00, tag: '平值', prem: '0.0790', color: C.put, isHero: true,  delay: 0.45, calloutY: 0.0790, calloutOffsetY: -26 },
      { K: 3.30, tag: '实值', prem: '0.3011', color: C.down, isHero: false, delay: 0.90, calloutY: 0.3011, calloutOffsetY: -14 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.210,
        text: '选认沽期权先看行权价：上方三条曲线分别是虚值（$K=2.70$）、平值（$K=3.00$）和实值（$K=3.30$）。实值保费高达 $0.3011$ 太贵，虚值虽然只要 $0.0050$ 但离现价太远、小跌根本不赔付。'
      },
      {
        p0: 0.210, p1: 0.445,
        text: '盯住曲线上滑动的金色切线：它的斜率叫 $\\Delta$（Delta），表示标的价格每变动 $1$ 元，期权赚多少钱；标的一旦往下跌，这条切线越变越陡，说明期权赔付不是匀速线性，而是在暴跌中自动提速。'
      },
      {
        p0: 0.445, p1: 0.750,
        text: '把切线斜率的变化快慢画到下方，就是二阶导数凸性 $\\Gamma$（Gamma）——它衡量“越跌赚得越快”的加速度。平值期权恰好在现价 $S=3.00$ 处顶出最高峰 $\\Gamma_{\\max} = 1.9225$，暴跌启动瞬间就能立刻发力。'
      },
      {
        p0: 0.750, p1: 1.010,
        text: '别忘了上一幕的 $\\mathcal{V}$（Vega）——市场大跌时恐慌推高隐含波动率，期权本身还会额外涨价。平值认沽只需 $2.63\\%$ 保费，却能同时吃满 $\\Gamma$ 的下跌加速与 Vega 的恐慌溢价，性价比最高。'
      }
    ];

    var state = root.createStudioStage(el, {
      height: 430,
      duration: 10.5,
      subtitles: SUBTITLES,
      draw: function (ctx, W, H, t, p, stage) {
        // Background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        // Fixed zoom = 1.0 layout: full X-axis S in [2.5, 3.5] and Y-axes ALWAYS visible
        var pL = 56;
        var pR = 28;
        var pw = Math.max(240, W - pL - pR);

        var topY = 30;
        var topH = 186;
        var topBot = topY + topH; // 216

        var botY = 254;
        var botH = 142;
        var botBot = botY + botH; // 396

        function mapX(s) {
          return pL + ((s - S_MIN) / (S_MAX - S_MIN)) * pw;
        }
        function mapYP(val) {
          return topBot - (val / P_MAX) * topH;
        }
        function mapYG(val) {
          return botBot - (val / G_MAX) * botH;
        }

        // ---------------------------------------------------------------------
        // Grids & Axes (ALWAYS visible)
        // ---------------------------------------------------------------------
        var xTicks = [2.50, 2.70, 3.00, 3.30, 3.50];
        var pTicks = [0.00, 0.25, 0.50, 0.75];
        var gTicks = [0.0, 1.0, 2.0];

        ctx.save();
        // Vertical grid lines across both panes
        for (var xi = 0; xi < xTicks.length; xi++) {
          var sx = xTicks[xi];
          var gx = mapX(sx);
          var isSpot = Math.abs(sx - 3.00) < 0.001;
          ctx.strokeStyle = isSpot ? 'rgba(248,250,252,0.26)' : C.grid;
          ctx.lineWidth = isSpot ? 1.2 : 1;
          if (isSpot) ctx.setLineDash([4, 4]); else ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(gx, topY);
          ctx.lineTo(gx, topBot);
          ctx.moveTo(gx, botY);
          ctx.lineTo(gx, botBot);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Horizontal grid lines — Top Pane
        for (var pi = 0; pi < pTicks.length; pi++) {
          var pv = pTicks[pi];
          var py = mapYP(pv);
          ctx.strokeStyle = pi === 0 ? C.axis : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pL, py);
          ctx.lineTo(pL + pw, py);
          ctx.stroke();
          drawTag(ctx, pv.toFixed(2), pL - 7, py, { size: 10, color: C.muted, align: 'right', mono: true, weight: 'normal' });
        }

        // Horizontal grid lines — Bottom Pane
        for (var gi = 0; gi < gTicks.length; gi++) {
          var gv = gTicks[gi];
          var gy2 = mapYG(gv);
          ctx.strokeStyle = gi === 0 ? C.axis : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pL, gy2);
          ctx.lineTo(pL + pw, gy2);
          ctx.stroke();
          drawTag(ctx, gv.toFixed(1), pL - 7, gy2, { size: 10, color: C.muted, align: 'right', mono: true, weight: 'normal' });
        }

        // Left Y-axis spines
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pL, topY);
        ctx.lineTo(pL, topBot);
        ctx.moveTo(pL, botY);
        ctx.lineTo(pL, botBot);
        ctx.stroke();
        ctx.restore();

        // X-axis tick labels
        for (var xti = 0; xti < xTicks.length; xti++) {
          var xv = xTicks[xti];
          var isAtmX = Math.abs(xv - 3.00) < 0.001;
          drawTag(ctx, xv.toFixed(2), mapX(xv), botBot + 14, {
            size: 10.5,
            color: isAtmX ? C.text : C.muted,
            mono: true,
            weight: isAtmX ? 'bold' : 'normal'
          });
        }
        drawMathSafe(ctx, 'S', pL + pw + 12, botBot + 2, { size: 11, color: C.muted, align: 'left' });

        // Pane headers cleanly ABOVE top gridline of each pane
        drawMathSafe(ctx, 'P(S)', pL + 2, topY - 12, { size: 12, color: C.text, align: 'left', weight: 'bold' });
        drawTag(ctx, '权利金', pL + 36, topY - 12, { size: 11, color: C.title, align: 'left' });

        drawTag(ctx, '凸性', pL + 2, botY - 12, { size: 11, color: C.title, align: 'left' });
        drawMathSafe(ctx, '\\Gamma(S) = \\partial^2 P / \\partial S^2', pL + 28, botY - 12, { size: 11.5, color: C.text, align: 'left', weight: 'bold' });
        drawTag(ctx, '（越跌加速越快）', pL + 136, botY - 12, { size: 10.5, color: C.spot, align: 'left', weight: '600' });

        // Top-right strike legend (compact, zero curve overlap)
        var legX = pL + pw - 4;
        drawMathSafe(ctx, 'K=3.30', legX - 134, topY - 12, { size: 10.5, color: C.down, align: 'right' });
        drawMathSafe(ctx, 'K=3.00', legX - 68, topY - 12, { size: 10.5, color: C.put, align: 'right', weight: 'bold' });
        drawMathSafe(ctx, 'K=2.70', legX, topY - 12, { size: 10.5, color: C.fut, align: 'right' });

        // ---------------------------------------------------------------------
        // Beat 1 & Global: Top Pane P(S) Curves
        // ---------------------------------------------------------------------
        var dimOthers = easeOutCubic(seg(t, 7.2, 8.2));
        var spotX = mapX(3.00);

        for (var idx = 0; idx < strikes.length; idx++) {
          var st = strikes[idx];
          var progP = easeOutCubic(seg(t, st.delay, st.delay + 1.15));
          if (progP <= 0) continue;

          var alphaCurve = st.isHero ? 1.0 : lerp(0.88, 0.42, dimOthers);
          ctx.save();
          ctx.globalAlpha = alphaCurve;
          ctx.strokeStyle = st.color;
          ctx.lineWidth = st.isHero ? 2.8 : 1.7;
          if (st.isHero) {
            ctx.shadowColor = 'rgba(167,139,250,0.45)';
            ctx.shadowBlur = 8;
          }
          ctx.beginPath();
          var NP = 100;
          var limP = Math.max(1, Math.floor(NP * progP));
          for (var i = 0; i <= limP; i++) {
            var s = lerp(S_MIN, S_MAX, i / NP);
            var px = mapX(s);
            var py2 = mapYP(bsPutAll(s, st.K, TAU, R, SIG).price);
            if (i === 0) ctx.moveTo(px, py2);
            else ctx.lineTo(px, py2);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Non-overlapping callout labels with leader lines at S = 3.00
        // Placed in the curve-free upper-right open space (S >= 3.08, y <= 165)
        var callouts = [
          { idx: 2, xBox: mapX(3.08), yBox: 112, w: 118, label: '实值(K>S) 0.3011' }, // K=3.30
          { idx: 1, xBox: mapX(3.12), yBox: 138, w: 148, label: '平值(K=S 凸性最大) 0.0790' }, // K=3.00
          { idx: 0, xBox: mapX(3.22), yBox: 162, w: 118, label: '虚值(K<S) 0.0050' }  // K=2.70
        ];

        for (var ci = 0; ci < callouts.length; ci++) {
          var co = callouts[ci];
          var stC = strikes[co.idx];
          var cAlpha = easeOutCubic(seg(t, stC.delay + 0.65, stC.delay + 1.25));
          if (cAlpha <= 0.01) continue;

          var dotY = mapYP(stC.calloutY);
          var fade = stC.isHero ? 1.0 : lerp(0.95, 0.55, dimOthers);
          ctx.save();
          ctx.globalAlpha = cAlpha * fade;

          // Elbow leader line from (spotX, dotY) -> (co.xBox - 10, co.yBox) -> (co.xBox, co.yBox)
          ctx.strokeStyle = stC.color;
          ctx.lineWidth = stC.isHero ? 1.3 : 1.0;
          ctx.beginPath();
          ctx.moveTo(spotX, dotY);
          ctx.lineTo(co.xBox - 12, co.yBox);
          ctx.lineTo(co.xBox, co.yBox);
          ctx.stroke();

          // Anchor dot at S = 3.00
          ctx.fillStyle = stC.color;
          ctx.beginPath();
          ctx.arc(spotX, dotY, stC.isHero ? 4.2 : 3.2, 0, Math.PI * 2);
          ctx.fill();

          // Clean pill badge
          var pillW = co.w;
          var pillH = 18;
          drawPill(ctx, co.xBox, co.yBox - pillH * 0.5, pillW, pillH, C.panel, stC.isHero ? C.put : 'rgba(148,163,184,0.30)', 4);
          drawTag(ctx, co.label, co.xBox + pillW * 0.5, co.yBox + 0.5, {
            size: 10,
            color: stC.isHero ? C.hedged : stC.color,
            mono: true,
            weight: stC.isHero ? 'bold' : '600'
          });
          ctx.restore();
        }

        // Physical vertical ratio bar at S = 3.00 (0.0790 / 3.00 = 2.63%) right next to ATM payoff
        var ratioAlpha = easeOutCubic(seg(t, 4.70, 5.40));
        if (ratioAlpha > 0.01) {
          var atmDotY = mapYP(0.0790);
          var barX = spotX - 9;
          var barH = (topBot - atmDotY) * ratioAlpha;
          ctx.save();
          ctx.globalAlpha = ratioAlpha;

          // Physical vertical ratio bar + caliper ticks
          ctx.fillStyle = 'rgba(247,183,49,0.32)';
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.4;
          ctx.fillRect(barX - 3, topBot - barH, 6, barH);
          ctx.strokeRect(barX - 3, topBot - barH, 6, barH);

          // Leader line into open corridor between ITM & ATM curves (S ~ 2.72..2.88, y ~ 132..164)
          var rLabelX = mapX(2.88);
          var rLabelY = 148;
          ctx.strokeStyle = 'rgba(247,183,49,0.70)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(barX, topBot - barH * 0.5);
          ctx.lineTo(rLabelX, rLabelY);
          ctx.stroke();

          var rPillW = 116;
          var rPillH = 30;
          drawPill(ctx, rLabelX - rPillW, rLabelY - rPillH * 0.5, rPillW, rPillH, C.panel, 'rgba(247,183,49,0.65)', 4);
          drawTag(ctx, '保费率', rLabelX - rPillW * 0.5, rLabelY - 7, {
            size: 10, color: C.spot, align: 'center', weight: 'bold'
          });
          drawMathSafe(ctx, '0.0790 / 3.00 = 2.63\\%', rLabelX - rPillW * 0.5, rLabelY + 7, {
            size: 10, color: C.spot, align: 'center', weight: 'bold'
          });
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Beat 2: Sweeping Tangent-Slope Probe (S = 2.60 -> 3.40)
        // Physically traces / extrudes Bottom Pane Gamma(S) in real time
        // ---------------------------------------------------------------------
        var sweepStart = 2.2;
        var sweepEnd = 7.2;
        var sweepFrac = easeInOutCubic(seg(t, sweepStart, sweepEnd));
        var probeActive = t >= sweepStart && t < sweepEnd;
        var sProbe = lerp(2.60, 3.40, sweepFrac);

        // Extrusion progress across full [S_MIN, S_MAX]:
        // Before sweepStart: 0. After sweepStart: tracks sProbe, then completes 3.40->3.50 smoothly by 7.8s
        var gammaMaxS = S_MIN;
        if (t >= sweepStart && t < sweepEnd) {
          gammaMaxS = sProbe;
        } else if (t >= sweepEnd) {
          gammaMaxS = lerp(3.40, S_MAX, easeOutCubic(seg(t, sweepEnd, 7.8)));
        }

        if (gammaMaxS > S_MIN + 0.002) {
          // Subtle area fill under ATM Gamma curve as it is extruded
          ctx.save();
          ctx.beginPath();
          var NF = 110;
          var sEndFill = Math.min(S_MAX, gammaMaxS);
          ctx.moveTo(mapX(S_MIN), mapYG(0));
          for (var fi = 0; fi <= NF; fi++) {
            var sf = lerp(S_MIN, sEndFill, fi / NF);
            ctx.lineTo(mapX(sf), mapYG(bsPutAll(sf, 3.00, TAU, R, SIG).gamma));
          }
          ctx.lineTo(mapX(sEndFill), mapYG(0));
          ctx.closePath();
          var grad = ctx.createLinearGradient(0, botY, 0, botBot);
          grad.addColorStop(0, 'rgba(167,139,250,0.30)');
          grad.addColorStop(1, 'rgba(167,139,250,0.02)');
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();

          // Trace all 3 Gamma(S) curves up to gammaMaxS
          for (var gi2 = 0; gi2 < strikes.length; gi2++) {
            var stG = strikes[gi2];
            var gAlpha = stG.isHero ? 1.0 : lerp(0.82, 0.42, dimOthers);
            ctx.save();
            ctx.globalAlpha = gAlpha;
            ctx.strokeStyle = stG.color;
            ctx.lineWidth = stG.isHero ? 2.6 : 1.5;
            if (stG.isHero) {
              ctx.shadowColor = 'rgba(167,139,250,0.45)';
              ctx.shadowBlur = 7;
            }
            ctx.beginPath();
            var NG = 110;
            for (var j = 0; j <= NG; j++) {
              var sg = lerp(S_MIN, gammaMaxS, j / NG);
              var gx2 = mapX(sg);
              var gy3 = mapYG(bsPutAll(sg, stG.K, TAU, R, SIG).gamma);
              if (j === 0) ctx.moveTo(gx2, gy3);
              else ctx.lineTo(gx2, gy3);
            }
            ctx.stroke();
            ctx.restore();
          }
        }

        // Active Sweeping Tangent Probe + Physical Vertical Linkage Beam
        if (probeActive) {
          var probeX = mapX(sProbe);
          var atmProbe = bsPutAll(sProbe, 3.00, TAU, R, SIG);
          var pAtmY = mapYP(atmProbe.price);
          var gAtmY = mapYG(atmProbe.gamma);

          // Vertical linkage ray from top tangent point down to bottom extrusion head
          ctx.save();
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(probeX, pAtmY);
          ctx.lineTo(probeX, gAtmY);
          ctx.stroke();
          ctx.restore();

          // Sweeping tangent-slope bar on top ATM curve
          // Convert dP/dS (in data units) to pixel slope: dy/dx = -delta * (topH/P_MAX) / (pw/(S_MAX-S_MIN))
          var scaleY = topH / P_MAX;
          var scaleX = pw / (S_MAX - S_MIN);
          var pxSlope = -atmProbe.delta * (scaleY / scaleX);
          var halfLen = 38;
          var norm = Math.sqrt(1 + pxSlope * pxSlope);
          var dx = halfLen / norm;
          var dy = (halfLen * pxSlope) / norm;

          ctx.save();
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.4;
          ctx.shadowColor = 'rgba(247,183,49,0.55)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.moveTo(probeX - dx, pAtmY - dy);
          ctx.lineTo(probeX + dx, pAtmY + dy);
          ctx.stroke();

          // Contact dot on top ATM curve
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(probeX, pAtmY, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Extrusion head dots on bottom Gamma(S) curves
          for (var hi = 0; hi < strikes.length; hi++) {
            var stH = strikes[hi];
            var ghVal = bsPutAll(sProbe, stH.K, TAU, R, SIG).gamma;
            var ghY = mapYG(ghVal);
            ctx.save();
            ctx.fillStyle = stH.isHero ? C.spot : stH.color;
            ctx.beginPath();
            ctx.arc(probeX, ghY, stH.isHero ? 4.5 : 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // Resting tangent highlight at S = 3.00 after sweep finishes (Beat 3)
        if (t >= sweepEnd) {
          var restAlpha = easeOutCubic(seg(t, sweepEnd, sweepEnd + 0.6));
          var atmRest = bsPutAll(3.00, 3.00, TAU, R, SIG);
          var rY = mapYP(atmRest.price);
          var scaleY2 = topH / P_MAX;
          var scaleX2 = pw / (S_MAX - S_MIN);
          var pxSlope2 = -atmRest.delta * (scaleY2 / scaleX2);
          var halfLen2 = 36;
          var norm2 = Math.sqrt(1 + pxSlope2 * pxSlope2);
          var dx2 = halfLen2 / norm2;
          var dy2 = (halfLen2 * pxSlope2) / norm2;

          ctx.save();
          ctx.globalAlpha = restAlpha * 0.9;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(spotX - dx2, rY - dy2);
          ctx.lineTo(spotX + dx2, rY + dy2);
          ctx.stroke();
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Peak Callout: Γ_max = 1.9225 (仅 2.63% 保费) when probe reaches S=3.00
        // ---------------------------------------------------------------------
        var peakHitTime = 4.70; // midpoint of [2.2, 7.2] when sProbe crosses 3.00
        if (t >= peakHitTime) {
          var pkAlpha = easeOutCubic(seg(t, peakHitTime, peakHitTime + 0.65));
          var peakY = mapYG(1.9225);

          ctx.save();
          ctx.globalAlpha = pkAlpha;
          // Peak dot on ATM Gamma(S) at S = 3.00
          ctx.fillStyle = C.put;
          ctx.strokeStyle = C.hedged;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(spotX, peakY, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Clean callout pill to the right of the peak (never overlaps curves or top gridline)
          var boxX = spotX + 26;
          var boxY = peakY - 10;
          var boxW = 118;
          var boxH = 24;
          ctx.strokeStyle = 'rgba(167,139,250,0.65)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(spotX + 5, peakY);
          ctx.lineTo(boxX, boxY + boxH * 0.5);
          ctx.stroke();

          drawPill(ctx, boxX, boxY, boxW, boxH, C.panel, 'rgba(167,139,250,0.72)', 5);
          drawMathSafe(ctx, '\\Gamma_{\\max} = 1.9225', boxX + boxW * 0.5, boxY + boxH * 0.5 + 0.5, {
            size: 12, color: C.put, align: 'center', weight: 'bold'
          });
          ctx.restore();
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : this);
