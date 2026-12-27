/**
 * Scene 53 (#w-master-socp-objective): 完整两期 DRO-CVaR 目标函数总装配
 * Section 3.3 Unified Master Script (Wave R23E Rebuild) — 3-Act, 26.0s 3Blue1Brown Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：无缝承接 s68 的标准 SOCP 目标 min c^T y，用全章统一符号展开四项线性凸目标，
 * 回扣 s66 的二维圆角 KKT 圆盘门控（门槛 0.0516），并在尖点 V 形二阶锥 Q^3 交线性半空间中
 * 展示内点法收敛至原始最优权重 x_t^{raw}，最终展开 608x616 稀疏矩阵蓝图交棒 s35。
 *
 * Act 1 (p = 0.00..0.38, 9.88s): 从 s68 标准 SOCP min c^T y 无缝展开四项线性目标
 *   - 0.00..0.055: Direct handoff from s68 closing formula min_{y in R^616} c^T y at (390, 150).
 *   - Unfolds into 4 unified-notation linear components (x_t, x_{t+1}, u_t^±, u_{t+1}^±,
 *     beta_{cost2} = 0.80, beta_{roll} = 1.00, rho = 0.05):
 *     ① 两期 CVaR (0.25/0.75)  ② 两期 L1 换手  ③ 展期平旧  ④ 上境图范数 rho(t_1 + 0.80 t_2).
 *
 * Act 2 (p = 0.38..0.64, 6.76s): 回扣 s66 二维圆角 KKT 圆盘门控（门槛 0.0516）
 *   - 2D gradient plane with turnover-adjusted rounded disk (radius 0.0516) + Q-II position inset.
 *   - Calm: ||g||_2 = 0.018 < 0.0516 => g + v = 0 => x_t^{raw} = (0, 0) locked at origin.
 *   - Crisis: ||g||_2 = 0.072 > 0.0516 pierces rim (drawImpactFlash + mild shake) => x_t^{raw}
 *     launches along -g into Quadrant II (short futures, long puts).
 *
 * Act 3 (p = 0.64..1.00, 9.36s): 尖点 V 形二阶锥交线性墙 -> x_t^{raw} -> 608x616 蓝图交棒 s35
 *   - Sharp-apex GOLD V-cone Q^3 (ZERO smooth parabolic bowl!) intersected by 30% margin planar
 *     walls & CRIMSON CVaR epigraph half-space -> 18-dot IVORY interior-point central path converges
 *     to unique global optimum x_t^{raw} (glossed as pre-hysteresis raw optimal weights).
 *   - 0.93..1.00: Unfolds 608x616 sparse matrix block silhouette handing off smoothly into s35.
 *
 * Registers: window.SCENE_STUDIO['w-master-socp-objective']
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
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    lime: '#a3e635',
    limeBright: '#d9f99d',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    slate: '#94a3b8',
    slateBright: '#cbd5e1',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    { p0: 0.000, p1: 0.140, text: '承接上一幕的标准 SOCP 目标 $\\min c^\\top y$——这里 $y$ 是汇总全部 $616$ 个变量的决策向量——先展开第 ① 项两期尾部风险：$0.25\\,\\text{CVaR}_5 + 0.75\\,\\text{CVaR}_{10}$。' },
    { p0: 0.140, p1: 0.270, text: '接着装配第 ② 项绝对值求和形式的 $L_1$ 换手成本（拆为 $u_t^\\pm, u_{t+1}^\\pm$，次期折扣 $\\beta_{\\text{cost2}}=0.80$），以及第 ③ 项展期平旧成本（$\\beta_{\\text{roll}}=1.00$）。' },
    { p0: 0.270, p1: 0.380, text: '最后拼入第 ④ 项上境图范数惩罚 $\\rho(t_1 + 0.80\\,t_2)$，四项全部线性化，合成为唯一的凸优化目标。' },
    { p0: 0.380, p1: 0.510, text: '回头再看二维 KKT 圆角圆盘门控：门槛为 $0.0516$，平静期梯度 $\\|g\\|_2 = 0.018$ 落在盘内被完全抵消，仓位精确锁零。' },
    { p0: 0.510, p1: 0.640, text: '危机期梯度冲到 $\\|g\\|_2 = 0.072$ 突破圆盘边界，残余梯度立刻推动原始解 $x_t^{\\text{raw}}$ 沿 $-g$ 进入第 II 象限建仓。' },
    { p0: 0.640, p1: 0.780, text: '从几何上看，可行域是带尖点的金色二阶锥 $\\mathcal{Q}^3$、$30\\%$ 保证金墙，以及线性不等式切出的 CVaR 半空间的交集——绝非处处光滑的抛物面。' },
    { p0: 0.780, p1: 0.925, text: '内点法沿着中心路径在几毫秒内收敛到唯一全局最优 $x_t^{\\text{raw}}$，也就是送入外层滞回过滤前的原始求解权重。' },
    { p0: 0.925, p1: 1.010, text: '全部 $616$ 个变量与 $608$ 条约束排开后是一张极度稀疏的矩阵蓝图，下一幕看求解器如何逐块装配并借助块消元大幅提速。' }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Canvas Helpers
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
    var hr = r * 3.1;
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

  // Draw sleek miniature 3D GOLD cone glyph (used in Act 1 block ④)
  function drawMiniGoldCone(ctx, apexX, apexY, height, rx, ry, alpha) {
    if (alpha <= 0.01) return;
    var topY = apexY - height;
    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = 'rgba(247,183,49,0.12)';
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(apexX - rx, topY);
    ctx.lineTo(apexX + rx, topY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(apexX - rx, topY);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(apexX + rx, topY);
    ctx.stroke();

    // Top ellipse rim
    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (var i = 0; i <= 32; i++) {
      var ang = (i / 32) * Math.PI * 2;
      var ex = apexX + Math.cos(ang) * rx;
      var ey = topY + Math.sin(ang) * ry;
      if (i === 0) ctx.moveTo(ex, ey);
      else ctx.lineTo(ex, ey);
    }
    ctx.stroke();

    ctx.restore();
  }

  // Trace Minkowski sum boundary of disk(r) + box([-bx,bx] x [-by,by]) centered at (cx, cy)
  function traceRoundedKktBoundary(ctx, cx, cy, rDisk, bx, by) {
    var steps = 96;
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var ang = (i / steps) * Math.PI * 2;
      var ux = Math.cos(ang);
      var uy = Math.sin(ang);
      var sx = ux >= 0 ? bx : -bx;
      var sy = uy >= 0 ? by : -by;
      var px = cx + ux * rDisk + sx;
      var py = cy - (uy * rDisk + sy);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-master-socp-objective'] = function (el) {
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

        // Subtle radial atmosphere gradient
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.000..0.380): Unfold s68 min c^T y into 4 Unified Terms
        // =====================================================================
        if (p < 0.380) {
          var act1Out = 1 - easeInOutCubic(seg(p, 0.362, 0.379));

          // Seamless handoff from s68 at (390, 150), gliding up to (390, 44) over 0.050..0.100
          var glideT = easeInOutCubic(seg(p, 0.050, 0.100));
          var heroY = lerp(150, 44, glideT);
          var heroSz = lerp(17.5, 14.5, glideT);

          drawM(ctx, '$\\min_{y \\in \\mathbb{R}^{616}}\\; c^\\top y$', 390, heroY, {
            size: heroSz, color: C.ivory, align: 'center', alpha: act1Out, weight: 'bold'
          });

          // Brief s68 ledger subtitle during 0.000..0.058
          var sub68A = (1 - easeInOutCubic(seg(p, 0.044, 0.062))) * act1Out;
          if (sub68A > 0.01) {
            drawM(ctx, '616 连续变量 · 608 主约束 · 标准 SOCP 总目标展开', 390, 188, {
              size: 12.0, color: C.goldBright, align: 'center', alpha: sub68A
            });
          }

          // 4 unified-notation objective columns (borderless, crisp colored top accent lines)
          var cols = [
            {
              x: 112, t0: 0.092, t1: 0.145, color: C.crimson, bright: C.crimsonBright,
              heading: '① 两期尾部风险',
              line1: '$0.25\\,\\text{CVaR}_5 + 0.75\\,\\text{CVaR}_{10}$',
              line2: '$\\eta_5, z_{5,s},\\; \\eta_{10}, z_{10,s}$',
              note: '5 日 / 10 日权重'
            },
            {
              x: 300, t0: 0.148, t1: 0.200, color: C.lime, bright: C.limeBright,
              heading: '② 两期 $L_1$ 换手',
              line1: '$\\alpha c^\\top(u_t^+ + u_t^-)$',
              line2: '$+\\,0.80\\,\\alpha c^\\top(u_{t+1}^+ + u_{t+1}^-)$',
              note: '$\\beta_{\\text{cost2}} = 0.80$'
            },
            {
              x: 490, t0: 0.204, t1: 0.256, color: C.orange, bright: C.orangeBright,
              heading: '③ 展期平旧成本',
              line1: '$\\beta_{\\text{roll}}\\,c_{\\text{roll}}^\\top |x_t^{\\text{old}}|$',
              line2: '$\\beta_{\\text{roll}} = 1.00$',
              note: '$T{-}6$ 强制平旧'
            },
            {
              x: 672, t0: 0.260, t1: 0.312, color: C.gold, bright: C.goldBright,
              heading: '④ 上境图范数惩罚',
              line1: '$\\rho(t_1 + 0.80\\,t_2)$',
              line2: '$\\rho = 0.05,\\; \\|x_k\\|_2 \\le t_k$',
              note: '两只独立三维锥 $\\mathcal{Q}^3$'
            }
          ];

          for (var ci = 0; ci < cols.length; ci++) {
            var col = cols[ci];
            var ca = easeOutCubic(seg(p, col.t0, col.t1)) * act1Out;
            if (ca <= 0.01) continue;

            ctx.save();
            ctx.globalAlpha = ca;

            // Fan-out connector ray from top min c^T y down to column hairline
            ctx.strokeStyle = col.color;
            ctx.globalAlpha = ca * 0.36;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(390, 62);
            ctx.quadraticCurveTo(lerp(390, col.x, 0.5), 82, col.x, 102);
            ctx.stroke();

            // Sleek horizontal accent hairline (ZERO box/border)
            ctx.globalAlpha = ca;
            ctx.strokeStyle = col.color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(col.x - 62, 104);
            ctx.lineTo(col.x + 62, 104);
            ctx.stroke();

            drawM(ctx, col.heading, col.x, 124, {
              size: 12.2, color: col.bright, align: 'center', weight: 'bold'
            });
            drawM(ctx, col.line1, col.x, 158, {
              size: ci === 0 ? 11.2 : 11.8, color: col.bright, align: 'center'
            });
            drawM(ctx, col.line2, col.x, 190, {
              size: ci === 1 ? 10.8 : 11.2, color: C.slateBright, align: 'center'
            });
            drawM(ctx, col.note, col.x, 218, {
              size: 10.6, color: C.muted, align: 'center'
            });

            // Minimal signature micro-visual under each column (no cards)
            if (ci === 0) {
              var barHeights = [10, 14, 18, 26, 34];
              for (var bi = 0; bi < barHeights.length; bi++) {
                ctx.fillStyle = bi >= 3 ? C.crimson : 'rgba(148,163,184,0.35)';
                ctx.fillRect(col.x - 24 + bi * 10, 272 - barHeights[bi], 6, barHeights[bi]);
              }
            } else if (ci === 1) {
              drawArrow(ctx, col.x - 28, 256, col.x - 6, 256, C.limeBright, 1.8, 5.5);
              drawArrow(ctx, col.x + 28, 256, col.x + 6, 256, C.lime, 1.8, 5.5);
            } else if (ci === 2) {
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = C.orange;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(col.x - 26, 256);
              ctx.lineTo(col.x + 26, 256);
              ctx.stroke();
              setDashSafe(ctx, []);
              drawGlowDot(ctx, col.x, 256, 3.6, C.orangeBright, 0.45);
            } else if (ci === 3) {
              drawMiniGoldCone(ctx, col.x - 16, 270, 28, 12, 4, ca);
              drawMiniGoldCone(ctx, col.x + 16, 270, 23, 10, 3.4, ca);
            }

            // Plus signs between adjacent columns
            if (ci < 3) {
              var nextCol = cols[ci + 1];
              var plusA = easeOutCubic(seg(p, nextCol.t0, nextCol.t1)) * act1Out;
              if (plusA > 0.01) {
                drawM(ctx, '$+$', (col.x + nextCol.x) * 0.5, 158, {
                  size: 15.0, color: C.muted, align: 'center', alpha: plusA
                });
              }
            }

            ctx.restore();
          }

          // Bottom unified master assembly summary (enters 0.305..0.342)
          var sum1A = easeOutCubic(seg(p, 0.305, 0.340)) * act1Out;
          if (sum1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = sum1A;

            // Subtle converging guide rails from all 4 columns into master sum
            ctx.strokeStyle = 'rgba(247,183,49,0.28)';
            ctx.lineWidth = 1.1;
            for (var gi = 0; gi < cols.length; gi++) {
              ctx.beginPath();
              ctx.moveTo(cols[gi].x, 282);
              ctx.quadraticCurveTo(lerp(cols[gi].x, 390, 0.55), 302, 390, 314);
              ctx.stroke();
            }

            drawM(ctx, '$c^\\top y = \\text{① 两期 CVaR} + \\text{② 换手}(u_t^\\pm, u_{t+1}^\\pm) + \\text{③ 展期} + \\text{④ }\\rho(t_1 + 0.80\\,t_2)$', 390, 338, {
              size: 12.2, color: C.ivory, align: 'center', weight: 'bold'
            });
            drawM(ctx, '四项全线性化 $\\Rightarrow$ 严格凸目标，唯一全局最优', 390, 374, {
              size: 12.0, color: C.goldBright, align: 'center'
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 2 (p = 0.380..0.640): 2D Rounded KKT Disk Gate (Threshold 0.0516)
        // =====================================================================
        if (p >= 0.380 && p < 0.640) {
          var act2In = easeOutCubic(seg(p, 0.382, 0.405));
          var act2Out = 1 - easeInOutCubic(seg(p, 0.622, 0.639));
          var act2A = act2In * act2Out;

          // Growth from calm ||g||_2 = 0.018 to crisis ||g||_2 = 0.072 along (0.8, -0.6)
          var crisisT = easeInOutCubic(seg(p, 0.506, 0.548));
          var gNorm = lerp(0.018, 0.072, crisisT);
          var THRESH = 0.0516;
          var isCrisis = gNorm > THRESH;

          // Impact shake when g pierces the 0.0516 rim (p = 0.526..0.556)
          var pierceFlash = seg(p, 0.526, 0.558);
          var shakeImp = (pierceFlash > 0.01 && pierceFlash < 0.99) ? Math.sin(pierceFlash * Math.PI) : 0;
          var shakeObj = null;
          if (shakeImp > 0.01 && typeof root.applyImpactShake === 'function') {
            shakeObj = root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 1.6, freq: 38 });
          }

          ctx.save();
          ctx.globalAlpha = act2A;

          // Top banner
          drawM(ctx, '二维 KKT 原点门控：次微分圆角圆盘（门槛 $\\rho + \\alpha c \\approx 0.0516$）', 390, 30, {
            size: 13.0, color: C.text, align: 'center', weight: 'bold'
          });

          // Left 2D gradient plane centered at (228, 236), scale 2050 px/unit
          var gCx = 228;
          var gCy = 236;
          var gScale = 2050;
          var rDro = 0.05 * gScale;       // 102.5 px
          var bxTurn = 0.00115 * gScale;  // 2.36 px (exaggerated subtly to 6px visually for clear rounded rim)
          var byTurn = 0.0012 * gScale;
          var bxVis = 5.5;
          var byVis = 5.8;
          var rEff = THRESH * gScale;     // 105.8 px

          // Feasible Q-II tint (x_fut <= 0, x_put >= 0)
          ctx.fillStyle = 'rgba(52,211,153,0.045)';
          ctx.fillRect(gCx - 168, gCy - 156, 168, 156);

          // Axes
          drawArrow(ctx, gCx - 170, gCy, gCx + 174, gCy, C.axis, 1.2, 6);
          drawArrow(ctx, gCx, gCy + 152, gCx, gCy - 160, C.axis, 1.2, 6);
          drawM(ctx, '$g_{\\text{fut}}$', gCx + 178, gCy, { size: 11.2, color: C.muted, align: 'left' });
          drawM(ctx, '$g_{\\text{put}}$', gCx, gCy - 170, { size: 11.2, color: C.muted, align: 'center' });

          // Outer Minkowski-sum rounded disk (0.0516, GOLD-LIME)
          traceRoundedKktBoundary(ctx, gCx, gCy, rDro, bxVis, byVis);
          ctx.fillStyle = 'rgba(247,183,49,0.08)';
          ctx.fill();
          ctx.strokeStyle = C.lime;
          ctx.lineWidth = 2.0;
          ctx.stroke();

          // Inner pure DRO disk (0.05, dashed GOLD)
          setDashSafe(ctx, [4, 3]);
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(gCx, gCy, rDro, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Disk radius label cleanly outside top-right rim
          drawM(ctx, '门槛 $0.0516$', gCx + 84, gCy - 98, {
            size: 11.4, color: C.limeBright, align: 'left', halo: true
          });

          // Gradient vector g along direction (+0.8, -0.6) -> down-right in canvas coords (dy positive!)
          var ux = 0.8;
          var uyCanvas = 0.6; // -0.6 in math y => +0.6 in canvas y
          var gPxLen = gNorm * gScale;
          var gxEnd = gCx + ux * gPxLen;
          var gyEnd = gCy + uyCanvas * gPxLen;

          // Opposing support vector v = -g clamped at rim length rEff (along (-0.8, +0.6) -> up-left)
          var vPxLen = Math.min(gPxLen, rEff);
          var vxEnd = gCx - ux * vPxLen;
          var vyEnd = gCy - uyCanvas * vPxLen;

          // Draw opposing GOLD support vector v
          drawArrow(ctx, gCx, gCy, vxEnd, vyEnd, C.goldBright, 2.4, 7.2);
          drawM(ctx, isCrisis ? '$v^*$（卡死边界）' : '$v = -g$', vxEnd - 8, vyEnd - 12, {
            size: 11.4, color: C.goldBright, align: 'right', halo: true
          });

          // Draw ORANGE/CRIMSON gradient vector g
          var gCol = isCrisis ? C.crimson : C.orange;
          drawArrow(ctx, gCx, gCy, gxEnd, gyEnd, gCol, 2.6, 7.6);
          drawM(ctx, '$g$', gxEnd + 10, gyEnd + 6, {
            size: 12.6, color: isCrisis ? C.crimsonBright : C.orangeBright, align: 'left', weight: 'bold', halo: true
          });

          // Residual outside rim when crisis breakthrough occurs
          if (isCrisis) {
            var rimX = gCx + ux * rEff;
            var rimY = gCy + uyCanvas * rEff;
            setDashSafe(ctx, [4, 3]);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(rimX, rimY);
            ctx.lineTo(gxEnd, gyEnd);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawGlowDot(ctx, rimX, rimY, 4.2, C.crimsonBright, 0.55);

            if (pierceFlash > 0.01 && pierceFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, rimX, rimY, 32, pierceFlash, { color: C.crimson, sparks: 10 });
            }
          }

          drawGlowDot(ctx, gCx, gCy, 3.6, C.ivory, 0.35);

          // --- Right-top strictly synchronized status text (ZERO visual-text contradiction!) ---
          var calmTxtA = (1 - easeInOutCubic(seg(p, 0.506, 0.522))) * act2A;
          if (!isCrisis && calmTxtA > 0.01) {
            drawM(ctx, '平静期：$\\|g\\|_2 = 0.018 < 0.0516$', 454, 96, {
              size: 13.0, color: C.orangeBright, align: 'left', alpha: calmTxtA, weight: 'bold'
            });
            drawM(ctx, '次微分圆盘完全抵消：$g + v = 0$', 454, 130, {
              size: 12.0, color: C.goldBright, align: 'left', alpha: calmTxtA
            });
            drawM(ctx, '$x_t^{\\text{raw}} = (0,\\ 0)$（精确锁零）', 454, 164, {
              size: 12.8, color: C.emeraldBright, align: 'left', alpha: calmTxtA, weight: 'bold'
            });
          }

          var crisisTxtA = easeOutCubic(seg(p, 0.530, 0.554)) * act2A;
          if (isCrisis && crisisTxtA > 0.01) {
            drawM(ctx, '危机期：$\\|g\\|_2 = 0.072 > 0.0516$', 454, 96, {
              size: 13.0, color: C.crimsonBright, align: 'left', alpha: crisisTxtA, weight: 'bold'
            });
            drawM(ctx, '突破圆盘边界：$-g$ 驱动建仓', 454, 130, {
              size: 12.0, color: C.orangeBright, align: 'left', alpha: crisisTxtA
            });
            drawM(ctx, '$x_t^{\\text{raw}}$ 沿 $-g$ 冲入第 II 象限', 454, 164, {
              size: 12.6, color: C.emeraldBright, align: 'left', alpha: crisisTxtA, weight: 'bold'
            });
          }

          // --- Right-bottom mini position plane (Q-II activation strictly gated on gNorm > 0.0516) ---
          var pCx = 618;
          var pCy = 326;
          ctx.fillStyle = 'rgba(52,211,153,0.06)';
          ctx.fillRect(pCx - 96, pCy - 88, 96, 88);

          drawArrow(ctx, pCx - 98, pCy, pCx + 82, pCy, C.axis, 1.1, 5.5);
          drawArrow(ctx, pCx, pCy + 64, pCx, pCy - 92, C.axis, 1.1, 5.5);
          drawM(ctx, '$x_{\\text{fut}}$', pCx + 86, pCy, { size: 10.6, color: C.muted, align: 'left' });
          drawM(ctx, '$x_{\\text{put}}$', pCx, pCy - 102, { size: 10.6, color: C.muted, align: 'center' });
          drawM(ctx, '第 II 象限（空期买沽）', pCx - 10, pCy - 74, {
            size: 10.4, color: C.emerald, align: 'right'
          });

          // Move EMERALD x_t^{raw} off origin ONLY after gNorm > 0.0516
          var posMoveT = isCrisis ? easeOutCubic(clamp01((gNorm - THRESH) / (0.072 - THRESH))) : 0;
          var posX = pCx - 66 * posMoveT;
          var posY = pCy - 49.5 * posMoveT;

          if (posMoveT > 0.04) {
            drawArrow(ctx, pCx, pCy, posX, posY, C.emerald, 2.0, 6.5);
          }
          drawGlowDot(ctx, posX, posY, 5.2, C.emeraldBright, 0.55);
          drawM(ctx, isCrisis ? '$x_t^{\\text{raw}} \\neq 0$' : '$x_t^{\\text{raw}} = 0$',
            isCrisis ? posX - 10 : pCx + 12,
            isCrisis ? posY + 14 : pCy + 18, {
              size: 11.6, color: C.emeraldBright, align: isCrisis ? 'right' : 'left', weight: 'bold', halo: true
            });

          ctx.restore();
          if (shakeObj) shakeObj.restore(ctx);
        }

        // =====================================================================
        // ACT 3A (p = 0.640..0.934): Sharp V-Apex GOLD Cone Q^3 & Linear Walls
        // ZERO smooth parabolic bowl! True V-shaped Lorentz cone cross-section!
        // =====================================================================
        if (p >= 0.640 && p < 0.936) {
          var act3In = easeOutCubic(seg(p, 0.642, 0.668));
          var act3Out = 1 - easeInOutCubic(seg(p, 0.916, 0.934));
          var act3A = act3In * act3Out;

          ctx.save();
          ctx.globalAlpha = act3A;

          // Top banner
          drawM(ctx, '尖点二阶锥 $\\mathcal{Q}^3$ $\\cap$ 线性约束墙 $\\Rightarrow$ 内点法收敛至 $x_t^{\\text{raw}}$', 390, 30, {
            size: 13.0, color: C.text, align: 'center', weight: 'bold'
          });

          // Geometric stage: Sharp V-apex cone centered at apex (256, 356)
          var apexX = 256;
          var apexY = 356;
          var coneH = 248;  // top y = 108
          var coneRx = 148; // half-width at top (left x=108, right x=404)
          var coneRy = 28;  // perspective ellipse ry

          // 30% Margin vertical planar walls at x = 142 and x = 370 (cutting the cone symmetrically)
          var wallL = 142;
          var wallR = 370;
          var wallsA = easeOutCubic(seg(p, 0.665, 0.705));

          // 1. Sharp GOLD 3D Lorentz cone wireframe + razor-sharp V silhouette (NO curved bottom!)
          ctx.fillStyle = 'rgba(247,183,49,0.075)';
          ctx.beginPath();
          ctx.moveTo(apexX, apexY);
          ctx.lineTo(apexX - coneRx, apexY - coneH);
          ctx.lineTo(apexX + coneRx, apexY - coneH);
          ctx.closePath();
          ctx.fill();

          // Horizontal perspective latitude rings on cone
          var ringFracs = [0.30, 0.56, 0.80, 1.00];
          for (var ri = 0; ri < ringFracs.length; ri++) {
            var rf = ringFracs[ri];
            var ryPos = apexY - coneH * rf;
            var rRx = coneRx * rf;
            var rRy = coneRy * rf;
            ctx.strokeStyle = ri === 3 ? 'rgba(247,183,49,0.52)' : 'rgba(247,183,49,0.22)';
            ctx.lineWidth = ri === 3 ? 1.4 : 1.0;
            ctx.beginPath();
            for (var ai = 0; ai <= 48; ai++) {
              var ang = (ai / 48) * Math.PI * 2;
              var ex = apexX + Math.cos(ang) * rRx;
              var ey = ryPos + Math.sin(ang) * rRy;
              if (ai === 0) ctx.moveTo(ex, ey);
              else ctx.lineTo(ex, ey);
            }
            ctx.stroke();
          }

          // Subtle cone generator rays from sharp apex
          ctx.strokeStyle = 'rgba(247,183,49,0.20)';
          ctx.lineWidth = 0.9;
          var nGen = 7;
          for (var gi2 = 1; gi2 < nGen; gi2++) {
            var gAng = lerp(Math.PI * 0.08, Math.PI * 0.92, gi2 / nGen);
            ctx.beginPath();
            ctx.moveTo(apexX, apexY);
            ctx.lineTo(apexX + Math.cos(gAng) * coneRx, (apexY - coneH) + Math.sin(gAng) * coneRy);
            ctx.stroke();
          }

          // Bold razor-sharp V silhouette of the second-order cone
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.8;
          ctx.lineJoin = 'miter';
          ctx.beginPath();
          ctx.moveTo(apexX - coneRx, apexY - coneH);
          ctx.lineTo(apexX, apexY);
          ctx.lineTo(apexX + coneRx, apexY - coneH);
          ctx.stroke();

          // Sharp apex highlight + origin label
          drawGlowDot(ctx, apexX, apexY, 4.4, C.goldBright, 0.50);
          drawM(ctx, '尖点原点 $x_t = 0$', apexX, apexY + 20, {
            size: 11.4, color: C.goldBright, align: 'center'
          });

          // 2. Vertical 30% margin planar walls (SLATE)
          if (wallsA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= wallsA;

            ctx.fillStyle = 'rgba(148,163,184,0.08)';
            ctx.fillRect(wallL - 22, 82, 22, 294);
            ctx.fillRect(wallR, 82, 22, 294);

            ctx.strokeStyle = C.slateBright;
            ctx.lineWidth = 1.8;
            setDashSafe(ctx, [5, 3]);
            ctx.beginPath();
            ctx.moveTo(wallL, 82);
            ctx.lineTo(wallL, 376);
            ctx.moveTo(wallR, 82);
            ctx.lineTo(wallR, 376);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawM(ctx, '30% 保证金墙', wallL - 4, 68, {
              size: 10.8, color: C.slateBright, align: 'center'
            });
            drawM(ctx, '30% 保证金墙', wallR + 4, 68, {
              size: 10.8, color: C.slateBright, align: 'center'
            });
            ctx.restore();
          }

          // 3. Slanted CRIMSON CVaR epigraph half-space cutting across cone interior
          var cvarWallA = easeOutCubic(seg(p, 0.695, 0.735));
          if (cvarWallA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= cvarWallA;

            // Slanted plane y = 266 + 0.34*(x - 256): left(142)->227.2, right(370)->304.8
            var cvY1 = 227;
            var cvY2 = 305;
            ctx.fillStyle = 'rgba(239,83,80,0.09)';
            ctx.beginPath();
            ctx.moveTo(wallL, cvY1);
            ctx.lineTo(wallR, cvY2);
            ctx.lineTo(wallR, cvY2 + 26);
            ctx.lineTo(wallL, cvY1 + 26);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.moveTo(wallL, cvY1);
            ctx.lineTo(wallR, cvY2);
            ctx.stroke();

            drawM(ctx, 'CVaR 半空间', wallL + 8, cvY1 - 14, {
              size: 10.8, color: C.crimsonBright, align: 'left', halo: true
            });
            ctx.restore();
          }

          // 4. Interior-point central path (18 IVORY dots curving smoothly to optimum x_t^{raw})
          // Optimum sits on the intersection of cone left V-edge & CVaR plane:
          // Left V-edge: x(rf) = 256 - 148*rf, y(rf) = 356 - 248*rf
          // Solve 356 - 248*rf = 266 + 0.34*(-148*rf) => 90 = 197.68*rf => rf = 0.4553
          // => optX = 256 - 67.4 = 188.6, optY = 356 - 112.9 = 243.1! Exact intersection!
          var optX = 188.6;
          var optY = 243.1;
          var pathProg = easeInOutCubic(seg(p, 0.735, 0.855));
          if (pathProg > 0.01) {
            var nDots = 18;
            var shown = Math.floor(pathProg * nDots);
            var startX = 286;
            var startY = 148;
            var ctrlX = 278;
            var ctrlY = 232;

            for (var di = 0; di <= shown; di++) {
              var u = di / nDots;
              var omt = 1 - u;
              var dxP = omt * omt * startX + 2 * omt * u * ctrlX + u * u * optX;
              var dyP = omt * omt * startY + 2 * omt * u * ctrlY + u * u * optY;
              ctx.fillStyle = di === shown ? C.emeraldBright : C.ivory;
              ctx.beginPath();
              ctx.arc(dxP, dyP, di === shown ? 4.2 : 2.3, 0, Math.PI * 2);
              ctx.fill();
            }

            if (pathProg > 0.96) {
              drawGlowDot(ctx, optX, optY, 5.6, C.emeraldBright, 0.60);
              drawM(ctx, '$x_t^{\\text{raw}}$', optX - 12, optY - 12, {
                size: 13.0, color: C.emeraldBright, align: 'right', weight: 'bold', halo: true
              });
            }

            var optFlash = seg(p, 0.850, 0.885);
            if (optFlash > 0.01 && optFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, optX, optY, 30, optFlash, { color: C.emerald, sparks: 10 });
            }
          }

          // --- Right-side constraint breakdown + x_t^{raw} gloss (borderless, x = 468, align:'left') ---
          drawM(ctx, '① 尖点二阶锥 $\\mathcal{Q}^3$', 468, 92, {
            size: 12.6, color: C.goldBright, align: 'left', weight: 'bold'
          });
          drawM(ctx, '$\\|x_k\\|_2 \\le t_k$（保原点尖点，非光滑碗）', 468, 114, {
            size: 11.0, color: C.muted, align: 'left'
          });

          drawM(ctx, '② 30% 保证金平面墙', 468, 152, {
            size: 12.6, color: C.slateBright, align: 'left', alpha: wallsA, weight: 'bold'
          });
          drawM(ctx, '$0.12|x_k^{\\text{fut}}| + \\frac{P}{S}x_k^{\\text{put}} \\le 0.30$', 468, 174, {
            size: 11.0, color: C.muted, align: 'left', alpha: wallsA
          });

          drawM(ctx, '③ CVaR 线性松弛半空间', 468, 212, {
            size: 12.6, color: C.crimsonBright, align: 'left', alpha: cvarWallA, weight: 'bold'
          });
          drawM(ctx, '$z_{k,s} \\ge L_{k,s} - \\eta_k,\\; z_{k,s} \\ge 0$', 468, 234, {
            size: 11.0, color: C.muted, align: 'left', alpha: cvarWallA
          });

          var sol3A = easeOutCubic(seg(p, 0.835, 0.875));
          if (sol3A > 0.01) {
            drawM(ctx, '唯一全局最优：$x_t^{\\text{raw}}$', 468, 290, {
              size: 13.4, color: C.emeraldBright, align: 'left', alpha: sol3A, weight: 'bold'
            });
            drawM(ctx, 'raw $=$ 送入外层滞回前的原始权重', 468, 316, {
              size: 11.2, color: C.text, align: 'left', alpha: sol3A
            });
            drawM(ctx, '616 变量 · 608 约束 · 内点法 $<5\\text{ ms}$', 468, 342, {
              size: 11.2, color: C.goldBright, align: 'left', alpha: sol3A
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3B (p = 0.930..1.000): Outgoing 608x616 Sparse Matrix Blueprint -> s35
        // =====================================================================
        if (p >= 0.930) {
          var bpIn = easeOutCubic(seg(p, 0.932, 0.968));
          ctx.save();
          ctx.globalAlpha = bpIn;

          drawM(ctx, '标准 SOCP 稀疏蓝图：$608 \\times 616$ 约束矩阵', 390, 48, {
            size: 14.2, color: C.goldBright, align: 'center', weight: 'bold'
          });

          // Matrix frame (x = 166..614, y = 94..332) matching s35 5-row-block x 4-col-group anatomy
          var mx = 166;
          var my = 94;
          var mw = 448;
          var mh = 238;

          // Subtle matrix backdrop & crisp outer brackets
          ctx.fillStyle = 'rgba(15,23,42,0.55)';
          ctx.fillRect(mx, my, mw, mh);
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(mx, my, mw, mh);

          // Column dividers: 12 (72px) | 4 (36px) | 300 z_5 (170px) | 300 z_10 (170px)
          var c1 = mx + 72;
          var c2 = c1 + 36;
          var c3 = c2 + 170;

          // Row dividers: 4 cont (24px) | 2 margin (18px) | 2 Q^3 (20px) | 300 5d (88px) | 300 10d (88px)
          var r1 = my + 24;
          var r2 = r1 + 18;
          var r3 = r2 + 20;
          var r4 = r3 + 88;

          ctx.strokeStyle = 'rgba(148,163,184,0.22)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(c1, my); ctx.lineTo(c1, my + mh);
          ctx.moveTo(c2, my); ctx.lineTo(c2, my + mh);
          ctx.moveTo(c3, my); ctx.lineTo(c3, my + mh);
          ctx.moveTo(mx, r1); ctx.lineTo(mx + mw, r1);
          ctx.moveTo(mx, r2); ctx.lineTo(mx + mw, r2);
          ctx.moveTo(mx, r3); ctx.lineTo(mx + mw, r3);
          ctx.moveTo(mx, r4); ctx.lineTo(mx + mw, r4);
          ctx.stroke();

          // Highlight the 5 nonzero structural blocks
          var blkReveal = easeOutCubic(seg(p, 0.942, 0.985));
          // ① Continuity (4 rows x 12 cols)
          ctx.fillStyle = 'rgba(163,230,53,' + (0.42 * blkReveal).toFixed(3) + ')';
          ctx.fillRect(mx + 2, my + 2, 68, 20);
          // ② 30% Margin (2 rows x 12 cols)
          ctx.fillStyle = 'rgba(239,83,80,' + (0.48 * blkReveal).toFixed(3) + ')';
          ctx.fillRect(mx + 2, r1 + 2, 68, 14);
          // ③ 2x Q^3 SOC (2 rows x (12+4) cols)
          ctx.fillStyle = 'rgba(247,183,49,' + (0.52 * blkReveal).toFixed(3) + ')';
          ctx.fillRect(mx + 2, r2 + 2, 104, 16);
          // ④ 300 5d CVaR (-Sigma_1, -1, -I_300)
          ctx.fillStyle = 'rgba(34,211,238,' + (0.34 * blkReveal).toFixed(3) + ')';
          ctx.fillRect(mx + 2, r3 + 2, 34, 84);
          ctx.fillRect(c1 + 2, r3 + 2, 16, 84);
          // ⑤ 300 10d CVaR (-Sigma_1, -Sigma_2, -1, -I_300)
          ctx.fillStyle = 'rgba(52,211,153,' + (0.32 * blkReveal).toFixed(3) + ')';
          ctx.fillRect(mx + 2, r4 + 2, 68, 84);
          ctx.fillRect(c1 + 18, r4 + 2, 16, 84);

          // Glowing sparse -I_{300} diagonal lines in blocks ④ & ⑤
          ctx.strokeStyle = C.cyanBright;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(c2 + 4, r3 + 4);
          ctx.lineTo(c2 + 4 + 162 * blkReveal, r3 + 4 + 80 * blkReveal);
          ctx.stroke();

          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(c3 + 4, r4 + 4);
          ctx.lineTo(c3 + 4 + 162 * blkReveal, r4 + 4 + 80 * blkReveal);
          ctx.stroke();

          // Column headers cleanly above matrix
          drawM(ctx, '$12$', mx + 36, my - 12, { size: 10.6, color: C.limeBright, align: 'center' });
          drawM(ctx, '$4$', c1 + 18, my - 12, { size: 10.6, color: C.goldBright, align: 'center' });
          drawM(ctx, '$300\\ (z_5)$', c2 + 85, my - 12, { size: 10.6, color: C.cyanBright, align: 'center' });
          drawM(ctx, '$300\\ (z_{10})$', c3 + 85, my - 12, { size: 10.6, color: C.emeraldBright, align: 'center' });

          // Row labels cleanly left of matrix
          drawM(ctx, '4 等式', mx - 10, my + 12, { size: 10.2, color: C.limeBright, align: 'right' });
          drawM(ctx, '2 保证金', mx - 10, r1 + 9, { size: 10.2, color: C.crimsonBright, align: 'right' });
          drawM(ctx, '2 $\\mathcal{Q}^3$', mx - 10, r2 + 10, { size: 10.2, color: C.goldBright, align: 'right' });
          drawM(ctx, '300 (5d)', mx - 10, r3 + 44, { size: 10.4, color: C.cyanBright, align: 'right' });
          drawM(ctx, '300 (10d)', mx - 10, r4 + 44, { size: 10.4, color: C.emeraldBright, align: 'right' });

          // Diagonal labels inside sparse quadrants
          drawM(ctx, '$-I_{300}$', c2 + 114, r3 + 30, { size: 11.4, color: C.cyanBright, align: 'center', alpha: blkReveal });
          drawM(ctx, '$-I_{300}$', c3 + 114, r4 + 30, { size: 11.4, color: C.emeraldBright, align: 'center', alpha: blkReveal });
          drawM(ctx, '$>99\\%$ 零元素', c3 + 85, r3 + 44, { size: 11.2, color: C.muted, align: 'center', alpha: blkReveal });

          drawM(ctx, '下一幕：逐块装配 $608 \\times 616$ 稀疏蓝图与 Schur 补消元 $\\to$', 390, 382, {
            size: 12.2, color: C.text, align: 'center', alpha: blkReveal
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
