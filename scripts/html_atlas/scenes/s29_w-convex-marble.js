/**
 * Scene 29 (#w-convex-marble): 凸优化碗与非凸搓衣板
 * Canvas-Only MUTE Wordless Standard + Manim Continuous Morph (zoom = 1.0)
 * Zero PPT boxes/cards; single open coordinate stage morphing from convex bowl
 * (10 marbles -> 1 unique global min + Jensen chord) to 3-valley non-convex
 * landscape (10 marbles -> scattered across 3 local minima).
 *
 * Registers: window.SCENE_STUDIO['w-convex-marble']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.42)',
    convex: '#38bdf8',
    convexFill: 'rgba(56,189,248,0.10)',
    nonconvex: '#f87171',
    nonconvexFill: 'rgba(248,113,113,0.09)',
    spot: '#f7b731',
    good: '#26a69a',
    bad: '#ef5350',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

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

  function fBowl(x) {
    return 0.52 * x * x;
  }

  function dfBowl(x) {
    return 1.04 * x;
  }

  function fWash(x) {
    return 0.22 * x * x + 0.24 * (1 - Math.cos(6.5 * x));
  }

  function dfWash(x) {
    return 0.44 * x + 1.56 * Math.sin(6.5 * x);
  }

  function fMorph(x, m) {
    return lerp(fBowl(x), fWash(x), m);
  }

  function dfMorph(x, m) {
    return lerp(dfBowl(x), dfWash(x), m);
  }

  function lerpColor(hex1, hex2, t) {
    var a = parseInt(hex1.slice(1), 16);
    var b = parseInt(hex2.slice(1), 16);
    var r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
    var g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
    var bl = Math.round(lerp(a & 255, b & 255, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '700') + ' ' + (o.size || 12) + 'px ' + (o.mono ? MONO : SANS);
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = headLen || 6.5;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * ux + hl * 0.45 * uy, y2 - hl * uy - hl * 0.45 * ux);
    ctx.lineTo(x2 - hl * ux - hl * 0.45 * uy, y2 - hl * uy + hl * 0.45 * ux);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMarble(ctx, cx, cy, r, color, glowAlpha) {
    ctx.save();
    if (glowAlpha > 0.01) {
      ctx.fillStyle = color;
      ctx.globalAlpha = glowAlpha * 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    var grad = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.35, r * 0.15, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-convex-marble'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var W = 760;
    var H = 400;
    var keyframes = [
      { p: 0.00, cx: 380, cy: 200, zoom: 1.0 },
      { p: 1.00, cx: 380, cy: 200, zoom: 1.0 }
    ];

    // 10 marbles dropped simultaneously across [-1.42, +1.42]
    var starts = [-1.42, -1.12, -0.82, -0.52, -0.25, 0.25, 0.52, 0.82, 1.12, 1.42];
    // On non-convex 3-valley curve, left 4 -> -0.926, center 2 -> 0, right 4 -> +0.926
    var washTargets = [-0.926, -0.926, -0.926, -0.926, 0, 0, 0.926, 0.926, 0.926, 0.926];

    var SUBTITLES = [
      { a: 0.00, b: 0.36, text: '严格凸目标函数不存在局部陷阱：从任意初始解出发，沿负梯度 $-\\nabla f(x)$ 迭代均唯一收敛至全局最优解 $x^* = 0$。' },
      { a: 0.36, b: 0.62, text: '凸性等价于弦在曲线上方：$f(\\lambda x_1 + (1-\\lambda)x_2) \\le \\lambda f(x_1) + (1-\\lambda)f(x_2)$，保证局部最优即全局最优。' },
      { a: 0.62, b: 1.01, text: '非凸函数存在多个局部极小值陷阱，迭代易困于次优解；第 3 章将对冲问题改写为二阶锥规划（SOCP），从结构上锁死全局最优。' }
    ];

    return root.createStudioStage(el, {
      title: '严格凸函数全局最优 vs 非凸局部极小',
      height: H,
      duration: 10.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].a && p < SUBTITLES[si].b) {
              st.setSubtitle(SUBTITLES[si].text);
              break;
            }
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : null;
        if (cam) cam.apply(ctx);

        var pL = 68;
        var pR = 40;
        var pT = 48;
        var pB = 50;
        var pw = W - pL - pR;
        var ph = H - pT - pB;

        function mapX(x) {
          return pL + ((x + 1.6) / 3.2) * pw;
        }
        function mapY(y) {
          return pT + ph - ((y + 0.08) / 1.50) * ph;
        }

        // Timeline:
        // 0.00..0.42: Phase 1 - Convex bowl, 10 marbles spread on slopes rolling DOWN (at p=0.18, ~26% progress!)
        // 0.38..0.56: Phase 2 - Converge to x*=0 + Jensen chord draws (clean at p=0.55!)
        // 0.58..0.68: Curve physically morphs from convex bowl -> 3-valley non-convex
        // 0.64..0.90: Phase 3 - 10 new marbles roll & scatter into 3 local minima (clean at p=0.90!)
        var morph = easeInOutCubic(seg(p, 0.58, 0.68));
        var curveColor = lerpColor(C.convex, C.nonconvex, morph);

        // Open Coordinate Axes, Grid & Ticks (visible from t=0)
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var xTicks = [-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var gx = mapX(xTicks[xi]);
          ctx.beginPath();
          ctx.moveTo(gx, pT);
          ctx.lineTo(gx, pT + ph);
          ctx.stroke();
        }
        var yTicks = [0, 0.4, 0.8, 1.2];
        for (var yi = 0; yi < yTicks.length; yi++) {
          var gy = mapY(yTicks[yi]);
          ctx.beginPath();
          ctx.moveTo(pL, gy);
          ctx.lineTo(pL + pw, gy);
          ctx.stroke();
        }

        // Main X-axis (y=0) & Y-axis (x=-1.6)
        var y0 = mapY(0);
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pL, y0);
        ctx.lineTo(pL + pw, y0);
        ctx.moveTo(pL, pT);
        ctx.lineTo(pL, pT + ph);
        ctx.stroke();

        // X-ticks & labels
        for (var xt = 0; xt < xTicks.length; xt++) {
          var xv = xTicks[xt];
          var tx = mapX(xv);
          ctx.beginPath();
          ctx.moveTo(tx, y0 - 3);
          ctx.lineTo(tx, y0 + 4);
          ctx.stroke();
          drawTag(ctx, xv === 0 ? '0' : xv.toFixed(1), tx, y0 + 15, {
            size: 10.5, color: C.muted, mono: true
          });
        }
        drawMathSafe(ctx, 'x', pL + pw + 14, y0, { size: 12, color: C.muted, align: 'left' });

        // Y-ticks & labels
        for (var yt = 0; yt < yTicks.length; yt++) {
          var yv = yTicks[yt];
          var ty = mapY(yv);
          ctx.beginPath();
          ctx.moveTo(pL - 4, ty);
          ctx.lineTo(pL + 3, ty);
          ctx.stroke();
          drawTag(ctx, yv.toFixed(1), pL - 10, ty, {
            size: 10.5, color: C.muted, align: 'right', mono: true
          });
        }
        drawMathSafe(ctx, 'f(x)', pL, pT - 16, { size: 12, color: C.muted, align: 'center' });
        ctx.restore();

        // Top-left micro-tag crossfade (0-4字, clear of pause button)
        if (morph < 0.99) {
          ctx.save();
          ctx.globalAlpha = 1 - morph;
          drawTag(ctx, '凸优化碗', pL + 54, pT + 14, { size: 14, color: C.convex, align: 'left' });
          ctx.restore();
        }
        if (morph > 0.01) {
          ctx.save();
          ctx.globalAlpha = morph;
          drawTag(ctx, '非凸地形', pL + 54, pT + 14, { size: 14, color: C.nonconvex, align: 'left' });
          ctx.restore();
        }

        // Morphing curve + translucent under-fill
        var N = 160;
        ctx.save();
        ctx.beginPath();
        for (var i = 0; i <= N; i++) {
          var x = lerp(-1.55, 1.55, i / N);
          var px = mapX(x);
          var py = mapY(fMorph(x, morph));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = curveColor;
        ctx.lineWidth = 3.0;
        ctx.stroke();

        ctx.lineTo(mapX(1.55), y0);
        ctx.lineTo(mapX(-1.55), y0);
        ctx.closePath();
        ctx.fillStyle = morph < 0.5 ? C.convexFill : C.nonconvexFill;
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.restore();

        // Phase 1 & 2: Convex bowl 10 marbles + Jensen chord
        var p1FadeOut = 1 - seg(p, 0.57, 0.62);
        if (p1FadeOut > 0.01) {
          var roll1Raw = seg(p, 0.04, 0.42);
          var roll1Ease = Math.pow(roll1Raw, 1.35);
          var settle1A = easeOutCubic(seg(p, 0.38, 0.46));

          ctx.save();
          ctx.globalAlpha = p1FadeOut;

          // Global minimum ring at x=0 + bright gold x^*=0 pill cleanly ABOVE valley dot
          if (settle1A > 0.01) {
            ctx.save();
            ctx.globalAlpha *= settle1A;
            ctx.strokeStyle = C.good;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(mapX(0), mapY(0) - 4, 14 + 2.5 * Math.sin(p * Math.PI * 8), 0, Math.PI * 2);
            ctx.stroke();

            // Opaque dark pill cleanly above the valley dot (clear of X-axis '0' tick below)
            var pillX = mapX(0) - 28;
            var pillY = mapY(0) - 46;
            ctx.fillStyle = 'rgba(11,15,25,0.92)';
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(pillX + 6, pillY);
            ctx.lineTo(pillX + 50, pillY);
            ctx.quadraticCurveTo(pillX + 56, pillY, pillX + 56, pillY + 6);
            ctx.lineTo(pillX + 56, pillY + 16);
            ctx.quadraticCurveTo(pillX + 56, pillY + 22, pillX + 50, pillY + 22);
            ctx.lineTo(pillX + 6, pillY + 22);
            ctx.quadraticCurveTo(pillX, pillY + 22, pillX, pillY + 16);
            ctx.lineTo(pillX, pillY + 6);
            ctx.quadraticCurveTo(pillX, pillY, pillX + 6, pillY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            drawMathSafe(ctx, 'x^*=0', mapX(0), pillY + 11, {
              size: 12, color: C.spot, align: 'center'
            });
            ctx.restore();
          }

          for (var m = 0; m < starts.length; m++) {
            var xs = starts[m];
            var osc = Math.sin(roll1Raw * Math.PI * 2.5) * 0.025 * (1 - roll1Raw) * Math.sin(roll1Raw * Math.PI);
            var xm = lerp(xs, 0, roll1Ease) + osc;
            var ym = fMorph(xm, morph);
            var pxm = mapX(xm);
            var pym = mapY(ym);

            // Motion trail
            if (roll1Raw > 0.02 && settle1A < 0.95) {
              ctx.save();
              ctx.strokeStyle = C.spot;
              ctx.globalAlpha *= 0.34 * (1 - settle1A);
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              for (var s = 0; s <= 12; s++) {
                var xtr = lerp(xs, xm, s / 12);
                var pxtr = mapX(xtr);
                var pytr = mapY(fMorph(xtr, morph)) - 5;
                if (s === 0) ctx.moveTo(pxtr, pytr);
                else ctx.lineTo(pxtr, pytr);
              }
              ctx.stroke();
              ctx.restore();
            }

            // Only 2 clean non-overlapping tangent -∇f arrows on outermost left & right marbles
            var slope = dfMorph(xm, morph);
            var arrowA = (1 - seg(roll1Raw, 0.72, 0.95)) * 0.95;
            if (arrowA > 0.05 && Math.abs(slope) > 0.12 && (m === 0 || m === 9)) {
              var dir = slope > 0 ? -1 : 1;
              var dxW = dir * 0.20;
              var dyW = slope * dxW;
              var ax2 = mapX(xm + dxW);
              var ay2 = mapY(ym + dyW) - 6;
              ctx.save();
              ctx.globalAlpha *= arrowA;
              drawArrow(ctx, pxm, pym - 6, ax2, ay2, C.spot, 2.0, 6);
              drawMathSafe(ctx, '-\\nabla f(x)', pxm + dir * 26, pym - 24, {
                size: 11, color: C.spot, align: 'center'
              });
              ctx.restore();
            }

            drawMarble(ctx, pxm, pym - 6, 6.0, C.spot, 0.5 + 0.5 * settle1A);
          }

          // Jensen chord (draws p=0.36..0.46, gap/labels fully bright by p=0.50)
          var chordDraw = easeInOutCubic(seg(p, 0.36, 0.46));
          var chordGap = easeOutCubic(seg(p, 0.43, 0.50));
          if (chordDraw > 0.01) {
            var x1 = -1.25;
            var x2 = 1.10;
            var y1 = fBowl(x1);
            var y2 = fBowl(x2);
            var lam = 0.42;
            var xM = lam * x1 + (1 - lam) * x2;
            var yCurve = fBowl(xM);
            var yChord = lam * y1 + (1 - lam) * y2;

            var px1 = mapX(x1), py1 = mapY(y1);
            var px2 = mapX(x2), py2 = mapY(y2);
            var cxEnd = lerp(px1, px2, chordDraw);
            var cyEnd = lerp(py1, py2, chordDraw);

            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(247,183,49,0.38)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(px1, py1);
            ctx.lineTo(px1, y0);
            ctx.moveTo(px2, py2);
            ctx.lineTo(px2, y0);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(px1, py1);
            ctx.lineTo(cxEnd, cyEnd);
            ctx.stroke();

            ctx.fillStyle = C.spot;
            ctx.beginPath();
            ctx.arc(px1, py1, 4.5, 0, Math.PI * 2);
            ctx.fill();
            drawMathSafe(ctx, 'x_1', px1, y0 + 28, { size: 11, color: C.spot, align: 'center' });

            if (chordDraw > 0.92) {
              ctx.beginPath();
              ctx.arc(px2, py2, 4.5, 0, Math.PI * 2);
              ctx.fill();
            }
            drawMathSafe(ctx, 'x_2', px2, y0 + 28, { size: 11, color: C.spot, align: 'center' });

            if (chordGap > 0.01) {
              var pxM = mapX(xM);
              var pyCurve = mapY(yCurve);
              var pyChord = mapY(yChord);
              ctx.save();
              ctx.globalAlpha *= chordGap;
              ctx.strokeStyle = C.good;
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(pxM, pyChord);
              ctx.lineTo(pxM, lerp(pyChord, pyCurve, chordGap));
              ctx.stroke();

              ctx.fillStyle = C.spot;
              ctx.beginPath();
              ctx.arc(pxM, pyChord, 4.5, 0, Math.PI * 2);
              ctx.fill();
              drawTag(ctx, '弦上点', pxM + 14, pyChord - 6, {
                size: 10.5, color: C.spot, align: 'left'
              });

              ctx.fillStyle = C.good;
              ctx.beginPath();
              ctx.arc(pxM, pyCurve, 4.5, 0, Math.PI * 2);
              ctx.fill();
              drawTag(ctx, '碗上点', mapX(0.25), mapY(0.08), {
                size: 10.5, color: C.good, align: 'left'
              });

              drawMathSafe(ctx, 'f(\\lambda x_1+(1-\\lambda)x_2) \\le \\lambda f(x_1)+(1-\\lambda)f(x_2)',
                mapX(0), pT + 22, {
                  size: 13, color: C.spot, align: 'center'
                });
              ctx.restore();
            }
          }

          ctx.restore();
        }

        // Phase 3: Non-convex 3-valley curve, 10 marbles scattered into 3 traps
        if (p >= 0.62) {
          var dropInA = easeOutCubic(seg(p, 0.62, 0.68));
          var roll2Raw = seg(p, 0.66, 0.88);
          var roll2Ease = easeInOutCubic(roll2Raw);
          var settle2A = easeOutCubic(seg(p, 0.83, 0.90));

          ctx.save();
          ctx.globalAlpha = dropInA;

          // 3 local minimum trap rings: center true global bottom vs two side fake shallow pits
          if (settle2A > 0.01) {
            var traps = [-0.926, 0, 0.926];
            ctx.save();
            ctx.globalAlpha *= settle2A;
            for (var ti = 0; ti < traps.length; ti++) {
              var isTrueMin = (ti === 1);
              var tx = mapX(traps[ti]);
              var ty = mapY(fWash(traps[ti]));
              var ringColor = isTrueMin ? C.good : C.bad;
              ctx.strokeStyle = ringColor;
              ctx.lineWidth = isTrueMin ? 2.4 : 1.9;
              ctx.beginPath();
              ctx.arc(tx, ty - 4, (isTrueMin ? 17 : 15) + 2 * Math.sin(p * Math.PI * 8 + ti), 0, Math.PI * 2);
              ctx.stroke();

              drawTag(ctx, isTrueMin ? '唯一全局最优 ✓' : '局部极小值 ✕', tx, y0 + 31, {
                size: 10.5, color: ringColor, align: 'center'
              });
            }
            ctx.restore();
          }

          for (var k = 0; k < starts.length; k++) {
            var xStart2 = starts[k];
            var xEnd2 = washTargets[k];
            var osc2 = Math.sin(roll2Raw * Math.PI * 3.5) * 0.03 * (1 - roll2Raw) * Math.sin(roll2Raw * Math.PI);
            var xm2 = lerp(xStart2, xEnd2, roll2Ease) + osc2;

            // Animate marble k=3 attempting to climb out of left fake pit toward center, then rolling back trapped
            var isClimber = (k === 3 && p >= 0.84);
            var climbArc = 0;
            if (isClimber) {
              var climbP = seg(p, 0.84, 0.98);
              climbArc = Math.sin(climbP * Math.PI);
              xm2 += 0.34 * climbArc;
            }

            var ym2 = fMorph(xm2, morph);
            var pxm2 = mapX(xm2);
            var pym2 = mapY(ym2);

            if (isClimber && climbArc > 0.05) {
              ctx.save();
              ctx.strokeStyle = C.bad;
              ctx.globalAlpha *= 0.65 * climbArc;
              ctx.setLineDash([3, 3]);
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              for (var cs = 0; cs <= 10; cs++) {
                var xc = lerp(-0.926, xm2, cs / 10);
                var pxc = mapX(xc);
                var pyc = mapY(fMorph(xc, morph)) - 6;
                if (cs === 0) ctx.moveTo(pxc, pyc);
                else ctx.lineTo(pxc, pyc);
              }
              ctx.stroke();
              ctx.setLineDash([]);
              // Rollback arrow showing it sliding right back into the fake pit
              drawArrow(ctx, pxm2 - 2, pym2 - 16, mapX(-0.926) + 8, mapY(fWash(-0.926)) - 18, C.bad, 1.6, 5);
              ctx.restore();
            }

            if (roll2Raw > 0.02 && settle2A < 0.95) {
              ctx.save();
              ctx.strokeStyle = C.bad;
              ctx.globalAlpha *= 0.32 * (1 - settle2A);
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              for (var s2 = 0; s2 <= 10; s2++) {
                var xtr2 = lerp(xStart2, xm2, s2 / 10);
                var pxtr2 = mapX(xtr2);
                var pytr2 = mapY(fMorph(xtr2, morph)) - 5;
                if (s2 === 0) ctx.moveTo(pxtr2, pytr2);
                else ctx.lineTo(pxtr2, pytr2);
              }
              ctx.stroke();
              ctx.restore();
            }

            var slope2 = dfMorph(xm2, morph);
            var arrowA2 = (1 - seg(roll2Raw, 0.78, 1.0)) * 0.9;
            if (arrowA2 > 0.05 && Math.abs(slope2) > 0.10 && (k === 0 || k === 3 || k === 6 || k === 9)) {
              var dir2 = slope2 > 0 ? -1 : 1;
              var dxW2 = dir2 * 0.16;
              var dyW2 = slope2 * dxW2;
              drawArrow(ctx, pxm2, pym2 - 6, mapX(xm2 + dxW2), mapY(ym2 + dyW2) - 6, C.spot, 1.8, 5.5);
            }

            // Slight stacking offset once settled in same pit so all 10 remain distinguishable
            var stackY = settle2A * ((k % 2 === 0 ? 0 : -5) - (k === 1 || k === 8 ? 3 : 0));
            drawMarble(ctx, pxm2, pym2 - 6 + stackY, 5.8, C.bad, 0.5 + 0.5 * settle2A);
          }

          ctx.restore();
        }

        if (cam) cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
