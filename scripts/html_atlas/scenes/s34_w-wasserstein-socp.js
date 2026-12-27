/**
 * Scene 34 (#w-wasserstein-socp): KKT 次微分零点门控与 SOCP 内点法求解
 * Section 3.3 Part 4 (#41, immediately after #40 w-subdiff-cone-concepts) — 32s 5-Act Rigorous 3Blue1Brown Choreography
 * (zoom = 1.0, ZERO PPT boxes, ZERO canvas title bar, clean KaTeX only)
 *
 * Act 1 (0.00 -> 0.22): 1D Counterexample — Full-screen spotlight on smooth quadratic penalty y = (rho/2)x^2;
 *                       unique derivative = 0 at origin causes calm gradient g = 0.018 to immediately shift x* != 0
 * Act 2 (0.22 -> 0.44): 1D Subdifferential — Smooth quadratic docks top-left via tweenTransform (alpha=0.16);
 *                       center spotlights nonsmooth y = rho|x| with left/right derivatives -0.05 / +0.05 and
 *                       subdifferential fan partial(rho|0|) = [-0.05, +0.05]; calm g = 0.018 < 0.05 satisfies KKT
 *                       0 in g + partial(rho|0|) (x* = 0), while crisis g = 0.072 > 0.05 breaches threshold
 * Act 3 (0.44 -> 0.68): 2D KKT Dual Norm Ball — 1D interval [-0.05, +0.05] sweeps 360 deg into 2D subdifferential disk
 *                       ||g||_2 <= 0.05 (with subtle Period-2 inner ring beta_cost2*rho = 0.04); slow-motion Pythagorean
 *                       verification of calm (-0.0144, +0.0108) -> 0.0180 < 0.05 vs crisis (-0.0576, +0.0432) -> 0.0720 > 0.05
 * Act 4 (0.68 -> 0.86): 3D Epigraph & Lorentz Cone Q^3 — Continuous 2D -> 3D tilt (elev: 90 deg -> 26 deg), rising t_1 >= 0,
 *                       epigraph linearization rho*sqrt(x1^2+x2^2) => rho*t_1, layer-by-layer circular cross-sections
 *                       at t_1 = 0.2, 0.4, 0.6, 0.8, 1.0 weaving the translucent 3D Second-Order Cone Q^3
 * Act 5 (0.86 -> 1.00): 3D Geometric Unification — Golden vertical slice (= Act 2 nonsmooth V-profile),
 *                       cyan horizontal section (= Act 3 dual norm ball), crisis optimum ascends outer cone boundary
 *                       to t_1 = ||x_t*||_2 -> SOCP interior-point millisecond unique global optimum
 *
 * Registers: window.SCENE_STUDIO['w-wasserstein-socp']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    backdrop: 'rgba(11,15,25,0.86)',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.48)',
    gold: '#f7b731',
    blue: '#38bdf8',
    cyan: '#22d3ee',
    purple: '#a78bfa',
    emerald: '#26a69a',
    red: '#ef5350',
    orange: '#fb923c',
    text: '#e2e8f0',
    muted: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.10,
      text: '承接已定义的次微分与对偶范数球：先看反例——若采用光滑二次惩罚 $y = \\frac{\\rho}{2}x^2$，原点 $x=0$ 处唯一切线水平、导数恒为 $0$，不存在零点门控区间。'
    },
    {
      p0: 0.10,
      p1: 0.22,
      text: '正因光滑可微点 $x=0$ 处一阶导数为 $0$，平静期哪怕仅有微弱梯度扰动 $g = 0.018$，驻点也会滑离原点产生非零残留仓位 $x^* \\neq 0$，持续承受期货贴水与期权 Theta 磨损！'
    },
    {
      p0: 0.22,
      p1: 0.30,
      text: '将光滑二次反例收至左上，切换至一次范数惩罚 $y = \\rho|x|$：左右单侧导数为 $-0.05$ 与 $+0.05$，在不可微尖点展开完整的支撑次微分集合 $\\partial(\\rho|0|) = [-0.05, +0.05]$。'
    },
    {
      p0: 0.30,
      p1: 0.37,
      text: '施加同样的平静期梯度扰动 $g = 0.018 < 0.05$：因 $g$ 严格落入次梯度死区 $[-0.05, +0.05]$，一阶 KKT 条件 $0 \\in g + \\partial(\\rho|0|)$ 将最优驻点严格锁定在 $x^* = 0$！'
    },
    {
      p0: 0.37,
      p1: 0.44,
      text: '直到危机期梯度幅值升至 $\\|g\\|_2 = 0.072 > 0.05$，突破次微分边界 $\\rho = 0.05$，立即触发非零最优对冲解！'
    },
    {
      p0: 0.44,
      p1: 0.58,
      text: '推广至二维 $(g_{\\text{fut}}, g_{\\text{put}})$：一维区间 $[-0.05, +0.05]$ 旋转 $360°$ 构成欧氏次微分圆盘（二维对偶范数球）$\\|g\\|_2 \\le 0.05$。平静期 $g=(-0.0144,+0.0108)$ 模长 $0.0180 < 0.05$ 落在球内，逾八成交易日严格零对冲！'
    },
    {
      p0: 0.58,
      p1: 0.68,
      text: '危机期尾部梯度跃升至 $g=(-0.0576,+0.0432)$，欧氏模长 $0.0720 > 0.05$ 刺穿对偶范数球边界，同步触发期货空头与看跌期权联合防御（次期门控半径 $\\beta_{\\text{cost2}}\\rho = 0.04$）。'
    },
    {
      p0: 0.68,
      p1: 0.77,
      text: '为在标准凸优化求解器中处理 $\\rho\\sqrt{x_1^2+x_2^2}$，引入上镜图标量轴 $t_1 \\ge 0$，将目标线性化为 $\\rho t_1$，并附加三维二阶锥约束 $(x_{\\text{fut}}, x_{\\text{put}}, t_1) \\in \\mathcal{Q}^3$！'
    },
    {
      p0: 0.77,
      p1: 0.86,
      text: '随上界高度 $t_1$ 从 $0.2$ 逐层抬升至 $1.0$，每一水平截圆半径严格等于 $t_1$，层层叠加织出标准三维二阶锥（Lorentz 锥 $\\mathcal{Q}^3$）！'
    },
    {
      p0: 0.86,
      p1: 1.01,
      text: '三维几何大统一：金色纵切面对应 Act 2 的一维不可微折线，青色水平截面对应 Act 3 的二维对偶范数球；危机最优解沿锥面升至 $t_1 = \\|x_t^*\\|_2$，SOCP 内点法毫秒级求得唯一全局最优。'
    }
  ];

  function getSubtitle(p) {
    for (var i = 0; i < SUBTITLES.length; i++) {
      if (p >= SUBTITLES[i].p0 && p < SUBTITLES[i].p1) return SUBTITLES[i].text;
    }
    return SUBTITLES[SUBTITLES.length - 1].text;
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

  function drawMathClean(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;

    if (o.backdrop) {
      var wEst = sz * 3.0;
      var hEst = sz * 1.35;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz });
        if (m && typeof m.width === 'number') {
          wEst = m.width;
          hEst = Math.max(hEst, (m.ascent || sz * 0.8) + (m.descent || sz * 0.3));
        }
      }
      var padX = 5;
      var padY = 3;
      var bx = align === 'left' ? x - padX : (align === 'right' ? x - wEst - padX : x - wEst * 0.5 - padX);
      var by = y - hEst * 0.5 - padY;
      ctx.fillStyle = C.backdrop;
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(bx, by, wEst + padX * 2, hEst + padY * 2, 4);
        ctx.fill();
      } else {
        ctx.fillRect(bx, by, wEst + padX * 2, hEst + padY * 2);
      }
    }

    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: o.color || C.text,
        align: align,
        baseline: baseline,
        weight: o.weight || 'normal'
      });
    } else {
      ctx.font = (o.weight || '700') + ' ' + sz + 'px ' + SANS;
      ctx.fillStyle = o.color || C.text;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    }
    ctx.restore();
  }

  function drawTextClean(ctx, text, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '700') + ' ' + sz + 'px ' + SANS;
    if (o.backdrop) {
      var w = ctx.measureText(text).width;
      var padX = 5;
      var padY = 3;
      var bx = align === 'left' ? x - padX : (align === 'right' ? x - w - padX : x - w * 0.5 - padX);
      ctx.fillStyle = C.backdrop;
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(bx, y - sz * 0.65 - padY, w + padX * 2, sz * 1.3 + padY * 2, 4);
        ctx.fill();
      } else {
        ctx.fillRect(bx, y - sz * 0.65 - padY, w + padX * 2, sz * 1.3 + padY * 2);
      }
    }
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen, dash) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.2;
    ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * (hl * 0.62), y2 - uy * (hl * 0.62));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * ux + hl * 0.44 * uy, y2 - hl * uy - hl * 0.44 * ux);
    ctx.lineTo(x2 - hl * ux - hl * 0.44 * uy, y2 - hl * uy + hl * 0.44 * ux);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlowOrb(ctx, cx, cy, r, color, glowStrength) {
    ctx.save();
    var gs = glowStrength !== undefined ? glowStrength : 1;
    if (gs > 0.02) {
      var halo = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 3.1);
      halo.addColorStop(0, color);
      halo.addColorStop(1, 'rgba(11,15,25,0)');
      ctx.globalAlpha = 0.46 * gs;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    var body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.12, cx, cy, r);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.42, color);
    body.addColorStop(1, '#0f172a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function fireFlash(ctx, x, y, r, prog, color, sparks) {
    if (prog <= 0.005 || prog >= 0.995) return;
    if (typeof root.drawImpactFlash === 'function') {
      root.drawImpactFlash(ctx, x, y, r, prog, { color: color, sparks: sparks || 10 });
    } else {
      var e = easeOutCubic(prog);
      ctx.save();
      ctx.globalAlpha = (1 - prog) * 0.88;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.2, 3.4 * (1 - prog));
      ctx.beginPath();
      ctx.arc(x, y, 4 + e * r * 1.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * True continuous 3D orthographic projector.
   * Reduces identically to 2D Cartesian when elev = PI/2, yaw = 0.
   */
  function makeProjector(originX, originY, scale, elev, yaw) {
    var cosY = Math.cos(yaw);
    var sinY = Math.sin(yaw);
    var sinE = Math.sin(elev);
    var cosE = Math.cos(elev);
    return {
      proj: function (u, v, z) {
        var rx = u * cosY - v * sinY;
        var ry = u * sinY + v * cosY;
        return {
          x: originX + scale * rx,
          y: originY - scale * (ry * sinE + z * cosE),
          depth: ry * cosE - z * sinE
        };
      }
    };
  }

  /**
   * Draws the Act 1 smooth parabola inside an arbitrary rect (so tweenTransform can dock it seamlessly in Act 2!).
   */
  function drawSmoothParabolaUnit(ctx, rect, p, alpha, isDocked) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    var cx = rect.x + rect.w * 0.5;
    var baseY = rect.y + rect.h - (isDocked ? 12 : 16);
    var spanX = rect.w * 0.44;
    var maxH = Math.max(24, rect.h - (isDocked ? 22 : 30));

    // Open axes
    drawArrow(ctx, cx - spanX - 10, baseY, cx + spanX + 12, baseY, C.axis, isDocked ? 1.0 : 1.4, isDocked ? 4.5 : 7);
    drawArrow(ctx, cx, baseY + 10, cx, baseY - maxH - 12, C.axis, isDocked ? 1.0 : 1.4, isDocked ? 4.5 : 7);
    if (!isDocked) {
      drawMathClean(ctx, '$x$', cx + spanX + 22, baseY, { size: 12, color: C.muted, align: 'left', alpha: alpha });
      drawMathClean(ctx, '$y$', cx + 14, baseY - maxH - 12, { size: 12, color: C.muted, align: 'left', alpha: alpha });
    }

    // Purple smooth parabola y = 0.84 * x^2
    ctx.strokeStyle = C.purple;
    ctx.lineWidth = isDocked ? 2.0 : 3.0;
    ctx.beginPath();
    for (var i = 0; i <= 68; i++) {
      var u = lerp(-1.04, 1.04, i / 68);
      var px = cx + u * spanX;
      var py = baseY - (0.84 * u * u) * maxH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Horizontal tangent at x = 0 (slope = 0)
    var pTan = easeOutCubic(seg(p, 0.01, 0.07));
    var tanHalf = spanX * 0.58 * pTan;
    if (tanHalf > 4) {
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = isDocked ? 1.1 : 2.0;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - tanHalf, baseY);
      ctx.lineTo(cx + tanHalf, baseY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Gentle calm wind pull g = 0.018 rolls marble immediately off zero + drops wear coins!
    var pPull = easeInOutCubic(seg(p, 0.065, 0.11));
    var pRoll = easeInOutCubic(seg(p, 0.085, 0.195));
    var mU = -0.78 * pRoll;
    var mX = cx + mU * spanX;
    var mY = baseY - (0.84 * mU * mU) * maxH;

    // Luminous wake
    if (pRoll > 0.02) {
      ctx.save();
      ctx.strokeStyle = C.purple;
      ctx.lineWidth = isDocked ? 2.5 : 4.8;
      ctx.globalAlpha = alpha * 0.36;
      ctx.beginPath();
      for (var w = 0; w <= 26; w++) {
        var wu = lerp(0, mU, w / 26);
        var wx = cx + wu * spanX;
        var wy = baseY - (0.84 * wu * wu) * maxH;
        if (w === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 4 tiny crimson wear-bleed coins dropping off the rolling marble in Act 1
    if (!isDocked && pRoll > 0.16) {
      var coinThresholds = [0.22, 0.42, 0.62, 0.80];
      for (var ci = 0; ci < coinThresholds.length; ci++) {
        var ct = coinThresholds[ci];
        if (pRoll < ct) continue;
        var age = clamp01((pRoll - ct) / 0.28);
        var cU = -0.78 * ct;
        var coinX = cx + cU * spanX;
        var coinY = baseY - (0.84 * cU * cU) * maxH + 14 + age * 28;
        ctx.save();
        ctx.globalAlpha = alpha * (1 - age * 0.35);
        ctx.fillStyle = C.red;
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(coinX, coinY, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny minus mark inside wear coin
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(coinX - 2.4, coinY);
        ctx.lineTo(coinX + 2.4, coinY);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Calm pull arrow g = 0.018
    if (!isDocked && pPull > 0.02) {
      var aLen = 48 * pPull;
      drawArrow(ctx, mX - 10, mY - 12, mX - 10 - aLen, mY - 12, C.blue, 2.4, 7.5);
      drawMathClean(ctx, '$g = 0.018$', mX - 10 - aLen * 0.5, mY - 30, {
        size: 11.5, color: C.blue, align: 'center', alpha: alpha, backdrop: true
      });
    }

    // Origin departure ghost ring
    if (pRoll > 0.12) {
      ctx.strokeStyle = 'rgba(167,139,250,0.48)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, baseY, isDocked ? 3 : 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Purple glass marble
    drawGlowOrb(ctx, mX, mY, isDocked ? 4.2 : 7.4, C.purple, isDocked ? 0.6 : 1.05);

    if (!isDocked) {
      drawMathClean(ctx, '$y = \\frac{\\rho}{2}x^2$', cx + spanX * 0.72, baseY - maxH + 18, {
        size: 14, color: C.purple, align: 'center', alpha: alpha, backdrop: true
      });
      if (pTan > 0.4) {
        drawTextClean(ctx, '原点导数 = 0 · 无门控阈值', cx, baseY + 30, {
          size: 12, color: C.cyan, align: 'center', alpha: alpha * seg(pTan, 0.4, 1.0), backdrop: true
        });
      }
      if (pRoll > 0.35) {
        drawTextClean(ctx, '低波期残留微仓 · 贴水磨损 ✕', cx, baseY + 62, {
          size: 12.5, color: C.red, align: 'center', alpha: alpha * seg(pRoll, 0.35, 0.85), backdrop: true
        });
      }
    } else {
      drawMathClean(ctx, '$\\frac{\\rho}{2}x^2\\;\\text{✕}$', cx, rect.y + 8, {
        size: 10, color: C.purple, align: 'center', alpha: alpha
      });
    }

    ctx.restore();
  }

  root.SCENE_STUDIO['w-wasserstein-socp'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var W = 720;
    var H = 440;
    var keyframes = [
      { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
    ];

    return root.createStudioStage(el, {
      title: 'KKT 次微分零点门控与 SOCP 内点法求解',
      height: H,
      duration: 32.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Deep-space radial ambient wash (zero bordered boxes)
        var vig = ctx.createRadialGradient(360, 220, 45, 360, 220, 430);
        vig.addColorStop(0, 'rgba(30,41,59,0.22)');
        vig.addColorStop(1, 'rgba(11,15,25,0)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);

        // -------------------------------------------------------------------
        // Deterministic Impact FX Triggers (Act 2 breakout @ 0.382..0.435, Act 3 breakout @ 0.605..0.67)
        // -------------------------------------------------------------------
        var pAct2Break = seg(p, 0.382, 0.436);
        var pAct3Break = seg(p, 0.605, 0.672);

        var shakeImp = 0;
        if (pAct2Break > 0.005 && pAct2Break < 0.72) {
          shakeImp = Math.max(shakeImp, Math.pow(1 - pAct2Break / 0.72, 2.0) * 0.58);
        }
        if (pAct3Break > 0.005 && pAct3Break < 0.78) {
          shakeImp = Math.max(shakeImp, Math.pow(1 - pAct3Break / 0.78, 2.0) * 0.78);
        }
        var shake = (shakeImp > 0.005 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.6, freq: 44 })
          : null;

        // ===================================================================
        // ACT 1 (0.00 -> 0.22): Full-Screen Smooth Parabola -> Docks Top-Left in Act 2!
        // ===================================================================
        var pParDock = seg(p, 0.21, 0.26);
        var parExit = 1 - easeInOutCubic(seg(p, 0.425, 0.465));
        var parAlpha = lerp(1.0, 0.16, easeInOutCubic(pParDock)) * parExit;

        // Top minimal stage anchor: Act 1 = "反例：光滑二次惩罚" (purple), Act 2 = KKT 1D condition (gold V-tip only!)
        var act1TopA = 1 - easeInOutCubic(seg(p, 0.205, 0.245));
        if (act1TopA > 0.01) {
          drawTextClean(ctx, '反例：光滑二次惩罚', 360, 24, {
            size: 13.5, color: C.purple, align: 'center', alpha: act1TopA
          });
        }

        if (parAlpha > 0.01) {
          var parFrom = { x: 140, y: 78, w: 440, h: 256 };
          var parTo = { x: 20, y: 46, w: 146, h: 96 };
          if (typeof root.tweenTransform === 'function') {
            root.tweenTransform(ctx, pParDock, parFrom, parTo, function (c2, rect, dp) {
              drawSmoothParabolaUnit(c2, rect, p, parAlpha, dp > 0.45);
            });
          } else {
            drawSmoothParabolaUnit(ctx, pParDock > 0.5 ? parTo : parFrom, p, parAlpha, pParDock > 0.5);
          }
        }

        // ===================================================================
        // ACT 2 (0.22 -> 0.44): Center-Stage Golden Sharp V-Tip y = rho|x| + Subdifferential Fan
        // ===================================================================
        var act2Enter = easeOutCubic(seg(p, 0.22, 0.265));
        var act2Exit = 1 - easeInOutCubic(seg(p, 0.43, 0.47));
        var act2Alpha = act2Enter * act2Exit;

        if (act2Alpha > 0.01) {
          drawMathClean(ctx, '$0 \\in g + \\partial(\\rho|x|)$', 360, 24, {
            size: 14, color: C.gold, align: 'center', alpha: act2Alpha
          });
          var cxV = 398;
          var baseYV = 324;
          var spanXV = 172;
          var maxHV = 204;
          var vSlope = 0.88;
          var barHalfV = 76;

          ctx.save();
          ctx.globalAlpha = act2Alpha;

          // Clean open coordinate axes (zero PPT box)
          drawArrow(ctx, cxV - spanXV - 14, baseYV, cxV + spanXV + 16, baseYV, C.axis, 1.4, 7);
          drawArrow(ctx, cxV, baseYV + 14, cxV, baseYV - maxHV - 14, C.axis, 1.4, 7);
          drawMathClean(ctx, '$x$', cxV + spanXV + 24, baseYV, { size: 12, color: C.muted, align: 'left', alpha: act2Alpha });
          drawMathClean(ctx, '$y$', cxV + 14, baseYV - maxHV - 14, { size: 12, color: C.muted, align: 'left', alpha: act2Alpha });

          // Glowing Static-Friction Fan [-0.05, +0.05] opening at V-tip (p = 0.24..0.30)
          var pFan = easeOutCubic(seg(p, 0.24, 0.30));
          var maxAng = Math.atan2(vSlope * maxHV, spanXV);
          if (pFan > 0.02) {
            var fanR = 104 * pFan;
            var curAng = maxAng * pFan;

            ctx.save();
            ctx.fillStyle = 'rgba(247,183,49,0.14)';
            ctx.beginPath();
            ctx.moveTo(cxV, baseYV);
            ctx.arc(cxV, baseYV, fanR, -curAng, curAng);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(cxV, baseYV);
            ctx.arc(cxV, baseYV, fanR, Math.PI - curAng, Math.PI + curAng);
            ctx.closePath();
            ctx.fill();

            // 7 supporting subgradient tangent lines spanning [-rho, +rho]
            ctx.strokeStyle = 'rgba(247,183,49,0.42)';
            ctx.lineWidth = 1.1;
            ctx.setLineDash([3, 3]);
            for (var ri = 0; ri < 7; ri++) {
              var frac = lerp(-1, 1, ri / 6);
              var rAng = frac * curAng;
              var dxR = Math.cos(rAng) * fanR;
              var dyR = Math.sin(rAng) * fanR;
              ctx.beginPath();
              ctx.moveTo(cxV - dxR, baseYV + dyR);
              ctx.lineTo(cxV + dxR, baseYV - dyR);
              ctx.stroke();
            }
            ctx.setLineDash([]);

            // Subtle subdifferential interval hatching directly under origin
            ctx.strokeStyle = 'rgba(247,183,49,0.58)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            var tickSpan = barHalfV * pFan;
            var nTicks = 12;
            for (var ti = 0; ti <= nTicks; ti++) {
              var tx = cxV - tickSpan + (2 * tickSpan * ti) / nTicks;
              ctx.moveTo(tx, baseYV + 2);
              ctx.lineTo(tx - 3, baseYV + 7);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Blazing golden V-curve y = rho|x|
          var vLX = cxV - 1.02 * spanXV;
          var vLY = baseYV - (vSlope * 1.02) * maxHV;
          var vRX = cxV + 1.02 * spanXV;
          var vRY = baseYV - (vSlope * 1.02) * maxHV;

          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'miter';
          ctx.lineWidth = 8.0;
          ctx.globalAlpha = act2Alpha * 0.22;
          ctx.beginPath(); ctx.moveTo(vLX, vLY); ctx.lineTo(cxV, baseYV); ctx.lineTo(vRX, vRY); ctx.stroke();
          ctx.lineWidth = 3.0;
          ctx.globalAlpha = act2Alpha;
          ctx.stroke();
          ctx.restore();

          // Equation & left/right slopes
          drawMathClean(ctx, '$y = \\rho|x|$', cxV + 132, baseYV - maxHV + 14, {
            size: 14, color: C.gold, align: 'center', alpha: act2Alpha, backdrop: true
          });
          if (pFan > 0.25) {
            var slA = act2Alpha * seg(pFan, 0.25, 0.85);
            drawMathClean(ctx, '$-\\rho = -0.05$', cxV - 112, baseYV - 128, {
              size: 11.8, color: C.gold, align: 'right', alpha: slA, backdrop: true
            });
            drawMathClean(ctx, '$+\\rho = +0.05$', cxV + 112, baseYV - 128, {
              size: 11.8, color: C.gold, align: 'left', alpha: slA, backdrop: true
            });

            // Highlighted golden 1D static-friction bar [-0.05, +0.05] (glides into Act 3 at p >= 0.435!)
            if (p < 0.435) {
              ctx.save();
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 4.4;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(cxV - barHalfV * pFan, baseYV);
              ctx.lineTo(cxV + barHalfV * pFan, baseYV);
              ctx.stroke();
              ctx.restore();
            }

            drawMathClean(ctx, '$\\partial(\\rho|0|) = [-0.05, +0.05]$', cxV, baseYV + 30, {
              size: 11.8, color: C.gold, align: 'center', alpha: slA, backdrop: true
            });
          }

          // Slow-motion dual force tests (pushing RIGHTWARD: calm 0.018 < 0.05 locked vs crisis 0.072 > 0.05 catapults right!)
          var pCalm1D = easeInOutCubic(seg(p, 0.295, 0.34));
          var pCrisis1D = easeInOutCubic(seg(p, 0.365, 0.405));
          var pLaunch1D = easeInOutCubic(seg(p, 0.384, 0.432));

          if (pCalm1D > 0.01) {
            var g1DVal = lerp(0, 0.018, pCalm1D) + lerp(0, 0.054, pCrisis1D);
            var g1DPx = (g1DVal / 0.05) * barHalfV;
            var isBreak1D = g1DVal > 0.05;
            var g1DCol = isBreak1D ? C.red : C.blue;

            // Rightward force arrow from origin
            var arrY = baseYV - 16;
            drawArrow(ctx, cxV + 8, arrY, cxV + 8 + g1DPx, arrY, g1DCol, isBreak1D ? 3.2 : 2.4, isBreak1D ? 9 : 7.5);

            var g1DExpr = isBreak1D
              ? '$g = ' + g1DVal.toFixed(3) + ' > 0.05$'
              : '$g = ' + g1DVal.toFixed(3) + ' < 0.05$';
            drawMathClean(ctx, g1DExpr, cxV + 22 + g1DPx * 0.55, arrY - 22, {
              size: 11.5, color: g1DCol, align: 'center', alpha: act2Alpha, backdrop: true
            });

            if (pLaunch1D <= 0.02) {
              // Calm jitter trapped against right wall of V-tip at x* = 0!
              var jAmp = (pCalm1D + pCrisis1D * 1.4) * 2.2;
              var jX = Math.sin(p * Math.PI * 130) * jAmp + 0.8 * pCalm1D;
              var jY = Math.abs(Math.sin(p * Math.PI * 130)) * 0.9;

              var lp = 0.5 + 0.5 * Math.sin(p * Math.PI * 22);
              ctx.save();
              ctx.strokeStyle = C.emerald;
              ctx.lineWidth = 2.2;
              ctx.globalAlpha = act2Alpha * (0.5 + 0.4 * lp);
              ctx.beginPath();
              ctx.arc(cxV, baseYV, 11 + 5 * lp, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();

              drawGlowOrb(ctx, cxV + jX, baseYV - jY, 7.2, C.gold, 1.15);

              if (pCalm1D > 0.45) {
                drawTextClean(ctx, 'KKT 次微分锁零 ✓', cxV, baseYV + 60, {
                  size: 12.5, color: C.emerald, align: 'center', alpha: act2Alpha * seg(pCalm1D, 0.45, 0.9), backdrop: true
                });
              }
            } else {
              // Crisis breakout! Optimum moves onto right branch with crimson wake + ImpactFlash!
              var bU = 0.78 * pLaunch1D;
              var bX = cxV + bU * spanXV;
              var bY = baseYV - (vSlope * bU) * maxHV;

              ctx.save();
              ctx.strokeStyle = C.red;
              ctx.lineWidth = 4.4;
              ctx.globalAlpha = act2Alpha * 0.92;
              ctx.beginPath();
              ctx.moveTo(cxV, baseYV);
              ctx.lineTo(bX, bY);
              ctx.stroke();
              ctx.restore();

              fireFlash(ctx, cxV, baseYV, 40, pAct2Break, '#ef4444', 10);
              drawGlowOrb(ctx, bX, bY, 7.5, C.red, 1.25);

              drawTextClean(ctx, '突破次微分阈值！', cxV, baseYV + 60, {
                size: 12.6, color: C.red, align: 'center', alpha: act2Alpha * seg(pLaunch1D, 0.12, 0.60), backdrop: true
              });
            }
          } else {
            drawGlowOrb(ctx, cxV, baseYV, 6.8, C.gold, 0.95);
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 -> ACT 3 MORPH: 1D interval [-0.05, +0.05] glides to center & sweeps 360 deg into 2D Disk!
        // ===================================================================
        var pMorphGlide = seg(p, 0.435, 0.475);
        var pDiskSweep = easeInOutCubic(seg(p, 0.465, 0.51));
        var act345Vis = easeOutCubic(seg(p, 0.455, 0.495));

        if (p >= 0.432 && p < 0.512) {
          var fromBar = { x: 398 - 76, y: 324 - 4, w: 152, h: 8 };
          var toBar = { x: 360 - 104, y: 232 - 4, w: 208, h: 8 };
          var drawSweep = function (c2, rect) {
            var bcx = rect.x + rect.w * 0.5;
            var bcy = rect.y + rect.h * 0.5;
            var halfW = rect.w * 0.5;
            var rotAng = pDiskSweep * Math.PI * 2;
            c2.save();
            c2.globalAlpha = 1 - seg(pDiskSweep, 0.85, 1.0);

            if (pDiskSweep > 0.01) {
              c2.fillStyle = 'rgba(247,183,49,0.16)';
              c2.beginPath();
              c2.moveTo(bcx, bcy);
              c2.arc(bcx, bcy, halfW, 0, rotAng);
              c2.closePath();
              c2.fill();

              c2.strokeStyle = C.gold;
              c2.lineWidth = 2.2;
              c2.beginPath();
              c2.arc(bcx, bcy, halfW, 0, rotAng);
              c2.stroke();
            }

            c2.translate(bcx, bcy);
            c2.rotate(rotAng);
            c2.strokeStyle = C.gold;
            c2.lineWidth = 3.8;
            c2.lineCap = 'round';
            c2.shadowColor = C.gold;
            c2.shadowBlur = 10;
            c2.beginPath();
            c2.moveTo(-halfW, 0);
            c2.lineTo(halfW, 0);
            c2.stroke();
            c2.restore();
          };
          if (typeof root.tweenTransform === 'function') {
            root.tweenTransform(ctx, pMorphGlide, fromBar, toBar, drawSweep);
          } else {
            drawSweep(ctx, toBar);
          }
        }

        // ===================================================================
        // ACT 3 (0.44 -> 0.68), ACT 4 (0.68 -> 0.86), ACT 5 (0.86 -> 1.00):
        // Unified Continuous 2D -> 3D Perspective Stage!
        // ===================================================================
        if (act345Vis > 0.01) {
          // Continuous 2D -> 3D tilt (elev: 90 deg -> 26 deg) across p = 0.68..0.74
          var pTilt3D = easeInOutCubic(seg(p, 0.68, 0.745));
          var originX = lerp(360, 268, pTilt3D);
          var originY = lerp(232, 336, pTilt3D);
          var scale = lerp(104, 92, pTilt3D); // 1.0 world unit = rho = 0.05 in Act 3
          var elev = lerp(Math.PI * 0.5, 26 * Math.PI / 180, pTilt3D);
          var yaw = lerp(0, 0.46, pTilt3D);

          var P = makeProjector(originX, originY, scale, elev, yaw);
          var origPt = P.proj(0, 0, 0);

          var act3OnlyA = act345Vis * (1 - easeInOutCubic(seg(p, 0.675, 0.715)));
          var act4AxisA = easeOutCubic(seg(p, 0.71, 0.76));
          var pConeLoft = easeInOutCubic(seg(p, 0.745, 0.85));
          var pLinearBridge = easeOutCubic(seg(p, 0.72, 0.77)) * (1 - easeInOutCubic(seg(p, 0.855, 0.89)));

          // Act 5 sequential Aha illumination: Golden V-slice -> Cyan horizontal disk -> Crisis wall climb -> End-game SOCP
          var pVSlice = easeInOutCubic(seg(p, 0.86, 0.905));
          var pHorizAha = easeInOutCubic(seg(p, 0.895, 0.935));
          var pConeClimb = easeInOutCubic(seg(p, 0.905, 0.965));
          var pFinalFormula = easeOutCubic(seg(p, 0.92, 0.97));

          var R_RHO = 1.0;
          var CONE_SLOPE = 0.56;
          var CONE_TMAX = 2.20;
          var T_AXIS_TOP = 2.76;

          ctx.save();
          ctx.globalAlpha = act345Vis;

          // -----------------------------------------------------------------
          // 3A. Floor Grid & Coordinate Axes (Continuously Morphs 2D -> 3D)
          // -----------------------------------------------------------------
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var gHalf = 1.45;
          var gSteps = [-1.0, -0.5, 0, 0.5, 1.0];
          for (var gi = 0; gi < gSteps.length; gi++) {
            var gv = gSteps[gi];
            var ga = P.proj(gv, -gHalf, 0);
            var gb = P.proj(gv, gHalf, 0);
            ctx.beginPath(); ctx.moveTo(ga.x, ga.y); ctx.lineTo(gb.x, gb.y); ctx.stroke();
            var gc = P.proj(-gHalf, gv, 0);
            var gd = P.proj(gHalf, gv, 0);
            ctx.beginPath(); ctx.moveTo(gc.x, gc.y); ctx.lineTo(gd.x, gd.y); ctx.stroke();
          }

          var axExt = lerp(1.60, 1.56, pTilt3D);
          var x1Neg = P.proj(-axExt, 0, 0);
          var x1Pos = P.proj(axExt, 0, 0);
          var x2Neg = P.proj(0, -axExt, 0);
          var x2Pos = P.proj(0, axExt, 0);
          drawArrow(ctx, x1Neg.x, x1Neg.y, x1Pos.x, x1Pos.y, C.axis, 1.4, 7);
          drawArrow(ctx, x2Neg.x, x2Neg.y, x2Pos.x, x2Pos.y, C.axis, 1.4, 7);

          var x1LblPos = P.proj(axExt + 0.16, 0, 0);
          var x2BackPos = P.proj(0, axExt + 0.15, 0);
          var x2FrontPos = P.proj(0, -(axExt + 0.18), 0);
          if (act3OnlyA > 0.02) {
            drawMathClean(ctx, '$g_{\\text{fut}}$', x1LblPos.x + 8, x1LblPos.y, {
              size: 12, color: C.blue, align: 'left', alpha: act3OnlyA
            });
            drawMathClean(ctx, '$g_{\\text{put}}$', x2BackPos.x, Math.max(46, x2BackPos.y - 4), {
              size: 12, color: C.purple, align: 'center', alpha: act3OnlyA
            });
          }
          if (pTilt3D > 0.18) {
            var a45Lbl = seg(pTilt3D, 0.18, 0.85);
            drawMathClean(ctx, '$x_{\\text{fut}}$', x1LblPos.x + 6, x1LblPos.y, {
              size: 11.8, color: C.blue, align: 'left', alpha: a45Lbl
            });
            drawMathClean(ctx, '$x_{\\text{put}}$', x2FrontPos.x, Math.min(420, x2FrontPos.y + 4), {
              size: 11.8, color: C.purple, align: 'center', alpha: a45Lbl
            });
          }

          // -----------------------------------------------------------------
          // 3B. Golden Static-Friction Disk (rho = 0.05) + Subtle Inner Period-2 Ring (0.04)
          // -----------------------------------------------------------------
          var diskAlpha = easeOutCubic(seg(p, 0.49, 0.515)) * act345Vis;
          if (diskAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = diskAlpha;
            ctx.beginPath();
            for (var ci = 0; ci <= 72; ci++) {
              var ca = (ci / 72) * Math.PI * 2;
              var cp = P.proj(Math.cos(ca) * R_RHO, Math.sin(ca) * R_RHO, 0);
              if (ci === 0) ctx.moveTo(cp.x, cp.y);
              else ctx.lineTo(cp.x, cp.y);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(247,183,49,' + lerp(0.14, 0.10, pTilt3D).toFixed(3) + ')';
            ctx.fill();
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = lerp(2.2, 1.8, pTilt3D);
            ctx.stroke();

            // Subtle inner dashed ring for Period 2 gate beta_cost2*rho = 0.04 (Act 3)
            if (act3OnlyA > 0.02) {
              ctx.save();
              ctx.globalAlpha = diskAlpha * act3OnlyA * 0.44;
              ctx.strokeStyle = C.cyan;
              ctx.lineWidth = 1.25;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              for (var c2i = 0; c2i <= 64; c2i++) {
                var c2a = (c2i / 64) * Math.PI * 2;
                var c2p = P.proj(Math.cos(c2a) * 0.80, Math.sin(c2a) * 0.80, 0);
                if (c2i === 0) ctx.moveTo(c2p.x, c2p.y);
                else ctx.lineTo(c2p.x, c2p.y);
              }
              ctx.closePath();
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            }

            // Golden radius bar along +u with rho = 0.05 label
            var radEnd = P.proj(R_RHO, 0, 0);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.0;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(origPt.x, origPt.y);
            ctx.lineTo(radEnd.x, radEnd.y);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = C.gold;
            ctx.beginPath(); ctx.arc(radEnd.x, radEnd.y, 3.0, 0, Math.PI * 2); ctx.fill();

            var rMidX = (origPt.x + radEnd.x) * 0.5 + lerp(2, 6, pTilt3D);
            var rMidY = (origPt.y + radEnd.y) * 0.5 + 16;
            drawMathClean(ctx, '$\\rho = 0.05$', rMidX, rMidY, {
              size: 11.2, color: C.gold, align: 'center', alpha: diskAlpha, backdrop: true
            });
            ctx.restore();
          }

          // -----------------------------------------------------------------
          // 3C. ACT 3 SLOW-MOTION PYTHAGOREAN DUAL WALKTHROUGH
          // -----------------------------------------------------------------
          if (act3OnlyA > 0.01) {
            var pCalm2D = easeInOutCubic(seg(p, 0.50, 0.55));
            var pCrisis2D = easeInOutCubic(seg(p, 0.58, 0.64));

            drawMathClean(ctx, '$0 \\in g + \\partial(\\rho\\|x\\|_2) \\;\\leftrightarrow\\; \\|g\\|_2 \\le 0.05$', 360, 22, {
              size: 13.0, color: C.gold, align: 'center', alpha: act3OnlyA
            });

            var p2NoteA = act3OnlyA * easeOutCubic(seg(p, 0.53, 0.58));
            if (p2NoteA > 0.02) {
              drawMathClean(ctx, '次期门控 $\\beta_{\\text{cost2}}\\rho = 0.04$', 696, 412, {
                size: 10.8, color: C.cyan, align: 'right', alpha: p2NoteA * 0.85, backdrop: true
              });
            }

            // 1) Calm Period: g = (-0.0144, +0.0108) -> ||g||_2 = 0.0180 < 0.05 + Pythagorean right triangle!
            if (pCalm2D > 0.01) {
              var cU = -0.288 * pCalm2D;
              var cV = 0.216 * pCalm2D;
              var cPt = P.proj(cU, cV, 0);
              var cFootU = P.proj(cU, 0, 0);
              var calmSoft = lerp(1.0, 0.22, pCrisis2D);

              ctx.save();
              ctx.globalAlpha = act3OnlyA * calmSoft;
              // Right-triangle legs + right-angle square (Pythagorean visual proof!)
              ctx.strokeStyle = C.cyan;
              ctx.lineWidth = 1.4;
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(origPt.x, origPt.y);
              ctx.lineTo(cFootU.x, cFootU.y);
              ctx.lineTo(cPt.x, cPt.y);
              ctx.stroke();
              ctx.setLineDash([]);
              if (pCalm2D > 0.45) {
                var sqC = 6;
                ctx.strokeStyle = C.cyan;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(cFootU.x + sqC, cFootU.y);
                ctx.lineTo(cFootU.x + sqC, cFootU.y - sqC);
                ctx.lineTo(cFootU.x, cFootU.y - sqC);
                ctx.stroke();
              }

              drawArrow(ctx, origPt.x, origPt.y, cPt.x, cPt.y, C.emerald, 3.0, 8.5);
              ctx.restore();

              // Left-flank Pythagorean readout (y <= 200, cleanly above g_fut axis at y=232 and left of disk rim x=256!)
              var calmTxtA = act3OnlyA * seg(pCalm2D, 0.25, 0.85) * lerp(1.0, 0.22, pCrisis2D);
              if (calmTxtA > 0.02) {
                drawMathClean(ctx, '$g = (-0.0144,\\; +0.0108)$', 238, 114, {
                  size: 11.2, color: C.cyan, align: 'right', alpha: calmTxtA, backdrop: true
                });
                drawMathClean(ctx, '$\\sqrt{0.0144^2 + 0.0108^2} = 0.0180$', 238, 144, {
                  size: 10.8, color: C.text, align: 'right', alpha: calmTxtA, backdrop: true
                });
                drawMathClean(ctx, '$\\|g\\|_2 = 0.0180 < 0.05$', 238, 174, {
                  size: 11.8, color: C.emerald, align: 'right', alpha: calmTxtA, backdrop: true
                });
                drawTextClean(ctx, '>80% 交易日零对冲 ✓', 238, 202, {
                  size: 11.4, color: C.emerald, align: 'right', alpha: calmTxtA, backdrop: true
                });
              }

              // Emerald origin lock x_t* = 0 while inside disk
              if (pCrisis2D < 0.45) {
                var lockA = act3OnlyA * (1 - seg(pCrisis2D, 0.22, 0.45));
                var lp2 = 0.5 + 0.5 * Math.sin(p * Math.PI * 20);
                ctx.save();
                ctx.globalAlpha = lockA;
                ctx.strokeStyle = C.emerald;
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.arc(origPt.x, origPt.y, 10 + 5 * lp2, 0, Math.PI * 2);
                ctx.stroke();
                drawGlowOrb(ctx, origPt.x, origPt.y, 6.2, C.emerald, 1.05);
                drawMathClean(ctx, '$x_t^* = 0$', origPt.x - 14, origPt.y + 22, {
                  size: 11.2, color: C.emerald, align: 'right', alpha: lockA, backdrop: true
                });
                ctx.restore();
              }
            }

            // 2) Crisis Period: g = (-0.0576, +0.0432) -> ||g||_2 = 0.0720 > 0.05 + Expanded Pythagorean Triangle!
            if (pCrisis2D > 0.01) {
              var kU = lerp(-0.288, -1.152, pCrisis2D);
              var kV = lerp(0.216, 0.864, pCrisis2D);
              var kNorm = Math.hypot(kU, kV);
              var kPt = P.proj(kU, kV, 0);
              var kFootU = P.proj(kU, 0, 0);
              var kPierced = kNorm >= 1.0;

              // Expanded crimson Pythagorean legs + right-angle square
              ctx.save();
              ctx.globalAlpha = act3OnlyA * 0.62;
              ctx.strokeStyle = C.red;
              ctx.lineWidth = 1.5;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(origPt.x, origPt.y);
              ctx.lineTo(kFootU.x, kFootU.y);
              ctx.lineTo(kPt.x, kPt.y);
              ctx.stroke();
              ctx.setLineDash([]);
              if (pCrisis2D > 0.35) {
                var sqK = 8;
                ctx.beginPath();
                ctx.moveTo(kFootU.x + sqK, kFootU.y);
                ctx.lineTo(kFootU.x + sqK, kFootU.y - sqK);
                ctx.lineTo(kFootU.x, kFootU.y - sqK);
                ctx.stroke();
              }
              ctx.restore();

              // Blazing crimson crisis vector piercing rho = 0.05 rim!
              ctx.save();
              ctx.globalAlpha = act3OnlyA;
              if (kPierced) {
                ctx.shadowColor = C.red;
                ctx.shadowBlur = 12;
              }
              drawArrow(ctx, origPt.x, origPt.y, kPt.x, kPt.y, kPierced ? C.red : C.orange, 3.4, 10);
              ctx.restore();

              if (pAct3Break > 0.005 && pAct3Break < 0.995) {
                var rimPt = P.proj(-0.8, 0.6, 0);
                fireFlash(ctx, rimPt.x, rimPt.y, 48, pAct3Break, '#ef4444', 10);
              }

              if (kPierced) {
                drawGlowOrb(ctx, kPt.x, kPt.y, 6.8, C.red, 1.18);
              }

              // Right-flank crisis Pythagorean readout (x >= 488, zero overlap with disk x<=464 or Quadrant II vector!)
              var crTxtA = act3OnlyA * seg(pCrisis2D, 0.30, 0.85);
              if (crTxtA > 0.02) {
                drawMathClean(ctx, '$g = (-0.0576,\\; +0.0432)$', 488, 100, {
                  size: 11.4, color: C.red, align: 'left', alpha: crTxtA, backdrop: true
                });
                drawMathClean(ctx, '$\\sqrt{0.0576^2 + 0.0432^2} = 0.0720$', 488, 130, {
                  size: 10.6, color: C.text, align: 'left', alpha: crTxtA, backdrop: true
                });
                drawMathClean(ctx, '$\\|g\\|_2 = 0.0720 > 0.05$', 488, 160, {
                  size: 12.2, color: C.red, align: 'left', alpha: crTxtA, backdrop: true
                });
                drawTextClean(ctx, '期货空头 + 看跌期权联合防御！', 488, 190, {
                  size: 11.4, color: C.gold, align: 'left', alpha: crTxtA, backdrop: true
                });
              }
            }
          }

          // -----------------------------------------------------------------
          // 4 & 5. ACT 4 (Layer-by-Layer Lofting t_1 = 0.2..1.0) & ACT 5 (3D Grand Unification!)
          // -----------------------------------------------------------------
          function strokeConeRingHalf(zVal, rVal, isBack, color, lw) {
            var steps = 64;
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = lw;
            var drawing = false;
            ctx.beginPath();
            for (var i = 0; i <= steps; i++) {
              var a = (i / steps) * Math.PI * 2;
              var pt = P.proj(Math.cos(a) * rVal, Math.sin(a) * rVal, zVal);
              var ryNorm = Math.sin(a + yaw);
              var keep = isBack ? (ryNorm >= -0.02) : (ryNorm <= 0.02);
              if (keep) {
                if (!drawing) { ctx.moveTo(pt.x, pt.y); drawing = true; }
                else ctx.lineTo(pt.x, pt.y);
              } else {
                drawing = false;
              }
            }
            ctx.stroke();
            ctx.restore();
          }

          var ringLayers = [
            { tVal: 0.2, z: 0.44 },
            { tVal: 0.4, z: 0.88 },
            { tVal: 0.6, z: 1.32 },
            { tVal: 0.8, z: 1.76 },
            { tVal: 1.0, z: 2.20 }
          ];

          // 4A. Back translucent cone shell, back meridians, & 5 layer-by-layer lofted back rings
          if (pConeLoft > 0.01) {
            var curTopT = CONE_TMAX * pConeLoft;
            var curTopR = CONE_SLOPE * curTopT;
            var coneDim = lerp(1.0, 0.44, pVSlice);

            var leftRim = P.proj(-Math.cos(yaw) * curTopR, Math.sin(yaw) * curTopR, curTopT);
            var rightRim = P.proj(Math.cos(yaw) * curTopR, -Math.sin(yaw) * curTopR, curTopT);

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(origPt.x, origPt.y);
            ctx.lineTo(leftRim.x, leftRim.y);
            for (var bi = 0; bi <= 32; bi++) {
              var ba = Math.PI - yaw - (bi / 32) * Math.PI;
              var bp = P.proj(Math.cos(ba) * curTopR, Math.sin(ba) * curTopR, curTopT);
              ctx.lineTo(bp.x, bp.y);
            }
            ctx.lineTo(origPt.x, origPt.y);
            ctx.closePath();
            var bodyGrad = ctx.createLinearGradient(leftRim.x, leftRim.y, rightRim.x, rightRim.y);
            bodyGrad.addColorStop(0, 'rgba(56,189,248,' + (0.16 * coneDim).toFixed(3) + ')');
            bodyGrad.addColorStop(0.5, 'rgba(34,211,238,' + (0.07 * coneDim).toFixed(3) + ')');
            bodyGrad.addColorStop(1, 'rgba(167,139,250,' + (0.16 * coneDim).toFixed(3) + ')');
            ctx.fillStyle = bodyGrad;
            ctx.fill();
            ctx.restore();

            for (var mbi = 0; mbi < 12; mbi++) {
              var mba = (mbi / 12) * Math.PI * 2;
              if (Math.sin(mba + yaw) < 0) continue;
              var mbp = P.proj(Math.cos(mba) * curTopR, Math.sin(mba) * curTopR, curTopT);
              ctx.save();
              ctx.strokeStyle = 'rgba(56,189,248,' + (0.18 * coneDim).toFixed(3) + ')';
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(origPt.x, origPt.y); ctx.lineTo(mbp.x, mbp.y); ctx.stroke();
              ctx.restore();
            }

            for (var rbi = 0; rbi < ringLayers.length; rbi++) {
              var rz = ringLayers[rbi].z;
              if (rz > curTopT + 0.01) continue;
              var rApp = clamp01((curTopT - rz + 0.16) / 0.16);
              strokeConeRingHalf(rz, CONE_SLOPE * rz, true,
                'rgba(56,189,248,' + (0.28 * rApp * coneDim).toFixed(3) + ')', 1.05);
            }

            if (pConeLoft > 0.02 && pConeLoft < 0.99) {
              strokeConeRingHalf(curTopT, curTopR, true, 'rgba(247,183,49,0.58)', 1.9);
            }
          }

          // 4B. Vertical upper-bound axis t_1 >= 0 + live layer ticks (0.2..1.0 in Act 4!)
          if (act4AxisA > 0.01) {
            var tTop = P.proj(0, 0, T_AXIS_TOP * act4AxisA);
            drawArrow(ctx, origPt.x, origPt.y, tTop.x, tTop.y, 'rgba(226,232,240,0.80)', 1.65, 8);
            if (act4AxisA > 0.55) {
              drawMathClean(ctx, '$t_1 \\ge 0$', tTop.x, Math.max(20, tTop.y - 16), {
                size: 12.5, color: C.text, align: 'center', alpha: seg(act4AxisA, 0.55, 1.0)
              });
            }

            // Show subtle glowing height ticks 0.2, 0.6, 1.0 as rings pass during Act 4 lofting
            var tickA = pLinearBridge;
            if (tickA > 0.02 && pConeLoft > 0.05) {
              var curTopZ = CONE_TMAX * pConeLoft;
              var showTicks = [0, 2, 4]; // 0.2, 0.6, 1.0 cleanly spaced along t_1 axis!
              for (var sti = 0; sti < showTicks.length; sti++) {
                var rl = ringLayers[showTicks[sti]];
                if (rl.z > curTopZ + 0.02) continue;
                var tp = P.proj(0, 0, rl.z);
                ctx.save();
                ctx.globalAlpha = tickA * 0.85;
                ctx.strokeStyle = C.cyan;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(tp.x - 4, tp.y);
                ctx.lineTo(tp.x + 4, tp.y);
                ctx.stroke();
                ctx.restore();
                drawMathClean(ctx, '$' + rl.tVal.toFixed(1) + '$', tp.x + 12, tp.y, {
                  size: 9.8, color: C.cyan, align: 'left', alpha: tickA * 0.85, backdrop: true
                });
              }
            }
          }

          // 5A. Act 5 Stage 1: Golden Light Blade Vertically Slices Cone (Vertical Slice = Act 2 V-Tip!)
          var dUx = -0.8;
          var dUy = 0.6;
          if (pVSlice > 0.01) {
            var vMaxR = CONE_SLOPE * CONE_TMAX * pVSlice;
            var vMaxZ = CONE_TMAX * pVSlice;
            var vLeft = P.proj(dUx * vMaxR, dUy * vMaxR, vMaxZ);
            var vRight = P.proj(-dUx * vMaxR, -dUy * vMaxR, vMaxZ);
            var vTopMid = P.proj(0, 0, vMaxZ);

            ctx.save();
            ctx.globalAlpha = pVSlice * 0.92;
            var slGrad = ctx.createLinearGradient(0, vTopMid.y, 0, origPt.y);
            slGrad.addColorStop(0, 'rgba(247,183,49,0.06)');
            slGrad.addColorStop(0.55, 'rgba(247,183,49,0.16)');
            slGrad.addColorStop(1, 'rgba(247,183,49,0.24)');
            ctx.fillStyle = slGrad;
            ctx.beginPath();
            ctx.moveTo(origPt.x, origPt.y);
            ctx.lineTo(vLeft.x, vLeft.y);
            ctx.lineTo(vRight.x, vRight.y);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = C.gold;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'miter';
            ctx.lineWidth = 8.0;
            ctx.globalAlpha = 0.26 * pVSlice;
            ctx.beginPath(); ctx.moveTo(vLeft.x, vLeft.y); ctx.lineTo(origPt.x, origPt.y); ctx.lineTo(vRight.x, vRight.y); ctx.stroke();

            ctx.lineWidth = 3.0;
            ctx.globalAlpha = 0.98 * pVSlice;
            ctx.stroke();
            ctx.restore();
          }

          // 5B. Act 5 Stage 2: Cyan Horizontal Circular Cross-Section Disk Pulses Bright (= Act 3 2D Disk!)
          var ahaZ = 1.62;
          var ahaR = CONE_SLOPE * ahaZ;
          if (pHorizAha > 0.01) {
            ctx.save();
            ctx.globalAlpha = pHorizAha;
            ctx.beginPath();
            for (var hi = 0; hi <= 64; hi++) {
              var ha = (hi / 64) * Math.PI * 2;
              var hp = P.proj(Math.cos(ha) * ahaR, Math.sin(ha) * ahaR, ahaZ);
              if (hi === 0) ctx.moveTo(hp.x, hp.y);
              else ctx.lineTo(hp.x, hp.y);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(34,211,238,0.20)';
            ctx.fill();
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.restore();
          }

          // 4C. Front translucent cone shell, front meridians, & 5 front horizontal rings
          if (pConeLoft > 0.01) {
            var curTopT2 = CONE_TMAX * pConeLoft;
            var curTopR2 = CONE_SLOPE * curTopT2;
            var coneDim2 = lerp(1.0, 0.44, pVSlice);

            for (var mfi = 0; mfi < 12; mfi++) {
              var mfa = (mfi / 12) * Math.PI * 2;
              if (Math.sin(mfa + yaw) >= 0) continue;
              var mfp = P.proj(Math.cos(mfa) * curTopR2, Math.sin(mfa) * curTopR2, curTopT2);
              ctx.save();
              ctx.strokeStyle = 'rgba(125,211,252,' + (0.30 * coneDim2).toFixed(3) + ')';
              ctx.lineWidth = 1.1;
              ctx.beginPath(); ctx.moveTo(origPt.x, origPt.y); ctx.lineTo(mfp.x, mfp.y); ctx.stroke();
              ctx.restore();
            }

            var sLeft = P.proj(-Math.cos(yaw) * curTopR2, Math.sin(yaw) * curTopR2, curTopT2);
            var sRight = P.proj(Math.cos(yaw) * curTopR2, -Math.sin(yaw) * curTopR2, curTopT2);
            ctx.save();
            ctx.strokeStyle = 'rgba(56,189,248,' + (0.82 * coneDim2).toFixed(3) + ')';
            ctx.lineWidth = 1.9;
            ctx.beginPath(); ctx.moveTo(sLeft.x, sLeft.y); ctx.lineTo(origPt.x, origPt.y); ctx.lineTo(sRight.x, sRight.y); ctx.stroke();
            ctx.restore();

            for (var rfi = 0; rfi < ringLayers.length; rfi++) {
              var rzf = ringLayers[rfi].z;
              if (rzf > curTopT2 + 0.01) continue;
              var rApp2 = clamp01((curTopT2 - rzf + 0.16) / 0.16);
              var isTopRing = rfi === ringLayers.length - 1;
              strokeConeRingHalf(rzf, CONE_SLOPE * rzf, false,
                isTopRing
                  ? 'rgba(125,211,252,' + (0.88 * rApp2 * coneDim2).toFixed(3) + ')'
                  : 'rgba(56,189,248,' + (0.50 * rApp2 * coneDim2).toFixed(3) + ')',
                isTopRing ? 1.9 : 1.2);
            }

            if (pConeLoft > 0.02 && pConeLoft < 0.99) {
              strokeConeRingHalf(curTopT2, curTopR2, false, 'rgba(247,183,49,0.95)', 2.4);
            }
          }

          // 5C. Crisis Crimson Marble Climbs Outer Cone Wall & Locks at t_1 = ||x_t*||_2!
          if (pConeClimb > 0.01) {
            var climbZ = ahaZ * pConeClimb;
            var climbR = CONE_SLOPE * climbZ;
            var orbPt = P.proj(dUx * climbR, dUy * climbR, climbZ);
            var floorPt = P.proj(dUx * climbR, dUy * climbR, 0);
            var axisPt = P.proj(0, 0, climbZ);

            ctx.save();
            ctx.strokeStyle = C.red;
            ctx.lineWidth = 3.8;
            ctx.globalAlpha = 0.92;
            ctx.beginPath();
            ctx.moveTo(origPt.x, origPt.y);
            ctx.lineTo(orbPt.x, orbPt.y);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(252,165,165,0.82)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(axisPt.x, axisPt.y);
            ctx.lineTo(orbPt.x, orbPt.y);
            ctx.lineTo(floorPt.x, floorPt.y);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = C.red;
            ctx.beginPath(); ctx.arc(floorPt.x, floorPt.y, 3.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = C.gold;
            ctx.beginPath(); ctx.arc(axisPt.x, axisPt.y, 3.0, 0, Math.PI * 2); ctx.fill();

            var pulse = 1.1 + 0.22 * Math.sin(p * Math.PI * 18);
            drawGlowOrb(ctx, orbPt.x, orbPt.y, 7.2, C.red, pulse);
            ctx.restore();

            if (pConeClimb > 0.45) {
              var orbLblA = seg(pConeClimb, 0.45, 0.90);
              drawMathClean(ctx, '$t_1 = \\|x_t^*\\|_2$', Math.max(118, orbPt.x - 22), orbPt.y - 4, {
                size: 12, color: C.red, align: 'right', alpha: orbLblA, backdrop: true
              });
            }
          }

          // -----------------------------------------------------------------
          // Right-Flank Clean Math Annotations (ZERO PPT boxes!)
          // Act 4: Linearization Bridge -> Act 5: Grand Unification + SOCP End-Game Formula
          // -----------------------------------------------------------------
          if (pLinearBridge > 0.02) {
            drawTextClean(ctx, '上镜图线性化（Lorentz 锥）', 432, 92, {
              size: 12, color: C.gold, align: 'left', alpha: pLinearBridge
            });
            drawMathClean(ctx, '$\\rho\\sqrt{x_1^2 + x_2^2} \\;\\Rightarrow\\; \\rho\\,t_1$', 432, 126, {
              size: 13.2, color: C.cyan, align: 'left', alpha: pLinearBridge
            });
            drawMathClean(ctx, '$(x_{\\text{fut}}, x_{\\text{put}}, t_1) \\in \\mathcal{Q}^3$', 432, 166, {
              size: 13.0, color: C.text, align: 'left', alpha: pLinearBridge
            });
            drawMathClean(ctx, '水平截面半径 $r = t_1$', 432, 206, {
              size: 11.5, color: C.muted, align: 'left', alpha: pLinearBridge * seg(pConeLoft, 0.15, 0.55)
            });
          }

          if (pVSlice > 0.30) {
            drawTextClean(ctx, '纵切面 = Act 2 一维不可微折线', 432, 114, {
              size: 12.2, color: C.gold, align: 'left', alpha: seg(pVSlice, 0.30, 0.85)
            });
          }
          if (pHorizAha > 0.25) {
            drawTextClean(ctx, '横截面 = Act 3 二维对偶范数球', 432, 146, {
              size: 12.2, color: C.cyan, align: 'left', alpha: seg(pHorizAha, 0.25, 0.85)
            });
          }
          if (pFinalFormula > 0.02) {
            drawMathClean(ctx, '$\\|x_t\\|_2 \\le t_1,\\; \\|x_{t+1}\\|_2 \\le t_2$', 432, 206, {
              size: 12.8, color: C.text, align: 'left', alpha: pFinalFormula
            });
            drawMathClean(ctx, '$\\Rightarrow\\;\\text{SOCP 内点法毫秒全局最优 ✓}$', 432, 240, {
              size: 12.8, color: C.emerald, align: 'left', alpha: pFinalFormula
            });
          }

          ctx.restore();
        }

        if (shake && typeof shake.restore === 'function') shake.restore();

        // Subtle crimson edge-vignette pulse right at Act 2 & Act 3 breakouts
        var vigInt = 0;
        if (pAct2Break > 0.005 && pAct2Break < 0.995) {
          vigInt = Math.max(vigInt, Math.sin(pAct2Break * Math.PI) * 0.58);
        }
        if (pAct3Break > 0.005 && pAct3Break < 0.995) {
          vigInt = Math.max(vigInt, Math.sin(pAct3Break * Math.PI) * 0.78);
        }
        if (vigInt > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, W, H, vigInt, '#ef4444');
        }

        if (cam && typeof cam.reset === 'function') cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
