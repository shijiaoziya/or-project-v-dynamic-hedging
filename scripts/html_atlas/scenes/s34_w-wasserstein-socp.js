/**
 * Scene 34 (#w-wasserstein-socp): 搬土距离与蛋筒
 * Pure 3Blue1Brown Text-to-Motion Cinema Overhaul (zoom = 1.0, ZERO text boxes)
 *
 * Beat 1 (0.00 -> 0.34): Sand blocks arc from blue P_hat into red-orange left tail Q, depleting
 *                        the vertical budget bar to rho = 0.05; that EXACT budget bar physically
 *                        rotates 90 deg to BECOME the circle's radius (visual duality!). Orbiting
 *                        gold delta casts a live orthogonal shadow onto blue x, flashing at delta || x.
 * Beat 2 (0.34 -> 0.65): The EXACT 2D plane + circle + rho = 0.05 radius smoothly tilt from 90 deg
 *                        to 26 deg isometric; the circle physically lofts upward ring-by-ring along
 *                        the rising t axis to weave the translucent 3D SOCP Ice-Cream Cone.
 * Beat 3 (0.65 -> 1.00): Cone wireframe dims to ~15% so ONLY the glowing gold V-slice stands out
 *                        against a dashed purple smooth x^2 parabola. As g grows from 0: the purple
 *                        ghost marble immediately slides off x^2, while the real marble jitters stuck
 *                        at the sharp V-tip until g pierces the rho = 0.05 rim with an expanding
 *                        shockwave, launching the real marble up the 3D cone wall!
 *
 * Registers: window.SCENE_STUDIO['w-wasserstein-socp']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    pillBg: 'rgba(11,15,25,0.82)',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.46)',
    gold: '#f7b731',
    blue: '#38bdf8',
    purple: '#a78bfa',
    emerald: '#26a69a',
    red: '#ef5350',
    orange: '#fb923c',
    cyan: '#22d3ee',
    text: '#e2e8f0'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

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

  function drawMathBare(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12;
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (o.softBackdrop) {
      var wEst = sz * 2.2;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz });
        if (m && typeof m.width === 'number') wEst = m.width;
      }
      var padX = 4;
      var padY = 2;
      var align = o.align || 'center';
      var bx = align === 'left' ? x - padX : (align === 'right' ? x - wEst - padX : x - wEst * 0.5 - padX);
      ctx.fillStyle = C.pillBg;
      ctx.beginPath();
      ctx.roundRect
        ? ctx.roundRect(bx, y - sz * 0.65 - padY, wEst + padX * 2, sz * 1.3 + padY * 2, 4)
        : ctx.rect(bx, y - sz * 0.65 - padY, wEst + padX * 2, sz * 1.3 + padY * 2);
      ctx.fill();
    }
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: o.color || C.text,
        align: o.align || 'center',
        baseline: o.baseline || 'middle',
        weight: o.weight || 'normal'
      });
    } else {
      ctx.font = '700 ' + sz + 'px ' + SANS;
      ctx.fillStyle = o.color || C.text;
      ctx.textAlign = o.align || 'center';
      ctx.textBaseline = o.baseline || 'middle';
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    }
    ctx.restore();
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 4, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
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
      var halo = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 3.2);
      halo.addColorStop(0, color);
      halo.addColorStop(1, 'rgba(11,15,25,0)');
      ctx.globalAlpha = 0.48 * gs;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    var body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.12, cx, cy, r);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.40, color);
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

  function drawSpark(ctx, cx, cy, r, color, alpha, rot) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    for (var i = 0; i < 8; i++) {
      var a = (i * Math.PI) / 4;
      var inner = i % 2 === 0 ? r * 0.32 : r * 0.52;
      var outer = i % 2 === 0 ? r * 1.18 : r * 0.85;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.8, r * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShockwave(ctx, cx, cy, progress, maxR, color) {
    if (progress <= 0.005 || progress >= 1.0) return;
    var e = easeOutCubic(progress);
    var rad = 4 + e * maxR;
    var a = (1 - progress) * 0.92;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, 3.8 * (1 - progress));
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();

    // Inner secondary wave
    if (progress > 0.12) {
      var e2 = easeOutCubic(seg(progress, 0.12, 1.0));
      ctx.globalAlpha = (1 - progress) * 0.55;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = Math.max(1.0, 2.2 * (1 - progress));
      ctx.beginPath();
      ctx.arc(cx, cy, 2 + e2 * maxR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Continuous 3D orthographic projector.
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

  // Conserved 16-block empirical distribution (blue P_hat -> crimson-orange left tail Q)
  var BASE_BINS = [0, 1, 3, 5, 4, 2, 1];
  var MOVES = [
    { fromBin: 6, fromRow: 0, toBin: 0, toRow: 0, t0: 0.02, t1: 0.42, work: 0.014 },
    { fromBin: 5, fromRow: 1, toBin: 0, toRow: 1, t0: 0.14, t1: 0.54, work: 0.012 },
    { fromBin: 4, fromRow: 3, toBin: 1, toRow: 1, t0: 0.28, t1: 0.68, work: 0.009 },
    { fromBin: 4, fromRow: 2, toBin: 1, toRow: 2, t0: 0.42, t1: 0.82, work: 0.009 },
    { fromBin: 3, fromRow: 4, toBin: 2, toRow: 3, t0: 0.56, t1: 0.96, work: 0.006 }
  ];

  /**
   * Pure visual Earth-Mover histogram (ZERO text labels; blue vs red-orange carries meaning).
   * Returns { budgetUsedRatio, barCenterX, barCenterY, barLen } for the 90-deg rotating budget bar.
   */
  function drawSandHistogram(ctx, rect, pMove, alpha, rodDetachedFrac) {
    if (alpha <= 0.012) return { usedRatio: 1, barX: rect.x + rect.w, barY: rect.y + rect.h * 0.5 };
    ctx.save();
    ctx.globalAlpha = alpha;

    var rx = rect.x;
    var ry = rect.y;
    var rw = rect.w;
    var rh = rect.h;

    var histW = rw - 28;
    var baseY = ry + rh - 14;
    var topY = ry + 14;
    var plotH = Math.max(40, baseY - topY);

    var nBins = BASE_BINS.length;
    var slotW = histW / nBins;
    var blockW = Math.max(6, slotW - 5);
    var blockH = Math.min(22, plotH / 6.2);
    var gapY = 2.5;

    function binX(bi) {
      return rx + bi * slotW + (slotW - blockW) * 0.5;
    }

    function rowY(ri) {
      return baseY - (ri + 1) * (blockH + gapY) + gapY;
    }

    // Minimal baseline (zero box)
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(rx - 4, baseY + 1);
    ctx.lineTo(rx + histW + 6, baseY + 1);
    ctx.stroke();

    // Subtle crimson left-tail glow rising as mass accumulates on the left
    var tailGlow = clamp01(pMove * 1.25);
    if (tailGlow > 0.02) {
      var tg = ctx.createLinearGradient(rx, baseY, rx, topY);
      tg.addColorStop(0, 'rgba(239,83,80,' + (0.20 * tailGlow).toFixed(3) + ')');
      tg.addColorStop(1, 'rgba(239,83,80,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(rx - 2, topY, slotW * 2.2, baseY - topY);
    }

    var departed = {};
    var currentWork = 0;
    for (var mi = 0; mi < MOVES.length; mi++) {
      var mv = MOVES[mi];
      var u = seg(pMove, mv.t0, mv.t1);
      if (u > 0.01) departed[mv.fromBin + ':' + mv.fromRow] = u;
      currentWork += mv.work * easeInOutCubic(u);
    }
    var usedRatio = clamp01(currentWork / 0.05);

    // Stationary blue P_hat blocks (plus faint dashed footprints where sand was lifted)
    for (var b = 0; b < nBins; b++) {
      for (var r = 0; r < BASE_BINS[b]; r++) {
        var bx = binX(b);
        var by = rowY(r);
        if (departed[b + ':' + r] !== undefined) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56,189,248,0.25)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          drawRoundRect(ctx, bx, by, blockW, blockH, 3);
          ctx.stroke();
          ctx.restore();
          continue;
        }
        drawRoundRect(ctx, bx, by, blockW, blockH, 3);
        ctx.fillStyle = b <= 1 ? 'rgba(251,146,60,0.72)' : 'rgba(56,189,248,0.62)';
        ctx.fill();
        ctx.strokeStyle = b <= 1 ? 'rgba(251,146,60,0.95)' : 'rgba(125,211,252,0.80)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Arcing gold sand blocks landing into crimson-orange left tail Q
    for (var k = 0; k < MOVES.length; k++) {
      var m = MOVES[k];
      var mu = seg(pMove, m.t0, m.t1);
      if (mu <= 0.005) continue;
      var me = easeInOutCubic(mu);
      var sx = binX(m.fromBin);
      var sy = rowY(m.fromRow);
      var tx = binX(m.toBin);
      var ty = rowY(m.toRow);
      var arcPeakY = Math.min(sy, ty) - Math.min(72, plotH * 0.44) - k * 4;
      var ctrlX = (sx + tx) * 0.5;

      var inv = 1 - me;
      var cx = inv * inv * sx + 2 * inv * me * ctrlX + me * me * tx;
      var cy = inv * inv * sy + 2 * inv * me * arcPeakY + me * me * ty;

      if (mu > 0.02 && mu < 0.99) {
        ctx.save();
        ctx.strokeStyle = C.gold;
        ctx.globalAlpha = alpha * Math.sin(mu * Math.PI) * 0.78;
        ctx.lineWidth = 1.7;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(sx + blockW * 0.5, sy + blockH * 0.5);
        ctx.quadraticCurveTo(ctrlX + blockW * 0.5, arcPeakY + blockH * 0.5, cx + blockW * 0.5, cy + blockH * 0.5);
        ctx.stroke();
        ctx.restore();
      }

      var landed = mu >= 0.98;
      ctx.save();
      if (!landed) {
        ctx.shadowColor = C.gold;
        ctx.shadowBlur = 11;
      }
      drawRoundRect(ctx, cx, cy, blockW, blockH, 3);
      ctx.fillStyle = landed ? 'rgba(239,83,80,0.86)' : C.gold;
      ctx.fill();
      ctx.strokeStyle = landed ? '#fca5a5' : '#fef08a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Empty vertical glass budget slot (remains faintly behind once the gold rod detaches & swings 90 deg!)
    var barX = rx + histW + 16;
    var barY = 232;
    var slotH = 84.24; // Exact pixel length of R_RHO * scale_beat1 (0.78 * 108 = 84.24px)!
    var slotTop = barY - slotH * 0.5;
    ctx.save();
    ctx.globalAlpha = alpha * lerp(0.85, 0.22, rodDetachedFrac);
    drawRoundRect(ctx, barX - 5, slotTop, 10, slotH, 5);
    ctx.fillStyle = 'rgba(148,163,184,0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247,183,49,0.38)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.restore();
    return { usedRatio: usedRatio, barX: barX, barY: barY, slotH: slotH };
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
      title: '搬土距离与蛋筒',
      height: H,
      duration: 12.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && st.setSubtitle) {
          if (p < 0.34) {
            st.setSubtitle('搬土耗尽 $\\rho = 0.05$ 预算条，预算条旋转 $90^\\circ$ 化作欧氏球半径；$\\delta$ 绕球投影到 $x$，平行时触达最坏上界 $\\rho\\|x\\|_2$。');
          } else if (p < 0.65) {
            st.setSubtitle('同一个圆沿 $t$ 轴逐圈放样拉伸，织出尖端朝下的三维二阶锥（蛋筒）$\\|x\\|_2 \\le t$。');
          } else if (p < 0.83) {
            st.setSubtitle('激光纵切锥尖露出尖角 V 形，对比紫色光滑抛物线 $x^2$：梯度 $g$ 未破圆盘时，幽灵球立刻滑走，实球被尖角静摩擦死死卡在原点。');
          } else {
            st.setSubtitle('梯度 $g$ 刺破 $\\rho = 0.05$ 圆盘瞬间炸出冲击波，实球挣脱尖角锁零并沿三维锥壁攀升激活对冲。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Deep-space subtle vignette
        var vig = ctx.createRadialGradient(360, 220, 40, 360, 220, 430);
        vig.addColorStop(0, 'rgba(30,41,59,0.22)');
        vig.addColorStop(1, 'rgba(11,15,25,0)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);

        // -------------------------------------------------------------------
        // Master Choreography Timelines
        // -------------------------------------------------------------------
        var pSand = seg(p, 0.01, 0.17);
        var pRodSwing = easeInOutCubic(seg(p, 0.13, 0.24));
        var pHistFade = 1 - easeInOutCubic(seg(p, 0.31, 0.41));
        var pHistDock = seg(p, 0.31, 0.41);

        var pOrbit = easeInOutCubic(seg(p, 0.05, 0.29));
        var pAlignFlash = seg(p, 0.27, 0.34);
        var beat1VecAlpha = 1 - easeInOutCubic(seg(p, 0.34, 0.42));

        // Continuous 2D -> 3D Camera Morph
        var pTilt = easeInOutCubic(seg(p, 0.34, 0.48));
        var pSliceAlign = easeInOutCubic(seg(p, 0.63, 0.72));

        var originX = lerp(485, 360, pTilt);
        var originY = lerp(232, 326, pTilt);
        var scale = lerp(108, 112, pTilt);
        var elev = lerp(Math.PI * 0.5, 26 * Math.PI / 180, pTilt);

        var beat2Yaw = -0.34 + 0.14 * Math.sin(seg(p, 0.48, 0.64) * Math.PI * 2.0);
        var yaw = lerp(0, beat2Yaw, pTilt);
        yaw = lerp(yaw, 0.48, pSliceAlign);

        var P = makeProjector(originX, originY, scale, elev, yaw);

        // Beat 2: t-axis rise + circle lofting upward + sliding orb
        var pAxisRise = easeOutCubic(seg(p, 0.36, 0.47));
        var pLoft = easeInOutCubic(seg(p, 0.39, 0.57));
        var pSlideDown = easeInOutCubic(seg(p, 0.50, 0.64));
        var slideOrbAlpha = easeOutCubic(seg(p, 0.49, 0.53)) * (1 - easeInOutCubic(seg(p, 0.64, 0.69)));

        // Beat 3: Cone dims to ~15% -> Glowing V-slice + smooth x^2 -> Stuck jitter vs ghost marble -> Shockwave breakout!
        var pLaser = easeInOutCubic(seg(p, 0.65, 0.72));
        var pParabola = easeInOutCubic(seg(p, 0.67, 0.73));
        var pCalmPull = easeInOutCubic(seg(p, 0.71, 0.79));
        var pCrisisSurge = easeInOutCubic(seg(p, 0.81, 0.89));
        var pShock = seg(p, 0.855, 0.965);
        var pWallClimb = easeInOutCubic(seg(p, 0.855, 0.935));

        // Deterministic Cinematic Impact FX: micro camera shake right at rho=0.05 rim breakout!
        var shakeImp = (pShock > 0.005 && pShock < 0.85) ? Math.pow(1 - pShock / 0.85, 2.0) * 0.82 : 0;
        var shake = (shakeImp > 0.005 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.8, freq: 44 })
          : null;

        var R_RHO = 0.78;
        var CONE_SLOPE = 0.62;
        var CONE_TMAX = 2.00;
        var T_AXIS_TOP = 2.72;

        // -------------------------------------------------------------------
        // 1. Beat 1 Left: Sand Blocks Moving P_hat (blue) -> Q (crimson-orange)
        // -------------------------------------------------------------------
        var histInfo = { usedRatio: 1, barX: 252, barY: 232, slotH: R_RHO * 108 };
        if (pHistFade > 0.012) {
          var fromRect = { x: 26, y: 102, w: 238, h: 224 };
          var toRect = { x: 6, y: 120, w: 180, h: 170 };
          if (typeof root.tweenTransform === 'function') {
            root.tweenTransform(ctx, pHistDock, fromRect, toRect, function (c2, rect) {
              histInfo = drawSandHistogram(c2, rect, pSand, pHistFade, pRodSwing);
            });
          } else {
            histInfo = drawSandHistogram(ctx, fromRect, pSand, pHistFade, pRodSwing);
          }
        }

        // -------------------------------------------------------------------
        // 2. Unified (x_1, x_2) Coordinate Floor Grid & Bare Axes (2D -> 3D)
        // -------------------------------------------------------------------
        var gridHalf = 1.25;
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var gVals = [-1.0, -0.5, 0, 0.5, 1.0];
        for (var gi = 0; gi < gVals.length; gi++) {
          var gv = gVals[gi];
          var ga = P.proj(gv, -gridHalf, 0);
          var gb = P.proj(gv, gridHalf, 0);
          ctx.beginPath(); ctx.moveTo(ga.x, ga.y); ctx.lineTo(gb.x, gb.y); ctx.stroke();

          var gc = P.proj(-gridHalf, gv, 0);
          var gd = P.proj(gridHalf, gv, 0);
          ctx.beginPath(); ctx.moveTo(gc.x, gc.y); ctx.lineTo(gd.x, gd.y); ctx.stroke();
        }
        ctx.restore();

        var axExt = lerp(1.38, 1.48, pTilt);
        var x1Neg = P.proj(-axExt, 0, 0);
        var x1Pos = P.proj(axExt, 0, 0);
        var x2Neg = P.proj(0, -axExt, 0);
        var x2Pos = P.proj(0, axExt, 0);
        drawArrow(ctx, x1Neg.x, x1Neg.y, x1Pos.x, x1Pos.y, C.axis, 1.35, 7);
        drawArrow(ctx, x2Neg.x, x2Neg.y, x2Pos.x, x2Pos.y, C.axis, 1.35, 7);

        // Bare single-symbol axis tips (in Beat 3, x_2 cross-fades cleanly to the open front tip of the x_2 axis: >= 68px clear of ALL curves & drop-lines!)
        var x1Lbl = P.proj(axExt + 0.16, 0, 0);
        drawMathBare(ctx, '$x_1$', Math.min(700, x1Lbl.x), x1Lbl.y, { size: 12, color: C.blue });

        var x2BackLbl = P.proj(0, axExt + 0.14, 0);
        var x2FrontLbl = P.proj(0, -(axExt + 0.14), 0);
        if (1 - pSliceAlign > 0.02) {
          drawMathBare(ctx, '$x_2$', x2BackLbl.x, Math.max(20, x2BackLbl.y), {
            size: 12, color: C.purple, alpha: 1 - pSliceAlign
          });
        }
        if (pSliceAlign > 0.02) {
          drawMathBare(ctx, '$x_2$', x2FrontLbl.x, Math.min(422, x2FrontLbl.y), {
            size: 12, color: C.purple, alpha: pSliceAlign
          });
        }

        // -------------------------------------------------------------------
        // 3. Base Circle (swept into focus as the rotated budget rod docks as its radius!)
        // -------------------------------------------------------------------
        var circleReveal = lerp(0.32, 1.0, easeOutCubic(seg(p, 0.16, 0.25)));
        var circleSteps = 72;
        ctx.save();
        ctx.beginPath();
        for (var ci = 0; ci <= circleSteps; ci++) {
          var ca = (ci / circleSteps) * Math.PI * 2;
          var cp = P.proj(Math.cos(ca) * R_RHO, Math.sin(ca) * R_RHO, 0);
          if (ci === 0) ctx.moveTo(cp.x, cp.y);
          else ctx.lineTo(cp.x, cp.y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(247,183,49,' + (lerp(0.05, 0.15, pLaser) * circleReveal).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(247,183,49,' + (lerp(0.75, 0.95, pLaser) * circleReveal).toFixed(3) + ')';
        ctx.lineWidth = lerp(1.8, 2.2, pLaser);
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // -------------------------------------------------------------------
        // 4. HERO MOTION: Vertical Budget Bar PHYSICALLY ROTATES 90 deg -> BECOMES Circle Radius!
        //    Carries the SINGLE "rho = 0.05" label across the ENTIRE 12-second animation!
        // -------------------------------------------------------------------
        var origPt = P.proj(0, 0, 0);
        var radTip3D = P.proj(R_RHO, 0, 0);

        if (pRodSwing < 0.995) {
          // Stage 1 -> Transition: Vertical budget bar at (barX, barY) rotating +90 deg into horizontal radius!
          var startCx = histInfo.barX;
          var startCy = histInfo.barY;
          var endCx = (origPt.x + radTip3D.x) * 0.5;
          var endCy = (origPt.y + radTip3D.y) * 0.5;
          var rodLen = Math.hypot(radTip3D.x - origPt.x, radTip3D.y - origPt.y);

          // Parabolic lift while swinging 90 deg from vertical (-PI/2) to horizontal (0)
          var curCx = lerp(startCx, endCx, pRodSwing);
          var curCy = lerp(startCy, endCy, pRodSwing) - Math.sin(pRodSwing * Math.PI) * 34;
          var curAng = lerp(-Math.PI * 0.5, 0, pRodSwing);

          // Curved golden motion arc showing the 90-degree physical transfer (replaces the word "对偶"!)
          if (pRodSwing > 0.03) {
            ctx.save();
            ctx.strokeStyle = C.gold;
            ctx.globalAlpha = Math.sin(pRodSwing * Math.PI) * 0.65;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(startCx, startCy);
            ctx.quadraticCurveTo((startCx + endCx) * 0.5, startCy - 68, endCx, endCy);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // Draw the physical glowing budget-bar / radius rod
          ctx.save();
          ctx.translate(curCx, curCy);
          ctx.rotate(curAng);

          var halfL = rodLen * 0.5;
          var barThick = lerp(8.5, 3.6, pRodSwing);

          if (pRodSwing < 0.05) {
            // While docked at histogram: show glowing energy depleting smoothly down to 0.05 budget spent!
            var remFrac = 1 - histInfo.usedRatio;
            drawRoundRect(ctx, -halfL, -barThick * 0.5, rodLen, barThick, barThick * 0.5);
            ctx.fillStyle = 'rgba(247,183,49,0.20)';
            ctx.fill();
            // Remaining unspent energy at top (positive x in -PI/2 rotated frame is UP)
            if (remFrac > 0.01) {
              var remW = rodLen * remFrac;
              drawRoundRect(ctx, halfL - remW, -barThick * 0.5, remW, barThick, barThick * 0.5);
              ctx.fillStyle = C.blue;
              ctx.fill();
            }
            // Spent budget growing solid gold from bottom up to full 0.05 length
            if (histInfo.usedRatio > 0.01) {
              var usedW = rodLen * histInfo.usedRatio;
              drawRoundRect(ctx, -halfL, -barThick * 0.5, usedW, barThick, barThick * 0.5);
              ctx.fillStyle = C.gold;
              ctx.fill();
            }
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.4;
            drawRoundRect(ctx, -halfL, -barThick * 0.5, rodLen, barThick, barThick * 0.5);
            ctx.stroke();
          } else {
            // Mid-air 90-deg rotation: solid glowing golden radius bar with caliper end-caps!
            ctx.shadowColor = C.gold;
            ctx.shadowBlur = 12;
            drawRoundRect(ctx, -halfL, -barThick * 0.5, rodLen, barThick, barThick * 0.5);
            ctx.fillStyle = C.gold;
            ctx.fill();
            ctx.shadowBlur = 0;

            // End-cap ticks so length invariance is unmistakable
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-halfL, -5); ctx.lineTo(-halfL, 5);
            ctx.moveTo(halfL, -5); ctx.lineTo(halfL, 5);
            ctx.stroke();
          }
          ctx.restore();

          // THE ONLY "rho = 0.05" label in the entire scene — rides directly on this bar!
          var lblX = pRodSwing < 0.15 ? startCx + 4 : curCx;
          var lblY = pRodSwing < 0.15 ? startCy - halfL - 15 : curCy + 19;
          drawMathBare(ctx, '$\\rho = 0.05$', lblX, lblY, {
            size: 11.5, color: C.gold, softBackdrop: true
          });
        } else {
          // Permanently docked as the exact circle radius (0,0,0) -> (R_RHO, 0, 0), morphing seamlessly into 3D!
          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(origPt.x, origPt.y);
          ctx.lineTo(radTip3D.x, radTip3D.y);
          ctx.stroke();

          // Crisp endpoint dot on rim
          ctx.fillStyle = C.gold;
          ctx.beginPath();
          ctx.arc(radTip3D.x, radTip3D.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // THE SINGLE "rho = 0.05" label riding cleanly just below the radius midpoint
          var rMidX = (origPt.x + radTip3D.x) * 0.5 + lerp(0, 12, pSliceAlign);
          var rMidY = (origPt.y + radTip3D.y) * 0.5 + lerp(16, 17, pTilt);
          drawMathBare(ctx, '$\\rho = 0.05$', rMidX, rMidY, {
            size: 11.5, color: C.gold, softBackdrop: true
          });
        }

        // -------------------------------------------------------------------
        // 5. Beat 1: Orbiting Gold delta + Live Orthogonal Shadow Projection onto Blue x
        // -------------------------------------------------------------------
        if (beat1VecAlpha > 0.015) {
          ctx.save();
          ctx.globalAlpha = beat1VecAlpha;

          var xAng = 0.54;
          var xLen = 1.18;
          var xU = Math.cos(xAng) * xLen;
          var xV = Math.sin(xAng) * xLen;
          var ux = Math.cos(xAng);
          var uy = Math.sin(xAng);

          // Orbit delta smoothly around the circle from 2.25 rad to align parallel with x (0.54 rad)
          var dAng = lerp(2.25, xAng, pOrbit);
          var dU = Math.cos(dAng) * R_RHO;
          var dV = Math.sin(dAng) * R_RHO;

          var projScalar = dU * ux + dV * uy;
          var pU = projScalar * ux;
          var pV = projScalar * uy;

          var xEnd = P.proj(xU, xV, 0);
          var dEnd = P.proj(dU, dV, 0);
          var pEnd = P.proj(pU, pV, 0);

          // Subtle guide line along x axis
          var xBack = P.proj(-0.62 * ux, -0.62 * uy, 0);
          ctx.strokeStyle = 'rgba(56,189,248,0.26)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(xBack.x, xBack.y); ctx.lineTo(xEnd.x, xEnd.y); ctx.stroke();
          ctx.setLineDash([]);

          // Orthogonal projection drop-line + crisp right-angle square
          var perpDist = Math.hypot(dU - pU, dV - pV);
          if (perpDist > 0.04) {
            ctx.strokeStyle = 'rgba(247,183,49,0.68)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(dEnd.x, dEnd.y); ctx.lineTo(pEnd.x, pEnd.y); ctx.stroke();
            ctx.setLineDash([]);

            var sq = 0.085;
            var nU = (dU - pU) / perpDist;
            var nV = (dV - pV) / perpDist;
            var sSign = projScalar >= 0 ? -1 : 1;
            var ra1 = P.proj(pU + sSign * sq * ux, pV + sSign * sq * uy, 0);
            var ra2 = P.proj(pU + sSign * sq * ux + sq * nU, pV + sSign * sq * uy + sq * nV, 0);
            var ra3 = P.proj(pU + sq * nU, pV + sq * nV, 0);
            ctx.strokeStyle = 'rgba(247,183,49,0.78)';
            ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(ra1.x, ra1.y); ctx.lineTo(ra2.x, ra2.y); ctx.lineTo(ra3.x, ra3.y); ctx.stroke();
          }

          // Live glowing gold shadow segment on x (grows to full rho as delta aligns with x!)
          var flashBoost = pAlignFlash > 0.01 ? Math.sin(pAlignFlash * Math.PI) : 0;
          ctx.save();
          ctx.strokeStyle = projScalar >= 0 ? C.gold : C.orange;
          ctx.lineWidth = 6.0 + 4.0 * flashBoost;
          ctx.lineCap = 'round';
          ctx.globalAlpha = beat1VecAlpha * (0.42 + 0.35 * flashBoost);
          ctx.beginPath(); ctx.moveTo(origPt.x, origPt.y); ctx.lineTo(pEnd.x, pEnd.y); ctx.stroke();
          ctx.lineWidth = 2.8;
          ctx.globalAlpha = beat1VecAlpha;
          ctx.stroke();
          ctx.restore();

          // Blue position vector x
          drawArrow(ctx, origPt.x, origPt.y, xEnd.x, xEnd.y, C.blue, 2.8, 9);
          var xLbl = P.proj(xU + 0.13, xV + 0.11, 0);
          drawMathBare(ctx, '$x$', xLbl.x, xLbl.y, { size: 13, color: C.blue, alpha: beat1VecAlpha });

          // Gold adversary vector delta
          drawArrow(ctx, origPt.x, origPt.y, dEnd.x, dEnd.y, C.gold, 2.6, 8.5);
          var dLbl = P.proj(dU * 1.18 - 0.04, dV * 1.18 + 0.13, 0);
          drawMathBare(ctx, '$\\delta$', dLbl.x, dLbl.y, { size: 13, color: C.gold, alpha: beat1VecAlpha });

          // Alignment flash spark at delta || x
          if (flashBoost > 0.02) {
            drawSpark(ctx, dEnd.x, dEnd.y, 13 + 8 * flashBoost, C.gold, beat1VecAlpha * flashBoost, p * 7);
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 6. Beat 2 & 3: Translucent 3D Ice-Cream Cone Lofted Upward Ring-by-Ring
        //    Dims to ~15% in Beat 3 so ONLY the glowing gold V-slice stands out!
        // -------------------------------------------------------------------
        var coneDim = lerp(1.0, 0.15, pLaser);

        function strokeConeRingHalf(zVal, rVal, isBack, color, lw, dash) {
          var steps = 64;
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          if (dash) ctx.setLineDash(dash);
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

        // 6a. Back translucent cone shell, back meridians, and lofted back rings
        if (pLoft > 0.01) {
          var curTopT = CONE_TMAX * pLoft;
          var curTopR = CONE_SLOPE * curTopT;
          var apex = P.proj(0, 0, 0);
          var leftRim = P.proj(-Math.cos(yaw) * curTopR, Math.sin(yaw) * curTopR, curTopT);
          var rightRim = P.proj(Math.cos(yaw) * curTopR, -Math.sin(yaw) * curTopR, curTopT);

          // Translucent body gradient (fades down cleanly to ~15% in Beat 3)
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(apex.x, apex.y);
          ctx.lineTo(leftRim.x, leftRim.y);
          for (var bi = 0; bi <= 32; bi++) {
            var ba = Math.PI - yaw - (bi / 32) * Math.PI;
            var bp = P.proj(Math.cos(ba) * curTopR, Math.sin(ba) * curTopR, curTopT);
            ctx.lineTo(bp.x, bp.y);
          }
          ctx.lineTo(apex.x, apex.y);
          ctx.closePath();
          var bodyGrad = ctx.createLinearGradient(leftRim.x, leftRim.y, rightRim.x, rightRim.y);
          bodyGrad.addColorStop(0, 'rgba(56,189,248,' + (0.14 * coneDim).toFixed(3) + ')');
          bodyGrad.addColorStop(0.5, 'rgba(34,211,238,' + (0.06 * coneDim).toFixed(3) + ')');
          bodyGrad.addColorStop(1, 'rgba(167,139,250,' + (0.14 * coneDim).toFixed(3) + ')');
          ctx.fillStyle = bodyGrad;
          ctx.fill();
          ctx.restore();

          // Back meridians
          var nMer = 12;
          for (var mi2 = 0; mi2 < nMer; mi2++) {
            var ma = (mi2 / nMer) * Math.PI * 2;
            if (Math.sin(ma + yaw) < 0) continue;
            var mp = P.proj(Math.cos(ma) * curTopR, Math.sin(ma) * curTopR, curTopT);
            ctx.save();
            ctx.strokeStyle = 'rgba(56,189,248,' + (0.18 * coneDim).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(apex.x, apex.y); ctx.lineTo(mp.x, mp.y); ctx.stroke();
            ctx.restore();
          }

          // Lofted concentric rings (BACK halves)
          var ringTs = [0.34, 0.68, 1.02, 1.36, 1.70, 2.00];
          for (var ri2 = 0; ri2 < ringTs.length; ri2++) {
            var rt = ringTs[ri2];
            if (rt > curTopT + 0.01) continue;
            var rApp = clamp01((curTopT - rt + 0.16) / 0.16);
            strokeConeRingHalf(rt, CONE_SLOPE * rt, true,
              'rgba(56,189,248,' + (0.24 * rApp * coneDim).toFixed(3) + ')', 1.0);
          }

          // Active glowing lofting wavefront ring rising along t!
          if (pLoft > 0.02 && pLoft < 0.995) {
            strokeConeRingHalf(curTopT, curTopR, true, 'rgba(247,183,49,0.55)', 2.0);
          }
        }

        // 6b. Vertical t axis shooting upward from origin
        if (pAxisRise > 0.01) {
          var tTop = P.proj(0, 0, T_AXIS_TOP * pAxisRise);
          drawArrow(ctx, origPt.x, origPt.y, tTop.x, tTop.y, 'rgba(226,232,240,0.72)', 1.6, 8);
          if (pAxisRise > 0.55) {
            drawMathBare(ctx, '$t$', tTop.x, Math.max(18, tTop.y - 14), {
              size: 13, color: C.text, alpha: seg(pAxisRise, 0.55, 1.0)
            });
          }
        }

        // -------------------------------------------------------------------
        // 7. Beat 3: Glowing Gold V-Slice vs Dashed Purple Smooth Parabola (x^2)
        // -------------------------------------------------------------------
        var dUx = -0.8;
        var dUy = 0.6;

        if (pLaser > 0.01) {
          var sliceHalf = 1.24;
          var sliceTopZ = CONE_TMAX;

          var qBL = P.proj(dUx * sliceHalf, dUy * sliceHalf, 0);
          var qBR = P.proj(-dUx * sliceHalf, -dUy * sliceHalf, 0);
          var qTR = P.proj(-dUx * sliceHalf, -dUy * sliceHalf, sliceTopZ * pLaser);
          var qTL = P.proj(dUx * sliceHalf, dUy * sliceHalf, sliceTopZ * pLaser);

          // Ultra-clean translucent vertical laser sheet
          ctx.save();
          ctx.globalAlpha = pLaser * 0.90;
          var laserGrad = ctx.createLinearGradient(0, qTL.y, 0, qBL.y);
          laserGrad.addColorStop(0, 'rgba(247,183,49,0.03)');
          laserGrad.addColorStop(0.55, 'rgba(247,183,49,0.10)');
          laserGrad.addColorStop(1, 'rgba(247,183,49,0.04)');
          ctx.fillStyle = laserGrad;
          ctx.beginPath();
          ctx.moveTo(qBL.x, qBL.y); ctx.lineTo(qBR.x, qBR.y);
          ctx.lineTo(qTR.x, qTR.y); ctx.lineTo(qTL.x, qTL.y);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // HERO GLOWING SHARP V-SLICE (stands brightly over the 15% cone ghost!)
          var vSpan = sliceHalf * pLaser;
          var vLeft = P.proj(dUx * vSpan, dUy * vSpan, vSpan / CONE_SLOPE);
          var vRight = P.proj(-dUx * vSpan, -dUy * vSpan, vSpan / CONE_SLOPE);

          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'miter';
          ctx.lineWidth = 8.0;
          ctx.globalAlpha = 0.25 * pLaser;
          ctx.beginPath(); ctx.moveTo(vLeft.x, vLeft.y); ctx.lineTo(origPt.x, origPt.y); ctx.lineTo(vRight.x, vRight.y); ctx.stroke();

          ctx.lineWidth = 3.0;
          ctx.globalAlpha = 0.98 * pLaser;
          ctx.stroke();
          ctx.restore();

          // Dashed purple smooth parabola (z = 0.52 * s^2, clearly flatter & lower than steep V-wall z = |s|/0.62!)
          if (pParabola > 0.01) {
            var pSpan = 1.24 * pParabola;
            var pSteps = 56;
            ctx.save();
            ctx.strokeStyle = C.purple;
            ctx.lineWidth = 2.4;
            ctx.setLineDash([6, 4]);
            ctx.globalAlpha = 0.92 * pParabola;
            ctx.beginPath();
            for (var pi = 0; pi <= pSteps; pi++) {
              var s = lerp(-pSpan, pSpan, pi / pSteps);
              var zPar = 0.52 * s * s;
              if (zPar > CONE_TMAX + 0.06) continue;
              var pp = P.proj(dUx * s, dUy * s, zPar);
              if (pi === 0) ctx.moveTo(pp.x, pp.y);
              else ctx.lineTo(pp.x, pp.y);
            }
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }

        // -------------------------------------------------------------------
        // 8. Front Half of Translucent Cone (dimmed cleanly to ~15% in Beat 3!)
        // -------------------------------------------------------------------
        if (pLoft > 0.01) {
          var curTopT2 = CONE_TMAX * pLoft;
          var curTopR2 = CONE_SLOPE * curTopT2;
          var apex2 = P.proj(0, 0, 0);

          var nMer2 = 12;
          for (var mf = 0; mf < nMer2; mf++) {
            var mfa = (mf / nMer2) * Math.PI * 2;
            if (Math.sin(mfa + yaw) >= 0) continue;
            var mfp = P.proj(Math.cos(mfa) * curTopR2, Math.sin(mfa) * curTopR2, curTopT2);
            ctx.save();
            ctx.strokeStyle = 'rgba(125,211,252,' + (0.30 * coneDim).toFixed(3) + ')';
            ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(apex2.x, apex2.y); ctx.lineTo(mfp.x, mfp.y); ctx.stroke();
            ctx.restore();
          }

          var sLeft = P.proj(-Math.cos(yaw) * curTopR2, Math.sin(yaw) * curTopR2, curTopT2);
          var sRight = P.proj(Math.cos(yaw) * curTopR2, -Math.sin(yaw) * curTopR2, curTopT2);
          ctx.save();
          ctx.strokeStyle = 'rgba(56,189,248,' + (0.78 * coneDim).toFixed(3) + ')';
          ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.moveTo(sLeft.x, sLeft.y); ctx.lineTo(apex2.x, apex2.y); ctx.lineTo(sRight.x, sRight.y); ctx.stroke();
          ctx.restore();

          var ringTs2 = [0.34, 0.68, 1.02, 1.36, 1.70, 2.00];
          for (var rf = 0; rf < ringTs2.length; rf++) {
            var rtf = ringTs2[rf];
            if (rtf > curTopT2 + 0.01) continue;
            var rApp2 = clamp01((curTopT2 - rtf + 0.16) / 0.16);
            var isTop2 = rf === ringTs2.length - 1;
            strokeConeRingHalf(rtf, CONE_SLOPE * rtf, false,
              isTop2
                ? 'rgba(125,211,252,' + (0.85 * rApp2 * coneDim).toFixed(3) + ')'
                : 'rgba(56,189,248,' + (0.45 * rApp2 * coneDim).toFixed(3) + ')',
              isTop2 ? 1.8 : 1.15);
          }

          // Active glowing lofting wavefront ring (front half)
          if (pLoft > 0.02 && pLoft < 0.995) {
            strokeConeRingHalf(curTopT2, curTopR2, false, 'rgba(247,183,49,0.95)', 2.4);
          }
        }

        // -------------------------------------------------------------------
        // 9. Beat 2: Feasible Orb Spiraling Down the Cone Wall to the Sharp Tip (ZERO text!)
        // -------------------------------------------------------------------
        if (slideOrbAlpha > 0.015) {
          var sT = lerp(1.74, 0.10, pSlideDown);
          var sR = CONE_SLOPE * sT;
          var sAng = lerp(-0.52, -2.15, pSlideDown);
          var sU = Math.cos(sAng) * sR;
          var sV = Math.sin(sAng) * sR;

          var sOrb = P.proj(sU, sV, sT);
          var sFloor = P.proj(sU, sV, 0);
          var sCenter = P.proj(0, 0, sT);

          ctx.save();
          ctx.globalAlpha = slideOrbAlpha;

          // Luminous spiral wake
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (var ti = 0; ti <= 28; ti++) {
            var tf = lerp(0, pSlideDown, ti / 28);
            var tt = lerp(1.74, 0.10, tf);
            var tr = CONE_SLOPE * tt;
            var ta = lerp(-0.52, -2.15, tf);
            var tp = P.proj(Math.cos(ta) * tr, Math.sin(ta) * tr, tt);
            if (ti === 0) ctx.moveTo(tp.x, tp.y);
            else ctx.lineTo(tp.x, tp.y);
          }
          ctx.globalAlpha = slideOrbAlpha * 0.48;
          ctx.stroke();

          ctx.globalAlpha = slideOrbAlpha;
          strokeConeRingHalf(sT, sR, true, 'rgba(247,183,49,0.35)', 1.3);
          strokeConeRingHalf(sT, sR, false, 'rgba(247,183,49,0.88)', 1.9);

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(sCenter.x, sCenter.y);
          ctx.lineTo(sOrb.x, sOrb.y);
          ctx.lineTo(sFloor.x, sFloor.y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = C.gold;
          ctx.beginPath(); ctx.arc(sFloor.x, sFloor.y, 3.2, 0, Math.PI * 2); ctx.fill();
          drawGlowOrb(ctx, sOrb.x, sOrb.y, 6.4, C.gold, 1.05);
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 10. Beat 3: Two-Marble Physical Proof (ZERO text boxes!)
        //     - Purple ghost marble slides EARLY along the RIGHT smooth x^2 branch (leaving ghost beads!)
        //     - Real emerald marble stays visibly locked/jittering in the sharp V-tip while |g| <= rho
        //     - Growing crimson arrow g pierces rho = 0.05 on the LEFT with ImpactFlash + Shake + VignettePulse,
        //       launching the real marble up the LEFT V-wall!
        // -------------------------------------------------------------------
        if (pCalmPull > 0.005) {
          // Single continuous gradient arrow g growing leftward from 0 -> 0.018/0.05 -> 0.072/0.05
          var gMagRatio = (0.018 / 0.05) * pCalmPull + ((0.072 - 0.018) / 0.05) * pCrisisSurge;
          var gR = gMagRatio * R_RHO;
          var gEnd = P.proj(dUx * gR, dUy * gR, 0);
          var gPierced = gR >= R_RHO;
          var gColor = gPierced ? C.red : (pCrisisSurge > 0.05 ? C.orange : C.blue);

          // Faint calm-pull reference ghost inside the rho=0.05 disk (so 0.018 < 0.05 history stays readable)
          if (pCrisisSurge > 0.05) {
            var calmRefPt = P.proj(dUx * (0.018 / 0.05) * R_RHO, dUy * (0.018 / 0.05) * R_RHO, 0);
            ctx.save();
            ctx.globalAlpha = 0.45;
            drawArrow(ctx, origPt.x, origPt.y, calmRefPt.x, calmRefPt.y, C.blue, 2.0, 6.5);
            ctx.restore();
          }

          // Draw growing arrow g
          ctx.save();
          if (gPierced) {
            ctx.shadowColor = C.red;
            ctx.shadowBlur = 12;
          }
          drawArrow(ctx, origPt.x, origPt.y, gEnd.x, gEnd.y, gColor, gPierced ? 3.4 : 2.8, gPierced ? 10 : 8.5);
          ctx.restore();

          // Tiny bare symbol 'g' right at arrow tip
          var gLblPt = P.proj(dUx * (gR + 0.14), dUy * (gR + 0.14), 0);
          drawMathBare(ctx, '$g$', Math.max(18, gLblPt.x), gLblPt.y - 10, {
            size: 13, color: gColor
          });

          // 10a. Purple ghost marble slides EARLY in the EXACT SAME LEFTWARD direction of g (+dUx, +dUy)
          //      along the lower smooth x^2 parabola (z = 0.52 s^2) — cleanly separated vertically below the steep V-wall!
          var ghostS = clamp01(pCalmPull * 0.72 + pCrisisSurge * 0.30) * 1.14;
          var ghostZ = 0.52 * ghostS * ghostS;
          var ghostPt = P.proj(dUx * ghostS, dUy * ghostS, ghostZ);

          ctx.save();
          // Luminous purple wake curving smoothly LEFT out of (0,0) along the flat x^2 branch
          ctx.strokeStyle = C.purple;
          ctx.lineWidth = 2.8;
          ctx.globalAlpha = 0.80;
          ctx.beginPath();
          for (var gi2 = 0; gi2 <= 24; gi2++) {
            var gs2 = (gi2 / 24) * ghostS;
            var gp2 = P.proj(dUx * gs2, dUy * gs2, 0.52 * gs2 * gs2);
            if (gi2 === 0) ctx.moveTo(gp2.x, gp2.y);
            else ctx.lineTo(gp2.x, gp2.y);
          }
          ctx.stroke();

          // Faint motion-echo ghost beads along the smooth leftward x^2 curve showing early effortless slide
          var echoFracs = [0.26, 0.52, 0.76];
          for (var ei = 0; ei < echoFracs.length; ei++) {
            var es = ghostS * echoFracs[ei];
            if (es < 0.08) continue;
            var ep = P.proj(dUx * es, dUy * es, 0.52 * es * es);
            ctx.globalAlpha = 0.18 + ei * 0.12;
            ctx.fillStyle = C.purple;
            ctx.beginPath();
            ctx.arc(ep.x, ep.y, 3.0 + ei * 0.6, 0, Math.PI * 2);
            ctx.fill();
          }

          // Glowing purple ghost marble on the lower LEFT smooth x^2 curve
          ctx.globalAlpha = 0.94;
          drawGlowOrb(ctx, ghostPt.x, ghostPt.y, 6.0, C.purple, 0.92);
          ctx.restore();

          // 10b. Piercing Cinematic Impact Flash + Shockwave right on the LEFT rho = 0.05 rim!
          if (pShock > 0.005 && pShock < 0.995) {
            var rimHit = P.proj(dUx * R_RHO, dUy * R_RHO, 0);
            if (typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, rimHit.x, rimHit.y, 46, pShock, {
                color: '#ef4444',
                sparks: 10
              });
            } else {
              drawShockwave(ctx, rimHit.x, rimHit.y, pShock, 54, C.red);
              var spA = Math.max(0, 1 - pShock * 1.15);
              if (spA > 0.02) drawSpark(ctx, rimHit.x, rimHit.y, 14 + 8 * pShock, C.gold, spA, p * 9);
            }
          }

          // 10c. Real marble: visibly locked/jittering at sharp V-tip while |g| <= rho ->
          //      breaks free up LEFT V-wall after piercing rim (leaving emerald/gold V-tip lock halo behind!)
          var lockHaloPulse = 0.5 + 0.5 * Math.sin(p * Math.PI * 14);
          ctx.save();
          // Golden-emerald sharp V-tip lock halo (bright while locked, soft lingering proof-halo after breakout!)
          var haloAlpha = pWallClimb <= 0.02 ? (0.55 + 0.35 * lockHaloPulse) : 0.42;
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = pWallClimb <= 0.02 ? 2.2 : 1.6;
          ctx.globalAlpha = haloAlpha;
          ctx.beginPath();
          ctx.arc(origPt.x, origPt.y, pWallClimb <= 0.02 ? (11 + 5 * lockHaloPulse) : 10, 0, Math.PI * 2);
          ctx.stroke();

          // Tiny golden V-notch wedge accent hugging the sharp apex
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.8;
          ctx.globalAlpha = haloAlpha * 0.9;
          ctx.beginPath();
          ctx.moveTo(origPt.x - 8, origPt.y - 12);
          ctx.lineTo(origPt.x, origPt.y);
          ctx.lineTo(origPt.x + 8, origPt.y - 12);
          ctx.stroke();
          ctx.restore();

          if (pWallClimb <= 0.02) {
            // High-frequency tension jitter pushing leftward against the sharp V-wall, trapped at (0,0)!
            var strain = clamp01(pCalmPull + pCrisisSurge * 1.6);
            var jitterX = Math.sin(p * Math.PI * 64) * 2.4 * strain - 1.2 * strain;
            var jitterY = Math.abs(Math.sin(p * Math.PI * 64)) * 1.0 * strain;
            drawGlowOrb(ctx, origPt.x + jitterX, origPt.y - jitterY, 6.8, C.emerald, 1.15);
          } else {
            // Broken free! Real crimson marble climbs cleanly up the LEFT illuminated V-wall (no unexplained inner red cone ring!)
            var climbR = 0.92 * pWallClimb;
            var climbZ = climbR / CONE_SLOPE;
            var activePt = P.proj(dUx * climbR, dUy * climbR, climbZ);
            var activeFloor = P.proj(dUx * climbR, dUy * climbR, 0);

            ctx.save();
            // Blazing crimson wake along the left V-wall from apex -> activePt
            ctx.strokeStyle = C.red;
            ctx.lineWidth = 4.2;
            ctx.globalAlpha = 0.92;
            ctx.beginPath();
            ctx.moveTo(origPt.x, origPt.y);
            ctx.lineTo(activePt.x, activePt.y);
            ctx.stroke();

            // Crisp vertical drop-line to active base projection
            ctx.strokeStyle = 'rgba(252,165,165,0.85)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(activePt.x, activePt.y);
            ctx.lineTo(activeFloor.x, activeFloor.y);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = C.red;
            ctx.beginPath(); ctx.arc(activeFloor.x, activeFloor.y, 3.8, 0, Math.PI * 2); ctx.fill();

            // Soft emerald ghost core at (0,0) showing the locked zero state that was just broken
            ctx.globalAlpha = 0.36;
            drawGlowOrb(ctx, origPt.x, origPt.y, 4.2, C.emerald, 0.5);
            ctx.globalAlpha = 1;

            // Active glowing crimson marble climbing the LEFT V-wall
            var pulseGlow = 1.15 + 0.25 * Math.sin(p * Math.PI * 14);
            drawGlowOrb(ctx, activePt.x, activePt.y, 7.4, C.red, pulseGlow);
            ctx.restore();
          }
        }

        if (shake && typeof shake.restore === 'function') shake.restore();

        // Subtle crimson edge-vignette pulse right at rim breakout
        if (pShock > 0.005 && pShock < 0.995 && typeof root.drawVignettePulse === 'function') {
          var vigInt = Math.sin(pShock * Math.PI) * 0.80;
          root.drawVignettePulse(ctx, W, H, vigInt, '#ef4444');
        }

        if (cam && typeof cam.reset === 'function') cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
