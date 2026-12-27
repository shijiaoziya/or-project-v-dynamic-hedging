/**
 * Scene 47 (#w-sfisf-fvoci-lockin): 政策与会计锁仓：为何现货不能卖
 * Ultra-Clean 3Blue1Brown Single-Focal-Point Choreography (720x410, zoom = 1.0).
 * ZERO bordered cards, ZERO sprawling panels, ZERO timeline clutter, HARD CAP <= 6 short tags.
 *
 * 3 Beats:
 *   Beat 1 (0.00..0.28): Single centered golden 1.00亿 (510880) vault pulsing golden dividend
 *     coins upward (+股息). Two sleek steel clasps (FVOCI left, SFISF right) glide in and
 *     physically click shut onto the vault.
 *   Beat 2 (0.28..0.58): Smooth tweenTransform slides the locked vault right (x=360 -> 500)
 *     while real/GBM tight 2018 510880 TV K-lines (-23.63%) sweep in on the left (x=55..325).
 *     A red crash shockwave & crimson scissor (卖出) lunge at the locked vault and physically
 *     SNAP & SHATTER into flying broken blades & sparks off the steel clasps (p=0.50..0.58)
 *     with deterministic applyImpactShake + drawImpactFlash + drawVignettePulse!
 *   Beat 3 (0.58..1.00): An external detachable cyan+purple curved force-field (IH + 平值认沽)
 *     glides in and clicks onto the exterior of the vault (fed by a minimal vertical 11.5%/30%
 *     margin bar on the far right, tether routed cleanly below FVOCI/SFISF). Incoming crimson
 *     crash waves slam into the shield and deflect outward into cyan/purple ripples while the
 *     golden vault keeps pulsing dividends.
 *
 * Registers: window.SCENE_STUDIO['w-sfisf-fvoci-lockin']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    gold: '#f7b731',
    goldBright: '#fef08a',
    goldDeep: '#b45309',
    goldGlow: 'rgba(247,183,49,0.48)',
    ice: '#7dd3fc',
    amber: '#fb923c',
    cyan: '#38bdf8',
    cyanGlow: 'rgba(56,189,248,0.46)',
    put: '#c084fc',
    putGlow: 'rgba(192,132,252,0.46)',
    up: '#ef5350',
    down: '#26a69a',
    red: '#ef4444',
    redBright: '#fca5a5',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.08)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var WORLD_W = 720;
  var WORLD_H = 410;

  var KEYFRAMES = [
    { p: 0.00, cx: 360, cy: 205, zoom: 1.0 },
    { p: 1.00, cx: 360, cy: 205, zoom: 1.0 }
  ];

  // Tight K-line region on left (Beat 2 & Beat 3)
  var KBOX = { x: 55, y: 106, w: 270, h: 192 };
  // Minimal vertical margin bar on far right (Beat 3, well clear of || pause icon at y<=48)
  var MBAR = { x: 642, y: 148, w: 16, h: 148 };

  // ---------------------------------------------------------------------------
  // Pure Deterministic Math Primitives
  // ---------------------------------------------------------------------------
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

  function easeOutBack(t) {
    var x = clamp01(t) - 1;
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function hash01(seed) {
    var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    }
    ctx.restore();
  }

  function drawOctagonPath(ctx, cx, cy, r) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI / 8) + i * (Math.PI / 4);
      var px = cx + Math.cos(a) * r;
      var py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  // ---------------------------------------------------------------------------
  // Real 2018 510880 Crash K-Line Builder (Real Bundle + GBM Fallback)
  // ---------------------------------------------------------------------------
  function build2018CrashCandles(data) {
    var raw = (data && data.backtest_replay_real) ? data.backtest_replay_real : null;
    var dates = raw && Array.isArray(raw.dates) ? raw.dates : null;
    var spot = raw && Array.isArray(raw.nav_spot) ? raw.nav_spot : null;
    var targetCount = 32;

    if (dates && spot && dates.length === spot.length && dates.length >= 30) {
      var slice = [];
      for (var i = 0; i < dates.length; i++) {
        var ds = String(dates[i]);
        if (ds >= '2018-01-01' && ds <= '2018-12-31') {
          slice.push(spot[i]);
        }
      }
      if (slice.length >= 20) {
        var n = slice.length;
        var count = Math.min(targetCount, n);
        var candles = [];
        var prevC = slice[0];
        for (var k = 0; k < count; k++) {
          var i0 = Math.floor((k * n) / count);
          var i1 = Math.max(i0, Math.floor(((k + 1) * n) / count) - 1);
          if (k === count - 1) i1 = n - 1;
          var op = k === 0 ? slice[0] : prevC;
          var cl = slice[i1];
          var hi = Math.max(op, cl);
          var lo = Math.min(op, cl);
          for (var j = i0; j <= i1; j++) {
            if (slice[j] > hi) hi = slice[j];
            if (slice[j] < lo) lo = slice[j];
          }
          var body = Math.abs(cl - op);
          var spread = Math.max(0.004, body * 0.28);
          var h1 = hash01(k * 7.3 + 11.1);
          var h2 = hash01(k * 13.7 + 29.3);
          hi += spread * (0.25 + 0.75 * h1);
          lo = Math.max(0.78, lo - spread * (0.25 + 0.75 * h2));
          candles.push({ o: op, h: hi, l: lo, c: cl });
          prevC = cl;
        }
        return candles;
      }
    }

    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(targetCount, {
        start: 1.075,
        end: 0.848,
        vol: 0.017,
        seed: 20181018,
        shocks: [
          { idx: 6, ret: -0.050 },
          { idx: 15, ret: -0.062 },
          { idx: 23, ret: -0.056 }
        ]
      });
    }

    var fb = [];
    var cur = 1.075;
    for (var m = 0; m < targetCount; m++) {
      var drift = m < 4 ? 0.004 : -0.0105;
      var wave = (hash01(m * 19.3 + 3.1) - 0.5) * 0.030;
      var nxt = clamp(cur * (1 + drift + wave), 0.826, 1.088);
      if (m === 24) nxt = 0.827;
      var o2 = cur;
      var c2 = nxt;
      var hi2 = Math.max(o2, c2) + 0.009 * (0.3 + hash01(m * 5.7));
      var lo2 = Math.min(o2, c2) - 0.009 * (0.3 + hash01(m * 9.1));
      fb.push({ o: o2, h: hi2, l: lo2, c: c2 });
      cur = nxt;
    }
    return fb;
  }

  // ---------------------------------------------------------------------------
  // Minimalist 3Blue1Brown Physical Elements
  // ---------------------------------------------------------------------------
  function drawAmbientStage(ctx, w, h, vx, vy) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, w, h);

    // Single soft radial spotlight following the golden vault
    var glow = ctx.createRadialGradient(vx, vy, 12, vx, vy, 230);
    glow.addColorStop(0, 'rgba(247,183,49,0.10)');
    glow.addColorStop(0.55, 'rgba(247,183,49,0.025)');
    glow.addColorStop(1, 'rgba(11,15,25,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  function drawRisingDividendCoins(ctx, vx, vy, vr, p, showPlusTag) {
    // Rhythmic golden dividend coins floating gracefully upward out of the vault into open space
    var coinCount = 5;
    var riseH = 112;
    ctx.save();
    for (var i = 0; i < coinCount; i++) {
      var phase = ((p * 3.8 + i / coinCount) % 1 + 1) % 1;
      var yCoin = (vy - vr - 6) - phase * riseH;
      var xCoin = vx + Math.sin(phase * Math.PI * 2.2 + i * 1.7) * (6 + phase * 10);
      var spin = 0.50 + 0.50 * Math.abs(Math.cos(phase * Math.PI * 3.2 + i));
      var alpha = Math.min(1, phase * 4.5) * (1 - easeInOutCubic(seg(phase, 0.65, 1.0)));

      if (alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = alpha;

      ctx.fillStyle = C.goldGlow;
      ctx.beginPath();
      ctx.arc(xCoin, yCoin, 9.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(xCoin, yCoin);
      ctx.scale(spin, 1);
      var cg = ctx.createRadialGradient(-2, -2, 1, 0, 0, 6.4);
      cg.addColorStop(0, C.goldBright);
      cg.addColorStop(0.55, C.gold);
      cg.addColorStop(1, C.goldDeep);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }

    // Subtle "+股息" micro-whisper ONLY during Beat 1 solo centerpiece
    if (showPlusTag > 0.01) {
      drawTag(ctx, '+股息', vx + 30, vy - vr - 52, {
        size: 11,
        color: C.goldBright,
        weight: '600',
        align: 'left',
        alpha: showPlusTag * 0.88
      });
    }
    ctx.restore();
  }

  function drawSteelClasp(ctx, vx, vy, vr, side, glideProg, clickFlash, labelText, glossText, accentColor) {
    // Sleek steel C-clasp gliding in horizontally from outside and snapping onto vault rim
    // side = -1 (left, FVOCI) or +1 (right, SFISF)
    if (glideProg <= 0.001) return;

    var slideT = easeOutCubic(seg(glideProg, 0.0, 0.72));
    var clampT = easeOutBack(seg(glideProg, 0.62, 1.0));
    var startOffset = side * 165;
    var restOffset = side * (vr + 2);
    var cx = vx + lerp(startOffset, restOffset, slideT);
    var cy = vy;
    var jawGap = lerp(11, 0, clamp01(clampT));
    var alpha = clamp01(glideProg * 3.0);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Fresh snap-lock ring shockwave right when clasp clicks shut
    if (glideProg > 0.72 && glideProg < 0.99) {
      var ringU = (glideProg - 0.72) / 0.27;
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = (1 - ringU) * 0.85;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx, cy, 10 + ringU * 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = alpha;
    }

    // Metallic flash when red scissor shatters off steel clasp in Beat 2
    var strokeCol = clickFlash > 0.2 ? '#ffffff' : (glideProg > 0.75 ? accentColor : '#94a3b8');

    ctx.translate(cx, cy);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.1;

    // Upper steel jaw
    ctx.beginPath();
    ctx.moveTo(-side * 8, -2 - jawGap);
    ctx.lineTo(-side * 8, -14 - jawGap);
    ctx.lineTo(side * 9, -14 - jawGap);
    ctx.lineTo(side * 9, -2 - jawGap);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower steel jaw
    ctx.beginPath();
    ctx.moveTo(-side * 8, 2 + jawGap);
    ctx.lineTo(-side * 8, 14 + jawGap);
    ctx.lineTo(side * 9, 14 + jawGap);
    ctx.lineTo(side * 9, 2 + jawGap);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central steel locking bolt
    ctx.fillStyle = glideProg > 0.78 ? C.ivory : '#64748b';
    ctx.beginPath();
    ctx.arc(side * 1, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Crisp minimal label anchored strictly BELOW the vault rim & OUTWARD from clasp jaws:
    // - Zero rim/clasp overlap in Beat 1 (even mid-glide at p=0.18!)
    // - Zero overlap with outer shield arc or deep-routed margin tether in Beat 3!
    var settledX = vx + side * (vr * 0.72);
    var ly = vy + vr + 20;
    var lx;
    if (glideProg < 0.72) {
      // Strictly outward & well below the gliding clasp jaws
      lx = cx + side * 14;
    } else {
      var settle = easeOutCubic(seg(glideProg, 0.72, 1.0));
      lx = lerp(cx + side * 14, settledX, settle);
    }

    // Subtle hairline leader connecting clasp lower edge to label
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = (0.20 + 0.16 * clamp01(glideProg)) * alpha;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16 + jawGap);
    ctx.lineTo(lx, ly - 10);
    ctx.stroke();
    ctx.restore();

    dm(ctx, labelText, lx, ly, {
      size: 10.5,
      color: accentColor,
      weight: 'bold',
      align: 'center',
      baseline: 'middle',
      alpha: alpha
    });
    if (glossText) {
      drawTag(ctx, glossText, lx, ly + 13, {
        size: 9.0,
        color: C.slate,
        weight: '600',
        align: 'center',
        baseline: 'middle',
        alpha: alpha * 0.92
      });
    }
  }

  function drawGoldenVault(ctx, vx, vy, vr, p, impactRecoil, clasp1Prog, clasp2Prog) {
    var shakeX = impactRecoil > 0 ? Math.sin(impactRecoil * Math.PI * 6) * 4.2 * impactRecoil : 0;
    var x = vx + shakeX;
    var y = vy;

    ctx.save();
    // Rhythmic golden aura pulse
    var pulse = 0.5 + 0.5 * Math.sin(p * Math.PI * 10);
    var auraR = vr + 16 + 5 * pulse;
    var aura = ctx.createRadialGradient(x, y, vr * 0.55, x, y, auraR);
    aura.addColorStop(0, 'rgba(247,183,49,' + (0.26 + 0.30 * impactRecoil).toFixed(3) + ')');
    aura.addColorStop(1, 'rgba(247,183,49,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted metallic gold octagonal vault body
    drawOctagonPath(ctx, x, y, vr);
    var bodyGrad = ctx.createRadialGradient(x - vr * 0.3, y - vr * 0.32, 4, x, y, vr);
    bodyGrad.addColorStop(0, '#451a03');
    bodyGrad.addColorStop(0.65, '#1c1917');
    bodyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    var rimGrad = ctx.createLinearGradient(x - vr, y - vr, x + vr, y + vr);
    rimGrad.addColorStop(0, C.goldBright);
    rimGrad.addColorStop(0.5, C.gold);
    rimGrad.addColorStop(1, C.goldDeep);
    ctx.strokeStyle = impactRecoil > 0.25 ? '#ffffff' : rimGrad;
    ctx.lineWidth = 3.4;
    ctx.stroke();

    // Inner precision dial ring & subtle rotating tumbler ticks
    ctx.strokeStyle = 'rgba(247,183,49,0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, vr - 8, 0, Math.PI * 2);
    ctx.stroke();

    var dialRot = p * Math.PI * 0.35;
    for (var ti = 0; ti < 12; ti++) {
      var a = dialRot + (ti / 12) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(254,240,138,0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (vr - 11), y + Math.sin(a) * (vr - 11));
      ctx.lineTo(x + Math.cos(a) * (vr - 6), y + Math.sin(a) * (vr - 6));
      ctx.stroke();
    }

    // Impact golden shock-ring when crimson scissor shatters against the locked vault
    if (impactRecoil > 0.04) {
      ctx.strokeStyle = 'rgba(254,240,138,' + (impactRecoil * 0.85).toFixed(3) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x, y, vr + (1 - impactRecoil) * 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Single unified vault identity mark (510880 1.00亿)
    var scaleRatio = vr / 56;
    dm(ctx, '$1.00\\text{亿}$', x, y - 9 * scaleRatio, {
      size: 14.5 * scaleRatio,
      color: C.goldBright,
      weight: 'bold',
      align: 'center',
      baseline: 'middle'
    });
    dm(ctx, '$510880$', x, y + 12 * scaleRatio, {
      size: 11 * scaleRatio,
      color: C.gold,
      weight: 'bold',
      align: 'center',
      baseline: 'middle'
    });

    // Two sleek steel clasps (left: FVOCI 会计锁仓, right: SFISF 央行质押)
    drawSteelClasp(ctx, x, y, vr, -1, clasp1Prog, impactRecoil, '$\\mathrm{FVOCI}$', '会计锁仓', C.ice);
    drawSteelClasp(ctx, x, y, vr, +1, clasp2Prog, impactRecoil * 0.5, '$\\mathrm{SFISF}$', '央行质押', C.amber);

    ctx.restore();
  }

  function drawCrashKlines(ctx, candles, sweepProg) {
    if (sweepProg <= 0.001) return;

    var x = KBOX.x;
    var y = KBOX.y;
    var w = KBOX.w;
    var h = KBOX.h;
    var totalN = candles.length;

    var minP = Infinity;
    var maxP = -Infinity;
    var minIdx = 0;
    var peakIdx = 0;
    for (var i = 0; i < totalN; i++) {
      if (candles[i].h > maxP) {
        maxP = candles[i].h;
        peakIdx = i;
      }
      if (candles[i].l < minP) {
        minP = candles[i].l;
        minIdx = i;
      }
    }
    var pad = (maxP - minP) * 0.10 || 0.03;
    minP -= pad;
    maxP += pad;

    var fadeIn = easeOutCubic(seg(sweepProg, 0.0, 0.25));
    var visCount = Math.max(3, Math.min(totalN, Math.round(3 + easeOutCubic(sweepProg) * (totalN - 3))));
    var subCandles = candles.slice(0, visCount);
    var visW = w * (visCount / totalN);

    ctx.save();
    ctx.globalAlpha = fadeIn;

    // Minimalist faint reference hairlines (ZERO box or card border!)
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (var g = 0; g <= 2; g++) {
      var gy = y + (h * g) / 2;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }

    var tvInfo = null;
    if (typeof root.drawTVCandles === 'function') {
      tvInfo = root.drawTVCandles(ctx, subCandles, x, y, visW, h, {
        upColor: C.up,
        downColor: C.down,
        gridLines: 0,
        minPrice: minP,
        maxPrice: maxP,
        compactWhenSparse: false,
        alpha: 0.96
      });
    }

    // Crisp plunge trajectory & single "-23.63%" tag once plunge unfolds
    if (tvInfo && sweepProg > 0.35) {
      var ddAlpha = easeOutCubic(seg(sweepProg, 0.35, 0.72));
      var pIdx = Math.min(peakIdx, visCount - 1);
      var tIdx = Math.min(minIdx, visCount - 1);
      var px0 = tvInfo.idxToX(pIdx);
      var py0 = tvInfo.priceToY(candles[pIdx].h);
      var px1 = tvInfo.idxToX(tIdx);
      var py1 = tvInfo.priceToY(candles[tIdx].l);

      ctx.strokeStyle = 'rgba(239,68,68,' + (0.62 * ddAlpha).toFixed(3) + ')';
      ctx.lineWidth = 1.5;
      setDashSafe(ctx, [4, 4]);
      ctx.beginPath();
      ctx.moveTo(px0, py0);
      ctx.lineTo(px1, py1);
      ctx.stroke();
      setDashSafe(ctx, []);

      ctx.fillStyle = C.red;
      ctx.globalAlpha = ddAlpha;
      ctx.beginPath();
      ctx.arc(px1, py1, 3.6, 0, Math.PI * 2);
      ctx.fill();

      dm(ctx, '$-23.63\\%$', x + w - 4, y - 14, {
        size: 13,
        color: C.red,
        weight: 'bold',
        align: 'right',
        baseline: 'middle',
        alpha: ddAlpha
      });
    }

    ctx.restore();
  }

  function drawBrokenBlade(ctx, cx, cy, rot, scale, isUpper, alpha) {
    // Sculpted broken crimson scissor half with glowing jagged fracture edge
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    ctx.fillStyle = isUpper ? C.red : '#dc2626';
    ctx.strokeStyle = C.redBright;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (isUpper) {
      ctx.moveTo(-22, -6);
      ctx.lineTo(14, -3);
      ctx.lineTo(8, 0);
      ctx.lineTo(13, 3);
      ctx.lineTo(6, 6);
      ctx.lineTo(-22, 3);
    } else {
      ctx.moveTo(-22, 6);
      ctx.lineTo(14, 3);
      ctx.lineTo(8, 0);
      ctx.lineTo(13, -3);
      ctx.lineTo(6, -6);
      ctx.lineTo(-22, -3);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright white-gold snapped fracture edge highlight
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(14, isUpper ? -3 : 3);
    ctx.lineTo(8, 0);
    ctx.lineTo(13, isUpper ? 3 : -3);
    ctx.stroke();

    // Finger ring handle stub on rear end so silhouette reads unmistakably as broken scissor
    ctx.strokeStyle = C.redBright;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(-26, isUpper ? -3 : 3, 5.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawShockwaveAndScissor(ctx, p, vx, vy, vr, shieldDocked) {
    // Beat 2: Crimson crash shockwave + crimson scissor ("卖出") lunges (0.41..0.50) and
    // SHATTERS across p=0.50..0.595 so Frame 2 (55%) clearly displays mid-shatter flying blades + flash!
    var waveFade = seg(p, 0.40, 0.47);
    var lunge = seg(p, 0.41, 0.50);
    var shatter = seg(p, 0.50, 0.60);

    var claspHitX = vx - vr - 10;
    var shieldHitX = vx - 86;

    ctx.save();

    // 1. Incoming crimson crash shockwaves erupting from K-line right edge (x = 326)
    if (p >= 0.40) {
      var targetX = shieldDocked > 0.5 ? shieldHitX : claspHitX;
      var waveCount = 3;
      for (var wi = 0; wi < waveCount; wi++) {
        var wu = ((p * 4.2 + wi / waveCount) % 1 + 1) % 1;
        var wx = lerp(328, targetX, wu);
        var wa = Math.sin(wu * Math.PI) * waveFade * 0.85;
        var arcR = 16 + wu * 20;
        ctx.strokeStyle = 'rgba(239,68,68,' + wa.toFixed(3) + ')';
        ctx.lineWidth = 2.4 - wu * 0.6;
        ctx.beginPath();
        ctx.arc(wx - arcR * 0.45, vy, arcR, -0.58, 0.58);
        ctx.stroke();
      }
    }

    // 2. Crimson scissor ("卖出") lunging at the locked steel clasp (p = 0.41 .. 0.50)
    if (p >= 0.405 && p < 0.504) {
      var ae = easeInOutCubic(lunge);
      var sx = lerp(346, claspHitX - 6, ae);
      var sy = lerp(152, vy, ae);
      var jawAngle = lerp(0.50, 0.03, ae);

      ctx.save();
      ctx.translate(sx, sy);

      ctx.fillStyle = 'rgba(239,68,68,0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      // Upper blade + handle loop
      ctx.save();
      ctx.rotate(-jawAngle);
      ctx.fillStyle = C.red;
      ctx.strokeStyle = C.redBright;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-24, -5);
      ctx.lineTo(18, -2);
      ctx.lineTo(9, 4);
      ctx.lineTo(-24, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(-28, -3, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Lower blade + handle loop
      ctx.save();
      ctx.rotate(jawAngle);
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = C.redBright;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-24, 5);
      ctx.lineTo(18, 2);
      ctx.lineTo(9, -4);
      ctx.lineTo(-24, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(-28, 3, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Pivot bolt
      ctx.fillStyle = C.ivory;
      ctx.beginPath();
      ctx.arc(-6, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();

      drawTag(ctx, '卖出', -10, -22, { size: 11, color: C.redBright, weight: '700' });
      ctx.restore();
    }

    // 3. Dramatic Physical SNAP & SHATTER peak (p = 0.50 .. 0.60, peak mid-shatter at p = 0.55!)
    if (shatter > 0.001 && shatter < 1) {
      var st = shatter;
      // Hold full crisp opacity through st=0.68 so p=0.55 (st=0.50) is razor-sharp!
      var fade = 1 - easeInOutCubic(seg(st, 0.68, 1.0));

      // Tasteful deterministic drawImpactFlash (gold steel impact + crimson scissor burst)
      if (typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, claspHitX, vy, 48, st, { color: '#f7b731', sparks: 12 });
        root.drawImpactFlash(ctx, claspHitX - 4, vy, 34, clamp01(st * 1.15), { color: '#ef4444', sparks: 8 });
      }

      // Two large, unmistakable snapped scissor blade halves tumbling violently away from steel clasp
      var eOut = easeOutCubic(st);
      var upX = claspHitX - 18 - eOut * 56;
      var upY = vy - 12 - eOut * 54 + 26 * st * st;
      drawBrokenBlade(ctx, upX, upY, -0.55 - st * 3.1, 1.08, true, fade);

      var dnX = claspHitX - 16 - eOut * 48;
      var dnY = vy + 14 + eOut * 44 + 34 * st * st;
      drawBrokenBlade(ctx, dnX, dnY, 0.50 + st * 2.8, 1.08, false, fade);

      // Rebounding silver pivot rivet
      var pivX = claspHitX - 12 - eOut * 78;
      var pivY = vy - 4 - eOut * 16 + 38 * st * st;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = C.ivory;
      ctx.beginPath();
      ctx.arc(pivX, pivY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp crimson "卖出" label staying fully legible beside the snapped red scissor blades
      drawTag(ctx, '卖出', upX - 2, upY - 22, {
        size: 11.5,
        color: C.redBright,
        weight: '700',
        align: 'center',
        baseline: 'middle',
        alpha: fade
      });

      // 8 metallic blade splinters + 16 glowing golden/orange sparks rebounding leftward
      for (var k = 0; k < 24; k++) {
        var ang = Math.PI * (0.54 + 0.92 * hash01(k * 17.1 + 1.3));
        var spd = 48 + 94 * hash01(k * 23.7 + 4.9);
        var grav = 78;
        var px = claspHitX + Math.cos(ang) * spd * st;
        var py = vy + Math.sin(ang) * spd * st + 0.5 * grav * st * st;
        var rot = (hash01(k * 5.1) - 0.5) * 16 * st;

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(px, py);
        ctx.rotate(rot);
        if (k < 8) {
          var sz = 5.5 + 5.0 * hash01(k * 11.3);
          ctx.fillStyle = k % 2 === 0 ? C.red : '#b91c1c';
          ctx.strokeStyle = C.redBright;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(-sz, -sz * 0.36);
          ctx.lineTo(sz * 0.85, -sz * 0.12);
          ctx.lineTo(sz * 0.25, sz * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = k % 3 === 0 ? '#ffffff' : (k % 2 === 0 ? C.goldBright : C.amber);
          ctx.beginPath();
          ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function drawExternalShieldAndMarginBar(ctx, p, vx, vy, vr, shieldProg, deflectActive) {
    if (shieldProg <= 0.001) return;

    var sp = easeOutBack(clamp01(shieldProg));
    var slideDx = lerp(-56, 0, sp);
    var scx = vx + slideDx;
    var scy = vy;

    // Curved dual-layer exterior force-field (clear ~28px air gap outside the locked vault!)
    var rOuter = 86;
    var rInner = 77;
    var aStart = Math.PI * 0.78;
    var aEnd = Math.PI * 1.22;

    ctx.save();
    ctx.globalAlpha = clamp01(shieldProg * 2.2);

    // Quick-release exterior standoff struts clicking onto outside of vault
    if (shieldProg > 0.55) {
      var dockAlpha = seg(shieldProg, 0.55, 0.95);
      var strutAngles = [Math.PI * 0.86, Math.PI * 1.14];
      for (var si = 0; si < strutAngles.length; si++) {
        var sa = strutAngles[si];
        var xIn = vx + Math.cos(sa) * (vr + 3);
        var yIn = vy + Math.sin(sa) * (vr + 3);
        var xOut = scx + Math.cos(sa) * (rInner - 2);
        var yOut = scy + Math.sin(sa) * (rInner - 2);
        ctx.strokeStyle = 'rgba(125,211,252,' + (0.72 * dockAlpha).toFixed(3) + ')';
        ctx.lineWidth = 1.8;
        setDashSafe(ctx, [3, 2]);
        ctx.beginPath();
        ctx.moveTo(xIn, yIn);
        ctx.lineTo(xOut, yOut);
        ctx.stroke();
        setDashSafe(ctx, []);

        ctx.fillStyle = C.ivory;
        ctx.beginPath();
        ctx.arc(xOut, yOut, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Outer Cyan Force-Field Arc (IH linear hedge)
    ctx.strokeStyle = C.cyanGlow;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(scx, scy, rOuter, aStart, aEnd);
    ctx.stroke();

    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(scx, scy, rOuter, aStart, aEnd);
    ctx.stroke();

    // Inner Purple Force-Field Arc (平值认沽 ATM Put convex shield)
    ctx.strokeStyle = C.putGlow;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(scx, scy, rInner, aStart + 0.04, aEnd - 0.04);
    ctx.stroke();

    ctx.strokeStyle = C.put;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(scx, scy, rInner, aStart + 0.04, aEnd - 0.04);
    ctx.stroke();

    // Crisp click-lock flash when shield snaps into exterior orbit
    if (shieldProg > 0.78 && shieldProg < 0.99) {
      var cf = 1 - (shieldProg - 0.78) / 0.21;
      ctx.strokeStyle = 'rgba(255,255,255,' + (cf * 0.85).toFixed(3) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(scx, scy, rOuter + (1 - cf) * 16, aStart, aEnd);
      ctx.stroke();
      if (typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, scx - rOuter, scy, 28, (shieldProg - 0.78) / 0.21, { color: '#38bdf8', sparks: 6 });
      }
    }

    // Single crisp shield label above upper shield shoulder (zero overlap with K-line or coins)
    dm(ctx, '$\\mathrm{IH}\\text{期货} + \\text{平值认沽}$', scx - 86, scy - 76, {
      size: 11,
      color: C.cyan,
      weight: 'bold',
      align: 'center',
      baseline: 'middle'
    });

    // Outward Cyan/Purple Deflection Ripples when crimson crash waves hit the outer shield
    if (deflectActive > 0.04) {
      var hitX = scx - rOuter;
      var hitY = scy;
      var pulse = 0.55 + 0.45 * Math.sin(p * Math.PI * 24);

      var flare = ctx.createRadialGradient(hitX, hitY, 1, hitX, hitY, 24);
      flare.addColorStop(0, 'rgba(255,255,255,' + (0.90 * deflectActive * pulse).toFixed(3) + ')');
      flare.addColorStop(0.45, 'rgba(56,189,248,' + (0.58 * deflectActive).toFixed(3) + ')');
      flare.addColorStop(1, 'rgba(192,132,252,0)');
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(hitX, hitY, 24, 0, Math.PI * 2);
      ctx.fill();

      // Expanding outward cyan/purple ripple arcs
      for (var ri = 0; ri < 2; ri++) {
        var ru = ((p * 4.6 + ri * 0.5) % 1 + 1) % 1;
        ctx.strokeStyle = ri === 0 ? C.cyan : C.put;
        ctx.globalAlpha = (1 - ru) * 0.65 * deflectActive;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hitX + 10, hitY, 18 + ru * 34, Math.PI * 0.68, Math.PI * 1.32);
        ctx.stroke();
      }

      // Upper & lower deflected energy trails + sparkling particles
      for (var dir = -1; dir <= 1; dir += 2) {
        ctx.strokeStyle = dir < 0 ? C.cyan : C.put;
        ctx.lineWidth = 1.7;
        ctx.globalAlpha = 0.72 * deflectActive;
        ctx.beginPath();
        ctx.moveTo(hitX, hitY);
        ctx.quadraticCurveTo(hitX - 12, hitY + dir * 28, hitX - 38, hitY + dir * 54);
        ctx.stroke();

        for (var dk = 0; dk < 4; dk++) {
          var du = ((p * 4.8 + dk * 0.25 + (dir > 0 ? 0.12 : 0)) % 1 + 1) % 1;
          var omt = 1 - du;
          var spX = omt * omt * hitX + 2 * omt * du * (hitX - 12) + du * du * (hitX - 38);
          var spY = omt * omt * hitY + 2 * omt * du * (hitY + dir * 28) + du * du * (hitY + dir * 54);
          ctx.fillStyle = dk % 2 === 0 ? C.ivory : (dir < 0 ? C.cyan : C.put);
          ctx.globalAlpha = (1 - du) * deflectActive;
          ctx.beginPath();
          ctx.arc(spX, spY, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = clamp01(shieldProg * 2.2);
    }

    // Minimal Vertical Margin Bar on Far Right (11.5% / 30%)
    // Tether routed DEEP BELOW FVOCI & SFISF (y=354) and curving up OUTSIDE LEFT of FVOCI (x<=428)
    var barAlpha = easeOutCubic(seg(p, 0.62, 0.74));
    if (barAlpha > 0.01) {
      var bx = MBAR.x;
      var by = MBAR.y;
      var bw = MBAR.w;
      var bh = MBAR.h;
      var ceilY = by + 18;
      var usableH = (by + bh) - ceilY;
      var fillPct = 11.5 * easeOutCubic(seg(p, 0.66, 0.84));
      var fillH = usableH * (fillPct / 30);

      // Connect cleanly from below 保证金 label -> deep underpass (y=366) -> outer lower shield tip
      var tipX = scx + Math.cos(aStart) * rOuter;
      var tipY = scy + Math.sin(aStart) * rOuter;
      ctx.save();
      ctx.globalAlpha = barAlpha * 0.55;
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = 1.4;
      setDashSafe(ctx, [4, 4]);
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.5, by + bh + 42);
      ctx.quadraticCurveTo(bx + bw * 0.5, 368, 520, 366);
      ctx.quadraticCurveTo(410, 364, tipX, tipY);
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();

      // Slender vertical bar track (minimalist tube, NOT a bordered card)
      ctx.save();
      ctx.globalAlpha = barAlpha;
      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = 'rgba(148,163,184,0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + bh);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(bx + bw, by);
      ctx.stroke();

      // Glowing cyan-to-purple fill column (11.5%)
      if (fillH > 1) {
        var fGrad = ctx.createLinearGradient(bx, by + bh, bx, by + bh - fillH);
        fGrad.addColorStop(0, C.cyan);
        fGrad.addColorStop(1, C.put);
        ctx.fillStyle = fGrad;
        ctx.fillRect(bx + 2, by + bh - fillH, bw - 4, fillH - 1);
      }

      // Crisp crimson 30% ceiling tick
      ctx.strokeStyle = C.red;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(bx - 5, ceilY);
      ctx.lineTo(bx + bw + 5, ceilY);
      ctx.stroke();

      // Single crisp compact readout below bar: "11.5% / 30%" + tiny "保证金" anchor
      dm(ctx, '$' + fillPct.toFixed(1) + '\\% / 30\\%$', bx + bw * 0.5, by + bh + 15, {
        size: 10.5,
        color: C.ivory,
        weight: 'bold',
        align: 'center',
        baseline: 'middle'
      });
      drawTag(ctx, '保证金', bx + bw * 0.5, by + bh + 30, {
        size: 9.5,
        color: C.slate,
        weight: '600'
      });
      ctx.restore();
    }

    ctx.restore();
  }

  var SUBTITLES = [
    { p0: 0.000, p1: 0.180, text: '承接前文的政策背景，以大型机构 $1$ 亿元红利底仓为例：为了持续获取低利率环境下的高股息息差，险资通常将 $510880$ 计入 $\\mathrm{FVOCI}$——按其他综合收益计量，浮盈浮亏不进利润表，即便卖出也永不重分类进损益、仅股息计入利润，因此减持底仓将永久丧失该项稳定股息收入。' },
    { p0: 0.180, p1: 0.300, text: '第二道锁来自央行 $\\mathrm{SFISF}$ 互换便利：机构拿红利 $\\mathrm{ETF}$ 底仓质押融资，政策明确要求质押标的长期锁仓、不得随意减持。' },
    { p0: 0.300, p1: 0.460, text: '底仓被两把硬锁固定住，市场却不会手软：回到 $2018$ 年单边熊市，$510880$ 一路下挫，最大回撤达到 $-23.63\\%$。' },
    { p0: 0.460, p1: 0.590, text: '大跌来了，传统直觉是砍仓止损；可强行卖出现货在制度和会计上根本行不通，这 $1$ 亿元底仓只能留在场内硬扛。' },
    { p0: 0.590, p1: 0.760, text: '既然底仓不能动，破局办法就是体外对冲：我们在底仓外挂上两件衍生品工具——做空（先借卖、跌了赚钱的空头）$\\mathrm{IH}$ 上证50股指期货，再搭配买入 $510050$ 平值认沽期权（相当于按现价买一份下跌赔付保险）。' },
    { p0: 0.760, p1: 1.010, text: '这套外挂组合既能挡住暴跌冲击，需要预留的交易押金——也就是保证金——历史峰值仅 $11.5\\%$（均值仅 $0.76\\%$），远低于 $30\\%$ 的风控上限，同时不碰现货底仓、股息照收不误。' }
  ];

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sfisf-fvoci-lockin'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var crashCandles = build2018CrashCandles(data);

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: 12.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Smooth tweenTransform vault shift from Beat 1 center (360) -> Beat 2/3 right (500)
        var shiftProg = seg(p, 0.28, 0.39);
        var fromRect = { x: 360, y: 226, w: 56, h: 56 };
        var toRect = { x: 500, y: 224, w: 46, h: 46 };
        var vRect = typeof root.tweenTransform === 'function'
          ? root.tweenTransform(ctx, shiftProg, fromRect, toRect)
          : {
              x: lerp(fromRect.x, toRect.x, easeInOutCubic(shiftProg)),
              y: lerp(fromRect.y, toRect.y, easeInOutCubic(shiftProg)),
              w: lerp(fromRect.w, toRect.w, easeInOutCubic(shiftProg)),
              h: lerp(fromRect.h, toRect.h, easeInOutCubic(shiftProg))
            };
        var vx = vRect.x;
        var vy = vRect.y;
        var vr = vRect.w;

        drawAmbientStage(ctx, w, h, vx, vy);

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : null;
        if (cam) cam.apply(ctx);

        // Impact shake impulse right on the -23.63% crash impact & scissor shatter peak (p = 0.50..0.58)
        var shatterImpulse = (p >= 0.50 && p <= 0.58)
          ? Math.pow(1 - seg(p, 0.50, 0.58), 1.35)
          : 0;
        var shake = (shatterImpulse > 0.005 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shatterImpulse, t, { maxAmp: 4.0, freq: 44 })
          : null;

        // Beat choreography envelopes
        var clasp1Prog = seg(p, 0.08, 0.19);
        var clasp2Prog = seg(p, 0.15, 0.26);
        var plusTagAlpha = 1 - seg(p, 0.24, 0.30);
        var klineSweep = seg(p, 0.32, 0.45);
        var impactRecoil = (p >= 0.50 && p <= 0.585) ? (1 - seg(p, 0.50, 0.585)) : 0;
        var shieldProg = seg(p, 0.58, 0.69);
        var deflectActive = seg(p, 0.69, 0.76);

        // 1. Beat 2+ Tight real/GBM 2018 510880 TradingView K-lines on left
        drawCrashKlines(ctx, crashCandles, klineSweep);

        // 2. Uninterrupted rising golden dividend coins from the vault top
        drawRisingDividendCoins(ctx, vx, vy, vr, p, plusTagAlpha);

        // 3. The single golden 1.00亿 (510880) vault + left FVOCI & right SFISF steel clasps
        drawGoldenVault(ctx, vx, vy, vr, p, impactRecoil, clasp1Prog, clasp2Prog);

        // 4. Beat 2 crimson crash shockwaves & shattering "卖出" scissor (peak at p = 0.50..0.58)
        drawShockwaveAndScissor(ctx, p, vx, vy, vr, deflectActive);

        // 5. Beat 3 external detachable IH + 平值认沽 force-field & far-right 11.5%/30% margin bar
        drawExternalShieldAndMarginBar(ctx, p, vx, vy, vr, shieldProg, deflectActive);

        if (shake) shake.restore(ctx);
        if (cam) cam.restore(ctx);

        // Brief crimson vignette pulse during the -23.63% crash impact & scissor shatter
        var vigIn = seg(p, 0.46, 0.51);
        var vigOut = 1 - seg(p, 0.53, 0.595);
        var vigInten = vigIn * vigOut * 0.85;
        if (vigInten > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, w, h, vigInten, '#ef4444');
        }
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
