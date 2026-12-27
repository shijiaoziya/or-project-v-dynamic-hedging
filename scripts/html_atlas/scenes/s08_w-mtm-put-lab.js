/**
 * Scene 08 Studio (#w-mtm-put-lab) — 会弯的保护线
 * 2-Pane Connected Stage (zoom = 1.0, ZERO PPT boxes/cards, full axes from t=0):
 *   - Top Pane: Live 510050 TV K-lines (window.drawTVCandles) oscillating above Strike K = 2.80,
 *               then plunging through the glowing horizontal K = 2.80 threshold line and breakeven
 *               K - P_0 = 2.72 down to 2.40.
 *   - Bottom Pane: Connected physical bent-rod hockey stick (\max(K - S, 0) - P_0) + smooth BS MTM
 *               curve, mechanically hinged at (K = 2.80, -P_0 = -0.08):
 *               • S > K: glides safely on the bounded max-loss -P_0 floor while linear futures bleeds.
 *               • S drops below K (2.80 -> 2.40): bent rod physically flexes with spring recoil &
 *                 launches upward, igniting the live 损益平衡点 K-P_0 spark at S = 2.72, PnL = 0,
 *                 and driving steeper Delta_P -> -1.00 up to +0.32!
 *
 * Registers: window.SCENE_STUDIO['w-mtm-put-lab']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',      // Gold spark / breakeven / tangent
    fut: '#38bdf8',       // Cyan linear futures reference
    put: '#c084fc',       // Radiant violet put / bent-rod hockey stick
    putHi: '#e9d5ff',     // Highlight core of energized rod
    up: '#ef5350',        // A-share red (up / profit)
    down: '#26a69a',      // A-share green (down / crash)
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.36)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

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

  function normPdf(x) {
    return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  }

  function normCdf(x) {
    var s = x < 0 ? -1 : 1;
    var ax = Math.abs(x) / Math.SQRT2;
    var t = 1.0 / (1.0 + 0.3275911 * ax);
    var y = 1.0 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
    return 0.5 * (1.0 + s * y);
  }

  function bsPut(S, K, r, vol, tau) {
    var safeT = Math.max(tau, 1e-6);
    var rt = vol * Math.sqrt(safeT);
    var d1 = (Math.log(S / K) + (r + 0.5 * vol * vol) * safeT) / rt;
    var d2 = d1 - rt;
    var price = K * Math.exp(-r * safeT) * normCdf(-d2) - S * normCdf(-d1);
    var delta = normCdf(d1) - 1.0;
    var gamma = normPdf(d1) / (S * rt);
    return { price: price, delta: delta, gamma: gamma };
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawDarkPill(ctx, x, y, w, h, strokeColor) {
    var r = 4;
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
    ctx.fillStyle = 'rgba(11, 15, 25, 0.88)';
    ctx.fill();
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts || {});
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, opts);
    }
  }

  // Option parameters anchored cleanly at K = 2.80, P_0 = 0.0800 -> K - P_0 = 2.7200
  var K = 2.80;
  var R = 0.02;
  var TAU = 30 / 252;
  var VOL = 0.2169; // Gives exact ATM BS put price P_0 = 0.0800
  var P0 = bsPut(K, K, R, VOL, TAU).price; // ~0.0800
  var BE = K - P0; // ~2.7200

  // Deterministic 40-bar realistic 510050 GBM TV K-line series via window.genBrownianCandles:
  //   Seg 1 (bars 0..12):  Choppy rally above Strike K = 2.80 up to 3.04 (tests -P_0 floor)
  //   Seg 2 (bars 13..19): Rollover & decisive breakdown slicing K = 2.80
  //   Seg 3 (bars 20..25): Retest & plunge across breakeven K - P_0 = 2.72 (spark at p ~ 0.55)
  //   Seg 4 (bars 26..39): High-vol crash cascade down to 2.40 (hockey stick launch by p = 0.90)
  function buildGbm510050Series() {
    var gen = typeof root.genBrownianCandles === 'function' ? root.genBrownianCandles : null;
    if (!gen) {
      // Minimal deterministic GBM fallback if math_canvas.js helper not yet loaded
      var fb = [];
      var anchors = [
        [0, 2.86], [12, 3.04], [19, 2.79], [25, 2.71], [38, 2.40], [39, 2.40]
      ];
      var prev = 2.86;
      for (var i = 0; i < 40; i++) {
        var segIdx = 0;
        while (segIdx < anchors.length - 2 && i > anchors[segIdx + 1][0]) segIdx++;
        var a0 = anchors[segIdx], a1 = anchors[segIdx + 1];
        var u = a1[0] > a0[0] ? (i - a0[0]) / (a1[0] - a0[0]) : 1;
        var wobble = Math.sin(i * 2.1) * 0.014;
        var cl = clamp(lerp(a0[1], a1[1], u) + (i === 38 || i === 39 ? 0 : wobble), 2.38, 3.08);
        var op = prev;
        fb.push({ o: op, h: Math.max(op, cl) + 0.012, l: Math.min(op, cl) - 0.012, c: cl });
        prev = cl;
      }
      return fb;
    }

    var s1 = gen(16, { start: 2.86, end: 3.04, vol: 0.0110, seed: 51005011 });
    var s2 = gen(8, {
      start: s1[s1.length - 1].c,
      end: 2.785,
      vol: 0.0130,
      seed: 51005022,
      shocks: [{ idx: 7, ret: -0.022 }]
    });
    var s3 = gen(6, {
      start: s2[s2.length - 1].c,
      end: 2.712,
      vol: 0.0115,
      seed: 51005033,
      shocks: [{ idx: 5, ret: -0.016 }]
    });
    var s4 = gen(13, {
      start: s3[s3.length - 1].c,
      end: 2.400,
      vol: 0.0160,
      seed: 51005044,
      shocks: [{ idx: 0, ret: -0.008 }, { idx: 4, ret: -0.026 }, { idx: 9, ret: -0.024 }]
    });
    // Final holding bar at 2.40 so p = 0.90..1.00 holds cleanly on the crash floor
    var lastBar = { o: 2.406, h: 2.426, l: 2.384, c: 2.400 };
    var all = s1.concat(s2, s3, s4, [lastBar]);

    // Ensure every OHLC stays cleanly inside Top Pane price bounds [2.36, 3.10]
    for (var j = 0; j < all.length; j++) {
      var b = all[j];
      b.o = clamp(b.o, 2.37, 3.09);
      b.c = clamp(b.c, 2.37, 3.09);
      b.h = clamp(Math.max(b.h, b.o, b.c), 2.37, 3.105);
      b.l = clamp(Math.min(b.l, b.o, b.c), 2.355, 3.09);
    }
    var penult = all.length - 2;
    all[penult].c = 2.400;
    all[penult].l = Math.min(all[penult].l, 2.388);
    all[penult].h = Math.max(all[penult].h, all[penult].o, 2.400);
    return all;
  }

  function findFirstCrossBelow(candles, level, startSearch) {
    for (var i = startSearch || 0; i < candles.length; i++) {
      if (candles[i].c < level) return i;
    }
    return candles.length - 1;
  }

  function samplePriceAt(candles, fIdx) {
    var total = candles.length;
    var clamped = clamp(fIdx, 0, total - 1);
    var idx0 = Math.floor(clamped);
    var idx1 = Math.min(total - 1, idx0 + 1);
    var frac = clamped - idx0;
    var c0 = candles[idx0];
    var c1 = candles[idx1];
    if (idx0 === idx1 || frac < 1e-4) {
      return { idx: idx0, frac: 0, price: c0.c, barXIdx: idx0 };
    }
    var curClose = lerp(c1.o, c1.c, frac);
    return { idx: idx1, frac: frac, price: curClose, barXIdx: idx1 };
  }

  function buildLiveCandles(candles, fIdx) {
    var total = candles.length;
    var clamped = clamp(fIdx, 0, total - 1);
    var idx0 = Math.floor(clamped);
    var frac = clamped - idx0;
    var out = candles.slice(0, idx0 + 1);
    if (frac > 1e-3 && idx0 + 1 < total) {
      var nextBar = candles[idx0 + 1];
      var liveC = lerp(nextBar.o, nextBar.c, frac);
      var liveH = Math.max(nextBar.o, liveC, lerp(nextBar.o, nextBar.h, frac));
      var liveL = Math.min(nextBar.o, liveC, lerp(nextBar.o, nextBar.l, frac));
      out.push({ o: nextBar.o, h: liveH, l: liveL, c: liveC });
    }
    return out;
  }

  function drawSparkBurst(ctx, cx, cy, intensity, phase) {
    if (intensity <= 0.01) return;
    ctx.save();
    // Soft radial bloom
    var bloomR = 14 + 22 * intensity;
    var grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, bloomR);
    grad.addColorStop(0, 'rgba(254, 240, 138, ' + (0.92 * intensity).toFixed(3) + ')');
    grad.addColorStop(0.35, 'rgba(247, 183, 49, ' + (0.55 * intensity).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(247, 183, 49, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, bloomR, 0, Math.PI * 2);
    ctx.fill();

    // Expanding shockwave ring
    var ringR = 5 + 24 * clamp01(phase);
    var ringA = (1 - clamp01(phase)) * intensity;
    if (ringA > 0.02) {
      ctx.strokeStyle = 'rgba(253, 224, 71, ' + ringA.toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 8 crisp starburst rays + flying ember sparks
    var rayCount = 8;
    for (var i = 0; i < rayCount; i++) {
      var ang = (i / rayCount) * Math.PI * 2 + phase * 0.45;
      var innerR = 3.5 + 4 * phase;
      var outerR = innerR + (i % 2 === 0 ? 13 : 8) * intensity;
      ctx.strokeStyle = i % 2 === 0
        ? 'rgba(254, 249, 195, ' + (0.95 * intensity).toFixed(3) + ')'
        : 'rgba(247, 183, 49, ' + (0.80 * intensity).toFixed(3) + ')';
      ctx.lineWidth = i % 2 === 0 ? 1.7 : 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();
    }

    // Bright hot core
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.6 + 1.4 * intensity, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAct0Definition(ctx, p0, t) {
    // Crisp entrance (0..0.28), long steady display (0.28..0.88), clean fade-out (0.88..1.00)
    var fadeOut = 1.0 - easeOutCubic(seg(p0, 0.88, 1.00));
    if (fadeOut <= 0.005) return;

    var pAxis = easeOutCubic(seg(p0, 0.00, 0.16));
    var pKink = easeOutCubic(seg(p0, 0.06, 0.26));
    var pSlope = easeOutCubic(seg(p0, 0.18, 0.36));
    var pTerm1 = easeOutCubic(seg(p0, 0.02, 0.18));
    var pTerm2 = easeOutCubic(seg(p0, 0.10, 0.26));
    var pTerm3 = easeOutCubic(seg(p0, 0.18, 0.34));

    ctx.save();
    ctx.globalAlpha *= fadeOut;

    // -------------------------------------------------------------------------
    // Left Open-Axis Geometry: European Put Kink & Smooth Tangent Slope
    // -------------------------------------------------------------------------
    var A = { x: 64, y: 58, w: 320, h: 292 };
    var S_LO = 2.34, S_HI = 3.12;
    var Y_LO = -0.18, Y_HI = 0.40;

    function ax(sVal) {
      return A.x + ((sVal - S_LO) / (S_HI - S_LO)) * A.w;
    }
    function ay(v) {
      return A.y + A.h - ((v - Y_LO) / (Y_HI - Y_LO)) * A.h;
    }

    var xK = ax(K);
    var xBE = ax(BE);
    var yZero = ay(0);
    var yFl = ay(-P0);

    // Subtle horizontal grid & zero line
    ctx.save();
    ctx.globalAlpha *= pAxis;
    var yTicks = [-0.08, 0.00, 0.16, 0.32];
    for (var yi = 0; yi < yTicks.length; yi++) {
      var yv = yTicks[yi];
      var gy = ay(yv);
      var isZ = Math.abs(yv) < 1e-4;
      var isFl = Math.abs(yv + 0.08) < 1e-4;
      ctx.strokeStyle = isZ ? 'rgba(248, 250, 252, 0.32)' : C.grid;
      ctx.lineWidth = isZ ? 1.2 : 1;
      ctx.beginPath();
      ctx.moveTo(A.x, gy);
      ctx.lineTo(A.x + A.w, gy);
      ctx.stroke();

      var yStr = isZ ? '0.00' : ((yv > 0 ? '+' : '') + yv.toFixed(2));
      drawTag(ctx, yStr, A.x - 8, gy, {
        size: 10,
        color: isFl ? C.put : (isZ ? C.text : C.muted),
        align: 'right',
        mono: true,
        weight: (isFl || isZ) ? 'bold' : 'normal'
      });
    }

    // Strike vertical dashed guide at K = 2.80
    ctx.save();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xK, A.y);
    ctx.lineTo(xK, A.y + A.h);
    ctx.stroke();
    ctx.restore();

    // Open L-frame axes (zero card/box)
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(A.x, A.y + A.h);
    ctx.lineTo(A.x + A.w, A.y + A.h);
    ctx.stroke();

    // Axis symbols & X ticks (strictly inside [14, 706] x [14, 416])
    drawMathSafe(ctx, '\\Pi_T', A.x, A.y - 16, {
      size: 12.5, color: C.text, align: 'left', baseline: 'middle', weight: 'bold'
    });
    drawMathSafe(ctx, 'S_T', A.x + A.w + 8, A.y + A.h, {
      size: 12, color: C.text, align: 'left', baseline: 'middle'
    });
    drawTag(ctx, '2.40', ax(2.40), A.y + A.h + 15, {
      size: 10, color: C.muted, align: 'center', mono: true, weight: 'normal'
    });
    drawMathSafe(ctx, 'K = 2.80', xK, A.y + A.h + 15, {
      size: 10.5, color: C.put, align: 'center', baseline: 'middle', weight: 'bold'
    });
    drawTag(ctx, '3.05', ax(3.05), A.y + A.h + 15, {
      size: 10, color: C.muted, align: 'center', mono: true, weight: 'normal'
    });
    ctx.restore();

    // Bounded max-loss cushion (-P_0) on right of K
    if (pKink > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pKink;
      ctx.fillStyle = 'rgba(192, 132, 252, 0.11)';
      ctx.fillRect(xK, yZero, A.x + A.w - xK, yFl - yZero);

      ctx.strokeStyle = 'rgba(192, 132, 252, 0.26)';
      ctx.lineWidth = 1;
      for (var hx = xK + 5; hx < A.x + A.w - 4; hx += 12) {
        ctx.beginPath();
        ctx.moveTo(hx, yFl + 1);
        ctx.lineTo(hx - 6, yFl + 8);
        ctx.stroke();
      }

      // Expiry kink payoff line: max(K - S_T, 0) - P_0 (drawn left-to-right)
      var sEndDraw = lerp(2.38, 3.10, pKink);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.30)';
      ctx.lineWidth = 6.0;
      ctx.beginPath();
      ctx.moveTo(ax(2.38), ay((K - 2.38) - P0));
      if (sEndDraw <= K) {
        ctx.lineTo(ax(sEndDraw), ay((K - sEndDraw) - P0));
      } else {
        ctx.lineTo(xK, yFl);
        ctx.lineTo(ax(sEndDraw), yFl);
      }
      ctx.stroke();

      ctx.strokeStyle = C.put;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ax(2.38), ay((K - 2.38) - P0));
      if (sEndDraw <= K) {
        ctx.lineTo(ax(sEndDraw), ay((K - sEndDraw) - P0));
      } else {
        ctx.lineTo(xK, yFl);
        ctx.lineTo(ax(sEndDraw), yFl);
      }
      ctx.stroke();

      // Kink hinge pin at (K, -P_0)
      if (sEndDraw >= K - 0.01) {
        ctx.fillStyle = C.bg;
        ctx.strokeStyle = C.putHi;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(xK, yFl, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Clean -P_0 label tucked in open space inside right floor band
        drawMathSafe(ctx, '-P_0 = -0.08', A.x + A.w - 4, (yZero + yFl) * 0.5, {
          size: 10, color: C.putHi, align: 'right', baseline: 'middle', weight: 'bold'
        });
      }

      // Breakeven marker dot at (K - P_0, 0)
      if (sEndDraw >= BE) {
        ctx.fillStyle = C.spot;
        ctx.beginPath();
        ctx.arc(xBE, yZero, 3.6, 0, Math.PI * 2);
        ctx.fill();
        drawMathSafe(ctx, 'K - P_0', xBE - 8, yZero + 15, {
          size: 10, color: C.spot, align: 'right', baseline: 'middle'
        });
      }
      ctx.restore();
    }

    // Smooth BS MTM curve + live golden tangent bar illustrating Delta_P in [-1, 0]
    if (pSlope > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pSlope;
      ctx.beginPath();
      ctx.rect(A.x, A.y, A.w, A.h);
      ctx.clip();

      ctx.strokeStyle = 'rgba(233, 213, 255, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var ci = 0; ci <= 72; ci++) {
        var sc = lerp(S_LO, S_HI, ci / 72);
        var pc = bsPut(sc, K, R, VOL, TAU).price - P0;
        if (ci === 0) ctx.moveTo(ax(sc), ay(pc));
        else ctx.lineTo(ax(sc), ay(pc));
      }
      ctx.stroke();

      // Gentle tangent probe around S = 2.66 (cleanly in mid-upper curve, clear of K & BE)
      var probeWave = Math.sin(clamp01((p0 - 0.30) / 0.58) * Math.PI);
      var sProbe = lerp(2.74, 2.58, probeWave * 0.65 + 0.25);
      var gProbe = bsPut(sProbe, K, R, VOL, TAU);
      var pxP = ax(sProbe);
      var pyP = ay(gProbe.price - P0);
      var scY = A.h / (Y_HI - Y_LO);
      var scX = A.w / (S_HI - S_LO);
      var pxSl = -gProbe.delta * (scY / scX);
      var halfT = 32;
      var nrm = Math.sqrt(1 + pxSl * pxSl);
      var dxT = halfT / nrm;
      var dyT = (halfT * pxSl) / nrm;

      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = 'rgba(247, 183, 49, 0.55)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(pxP - dxT, pyP - dyT);
      ctx.lineTo(pxP + dxT, pyP + dyT);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = C.spot;
      ctx.strokeStyle = C.ivory;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pxP, pyP, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Crisp tangent slope callout in open upper-right of Left Pane (clear of curves)
      ctx.save();
      ctx.globalAlpha *= pSlope;
      drawMathSafe(ctx, '\\Delta_P = ' + gProbe.delta.toFixed(2), Math.min(A.x + A.w - 4, pxP + 16), Math.max(A.y + 16, pyP - 18), {
        size: 11, color: C.spot, align: 'left', baseline: 'middle', weight: 'bold'
      });
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Right Side: 3 Clean Open Term Definitions (ZERO PPT boxes/cards, ZERO banner)
    // -------------------------------------------------------------------------
    var rx = 424;

    // Term 1: Strike K & Upfront Premium P_0
    if (pTerm1 > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pTerm1;
      ctx.fillStyle = C.put;
      ctx.fillRect(rx, 74, 3, 46);
      drawMathSafe(ctx, 'K = 2.80,\\quad P_0 = 0.08', rx + 13, 86, {
        size: 14, color: C.putHi, align: 'left', baseline: 'middle', weight: 'bold'
      });
      drawTag(ctx, '行权价与期权权利金（亏损封顶）', rx + 13, 111, {
        size: 11.5, color: C.title, align: 'left', weight: 'normal'
      });
      ctx.restore();
    }

    // Term 2: Expiry Net Payoff Formula
    if (pTerm2 > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pTerm2;
      ctx.fillStyle = C.up;
      ctx.fillRect(rx, 174, 3, 48);
      drawMathSafe(ctx, '\\Pi_T = \\max(K - S_T, 0) - P_0', rx + 13, 187, {
        size: 14, color: C.put, align: 'left', baseline: 'middle', weight: 'bold'
      });
      drawMathSafe(ctx, '\\text{到期净损益：跌破 } K \\text{ 赔付，上涨止损 } -P_0', rx + 13, 213, {
        size: 11, color: C.title, align: 'left', baseline: 'middle'
      });
      ctx.restore();
    }

    // Term 3: Price Sensitivity Slope Delta_P
    if (pTerm3 > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pTerm3;
      ctx.fillStyle = C.spot;
      ctx.fillRect(rx, 276, 3, 54);
      drawMathSafe(ctx, '\\Delta_P = \\frac{\\partial P}{\\partial S} \\in [-1, 0]', rx + 13, 293, {
        size: 14, color: C.spot, align: 'left', baseline: 'middle', weight: 'bold'
      });
      drawTag(ctx, '价格一阶敏感度（保护线切线斜率）', rx + 13, 323, {
        size: 11.5, color: C.title, align: 'left', weight: 'normal'
      });
      ctx.restore();
    }

    ctx.restore();
  }

  root.SCENE_STUDIO['w-mtm-put-lab'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var WORLD_W = 720;
    var WORLD_H = 430;
    var camKfs = [
      { p: 0.00, cx: WORLD_W * 0.5, cy: WORLD_H * 0.5, zoom: 1.0 },
      { p: 1.00, cx: WORLD_W * 0.5, cy: WORLD_H * 0.5, zoom: 1.0 }
    ];

    var CANDLES_510050 = buildGbm510050Series();
    var kCrossIdx = findFirstCrossBelow(CANDLES_510050, K, 12);
    var beCrossIdx = findFirstCrossBelow(CANDLES_510050, BE, kCrossIdx);

    var state = root.createStudioStage(el, {
      title: '会弯的保护线',
      height: 430,
      duration: 15.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var ACT0_END = 0.24;

        // Documentary subtitles (zero backticks, clean KaTeX inline math)
        if (p < ACT0_END) {
          st.setSubtitle('欧式认沽期权：行权价 $K = 2.80$、权利金 $P_0 = 0.08$，到期净损益 $\\Pi_T = \\max(K - S_T, 0) - P_0$，一阶敏感度 $\\Delta_P = \\partial P / \\partial S \\in [-1, 0]$。');
        } else {
          var pSub = clamp01((p - ACT0_END) / (1.0 - ACT0_END));
          if (pSub < 0.28) {
            st.setSubtitle('510050 冲高至 $3.04$ 时，认沽期权稳稳停在最大亏损底线 $-P_0 = -0.08$，拒绝像期货空头那样无限失血。');
          } else if (pSub < 0.50) {
            st.setSubtitle('K 线向下击穿行权价 $K = 2.80$ 触发枢纽铰链：弯折杆开始蓄力向上翘起，斜率 $|\\Delta_P|$ 加速变陡。');
          } else if (pSub < 0.72) {
            st.setSubtitle('标的下穿损益平衡点 $K - P_0 = 2.72$ 点燃零轴火花：认沽头寸正式跨过保费成本进入净盈利区！');
          } else {
            st.setSubtitle('暴跌至 $2.40$ 时，曲棍球棒 $\\max(K-S,0)-P_0$ 强力弹射至 $+0.32$，展现「上封顶、下加速」的非对称凸性。');
          }
        }

        var cam = null;
        if (typeof root.applyTrackCamera === 'function') {
          cam = root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, camKfs, p);
          cam.apply(ctx);
        } else {
          var scale = Math.min(w / WORLD_W, h / WORLD_H);
          ctx.save();
          ctx.translate(w * 0.5, h * 0.5);
          ctx.scale(scale, scale);
          ctx.translate(-WORLD_W * 0.5, -WORLD_H * 0.5);
        }

        // Act 0 (p = 0.00..0.24): Clean European Put Contract Definition Beat
        // Strictly alpha = 0 for p >= 0.24 -> ZERO ghosting into Beats 1-4!
        if (p < ACT0_END) {
          drawAct0Definition(ctx, p / ACT0_END, t);
          if (cam) cam.reset(ctx);
          else ctx.restore();
          return;
        }

        // Remap main animation cleanly onto pMain in [0, 1] for p in [0.24, 1.00]
        var pMain = clamp01((p - ACT0_END) / (1.0 - ACT0_END));
        var tMain = pMain * 11.0;
        var mainFadeIn = easeOutCubic(seg(p, ACT0_END, ACT0_END + 0.03));

        ctx.save();
        ctx.globalAlpha *= mainFadeIn;

        // Map progress pMain -> live candle index (10 tight bars visible at start, bottoms at 2.40 by pMain = 0.90)
        var totalBars = CANDLES_510050.length;
        var fIdx = lerp(9.0, totalBars - 1, clamp01(pMain / 0.92));
        var sample = samplePriceAt(CANDLES_510050, fIdx);
        var curS = sample.price;
        var liveCandles = buildLiveCandles(CANDLES_510050, fIdx);

        // Physical state variables derived from live spot S
        var isBelowK = curS < K;
        var dropBelowK = Math.max(0, K - curS);              // 0 -> 0.40
        var launchRatio = clamp01(dropBelowK / 0.40);        // 0 at K=2.80, 1 at S=2.40
        var hockeyPnl = Math.max(K - curS, 0) - P0;          // -0.08 -> +0.32
        var bsNow = bsPut(curS, K, R, VOL, TAU);
        var mtmPnl = bsNow.price - P0;
        var futPnl = K - curS;                               // linear short futures

        // Dynamic physical spring recoil as S plunges across K = 2.80
        var breachAge = seg(pMain, 0.36, 0.62);
        var springFlex = isBelowK
          ? Math.sin(breachAge * Math.PI * 3.0) * Math.exp(-breachAge * 2.8) * 0.022
          : 0;

        // Breakeven crossing spark intensity (peaks when S crosses BE = 2.72 around pMain = 0.54)
        var distBE = Math.abs(curS - BE);
        var passedBE = curS <= BE + 0.006;
        var sparkPhase = seg(pMain, 0.51, 0.68);
        var sparkHot = clamp01(1.0 - distBE / 0.065);
        var sparkIntensity = passedBE
          ? Math.max(sparkHot, (1 - sparkPhase) * 0.85, 0.28)
          : sparkHot * 0.75;

        // =====================================================================
        // PANE 1 (TOP): 510050 LIVE TV K-LINES + GLOWING K = 2.80 THRESHOLD
        // =====================================================================
        var P1 = { x: 58, y: 26, w: 634, h: 158 };
        var S_MIN = 2.34;
        var S_MAX = 3.12;

        function y1(val) {
          return P1.y + P1.h - ((val - S_MIN) / (S_MAX - S_MIN)) * P1.h;
        }
        var stepX1 = P1.w / totalBars;
        function x1Bar(idx) {
          return P1.x + (idx + 0.5) * stepX1;
        }

        // Subtle danger zone tint below K = 2.80 that intensifies as S drops deeper
        var y1K = y1(K);
        var y1BE = y1(BE);
        var belowAlpha = 0.04 + 0.11 * launchRatio;
        var dangerGrad = ctx.createLinearGradient(0, y1K, 0, P1.y + P1.h);
        dangerGrad.addColorStop(0, 'rgba(192, 132, 252, ' + (belowAlpha * 1.15).toFixed(3) + ')');
        dangerGrad.addColorStop(1, 'rgba(38, 166, 154, ' + (belowAlpha * 0.45).toFixed(3) + ')');
        ctx.fillStyle = dangerGrad;
        ctx.fillRect(P1.x, y1K, P1.w, P1.y + P1.h - y1K);

        // Top Pane horizontal grid & Y-axis ticks (always visible from t = 0)
        var p1Ticks = [2.40, 2.60, 2.80, 3.00];
        for (var ti = 0; ti < p1Ticks.length; ti++) {
          var tv = p1Ticks[ti];
          var gy1 = y1(tv);
          var isKTick = Math.abs(tv - K) < 1e-4;
          if (!isKTick) {
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(P1.x, gy1);
            ctx.lineTo(P1.x + P1.w, gy1);
            ctx.stroke();
          }
          drawTag(ctx, tv.toFixed(2), P1.x - 7, gy1, {
            size: 10,
            color: isKTick ? C.put : C.muted,
            align: 'right',
            mono: true,
            weight: isKTick ? 'bold' : 'normal'
          });
        }

        // Top Pane L-axes (zero bordered card)
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(P1.x, P1.y);
        ctx.lineTo(P1.x, P1.y + P1.h);
        ctx.lineTo(P1.x + P1.w, P1.y + P1.h);
        ctx.stroke();

        // Top Pane minimal header micro-tags
        drawTag(ctx, '510050', P1.x + 2, P1.y - 12, {
          size: 11.5, color: C.spot, align: 'left', mono: true, weight: 'bold'
        });
        drawTag(ctx, '现价 K 线', P1.x + 56, P1.y - 12, {
          size: 10.5, color: C.title, align: 'left', weight: 'normal'
        });
        drawMathSafe(ctx, 'S = ' + curS.toFixed(2), P1.x + P1.w - 50, P1.y - 12, {
          size: 11.5,
          color: isBelowK ? C.down : C.up,
          align: 'right',
          baseline: 'middle',
          weight: 'bold'
        });

        // Draw live 510050 TradingView K-lines via window.drawTVCandles (tight TV pitch)
        var liveDrawW = P1.w * (liveCandles.length / totalBars);
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, liveCandles, P1.x, P1.y, liveDrawW, P1.h, {
            minPrice: S_MIN,
            maxPrice: S_MAX,
            gridLines: 0,
            compactWhenSparse: false,
            upColor: C.up,
            downColor: C.down
          });
        }

        // Faint amber dashed breakeven threshold line at K - P_0 = 2.72
        ctx.save();
        ctx.strokeStyle = passedBE ? 'rgba(247, 183, 49, 0.72)' : 'rgba(247, 183, 49, 0.28)';
        ctx.lineWidth = passedBE ? 1.4 : 1.0;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(P1.x, y1BE);
        ctx.lineTo(P1.x + P1.w, y1BE);
        ctx.stroke();
        ctx.restore();

        // Left-clear micro-tag for breakeven line (candles at left are high at 2.86..3.04)
        drawMathSafe(ctx, 'K - P_0 = 2.72', P1.x + 6, y1BE + 11, {
          size: 10,
          color: passedBE ? C.spot : 'rgba(247, 183, 49, 0.65)',
          align: 'left',
          baseline: 'middle'
        });

        // Glowing horizontal Strike K = 2.80 threshold line slicing across entire Top Pane
        var kGlowPulse = isBelowK ? (0.75 + 0.25 * Math.sin(tMain * 6.0)) : 0.45;
        ctx.save();
        ctx.strokeStyle = 'rgba(192, 132, 252, ' + (0.28 + 0.24 * kGlowPulse).toFixed(3) + ')';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(P1.x, y1K);
        ctx.lineTo(P1.x + P1.w, y1K);
        ctx.stroke();

        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.0;
        ctx.shadowColor = C.put;
        ctx.shadowBlur = 10 * kGlowPulse;
        ctx.beginPath();
        ctx.moveTo(P1.x, y1K);
        ctx.lineTo(P1.x + P1.w, y1K);
        ctx.stroke();
        ctx.restore();

        // Right-clear micro-tag for K = 2.80 (candles at right are down at 2.40..2.65)
        drawMathSafe(ctx, 'K = 2.80', P1.x + P1.w - 4, y1K - 10, {
          size: 11, color: C.putHi, align: 'right', baseline: 'middle', weight: 'bold'
        });

        // Breach ripple on K = 2.80 when K-line slices downward through Strike
        if (fIdx >= kCrossIdx - 0.4) {
          var kCrossX = x1Bar(kCrossIdx);
          var crossAge = clamp01((fIdx - (kCrossIdx - 0.4)) / 4.5);
          ctx.save();
          ctx.strokeStyle = 'rgba(233, 213, 255, ' + ((1 - crossAge) * 0.9 + 0.25).toFixed(3) + ')';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(kCrossX, y1K, 4 + 14 * crossAge, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = C.putHi;
          ctx.beginPath();
          ctx.arc(kCrossX, y1K, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Top-pane breakeven spark when K-line crosses 2.72
        if (fIdx >= beCrossIdx - 0.2) {
          var beCrossX = x1Bar(beCrossIdx);
          drawSparkBurst(ctx, beCrossX, y1BE, sparkIntensity * 0.72, sparkPhase);
        }

        // Active live candle tip bead
        var activeBarIdx = liveCandles.length - 1;
        var tipX1 = x1Bar(activeBarIdx);
        var tipY1 = y1(curS);
        ctx.save();
        ctx.fillStyle = isBelowK ? C.putHi : C.spot;
        ctx.shadowColor = isBelowK ? C.put : C.spot;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(tipX1, tipY1, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // =====================================================================
        // PANE 2 (BOTTOM): CONNECTED PHYSICAL BENT-ROD HOCKEY STICK PAYOFF
        // =====================================================================
        var P2 = { x: 58, y: 228, w: 634, h: 170 };
        var PNL_MIN = -0.28;
        var PNL_MAX = 0.42;

        function x2(sVal) {
          return P2.x + ((sVal - S_MIN) / (S_MAX - S_MIN)) * P2.w;
        }
        function y2(pnlVal) {
          return P2.y + P2.h - ((pnlVal - PNL_MIN) / (PNL_MAX - PNL_MIN)) * P2.h;
        }

        var x2K = x2(K);
        var x2BE = x2(BE);
        var y2Zero = y2(0);
        var y2Floor = y2(-P0);

        // Pane 2 minimal header & inline legend (zero box)
        drawTag(ctx, '认沽损益', P2.x + 2, P2.y - 13, {
          size: 11, color: C.title, align: 'left'
        });
        drawMathSafe(ctx, '\\max(K-S,0) - P_0', P2.x + 56, P2.y - 13, {
          size: 11.5, color: C.put, align: 'left', baseline: 'middle', weight: 'bold'
        });

        // Compact top-right inline legend (no enclosing card)
        ctx.save();
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(P2.x + P2.w - 148, P2.y - 13);
        ctx.lineTo(P2.x + P2.w - 134, P2.y - 13);
        ctx.stroke();
        drawTag(ctx, '看跌期权', P2.x + P2.w - 130, P2.y - 13, {
          size: 10, color: C.put, align: 'left'
        });

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(P2.x + P2.w - 72, P2.y - 13);
        ctx.lineTo(P2.x + P2.w - 58, P2.y - 13);
        ctx.stroke();
        ctx.setLineDash([]);
        drawTag(ctx, '期货空头', P2.x + P2.w - 54, P2.y - 13, {
          size: 10, color: C.fut, align: 'left'
        });
        ctx.restore();

        // Bottom Pane grid & ticks (full axes visible from t = 0)
        var pnlTicks = [-0.20, -0.08, 0.00, 0.20, 0.36];
        for (var pi = 0; pi < pnlTicks.length; pi++) {
          var pv = pnlTicks[pi];
          var gy2 = y2(pv);
          var isZero = Math.abs(pv) < 1e-4;
          var isFloorTick = Math.abs(pv + 0.08) < 1e-4;
          ctx.strokeStyle = isZero
            ? 'rgba(248, 250, 252, 0.30)'
            : (isFloorTick ? 'rgba(192, 132, 252, 0.16)' : C.grid);
          ctx.lineWidth = isZero ? 1.2 : 1;
          ctx.beginPath();
          ctx.moveTo(P2.x, gy2);
          ctx.lineTo(P2.x + P2.w, gy2);
          ctx.stroke();

          var tickStr = isZero ? '0.00' : ((pv > 0 ? '+' : '') + pv.toFixed(2));
          drawTag(ctx, tickStr, P2.x - 7, gy2, {
            size: 9.8,
            color: isFloorTick ? C.put : (isZero ? C.text : C.muted),
            align: 'right',
            mono: true,
            weight: (isFloorTick || isZero) ? 'bold' : 'normal'
          });
        }

        // Vertical grid & X-axis price ticks
        var sTicks = [2.40, 2.60, 2.80, 3.00];
        for (var si = 0; si < sTicks.length; si++) {
          var sv = sTicks[si];
          var gx2 = x2(sv);
          var isK2 = Math.abs(sv - K) < 1e-4;
          ctx.save();
          ctx.strokeStyle = isK2 ? 'rgba(192, 132, 252, 0.36)' : C.grid;
          ctx.lineWidth = isK2 ? 1.3 : 1;
          if (isK2) ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(gx2, P2.y);
          ctx.lineTo(gx2, P2.y + P2.h);
          ctx.stroke();
          ctx.restore();

          drawTag(ctx, isK2 ? 'K=2.80' : sv.toFixed(2), gx2, P2.y + P2.h + 13, {
            size: 10,
            color: isK2 ? C.put : C.muted,
            mono: true,
            weight: isK2 ? 'bold' : 'normal'
          });
        }

        // Bottom Pane L-axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(P2.x, P2.y);
        ctx.lineTo(P2.x, P2.y + P2.h);
        ctx.lineTo(P2.x + P2.w, P2.y + P2.h);
        ctx.stroke();

        // ---------------------------------------------------------------------
        // Bounded Max Loss -P_0 Floor (Physical Stop-Rail on S >= K)
        // ---------------------------------------------------------------------
        // Translucent bounded-loss cushion between PnL = 0 and PnL = -P_0 for S >= K
        ctx.fillStyle = 'rgba(192, 132, 252, 0.10)';
        ctx.fillRect(x2K, y2Zero, P2.x + P2.w - x2K, y2Floor - y2Zero);

        // Mechanical diagonal floor hatching beneath y = -P_0 (shows hard stop barrier)
        ctx.save();
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.24)';
        ctx.lineWidth = 1.0;
        for (var hx = x2K + 4; hx < P2.x + P2.w - 4; hx += 12) {
          ctx.beginPath();
          ctx.moveTo(hx, y2Floor + 1);
          ctx.lineTo(hx - 6, y2Floor + 8);
          ctx.stroke();
        }
        ctx.restore();

        // Floor micro-label neatly tucked inside the quiet right-hand cushion band
        drawMathSafe(ctx, '\\text{最大亏损底线 } -P_0 = -0.08', P2.x + P2.w - 4, (y2Zero + y2Floor) * 0.5, {
          size: 10, color: C.putHi, align: 'right', baseline: 'middle'
        });

        // ---------------------------------------------------------------------
        // Reference Linear Short Futures (clipped to Bottom Pane)
        // ---------------------------------------------------------------------
        ctx.save();
        ctx.beginPath();
        ctx.rect(P2.x, P2.y, P2.w, P2.h);
        ctx.clip();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(x2(S_MIN), y2(K - S_MIN));
        ctx.lineTo(x2(S_MAX), y2(K - S_MAX));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // ---------------------------------------------------------------------
        // Smooth Live BS Mark-to-Market Curve (flexing gently above the kink)
        // ---------------------------------------------------------------------
        ctx.save();
        ctx.beginPath();
        ctx.rect(P2.x, P2.y, P2.w, P2.h);
        ctx.clip();
        ctx.strokeStyle = 'rgba(233, 213, 255, 0.34)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        var nCurve = 84;
        for (var ci = 0; ci <= nCurve; ci++) {
          var sc = lerp(S_MIN, S_MAX, ci / nCurve);
          var pc = bsPut(sc, K, R, VOL, TAU).price - P0;
          var cx2 = x2(sc);
          var cy2 = y2(pc);
          if (ci === 0) ctx.moveTo(cx2, cy2);
          else ctx.lineTo(cx2, cy2);
        }
        ctx.stroke();
        ctx.restore();

        // ---------------------------------------------------------------------
        // Physical Bent-Rod Hockey Stick: max(K - S, 0) - P_0
        // Flexes elastically & launches upward as S drops below K (2.80 -> 2.40)
        // ---------------------------------------------------------------------
        var leftTipS = 2.38;
        var leftTipPnl = (K - leftTipS) - P0; // +0.34
        // Mid control point for elastic bending when load kicks in below K
        var midLeftS = (leftTipS + K) * 0.5;
        var midLeftPnl = (K - midLeftS) - P0 + springFlex;

        // Profit launch area fill under the energized left arm (from BE = 2.72 to curS)
        if (curS < BE) {
          ctx.save();
          var launchGrad = ctx.createLinearGradient(0, y2(hockeyPnl), 0, y2Zero);
          launchGrad.addColorStop(0, 'rgba(239, 83, 80, 0.30)');
          launchGrad.addColorStop(0.55, 'rgba(192, 132, 252, 0.22)');
          launchGrad.addColorStop(1, 'rgba(192, 132, 252, 0.02)');
          ctx.fillStyle = launchGrad;
          ctx.beginPath();
          ctx.moveTo(x2BE, y2Zero);
          ctx.lineTo(x2(curS), y2(hockeyPnl));
          ctx.lineTo(x2(curS), y2Zero);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Base metallic bent-rod body (full hockey stick visible from t = 0)
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Outer structural casing
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(x2(leftTipS), y2(leftTipPnl));
        ctx.quadraticCurveTo(x2(midLeftS), y2(midLeftPnl), x2K, y2Floor);
        ctx.lineTo(x2(S_MAX - 0.02), y2Floor);
        ctx.stroke();

        // Inner vibrant bent-rod core
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(x2(leftTipS), y2(leftTipPnl));
        ctx.quadraticCurveTo(x2(midLeftS), y2(midLeftPnl), x2K, y2Floor);
        ctx.lineTo(x2(S_MAX - 0.02), y2Floor);
        ctx.stroke();

        // Energized plasma launch segment racing up the left arm from K -> curS
        if (isBelowK) {
          var liveMidS = (curS + K) * 0.5;
          var liveMidPnl = (K - liveMidS) - P0 + springFlex * 0.85;
          ctx.strokeStyle = C.putHi;
          ctx.lineWidth = 3.4;
          ctx.shadowColor = C.put;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(x2K, y2Floor);
          ctx.quadraticCurveTo(x2(liveMidS), y2(liveMidPnl), x2(curS), y2(hockeyPnl));
          ctx.stroke();
        }
        ctx.restore();

        // Mechanical Flex-Hinge Pivot at (K = 2.80, -P_0 = -0.08)
        ctx.save();
        var hingeGlow = isBelowK ? 1.0 : 0.35;
        ctx.fillStyle = '#0b0f19';
        ctx.strokeStyle = isBelowK ? C.putHi : C.put;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = C.put;
        ctx.shadowBlur = 8 * hingeGlow;
        ctx.beginPath();
        ctx.arc(x2K, y2Floor, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isBelowK ? C.spot : C.put;
        ctx.beginPath();
        ctx.arc(x2K, y2Floor, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // ---------------------------------------------------------------------
        // Live 损益平衡点 K - P_0 Spark at (S = 2.72, PnL = 0)
        // ---------------------------------------------------------------------
        ctx.save();
        ctx.strokeStyle = passedBE ? C.spot : 'rgba(247, 183, 49, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x2BE, y2Zero, 4.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawSparkBurst(ctx, x2BE, y2Zero, sparkIntensity, sparkPhase);

        // Breakeven label cleanly positioned in the 100% open lower-left space below zero line
        var beLabelAlpha = passedBE ? 1.0 : 0.62;
        ctx.save();
        ctx.globalAlpha = beLabelAlpha * 0.75;
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x2BE - 4, y2Zero + 4);
        ctx.lineTo(x2BE - 13, y2Zero + 14);
        ctx.stroke();
        ctx.restore();
        drawTag(ctx, '损益平衡点', x2BE - 15, y2Zero + 18, {
          size: 10.5, color: C.spot, align: 'right', alpha: beLabelAlpha
        });
        drawMathSafe(ctx, 'K - P_0 = 2.72', x2BE - 15, y2Zero + 32, {
          size: 10.5, color: passedBE ? '#fef08a' : C.spot, align: 'right', baseline: 'middle', alpha: beLabelAlpha
        });

        // ---------------------------------------------------------------------
        // Physical Coupling Tether: Links Live Top K-Line Tip -> Bottom Puck
        // Routed strictly through the open central gutter [290..470] (never
        // touching the left title formula or right legend) and fades out after
        // the crash lands in Beat 4 (p >= 0.89) for an unobstructed climax.
        // ---------------------------------------------------------------------
        var puckX = x2(curS);
        var puckY = y2(hockeyPnl);
        var mtmY = y2(mtmPnl);
        var tetherAlpha = 1.0 - easeOutCubic(seg(pMain, 0.82, 0.89));

        if (tetherAlpha > 0.01) {
          var gateX = clamp((tipX1 + puckX) * 0.5, 290, 470);
          var gateY = P2.y - 13; // 215 (exact open central portal between left title & right legend)
          var upperChY = P1.y + P1.h + 11; // 195 (strictly above title bbox y=206..224)
          var lowerChY = Math.max(P2.y + 22, Math.min(P2.y + P2.h - 14, puckY + 4)); // >= 250 (strictly below title & +pnl pill)

          ctx.save();
          ctx.globalAlpha *= tetherAlpha;
          var tetherColor = isBelowK ? 'rgba(233, 213, 255, 0.52)' : 'rgba(247, 183, 49, 0.42)';
          ctx.strokeStyle = tetherColor;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          // Segment A: Top K-line tip -> open central portal (gateX, gateY)
          ctx.moveTo(tipX1, tipY1 + 5);
          ctx.bezierCurveTo(
            tipX1, upperChY,
            gateX, upperChY,
            gateX, gateY
          );
          // Segment B: Central portal -> lower Pane-2 channel -> side/bottom of puck
          var entryX = puckX < gateX ? puckX + 6 : puckX - 6;
          ctx.bezierCurveTo(
            gateX, lowerChY,
            entryX, lowerChY,
            entryX, puckY
          );
          ctx.stroke();
          ctx.setLineDash([]);

          // Animated energy photon gliding smoothly along Segment A -> Segment B
          var pulseU = (tMain * 0.85) % 1;
          var pxT, pyT, uSeg, invSeg;
          if (pulseU < 0.5) {
            uSeg = pulseU * 2;
            invSeg = 1 - uSeg;
            pxT = invSeg * invSeg * invSeg * tipX1 +
              3 * invSeg * invSeg * uSeg * tipX1 +
              3 * invSeg * uSeg * uSeg * gateX +
              uSeg * uSeg * uSeg * gateX;
            pyT = invSeg * invSeg * invSeg * (tipY1 + 5) +
              3 * invSeg * invSeg * uSeg * upperChY +
              3 * invSeg * uSeg * uSeg * upperChY +
              uSeg * uSeg * uSeg * gateY;
          } else {
            uSeg = (pulseU - 0.5) * 2;
            invSeg = 1 - uSeg;
            pxT = invSeg * invSeg * invSeg * gateX +
              3 * invSeg * invSeg * uSeg * gateX +
              3 * invSeg * uSeg * uSeg * entryX +
              uSeg * uSeg * uSeg * entryX;
            pyT = invSeg * invSeg * invSeg * gateY +
              3 * invSeg * invSeg * uSeg * lowerChY +
              3 * invSeg * uSeg * uSeg * lowerChY +
              uSeg * uSeg * uSeg * puckY;
          }
          ctx.fillStyle = isBelowK ? C.putHi : C.spot;
          ctx.beginPath();
          ctx.arc(pxT, pyT, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Live Interactive Physical Elements on Bottom Stage
        // ---------------------------------------------------------------------
        if (!isBelowK && curS > K + 0.04) {
          // Beat 1 (S > K): Show floor protection caliper vs bleeding linear futures
          var futY = clamp(y2(futPnl), P2.y + 4, P2.y + P2.h - 4);
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(puckX, puckY + 6);
          ctx.lineTo(puckX, futY - 4);
          ctx.stroke();

          ctx.fillStyle = C.fut;
          ctx.beginPath();
          ctx.arc(puckX, futY, 4.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawTag(ctx, '期货 ' + futPnl.toFixed(2), puckX - 10, futY, {
            size: 10, color: C.fut, align: 'right', mono: true
          });
        } else if (isBelowK) {
          // Beat 2-4 (S < K): Live steepening tangent bar on BS curve + vertical launch beam
          var dP = bsNow.delta;
          var scaleY2 = P2.h / (PNL_MAX - PNL_MIN);
          var scaleX2 = P2.w / (S_MAX - S_MIN);
          var pxSlope = -dP * (scaleY2 / scaleX2);
          var halfTan = 30;
          var normT = Math.sqrt(1 + pxSlope * pxSlope);
          var dxT = halfTan / normT;
          var dyT = (halfTan * pxSlope) / normT;

          // Live vertical launch beam from zero line up to positive hockey-stick payoff
          if (hockeyPnl > 0.01) {
            ctx.save();
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(puckX, y2Zero);
            ctx.lineTo(puckX, puckY + 6);
            ctx.stroke();
            // Upward launch chevron
            ctx.beginPath();
            ctx.moveTo(puckX - 4, puckY + 12);
            ctx.lineTo(puckX, puckY + 6);
            ctx.lineTo(puckX + 4, puckY + 12);
            ctx.stroke();
            ctx.restore();
          }

          // Steepening golden tangent rod showing Gamma acceleration (Delta -> -1.00)
          ctx.save();
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.0;
          ctx.shadowColor = 'rgba(247, 183, 49, 0.55)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.moveTo(puckX - dxT, mtmY - dyT);
          ctx.lineTo(puckX + dxT, mtmY + dyT);
          ctx.stroke();
          ctx.restore();

          // Live payoff readout cleanly ABOVE the payoff dot (zero collision with Delta_P)
          var pnlLabel = (hockeyPnl >= 0 ? '+' : '') + hockeyPnl.toFixed(2);
          var pnlPillW = 48;
          var pnlPillH = 17;
          var pnlCx = clamp(puckX, P2.x + pnlPillW * 0.5 + 4, P2.x + P2.w - pnlPillW * 0.5 - 4);
          var pnlCy = Math.max(P2.y + 10, puckY - 17);
          drawDarkPill(ctx, pnlCx - pnlPillW * 0.5, pnlCy - pnlPillH * 0.5, pnlPillW, pnlPillH, null);
          drawTag(ctx, pnlLabel, pnlCx, pnlCy, {
            size: 12,
            color: hockeyPnl >= 0 ? C.up : C.putHi,
            align: 'center',
            mono: true,
            weight: 'bold'
          });

          // Live Delta_P readout with dark pill:
          // - In deep crash / Frame 3 (S < 2.60): BELOW-LEFT along the tangent line (clear of +0.32)
          // - Near breakeven (2.60..2.80): RIGHT of puck (clear of 损益平衡点 below-left & +0.02 above)
          var dPillW = 72;
          var dPillH = 18;
          var belowLeftMix = clamp01((275 - puckX) / 55);
          var rightCx = Math.min(P2.x + P2.w - dPillW * 0.5 - 4, puckX + 62);
          var rightCy = Math.min(y2Zero - 12, puckY - 4);
          var blCx = Math.max(P2.x + dPillW * 0.5 + 4, puckX - 18);
          var blCy = Math.min(y2Zero - 12, puckY + 25);
          var dCx = lerp(rightCx, blCx, belowLeftMix);
          var dCy = lerp(rightCy, blCy, belowLeftMix);
          drawDarkPill(ctx, dCx - dPillW * 0.5, dCy - dPillH * 0.5, dPillW, dPillH, 'rgba(247, 183, 49, 0.35)');
          drawMathSafe(ctx, '\\Delta_P = ' + dP.toFixed(2), dCx, dCy, {
            size: 10.5, color: C.spot, align: 'center', baseline: 'middle'
          });
        }

        // Primary live sliding payoff puck on the bent rod
        ctx.save();
        ctx.fillStyle = hockeyPnl >= 0 ? C.up : C.put;
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 1.8;
        ctx.shadowColor = hockeyPnl >= 0 ? C.up : C.put;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(puckX, puckY, 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.restore(); // end mainFadeIn

        if (cam) {
          cam.reset(ctx);
        } else {
          ctx.restore();
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
