/**
 * Scene 40 (#w-sharpe-cvar-gauge): 夏普仪表与左尾压缩
 * Anti-PPT Iron Law + Physical Tail Compression (zoom = 1.0)
 *
 * Grounded in real 1,995-day empirical daily returns (2018-01-02 to 2026-03-26):
 *   Unhedged (510880 裸现货):  SR = 0.412 (OOS 0.793), VaR_95 = -1.67%, CVaR_95 = -2.54%
 *   Hedged   (动态对冲模型):   SR = 0.614 (OOS 0.887), VaR_95 = -1.47%, CVaR_95 = -2.26%
 *
 * Registers: window.SCENE_STUDIO['w-sharpe-cvar-gauge']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    pillBg: 'rgba(11, 15, 25, 0.95)',
    grid: 'rgba(148, 163, 184, 0.09)',
    axis: 'rgba(148, 163, 184, 0.38)',
    divider: 'rgba(148, 163, 184, 0.16)',
    spot: '#f7b731',
    spotDim: 'rgba(247, 183, 49, 0.42)',
    hedged: '#38bdf8',
    ivory: '#f8fafc',
    up: '#ef5350',
    upSoft: 'rgba(239, 83, 80, 0.34)',
    down: '#26a69a',
    downSoft: 'rgba(38, 166, 154, 0.24)',
    varLine: 'rgba(248, 250, 252, 0.92)',
    muted: '#64748b',
    label: '#94a3b8',
    text: '#e2e8f0'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  // Verified real 1,995-day empirical daily return KDE densities on r in [-4.8%, +3.2%] (step 0.1%, 81 pts)
  var R_MIN = -4.8;
  var R_MAX = 3.2;
  var R_STEP = 0.1;

  var KDE_SPOT = [
    0.0015, 0.0019, 0.0022, 0.0024, 0.0024, 0.0023, 0.0022, 0.0020, 0.0021, 0.0022,
    0.0027, 0.0033, 0.0042, 0.0052, 0.0064, 0.0076, 0.0088, 0.0100, 0.0113, 0.0129,
    0.0149, 0.0175, 0.0207, 0.0245, 0.0287, 0.0332, 0.0381, 0.0433, 0.0491, 0.0556,
    0.0630, 0.0714, 0.0813, 0.0930, 0.1070, 0.1240, 0.1444, 0.1686, 0.1966, 0.2277,
    0.2611, 0.2953, 0.3288, 0.3600, 0.3874, 0.4099, 0.4266, 0.4369, 0.4406, 0.4373,
    0.4275, 0.4116, 0.3906, 0.3657, 0.3383, 0.3095, 0.2805, 0.2521, 0.2249, 0.1994,
    0.1758, 0.1543, 0.1349, 0.1173, 0.1015, 0.0874, 0.0750, 0.0643, 0.0552, 0.0477,
    0.0415, 0.0363, 0.0317, 0.0275, 0.0236, 0.0199, 0.0165, 0.0134, 0.0107, 0.0084,
    0.0066
  ];

  var KDE_MODEL = [
    0.0008, 0.0010, 0.0012, 0.0012, 0.0012, 0.0011, 0.0009, 0.0008, 0.0008, 0.0010,
    0.0014, 0.0021, 0.0030, 0.0041, 0.0052, 0.0064, 0.0075, 0.0084, 0.0093, 0.0103,
    0.0117, 0.0135, 0.0158, 0.0186, 0.0218, 0.0252, 0.0291, 0.0336, 0.0390, 0.0454,
    0.0530, 0.0620, 0.0726, 0.0851, 0.1000, 0.1179, 0.1393, 0.1647, 0.1940, 0.2271,
    0.2630, 0.3005, 0.3380, 0.3737, 0.4059, 0.4333, 0.4544, 0.4683, 0.4740, 0.4709,
    0.4590, 0.4390, 0.4124, 0.3813, 0.3479, 0.3139, 0.2808, 0.2493, 0.2201, 0.1933,
    0.1693, 0.1480, 0.1290, 0.1119, 0.0964, 0.0822, 0.0693, 0.0579, 0.0482, 0.0401,
    0.0336, 0.0284, 0.0241, 0.0206, 0.0176, 0.0150, 0.0126, 0.0104, 0.0083, 0.0065,
    0.0050
  ];

  // Worst empirical crash-day quantiles (clipped into visible domain [-4.65%, -1.70%]) that physically pull inward
  var TAIL_DOTS_SPOT = [-4.55, -4.43, -4.38, -3.80, -3.52, -3.12, -2.84, -2.54, -2.18, -1.85];
  var TAIL_DOTS_MODEL = [-3.52, -3.46, -3.20, -3.18, -3.15, -2.72, -2.48, -2.26, -1.94, -1.62];

  // Exact verified metrics from 1,995-day backtest & docs/study_guide.md §4-5
  var METRICS = {
    spotVar: -1.67,
    modelVar: -1.47,
    spotCvar: -2.54,
    modelCvar: -2.26,
    spotSR: 0.4124,
    modelSR: 0.6137,
    spotOOS: 0.7927,
    modelOOS: 0.8867
  };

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

  function sampleArr(arr, r) {
    var idxF = (r - R_MIN) / R_STEP;
    if (idxF <= 0) return arr[0];
    var last = arr.length - 1;
    if (idxF >= last) return arr[last];
    var i0 = Math.floor(idxF);
    var frac = idxF - i0;
    return lerp(arr[i0], arr[i0 + 1], frac);
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, {
      size: o.size || 11,
      color: o.color || C.text,
      align: o.align || 'left',
      baseline: o.baseline || 'middle',
      weight: o.weight || '600',
      mono: true
    });
    return { width: 56, height: 14 };
  }

  function drawPill(ctx, x, y, w, h, rad, fill, stroke, lw) {
    var r = Math.min(rad || 6, w * 0.5, h * 0.5);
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
      ctx.lineWidth = lw || 1.25;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArrowHead(ctx, x, y, dirX, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - dirX * size, y - size * 0.55);
    ctx.lineTo(x - dirX * size, y + size * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sharpe-cvar-gauge'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var W = 720;
    var H = 400;

    return root.createStudioStage(el, {
      title: '夏普仪表与左尾压缩',
      height: H,
      duration: 10.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Cinema DOM subtitle (outside canvas) synced across 3 beats
        if (st && typeof st.setSubtitle === 'function') {
          if (p < 0.26) {
            st.setSubtitle('裸现货 1,995 日收益分布左尾宽阔：$\\text{VaR}_{95} = -1.67\\%$、$\\text{CVaR}_{95} = -2.54\\%$，夏普比率 $\\text{SR} = 0.412$。');
          } else if (p < 0.72) {
            st.setSubtitle('动态对冲物理压缩左尾：$\\text{CVaR}_{95}$ 与 $\\text{VaR}_{95}$ 同步右移，联动驱动右侧夏普指针攀升。');
          } else {
            st.setSubtitle('对冲落地：$\\text{CVaR}_{95}$ 收窄至 $-2.26\\%$、$\\text{VaR}_{95}$ 收窄至 $-1.47\\%$，全样本 $\\text{SR} = 0.614$（样本外 $0.887$）。');
          }
        }

        // Uniform zoom = 1.0 stage mapping (zero pan clipping at any viewport width)
        var scale = Math.min(w / W, h / H);
        var ox = (w - W * scale) * 0.5;
        var oy = (h - H * scale) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);

        // Coupled physical timeline:
        // p = 0.00..0.24 : Unhedged (裸现货) wide left tail & SR = 0.412
        // p = 0.24..0.72 : Physical left-tail compression morph (mid-flight at p = 0.55!)
        // p = 0.72..1.00 : Settled Hedged (动态对冲) truncated tail & SR = 0.614 (OOS 0.887)
        var morph = easeInOutCubic(seg(p, 0.24, 0.72));
        var settle = easeOutCubic(seg(p, 0.72, 0.86));
        var pulsePhase = (p * 3.4) % 1;

        var curVar = lerp(METRICS.spotVar, METRICS.modelVar, morph);
        var curCvar = lerp(METRICS.spotCvar, METRICS.modelCvar, morph);
        var curSR = lerp(METRICS.spotSR, METRICS.modelSR, morph);
        var curOOS = lerp(METRICS.spotOOS, METRICS.modelOOS, morph);

        // =====================================================================
        // LEFT / MAIN ZONE: Real 1,995-Day Return Distribution + Tail Compression
        // =====================================================================
        var pL = 54;
        var pT = 44;
        var pw = 412;
        var ph = 296;
        var yBase = pT + ph; // 340
        var yMax = 0.58;

        function mapX(r) {
          return pL + ((r - R_MIN) / (R_MAX - R_MIN)) * pw;
        }

        function mapY(d) {
          return yBase - (d / yMax) * ph;
        }

        function curDensity(r) {
          return lerp(sampleArr(KDE_SPOT, r), sampleArr(KDE_MODEL, r), morph);
        }

        // Top micro-tags (0-4 chars + math)
        drawTag(ctx, '日收益', pL, 20, { size: 12.5, color: C.text, align: 'left', weight: '700' });
        drawMathSafe(ctx, 'N=1995', pL + 46, 20, { size: 10.5, color: C.muted, align: 'left', baseline: 'middle' });

        // Active mode micro-tag pill at top-right of distribution plot (0-4 chars)
        var modeColor = morph < 0.5 ? C.spot : C.hedged;
        var modeLabel = morph < 0.5 ? '裸现货' : '动态对冲';
        drawPill(ctx, pL + pw - 86, 9, 86, 22, 11, C.pillBg, modeColor, 1.2);
        ctx.fillStyle = modeColor;
        ctx.beginPath();
        ctx.arc(pL + pw - 74, 20, 3.5, 0, Math.PI * 2);
        ctx.fill();
        drawTag(ctx, modeLabel, pL + pw - 37, 20, { size: 11, color: modeColor, align: 'center', weight: '700' });

        // Gridlines & Full Y-ticks (visible from t = 0)
        var yTicks = [0.0, 0.1, 0.2, 0.3, 0.4, 0.5];
        ctx.save();
        for (var yi = 0; yi < yTicks.length; yi++) {
          var yv = yTicks[yi];
          var gy = mapY(yv);
          ctx.strokeStyle = yi === 0 ? C.axis : C.grid;
          ctx.lineWidth = yi === 0 ? 1.25 : 1;
          ctx.beginPath();
          ctx.moveTo(pL, gy);
          ctx.lineTo(pL + pw, gy);
          ctx.stroke();

          // Y tick mark
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pL - 4, gy);
          ctx.lineTo(pL, gy);
          ctx.stroke();

          drawMathSafe(ctx, yv.toFixed(1), pL - 8, gy, {
            size: 10, color: C.label, align: 'right', baseline: 'middle'
          });
        }
        drawTag(ctx, '密度', pL - 8, pT - 10, { size: 10, color: C.muted, align: 'right', weight: '600' });

        // Vertical gridlines & Full X-ticks (-4% .. +3%, visible from t = 0)
        var xTicks = [-4, -3, -2, -1, 0, 1, 2, 3];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var xv = xTicks[xi];
          var gx = mapX(xv);
          ctx.strokeStyle = xv === 0 ? 'rgba(148, 163, 184, 0.24)' : C.grid;
          ctx.lineWidth = xv === 0 ? 1.15 : 1;
          if (xv === 0) ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(gx, pT);
          ctx.lineTo(gx, yBase);
          ctx.stroke();
          ctx.setLineDash([]);

          // X tick mark
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx, yBase);
          ctx.lineTo(gx, yBase + 4);
          ctx.stroke();

          var xExpr = (xv > 0 ? '+' : '') + xv + '\\%';
          drawMathSafe(ctx, xExpr, gx, yBase + 16, {
            size: 10, color: xv === 0 ? C.text : C.label, align: 'center', baseline: 'middle'
          });
        }

        // Y-axis spine
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(pL, pT);
        ctx.lineTo(pL, yBase);
        ctx.stroke();
        ctx.restore();

        // 1) Compressed/Saved Tail Difference Ribbon (visible as morph > 0.02)
        // Shows exact probability mass shaved off the extreme left tail (KS > K_cur for r < -1.1%)
        if (morph > 0.02) {
          ctx.save();
          ctx.globalAlpha = clamp01(morph * 1.15);
          ctx.beginPath();
          var rCutEnd = -1.1;
          var stepsDiff = 48;
          for (var di = 0; di <= stepsDiff; di++) {
            var rd = lerp(R_MIN, rCutEnd, di / stepsDiff);
            var px = mapX(rd);
            var py = mapY(sampleArr(KDE_SPOT, rd));
            if (di === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          for (var dj = stepsDiff; dj >= 0; dj--) {
            var rd2 = lerp(R_MIN, rCutEnd, dj / stepsDiff);
            var px2 = mapX(rd2);
            var py2 = mapY(Math.min(sampleArr(KDE_SPOT, rd2), curDensity(rd2)));
            ctx.lineTo(px2, py2);
          }
          ctx.closePath();
          ctx.fillStyle = C.downSoft;
          ctx.fill();
          ctx.restore();
        }

        // 2) Active 5% Left Tail Shaded Region (r <= curVar) — physically narrows & compresses!
        ctx.save();
        var tailGrad = ctx.createLinearGradient(mapX(R_MIN), yBase, mapX(curVar), yBase);
        tailGrad.addColorStop(0, 'rgba(239, 83, 80, 0.14)');
        tailGrad.addColorStop(0.55, 'rgba(239, 83, 80, 0.34)');
        tailGrad.addColorStop(1, 'rgba(239, 83, 80, 0.50)');
        ctx.fillStyle = tailGrad;
        ctx.beginPath();
        ctx.moveTo(mapX(R_MIN), yBase);
        var nTail = 52;
        for (var ti = 0; ti <= nTail; ti++) {
          var rt = lerp(R_MIN, curVar, ti / nTail);
          ctx.lineTo(mapX(rt), mapY(curDensity(rt)));
        }
        ctx.lineTo(mapX(curVar), yBase);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 3) Main Body Subtle Under-Fill (r >= curVar)
        ctx.save();
        var bodyGrad = ctx.createLinearGradient(0, pT + 30, 0, yBase);
        if (morph < 0.5) {
          bodyGrad.addColorStop(0, 'rgba(247, 183, 49, 0.16)');
          bodyGrad.addColorStop(1, 'rgba(247, 183, 49, 0.02)');
        } else {
          bodyGrad.addColorStop(0, 'rgba(56, 189, 248, 0.19)');
          bodyGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
        }
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(mapX(curVar), yBase);
        var nBody = 76;
        for (var bi = 0; bi <= nBody; bi++) {
          var rb = lerp(curVar, R_MAX, bi / nBody);
          ctx.lineTo(mapX(rb), mapY(curDensity(rb)));
        }
        ctx.lineTo(mapX(R_MAX), yBase);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 4) Unhedged Ghost Outline (dashed golden reference left behind as morph progresses)
        if (morph > 0.02) {
          ctx.save();
          ctx.globalAlpha = clamp01(morph * 0.85) * 0.62;
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (var gi = 0; gi < KDE_SPOT.length; gi++) {
            var rg = R_MIN + gi * R_STEP;
            var gx2 = mapX(rg);
            var gy2 = mapY(KDE_SPOT[gi]);
            if (gi === 0) ctx.moveTo(gx2, gy2);
            else ctx.lineTo(gx2, gy2);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // 5) Live Morphing Distribution Curve (amber -> cyan-ivory)
        ctx.save();
        var curveR = Math.round(lerp(247, 56, morph));
        var curveG = Math.round(lerp(183, 189, morph));
        var curveB = Math.round(lerp(49, 248, morph));
        ctx.strokeStyle = 'rgb(' + curveR + ',' + curveG + ',' + curveB + ')';
        ctx.lineWidth = 2.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (var ki = 0; ki < KDE_SPOT.length; ki++) {
          var rk = R_MIN + ki * R_STEP;
          var dk = lerp(KDE_SPOT[ki], KDE_MODEL[ki], morph);
          var kx = mapX(rk);
          var ky = mapY(dk);
          if (ki === 0) ctx.moveTo(kx, ky);
          else ctx.lineTo(kx, ky);
        }
        ctx.stroke();
        ctx.restore();

        // 6) Empirical Worst Crash-Day Droplets along baseline (physically slide right)
        ctx.save();
        for (var ei = 0; ei < TAIL_DOTS_SPOT.length; ei++) {
          var rDot = lerp(TAIL_DOTS_SPOT[ei], TAIL_DOTS_MODEL[ei], morph);
          var dxDot = mapX(rDot);
          var dyDot = yBase - 4.5;
          // Ghost origin tick
          if (morph > 0.05) {
            ctx.fillStyle = 'rgba(247, 183, 49, 0.25)';
            ctx.beginPath();
            ctx.arc(mapX(TAIL_DOTS_SPOT[ei]), dyDot, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = rDot <= curVar ? C.up : C.down;
          ctx.beginPath();
          ctx.arc(dxDot, dyDot, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 7) Physical Rightward Tail-Compression Force Arrows (during morph & settled)
        if (morph > 0.04) {
          var arrowAlpha = clamp01(morph * 1.4);
          var xOldCvar = mapX(METRICS.spotCvar);
          var xNowCvar = mapX(curCvar);
          var pushY = yBase - 86;

          ctx.save();
          ctx.globalAlpha = arrowAlpha;

          // Ghost reference stub at old CVaR (-2.54%)
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = 'rgba(247, 183, 49, 0.48)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(xOldCvar, pushY - 26);
          ctx.lineTo(xOldCvar, yBase);
          ctx.stroke();
          ctx.setLineDash([]);

          // Teal compression push arrow pushing the left tail wall rightward
          var arrowX1 = mapX(-3.65);
          var arrowX2 = xNowCvar - 6;
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(arrowX1, pushY);
          ctx.lineTo(arrowX2 - 5, pushY);
          ctx.stroke();
          drawArrowHead(ctx, arrowX2, pushY, 1, 6.5, C.down);

          // Micro-tag above arrow (4 chars max)
          drawTag(ctx, '左尾压缩', (arrowX1 + arrowX2) * 0.5, pushY - 14, {
            size: 10.5, color: C.down, align: 'center', weight: '700'
          });
          ctx.restore();
        }

        // 8) Sliding Vertical Dividers: CVaR_95 (red solid) & VaR_95 (white dashed)
        var xCvar = mapX(curCvar);
        var xVar = mapX(curVar);
        var lineTop = 48;

        // Red solid CVaR_95 divider
        ctx.save();
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(xCvar, lineTop);
        ctx.lineTo(xCvar, yBase);
        ctx.stroke();

        // Intersection dot on curve for CVaR
        ctx.fillStyle = C.up;
        ctx.beginPath();
        ctx.arc(xCvar, mapY(curDensity(curCvar)), 3.8, 0, Math.PI * 2);
        ctx.fill();

        // White dashed VaR_95 divider
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = C.varLine;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(xVar, lineTop);
        ctx.lineTo(xVar, yBase);
        ctx.stroke();
        ctx.setLineDash([]);

        // Intersection dot on curve for VaR
        ctx.fillStyle = C.ivory;
        ctx.beginPath();
        ctx.arc(xVar, mapY(curDensity(curVar)), 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 9) STRICT NON-OVERLAPPING OPAQUE PILLS (ZERO line-through-text!)
        //    - CVaR_95 pill cleanly to the LEFT of the red solid line
        //    - VaR_95 pill cleanly to the RIGHT of the white dashed line
        var pillY = 48;
        var pillH = 36;
        var cvarPillW = 80;
        var varPillW = 78;
        var pillGap = 8;

        // CVaR_95 Pill (strictly LEFT of xCvar, right edge = xCvar - 8)
        var cvarPillX = xCvar - pillGap - cvarPillW;
        drawPill(ctx, cvarPillX, pillY, cvarPillW, pillH, 7, C.pillBg, C.up, 1.35);
        // Short leader tick connecting pill right edge to red solid line
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cvarPillX + cvarPillW, pillY + pillH * 0.5);
        ctx.lineTo(xCvar, pillY + pillH * 0.5);
        ctx.stroke();

        drawMathSafe(ctx, '\\text{CVaR}_{95}', cvarPillX + cvarPillW * 0.5, pillY + 11, {
          size: 10.5, color: C.up, align: 'center', baseline: 'middle', weight: 'bold'
        });
        drawMathSafe(ctx, curCvar.toFixed(2) + '\\%', cvarPillX + cvarPillW * 0.5, pillY + 26, {
          size: 11.5, color: '#fca5a5', align: 'center', baseline: 'middle', weight: 'bold'
        });

        // VaR_95 Pill (strictly RIGHT of xVar, left edge = xVar + 8)
        var varPillX = xVar + pillGap;
        drawPill(ctx, varPillX, pillY, varPillW, pillH, 7, C.pillBg, 'rgba(248, 250, 252, 0.72)', 1.25);
        // Short leader tick connecting pill left edge to white dashed line
        ctx.strokeStyle = C.varLine;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xVar, pillY + pillH * 0.5);
        ctx.lineTo(varPillX, pillY + pillH * 0.5);
        ctx.stroke();

        drawMathSafe(ctx, '\\text{VaR}_{95}', varPillX + varPillW * 0.5, pillY + 11, {
          size: 10.5, color: C.ivory, align: 'center', baseline: 'middle', weight: 'bold'
        });
        drawMathSafe(ctx, curVar.toFixed(2) + '\\%', varPillX + varPillW * 0.5, pillY + 26, {
          size: 11.5, color: C.text, align: 'center', baseline: 'middle', weight: 'bold'
        });

        // Subtle settled delta tag in open right sky above curve (0-4 chars + math)
        if (settle > 0.02) {
          ctx.save();
          ctx.globalAlpha = settle;
          var dxBox = pL + pw - 92;
          var dyBox = 110;
          drawMathSafe(ctx, '\\Delta\\text{CVaR}=+0.28\\%', pL + pw - 4, dyBox, {
            size: 10.5, color: C.down, align: 'right', baseline: 'middle', weight: 'bold'
          });
          drawMathSafe(ctx, '\\Delta\\text{VaR}=+0.20\\%', pL + pw - 4, dyBox + 18, {
            size: 10.5, color: C.hedged, align: 'right', baseline: 'middle', weight: 'bold'
          });
          // Ghost legend micro-tag
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(dxBox + 22, dyBox + 38);
          ctx.lineTo(dxBox + 42, dyBox + 38);
          ctx.stroke();
          ctx.setLineDash([]);
          drawTag(ctx, '裸现货', pL + pw - 4, dyBox + 38, {
            size: 10, color: C.spot, align: 'right', weight: '600'
          });
          ctx.restore();
        }

        // =====================================================================
        // COUPLING CONDUIT: Left Tail Compression -> Right Sharpe Dial
        // =====================================================================
        var divX = 484;
        ctx.save();
        ctx.strokeStyle = C.divider;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(divX, 24);
        ctx.lineTo(divX, 376);
        ctx.stroke();

        // Active coupling link across divider at gauge hub height
        var linkY = 224;
        var linkX1 = pL + pw + 2;
        var linkX2 = 518;
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = morph > 0.04 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(linkX1, linkY);
        ctx.lineTo(linkX2 - 4, linkY);
        ctx.stroke();
        ctx.setLineDash([]);
        drawArrowHead(ctx, linkX2, linkY, 1, 5.5, morph > 0.04 ? C.hedged : C.muted);

        // Energy pulse bead traveling from distribution to Sharpe dial during morph
        if (morph > 0.02 && morph < 0.99) {
          var bx = lerp(linkX1, linkX2 - 4, pulsePhase);
          ctx.fillStyle = C.hedged;
          ctx.beginPath();
          ctx.arc(bx, linkY, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // =====================================================================
        // RIGHT ZONE: Connected Live Sharpe Dial (0.412 -> 0.614, OOS 0.793 -> 0.887)
        // =====================================================================
        var gCx = 608;
        var gCy = 224;
        var gR = 72;
        var gRoos = 82;

        // Top micro-tag (4 chars)
        drawTag(ctx, '夏普比率', gCx, 20, { size: 12.5, color: C.text, align: 'center', weight: '700' });

        function srToAngle(sr) {
          // Semicircle from left (PI, SR=0.0) to right (2*PI, SR=1.0)
          return Math.PI + clamp01(sr) * Math.PI;
        }

        // Background dial track (0.0 .. 1.0)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(gCx, gCy, gR, Math.PI, Math.PI * 2);
        ctx.stroke();

        // Baseline unhedged arc (0.0 -> 0.412) in warm amber
        ctx.strokeStyle = 'rgba(247, 183, 49, 0.48)';
        ctx.lineWidth = 11;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.arc(gCx, gCy, gR, Math.PI, srToAngle(METRICS.spotSR));
        ctx.stroke();

        // Live gain arc (0.412 -> curSR) in glowing cyan
        if (curSR > METRICS.spotSR + 0.002) {
          var arcGrad = ctx.createLinearGradient(gCx - gR, gCy, gCx + gR, gCy);
          arcGrad.addColorStop(0, C.spot);
          arcGrad.addColorStop(0.5, C.hedged);
          arcGrad.addColorStop(1, C.down);
          ctx.strokeStyle = arcGrad;
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.arc(gCx, gCy, gR, srToAngle(METRICS.spotSR), srToAngle(curSR));
          ctx.stroke();
        }

        // Outer thin companion OOS track & live marker (0.793 -> 0.887)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(gCx, gCy, gRoos, Math.PI, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = C.down;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(gCx, gCy, gRoos, srToAngle(METRICS.spotOOS), srToAngle(curOOS));
        ctx.stroke();

        // OOS live dot on outer arc
        var oosAng = srToAngle(curOOS);
        ctx.fillStyle = C.down;
        ctx.beginPath();
        ctx.arc(gCx + Math.cos(oosAng) * gRoos, gCy + Math.sin(oosAng) * gRoos, 4.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.bg;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();

        // Full dial scale ticks (0.0, 0.2, 0.4, 0.6, 0.8, 1.0) visible from t = 0
        var dialTicks = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0];
        ctx.save();
        for (var di2 = 0; di2 < dialTicks.length; di2++) {
          var sv = dialTicks[di2];
          var ang = srToAngle(sv);
          var ca = Math.cos(ang);
          var sa = Math.sin(ang);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(gCx + ca * (gR - 9), gCy + sa * (gR - 9));
          ctx.lineTo(gCx + ca * (gR + 6), gCy + sa * (gR + 6));
          ctx.stroke();

          var lx, ly;
          if (sv === 0.0) {
            lx = gCx - gR;
            ly = gCy + 14;
          } else if (sv === 1.0) {
            lx = gCx + gR;
            ly = gCy + 14;
          } else {
            lx = gCx + ca * (gR + 24);
            ly = gCy + sa * (gR + 24);
          }
          drawMathSafe(ctx, sv.toFixed(1), lx, ly, {
            size: 9.5, color: C.label, align: 'center', baseline: 'middle'
          });
        }

        // Reference notches at exact 0.412 (裸现货) and 0.614 (动态对冲)
        var refMarks = [
          { v: METRICS.spotSR, col: C.spot },
          { v: METRICS.modelSR, col: C.hedged }
        ];
        for (var ri = 0; ri < refMarks.length; ri++) {
          var rAng = srToAngle(refMarks[ri].v);
          ctx.strokeStyle = refMarks[ri].col;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(gCx + Math.cos(rAng) * (gR - 11), gCy + Math.sin(rAng) * (gR - 11));
          ctx.lineTo(gCx + Math.cos(rAng) * (gR + 8), gCy + Math.sin(rAng) * (gR + 8));
          ctx.stroke();
        }
        ctx.restore();

        // Live Sharpe Needle coupled directly to tail compression morph
        var nAng = srToAngle(curSR);
        var needleLen = gR - 14;
        var nx = gCx + Math.cos(nAng) * needleLen;
        var ny = gCy + Math.sin(nAng) * needleLen;
        var needleCol = morph < 0.5 ? C.spot : C.ivory;

        ctx.save();
        ctx.shadowColor = morph < 0.5 ? 'rgba(247, 183, 49, 0.55)' : 'rgba(56, 189, 248, 0.65)';
        ctx.shadowBlur = 8;
        ctx.strokeStyle = needleCol;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gCx - Math.cos(nAng) * 10, gCy - Math.sin(nAng) * 10);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.restore();

        // Needle pivot hub
        ctx.save();
        ctx.fillStyle = needleCol;
        ctx.beginPath();
        ctx.arc(gCx, gCy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.bg;
        ctx.beginPath();
        ctx.arc(gCx, gCy, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Clean Open Telemetry below Pivot (ZERO static bottom text capsule!)
        drawMathSafe(ctx, '\\text{SR} = ' + curSR.toFixed(3), gCx, gCy + 34, {
          size: 19, color: morph < 0.5 ? C.spot : C.ivory, align: 'center', baseline: 'middle', weight: 'bold'
        });

        // Small live state micro-tag + delta lift
        if (morph < 0.15) {
          drawTag(ctx, '裸现货', gCx, gCy + 60, { size: 11.5, color: C.spot, align: 'center', weight: '700' });
        } else {
          drawTag(ctx, '动态对冲', gCx - 26, gCy + 60, { size: 11.5, color: C.hedged, align: 'center', weight: '700' });
          drawMathSafe(ctx, '+' + (curSR - METRICS.spotSR).toFixed(3), gCx + 28, gCy + 60, {
            size: 11, color: C.down, align: 'center', baseline: 'middle', weight: 'bold'
          });
        }

        // Subtle divider + OOS companion readout (open typography, zero card border)
        ctx.strokeStyle = C.divider;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gCx - 66, gCy + 80);
        ctx.lineTo(gCx + 66, gCy + 80);
        ctx.stroke();

        ctx.fillStyle = C.down;
        ctx.beginPath();
        ctx.arc(gCx - 54, gCy + 98, 3.2, 0, Math.PI * 2);
        ctx.fill();
        drawTag(ctx, '样本外', gCx - 30, gCy + 98, { size: 10.5, color: C.label, align: 'center', weight: '600' });
        drawMathSafe(ctx, '\\text{SR}=' + curOOS.toFixed(3), gCx + 26, gCy + 98, {
          size: 11.5, color: C.down, align: 'center', baseline: 'middle', weight: 'bold'
        });

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
