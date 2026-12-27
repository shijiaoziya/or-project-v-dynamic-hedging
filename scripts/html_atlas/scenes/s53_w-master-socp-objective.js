/**
 * Scene 53 (#w-master-socp-objective): 完整两期 DRO-CVaR 目标函数总装配
 * 3Blue1Brown Single-Focal-Point Physical Cinema (zoom = 1.0, ZERO PPT cards, ZERO text sprawl).
 *
 * Bridges s30 (CVaR), s31-32 (margin & L1 turnover), s33 (T-5 rollover),
 * s34 (Wasserstein SOCP cone ||x||_2 <= t), and s35 (608x616 sparse matrix)
 * into the unified two-stage DRO-CVaR SOCP blueprint (docs/study_guide.md §3.3 L735).
 *
 * Choreography (WORLD 720x440, duration 12.5s):
 *   Beat 1 (0.00 -> 0.40): Four wordless physical apparatuses (CVaR laser trough, L1 diamond,
 *     T-5 rollover gate, 3D SOCP cone) fly down one-by-one along glowing comet trails to dock
 *     cleanly above the master equation rail, firing horizontal underline flares strictly below
 *     the text (zero spark/icon overlap on CVaR_5 or alpha*c); once all four lock, the top
 *     shelf collapses completely and the assembled master rail glides upward to y = 68.
 *   Beat 2 (0.40 -> 0.68): Single-focal-point red coiled elastic spring rope pulls the x_t marble
 *     directly clamped inside interlocking golden-amber jagged friction jaws; tension builds until
 *     the jaws violently snap wide apart right around x_t with applyImpactShake + drawImpactFlash
 *     + drawVignettePulse + one single expanding one-shot shockwave ring!
 *   Beat 3 (0.68 -> 1.00): Three crisp left-column constraints with distinct micro-glyphs pair
 *     with three staggered geometric sculptor pieces (margin cut, SOCP arc, hinge wedge) that
 *     sequentially converge and cleanly resolve into ONE razor-sharp multi-colored feasible
 *     contour (zero overlapping blob); particles pour from top objective + sculpted contour into
 *     the 616 / 608 sparse matrix, swept by a diagonal laser that ejects the glowing x_t^{raw} orb!
 *
 * Registers: window.SCENE_STUDIO['w-master-socp-objective']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    rail: 'rgba(148,163,184,0.26)',
    axis: 'rgba(148,163,184,0.44)',
    crimson: '#ef5350',
    crimsonBright: '#ff7961',
    amber: '#fb923c',
    amberBright: '#fdba74',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#26a69a',
    emeraldBright: '#5eead4',
    fut: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 440;

  // Four initial physical apparatuses (all clear of top-right || pause button x>=664, y<=48)
  var ICONS = [
    { id: 'cvar', x: 112, y: 92, color: C.crimson, bright: C.crimsonBright, t0: 0.05, t1: 0.16 },
    { id: 'l1',   x: 274, y: 92, color: C.amber,   bright: C.amberBright,   t0: 0.13, t1: 0.24 },
    { id: 'roll', x: 436, y: 92, color: C.cyan,    bright: C.cyanBright,    t0: 0.21, t1: 0.31 },
    { id: 'cone', x: 594, y: 92, color: C.gold,    bright: C.goldBright,    t0: 0.28, t1: 0.38 }
  ];

  var RAIL_TERMS = [
    { id: 'cvar', expr: '$(1-w)\\text{CVaR}_5 + w\\text{CVaR}_{10}$', color: C.crimsonBright, lineColor: C.crimson },
    { id: 'l1',   expr: '$\\alpha c(u_1^++u_1^-)+\\beta\\alpha c(u_2^++u_2^-)$', color: C.amberBright, lineColor: C.amber },
    { id: 'roll', expr: '$\\beta_{\\text{roll}}\\cdot\\text{roll}$', color: C.cyanBright, lineColor: C.cyan },
    { id: 'cone', expr: '$\\rho(t_1+\\beta t_2)$', color: C.goldBright, lineColor: C.gold }
  ];

  var MINI_LOSSES = [0.12, 0.22, 0.34, 0.48, 0.64, 0.82, 1.00];

  var MINI_STRIPS = [];
  for (var si = 0; si < 16; si++) {
    MINI_STRIPS.push(0.30 + 0.44 * Math.abs(Math.sin((si + 1) * 1.91)));
  }

  // Deterministic spark shards flying off shattered jaw teeth
  var BREAK_SPARKS = [];
  for (var bsi = 0; bsi < 12; bsi++) {
    var ang = (bsi / 12) * Math.PI * 2 + 0.21 * Math.sin(bsi * 3.1);
    BREAK_SPARKS.push({
      vx: Math.cos(ang),
      vy: Math.sin(ang),
      dist: 36 + (bsi % 4) * 16,
      gold: bsi % 2 === 0
    });
  }

  // ---------------------------------------------------------------------------
  // Pure Math & Canvas Helpers (Zero-Dependency, Headless Mock Safe)
  // ---------------------------------------------------------------------------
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
    var c1 = 1.45;
    var c3 = c1 + 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function drawEllipseSafe(ctx, cx, cy, rx, ry, startAng, endAng) {
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, startAng, endAng);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(Math.max(0.5, rx), Math.max(0.5, ry));
    ctx.arc(0, 0, 1, startAng, endAng);
    ctx.restore();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var callOpts = {
      size: o.size || 12,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    };
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, callOpts);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]|\\text|\\mathrm/g, ''), x, y, callOpts);
    }
    ctx.restore();
  }

  function measureMathSafe(ctx, expr, size) {
    if (typeof root.measureMath === 'function') {
      var m = root.measureMath(ctx, expr, { size: size });
      if (m && typeof m.width === 'number' && m.width > 0) {
        return {
          w: m.width,
          h: Math.max(size + 4, (m.ascent || size * 0.78) + (m.descent || size * 0.24))
        };
      }
    }
    ctx.save();
    ctx.font = '600 ' + size + 'px ' + MONO;
    var clean = String(expr)
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\(alpha|beta|rho|eta|nabla|cdot|odot|le|ge|in|to|pm)/g, 'a')
      .replace(/[$\\{}^_]/g, '');
    var w = ctx.measureText(clean).width;
    ctx.restore();
    return { w: Math.max(10, w), h: size + 4 };
  }

  function drawGlowAura(ctx, cx, cy, r, color, alpha) {
    if (alpha <= 0.01 || r <= 0.5 || typeof ctx.createRadialGradient !== 'function') return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    var g = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(11,15,25,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Sleek horizontal flare strictly along the underline (y = railY + 18),
   * max vertical extent <= 5px so it NEVER touches formula letters above!
   */
  function drawUnderlineFlare(ctx, cx, yLine, halfSpan, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan, yLine);
    ctx.lineTo(cx + halfSpan, yLine);
    ctx.stroke();

    ctx.strokeStyle = C.ivory;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan * 0.55, yLine);
    ctx.lineTo(cx + halfSpan * 0.55, yLine);
    ctx.stroke();

    // Small downward-only spark rays below the underline (strictly y >= yLine)
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    for (var i = -2; i <= 2; i++) {
      var sx = cx + i * (halfSpan * 0.28);
      var len = i === 0 ? 7 : (Math.abs(i) === 1 ? 5.5 : 4);
      ctx.beginPath();
      ctx.moveTo(sx, yLine + 1);
      ctx.lineTo(sx + i * 2.2, yLine + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSpark(ctx, cx, cy, r, color, alpha, rot) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      var a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.5, r * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 7, len * 0.45);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * (hl * 0.65), y2 - uy * (hl * 0.65));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * ux + hl * 0.44 * uy, y2 - hl * uy - hl * 0.44 * ux);
    ctx.lineTo(x2 - hl * ux - hl * 0.44 * uy, y2 - hl * uy + hl * 0.44 * ux);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function evalCubicBezier(p0, p1, p2, p3, u) {
    var inv = 1 - u;
    var inv2 = inv * inv;
    var inv3 = inv2 * inv;
    var u2 = u * u;
    var u3 = u2 * u;
    return {
      x: inv3 * p0.x + 3 * inv2 * u * p1.x + 3 * inv * u2 * p2.x + u3 * p3.x,
      y: inv3 * p0.y + 3 * inv2 * u * p1.y + 3 * inv * u2 * p2.y + u3 * p3.y
    };
  }

  // ---------------------------------------------------------------------------
  // Wordless Physical Apparatus Icons (Scalable & Flyable)
  // ---------------------------------------------------------------------------
  function drawIconCVaR(ctx, cx, cy, scale, t, boost, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    drawGlowAura(ctx, 0, 0, 44 + 10 * boost, C.crimson, 0.18 + 0.20 * boost);

    var baseY = 24;
    var topY = -24;
    var plotH = baseY - topY;
    var barsX = -34;
    var slotW = 7.2;
    var barW = 5.0;

    var etaNorm = 0.58 + 0.09 * Math.sin(t * 2.2);
    var laserY = baseY - etaNorm * plotH;

    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(barsX - 2, baseY);
    ctx.lineTo(barsX + MINI_LOSSES.length * slotW + 2, baseY);
    ctx.stroke();

    for (var i = 0; i < MINI_LOSSES.length; i++) {
      var val = MINI_LOSSES[i];
      var bx = barsX + i * slotW + 1;
      var bh = val * plotH;
      var by = baseY - bh;
      var isTail = val > etaNorm;

      var safeTop = isTail ? laserY : by;
      ctx.fillStyle = 'rgba(100,116,139,0.52)';
      ctx.fillRect(bx, safeTop, barW, baseY - safeTop);

      if (isTail) {
        ctx.fillStyle = C.crimson;
        ctx.fillRect(bx, by, barW, laserY - by);
        ctx.fillStyle = C.crimsonBright;
        ctx.fillRect(bx, by, barW, Math.min(2.4, laserY - by));
      }
    }

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.8 + 0.4 * boost;
    ctx.beginPath();
    ctx.moveTo(barsX - 4, laserY);
    ctx.lineTo(barsX + MINI_LOSSES.length * slotW + 4, laserY);
    ctx.stroke();

    var troughX = 20;
    var troughW = 14;
    var troughTop = -10;
    var fillH = (baseY - troughTop - 4) * (0.54 + 0.14 * Math.sin(t * 2.2 - 0.6));

    ctx.strokeStyle = C.crimsonBright;
    ctx.lineWidth = 1.35;
    setDashSafe(ctx, [3, 2]);
    ctx.beginPath();
    ctx.moveTo(barsX + 6 * slotW + 3, topY + 2);
    ctx.quadraticCurveTo(troughX - 2, topY - 7, troughX + troughW * 0.5, baseY - fillH);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.fillStyle = 'rgba(239,83,80,0.74)';
    ctx.fillRect(troughX + 1.5, baseY - fillH, troughW - 3, fillH - 1);
    ctx.strokeStyle = 'rgba(226,232,240,0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(troughX, troughTop);
    ctx.lineTo(troughX, baseY);
    ctx.lineTo(troughX + troughW, baseY);
    ctx.lineTo(troughX + troughW, troughTop);
    ctx.stroke();

    ctx.restore();
  }

  function drawIconL1Diamond(ctx, cx, cy, scale, t, boost, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    drawGlowAura(ctx, 0, 0, 44 + 10 * boost, C.amber, 0.18 + 0.20 * boost);

    var R = 25 * (1 + 0.05 * Math.sin(t * 2.5));
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-R - 8, 0);
    ctx.lineTo(R + 8, 0);
    ctx.moveTo(0, -R - 6);
    ctx.lineTo(0, R + 6);
    ctx.stroke();

    var rIn = R * 0.54;
    ctx.strokeStyle = 'rgba(251,146,60,0.36)';
    ctx.lineWidth = 1;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(0, -rIn);
    ctx.lineTo(rIn, 0);
    ctx.lineTo(0, rIn);
    ctx.lineTo(-rIn, 0);
    ctx.closePath();
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.fillStyle = 'rgba(251,146,60,' + (0.16 + 0.14 * boost).toFixed(2) + ')';
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 2.0 + 0.4 * boost;
    ctx.beginPath();
    ctx.moveTo(0, -R);
    ctx.lineTo(R, 0);
    ctx.lineTo(0, R);
    ctx.lineTo(-R, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    var step = R * 0.58;
    drawArrow(ctx, -step * 0.82, 6, step * 0.26, 6, '#22c55e', 1.9, 5.5);
    drawArrow(ctx, step * 0.26, 6, step * 0.26, -step * 0.92, C.crimson, 1.9, 5.5);

    ctx.fillStyle = C.amberBright;
    ctx.beginPath();
    ctx.arc(0, -R, 2.3, 0, Math.PI * 2);
    ctx.arc(R, 0, 2.3, 0, Math.PI * 2);
    ctx.arc(0, R, 2.3, 0, Math.PI * 2);
    ctx.arc(-R, 0, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawIconRolloverGate(ctx, cx, cy, scale, t, boost, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    drawGlowAura(ctx, 0, 0, 44 + 10 * boost, C.cyan, 0.17 + 0.20 * boost);

    var baseY = 23;
    var gateTop = -22;

    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-34, baseY);
    ctx.lineTo(34, baseY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(56,189,248,0.52)';
    ctx.fillRect(-28, baseY - 26, 14, 26);
    ctx.strokeStyle = C.fut;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-28, baseY - 26, 14, 26);

    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 2.1 + 0.5 * boost;
    ctx.beginPath();
    ctx.moveTo(0, gateTop);
    ctx.lineTo(0, baseY);
    ctx.stroke();

    ctx.strokeStyle = C.cyanBright;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-7, gateTop + 3);
    ctx.lineTo(7, gateTop + 3);
    ctx.stroke();

    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(0, baseY, 2.6 + 0.7 * Math.sin(t * 2.8), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(34,211,238,0.44)';
    ctx.fillRect(14, baseY - 22, 14, 22);
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(14, baseY - 22, 14, 22);
    ctx.fillStyle = C.crimson;
    ctx.fillRect(14, baseY - 27, 14, 4.5);

    ctx.strokeStyle = C.cyanBright;
    ctx.lineWidth = 1.45;
    setDashSafe(ctx, [3, 2]);
    ctx.beginPath();
    ctx.moveTo(-18, baseY - 28);
    ctx.quadraticCurveTo(0, -31, 21, baseY - 29);
    ctx.stroke();
    setDashSafe(ctx, []);

    var uArc = (t * 0.5) % 1;
    var invA = 1 - uArc;
    var bx = invA * invA * (-18) + uArc * uArc * 21;
    var by = invA * invA * (baseY - 28) + 2 * invA * uArc * (-31) + uArc * uArc * (baseY - 29);
    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawIconSOCPCone(ctx, cx, cy, scale, t, boost, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    drawGlowAura(ctx, 0, 0, 44 + 10 * boost, C.gold, 0.20 + 0.20 * boost);

    var rX = 24;
    var rY = 8.2;
    var topY = -17;
    var apexY = 25;

    var bodyFill = 'rgba(247,183,49,0.24)';
    if (typeof ctx.createLinearGradient === 'function') {
      var lg = ctx.createLinearGradient(-rX, topY, rX, topY);
      lg.addColorStop(0, 'rgba(253,230,138,' + (0.36 + 0.16 * boost).toFixed(2) + ')');
      lg.addColorStop(0.5, 'rgba(247,183,49,' + (0.28 + 0.18 * boost).toFixed(2) + ')');
      lg.addColorStop(1, 'rgba(180,83,9,' + (0.18 + 0.12 * boost).toFixed(2) + ')');
      bodyFill = lg;
    }
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(-rX, topY);
    ctx.lineTo(0, apexY);
    ctx.lineTo(rX, topY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(247,183,49,' + (0.20 + 0.14 * boost).toFixed(2) + ')';
    ctx.beginPath();
    drawEllipseSafe(ctx, 0, topY, rX, rY, 0, Math.PI * 2);
    ctx.fill();

    var midT = 0.52 + 0.09 * Math.sin(t * 2.3);
    var midY = lerp(apexY, topY, midT);
    ctx.strokeStyle = 'rgba(254,240,138,0.62)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    drawEllipseSafe(ctx, 0, midY, rX * midT, rY * midT, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248,250,252,0.62)';
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(0, apexY);
    ctx.lineTo(0, topY - 4);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.strokeStyle = boost > 0.25 ? C.goldBright : C.gold;
    ctx.lineWidth = 1.8 + 0.35 * boost;
    ctx.beginPath();
    ctx.moveTo(-rX, topY);
    ctx.lineTo(0, apexY);
    ctx.lineTo(rX, topY);
    ctx.stroke();

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    drawEllipseSafe(ctx, 0, topY, rX, rY, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(0, apexY, 2.5 + 0.6 * boost, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawApparatusById(ctx, id, cx, cy, scale, t, boost, alpha) {
    if (id === 'cvar') drawIconCVaR(ctx, cx, cy, scale, t, boost, alpha);
    else if (id === 'l1') drawIconL1Diamond(ctx, cx, cy, scale, t, boost, alpha);
    else if (id === 'roll') drawIconRolloverGate(ctx, cx, cy, scale, t, boost, alpha);
    else if (id === 'cone') drawIconSOCPCone(ctx, cx, cy, scale, t, boost, alpha);
  }

  // ---------------------------------------------------------------------------
  // Dynamic Master Equation Rail Layout
  // ---------------------------------------------------------------------------
  function computeRailLayout(ctx, railY) {
    var baseSize = 13.4;
    var minExpr = '$\\min$';
    var plusExpr = '$+$';

    function measureAll(sz) {
      var minM = measureMathSafe(ctx, minExpr, sz + 0.6);
      var plusM = measureMathSafe(ctx, plusExpr, sz);
      var gap = sz * 0.52;
      var items = [];
      var total = minM.w + gap * 1.15;
      for (var i = 0; i < RAIL_TERMS.length; i++) {
        var tm = measureMathSafe(ctx, RAIL_TERMS[i].expr, sz);
        items.push({ term: RAIL_TERMS[i], icon: ICONS[i], w: tm.w, h: tm.h });
        total += tm.w;
        if (i < RAIL_TERMS.length - 1) total += plusM.w + gap * 1.3;
      }
      return { sz: sz, minW: minM.w, plusW: plusM.w, gap: gap, items: items, total: total };
    }

    var lay = measureAll(baseSize);
    if (lay.total > 642) {
      lay = measureAll(Math.max(10.0, baseSize * (642 / lay.total)));
    }

    var startX = Math.min((WORLD_W - lay.total) * 0.5, 650 - lay.total);
    var curX = startX;
    var minCx = curX + lay.minW * 0.5;
    curX += lay.minW + lay.gap * 1.15;

    var slots = [];
    var plusXs = [];
    for (var j = 0; j < lay.items.length; j++) {
      var it = lay.items[j];
      slots.push({
        term: it.term,
        icon: it.icon,
        xL: curX,
        xR: curX + it.w,
        cx: curX + it.w * 0.5,
        y: railY,
        w: it.w
      });
      curX += it.w;
      if (j < lay.items.length - 1) {
        plusXs.push(curX + lay.gap * 0.65 + lay.plusW * 0.5);
        curX += lay.plusW + lay.gap * 1.3;
      }
    }

    return {
      sz: lay.sz,
      startX: startX,
      endX: startX + lay.total,
      minCx: minCx,
      slots: slots,
      plusXs: plusXs
    };
  }

  // ---------------------------------------------------------------------------
  // Beat 2: Red Elastic Spring Rope Clamped Directly in Golden Friction Jaws
  //         -> Shatter Breakout with Impact Shake, Flash & One-Shot Shockwave!
  // ---------------------------------------------------------------------------
  function drawSpringAndFrictionMachine(ctx, p, t, alpha, slots, railY) {
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha *= alpha;

    var trackY = 268;
    var clampX = 368;
    var winchX = 88;
    var rightAnchorX = 632;

    // Tension builds while jaws clamp directly around x_t (0.40..0.535),
    // then jaws violently shatter open right around x_t at 0.535..0.63 (peak drama at p=0.55!)
    var tension = easeInOutCubic(seg(p, 0.40, 0.535));
    var snapU = seg(p, 0.535, 0.64);
    var breakout = easeOutCubic(snapU);
    var flashU = seg(p, 0.532, 0.605);

    // Marble sits directly inside the clamping teeth while tension builds,
    // and at p=0.55 (snapU=0.14) is tearing right out of the shattering jaw mouth!
    var tremble = (snapU <= 0.02) ? Math.sin(t * 48) * 2.8 * tension : 0;
    var puckX = clampX - Math.pow(breakout, 1.35) * 142 + tremble;

    // Subtle curved force tethers from top equation terms to physical machine
    if (slots && slots.length === 4) {
      ctx.save();
      ctx.globalAlpha *= 0.18 + 0.15 * tension;
      setDashSafe(ctx, [3, 5]);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = C.crimson;
      ctx.beginPath();
      ctx.moveTo(slots[0].cx, railY + 18);
      ctx.quadraticCurveTo(slots[0].cx - 32, 166, winchX + 16, trackY - 22);
      ctx.stroke();

      ctx.strokeStyle = C.gold;
      ctx.beginPath();
      ctx.moveTo(slots[1].cx, railY + 18);
      ctx.quadraticCurveTo(slots[1].cx + 10, 168, clampX - 8, trackY - 38);
      ctx.moveTo(slots[3].cx, railY + 18);
      ctx.quadraticCurveTo(slots[3].cx - 28, 168, clampX + 8, trackY - 38);
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();
    }

    // Open horizontal track
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(winchX, trackY);
    ctx.lineTo(rightAnchorX, trackY);
    ctx.stroke();

    // Right resistance anchor strut connecting wall to clamp housing
    ctx.strokeStyle = 'rgba(251,146,60,' + lerp(0.85, 0.32, breakout).toFixed(2) + ')';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(clampX + 26, trackY);
    ctx.lineTo(rightAnchorX, trackY);
    ctx.stroke();

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(rightAnchorX, trackY - 26);
    ctx.lineTo(rightAnchorX, trackY + 26);
    ctx.stroke();

    // Interlocking Jagged Friction Jaws — physically BITING directly onto the r=17 marble at clampX!
    // When tension exceeds threshold, jaws violently blow apart vertically & tilt open!
    var jawBlow = easeOutCubic(seg(p, 0.535, 0.60));
    var jawSep = jawBlow * 44;
    var jawTilt = jawBlow * 0.44;
    var jawAlpha = alpha * lerp(1.0, 0.35, seg(p, 0.58, 0.65));

    function drawClampingJaw(side) {
      ctx.save();
      ctx.globalAlpha = jawAlpha;
      // Anchor pivot slightly right of marble so teeth wrap squarely around x_t at clampX!
      ctx.translate(clampX, trackY + side * (16 + jawSep));
      ctx.rotate(-side * jawTilt);

      ctx.fillStyle = side < 0 ? 'rgba(247,183,49,0.26)' : 'rgba(251,146,60,0.26)';
      ctx.strokeStyle = side < 0 ? C.gold : C.amber;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      var jawL = -26;
      var jawR = 26;
      var backY = side * 14;
      ctx.moveTo(jawL, backY);
      ctx.lineTo(jawR, backY);
      ctx.lineTo(jawR, 0);
      // Curved concave jagged bite profile wrapping tightly around the circular marble
      var teeth = 5;
      var step = (jawR - jawL) / teeth;
      for (var ti = teeth - 1; ti >= 0; ti--) {
        var xMid = jawL + (ti + 0.5) * step;
        var xLeft = jawL + ti * step;
        var biteDepth = (ti === 2) ? 6 : 10; // deeper outer fangs hugging marble rim
        ctx.lineTo(xMid, -side * biteDepth);
        ctx.lineTo(xLeft, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawClampingJaw(-1);
    drawClampingJaw(1);

    // Left Crimson Winch Post
    drawGlowAura(ctx, winchX, trackY, 26 + 18 * tension, C.crimson, 0.25 + 0.30 * tension);
    ctx.strokeStyle = C.crimsonBright;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(winchX, trackY - 28);
    ctx.lineTo(winchX, trackY + 28);
    ctx.stroke();

    // Taut Red Coiled Elastic Spring Rope (winchX -> puckX - 18)
    var spStartX = winchX + 4;
    var spEndX = puckX - 18;
    var spLen = Math.max(24, spEndX - spStartX);
    var coils = 13;
    var amp = lerp(15, 7.2, tension) + breakout * 5.0;
    var vib = (snapU <= 0.02 ? Math.sin(t * 54) * 1.5 * tension : Math.sin(t * 24) * 1.8 * (1 - breakout));

    ctx.save();
    ctx.strokeStyle = C.crimson;
    ctx.globalAlpha = alpha * (0.28 + 0.36 * tension);
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(spStartX, trackY);
    for (var ci = 1; ci < coils; ci++) {
      var cxS = spStartX + (ci / coils) * spLen;
      var cyS = trackY + ((ci % 2 === 0 ? -1 : 1) * amp) + vib;
      ctx.lineTo(cxS, cyS);
    }
    ctx.lineTo(spEndX, trackY);
    ctx.stroke();

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = tension > 0.72 ? '#ff9e80' : C.crimsonBright;
    ctx.lineWidth = 2.4 + 0.9 * tension;
    ctx.beginPath();
    ctx.moveTo(spStartX, trackY);
    for (var cj = 1; cj < coils; cj++) {
      var cx2 = spStartX + (cj / coils) * spLen;
      var cy2 = trackY + ((cj % 2 === 0 ? -1 : 1) * amp) + vib;
      ctx.lineTo(cx2, cy2);
    }
    ctx.lineTo(spEndX, trackY);
    ctx.stroke();
    ctx.restore();

    // Motion wake trail behind marble after tearing free
    if (breakout > 0.04) {
      ctx.save();
      var trailG = typeof ctx.createLinearGradient === 'function'
        ? ctx.createLinearGradient(puckX, trackY, clampX, trackY)
        : C.crimson;
      if (typeof trailG !== 'string') {
        trailG.addColorStop(0, 'rgba(255,121,97,0.75)');
        trailG.addColorStop(1, 'rgba(239,83,80,0)');
      }
      ctx.strokeStyle = trailG;
      ctx.lineWidth = 10 * (1 - breakout * 0.30);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(puckX + 10, trackY);
      ctx.lineTo(clampX, trackY);
      ctx.stroke();
      ctx.restore();
    }

    // ONE-SHOT Shockwave Ring + drawImpactFlash + Flying Shards ONLY at the exact jaw shatter moment!
    if (flashU > 0.005 && flashU < 0.995) {
      var sEase = easeOutCubic(flashU);
      var fade = Math.sin(flashU * Math.PI);

      // Single crisp one-shot shockwave ring
      ctx.save();
      ctx.strokeStyle = C.goldBright;
      ctx.globalAlpha = alpha * fade * 0.92;
      ctx.lineWidth = lerp(3.4, 0.8, sEase);
      ctx.beginPath();
      ctx.arc(clampX, trackY, lerp(18, 96, sEase), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, clampX, trackY, 54, flashU, { color: C.crimsonBright, sparks: 10 });
      }

      // Flying golden teeth shards
      for (var k = 0; k < BREAK_SPARKS.length; k++) {
        var spk = BREAK_SPARKS[k];
        var sx = clampX + spk.vx * spk.dist * sEase;
        var sy = trackY + spk.vy * spk.dist * sEase;
        ctx.save();
        ctx.globalAlpha = alpha * (1 - flashU);
        ctx.fillStyle = spk.gold ? C.goldBright : C.crimsonBright;
        ctx.beginPath();
        ctx.arc(sx, sy, lerp(2.8, 0.8, sEase), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (tension > 0.25 && snapU <= 0.005) {
      // Strain sparks grinding directly on marble rim inside jaws
      drawSpark(ctx, clampX - 15, trackY - 11, 6.5 * tension, C.goldBright, 0.78 * tension, t * 5);
      drawSpark(ctx, clampX - 15, trackY + 11, 6.5 * tension, C.amberBright, 0.78 * tension, -t * 5);
    }

    // Central x_t Metallic Marble
    var marbleColor = snapU > 0.02 ? C.crimsonBright : C.gold;
    drawGlowAura(ctx, puckX, trackY, 30, marbleColor, 0.42 + 0.24 * tension);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = marbleColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(puckX, trackY, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawMathSafe(ctx, '$x_t$', puckX, trackY, { size: 13, color: C.ivory });

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Beat 3: Staggered 3-Piece Feasible Sculptor -> Clean Multi-Colored Contour
  //         -> Particle Pour into 616/608 Sparse Matrix -> Laser -> x_t^{raw}
  // ---------------------------------------------------------------------------
  function drawMiniConstraintGlyph(ctx, kind, cx, cy, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (kind === 'margin') {
      ctx.fillStyle = 'rgba(251,146,60,0.20)';
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 7);
      ctx.lineTo(cx + 7, cy + 7);
      ctx.lineTo(cx + 7, cy - 7);
      ctx.lineTo(cx - 1, cy - 7);
      ctx.lineTo(cx - 7, cy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'cone') {
      ctx.fillStyle = 'rgba(247,183,49,0.22)';
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = C.crimsonBright;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 6);
      ctx.lineTo(cx - 1, cy + 6);
      ctx.lineTo(cx + 7, cy - 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Staggered 3-piece feasible assembly:
   *   p = 0.69..0.84: 3 distinct geometric pieces appear one-by-one clearly separated,
   *                   then slide inward sequentially while dissolving inner lines.
   *   p = 0.84..1.00: Cleanly resolves into ONE razor-sharp multi-colored feasible contour
   *                   (amber cut edge + gold SOCP arc + crimson hinge floor — ZERO blob!).
   */
  function drawStaggeredFeasibleSculptor(ctx, cx, cy, p, t, alpha) {
    if (alpha <= 0.01) return;

    var piece1In = easeOutCubic(seg(p, 0.69, 0.75));
    var piece2In = easeOutCubic(seg(p, 0.73, 0.79));
    var piece3In = easeOutCubic(seg(p, 0.77, 0.83));
    var mergeU = easeInOutCubic(seg(p, 0.80, 0.88));
    var contourU = easeOutCubic(seg(p, 0.83, 0.90));
    var rawFade = 1 - easeInOutCubic(seg(p, 0.82, 0.88));

    ctx.save();
    ctx.globalAlpha *= alpha;

    // 1. Staggered Raw Pieces (clearly separated horizontally before smoothly merging & fading out)
    if (rawFade > 0.01) {
      var sepX = lerp(74, 0, mergeU);

      // Piece 1 (Left): Amber Margin Half-Plane / Cut-Corner Polygon
      if (piece1In > 0.01) {
        ctx.save();
        ctx.globalAlpha *= piece1In * rawFade;
        ctx.translate(cx - sepX, cy);
        ctx.fillStyle = 'rgba(251,146,60,0.18)';
        ctx.strokeStyle = C.amber;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-22, 19);
        ctx.lineTo(20, 19);
        ctx.lineTo(20, -19);
        ctx.lineTo(-2, -19);
        ctx.lineTo(-22, -1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = C.amberBright;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-24, 1);
        ctx.lineTo(0, -21);
        ctx.stroke();
        ctx.restore();
      }

      // Piece 2 (Center): Golden SOCP Disk
      if (piece2In > 0.01) {
        ctx.save();
        ctx.globalAlpha *= piece2In * rawFade;
        ctx.translate(cx, cy + lerp(8, 0, mergeU));
        ctx.fillStyle = 'rgba(247,183,49,0.18)';
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Piece 3 (Right): Crimson ReLU Hinge Ramp
      if (piece3In > 0.01) {
        ctx.save();
        ctx.globalAlpha *= piece3In * rawFade;
        ctx.translate(cx + sepX, cy);
        ctx.fillStyle = 'rgba(239,83,80,0.16)';
        ctx.strokeStyle = C.crimsonBright;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-20, 18);
        ctx.lineTo(-2, 18);
        ctx.lineTo(20, -16);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Final Razor-Sharp Multi-Colored Feasible Silhouette (ONE crisp non-overlapping contour!)
    if (contourU > 0.01) {
      var sc = lerp(0.86, 1.0, contourU);
      var pulse = 0.88 + 0.12 * Math.sin(t * 4.0);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.globalAlpha *= contourU;

      drawGlowAura(ctx, 0, 0, 44, C.gold, 0.24 * pulse);

      // Clean translucent interior fill (single polygon with curved SOCP right edge)
      ctx.fillStyle = 'rgba(247,183,49,0.13)';
      ctx.beginPath();
      ctx.moveTo(-28, 22);       // bottom-left
      ctx.lineTo(24, 22);        // bottom-right (crimson hinge floor)
      ctx.quadraticCurveTo(36, 0, 12, -22); // curved golden SOCP arc
      ctx.lineTo(-6, -22);       // top flat edge
      ctx.lineTo(-28, -2);       // amber diagonal 30% margin cut
      ctx.closePath();
      ctx.fill();

      // Segment A (Amber): Slanted 30% Margin Cut + Left Edge
      ctx.strokeStyle = C.amberBright;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-28, 22);
      ctx.lineTo(-28, -2);
      ctx.lineTo(-6, -22);
      ctx.stroke();

      // Segment B (Gold): Curved SOCP Cone Arc Boundary
      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-6, -22);
      ctx.lineTo(12, -22);
      ctx.quadraticCurveTo(36, 0, 24, 22);
      ctx.stroke();

      // Segment C (Crimson): Hinge Non-Negativity Floor + Corner Node
      ctx.strokeStyle = C.crimsonBright;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-28, 22);
      ctx.lineTo(24, 22);
      ctx.stroke();

      // Glowing feasible optimum star vertex inside contour
      ctx.fillStyle = C.ivory;
      ctx.beginPath();
      ctx.arc(-8, 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      drawGlowAura(ctx, -8, 4, 12, C.emeraldBright, 0.72);

      // Brief impact flash when the 3 pieces snap into the clean silhouette
      var lockFlashU = seg(p, 0.85, 0.91);
      if (lockFlashU > 0.01 && lockFlashU < 0.99 && typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, 0, 0, 34, lockFlashU, { color: C.goldBright, sparks: 6 });
      }

      ctx.restore();
    }

    ctx.restore();
  }

  function drawSparseMatrixWithLaser(ctx, x, y, w, h, appearU, scanU, alpha) {
    if (appearU <= 0.01 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= appearU * alpha;

    ctx.fillStyle = 'rgba(15,23,42,0.56)';
    ctx.fillRect(x, y, w, h);

    var coreW = w * 0.34;
    var coreH = h * 0.32;
    var zW = w - coreW;
    var zH = h - coreH;
    var halfZW = zW * 0.5;
    var halfZH = zH * 0.5;

    ctx.fillStyle = 'rgba(56,189,248,0.24)';
    ctx.fillRect(x + 2, y + 2, coreW - 3, coreH * 0.42);
    ctx.fillStyle = 'rgba(251,146,60,0.38)';
    ctx.fillRect(x + 2, y + coreH * 0.46, coreW * 0.58, coreH * 0.22);
    ctx.fillStyle = 'rgba(247,183,49,0.46)';
    ctx.fillRect(x + 2, y + coreH * 0.72, coreW - 3, coreH * 0.24);

    for (var i = 0; i < MINI_STRIPS.length; i++) {
      var ry = y + coreH + (i / MINI_STRIPS.length) * zH;
      var rh = zH / MINI_STRIPS.length - 0.8;
      ctx.fillStyle = 'rgba(56,189,248,' + (MINI_STRIPS[i] * 0.65).toFixed(2) + ')';
      ctx.fillRect(x + 3, ry, coreW * 0.28, rh);
      if (i >= MINI_STRIPS.length / 2) {
        ctx.fillStyle = 'rgba(192,132,252,' + (MINI_STRIPS[i] * 0.62).toFixed(2) + ')';
        ctx.fillRect(x + 3 + coreW * 0.32, ry, coreW * 0.28, rh);
      }
    }

    var seg1Bright = clamp01(scanU * 2.2);
    var seg2Bright = clamp01((scanU - 0.42) * 2.2);

    ctx.strokeStyle = seg1Bright > 0.15 ? C.emeraldBright : 'rgba(38,166,154,0.65)';
    ctx.lineWidth = 2.0 + 1.0 * seg1Bright;
    ctx.beginPath();
    ctx.moveTo(x + coreW + 2, y + coreH + 2);
    ctx.lineTo(x + coreW + halfZW - 2, y + coreH + halfZH - 2);
    ctx.stroke();

    ctx.strokeStyle = seg2Bright > 0.15 ? C.goldBright : 'rgba(38,166,154,0.65)';
    ctx.lineWidth = 2.0 + 1.0 * seg2Bright;
    ctx.beginPath();
    ctx.moveTo(x + coreW + halfZW + 2, y + coreH + halfZH + 2);
    ctx.lineTo(x + w - 3, y + h - 3);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x + coreW, y + 2);
    ctx.lineTo(x + coreW, y + h - 2);
    ctx.moveTo(x + 2, y + coreH);
    ctx.lineTo(x + w - 2, y + coreH);
    ctx.stroke();

    if (scanU > 0.01 && scanU < 0.995) {
      var lx = lerp(x + 12, x + w - 8, scanU);
      var ly = lerp(y + 12, y + h - 8, scanU);
      var barHalf = 22;
      var bx1 = Math.max(x + 2, lx - barHalf);
      var by1 = Math.min(y + h - 2, ly + barHalf);
      var bx2 = Math.min(x + w - 2, lx + barHalf);
      var by2 = Math.max(y + 2, ly - barHalf);

      drawGlowAura(ctx, lx, ly, 26, C.goldBright, 0.72);
      ctx.strokeStyle = 'rgba(247,183,49,0.34)';
      ctx.lineWidth = 8.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.lineTo(bx2, by2);
      ctx.stroke();

      ctx.strokeStyle = C.ivory;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.lineTo(bx2, by2);
      ctx.stroke();
    }

    var lip = 7;
    ctx.strokeStyle = C.ivory;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x + lip, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + lip, y + h);
    ctx.moveTo(x + w - lip, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - lip, y + h);
    ctx.stroke();

    ctx.restore();
  }

  function drawBeat3Pipeline(ctx, p, t, slots, railY) {
    var b3 = seg(p, 0.67, 1.00);
    if (b3 <= 0.005) return;

    var appearU = easeOutCubic(seg(p, 0.67, 0.74));
    var pourU = seg(p, 0.76, 0.89);
    var laserU = easeInOutCubic(seg(p, 0.80, 0.93));
    var ejectU = easeOutBack(seg(p, 0.86, 0.95));

    ctx.save();

    // 1. Minimal Left-Column Constraints + Tiny Distinct Micro-Glyphs
    var cX = 78;
    drawMathSafe(ctx, '$\\text{s.t.}$', 26, 186, { size: 12, color: C.goldBright, alpha: appearU });
    ctx.strokeStyle = 'rgba(247,183,49,' + (0.45 * appearU).toFixed(2) + ')';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(42, 140);
    ctx.lineTo(42, lerp(140, 232, appearU));
    ctx.stroke();

    var r1A = easeOutCubic(seg(p, 0.68, 0.75));
    var r2A = easeOutCubic(seg(p, 0.72, 0.79));
    var r3A = easeOutCubic(seg(p, 0.76, 0.83));

    drawMiniConstraintGlyph(ctx, 'margin', 58, 152, r1A);
    drawMathSafe(ctx, '$-0.12\\,x_k^{\\text{fut}} + \\frac{P_t}{S_t}\\,x_k^{\\text{put}} \\le 0.30$', cX, 152, {
      size: 11.4, color: C.amberBright, align: 'left', alpha: r1A
    });

    drawMiniConstraintGlyph(ctx, 'cone', 58, 188, r2A);
    drawMathSafe(ctx, '$\\|x_k\\|_2 \\le t_k$', cX, 188, {
      size: 11.8, color: C.goldBright, align: 'left', alpha: r2A
    });

    drawMiniConstraintGlyph(ctx, 'hinge', 58, 222, r3A);
    drawMathSafe(ctx, '$z_{k,s} \\ge (L_{k,s} - \\eta_k)^+$', cX, 222, {
      size: 11.2, color: C.crimsonBright, align: 'left', alpha: r3A
    });

    // 2. Staggered 3-Piece Feasible Sculptor -> ONE Clean Multi-Colored Feasible Contour
    drawStaggeredFeasibleSculptor(ctx, 182, 326, p, t, appearU);

    // 3. Sparse 616 / 608 Matrix
    var matX = 384;
    var matY = 198;
    var matW = 128;
    var matH = 128;
    var matCy = matY + matH * 0.5;

    if (pourU > 0.01) {
      var streams = [];
      if (slots && slots.length === 4) {
        for (var si2 = 0; si2 < 4; si2++) {
          streams.push({
            p0: { x: slots[si2].cx, y: railY + 18 },
            p1: { x: slots[si2].cx, y: 146 },
            p2: { x: matX + 24 + si2 * 24, y: 154 },
            p3: { x: matX + 22 + si2 * 26, y: matY + 2 },
            color: slots[si2].term.lineColor
          });
        }
      }
      streams.push({
        p0: { x: 256, y: 186 },
        p1: { x: 324, y: 186 },
        p2: { x: 334, y: matCy - 24 },
        p3: { x: matX - 2, y: matCy - 24 },
        color: C.amber
      });
      streams.push({
        p0: { x: 222, y: 326 },
        p1: { x: 306, y: 326 },
        p2: { x: 328, y: matCy + 20 },
        p3: { x: matX - 2, y: matCy + 20 },
        color: C.gold
      });

      for (var stIdx = 0; stIdx < streams.length; stIdx++) {
        var sm = streams[stIdx];
        ctx.save();
        ctx.strokeStyle = sm.color;
        ctx.globalAlpha = 0.24 * pourU;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(sm.p0.x, sm.p0.y);
        ctx.bezierCurveTo(sm.p1.x, sm.p1.y, sm.p2.x, sm.p2.y, sm.p3.x, sm.p3.y);
        ctx.stroke();

        for (var pk = 0; pk < 4; pk++) {
          var pu = (t * 0.95 + stIdx * 0.17 + pk * 0.25) % 1;
          var ppt = evalCubicBezier(sm.p0, sm.p1, sm.p2, sm.p3, pu);
          ctx.globalAlpha = Math.sin(pu * Math.PI) * 0.95 * pourU;
          ctx.fillStyle = sm.color;
          ctx.beginPath();
          ctx.arc(ppt.x, ppt.y, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(ppt.x, ppt.y, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawSparseMatrixWithLaser(ctx, matX, matY, matW, matH, appearU, laserU, 1.0);

    drawTag(ctx, '616', matX + matW * 0.5, matY - 14, {
      size: 11.5, color: C.fut, mono: true, alpha: appearU
    });
    drawTag(ctx, '608', matX + matW * 0.5, matY + matH + 15, {
      size: 11.5, color: C.emeraldBright, mono: true, alpha: appearU
    });

    // 4. Eject Glowing x_t^{raw} Orb Out the Right Edge!
    var outA = clamp01(ejectU);
    if (outA > 0.01) {
      var startOrbX = matX + matW + 8;
      var endOrbX = 648;
      var orbX = lerp(startOrbX, endOrbX, clamp01(ejectU));
      var orbY = matCy;
      var orbR = 26 * lerp(0.55, 1.0, outA);

      ctx.save();
      var beamG = typeof ctx.createLinearGradient === 'function'
        ? ctx.createLinearGradient(startOrbX, orbY, orbX, orbY)
        : C.emeraldBright;
      if (typeof beamG !== 'string') {
        beamG.addColorStop(0, 'rgba(94,234,212,0.12)');
        beamG.addColorStop(1, 'rgba(94,234,212,0.85)');
      }
      ctx.strokeStyle = beamG;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startOrbX, orbY);
      ctx.lineTo(orbX - orbR + 2, orbY);
      ctx.stroke();
      ctx.restore();

      var ejectFlashU = seg(p, 0.87, 0.96);
      if (ejectFlashU > 0.01 && ejectFlashU < 0.99 && typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, orbX, orbY, 44, ejectFlashU, { color: C.emeraldBright, sparks: 8 });
      }

      drawGlowAura(ctx, orbX, orbY, orbR * 2.2, C.emerald, 0.48 * outA);
      drawGlowAura(ctx, orbX, orbY, orbR * 1.3, C.gold, 0.28 * outA);

      ctx.save();
      ctx.globalAlpha *= outA;
      ctx.fillStyle = 'rgba(15,23,42,0.92)';
      ctx.strokeStyle = C.emeraldBright;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawMathSafe(ctx, '$x_t^{\\text{raw}}$', orbX, orbY, {
        size: 14.5, color: C.ivory, alpha: outA
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-master-socp-objective'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    return root.createStudioStage(el, {
      title: '完整两期 DRO-CVaR 目标函数总装配',
      height: WORLD_H,
      duration: 12.5,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          if (p < 0.40) {
            st.setSubtitle('四大物理组件逐一飞落至色标下划线，磁吸拼装唯一两期主目标（$\\text{CVaR}_5/\\text{CVaR}_{10}$、$L_1$ 换手、$T-5$ 展期与 $\\rho$ 二阶锥）。');
          } else if (p < 0.68) {
            st.setSubtitle('顶部图标收起、焦点落于力平衡弹簧：锯齿摩擦钳咬住 $x_t$ 弹珠，危机尾部张力破阈瞬间崩开钳口并炸出一次性冲击波！');
          } else {
            st.setSubtitle('多面体、二阶锥与折线斜坡依次拼合收成清晰可行域轮廓，目标与约束化成粒子灌入 $616 \\times 608$ 稀疏矩阵，激光扫过即弹出 $x_t^{\\text{raw}}$！');
          }
        }

        // Uniform zoom = 1.0 fit inside viewport (zero pan clipping)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Deterministic micro camera shake right at Beat 2 jaw-shatter peak (p = 0.532..0.595)
        var shatterShakeU = seg(p, 0.532, 0.595);
        var shakeImpulse = (shatterShakeU > 0 && shatterShakeU < 1) ? Math.sin(shatterShakeU * Math.PI) : 0;
        var shakeHandle = (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 3.8, freq: 48 })
          : null;

        // =====================================================================
        // 1. MASTER EQUATION RAIL (Ascends from y=282 -> y=68 once icons dock!)
        // =====================================================================
        var ascendU = easeInOutCubic(seg(p, 0.38, 0.46));
        var railY = lerp(282, 68, ascendU);
        var layout = computeRailLayout(ctx, railY);

        var focusY = p < 0.40 ? 196 : (p < 0.68 ? 268 : 262);
        drawGlowAura(ctx, WORLD_W * 0.5, focusY, 270, C.gold, 0.045);

        ctx.save();
        var railGrad = typeof ctx.createLinearGradient === 'function'
          ? ctx.createLinearGradient(24, railY, WORLD_W - 24, railY)
          : C.rail;
        if (typeof railGrad !== 'string') {
          railGrad.addColorStop(0, 'rgba(148,163,184,0.03)');
          railGrad.addColorStop(0.12, 'rgba(148,163,184,0.26)');
          railGrad.addColorStop(0.88, 'rgba(148,163,184,0.26)');
          railGrad.addColorStop(1, 'rgba(148,163,184,0.03)');
        }
        ctx.strokeStyle = railGrad;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(24, railY + 18);
        ctx.lineTo(WORLD_W - 24, railY + 18);
        ctx.stroke();
        ctx.restore();

        var eqDim = p < 0.40 ? 1.0 : (p < 0.68 ? lerp(1.0, 0.80, ascendU) : 0.88);

        drawMathSafe(ctx, '$\\min$', layout.minCx, railY, {
          size: layout.sz + 0.6,
          color: C.ivory,
          alpha: eqDim * lerp(0.55, 1.0, easeOutCubic(seg(p, 0.04, 0.14)))
        });

        // =====================================================================
        // 2. FLYING PHYSICAL ICONS -> DOCK STRICTLY ABOVE RAIL -> UNDERLINE FLARE
        // =====================================================================
        var dockFadeOut = 1 - easeInOutCubic(seg(p, 0.38, 0.44));

        for (var i = 0; i < layout.slots.length; i++) {
          var sl = layout.slots[i];
          var ic = sl.icon;
          var flyU = seg(p, ic.t0, ic.t1);
          var easeFly = easeInOutCubic(flyU);

          // Landing point sits strictly ABOVE the equation text (railY - 40),
          // so flying icons NEVER collide with CVaR_5 or alpha*c at any p!
          var p0 = { x: ic.x, y: ic.y };
          var p3 = { x: sl.cx, y: railY - 40 };
          var midY = lerp(p0.y, p3.y, 0.50);
          var p1 = { x: ic.x, y: midY };
          var p2 = { x: sl.cx, y: midY };

          if (flyU > 0.01 && flyU < 1.0) {
            ctx.save();
            ctx.strokeStyle = ic.color;
            ctx.globalAlpha = 0.28 * Math.sin(flyU * Math.PI);
            ctx.lineWidth = 5.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            var tStart = Math.max(0, easeFly - 0.36);
            for (var s1 = 0; s1 <= 12; s1++) {
              var pt1 = evalCubicBezier(p0, p1, p2, p3, lerp(tStart, easeFly, s1 / 12));
              if (s1 === 0) ctx.moveTo(pt1.x, pt1.y);
              else ctx.lineTo(pt1.x, pt1.y);
            }
            ctx.stroke();

            ctx.strokeStyle = ic.bright;
            ctx.globalAlpha = 0.90;
            ctx.lineWidth = 1.7;
            ctx.stroke();
            ctx.restore();
          }

          if (dockFadeOut > 0.01) {
            var curPt = flyU <= 0 ? p0 : (flyU >= 1 ? p3 : evalCubicBezier(p0, p1, p2, p3, easeFly));
            var iconScale = flyU < 1 ? lerp(1.10, 0.44, easeFly) : 0.44;
            var iconAlpha = flyU < 1 ? 1.0 : lerp(0.88, 0.0, seg(p, ic.t1, ic.t1 + 0.045)) * dockFadeOut;
            var floatY = flyU <= 0 ? Math.sin(t * 2.4 + i * 1.1) * 2.8 : 0;
            var boost = flyU > 0 && flyU < 1 ? 1.0 : 0.2;
            if (iconAlpha > 0.01) {
              drawApparatusById(ctx, ic.id, curPt.x, curPt.y + floatY, iconScale, t, boost, iconAlpha);
            }
          }

          // Horizontal underline flare strictly BELOW the formula (y = railY + 18) -> zero text cover!
          var flareAge = seg(p, ic.t1 - 0.005, ic.t1 + 0.065);
          if (flareAge > 0 && flareAge < 1) {
            drawUnderlineFlare(ctx, sl.cx, railY + 18, lerp(12, sl.w * 0.48, easeOutCubic(flareAge)), ic.bright, Math.sin(flareAge * Math.PI));
          }

          // Equation term appears cleanly right after icon docks above it
          var termIn = seg(p, ic.t1, ic.t1 + 0.04);
          if (termIn <= 0.01) {
            ctx.save();
            ctx.strokeStyle = sl.term.lineColor;
            ctx.globalAlpha = 0.30;
            ctx.lineWidth = 1.3;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(sl.xL + 4, railY + 18);
            ctx.lineTo(sl.xR - 4, railY + 18);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          } else {
            var termEase = easeOutBack(termIn);
            var termA = clamp01(termIn * 1.5) * eqDim;
            var popY = (1 - clamp01(termEase)) * 8;

            drawGlowAura(ctx, sl.cx, railY, sl.w * 0.46, sl.term.lineColor, 0.11 * termA);
            drawMathSafe(ctx, sl.term.expr, sl.cx, railY + popY, {
              size: layout.sz,
              color: sl.term.color,
              alpha: termA
            });

            ctx.save();
            ctx.strokeStyle = sl.term.lineColor;
            ctx.globalAlpha = 0.88 * termA;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(sl.xL + 2, railY + 18);
            ctx.lineTo(sl.xR - 2, railY + 18);
            ctx.stroke();
            ctx.restore();
          }

          if (i < layout.plusXs.length) {
            var nextIc = layout.slots[i + 1].icon;
            var plusA = easeOutCubic(seg(p, nextIc.t1, nextIc.t1 + 0.035)) * eqDim;
            if (plusA > 0.02) {
              drawMathSafe(ctx, '$+$', layout.plusXs[i], railY, {
                size: layout.sz,
                color: C.slate,
                alpha: plusA
              });
            }
          }
        }

        // =====================================================================
        // 3. BEAT 2: SPRING + CLAMPING JAWS BREAKOUT
        // =====================================================================
        var beat2In = easeOutCubic(seg(p, 0.39, 0.46));
        var beat2Out = 1 - easeInOutCubic(seg(p, 0.64, 0.70));
        drawSpringAndFrictionMachine(ctx, p, t, beat2In * beat2Out, layout.slots, railY);

        // =====================================================================
        // 4. BEAT 3: STAGGERED SCULPTOR -> CLEAN CONTOUR -> 616/608 -> x_t^{raw}
        // =====================================================================
        drawBeat3Pipeline(ctx, p, t, layout.slots, railY);

        if (shakeHandle) shakeHandle.restore(ctx);

        // Subtle crimson vignette pulse right at jaw-shatter breakout peak
        if (shakeImpulse > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, WORLD_W, WORLD_H, shakeImpulse * 0.85, C.crimson);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
