/**
 * Scene 32 (#w-margin-l1-poly): 30% 保证金可行梯形与 L1 换手正交拆分
 * Pure Connected Interactive Geometry (zoom = 1.0, ZERO PPT boxes/cards, full axes from t = 0)
 *
 * Left/Main Plane (x_fut in [-1, 0], x_put in [0, 1]):
 *   - 30% margin physical ruler: -0.12 * x_fut + (P/S) * x_put <= 0.30
 *     pivoting downward as option premium P/S rises during panic (0.14 -> 0.24 -> 0.36),
 *     slicing off the upper-left corner of the unit box into the crisp feasible trapezoid.
 *   - Live position step x_{t-1}^{eff} -> x_t inside the trapezoid, physically splitting into
 *     orthogonal u^- (red sell arrow) and u^+ (green buy arrow) whose sum u^+ + u^- = |x_t - x_{t-1}^{eff}|_1
 *     wraps smoothly into the diamond L1 level set.
 *   - Interactive: drag x_t directly inside the feasible polygon & scrub P/S premium ratio.
 *
 * Right Connected Physics (open axes, linked by live dashed projection tethers):
 *   - Upper-Right (Δx, u^+ + u^-): V-kink |Δx| linearized via epigraph y >= |Δx|; wash-trade
 *     excess (+2δ) drops vertically onto the V-envelope where u^+ · u^- = 0.
 *   - Lower-Right (u^+, u^-): 45° iso-step rails (u^+ - u^- = Δx) sliding down across -45°
 *     iso-cost lines (u^+ + u^- = R) straight onto the coordinate axes (u^+ · u^- = 0).
 *
 * Registers: window.SCENE_STUDIO['w-margin-l1-poly']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    spotFill: 'rgba(247,183,49,0.13)',
    spotSoft: 'rgba(247,183,49,0.34)',
    buy: '#22c55e',        // green buy arrow u^+
    buySoft: 'rgba(34,197,94,0.22)',
    sell: '#ef5350',       // red sell arrow u^-
    sellSoft: 'rgba(239,83,80,0.22)',
    fut: '#38bdf8',
    put: '#c084fc',
    ruler: '#fb923c',
    diamond: '#f59e0b',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.44)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 440;
  var MARGIN_CAP = 0.30;
  var FUT_MARGIN = 0.12;

  // Inherited effective position & crisis target step (strictly feasible even at P/S = 0.36)
  var X_PREV = { fut: -0.28, put: 0.22 };
  var X_TARGET_DEFAULT = { fut: -0.53, put: 0.42 };

  // Left main plane layout (nearly 1:1 aspect ratio so L1 diamond is a crisp 45 deg diamond)
  var PLOT = {
    L: 50, R: 420, T: 38, B: 400,
    xMin: -1.14, xMax: 0.20,
    yMin: -0.25, yMax: 1.15
  };

  // Right-top V-epigraph (Δx, u^+ + u^-)
  var VPLOT = {
    L: 468, R: 696, T: 50, B: 196,
    dxMax: 0.50, yMax: 0.60
  };

  // Right-bottom (u^+, u^-) quadrant (equal px/unit so 45 deg & -45 deg lines are perpendicular)
  var QPLOT = {
    ox: 496, oy: 384,
    scale: 255,
    uMax: 0.56, vMax: 0.48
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

  // Coordinate mappers for Left/Main plane
  function mapX(x) {
    return PLOT.L + ((x - PLOT.xMin) / (PLOT.xMax - PLOT.xMin)) * (PLOT.R - PLOT.L);
  }

  function mapY(y) {
    return PLOT.B - ((y - PLOT.yMin) / (PLOT.yMax - PLOT.yMin)) * (PLOT.B - PLOT.T);
  }

  function invMapX(px) {
    return PLOT.xMin + ((px - PLOT.L) / (PLOT.R - PLOT.L)) * (PLOT.xMax - PLOT.xMin);
  }

  function invMapY(py) {
    return PLOT.yMin + ((PLOT.B - py) / (PLOT.B - PLOT.T)) * (PLOT.yMax - PLOT.yMin);
  }

  // Coordinate mappers for Right-Top V-epigraph
  function mapVX(dx) {
    var cx = (VPLOT.L + VPLOT.R) * 0.5;
    return cx + (dx / VPLOT.dxMax) * ((VPLOT.R - VPLOT.L) * 0.5);
  }

  function mapVY(val) {
    return VPLOT.B - (val / VPLOT.yMax) * (VPLOT.B - VPLOT.T);
  }

  // Coordinate mappers for Right-Bottom (u^+, u^-) quadrant
  function mapQU(uPlus) {
    return QPLOT.ox + uPlus * QPLOT.scale;
  }

  function mapQV(uMinus) {
    return QPLOT.oy - uMinus * QPLOT.scale;
  }

  // Exact Sutherland-Hodgman polygon clipping of unit box [-1,0] x [0,1]
  // against half-plane: keepInside ? (a*x + b*y <= c) : (a*x + b*y >= c)
  function clipPolyHalfPlane(poly, a, b, c, keepLeq) {
    var out = [];
    var n = poly.length;
    if (n === 0) return out;
    function evalFn(pt) {
      var val = a * pt.x + b * pt.y - c;
      return keepLeq ? val : -val;
    }
    for (var i = 0; i < n; i++) {
      var A = poly[i];
      var B = poly[(i + 1) % n];
      var dA = evalFn(A);
      var dB = evalFn(B);
      var inA = dA <= 1e-9;
      var inB = dB <= 1e-9;
      if (inA && inB) {
        out.push(B);
      } else if (inA && !inB) {
        var t1 = dA / (dA - dB);
        out.push({ x: A.x + (B.x - A.x) * t1, y: A.y + (B.y - A.y) * t1 });
      } else if (!inA && inB) {
        var t2 = dA / (dA - dB);
        out.push({ x: A.x + (B.x - A.x) * t2, y: A.y + (B.y - A.y) * t2 });
        out.push(B);
      }
    }
    return out;
  }

  function getFeasibleAndDiscarded(ps) {
    var unitBox = [
      { x: 0, y: 0 },
      { x: -1, y: 0 },
      { x: -1, y: 1 },
      { x: 0, y: 1 }
    ];
    // -0.12 * x_fut + ps * x_put <= 0.30
    var feasible = clipPolyHalfPlane(unitBox, -FUT_MARGIN, ps, MARGIN_CAP, true);
    var discarded = clipPolyHalfPlane(unitBox, -FUT_MARGIN, ps, MARGIN_CAP, false);
    return { feasible: feasible, discarded: discarded };
  }

  // Project arbitrary (fut, put) into unit box + 30% margin half-plane
  function projectFeasible(fut, put, ps) {
    var xf = clamp(fut, -1, 0);
    var xp = clamp(put, 0, 1);
    var excess = -FUT_MARGIN * xf + ps * xp - MARGIN_CAP;
    if (excess > 0) {
      // Orthogonal projection onto -0.12*xf + ps*xp = 0.30, then box clamp
      var denom = FUT_MARGIN * FUT_MARGIN + ps * ps;
      xf = clamp(xf + (FUT_MARGIN * excess) / denom, -1, 0);
      xp = clamp(xp - (ps * excess) / denom, 0, 1);
      // Final safety clamp on x_put so constraint holds strictly
      var maxPut = (MARGIN_CAP + FUT_MARGIN * xf) / Math.max(ps, 1e-6);
      if (xp > maxPut) xp = clamp(maxPut, 0, 1);
    }
    return { fut: xf, put: xp };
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
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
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
    ctx.lineWidth = lw || 2.4;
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

  function tracePoly(ctx, pts) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(mapX(pts[0].x), mapY(pts[0].y));
    for (var i = 1; i < pts.length; i++) {
      ctx.lineTo(mapX(pts[i].x), mapY(pts[i].y));
    }
    ctx.closePath();
  }

  // Draw physical graduated 30% margin ruler along -0.12*x + ps*y = 0.30
  function drawMarginRuler(ctx, ps, alpha) {
    // Line equation: y(x) = (0.30 + 0.12 * x) / ps
    var xA = PLOT.xMin + 0.02;
    var yA = (MARGIN_CAP + FUT_MARGIN * xA) / ps;
    var xB = PLOT.xMax - 0.02;
    var yB = (MARGIN_CAP + FUT_MARGIN * xB) / ps;

    // Clip segment cleanly to plot rectangle [xMin..xMax] x [yMin..yMax]
    var segPts = [];
    function tryAdd(x, y) {
      if (x >= PLOT.xMin - 1e-6 && x <= PLOT.xMax + 1e-6 &&
          y >= PLOT.yMin - 1e-6 && y <= PLOT.yMax + 1e-6) {
        for (var k = 0; k < segPts.length; k++) {
          if (Math.hypot(segPts[k].x - x, segPts[k].y - y) < 1e-4) return;
        }
        segPts.push({ x: x, y: y });
      }
    }
    tryAdd(xA, yA);
    tryAdd(xB, yB);
    // Intersections with y = yMax and y = yMin
    var xAtTop = (ps * PLOT.yMax - MARGIN_CAP) / FUT_MARGIN;
    var xAtBot = (ps * PLOT.yMin - MARGIN_CAP) / FUT_MARGIN;
    tryAdd(xAtTop, PLOT.yMax);
    tryAdd(xAtBot, PLOT.yMin);

    if (segPts.length < 2) return;
    segPts.sort(function (a, b) { return a.x - b.x; });
    var p1x = mapX(segPts[0].x), p1y = mapY(segPts[0].y);
    var p2x = mapX(segPts[1].x), p2y = mapY(segPts[1].y);

    var dx = p2x - p1x;
    var dy = p2y - p1y;
    var len = Math.hypot(dx, dy);
    if (len < 10) return;
    var ux = dx / len;
    var uy = dy / len;
    // Outward normal pointing into infeasible region (up-left in screen coords)
    var nx = uy;
    var ny = -ux;
    if (ny > 0) { nx = -nx; ny = -ny; }

    ctx.save();
    ctx.globalAlpha = alpha;

    // Translucent caliper blade backing on the infeasible side (physical straightedge look)
    var bladeW = 10;
    ctx.fillStyle = 'rgba(251,146,60,0.16)';
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.lineTo(p2x + nx * bladeW, p2y + ny * bladeW);
    ctx.lineTo(p1x + nx * bladeW, p1y + ny * bladeW);
    ctx.closePath();
    ctx.fill();

    // Main sharp cutting edge
    ctx.strokeStyle = C.ruler;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();

    // Graduated physical ruler ticks along the blade
    var tickSpacing = 14;
    var numTicks = Math.floor(len / tickSpacing);
    ctx.strokeStyle = 'rgba(251,146,60,0.78)';
    for (var i = 1; i < numTicks; i++) {
      var dist = i * tickSpacing;
      var bx = p1x + ux * dist;
      var by = p1y + uy * dist;
      var th = (i % 4 === 0) ? 8.5 : 4.5;
      ctx.lineWidth = (i % 4 === 0) ? 1.4 : 1.0;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + nx * th, by + ny * th);
      ctx.stroke();
    }

    // Small glowing tilt-direction arrow near right end of ruler showing downward pressure
    if (ps > 0.15 && ps < 0.355) {
      var midX = p1x + ux * (len * 0.72);
      var midY = p1y + uy * (len * 0.72);
      drawVectorArrow(ctx, midX + nx * 18, midY + ny * 18, midX + nx * 4, midY + ny * 4, C.sell, 1.8, 5.5);
    }

    ctx.restore();
  }

  // Draw diagonal red hatching inside discarded infeasible polygon
  function drawDiscardedHatch(ctx, poly, alpha) {
    if (!poly || poly.length < 3 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    tracePoly(ctx, poly);
    ctx.fillStyle = 'rgba(239,83,80,0.16)';
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = 'rgba(239,83,80,0.34)';
    ctx.lineWidth = 1.1;
    var x0 = mapX(-1) - 10;
    var x1 = mapX(0) + 10;
    var y0 = mapY(1) - 10;
    var y1 = mapY(0) + 10;
    for (var d = x0 - (y1 - y0); d < x1 + (y1 - y0); d += 11) {
      ctx.beginPath();
      ctx.moveTo(d, y1);
      ctx.lineTo(d + (y1 - y0), y0);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    tracePoly(ctx, poly);
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(239,83,80,0.55)';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-margin-l1-poly'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: WORLD_W * 0.5, cy: WORLD_H * 0.5, zoom: 1.0 },
      { p: 1.00, cx: WORLD_W * 0.5, cy: WORLD_H * 0.5, zoom: 1.0 }
    ];

    // Interactive state (null = follow timeline animation)
    var userPS = null;
    var userTarget = null;
    var dragging = false;
    var psSliderEl = null;
    var readoutEl = null;

    function syncReadout(ps, xCur, l1Val) {
      if (psSliderEl && userPS === null) {
        psSliderEl.value = ps.toFixed(2);
      }
      if (readoutEl) {
        var marginPct = (-FUT_MARGIN * xCur.fut + ps * xCur.put) * 100;
        readoutEl.textContent =
          'P/S=' + ps.toFixed(2) +
          ' | 占用 ' + marginPct.toFixed(1) + '%/30%' +
          ' | u⁺+u⁻=' + l1Val.toFixed(2);
      }
    }

    var state = root.createStudioStage(el, {
      title: '30% 保证金可行梯形与 L1 换手拆分',
      height: WORLD_H,
      duration: 11.0,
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
        lbl.textContent = '恐慌权利金 P/S';
        lbl.style.cssText = 'color:' + C.slate + ';font-weight:600;font-family:' + SANS + ';white-space:nowrap;';

        psSliderEl = document.createElement('input');
        psSliderEl.type = 'range';
        psSliderEl.min = '0.06';
        psSliderEl.max = '0.40';
        psSliderEl.step = '0.01';
        psSliderEl.value = '0.14';
        psSliderEl.setAttribute('aria-label', '期权权利金比例 P/S');
        psSliderEl.style.cssText = 'flex:1;max-width:170px;accent-color:#fb923c;cursor:pointer;';

        var hint = document.createElement('span');
        hint.textContent = '可拖动 xₜ';
        hint.style.cssText = 'color:' + C.fut + ';font-family:' + SANS + ';font-size:11px;white-space:nowrap;';

        readoutEl = document.createElement('span');
        readoutEl.style.cssText = 'font-weight:700;color:' + C.spot + ';margin-left:auto;white-space:nowrap;';

        bar.appendChild(lbl);
        bar.appendChild(psSliderEl);
        bar.appendChild(hint);
        bar.appendChild(readoutEl);
        stage.appendChild(bar);

        if (typeof psSliderEl.addEventListener === 'function') {
          psSliderEl.addEventListener('input', function () {
            st.paused = true;
            userPS = clamp(parseFloat(psSliderEl.value) || 0.24, 0.06, 0.40);
            if (userTarget) {
              userTarget = projectFeasible(userTarget.fut, userTarget.put, userPS);
            }
            if (st.t < st.duration * 0.58) {
              st.t = st.duration * 0.90;
            }
            renderNow();
          });
        }

        // Direct pointer drag for live x_t inside the feasible trapezoid
        var canvas = st.canvas;
        if (canvas && typeof canvas.addEventListener === 'function') {
          function clientToWorld(ev) {
            var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: WORLD_W, height: WORLD_H };
            var scaleX = WORLD_W / Math.max(rect.width || WORLD_W, 1);
            var scaleY = WORLD_H / Math.max(rect.height || WORLD_H, 1);
            return {
              x: (ev.clientX - rect.left) * scaleX,
              y: (ev.clientY - rect.top) * scaleY
            };
          }

          canvas.addEventListener('pointerdown', function (ev) {
            var pt = clientToWorld(ev);
            var cur = userTarget || X_TARGET_DEFAULT;
            var dist = Math.hypot(pt.x - mapX(cur.fut), pt.y - mapY(cur.put));
            // Also allow clicking anywhere inside the left plot box to jump/drag x_t
            var inPlot = pt.x >= PLOT.L && pt.x <= PLOT.R && pt.y >= PLOT.T && pt.y <= PLOT.B;
            if (dist <= 28 || inPlot) {
              dragging = true;
              st.paused = true;
              if (userPS === null) {
                var pNow = clamp01(st.t / st.duration);
                userPS = lerp(0.14, 0.36, easeInOutCubic(seg(pNow, 0.02, 0.18)));
              }
              if (st.t < st.duration * 0.62) {
                st.t = st.duration * 0.90;
              }
              var rawF = invMapX(pt.x);
              var rawP = invMapY(pt.y);
              userTarget = projectFeasible(rawF, rawP, userPS);
              if (typeof canvas.setPointerCapture === 'function' && ev.pointerId !== undefined) {
                try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
              }
              renderNow();
            }
          });

          canvas.addEventListener('pointermove', function (ev) {
            if (!dragging) return;
            var pt = clientToWorld(ev);
            var psCur = userPS !== null ? userPS : 0.36;
            userTarget = projectFeasible(invMapX(pt.x), invMapY(pt.y), psCur);
            renderNow();
          });

          function endDrag() {
            dragging = false;
          }
          canvas.addEventListener('pointerup', endDrag);
          canvas.addEventListener('pointercancel', endDrag);
        }
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Release manual overrides smoothly when auto-play resumes
        if (st && !st.paused && (userPS !== null || userTarget !== null)) {
          userPS = null;
          userTarget = null;
        }

        // Beat progress curves (tuned cleanly for checkpoints p = 0, 0.18, 0.55, 0.90)
        // Lock P/S = 0.36 by p = 0.18 so Frame 1 shows exact trapezoid vertices (-1, 0.50) & (0, 0.83)
        var pTilt = easeInOutCubic(seg(p, 0.02, 0.18));     // 30% ruler tilts: P/S 0.14 -> 0.36
        var pStep = easeOutCubic(seg(p, 0.30, 0.46));       // live position steps x_{t-1}^{eff} -> x_t
        var pSplit = easeOutCubic(seg(p, 0.42, 0.58));      // orthogonal u^- (red) & u^+ (green) split
        var pDiamond = easeInOutCubic(seg(p, 0.58, 0.78));  // L1 diamond wraps smoothly around step
        var pWashIn = easeOutCubic(seg(p, 0.60, 0.70));     // wash-trade ghost (+2δ) appears on right
        var pCollapse = easeInOutCubic(seg(p, 0.72, 0.88)); // LP pushes wash-trade down onto axes (u^+·u^-=0)

        var ps = userPS !== null ? userPS : lerp(0.14, 0.36, pTilt);
        var tgtBase = userTarget !== null ? projectFeasible(userTarget.fut, userTarget.put, ps) : projectFeasible(X_TARGET_DEFAULT.fut, X_TARGET_DEFAULT.put, ps);
        var stepFactor = userTarget !== null ? 1.0 : pStep;
        var xCur = {
          fut: lerp(X_PREV.fut, tgtBase.fut, stepFactor),
          put: lerp(X_PREV.put, tgtBase.put, stepFactor)
        };

        var dxFut = xCur.fut - X_PREV.fut;
        var dxPut = xCur.put - X_PREV.put;
        var uFutPlus = Math.max(0, dxFut);
        var uFutMinus = Math.max(0, -dxFut);
        var uPutPlus = Math.max(0, dxPut);
        var uPutMinus = Math.max(0, -dxPut);
        var l1Radius = Math.abs(dxFut) + Math.abs(dxPut);

        // Subtitles by narrative beat
        if (st && st.setSubtitle) {
          if (p < 0.28 && userTarget === null) {
            st.setSubtitle('恐慌期权利金 $P/S$ 攀升至 $' + ps.toFixed(2) + '$：$30\\%$ 保证金标尺 $-0.12x_{\\text{fut}}+(P/S)x_{\\text{put}}\\le 0.30$ 向下斜切，裁出可行梯形。');
          } else if (p < 0.62 && userTarget === null) {
            st.setSubtitle('梯形内调仓 $x_{t-1}^{\\text{eff}}\\to x_t$ 物理拆分为正交卖出 $u^-$（红）与买入 $u^+$（绿），将非线性 $|\\cdot|$ 转化为线性增量。');
          } else {
            st.setSubtitle('总换手 $u^++u^-=|x_t-x_{t-1}^{\\text{eff}}|_1$ 贴合 $L_1$ 菱形等高线；对倒余量沿 45° 轨滑落归零，锁定 $u^+\\cdot u^-=0$。');
          }
        }

        syncReadout(ps, xCur, l1Radius);

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // =====================================================================
        // 1. LEFT / MAIN PLANE: (x_fut in [-1, 0], x_put in [0, 1])
        // =====================================================================
        // Subtle open-axis grid (visible from t = 0)
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        [-1.0, -0.5, 0.0].forEach(function (gx) {
          var px = mapX(gx);
          ctx.beginPath(); ctx.moveTo(px, PLOT.T); ctx.lineTo(px, PLOT.B); ctx.stroke();
        });
        [0.0, 0.5, 1.0].forEach(function (gy) {
          var py = mapY(gy);
          ctx.beginPath(); ctx.moveTo(PLOT.L, py); ctx.lineTo(PLOT.R, py); ctx.stroke();
        });
        ctx.restore();

        // Unit box dashed ghost frame [-1, 0] x [0, 1]
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(mapX(-1), mapY(1), mapX(0) - mapX(-1), mapY(0) - mapY(1));
        ctx.restore();

        // Full coordinate axes (visible from t = 0)
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(PLOT.L, mapY(0)); ctx.lineTo(PLOT.R, mapY(0));
        ctx.moveTo(mapX(0), PLOT.B); ctx.lineTo(mapX(0), PLOT.T);
        ctx.stroke();
        drawArrowHead(ctx, PLOT.L, mapY(0), PLOT.R, mapY(0), 6, 'rgba(148,163,184,0.62)');
        drawArrowHead(ctx, mapX(0), PLOT.B, mapX(0), PLOT.T, 6, 'rgba(148,163,184,0.62)');

        // Axis ticks & math labels
        drawMathSafe(ctx, '$-1$', mapX(-1), mapY(0) + 15, { size: 10.5, color: C.muted, align: 'center' });
        drawMathSafe(ctx, '$-0.5$', mapX(-0.5), mapY(0) + 15, { size: 10, color: C.muted, align: 'center' });
        drawMathSafe(ctx, '$0$', mapX(0) + 10, mapY(0) + 14, { size: 10.5, color: C.muted, align: 'left' });
        drawMathSafe(ctx, '$0.5$', mapX(0) + 9, mapY(0.5), { size: 10, color: C.muted, align: 'left', baseline: 'middle' });
        drawMathSafe(ctx, '$1$', mapX(0) + 9, mapY(1), { size: 10.5, color: C.muted, align: 'left', baseline: 'middle' });

        drawMathSafe(ctx, '$x_{\\text{fut}}$', PLOT.R - 2, mapY(0) + 17, { size: 12, color: C.fut, align: 'right' });
        drawMathSafe(ctx, '$x_{\\text{put}}$', mapX(0) + 11, PLOT.T + 8, { size: 12, color: C.put, align: 'left' });
        ctx.restore();

        // Exact clipped feasible polygon & discarded corner
        var polys = getFeasibleAndDiscarded(ps);
        var isSliced = polys.discarded.length >= 3;

        // Feasible polygon fill & crisp border
        ctx.save();
        tracePoly(ctx, polys.feasible);
        ctx.fillStyle = C.spotFill;
        ctx.fill();
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.1;
        ctx.stroke();
        ctx.restore();

        // Discarded upper-left corner with diagonal red hatching
        if (isSliced) {
          drawDiscardedHatch(ctx, polys.discarded, 0.92);
        }

        // Physical graduated 30% margin ruler
        drawMarginRuler(ctx, ps, 0.96);

        // Top formula & dynamic P/S readout (floating cleanly above plane, zero box)
        drawMathSafe(ctx, '$-0.12\\,x_{\\text{fut}} + ' + ps.toFixed(2) + '\\,x_{\\text{put}} \\le 0.30$', PLOT.L + 2, 20, {
          size: 11.2, color: C.ruler, align: 'left'
        });

        // Highlight active slice vertices on the feasible trapezoid/pentagon
        if (isSliced) {
          var yLeftCut = clamp((MARGIN_CAP - FUT_MARGIN) / ps, 0, 1);
          var xTopCut = -(MARGIN_CAP - ps) / FUT_MARGIN;
          var yRightCut = clamp(MARGIN_CAP / ps, 0, 1);

          // Left cut vertex (-1, yLeftCut)
          ctx.save();
          ctx.fillStyle = C.ruler;
          ctx.beginPath();
          ctx.arc(mapX(-1), mapY(yLeftCut), 4.2, 0, Math.PI * 2);
          ctx.fill();
          drawMathSafe(ctx, '$(-1,' + yLeftCut.toFixed(2) + ')$', mapX(-1) + 7, mapY(yLeftCut) + 13, {
            size: 9.5, color: C.spot, align: 'left'
          });

          if (ps < MARGIN_CAP - 1e-4) {
            // Pentagon top cut vertex (xTopCut, 1)
            ctx.beginPath();
            ctx.arc(mapX(xTopCut), mapY(1), 4.2, 0, Math.PI * 2);
            ctx.fill();
            drawMathSafe(ctx, '$(' + xTopCut.toFixed(2) + ',1)$', mapX(xTopCut), mapY(1) - 12, {
              size: 9.5, color: C.spot, align: 'center'
            });
          } else {
            // Crisp trapezoid right cut vertex (0, yRightCut)
            ctx.beginPath();
            ctx.arc(mapX(0), mapY(yRightCut), 4.2, 0, Math.PI * 2);
            ctx.fill();
            drawMathSafe(ctx, '$(0,' + yRightCut.toFixed(2) + ')$', mapX(0) + 9, mapY(yRightCut), {
              size: 9.5, color: C.spot, align: 'left', baseline: 'middle'
            });
          }
          ctx.restore();

          // Micro-tag (0-4 chars) inside feasible polygon bottom-left
          drawTag(ctx, ps >= MARGIN_CAP - 1e-4 ? '可行梯形' : '可行五边形', mapX(-0.78), mapY(0.08), {
            size: 10.5, color: C.spot, align: 'center', halo: true
          });
        } else {
          drawTag(ctx, '平静矩形', mapX(-0.78), mapY(0.08), {
            size: 10.5, color: C.spot, align: 'center', halo: true
          });
        }

        // =====================================================================
        // 2. DIAMOND L1 LEVEL SET WRAPPING AROUND x_{t-1}^{eff} -> x_t
        // =====================================================================
        var pxPrev = mapX(X_PREV.fut);
        var pyPrev = mapY(X_PREV.put);
        var pxCur = mapX(xCur.fut);
        var pyCur = mapY(xCur.put);
        var pxCorner = pxCur;
        var pyCorner = pyPrev;

        var diamProg = userTarget !== null ? 1.0 : pDiamond;
        if (diamProg > 0.01 && l1Radius > 0.01) {
          // Concentric subtle inner L1 diamond contour at 0.5 * R
          ctx.save();
          ctx.globalAlpha = diamProg * 0.28;
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = C.diamond;
          ctx.lineWidth = 1.0;
          var rHalf = l1Radius * 0.5;
          ctx.beginPath();
          ctx.moveTo(mapX(X_PREV.fut), mapY(X_PREV.put + rHalf));
          ctx.lineTo(mapX(X_PREV.fut - rHalf), mapY(X_PREV.put));
          ctx.lineTo(mapX(X_PREV.fut), mapY(X_PREV.put - rHalf));
          ctx.lineTo(mapX(X_PREV.fut + rHalf), mapY(X_PREV.put));
          ctx.closePath();
          ctx.stroke();
          ctx.restore();

          // Active diamond vertices starting at Top -> Left -> Bottom -> Right -> Top
          var dPts = [
            { x: mapX(X_PREV.fut), y: mapY(X_PREV.put + l1Radius) },
            { x: mapX(X_PREV.fut - l1Radius), y: mapY(X_PREV.put) },
            { x: mapX(X_PREV.fut), y: mapY(X_PREV.put - l1Radius) },
            { x: mapX(X_PREV.fut + l1Radius), y: mapY(X_PREV.put) }
          ];

          // Animated perimeter trace wrapping smoothly around x_t
          ctx.save();
          ctx.strokeStyle = C.diamond;
          ctx.lineWidth = 2.0;
          ctx.shadowColor = 'rgba(245,158,11,0.45)';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          var totalEdges = 4;
          var edgeProgress = diamProg * totalEdges;
          ctx.moveTo(dPts[0].x, dPts[0].y);
          for (var e = 0; e < totalEdges; e++) {
            var frac = clamp01(edgeProgress - e);
            if (frac <= 0) break;
            var aPt = dPts[e];
            var bPt = dPts[(e + 1) % totalEdges];
            ctx.lineTo(lerp(aPt.x, bPt.x, frac), lerp(aPt.y, bPt.y, frac));
          }
          if (diamProg >= 0.999) {
            ctx.closePath();
            ctx.fillStyle = 'rgba(245,158,11,0.06)';
            ctx.fill();
          }
          ctx.stroke();
          ctx.restore();

          // Diamond label positioned cleanly near its upper-right facet
          if (diamProg > 0.35) {
            ctx.save();
            ctx.globalAlpha = seg(diamProg, 0.35, 0.75);
            drawMathSafe(ctx, '$L_1=u^++u^-$', mapX(X_PREV.fut - l1Radius * 0.56), mapY(X_PREV.put + l1Radius * 0.56) - 14, {
              size: 10, color: C.diamond, align: 'right'
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // 3. LIVE POSITION VECTOR & ORTHOGONAL u^- (RED) / u^+ (GREEN) SPLIT
        // =====================================================================
        // Direct displacement vector x_{t-1}^{eff} -> x_t
        if (stepFactor > 0.02) {
          ctx.save();
          var directAlpha = lerp(0.95, 0.38, userTarget !== null ? 0.65 : pSplit);
          ctx.globalAlpha = directAlpha;
          drawVectorArrow(ctx, pxPrev, pyPrev, pxCur, pyCur, C.ivory, 1.9, 6.5, [4, 3]);
          ctx.restore();
        }

        // Orthogonal split legs: horizontal (futures) + vertical (put)
        var splitProg = userTarget !== null ? 1.0 : pSplit;
        if (splitProg > 0.01 && l1Radius > 0.005) {
          var fLeg = clamp01(splitProg * 1.45);
          var pLeg = clamp01((splitProg - 0.28) * 1.45);

          var futColor = dxFut <= 0 ? C.sell : C.buy;
          var putColor = dxPut >= 0 ? C.buy : C.sell;
          var futSym = dxFut <= 0 ? 'u^-' : 'u^+';
          var putSym = dxPut >= 0 ? 'u^+' : 'u^-';

          // Horizontal leg: (x_prev.fut, x_prev.put) -> (x_cur.fut, x_prev.put)
          var hxEnd = lerp(pxPrev, pxCorner, fLeg);
          if (Math.abs(hxEnd - pxPrev) > 2) {
            drawVectorArrow(ctx, pxPrev, pyPrev, hxEnd, pyCorner, futColor, 3.0, 8.0);
            if (fLeg > 0.45) {
              drawMathSafe(ctx, '$' + futSym + '=' + Math.abs(dxFut).toFixed(2) + '$', (pxPrev + pxCorner) * 0.5, pyCorner + 14, {
                size: 10.5, color: futColor, align: 'center'
              });
            }
          }

          // Right-angle orthogonality square at corner
          if (fLeg > 0.85 && pLeg > 0.15 && Math.abs(pxCur - pxPrev) > 10 && Math.abs(pyCur - pyPrev) > 10) {
            var sx = pxPrev > pxCorner ? 7 : -7;
            var sy = pyCur < pyCorner ? -7 : 7;
            ctx.save();
            ctx.strokeStyle = 'rgba(226,232,240,0.62)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(pxCorner + sx, pyCorner);
            ctx.lineTo(pxCorner + sx, pyCorner + sy);
            ctx.lineTo(pxCorner, pyCorner + sy);
            ctx.stroke();
            ctx.restore();
          }

          // Vertical leg: (x_cur.fut, x_prev.put) -> (x_cur.fut, x_cur.put)
          var vyEnd = lerp(pyCorner, pyCur, pLeg);
          if (Math.abs(vyEnd - pyCorner) > 2) {
            drawVectorArrow(ctx, pxCorner, pyCorner, pxCur, vyEnd, putColor, 3.0, 8.0);
            if (pLeg > 0.45) {
              var putLblX = dxFut <= 0 ? pxCur - 10 : pxCur + 10;
              var putLblAlign = dxFut <= 0 ? 'right' : 'left';
              drawMathSafe(ctx, '$' + putSym + '=' + Math.abs(dxPut).toFixed(2) + '$', putLblX, (pyCorner + pyCur) * 0.5, {
                size: 10.5, color: putColor, align: putLblAlign, baseline: 'middle'
              });
            }
          }
        }

        // Anchor dot x_{t-1}^{eff} (always visible from t = 0)
        ctx.save();
        ctx.fillStyle = C.bg;
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pxPrev, pyPrev, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawMathSafe(ctx, '$x_{t-1}^{\\text{eff}}$', pxPrev + 9, pyPrev + 12, {
          size: 10.5, color: C.spot, align: 'left'
        });
        ctx.restore();

        // Live target dot x_t
        if (stepFactor > 0.05) {
          ctx.save();
          ctx.fillStyle = 'rgba(56,189,248,0.22)';
          ctx.beginPath();
          ctx.arc(pxCur, pyCur, dragging ? 13 : 10, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = C.fut;
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pxCur, pyCur, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          var xtOffX = dxFut <= 0 ? -9 : 9;
          var xtAlign = dxFut <= 0 ? 'right' : 'left';
          drawMathSafe(ctx, '$x_t$', pxCur + xtOffX, pyCur - 10, {
            size: 11.5, color: C.fut, align: xtAlign
          });
          ctx.restore();
        }

        // =====================================================================
        // 4. CONNECTED SIGNAL TETHERS (LEFT PLANE -> RIGHT PHYSICS)
        // =====================================================================
        var tetherAlpha = clamp01(splitProg * 0.65);
        if (tetherAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = tetherAlpha * 0.52;
          ctx.setLineDash([3, 4]);
          ctx.lineWidth = 1.15;

          // Green tether from vertical leg midpoint -> Right-Top green V-branch
          ctx.strokeStyle = C.buy;
          ctx.beginPath();
          ctx.moveTo(pxCur, (pyCorner + pyCur) * 0.5);
          ctx.bezierCurveTo(432, (pyCorner + pyCur) * 0.5, 444, mapVY(Math.abs(dxPut)), mapVX(dxPut), mapVY(Math.abs(dxPut)));
          ctx.stroke();

          // Red tether from horizontal leg midpoint -> Right-Bottom (u^+, u^-) red axis lock
          ctx.strokeStyle = C.sell;
          ctx.beginPath();
          ctx.moveTo((pxPrev + pxCorner) * 0.5, pyCorner);
          ctx.bezierCurveTo(428, pyCorner + 22, 446, mapQV(uFutMinus), mapQU(0), mapQV(uFutMinus));
          ctx.stroke();
          ctx.restore();
        }

        // =====================================================================
        // 5. RIGHT-TOP OPEN AXES: |Δx| V-KINK LINEARIZED BY u^+ + u^- EPIGRAPH
        // =====================================================================
        var vZeroX = mapVX(0);
        var vZeroY = mapVY(0);

        // Header equation above Right-Top open axes
        drawMathSafe(ctx, '$|\\Delta x| \\;=\\; u^+ + u^-$', vZeroX, 22, {
          size: 11.5, color: C.text, align: 'center'
        });

        // Soft epigraph cone fill above the V-curve (u^+ + u^- >= |Δx|)
        ctx.save();
        ctx.fillStyle = 'rgba(148,163,184,0.06)';
        ctx.beginPath();
        ctx.moveTo(vZeroX, vZeroY);
        ctx.lineTo(mapVX(-VPLOT.dxMax), mapVY(VPLOT.dxMax));
        ctx.lineTo(mapVX(VPLOT.dxMax), mapVY(VPLOT.dxMax));
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Open coordinate axes (visible from t = 0)
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(VPLOT.L, vZeroY); ctx.lineTo(VPLOT.R, vZeroY);
        ctx.moveTo(vZeroX, vZeroY + 4); ctx.lineTo(vZeroX, VPLOT.T - 4);
        ctx.stroke();
        drawArrowHead(ctx, VPLOT.L, vZeroY, VPLOT.R, vZeroY, 5.5, 'rgba(148,163,184,0.60)');
        drawArrowHead(ctx, vZeroX, vZeroY, vZeroX, VPLOT.T - 4, 5.5, 'rgba(148,163,184,0.60)');

        drawMathSafe(ctx, '$\\Delta x$', VPLOT.R - 2, vZeroY + 14, { size: 10.5, color: C.slate, align: 'right' });
        drawMathSafe(ctx, '$u^++u^-$', vZeroX + 8, VPLOT.T + 2, { size: 10, color: C.spot, align: 'left' });
        drawMathSafe(ctx, '$0$', vZeroX, vZeroY + 13, { size: 9.5, color: C.muted, align: 'center' });
        ctx.restore();

        // Two smooth linear rays forming the V-curve (red left u^-, green right u^+)
        ctx.save();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = C.sell;
        ctx.beginPath();
        ctx.moveTo(vZeroX, vZeroY);
        ctx.lineTo(mapVX(-VPLOT.dxMax), mapVY(VPLOT.dxMax));
        ctx.stroke();

        ctx.strokeStyle = C.buy;
        ctx.beginPath();
        ctx.moveTo(vZeroX, vZeroY);
        ctx.lineTo(mapVX(VPLOT.dxMax), mapVY(VPLOT.dxMax));
        ctx.stroke();

        // Subtle labels on V branches
        drawMathSafe(ctx, '$u^-$', mapVX(-0.42), mapVY(0.45), { size: 10.5, color: C.sell, align: 'right' });
        drawMathSafe(ctx, '$u^+$', mapVX(0.42), mapVY(0.45), { size: 10.5, color: C.buy, align: 'left' });
        ctx.restore();

        // Live projected points on V-branches & wash-trade vertical drop
        var washDelta = 0.08 * (1 - pCollapse);
        var showWash = pWashIn > 0.02 && userTarget === null;

        if (splitProg > 0.15) {
          var vpAlpha = seg(splitProg, 0.15, 0.55);
          ctx.save();
          ctx.globalAlpha = vpAlpha;

          // Futures component point on V-branch
          var vfX = mapVX(clamp(dxFut, -VPLOT.dxMax, VPLOT.dxMax));
          var vfY = mapVY(Math.abs(dxFut));
          var vfCol = dxFut <= 0 ? C.sell : C.buy;
          ctx.strokeStyle = vfCol;
          ctx.setLineDash([2.5, 2.5]);
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(vfX, vZeroY); ctx.lineTo(vfX, vfY); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = vfCol;
          ctx.beginPath(); ctx.arc(vfX, vfY, 4.3, 0, Math.PI * 2); ctx.fill();

          // Put component point on V-branch
          var vpX = mapVX(clamp(dxPut, -VPLOT.dxMax, VPLOT.dxMax));
          var vpY = mapVY(Math.abs(dxPut));
          var vpCol = dxPut >= 0 ? C.buy : C.sell;
          ctx.strokeStyle = vpCol;
          ctx.setLineDash([2.5, 2.5]);
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(vpX, vZeroY); ctx.lineTo(vpX, vpY); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = vpCol;
          ctx.beginPath(); ctx.arc(vpX, vpY, 4.3, 0, Math.PI * 2); ctx.fill();

          // Wash-trade ghost dropping vertically onto V-boundary (eliminating +2δ waste)
          if (showWash) {
            var ghostY = mapVY(Math.abs(dxFut) + 2 * washDelta);
            var startGhostY = mapVY(Math.abs(dxFut) + 0.16);
            ctx.globalAlpha = pWashIn * lerp(1.0, 0.25, pCollapse);
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([3, 2]);
            ctx.beginPath();
            ctx.moveTo(vfX, startGhostY);
            ctx.lineTo(vfX, vfY);
            ctx.stroke();
            ctx.setLineDash([]);

            if (washDelta > 0.004) {
              drawVectorArrow(ctx, vfX, ghostY, vfX, vfY - 5, C.spot, 1.8, 5.5);
              ctx.fillStyle = C.spot;
              ctx.beginPath(); ctx.arc(vfX, ghostY, 4.0, 0, Math.PI * 2); ctx.fill();
              drawTag(ctx, '消对倒', vfX + 26, (ghostY + vfY) * 0.5 - 2, {
                size: 9.5, color: C.spot, align: 'left', halo: true
              });
            }
          }
          ctx.restore();
        }

        // =====================================================================
        // 6. RIGHT-BOTTOM OPEN AXES: (u^+, u^-) QUADRANT & u^+ · u^- = 0 LOCK
        // =====================================================================
        var qx0 = QPLOT.ox;
        var qy0 = QPLOT.oy;
        var qxMax = mapQU(QPLOT.uMax);
        var qyMax = mapQV(QPLOT.vMax);

        // Subtle grid & faint -45 deg iso-cost level family inside (u^+, u^-) quadrant (visible from t = 0)
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        [0.2, 0.4].forEach(function (g) {
          ctx.beginPath(); ctx.moveTo(mapQU(g), qy0); ctx.lineTo(mapQU(g), qyMax); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(qx0, mapQV(g)); ctx.lineTo(qxMax, mapQV(g)); ctx.stroke();
        });
        ctx.strokeStyle = 'rgba(245,158,11,0.12)';
        ctx.setLineDash([3, 4]);
        [0.15, 0.30, 0.45].forEach(function (rIso) {
          var uEnd0 = Math.min(rIso, QPLOT.uMax);
          var vStart0 = Math.min(rIso, QPLOT.vMax);
          ctx.beginPath();
          ctx.moveTo(mapQU(rIso - vStart0), mapQV(vStart0));
          ctx.lineTo(mapQU(uEnd0), mapQV(rIso - uEnd0));
          ctx.stroke();
        });
        ctx.restore();

        // Open positive axes: green u^+ (horizontal), red u^- (vertical) — visible from t = 0
        ctx.save();
        ctx.strokeStyle = C.buy;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(qx0, qy0); ctx.lineTo(qxMax + 8, qy0); ctx.stroke();
        drawArrowHead(ctx, qx0, qy0, qxMax + 8, qy0, 6, C.buy);

        ctx.strokeStyle = C.sell;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(qx0, qy0); ctx.lineTo(qx0, qyMax - 8); ctx.stroke();
        drawArrowHead(ctx, qx0, qy0, qx0, qyMax - 8, 6, C.sell);

        drawMathSafe(ctx, '$u^+$', qxMax + 14, qy0, { size: 11.5, color: C.buy, align: 'left', baseline: 'middle' });
        drawMathSafe(ctx, '$u^-$', qx0 - 8, qyMax - 12, { size: 11.5, color: C.sell, align: 'right', baseline: 'middle' });
        drawMathSafe(ctx, '$0$', qx0 - 9, qy0 + 11, { size: 9.5, color: C.muted, align: 'center' });
        drawTag(ctx, '买', qxMax - 8, qy0 + 13, { size: 9.5, color: C.buy, align: 'right' });
        drawTag(ctx, '卖', qx0 - 15, qyMax + 10, { size: 9.5, color: C.sell, align: 'right' });
        ctx.restore();

        // Live 45° iso-step rails (u^+ - u^- = Δx) & -45° iso-cost lines (u^+ + u^- = R)
        var dLive = showWash ? washDelta : 0;
        var futU = uFutPlus + dLive;
        var futV = uFutMinus + dLive;
        var putU = uPutPlus + dLive;
        var putV = uPutMinus + dLive;

        if (splitProg > 0.20) {
          var qAlpha = seg(splitProg, 0.20, 0.55);
          ctx.save();
          ctx.globalAlpha = qAlpha;

          // Active -45° iso-cost line u^+ + u^- = futU + futV (matches L1 diamond facet!)
          var rCost = futU + futV;
          if (rCost > 0.01) {
            var uEnd = Math.min(rCost, QPLOT.uMax);
            var vAtUEnd = rCost - uEnd;
            var vStart = Math.min(rCost, QPLOT.vMax);
            var uAtVStart = rCost - vStart;
            ctx.strokeStyle = 'rgba(245,158,11,0.55)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(mapQU(uAtVStart), mapQV(vStart));
            ctx.lineTo(mapQU(uEnd), mapQV(vAtUEnd));
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // 45° rail for futures: u^+ - u^- = dxFut
          var railLen = 0.14;
          ctx.strokeStyle = 'rgba(239,83,80,0.45)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(mapQU(uFutPlus), mapQV(uFutMinus));
          ctx.lineTo(mapQU(uFutPlus + railLen), mapQV(uFutMinus + railLen));
          ctx.stroke();

          // 45° rail for puts: u^+ - u^- = dxPut
          ctx.strokeStyle = 'rgba(34,197,94,0.45)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(mapQU(uPutPlus), mapQV(uPutMinus));
          ctx.lineTo(mapQU(uPutPlus + railLen), mapQV(uPutMinus + railLen));
          ctx.stroke();

          // Motion arrow showing wash-trade collapsing down-left onto axes
          if (dLive > 0.005) {
            drawVectorArrow(ctx, mapQU(futU), mapQV(futV), mapQU(uFutPlus), mapQV(uFutMinus), C.spot, 1.5, 5);
            drawVectorArrow(ctx, mapQU(putU), mapQV(putV), mapQU(uPutPlus), mapQV(uPutMinus), C.spot, 1.5, 5);
          }

          // Futures point (slides onto red u^- axis)
          ctx.fillStyle = dxFut <= 0 ? C.sell : C.buy;
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(mapQU(futU), mapQV(futV), 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Put point (slides onto green u^+ axis)
          ctx.fillStyle = dxPut >= 0 ? C.buy : C.sell;
          ctx.beginPath();
          ctx.arc(mapQU(putU), mapQV(putV), 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Complementarity equation & micro-tag once collapsed onto axes
          var lockAlpha = userTarget !== null ? 1.0 : seg(pCollapse, 0.55, 1.0);
          if (lockAlpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = qAlpha * lockAlpha;
            drawMathSafe(ctx, '$u^+ \\cdot u^- = 0$', mapQU(0.32), mapQV(0.36), {
              size: 11.5, color: C.spot, align: 'center'
            });
            drawTag(ctx, '无对倒', mapQU(0.32), mapQV(0.28), {
              size: 10, color: C.text, align: 'center', halo: true
            });
            ctx.restore();
          }

          ctx.restore();
        }

        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
