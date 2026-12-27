/**
 * Scene 5b (#w-sec33-05b-two-period-dro): 推广到两期目标：四维正交直和、纯连不等式链与原点尖点保护
 * Section 3.3 Unified Master Script (Wave R22c Rebuild) — 3-Act, 28.0s 3Blue1Brown Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar, ZERO histograms.
 *
 * 本幕唯一使命：从 R^4 = R^2_t ⊥ R^2_{t+1} 的正交直和本质出发推导四维范数 sqrt(a^2+b^2)，
 * 用纯连不等式变换链（0.02375 <= 0.03125 <= 0.03200）拆耦为 rho(||x_t||_2 + 0.80||x_{t+1}||_2)，
 * 并展示拆耦为何对保住当期 x_t = 0 的原点尖点锁零门控至关重要。
 *
 * Act 1 (p = 0.000..0.380, 10.64s): 四维欧氏范数 ||(x_t, x_{t+1})||_2 = sqrt(a^2+b^2) 的正交直和本质
 *   - 0.000..0.052: Exact 0px incoming handoff from s64 (CVaR^{\hat{P}} + \rho\|x_k\|_2 at (390, 56), size 15.5).
 *   - Phase 1A (0.055..0.170): Two concrete 2D position planes R^2_t (x_t = (-0.32, +0.24), a = 0.40)
 *     and R^2_{t+1} (x_{t+1} = (-0.24, +0.18), b = 0.30), showing disjoint coordinates & zero inner product.
 *   - Phase 1B (0.170..0.285): 3D perspective orthogonal direct sum R^2_t ⊥ R^2_{t+1} — two perpendicular
 *     2D glass sheets meeting at 90 deg, spawning the AMBER 4D resultant vector (x_t, x_{t+1}).
 *   - Phase 1C (0.285..0.380): Grouped squares under radical (physical color-coded underbraces a^2, b^2)
 *     and in-place orthogonal cross-section comparison (diagonal 0.50 <= polyline 0.70).
 *
 * Act 2 (p = 0.380..0.680, 8.40s): 纯连不等式动画推导（零柱状图，3B1B TransformMatchingTex 风格）
 *   - Line 0 -> ① <= 0.25a + 0.75 sqrt(a^2+b^2) -> ② <= 0.25a + 0.75(a+b) = 1.00a + 0.75b
 *     -> ③ <= ||x_t||_2 + 0.80 ||x_{t+1}||_2 (GOLD flash) + pure numeric check 0.02375 <= 0.03125 <= 0.03200.
 *
 * Act 3 (p = 0.680..1.000, 8.96s): 为什么要拆耦？保住当期 x_t = 0 的尖点锁零门控 + s65 0px 交接
 *   - 0.680..0.920: Coupled BLUE hyperbola drifts to -0.12 under +0.018 x_t vs decoupled GOLD V stays at 0.
 *   - 0.926..0.990: Exact 0px outgoing handoff into s65 (vertex (330, 300), SX=260, SY=5000, y=0.05|x|).
 *
 * Registers: window.SCENE_STUDIO['w-sec33-05b-two-period-dro']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 28.0;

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
    slate: '#cbd5e1',
    muted: '#94a3b8'
  };

  var RHO = 0.05;
  var B_VAL = 0.30;
  var G_NOISE = 0.018;

  // Outgoing handoff target (exact match with s65_w-sec33-06-kink-vs-parabola.js opening frame)
  var S65_OX = 330;
  var S65_OY = 300;
  var S65_SX = 260;
  var S65_SY = 5000;

  var SUBTITLES = [
    { p0: 0.00, p1: 0.17, text: '当期仓位 $x_t$ 长 $a=0.40$，次期影子仓位 $x_{t+1}$ 长 $b=0.30$。把它们补零拼成四维向量 $(x_t, 0)$ 和 $(0, x_{t+1})$，两者分占不同坐标轴，内积自然为零。' },
    { p0: 0.17, p1: 0.285, text: '因为前两维和后两维互不重叠，当期与次期两个二维平面在原点成 $90^\\circ$ 正交，拼出的四维合向量正好是直角三角形的斜边。' },
    { p0: 0.285, p1: 0.38, text: '把四个分量的平方按当期、次期分组，就得到四维长度 $\\sqrt{a^2+b^2}=0.50$；在正交截面里，斜边直连显然不超过两段折线之和 $a+b=0.70$。' },
    { p0: 0.38, p1: 0.50, text: '现在把两期风险写出来：目标是前五天与未来十天尾部风险的加权组合 $0.25\\,\\text{CVaR}_5 + 0.75\\,\\text{CVaR}_{10}$。对这两项分别取最坏，就先得到含四维斜边的上界 $\\rho(0.25a + 0.75\\sqrt{a^2+b^2})$。' },
    { p0: 0.50, p1: 0.585, text: '接着用 $\\sqrt{a^2+b^2} \\le a+b$ 把根号里的跨期耦合拆开，合并同类项后，$0.25a + 0.75(a+b)$ 恰好整理成干净的 $a + 0.75b$。' },
    { p0: 0.585, p1: 0.68, text: '为了和次期成本折扣对齐，再把次期系数从 $0.75$ 保守上调到 $0.80$，得到两期分离的鲁棒惩罚 $\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$；代入数值验算，$0.02375 \\le 0.03125 \\le 0.03200$，全程是严格的保守上界。' },
    { p0: 0.68, p1: 0.79, text: '为什么非要把两期拆开不可？把次期长度固定在 $b=0.30$ 来看，如果保留耦合项 $\\sqrt{x_t^2+0.30^2}$，它在 $x_t=0$ 处的曲线底部被次期拉平了，切线完全水平。' },
    { p0: 0.79, p1: 0.92, text: '一旦市场叠加一点微小的线性风险倾斜，左边平缓的耦合曲线立刻把最优点拖偏到 $-0.12$，破坏空仓定力；而右边拆耦后的折线依然稳稳锁在 $x_t^* = 0$。' },
    { p0: 0.92, p1: 1.01, text: '略去不影响最优排序的次期常数后，当期惩罚还原为纯粹的 V 形折线 $\\rho|x|$。接下来我们在一维坐标中对比说明，为何原点处的非光滑尖点能够锁定零仓位。' }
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen, glowColor) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 7.5, len * 0.44);
    var hw = hl * 0.45;

    ctx.save();
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
    }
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

  function drawHairline(ctx, x1, x2, y, alpha) {
    ctx.save();
    var grad = ctx.createLinearGradient(x1, y, x2, y);
    grad.addColorStop(0, 'rgba(148,163,184,0)');
    grad.addColorStop(0.16, 'rgba(148,163,184,' + (alpha !== undefined ? alpha : 0.26) + ')');
    grad.addColorStop(0.84, 'rgba(148,163,184,' + (alpha !== undefined ? alpha : 0.26) + ')');
    grad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  // Physical Canvas curly underbrace for visual square grouping
  function drawUnderbrace(ctx, x1, x2, y, depth, color) {
    var mid = (x1 + x2) * 0.5;
    var d = depth || 8;
    var r = Math.min(6, (x2 - x1) * 0.2);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.quadraticCurveTo(x1, y + d * 0.55, x1 + r, y + d * 0.55);
    ctx.lineTo(mid - r, y + d * 0.55);
    ctx.quadraticCurveTo(mid, y + d * 0.55, mid, y + d);
    ctx.quadraticCurveTo(mid, y + d * 0.55, mid + r, y + d * 0.55);
    ctx.lineTo(x2 - r, y + d * 0.55);
    ctx.quadraticCurveTo(x2, y + d * 0.55, x2, y);
    ctx.stroke();
    ctx.restore();
  }

  // Exact incoming handoff formula from s64: CVaR^{\hat{P}} + \rho\|x_k\|_2 centered at (390, 56), size 15.5
  function drawIncomingHandoffFormula(ctx, cx, cy, alpha) {
    if (alpha <= 0.01) return;
    var sz = 15.5;
    var leftExpr = '$\\text{CVaR}^{\\hat{P}}\\ $';
    var rightExpr = '$+\\ \\rho\\|x_k\\|_2$';
    var wL = measureExprW(ctx, leftExpr, sz, 'normal');
    var wR = measureExprW(ctx, rightExpr, sz, 'bold');
    var x0 = cx - (wL + wR) * 0.5;
    drawM(ctx, leftExpr, x0, cy, {
      size: sz, color: C.text, align: 'left', alpha: alpha
    });
    drawM(ctx, rightExpr, x0 + wL, cy, {
      size: sz, color: C.goldBright, align: 'left', alpha: alpha, weight: 'bold'
    });
  }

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

  // Draw a real 2D coordinate plane with concrete vector + dashed projections (Phase 1A)
  function draw2DPlane(ctx, cx, cy, vecX, vecY, col, bright, tintRgba, planeLbl, axXLbl, axYLbl, vecLbl, lenLbl, prog) {
    var scale = 250; // 0.40 -> 100px, 0.30 -> 75px
    var tipX = cx + vecX * scale * prog;
    var tipY = cy - vecY * scale * prog;

    // Subtle Quadrant II tint
    ctx.fillStyle = tintRgba;
    ctx.fillRect(cx - 108, cy - 92, 108, 92);

    // Axes
    drawArrow(ctx, cx - 114, cy, cx + 68, cy, C.axis, 1.15, 6);
    drawArrow(ctx, cx, cy + 48, cx, cy - 98, C.axis, 1.15, 6);

    drawM(ctx, planeLbl, cx - 110, cy - 112, {
      size: 12.2, color: bright, align: 'left', weight: 'bold'
    });
    drawM(ctx, axXLbl, cx + 74, cy, {
      size: 10.6, color: C.muted, align: 'left'
    });
    drawM(ctx, axYLbl, cx, cy - 110, {
      size: 10.6, color: C.muted, align: 'center'
    });

    if (prog > 0.04) {
      // Dashed coordinate projections onto both axes
      ctx.save();
      ctx.strokeStyle = bright;
      ctx.globalAlpha *= 0.45;
      ctx.lineWidth = 1.1;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX, cy);
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(cx, tipY);
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();

      // Main 2D position arrow
      drawArrow(ctx, cx, cy, tipX, tipY, col, 2.6, 8.5, col);
      drawGlowDot(ctx, tipX, tipY, 3.6, bright, 0.55);

      if (prog > 0.65) {
        var lblA = easeOutCubic(seg(prog, 0.65, 1.0));
        drawM(ctx, '$' + vecX.toFixed(2) + '$', tipX, cy + 16, {
          size: 10.4, color: bright, align: 'center', alpha: lblA
        });
        drawM(ctx, '$+' + vecY.toFixed(2) + '$', cx + 10, tipY, {
          size: 10.4, color: bright, align: 'left', alpha: lblA
        });
        drawM(ctx, vecLbl, tipX - 6, tipY - 18, {
          size: 11.4, color: bright, align: 'left', weight: 'bold', alpha: lblA
        });
        drawM(ctx, lenLbl, cx - 14, cy + 78, {
          size: 11.8, color: bright, align: 'center', weight: 'bold', alpha: lblA
        });
      }
    }
  }

  // Draw a 3D perspective parallelogram sheet with internal 2D gridlines
  function drawPerspectiveSheet(ctx, ox, oy, u1x, u1y, u2x, u2y, aMin, aMax, bMin, bMax, fillRgba, strokeRgba, gridRgba) {
    function pt(s, t) {
      return { x: ox + s * u1x + t * u2x, y: oy + s * u1y + t * u2y };
    }
    var p00 = pt(aMin, bMin);
    var p10 = pt(aMax, bMin);
    var p11 = pt(aMax, bMax);
    var p01 = pt(aMin, bMax);

    ctx.save();
    ctx.fillStyle = fillRgba;
    ctx.beginPath();
    ctx.moveTo(p00.x, p00.y);
    ctx.lineTo(p10.x, p10.y);
    ctx.lineTo(p11.x, p11.y);
    ctx.lineTo(p01.x, p01.y);
    ctx.closePath();
    ctx.fill();

    // Subtle internal 2D gridlines proving it is a 2D subspace plane
    ctx.strokeStyle = gridRgba;
    ctx.lineWidth = 0.85;
    for (var gi = 1; gi < 4; gi++) {
      var gs = lerp(aMin, aMax, gi / 4);
      var ga = pt(gs, bMin);
      var gb = pt(gs, bMax);
      ctx.beginPath();
      ctx.moveTo(ga.x, ga.y);
      ctx.lineTo(gb.x, gb.y);
      ctx.stroke();
    }
    for (var gj = 1; gj < 3; gj++) {
      var gt = lerp(bMin, bMax, gj / 3);
      var gc = pt(aMin, gt);
      var gd = pt(aMax, gt);
      ctx.beginPath();
      ctx.moveTo(gc.x, gc.y);
      ctx.lineTo(gd.x, gd.y);
      ctx.stroke();
    }

    ctx.strokeStyle = strokeRgba;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(p00.x, p00.y);
    ctx.lineTo(p10.x, p10.y);
    ctx.lineTo(p11.x, p11.y);
    ctx.lineTo(p01.x, p01.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Coupled 1D slice: g*x + rho * sqrt(x^2 + b^2)
  function fCoupled(x, g) {
    return g * x + RHO * Math.sqrt(x * x + B_VAL * B_VAL);
  }

  function xMinCoupled(g) {
    var r = g / RHO;
    return -B_VAL * r / Math.sqrt(1 - r * r);
  }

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
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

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

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.000..0.380, 10.64 s): 4D Orthogonal Direct Sum Essence
        // =====================================================================
        if (p < 0.380) {
          // 0.000..0.052: Exact 0px incoming handoff from s64 at (390, 56), size 15.5
          var inHandA = 1 - easeInOutCubic(seg(p, 0.048, 0.064));
          if (inHandA > 0.01) {
            drawIncomingHandoffFormula(ctx, 390, 56, inHandA);
          }

          // --- Phase 1A (p = 0.055..0.172): Two Concrete 2D Position Planes ---
          var p1aIn = easeOutCubic(seg(p, 0.062, 0.088));
          var p1aOut = 1 - easeInOutCubic(seg(p, 0.160, 0.174));
          var p1aA = p1aIn * p1aOut;
          if (p1aA > 0.01 && p < 0.175) {
            ctx.save();
            ctx.globalAlpha *= p1aA;

            drawM(ctx, '两期仓位各自生活在独立的二维平面，拼入 $\\mathbb{R}^4$ 后内积为零', 390, 28, {
              size: 13.0, color: C.text, align: 'center', weight: 'bold'
            });

            var vGrow = easeOutCubic(seg(p, 0.070, 0.118));
            draw2DPlane(
              ctx, 195, 206, -0.32, 0.24, C.emerald, C.emeraldBright, 'rgba(52,211,153,0.045)',
              '当期平面 $\\mathbb{R}^2_t$', '$x_{t,\\text{fut}}$', '$x_{t,\\text{put}}$',
              '$x_t=(-0.32,+0.24)$',
              '$a=\\|x_t\\|_2=\\sqrt{(-0.32)^2+0.24^2}=0.40$',
              vGrow
            );

            draw2DPlane(
              ctx, 575, 206, -0.24, 0.18, C.cyan, C.cyanBright, 'rgba(34,211,238,0.045)',
              '次期平面 $\\mathbb{R}^2_{t+1}$', '$x_{t+1,\\text{fut}}$', '$x_{t+1,\\text{put}}$',
              '$x_{t+1}=(-0.24,+0.18)$',
              '$b=\\|x_{t+1}\\|_2=\\sqrt{(-0.24)^2+0.18^2}=0.30$',
              vGrow
            );

            var dotIn = easeOutCubic(seg(p, 0.112, 0.142));
            if (dotIn > 0.01) {
              drawHairline(ctx, 84, 696, 330, 0.24 * dotIn);
              drawM(ctx, '四维拼接（零填充互不重叠坐标轴）：', 390, 354, {
                size: 11.4, color: C.muted, align: 'center', alpha: dotIn
              });
              drawM(ctx, '$(x_t, 0) = (-0.32, 0.24, 0, 0)\\; \\bot\\; (0, x_{t+1}) = (0, 0, -0.24, 0.18)$，内积 $= 0$', 390, 384, {
                size: 11.8, color: C.goldBright, align: 'center', weight: 'bold', alpha: dotIn
              });
            }

            ctx.restore();
          }

          // --- Phase 1B + 1C (p = 0.175..0.379): 3D Orthogonal Direct Sum + Grouped Squares ---
          var p1bcIn = easeOutCubic(seg(p, 0.178, 0.205));
          var p1bcOut = 1 - easeInOutCubic(seg(p, 0.364, 0.379));
          var p1bcA = p1bcIn * p1bcOut;
          if (p1bcA > 0.01 && p >= 0.175) {
            ctx.save();
            ctx.globalAlpha *= p1bcA;

            // Phase-synced top banner (clean swap at 0.282..0.288)
            var h1bA = 1 - easeInOutCubic(seg(p, 0.276, 0.285));
            if (h1bA > 0.01) {
              drawM(ctx, '正交直和 $\\mathbb{R}^4 = \\mathbb{R}^2_t \\bot \\mathbb{R}^2_{t+1}$：两个二维子空间在原点成 $90°$ 正交', 390, 28, {
                size: 12.8, color: C.text, align: 'center', weight: 'bold', alpha: h1bA
              });
            }
            var h1cA = easeOutCubic(seg(p, 0.288, 0.304));
            if (h1cA > 0.01) {
              drawM(ctx, '四维欧氏范数本质：平方按子空间分组，正交截面内直接比长度', 390, 28, {
                size: 12.8, color: C.text, align: 'center', weight: 'bold', alpha: h1cA
              });
            }

            // Left 3D Orthogonal Direct-Sum Stage: Origin O = (176, 266)
            // Horizontal EMERALD 2D sheet R^2_t + Vertical CYAN 2D sheet R^2_{t+1} perpendicular at O
            var Ox = 176;
            var Oy = 266;
            var lenA = 152; // a = 0.40 * 380
            var lenB = 114; // b = 0.30 * 380
            var depthX = -56;
            var depthY = 34;

            var sheetT = easeOutCubic(seg(p, 0.180, 0.228));
            var resT = easeOutCubic(seg(p, 0.224, 0.268));

            // 1. Horizontal EMERALD 2D glass sheet (R^2_t)
            drawPerspectiveSheet(
              ctx, Ox, Oy,
              lenA, 0, depthX, depthY,
              -0.25, 1.24, -0.82, 0.88,
              'rgba(52,211,153,0.075)', 'rgba(52,211,153,0.44)', 'rgba(52,211,153,0.14)'
            );

            // 2. Vertical CYAN 2D glass sheet (R^2_{t+1}) rising at 90 deg from horizontal sheet
            drawPerspectiveSheet(
              ctx, Ox, Oy,
              0, -lenB, depthX, depthY,
              -0.18, 1.32, -0.82, 0.88,
              'rgba(34,211,238,0.08)', 'rgba(34,211,238,0.46)', 'rgba(34,211,238,0.14)'
            );

            // Shared 90-deg intersection crease along depth direction
            ctx.save();
            ctx.strokeStyle = 'rgba(247,183,49,0.52)';
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(Ox - depthX * 0.82, Oy - depthY * 0.82);
            ctx.lineTo(Ox + depthX * 0.88, Oy + depthY * 0.88);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();

            // Subspace plane labels
            drawM(ctx, '$\\mathbb{R}^2_t$', Ox + lenA * 1.18 + depthX * 0.72, Oy + depthY * 0.72 + 12, {
              size: 12.6, color: C.emeraldBright, align: 'center', weight: 'bold', alpha: sheetT
            });
            drawM(ctx, '$\\mathbb{R}^2_{t+1}$', Ox + depthX * 0.80 - 10, Oy - lenB * 1.22 + depthY * 0.80, {
              size: 12.6, color: C.cyanBright, align: 'right', weight: 'bold', alpha: sheetT
            });

            // 3. Orthogonal 2D cross-section spanned by (x_t, 0) & (0, x_{t+1})
            var PaX = Ox + lenA;
            var PaY = Oy;
            var PbX = Ox;
            var PbY = Oy - lenB;
            var PabX = PaX;
            var PabY = PbY;

            // Soft fill inside orthogonal cross-section triangle
            if (resT > 0.05) {
              ctx.fillStyle = 'rgba(245,158,11,' + (0.08 * resT).toFixed(3) + ')';
              ctx.beginPath();
              ctx.moveTo(Ox, Oy);
              ctx.lineTo(PaX, PaY);
              ctx.lineTo(PabX, PabY);
              ctx.closePath();
              ctx.fill();

              // Orthogonal rectangle projections completing (x_t,0) + (0,x_{t+1})
              ctx.save();
              ctx.strokeStyle = 'rgba(203,213,225,0.44)';
              ctx.lineWidth = 1.2;
              setDashSafe(ctx, [4, 3]);
              ctx.beginPath();
              ctx.moveTo(PaX, PaY);
              ctx.lineTo(PabX, PabY);
              ctx.lineTo(PbX, PbY);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();
            }

            // Explicit 90 deg right-angle mark at shared origin O
            drawRightAngleMark(ctx, Ox, Oy, 1, 0, 0, -1, 13, C.goldBright);

            // Component vectors lying inside their respective 2D sheets
            drawArrow(ctx, Ox, Oy, lerp(Ox, PaX, sheetT), PaY, C.emerald, 2.8, 8.5, C.emerald);
            drawArrow(ctx, Ox, Oy, PbX, lerp(Oy, PbY, sheetT), C.cyan, 2.8, 8.5, C.cyan);

            // Phase 1C In-Place Path Pulse: highlight orthogonal polyline O -> Pa -> Pab (0.70) vs diagonal (0.50)
            var cmpT = seg(p, 0.312, 0.372);
            if (cmpT > 0.01) {
              var pulseA = 0.55 + 0.45 * Math.sin(cmpT * Math.PI * 3);
              ctx.save();
              ctx.strokeStyle = C.cyanBright;
              ctx.lineWidth = 3.0;
              ctx.shadowColor = C.cyan;
              ctx.shadowBlur = 10;
              ctx.globalAlpha *= pulseA;
              ctx.beginPath();
              ctx.moveTo(PaX, PaY);
              ctx.lineTo(PabX, PabY);
              ctx.stroke();
              ctx.restore();

              // Traveling pulse dot along the 2-segment orthogonal polyline (length a+b = 0.70)
              var uPoly = (cmpT * 1.45) % 1.0;
              var fracA = lenA / (lenA + lenB);
              var pxDot = uPoly <= fracA ? lerp(Ox, PaX, uPoly / fracA) : PaX;
              var pyDot = uPoly <= fracA ? PaY : lerp(PaY, PabY, (uPoly - fracA) / (1 - fracA));
              drawGlowDot(ctx, pxDot, pyDot, 4.2, C.goldBright, 0.78);
            }

            // AMBER 4D resultant vector (x_t, x_{t+1}) = (x_t, 0) + (0, x_{t+1})
            if (resT > 0.02) {
              var curRx = lerp(Ox, PabX, resT);
              var curRy = lerp(Oy, PabY, resT);
              drawArrow(ctx, Ox, Oy, curRx, curRy, C.amberBright, 3.0, 9.0, C.amber);
              drawGlowDot(ctx, curRx, curRy, 3.8, C.amberBright, 0.65);
            }

            drawGlowDot(ctx, Ox, Oy, 3.5, C.text, 0.35);

            // Clean labels around 3D orthogonal diagram
            drawM(ctx, '$(x_t, 0)$，$a = 0.40$', (Ox + PaX) * 0.5, Oy + 20, {
              size: 11.2, color: C.emeraldBright, align: 'center', weight: 'bold', halo: true
            });
            drawM(ctx, '$(0, x_{t+1})$', Ox - 14, Oy - lenB * 0.64, {
              size: 11.0, color: C.cyanBright, align: 'right', weight: 'bold', halo: true
            });
            drawM(ctx, '$b = 0.30$', Ox - 14, Oy - lenB * 0.44, {
              size: 10.6, color: C.cyanBright, align: 'right', halo: true
            });
            if (resT > 0.6) {
              var rLblA = easeOutCubic(seg(resT, 0.6, 1.0));
              drawM(ctx, '$(x_t, x_{t+1})$', PabX + 6, PabY - 12, {
                size: 11.6, color: C.amberBright, align: 'left', weight: 'bold', alpha: rLblA, halo: true
              });
            }
            drawM(ctx, '$\\mathbb{R}^2_t \\bot \\mathbb{R}^2_{t+1}$', Ox - 36, Oy + 82, {
              size: 12.2, color: C.goldBright, align: 'center', weight: 'bold'
            });

            // Right Stage — Phase 1B geometric essence (0.185..0.282)
            var r1bA = easeOutCubic(seg(p, 0.192, 0.222)) * (1 - easeInOutCubic(seg(p, 0.272, 0.284)));
            if (r1bA > 0.01) {
              drawM(ctx, '为何必然出现精确直角？', 428, 128, {
                size: 13.4, color: C.text, align: 'left', weight: 'bold', alpha: r1bA
              });
              drawM(ctx, '当期 $x_t$ 落在前两维，次期 $x_{t+1}$ 落在后两维', 428, 166, {
                size: 11.8, color: C.slate, align: 'left', alpha: r1bA
              });
              drawM(ctx, '$(x_t, 0) \\cdot (0, x_{t+1}) = 0 \\;\\Rightarrow\\; \\mathbb{R}^2_t \\bot \\mathbb{R}^2_{t+1}$', 428, 206, {
                size: 12.6, color: C.goldBright, align: 'left', weight: 'bold', alpha: r1bA
              });
              drawM(ctx, '合向量 $(x_t, x_{t+1}) = (x_t, 0) + (0, x_{t+1})$', 428, 252, {
                size: 12.2, color: C.amberBright, align: 'left', alpha: r1bA
              });
              drawM(ctx, '直角来自子空间正交，而非凭空画线', 428, 288, {
                size: 11.8, color: C.muted, align: 'left', alpha: r1bA
              });
            }

            // Right Stage — Phase 1C grouped squares under radical + orthogonal comparison (0.286..0.378)
            var r1cA = easeOutCubic(seg(p, 0.288, 0.308));
            if (r1cA > 0.01) {
              var gx0 = 420;
              drawM(ctx, '四维欧氏范数（根号内按子空间分组）：', gx0, 102, {
                size: 12.0, color: C.slate, align: 'left', weight: 'bold', alpha: r1cA
              });

              // Full radical rendered in one math_canvas call, with physical color-coded underbraces
              var radSz = 12.0;
              var radExpr = '$\\|(x_t, x_{t+1})\\|_2 = \\sqrt{x_{t,\\text{fut}}^2 + x_{t,\\text{put}}^2 + x_{t+1,\\text{fut}}^2 + x_{t+1,\\text{put}}^2}$';
              drawM(ctx, radExpr, gx0, 142, {
                size: radSz, color: C.text, align: 'left', alpha: r1cA
              });

              // Measure horizontal span of the two quadratic pairs for exact physical underbraces
              var wBefore = measureExprW(ctx, '$\\|(x_t, x_{t+1})\\|_2 = \\sqrt{\\ $', radSz, 'normal');
              var wPair1 = measureExprW(ctx, '$x_{t,\\text{fut}}^2 + x_{t,\\text{put}}^2$', radSz, 'normal');
              var wPlus = measureExprW(ctx, '$ + $', radSz, 'normal');
              var wPair2 = measureExprW(ctx, '$x_{t+1,\\text{fut}}^2 + x_{t+1,\\text{put}}^2$', radSz, 'normal');

              var b1x1 = gx0 + wBefore;
              var b1x2 = b1x1 + wPair1;
              var b2x1 = b1x2 + wPlus;
              var b2x2 = Math.min(754, b2x1 + wPair2);

              ctx.save();
              ctx.globalAlpha *= r1cA;
              drawUnderbrace(ctx, b1x1, b1x2, 156, 9, C.emeraldBright);
              drawUnderbrace(ctx, b2x1, b2x2, 156, 9, C.cyanBright);
              ctx.restore();

              drawM(ctx, '$a^2 = 0.16$', (b1x1 + b1x2) * 0.5, 180, {
                size: 11.0, color: C.emeraldBright, align: 'center', weight: 'bold', alpha: r1cA
              });
              drawM(ctx, '$b^2 = 0.09$', (b2x1 + b2x2) * 0.5, 180, {
                size: 11.0, color: C.cyanBright, align: 'center', weight: 'bold', alpha: r1cA
              });

              drawM(ctx, '$= \\sqrt{a^2 + b^2} = \\sqrt{0.16 + 0.09} = 0.50$', gx0 + 18, 224, {
                size: 13.4, color: C.amberBright, align: 'left', weight: 'bold', alpha: r1cA
              });

              var cmpTxtA = easeOutCubic(seg(p, 0.314, 0.340));
              if (cmpTxtA > 0.01) {
                drawHairline(ctx, gx0, 748, 260, 0.24 * cmpTxtA);
                drawM(ctx, '在正交截面内比较直连斜边与两段折线：', gx0, 290, {
                  size: 11.8, color: C.slate, align: 'left', alpha: cmpTxtA
                });
                drawM(ctx, '$\\sqrt{a^2 + b^2} = 0.50 \\le 0.70 = a + b$', gx0, 326, {
                  size: 13.8, color: C.goldBright, align: 'left', weight: 'bold', alpha: cmpTxtA
                });
              }
            }

            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 2 (p = 0.380..0.680, 8.40 s): Pure Chained Inequality Derivation
        // ZERO histograms / ZERO bars — 3Blue1Brown TransformMatchingTex style
        // =====================================================================
        if (p >= 0.380 && p < 0.680) {
          var act2In = easeOutCubic(seg(p, 0.382, 0.402));
          var act2Out = 1 - easeInOutCubic(seg(p, 0.664, 0.679));
          var act2A = act2In * act2Out;

          if (act2A > 0.01) {
            ctx.save();
            ctx.globalAlpha *= act2A;

            drawM(ctx, '两期最坏目标的连续保守上界推导（纯连不等式链）', 390, 28, {
              size: 13.2, color: C.slate, align: 'center', weight: 'bold'
            });

            var xOp = 72;
            var xEq = 102;
            var xNote = 532;
            var szEq = 14.6;

            // --- Line 0 (y = 80, p = 0.385..0.440) ---
            var l0A = easeOutCubic(seg(p, 0.385, 0.415));
            if (l0A > 0.01) {
              drawM(ctx, '$\\sup_{Q \\in \\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})}\\,[\\,0.25\\,\\text{CVaR}_{5\\text{d}}^{Q} + 0.75\\,\\text{CVaR}_{10\\text{d}}^{Q}\\,]$', xEq, 80, {
                size: 15.0, color: C.text, align: 'left', alpha: l0A
              });
            }

            // --- Line 1 (y = 140, p = 0.435..0.500): ① <= 名义目标 + \rho [0.25 a + 0.75 sqrt(a^2+b^2)] ---
            var l1A = easeOutCubic(seg(p, 0.435, 0.468));
            var l1SqrtX = xEq;
            var l1SqrtW = 60;
            if (l1A > 0.01) {
              drawM(ctx, '①', xOp, 125, { size: 9.6, color: C.amberBright, align: 'center', alpha: l1A });
              drawM(ctx, '$\\le$', xOp, 140, { size: szEq, color: C.amberBright, align: 'center', weight: 'bold', alpha: l1A });

              var s1Pre = '名义目标 $+\\ \\rho\\,[\\,0.25\\,a + 0.75\\,$';
              var s1Mid = '$\\sqrt{a^2 + b^2}$';
              var s1End = '$\\,]$';
              var w1Pre = measureExprW(ctx, s1Pre, szEq, 'normal');
              var w1Mid = measureExprW(ctx, s1Mid, szEq, 'bold');
              l1SqrtX = xEq + w1Pre;
              l1SqrtW = w1Mid;

              drawM(ctx, s1Pre, xEq, 140, { size: szEq, color: C.text, align: 'left', alpha: l1A });
              drawM(ctx, s1Mid, l1SqrtX, 140, { size: szEq, color: C.amberBright, align: 'left', weight: 'bold', alpha: l1A });
              drawM(ctx, s1End, l1SqrtX + w1Mid, 140, { size: szEq, color: C.text, align: 'left', alpha: l1A });

              drawM(ctx, '5 日 (2D) 与 10 日 (4D) 分别取最坏', xNote, 140, {
                size: 11.2, color: C.muted, align: 'left', alpha: l1A
              });
            }

            // --- Line 2a (y = 204, p = 0.500..0.545): ② <= 名义目标 + \rho [0.25 a + 0.75 (a+b)] ---
            var l2aA = easeOutCubic(seg(p, 0.500, 0.530));
            if (l2aA > 0.01) {
              drawM(ctx, '②', xOp, 189, { size: 9.6, color: C.violetBright, align: 'center', alpha: l2aA });
              drawM(ctx, '$\\le$', xOp, 204, { size: szEq, color: C.violetBright, align: 'center', weight: 'bold', alpha: l2aA });

              var s2Pre = '名义目标 $+\\ \\rho\\,[\\,0.25\\,a + 0.75\\,$';
              var s2Mid = '$(a + b)$';
              var s2End = '$\\,]$';
              var w2Pre = measureExprW(ctx, s2Pre, szEq, 'normal');
              var w2Mid = measureExprW(ctx, s2Mid, szEq, 'bold');
              var l2MidX = xEq + w2Pre;

              // Highlighted replacement arrow connecting AMBER sqrt(a^2+b^2) -> VIOLET (a+b)
              ctx.save();
              ctx.globalAlpha *= l2aA * 0.90;
              drawArrow(ctx, l1SqrtX + l1SqrtW * 0.5, 155, l2MidX + w2Mid * 0.5, 190, C.violetBright, 1.5, 6.0, null);
              ctx.restore();

              drawM(ctx, s2Pre, xEq, 204, { size: szEq, color: C.text, align: 'left', alpha: l2aA });
              drawM(ctx, s2Mid, l2MidX, 204, { size: szEq, color: C.violetBright, align: 'left', weight: 'bold', alpha: l2aA });
              drawM(ctx, s2End, l2MidX + w2Mid, 204, { size: szEq, color: C.text, align: 'left', alpha: l2aA });

              drawM(ctx, '三角不等式 $\\sqrt{a^2+b^2} \\le a + b$', xNote, 204, {
                size: 11.2, color: C.violetBright, align: 'left', alpha: l2aA
              });
            }

            // --- Line 2b (y = 260, p = 0.545..0.585): = 名义目标 + \rho (1.00 a + 0.75 b) ---
            var l2bA = easeOutCubic(seg(p, 0.545, 0.574));
            var l2b075X = xEq + 200;
            var l2b075W = 30;
            if (l2bA > 0.01) {
              drawM(ctx, '$=$', xOp, 260, { size: szEq, color: C.slate, align: 'center', weight: 'bold', alpha: l2bA });

              var s2bPre = '名义目标 $+\\ \\rho\\,(\\,1.00\\,a +\\ $';
              var s2bMid = '$0.75$';
              var s2bEnd = '$\\,b\\,)$';
              var w2bPre = measureExprW(ctx, s2bPre, szEq, 'normal');
              var w2bMid = measureExprW(ctx, s2bMid, szEq, 'bold');
              l2b075X = xEq + w2bPre;
              l2b075W = w2bMid;

              drawM(ctx, s2bPre, xEq, 260, { size: szEq, color: C.text, align: 'left', alpha: l2bA });
              drawM(ctx, s2bMid, l2b075X, 260, { size: szEq, color: C.cyanBright, align: 'left', weight: 'bold', alpha: l2bA });
              drawM(ctx, s2bEnd, l2b075X + w2bMid, 260, { size: szEq, color: C.text, align: 'left', alpha: l2bA });

              drawM(ctx, '合并同类项：$0.25\\,a + 0.75\\,a = 1.00\\,a$', xNote, 260, {
                size: 11.2, color: C.cyanBright, align: 'left', alpha: l2bA
              });
            }

            // --- Line 3 (y = 324, p = 0.585..0.665): ③ <= 名义目标 + \rho (||x_t||_2 + 0.80 ||x_{t+1}||_2) ---
            var l3A = easeOutCubic(seg(p, 0.585, 0.618));
            if (l3A > 0.01) {
              drawM(ctx, '③', xOp, 309, { size: 9.6, color: C.goldBright, align: 'center', alpha: l3A });
              drawM(ctx, '$\\le$', xOp, 324, { size: szEq + 0.6, color: C.goldBright, align: 'center', weight: 'bold', alpha: l3A });

              var s3Pre = '名义目标 $+\\ \\rho\\,(\\,\\|x_t\\|_2 +\\ $';
              var s3Mid = '$0.80$';
              var s3End = '$\\,\\|x_{t+1}\\|_2\\,)$';
              var w3Pre = measureExprW(ctx, s3Pre, szEq + 0.4, 'normal');
              var w3Mid = measureExprW(ctx, s3Mid, szEq + 0.4, 'bold');
              var w3End = measureExprW(ctx, s3End, szEq + 0.4, 'bold');
              var l3080X = xEq + w3Pre;

              // Highlighted replacement arrow connecting CYAN 0.75 -> GOLD 0.80
              ctx.save();
              ctx.globalAlpha *= l3A * 0.90;
              drawArrow(ctx, l2b075X + l2b075W * 0.5, 274, l3080X + w3Mid * 0.5, 309, C.goldBright, 1.5, 6.0, null);
              ctx.restore();

              // Soft radial GOLD bloom behind final decoupled robust term
              ctx.save();
              ctx.globalAlpha *= l3A;
              var gCx = xEq + 168 + (w3Pre + w3Mid + w3End - 168) * 0.5;
              var bloom = ctx.createRadialGradient(gCx, 324, 6, gCx, 324, 118);
              bloom.addColorStop(0, 'rgba(247,183,49,0.22)');
              bloom.addColorStop(1, 'rgba(247,183,49,0)');
              ctx.fillStyle = bloom;
              ctx.beginPath();
              ctx.ellipse(gCx, 324, 130, 26, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              drawM(ctx, s3Pre, xEq, 324, { size: szEq + 0.4, color: C.goldBright, align: 'left', weight: 'bold', alpha: l3A });
              drawM(ctx, s3Mid, l3080X, 324, { size: szEq + 0.4, color: C.goldBright, align: 'left', weight: 'bold', alpha: l3A });
              drawM(ctx, s3End, l3080X + w3Mid, 324, { size: szEq + 0.4, color: C.goldBright, align: 'left', weight: 'bold', alpha: l3A });

              drawM(ctx, '$0.75 \\rightarrow 0.80 = \\beta_{\\text{cost2}}$，还原范数', xNote, 324, {
                size: 11.2, color: C.goldBright, align: 'left', weight: 'bold', alpha: l3A
              });

              // GOLD impact flash on 0.80 lock
              var lockFlash = seg(p, 0.608, 0.642);
              if (lockFlash > 0.01 && lockFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
                root.drawImpactFlash(ctx, l3080X + w3Mid * 0.5, 324, 34, lockFlash, {
                  color: C.gold, sparks: 10
                });
              }
            }

            // --- Bottom Pure Numeric Verification (y = 394, ZERO bars!) ---
            var numA = easeOutCubic(seg(p, 0.616, 0.646));
            if (numA > 0.01) {
              drawHairline(ctx, 76, 704, 366, 0.22 * numA);
              drawM(ctx, '代入 $a=0.40,\\; b=0.30,\\; \\rho=0.05$：$\\;0.02375 \\;\\le\\; 0.03125 \\;\\le\\; 0.03200$（严格保守上界）', 390, 394, {
                size: 12.2, color: C.goldBright, align: 'center', weight: 'bold', alpha: numA
              });
            }

            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 3 (p = 0.680..1.000, 8.96 s): Why Decouple? Kink Protection + s65 Handoff
        // =====================================================================
        if (p >= 0.680) {
          var act3In = easeOutCubic(seg(p, 0.682, 0.708));
          var uiOut = 1 - easeInOutCubic(seg(p, 0.914, 0.938));
          var act3UI = act3In * uiOut;

          var gNoiseIn = easeInOutCubic(seg(p, 0.778, 0.848));
          var gNoiseBack = 1 - easeInOutCubic(seg(p, 0.920, 0.946));
          var gCur = G_NOISE * gNoiseIn * gNoiseBack;

          if (act3UI > 0.01) {
            drawM(ctx, '固定次期影子 $b = \\|x_{t+1}\\|_2 = 0.30$，对比当期 $x_t$ 在原点 $0$ 处的形状', 390, 32, {
              size: 13.0, color: C.text, align: 'center', alpha: act3UI, weight: 'bold'
            });
          }

          // LEFT PLOT: Coupled Smooth Hyperbola 0.05*sqrt(x_t^2 + 0.30^2)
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

            drawM(ctx, '耦合项 $0.05\\sqrt{x_t^2 + 0.30^2}$', oxL, 66, {
              size: 13.0, color: C.blueBright, align: 'center', weight: 'bold'
            });

            drawArrow(ctx, oxL + xMinL * sxL - 6, oyL, oxL + xMaxL * sxL + 14, oyL, C.axis, 1.2, 6);
            drawArrow(ctx, oxL, oyL + 8, oxL, topL + 4, C.axis, 1.2, 6);
            drawM(ctx, '$x_t$', oxL + xMaxL * sxL + 18, oyL, {
              size: 11.4, color: C.muted, align: 'left'
            });
            drawM(ctx, '$0$', oxL, oyL + 14, {
              size: 10.6, color: C.muted, align: 'center'
            });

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

            var xmL = xMinCoupled(gCur);
            var ymL = fCoupled(xmL, gCur);
            var pmxL = oxL + xmL * sxL;
            var pmyL = oyL - ymL * syL;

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

            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(pmxL - 44, pmyL);
            ctx.lineTo(pmxL + 44, pmyL);
            ctx.stroke();

            drawGlowDot(ctx, pmxL, pmyL, 5.0, C.blue, 0.48);

            var cap3aA = easeOutCubic(seg(p, 0.702, 0.734)) * (1 - easeInOutCubic(seg(p, 0.770, 0.788)));
            if (cap3aA > 0.01) {
              drawM(ctx, '原点底部平缓（切线水平）', oxL, 366, {
                size: 12.0, color: C.blueBright, align: 'center', alpha: cap3aA
              });
            }
            var cap3bA = easeOutCubic(seg(p, 0.802, 0.834));
            if (cap3bA > 0.01) {
              drawM(ctx, '$x_t^* = -0.12 \\neq 0$：锁零失效！', oxL, 366, {
                size: 12.2, color: C.blueBright, align: 'center', alpha: cap3bA, weight: 'bold'
              });
            }

            ctx.restore();
          }

          // RIGHT PLOT -> OUTGOING 0px HANDOFF INTO s65 (p = 0.926..0.990, UNTOUCHED GEOMETRY)
          var handT = easeInOutCubic(seg(p, 0.926, 0.990));
          var cOffDrop = 1 - easeInOutCubic(seg(p, 0.924, 0.966));
          var cOff = RHO * 0.80 * B_VAL * cOffDrop;

          var curOx = lerp(576, S65_OX, handT);
          var curOy = lerp(326, S65_OY, handT);
          var curSx = lerp(230, S65_SX, handT);
          var curSy = lerp(4800, S65_SY, handT);
          var curXMin = lerp(-0.60, -1.00, handT);
          var curXMax = 0.60;
          var clipTop = lerp(92, 24, handT);
          var clipBot = lerp(342, 418, handT);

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

          if (act3UI > 0.01) {
            var kinkPy = curOy - fDecoupled(0, gCur, cOff) * curSy;
            ctx.save();
            ctx.globalAlpha = act3UI;
            drawGlowDot(ctx, curOx, kinkPy, 5.2, C.gold, 0.50);

            var kFlash = seg(p, 0.840, 0.870);
            if (kFlash > 0.01 && kFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, curOx, kinkPy, 26, kFlash, { color: C.gold, sparks: 8 });
            }

            var rCap3aA = easeOutCubic(seg(p, 0.702, 0.734)) * (1 - easeInOutCubic(seg(p, 0.770, 0.788)));
            if (rCap3aA > 0.01) {
              drawM(ctx, '左右斜率 $\\pm 0.05$，尖点完整保留', 576, 366, {
                size: 12.0, color: C.goldBright, align: 'center', alpha: rCap3aA
              });
            }
            var rCap3bA = easeOutCubic(seg(p, 0.802, 0.834));
            if (rCap3bA > 0.01) {
              drawM(ctx, '$x_t^* = 0$：稳稳锁住零仓位', 576, 366, {
                size: 12.0, color: C.goldBright, align: 'center', alpha: rCap3bA, weight: 'bold'
              });
            }

            var noiseLblA = easeOutCubic(seg(p, 0.778, 0.808));
            if (noiseLblA > 0.01) {
              drawM(ctx, '叠加微小线性风险斜坡', 390, 404, {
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
