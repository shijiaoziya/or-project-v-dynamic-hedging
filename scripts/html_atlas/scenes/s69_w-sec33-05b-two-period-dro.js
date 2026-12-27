/**
 * Scene 5b (#w-sec33-05b-two-period-dro): 推广到两期目标：四维斜边、三角拆耦与原点尖点保护
 * Section 3.3 Unified Master Script (Wave R19 Split) — 3-Act, 26.0s 3Blue1Brown Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：展示两期 10 日风险为何产生四维联合斜边 sqrt(a^2+b^2)，
 * 如何经三步保守上界放大（0.02375 -> 0.03125 -> 0.03200）拆耦为 rho(||x_t||_2 + 0.80||x_{t+1}||_2)，
 * 以及为何拆耦对保住当期 x_t = 0 的原点尖点锁零门控至关重要。
 *
 * Act 1 (p = 0.00..0.30, 7.80s): 5 日 (2D) + 10 日 (4D 联合向量) -> 3-4-5 直角三角形斜边
 *   - 0.00..0.06: Exact 0px incoming handoff from s64 (CVaR^{\hat{P}} + \rho\|x_k\|_2 at (390, 56), size 15.5).
 *   - Splits single-period into 5d (weight 0.25, a = ||x_t||_2 = 0.40 EMERALD) and 10d (weight 0.75,
 *     coupled 4D vector (x_t, x_{t+1}) with b = ||x_{t+1}||_2 = 0.30 CYAN) forming the 3-4-5 right
 *     triangle with AMBER hypotenuse ||(x_t, x_{t+1})||_2 = sqrt(a^2+b^2) = 0.50.
 *
 * Act 2 (p = 0.30..0.64, 8.84s): 三步保守上界放大（三角不等式展开 + 三柱对比 0.02375 -> 0.03125 -> 0.03200）
 *   - Left: 3-4-5 triangle physically unfolds AMBER hypotenuse (0.50) alongside straightened legs a + b (0.70),
 *     proving sqrt(a^2+b^2) <= a + b.
 *   - Right: 3 synchronized rising bars (0.02375 AMBER -> 0.03125 VIOLET -> 0.03200 GOLD) with exact step
 *     expressions and beta_{cost2} = 0.80 unification.
 *
 * Act 3 (p = 0.64..1.00, 9.36s): 为什么要拆耦？保住当期 x_t = 0 的尖点锁零门控 + s65 0px 交接
 *   - 0.64..0.92: Side-by-side 1D slices fixing b = ||x_{t+1}||_2 = 0.30:
 *     Left BLUE coupled hyperbola 0.05*sqrt(x_t^2 + 0.30^2) has flat slope 0 at origin; noise g = 0.018
 *     drifts minimum to x_t* = -0.12 (zero-lock broken).
 *     Right GOLD decoupled V 0.05*(|x_t| + 0.80*0.30) preserves +-0.05 kink; noise g = 0.018 stays strictly
 *     locked at x_t* = 0 (independent zero-lock + two independent 3D cones).
 *   - 0.92..1.00: Outgoing 0px handoff into s65 (w-sec33-06-kink-vs-parabola): left fades out, right GOLD V
 *     drops constant offset 0.012 and glides/scales to vertex (330, 300), SX = 260, SY = 5000, y = 0.05|x|.
 *
 * Registers: window.SCENE_STUDIO['w-sec33-05b-two-period-dro']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 26.0;

  var C = {
    bg: '#060910',
    axis: 'rgba(148,163,184,0.48)',
    grid: 'rgba(148,163,184,0.08)',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    amber: '#f59e0b',
    amberBright: '#fcd34d',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    gold: '#f7b731',
    goldBright: '#fde68a',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var RHO = 0.05;
  var A_VAL = 0.40;
  var B_VAL = 0.30;
  var G_NOISE = 0.018;

  // Outgoing handoff target (exact match with s65_w-sec33-06-kink-vs-parabola.js opening frame)
  var S65_OX = 330;
  var S65_OY = 300;
  var S65_SX = 260;
  var S65_SY = 5000;

  var SUBTITLES = [
    { p0: 0.00, p1: 0.14, text: '单期强对偶给出了 $\\rho\\|x_k\\|_2$，但两期目标的 10 日风险同时耦合当期 $x_t$ 与次期 $x_{t+1}$。' },
    { p0: 0.14, p1: 0.30, text: '四维联合仓位 $(x_t, x_{t+1})$ 的欧氏长度是 $\\sqrt{a^2+b^2}$：以 $a=0.40, b=0.30$ 为直角边，斜边 $0.50$。' },
    { p0: 0.30, p1: 0.46, text: '将斜边与两直角边展开对比：三角不等式给出 $\\sqrt{a^2+b^2} = 0.50 \\le 0.70 = a+b$，彻底消去跨期耦合。' },
    { p0: 0.46, p1: 0.64, text: '三步保守放大：$0.02375 \\le 0.03125 \\le 0.03200$，统一折扣 $0.80$ 后得 $\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$。' },
    { p0: 0.64, p1: 0.77, text: '为何必须拆耦？固定次期 $b=0.30$ 时，耦合项 $\\sqrt{x_t^2+0.30^2}$ 在原点切线水平，尖点已被磨平。' },
    { p0: 0.77, p1: 0.92, text: '加入弱噪声 $g=0.018$：耦合项最优点漂移到 $-0.12$，拆耦项则牢牢锁住 $x_t^*=0$，并拆成两只独立三维锥。' },
    { p0: 0.92, p1: 1.01, text: '去掉常数偏移，聚焦当期惩罚 $\\rho|x|$ 的原点尖点：下一幕用一维对比彻底看清尖点为何能锁零。' }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Easing Helpers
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  // Borderless radial dark halo behind text over lines (Visual Bible compliant)
  function drawDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var rad = Math.max(18, rx, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rad, ry / rad);
    var grad = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.78 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.42 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Centralized drawMath wrapper guaranteeing explicit align on every call
  function drawM(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 13;
    var color = o.color || C.text;
    var align = o.align || 'left';
    var baseline = o.baseline || 'middle';
    var weight = o.weight || 'normal';
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.01) return null;

    ctx.save();
    ctx.globalAlpha *= a;

    if (o.halo) {
      var mw = sz * 4.0;
      var mh = sz * 1.4;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz, weight: weight });
        if (m && isFinite(m.width) && m.width > 0) {
          mw = m.width;
          mh = Math.max(mh, m.height || mh);
        }
      }
      var hcx = align === 'left' ? x + mw * 0.5 : (align === 'right' ? x - mw * 0.5 : x);
      var hcy = baseline === 'top' ? y + mh * 0.5 : (baseline === 'bottom' ? y - mh * 0.5 : y);
      drawDarkHalo(ctx, hcx, hcy, mw * 0.62 + 16, mh * 0.65 + 16, 1.0);
    }

    var res = null;
    if (typeof root.drawMath === 'function') {
      res = root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline,
        weight: weight
      });
    }
    ctx.restore();
    return res;
  }

  function measureExprW(ctx, expr, size, weight) {
    if (typeof root.measureMath === 'function') {
      var m = root.measureMath(ctx, expr, { size: size || 13, weight: weight || 'normal' });
      if (m && isFinite(m.width)) return m.width;
    }
    return String(expr || '').length * (size || 13) * 0.55;
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 7.5, len * 0.44);
    var hw = hl * 0.45;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.72, y2 - uy * hl * 0.72);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var hr = r * 3.0;
    var grad = ctx.createRadialGradient(x, y, 0, x, y, hr);
    grad.addColorStop(0, color);
    grad.addColorStop(0.38, color);
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha === undefined ? 0.42 : haloAlpha);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlowingSegment(ctx, x1, y1, x2, y2, color, glowRgba, lw, frac) {
    var f = clamp01(frac === undefined ? 1 : frac);
    if (f <= 0.005) return;
    var ex = lerp(x1, x2, f);
    var ey = lerp(y1, y2, f);
    ctx.save();
    if (glowRgba) {
      ctx.strokeStyle = glowRgba;
      ctx.lineWidth = (lw || 2.6) + 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.restore();
  }

  // Exact incoming handoff formula from s64: CVaR^{\hat{P}} + \rho\|x_k\|_2 centered at (390, 56), size 15.5
  function drawIncomingHandoffFormula(ctx, cx, cy, alpha) {
    if (alpha <= 0.01) return;
    var sz = 15.5;
    var leftExpr = '$\\text{CVaR}^{\\hat{P}}$';
    var rightExpr = '$+\\ \\rho\\|x_k\\|_2$';
    var wL = measureExprW(ctx, leftExpr, sz, 'normal');
    var wR = measureExprW(ctx, rightExpr, sz, 'bold');
    var gap = 7;
    var x0 = cx - (wL + gap + wR) * 0.5;
    drawM(ctx, leftExpr, x0, cy, {
      size: sz, color: C.text, align: 'left', alpha: alpha
    });
    drawM(ctx, rightExpr, x0 + wL + gap, cy, {
      size: sz, color: C.gold, align: 'left', alpha: alpha, weight: 'bold'
    });
  }

  // Draw right-angle square at corner C toward unit directions u1, u2
  function drawRightAngleMark(ctx, cx, cy, u1x, u1y, u2x, u2y, sz, color) {
    ctx.save();
    ctx.strokeStyle = color || C.axis;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + u1x * sz, cy + u1y * sz);
    ctx.lineTo(cx + (u1x + u2x) * sz, cy + (u1y + u2y) * sz);
    ctx.lineTo(cx + u2x * sz, cy + u2y * sz);
    ctx.stroke();
    ctx.restore();
  }

  // Coupled 1D slice: g*x + rho * sqrt(x^2 + b^2)
  function fCoupled(x, g) {
    return g * x + RHO * Math.sqrt(x * x + B_VAL * B_VAL);
  }

  // Exact minimizer of fCoupled(x, g): x* = -b * (g/rho) / sqrt(1 - (g/rho)^2)
  function xMinCoupled(g) {
    var r = g / RHO;
    return -B_VAL * r / Math.sqrt(1 - r * r);
  }

  // Decoupled 1D slice: g*x + rho * (|x| + 0.80 * b)
  function fDecoupled(x, g, cOff) {
    return g * x + RHO * Math.abs(x) + cOff;
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-05b-two-period-dro'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync subtitle bar
        if (st && typeof st.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subText = SUBTITLES[si].text;
              break;
            }
          }
          st.setSubtitle(subText);
        }

        // Uniform 780x440 world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial atmosphere gradient (Visual Bible)
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.000..0.300): 5d (2D) + 10d (4D Vector) -> 3-4-5 Triangle
        // =====================================================================
        if (p < 0.300) {
          var act1Out = 1 - easeInOutCubic(seg(p, 0.282, 0.299));

          // 0.00..0.060: Exact 0px incoming handoff from s64 at (390, 56), size 15.5
          // Holds crisp through 0.055 then fades cleanly before Act 1 title takes over
          var inHandA = 1 - easeInOutCubic(seg(p, 0.052, 0.072));
          if (inHandA > 0.01) {
            drawIncomingHandoffFormula(ctx, 390, 56, inHandA);
          }

          // Act 1 concise header enters cleanly after handoff retires (zero overlap)
          var hdr1A = easeOutCubic(seg(p, 0.075, 0.102)) * act1Out;
          if (hdr1A > 0.01) {
            drawM(ctx, '两期推广：5 日风险（2D）与 10 日联合风险（4D）', 390, 38, {
              size: 13.8, color: C.text, align: 'center', alpha: hdr1A, weight: 'bold'
            });
          }

          // Left half (x = 48..354): 5d & 10d vector composition
          var left1A = easeOutCubic(seg(p, 0.068, 0.115)) * act1Out;
          if (left1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = left1A;

            // --- 5d risk block ---
            drawM(ctx, '5 日风险（权重 $0.25$）', 52, 98, {
              size: 12.8, color: C.text, align: 'left', weight: 'bold'
            });
            var bar5Prog = easeOutCubic(seg(p, 0.080, 0.135));
            drawGlowingSegment(ctx, 56, 134, 216, 134, C.emerald, 'rgba(52,211,153,0.22)', 6.0, bar5Prog);
            if (bar5Prog > 0.15) {
              drawGlowDot(ctx, 56, 134, 3.5, C.emeraldBright, 0.45);
              drawGlowDot(ctx, lerp(56, 216, bar5Prog), 134, 3.8, C.emeraldBright, 0.50);
            }
            drawM(ctx, '当期 $x_t \\in \\mathbb{R}^2$：$a = \\|x_t\\|_2 = 0.40$', 52, 162, {
              size: 12.2, color: C.emeraldBright, align: 'left'
            });

            // --- 10d risk block ---
            var blk10A = easeOutCubic(seg(p, 0.125, 0.165));
            if (blk10A > 0.01) {
              ctx.save();
              ctx.globalAlpha *= blk10A;

              drawM(ctx, '10 日风险（权重 $0.75$）', 52, 214, {
                size: 12.8, color: C.text, align: 'left', weight: 'bold'
              });

              var bar10Prog = easeOutCubic(seg(p, 0.132, 0.195));
              var segA = clamp01(bar10Prog * 1.6);
              var segB = clamp01((bar10Prog - 0.35) / 0.65);

              // Concatenated 4D vector (x_t, x_{t+1})
              drawGlowingSegment(ctx, 56, 250, 216, 250, C.emerald, 'rgba(52,211,153,0.20)', 6.0, segA);
              drawGlowingSegment(ctx, 224, 250, 344, 250, C.cyan, 'rgba(34,211,238,0.22)', 6.0, segB);
              if (segA > 0.2) drawGlowDot(ctx, 56, 250, 3.4, C.emeraldBright, 0.45);
              if (segB > 0.2) drawGlowDot(ctx, lerp(224, 344, segB), 250, 3.8, C.cyanBright, 0.50);

              drawM(ctx, '次期 $x_{t+1} \\in \\mathbb{R}^2$：$b = \\|x_{t+1}\\|_2 = 0.30$', 52, 280, {
                size: 12.2, color: C.cyanBright, align: 'left'
              });

              var vec4A = easeOutCubic(seg(p, 0.175, 0.215));
              if (vec4A > 0.01) {
                drawM(ctx, '四维联合向量 $(x_t, x_{t+1}) \\in \\mathbb{R}^4$', 52, 326, {
                  size: 12.4, color: C.amberBright, align: 'left', alpha: vec4A, weight: 'bold'
                });
                drawM(ctx, '$\\|(x_t, x_{t+1})\\|_2 = \\sqrt{a^2 + b^2}$', 52, 358, {
                  size: 13.4, color: C.amberBright, align: 'left', alpha: vec4A
                });
              }

              ctx.restore();
            }

            ctx.restore();
          }

          // Right half (x = 400..744): Crisp 3-4-5 right triangle
          // Corner C = (456, 324), A = (656, 324) [a=0.40 -> 200px], B = (456, 174) [b=0.30 -> 150px]
          var tri1A = easeOutCubic(seg(p, 0.155, 0.195)) * act1Out;
          if (tri1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = tri1A;

            var cxT = 456;
            var cyT = 324;
            var axT = 656;
            var ayT = 324;
            var bxT = 456;
            var byT = 174;

            var legAProg = easeOutCubic(seg(p, 0.160, 0.205));
            var legBProg = easeOutCubic(seg(p, 0.185, 0.228));
            var hypProg = easeOutCubic(seg(p, 0.215, 0.262));

            // Soft interior fill once hypotenuse draws in
            if (hypProg > 0.1) {
              ctx.fillStyle = 'rgba(245,158,11,' + (0.065 * hypProg).toFixed(3) + ')';
              ctx.beginPath();
              ctx.moveTo(cxT, cyT);
              ctx.lineTo(axT, ayT);
              ctx.lineTo(bxT, byT);
              ctx.closePath();
              ctx.fill();
            }

            // Right-angle corner mark
            if (legAProg > 0.3 && legBProg > 0.3) {
              drawRightAngleMark(ctx, cxT, cyT, 1, 0, 0, -1, 14, C.axis);
            }

            // Horizontal EMERALD leg a = 0.40
            drawGlowingSegment(ctx, cxT, cyT, axT, ayT, C.emerald, 'rgba(52,211,153,0.22)', 3.2, legAProg);
            drawM(ctx, '$a = \\|x_t\\|_2 = 0.40$', (cxT + axT) * 0.5, cyT + 26, {
              size: 12.6, color: C.emeraldBright, align: 'center', alpha: legAProg, weight: 'bold'
            });

            // Vertical CYAN leg b = 0.30
            drawGlowingSegment(ctx, cxT, cyT, bxT, byT, C.cyan, 'rgba(34,211,238,0.22)', 3.2, legBProg);
            drawM(ctx, '$b = 0.30$', cxT - 12, (cyT + byT) * 0.5, {
              size: 12.6, color: C.cyanBright, align: 'right', alpha: legBProg, weight: 'bold'
            });

            // Glowing AMBER hypotenuse sqrt(a^2+b^2) = 0.50
            drawGlowingSegment(ctx, bxT, byT, axT, ayT, C.amber, 'rgba(245,158,11,0.30)', 3.6, hypProg);
            if (hypProg > 0.05) {
              drawGlowDot(ctx, cxT, cyT, 3.8, C.text, 0.30);
              drawGlowDot(ctx, axT, ayT, 4.4, C.amberBright, 0.50);
              drawGlowDot(ctx, bxT, byT, 4.4, C.amberBright, 0.50);
            }

            // Hypotenuse callout cleanly up-right of diagonal (zero overlap with triangle)
            var hypLblA = easeOutCubic(seg(p, 0.232, 0.268));
            if (hypLblA > 0.01) {
              drawM(ctx, '四维斜边（3-4-5 直角三角形）', 558, 166, {
                size: 11.8, color: C.amberBright, align: 'left', alpha: hypLblA, halo: true
              });
              drawM(ctx, '$\\sqrt{a^2 + b^2} = 0.50$', 558, 194, {
                size: 14.0, color: C.amberBright, align: 'left', alpha: hypLblA, weight: 'bold', halo: true
              });
            }

            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 2 (p = 0.300..0.640): Triangle Unfold & 3-Step Conservative Bars
        // =====================================================================
        if (p >= 0.300 && p < 0.640) {
          var act2In = easeOutCubic(seg(p, 0.302, 0.326));
          var act2Out = 1 - easeInOutCubic(seg(p, 0.620, 0.639));
          var act2A = act2In * act2Out;

          // Top concise banner
          drawM(ctx, '三步保守上界放大（$a = 0.40,\\ b = 0.30,\\ \\rho = 0.05$）', 390, 32, {
            size: 13.6, color: C.text, align: 'center', alpha: act2A, weight: 'bold'
          });

          // --- Left half (x = 42..354): 3-4-5 triangle + physical unfolding ---
          if (act2A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A;

            // Compact 3-4-5 reference triangle in upper-left (scale 340 px/unit: a=136, b=102, hyp=170)
            var tCx = 104;
            var tCy = 194;
            var tAx = tCx + 136; // 240
            var tAy = tCy;       // 194
            var tBx = tCx;       // 104
            var tBy = tCy - 102; // 92

            ctx.fillStyle = 'rgba(245,158,11,0.06)';
            ctx.beginPath();
            ctx.moveTo(tCx, tCy);
            ctx.lineTo(tAx, tAy);
            ctx.lineTo(tBx, tBy);
            ctx.closePath();
            ctx.fill();

            drawRightAngleMark(ctx, tCx, tCy, 1, 0, 0, -1, 11, C.axis);
            drawGlowingSegment(ctx, tCx, tCy, tAx, tAy, C.emerald, 'rgba(52,211,153,0.18)', 2.8, 1);
            drawGlowingSegment(ctx, tCx, tCy, tBx, tBy, C.cyan, 'rgba(34,211,238,0.18)', 2.8, 1);
            drawGlowingSegment(ctx, tBx, tBy, tAx, tAy, C.amber, 'rgba(245,158,11,0.24)', 3.0, 1);

            drawM(ctx, '$a=0.40$', (tCx + tAx) * 0.5, tCy + 18, {
              size: 11.4, color: C.emeraldBright, align: 'center'
            });
            drawM(ctx, '$b=0.30$', tCx - 10, (tCy + tBy) * 0.5, {
              size: 11.4, color: C.cyanBright, align: 'right'
            });
            drawM(ctx, '$0.50$', (tBx + tAx) * 0.5 + 14, (tBy + tAy) * 0.5 - 12, {
              size: 11.8, color: C.amberBright, align: 'left', weight: 'bold'
            });

            // Physical 1:1 unfolding from the 3-4-5 triangle above (exact same 340 px/unit scale)
            // a = 136px, b = 102px, hyp = 170px, a + b = 238px
            var unfoldT = easeInOutCubic(seg(p, 0.340, 0.445));
            var rodX0 = 58;
            var hypW = 170;  // 0.50 * 340
            var legAW = 136; // 0.40 * 340
            var legBW = 102; // 0.30 * 340

            var rod1Y = 268;
            var rod2Y = 330;

            // Top rod: AMBER hypotenuse detaches from triangle (tBx,tBy)->(tAx,tAy) to horizontal at rod1Y
            var hX1 = lerp(tBx, rodX0, unfoldT);
            var hY1 = lerp(tBy, rod1Y, unfoldT);
            var hX2 = lerp(tAx, rodX0 + hypW, unfoldT);
            var hY2 = lerp(tAy, rod1Y, unfoldT);
            drawGlowingSegment(ctx, hX1, hY1, hX2, hY2, C.amber, 'rgba(245,158,11,0.26)', 5.4, 1);

            // Bottom rod: EMERALD leg a detaches from (tCx,tCy)->(tAx,tAy) to horizontal at rod2Y
            var aX1 = lerp(tCx, rodX0, unfoldT);
            var aY1 = lerp(tCy, rod2Y, unfoldT);
            var aX2 = lerp(tAx, rodX0 + legAW, unfoldT);
            var aY2 = lerp(tAy, rod2Y, unfoldT);
            drawGlowingSegment(ctx, aX1, aY1, aX2, aY2, C.emerald, 'rgba(52,211,153,0.22)', 5.4, 1);

            // CYAN leg b detaches from (tCx,tCy)->(tBx,tBy) and rotates 90 deg clockwise onto end of leg a
            var bMidX = lerp(tCx, rodX0 + legAW + legBW * 0.5, unfoldT);
            var bMidY = lerp((tCy + tBy) * 0.5, rod2Y, unfoldT);
            var bAng = lerp(-Math.PI * 0.5, 0, unfoldT);
            var bDx = Math.cos(bAng) * (legBW * 0.5);
            var bDy = Math.sin(bAng) * (legBW * 0.5);
            drawGlowingSegment(ctx, bMidX - bDx, bMidY - bDy, bMidX + bDx, bMidY + bDy, C.cyan, 'rgba(34,211,238,0.24)', 5.4, 1);

            // Rod labels + vertical dashed comparison line appear cleanly once rods settle
            if (unfoldT > 0.72) {
              var cmpA = easeOutCubic(clamp01((unfoldT - 0.72) / 0.28));
              ctx.save();
              ctx.globalAlpha *= cmpA;

              drawM(ctx, '斜边 $\\sqrt{a^2+b^2}$', rodX0, rod1Y - 20, {
                size: 11.6, color: C.amberBright, align: 'left'
              });
              drawM(ctx, '$0.50$', rodX0 + hypW + 10, rod1Y, {
                size: 12.2, color: C.amberBright, align: 'left', weight: 'bold'
              });

              drawM(ctx, '两直角边之和 $a + b$', rodX0, rod2Y - 20, {
                size: 11.6, color: C.text, align: 'left'
              });
              drawGlowDot(ctx, rodX0 + legAW, rod2Y, 3.0, C.text, 0.35);
              drawM(ctx, '$0.70$', rodX0 + legAW + legBW + 10, rod2Y, {
                size: 12.2, color: C.cyanBright, align: 'left', weight: 'bold'
              });

              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(247,183,49,0.55)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(rodX0 + hypW, rod1Y + 8);
              ctx.lineTo(rodX0 + hypW, rod2Y + 8);
              ctx.stroke();
              setDashSafe(ctx, []);

              drawM(ctx, '$\\sqrt{a^2 + b^2} \\le a + b$（$0.50 \\le 0.70$）', 194, 380, {
                size: 12.8, color: C.goldBright, align: 'center', weight: 'bold'
              });
              ctx.restore();
            }

            ctx.restore();
          }

          // --- Right half (x = 388..754): 3 synchronized rising bars + step formulas ---
          if (act2A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A;

            var yBase = 212;
            var barScale = 3650; // 0.032 -> 116.8 px (top y = 95.2)
            var barW = 42;

            // Baseline for the 3 comparison bars
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(400, yBase);
            ctx.lineTo(744, yBase);
            ctx.stroke();

            var bars = [
              { x: 454, val: 0.02375, valStr: '$0.02375$', tag: '① 耦合斜边', col: C.amber, bright: C.amberBright, p0: 0.315, p1: 0.375 },
              { x: 568, val: 0.03125, valStr: '$0.03125$', tag: '② 三角拆耦', col: C.violet, bright: C.violetBright, p0: 0.420, p1: 0.480 },
              { x: 682, val: 0.03200, valStr: '$0.03200$', tag: '③ 统一折扣', col: C.gold, bright: C.goldBright, p0: 0.515, p1: 0.575 }
            ];

            for (var bi = 0; bi < bars.length; bi++) {
              var b = bars[bi];
              var bProg = easeOutCubic(seg(p, b.p0, b.p1));
              if (bProg <= 0.005) continue;

              var bh = b.val * barScale * bProg;
              var bx = b.x - barW * 0.5;
              var by = yBase - bh;

              // Sleek vertical bar with subtle top accent
              var bGrad = ctx.createLinearGradient(0, by, 0, yBase);
              bGrad.addColorStop(0, b.col);
              bGrad.addColorStop(1, 'rgba(6,9,16,0.22)');
              ctx.fillStyle = bGrad;
              ctx.fillRect(bx, by, barW, bh);

              ctx.strokeStyle = b.bright;
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(bx, by);
              ctx.lineTo(bx + barW, by);
              ctx.stroke();

              drawM(ctx, b.valStr, b.x, by - 14, {
                size: 12.2, color: b.bright, align: 'center', alpha: bProg, weight: 'bold'
              });
              drawM(ctx, b.tag, b.x, yBase + 16, {
                size: 11.4, color: b.bright, align: 'center', alpha: bProg
              });
            }

            // Monotonic <= connectors between bars
            var le1A = easeOutCubic(seg(p, 0.455, 0.490));
            if (le1A > 0.01) {
              drawM(ctx, '$\\le$', 511, 138, {
                size: 15.0, color: C.text, align: 'center', alpha: le1A, weight: 'bold'
              });
            }
            var le2A = easeOutCubic(seg(p, 0.545, 0.580));
            if (le2A > 0.01) {
              drawM(ctx, '$\\le$', 625, 114, {
                size: 15.0, color: C.goldBright, align: 'center', alpha: le2A, weight: 'bold'
              });
            }

            // 3 exact step equations below the bars (left-aligned at x = 392)
            var s1A = easeOutCubic(seg(p, 0.320, 0.375));
            if (s1A > 0.01) {
              drawM(ctx, '① $\\rho[0.25\\,a + 0.75\\sqrt{a^2+b^2}] = 0.02375$', 392, 266, {
                size: 12.2, color: C.amberBright, align: 'left', alpha: s1A
              });
              drawM(ctx, '含四维耦合斜边', 408, 286, {
                size: 10.8, color: C.muted, align: 'left', alpha: s1A
              });
            }

            var s2A = easeOutCubic(seg(p, 0.425, 0.480));
            if (s2A > 0.01) {
              drawM(ctx, '② $\\le \\rho(a + 0.75\\,b) = 0.03125$', 392, 318, {
                size: 12.2, color: C.violetBright, align: 'left', alpha: s2A
              });
              drawM(ctx, '三角不等式拆耦', 408, 338, {
                size: 10.8, color: C.muted, align: 'left', alpha: s2A
              });
            }

            var s3A = easeOutCubic(seg(p, 0.520, 0.575));
            if (s3A > 0.01) {
              drawM(ctx, '③ $\\le \\rho(\\|x_t\\|_2 + 0.80\\,\\|x_{t+1}\\|_2) = 0.03200$', 392, 370, {
                size: 12.4, color: C.goldBright, align: 'left', alpha: s3A, weight: 'bold'
              });
              drawM(ctx, '与 $\\beta_{\\text{cost2}} = 0.80$ 统一，保守上界', 408, 392, {
                size: 11.0, color: C.goldBright, align: 'left', alpha: s3A
              });
            }

            // Crisp impact flash on final GOLD bar lock
            var lockFlash = seg(p, 0.568, 0.596);
            if (lockFlash > 0.01 && lockFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, 682, yBase - 0.032 * barScale, 28, lockFlash, {
                color: C.gold, sparks: 8
              });
            }

            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 3 (p = 0.640..1.000): Why Decouple? Kink Protection + s65 Handoff
        // =====================================================================
        if (p >= 0.640) {
          var act3In = easeOutCubic(seg(p, 0.642, 0.672));
          // Non-handoff Act 3 elements retire cleanly at p = 0.914..0.938
          var uiOut = 1 - easeInOutCubic(seg(p, 0.914, 0.938));
          var act3UI = act3In * uiOut;

          // Noise g = 0.018 sweeps in during 0.755..0.835, holds through 0.915, drops to 0 for s65 handoff
          var gNoiseIn = easeInOutCubic(seg(p, 0.755, 0.835));
          var gNoiseBack = 1 - easeInOutCubic(seg(p, 0.920, 0.946));
          var gCur = G_NOISE * gNoiseIn * gNoiseBack;

          // Top header (retires cleanly before handoff)
          if (act3UI > 0.01) {
            drawM(ctx, '固定次期影子 $b = \\|x_{t+1}\\|_2 = 0.30$，对比当期 $x_t$ 在原点 $0$ 处的形状', 390, 32, {
              size: 13.0, color: C.text, align: 'center', alpha: act3UI, weight: 'bold'
            });
          }

          // -------------------------------------------------------------------
          // LEFT PLOT (x = 46..356): Coupled Smooth Hyperbola 0.05*sqrt(x_t^2 + 0.30^2)
          // -------------------------------------------------------------------
          if (act3UI > 0.01) {
            var oxL = 200;
            var oyL = 326;
            var sxL = 230;
            var syL = 4800;
            var xMinL = -0.60;
            var xMaxL = 0.60;
            var topL = 92;
            var botL = 342;

            ctx.save();
            ctx.globalAlpha = act3UI;

            // Title above left plot
            drawM(ctx, '耦合项 $0.05\\sqrt{x_t^2 + 0.30^2}$', oxL, 66, {
              size: 13.0, color: C.blueBright, align: 'center', weight: 'bold'
            });

            // Axes
            drawArrow(ctx, oxL + xMinL * sxL - 6, oyL, oxL + xMaxL * sxL + 14, oyL, C.axis, 1.2, 6);
            drawArrow(ctx, oxL, oyL + 8, oxL, topL + 4, C.axis, 1.2, 6);
            drawM(ctx, '$x_t$', oxL + xMaxL * sxL + 18, oyL, {
              size: 11.4, color: C.muted, align: 'left'
            });
            drawM(ctx, '$0$', oxL, oyL + 14, {
              size: 10.6, color: C.muted, align: 'center'
            });

            // Clipped BLUE hyperbola curve
            ctx.save();
            ctx.beginPath();
            ctx.rect(oxL + xMinL * sxL, topL, (xMaxL - xMinL) * sxL, botL - topL);
            ctx.clip();

            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            var stepsL = 96;
            for (var li = 0; li <= stepsL; li++) {
              var lx = lerp(xMinL, xMaxL, li / stepsL);
              var lpx = oxL + lx * sxL;
              var lpy = oyL - fCoupled(lx, gCur) * syL;
              if (li === 0) ctx.moveTo(lpx, lpy);
              else ctx.lineTo(lpx, lpy);
            }
            ctx.stroke();
            ctx.restore();

            // Minimum dot + strictly horizontal tangent line riding along hyperbola bottom
            var xmL = xMinCoupled(gCur);
            var ymL = fCoupled(xmL, gCur);
            var pmxL = oxL + xmL * sxL;
            var pmyL = oyL - ymL * syL;

            // Vertical dashed drop line once drifted
            if (Math.abs(xmL) > 0.008) {
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(96,165,250,0.65)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(pmxL, oyL);
              ctx.lineTo(pmxL, pmyL);
              ctx.stroke();
              setDashSafe(ctx, []);
              if (oxL - pmxL > 8) {
                drawArrow(ctx, oxL - 3, oyL - 8, pmxL + 3, oyL - 8, C.orange, 1.5, 5.5);
              }
            }

            // Horizontal tangent line at minimum
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(pmxL - 44, pmyL);
            ctx.lineTo(pmxL + 44, pmyL);
            ctx.stroke();

            drawGlowDot(ctx, pmxL, pmyL, 5.0, C.blue, 0.48);

            // Phase 3a caption vs Phase 3b drift caption (disjoint fade, zero overlap)
            var cap3aA = easeOutCubic(seg(p, 0.665, 0.700)) * (1 - easeInOutCubic(seg(p, 0.748, 0.768)));
            if (cap3aA > 0.01) {
              drawM(ctx, '斜率 $= 0$，尖点被次期磨平', oxL, 366, {
                size: 12.0, color: C.blueBright, align: 'center', alpha: cap3aA
              });
            }
            var cap3bA = easeOutCubic(seg(p, 0.785, 0.820));
            if (cap3bA > 0.01) {
              drawM(ctx, '$x_t^* = -0.12 \\neq 0$：锁零失效！', oxL, 366, {
                size: 12.2, color: C.blueBright, align: 'center', alpha: cap3bA, weight: 'bold'
              });
            }

            ctx.restore();
          }

          // -------------------------------------------------------------------
          // RIGHT PLOT -> OUTGOING 0px HANDOFF INTO s65 (p = 0.920..1.000)
          // Right V drops constant offset 0.80*0.30*0.05 = 0.012 and glides/scales
          // to exact s65 opening frame: vertex (330, 300), SX=260, SY=5000, y=0.05|x|
          // -------------------------------------------------------------------
          var handT = easeInOutCubic(seg(p, 0.926, 0.990));
          var cOffDrop = 1 - easeInOutCubic(seg(p, 0.924, 0.966));
          var cOff = RHO * 0.80 * B_VAL * cOffDrop; // 0.012 -> 0

          var curOx = lerp(576, S65_OX, handT);
          var curOy = lerp(326, S65_OY, handT);
          var curSx = lerp(230, S65_SX, handT);
          var curSy = lerp(4800, S65_SY, handT);
          var curXMin = lerp(-0.60, -1.00, handT);
          var curXMax = 0.60;
          var clipTop = lerp(92, 24, handT);
          var clipBot = lerp(342, 418, handT);

          // Axes for right plot (glide smoothly into (330, 300) for s65 handoff)
          ctx.save();
          ctx.globalAlpha = act3In;
          var axLeft = curOx + curXMin * curSx - 6;
          var axRight = curOx + curXMax * curSx + 16;
          var axTop = lerp(96, 38, handT);
          var axBot = lerp(334, 410, handT);
          drawArrow(ctx, axLeft, curOy, axRight, curOy, C.axis, 1.25, 6.2);
          drawArrow(ctx, curOx, axBot, curOx, axTop, C.axis, 1.25, 6.2);

          if (act3UI > 0.01) {
            drawM(ctx, '$x_t$', axRight + 5, curOy, {
              size: 11.4, color: C.muted, align: 'left', alpha: act3UI
            });
            drawM(ctx, '$0$', curOx, curOy + 14, {
              size: 10.6, color: C.muted, align: 'center', alpha: act3UI
            });
            drawM(ctx, '拆耦项 $0.05(|x_t| + 0.80 \\times 0.30)$', 576, 66, {
              size: 13.0, color: C.goldBright, align: 'center', alpha: act3UI, weight: 'bold'
            });
          }

          // Exact 2-segment GOLD V-shape (razor-sharp kink, matches s65 lw=2.6 & #f7b731 at handT=1)
          ctx.save();
          ctx.beginPath();
          ctx.rect(curOx + curXMin * curSx - 2, clipTop, (curXMax - curXMin) * curSx + 4, clipBot - clipTop);
          ctx.clip();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = lerp(2.8, 2.6, handT);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'miter';
          ctx.beginPath();
          ctx.moveTo(curOx + curXMin * curSx, curOy - fDecoupled(curXMin, gCur, cOff) * curSy);
          ctx.lineTo(curOx, curOy - fDecoupled(0, gCur, cOff) * curSy);
          ctx.lineTo(curOx + curXMax * curSx, curOy - fDecoupled(curXMax, gCur, cOff) * curSy);
          ctx.stroke();
          ctx.restore();

          // Locked GOLD dot at x_t = 0 (fades smoothly during handoff so s65 opens pure V)
          if (act3UI > 0.01) {
            var kinkPy = curOy - fDecoupled(0, gCur, cOff) * curSy;
            ctx.save();
            ctx.globalAlpha = act3UI;
            drawGlowDot(ctx, curOx, kinkPy, 5.2, C.gold, 0.50);

            // Subtle lock flash when noise reaches full g = 0.018 and x_t* stays locked at 0
            var kFlash = seg(p, 0.825, 0.858);
            if (kFlash > 0.01 && kFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, curOx, kinkPy, 26, kFlash, { color: C.gold, sparks: 8 });
            }

            // Phase 3a caption vs Phase 3b lock caption (disjoint, zero overlap)
            var rCap3aA = easeOutCubic(seg(p, 0.665, 0.700)) * (1 - easeInOutCubic(seg(p, 0.748, 0.768)));
            if (rCap3aA > 0.01) {
              drawM(ctx, '左右斜率 $\\pm 0.05$，尖点完整保留', 576, 366, {
                size: 12.0, color: C.goldBright, align: 'center', alpha: rCap3aA
              });
            }
            var rCap3bA = easeOutCubic(seg(p, 0.785, 0.820));
            if (rCap3bA > 0.01) {
              drawM(ctx, '$x_t^* = 0$：独立锁零 + 两只独立 3D 圆锥', 576, 366, {
                size: 12.0, color: C.goldBright, align: 'center', alpha: rCap3bA, weight: 'bold'
              });
            }

            // Bottom centered ORANGE noise indicator during Phase 3b
            var noiseLblA = easeOutCubic(seg(p, 0.756, 0.790));
            if (noiseLblA > 0.01) {
              drawM(ctx, '加入弱尾部噪声 $g = 0.018$', 390, 404, {
                size: 12.4, color: C.orangeBright, align: 'center', alpha: noiseLblA, weight: 'bold'
              });
            }

            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
