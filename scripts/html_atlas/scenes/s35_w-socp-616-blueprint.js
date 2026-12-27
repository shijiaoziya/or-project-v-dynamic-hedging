/**
 * Scene 35 (#w-socp-616-blueprint): 616 变量蓝图 — 3-Act OR-Novice Visual Masterclass
 * Unified choreographed stage (820x420, zoom = 1.0, duration = 22.0s, ZERO PPT cards, ZERO canvas title bar).
 *
 * Act 1 (0.00 -> 0.38): 今天只要决定 2 个数，凭啥长出 616 个变量？
 *   Start ONLY with today's 2 bright cyan/purple knobs (x_{t,fut}, x_{t,put}), then grow branch-by-branch:
 *   +10 (shadow x_{t+1} + u^+, u^-) -> 12 个仓位与买卖
 *   +4  (flood-walls eta_1, eta_10 + 3D cone heights t_1, t_2) -> 4 个辅助标尺
 *   +600 (600 miniature excess-loss water meters z_s) -> 合计 616 个变量!
 *
 * Act 2 (0.38 -> 0.72): 616 个变量凭啥几毫秒算完？鱼骨梳子 vs 38 万蜘蛛网！
 *   Flash scary tangled red 100% dense spiderweb (608x616 ≈ 37.5 万格全纠缠 -> 算不动 ✕),
 *   dissolve via tweenTransform into crisp 99% sparse fishbone/comb matrix,
 *   then spotlight ONE scenario row (第 s 条情景): touches ONLY left 16-col trunk + its OWN water meter z_s!
 *
 * Act 3 (0.72 -> 1.00): 剥壳取核：614 个脚手架退场，只吐出今天要下单的 2 个数！
 *   Parallel golden interior-point solve sweep (内点法 3 毫秒收敛 ✓ + drawImpactFlash) ->
 *   all 614 auxiliary variables dim to alpha = 0.14 ->
 *   ONLY today's 2 glowing execution dials (x_{t,fut}^*, x_{t,put}^*) pop out center-stage!
 *
 * Registers: window.SCENE_STUDIO['w-socp-616-blueprint']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    stageTint: 'rgba(15, 23, 42, 0.46)',
    pillBg: 'rgba(11, 15, 25, 0.90)',
    rail: 'rgba(148, 163, 184, 0.24)',
    axis: 'rgba(148, 163, 184, 0.50)',
    cyan: '#38bdf8',
    cyanBright: '#7dd3fc',
    put: '#c084fc',
    putBright: '#d8b4fe',
    gold: '#f7b731',
    red: '#ef5350',
    emerald: '#26a69a',
    emeraldBright: '#5eead4',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.10,
      text: '今天收盘前其实只需要决定 $2$ 个数：期货空头 $x_{t,\\text{fut}}$ 和看跌期权 $x_{t,\\text{put}}$——那为什么求解器里会长出整整 $616$ 个变量？'
    },
    {
      p0: 0.10,
      p1: 0.20,
      text: '第一步（$+10 \\to 12$）：为了明天不踩换月坑、且把买入手续费与卖出手续费拆开算清，必须挂上明天 $2$ 个影子仓位 $x_{t+1}$ 和今明买卖拆分 $u^+, u^-$。'
    },
    {
      p0: 0.20,
      p1: 0.29,
      text: '第二步（$+4 \\to 16$）：再挂上 $4$ 根辅助标尺——两期尾部防洪堤 $\\eta_1, \\eta_{10}$，以及把二阶锥蛋筒线性化的高度标尺 $t_1, t_2$。'
    },
    {
      p0: 0.29,
      p1: 0.38,
      text: '第三步（$+600 \\to 616$）：给未来 $5$ 日与 $10$ 日共 $600$ 条情景，每条各挂 $1$ 只微型「超额亏损水表」$z_s$——合计正好 $12+4+600=616$ 个变量！'
    },
    {
      p0: 0.38,
      p1: 0.51,
      text: '这么多变量不会算死机吗？如果 $608 \\times 616 \\approx 37.5$ 万格全部互相纠缠成一张红蜘蛛网，普通算法确实算不动！'
    },
    {
      p0: 0.51,
      p1: 0.72,
      text: '但真实矩阵是一把 $99\\%$ 全是 $0$ 的「稀疏鱼骨梳子」：点亮第 $s$ 条情景可以看到，它只连左侧 $16$ 列主干与自己那 $1$ 只水表 $z_s$，$300$ 条情景彼此互不打架！'
    },
    {
      p0: 0.72,
      p1: 0.83,
      text: '正因鱼骨结构极度稀疏，内点法只需几毫秒就能并行收敛，一次锁死全市场唯一全局最优解！'
    },
    {
      p0: 0.83,
      p1: 1.01,
      text: '最后「剥壳取核」：算完之后，$614$ 个脚手架变量（次期影子、买卖拆分、防洪堤与 $600$ 只水表）全部退场作废，只吐出今天真正下单的 $2$ 个数 $(x_{t,\\text{fut}}^*, x_{t,\\text{put}}^*)$！'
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

  function easeOutBack(t) {
    var x = clamp01(t);
    var c1 = 1.35;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: o.size || 11.5,
        color: o.color || C.ivory,
        weight: o.weight || 'bold',
        align: align,
        baseline: baseline
      });
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]|\\text|\\mathbb/g, ''), x, y, {
        size: o.size || 11.5,
        color: o.color || C.ivory,
        weight: o.weight || 'bold',
        align: align,
        baseline: baseline
      });
    }
    ctx.restore();
  }

  function drawDarkPill(ctx, cx, cy, w, h, alpha, strokeCol) {
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
    ctx.fillStyle = C.pillBg;
    roundRectPath(ctx, cx - w * 0.5, cy - h * 0.5, w, h, h * 0.42);
    ctx.fill();
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBracket(ctx, x, yTop, yBot, dir, lip, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + dir * lip, yTop);
    ctx.lineTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.lineTo(x + dir * lip, yBot);
    ctx.stroke();
    ctx.restore();
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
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

  function drawCurvedBranch(ctx, x0, y0, x1, y1, color, progress, lw, alpha) {
    if (progress <= 0.01) return;
    var dx = (x1 - x0) * 0.50;
    var steps = 20;
    var maxI = Math.max(1, Math.floor(steps * clamp01(progress)));
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i <= maxI; i++) {
      var u = (i / steps) * clamp01(progress);
      var inv = 1 - u;
      var px = inv * inv * inv * x0 + 3 * inv * inv * u * (x0 + dx) + 3 * inv * u * u * (x1 - dx) + u * u * u * x1;
      var py = inv * inv * inv * y0 + 3 * inv * inv * u * y0 + 3 * inv * u * u * y1 + u * u * u * y1;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function tweenRect(progress, fromR, toR) {
    if (typeof root.tweenTransform === 'function') {
      return root.tweenTransform(null, progress, fromR, toR, null);
    }
    var e = easeInOutCubic(progress);
    return {
      x: lerp(fromR.x, toR.x, e),
      y: lerp(fromR.y, toR.y, e),
      w: lerp(fromR.w, toR.w, e),
      h: lerp(fromR.h, toR.h, e)
    };
  }

  /**
   * Draw a crisp glowing rotary control knob (used for today's 2 decisions in Act 1 & Act 3).
   */
  function drawDecisionKnob(ctx, cx, cy, r, color, mathExpr, topLabel, subLabel, needleAng, alpha, dashed) {
    if (r <= 1 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    // Soft radial halo
    if (!dashed && typeof ctx.createRadialGradient === 'function') {
      var glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.75);
      glow.addColorStop(0, color === C.cyan ? 'rgba(56,189,248,0.34)' : 'rgba(192,132,252,0.34)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.75, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dial interior
    ctx.fillStyle = dashed ? 'rgba(15, 23, 42, 0.72)' : 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Outer calibrated ring
    if (dashed) setDashSafe(ctx, [4, 3]);
    ctx.strokeStyle = color;
    ctx.lineWidth = dashed ? 1.4 : Math.max(2.0, r * 0.06);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    setDashSafe(ctx, []);

    // Rotary scale ticks along top arc (only on larger hero knobs)
    if (!dashed && r >= 22) {
      ctx.strokeStyle = 'rgba(248,250,252,0.35)';
      ctx.lineWidth = 1.1;
      for (var tk = -3; tk <= 3; tk++) {
        var a = -Math.PI * 0.5 + tk * 0.36;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
        ctx.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5));
        ctx.stroke();
      }
      // Glowing rotary indicator pointer dot on rim
      var pa = needleAng != null ? needleAng : -Math.PI * 0.32;
      ctx.fillStyle = C.ivory;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(pa) * (r - 4), cy + Math.sin(pa) * (r - 4), Math.max(2.2, r * 0.075), 0, Math.PI * 2);
      ctx.fill();
    }

    // Labels inside / around knob
    if (r >= 46) {
      if (topLabel) {
        drawTag(ctx, topLabel, cx, cy - r * 0.44, {
          size: 11.5, color: color, weight: '700', align: 'center', baseline: 'middle'
        });
      }
      drawMathSafe(ctx, mathExpr, cx, cy + 2, {
        size: 18, color: C.ivory, weight: 'bold', align: 'center', baseline: 'middle'
      });
      if (subLabel) {
        drawTag(ctx, subLabel, cx, cy + r * 0.48, {
          size: 10.5, color: C.muted, weight: '600', align: 'center', baseline: 'middle'
        });
      }
    } else {
      drawMathSafe(ctx, mathExpr, cx, cy + 1, {
        size: Math.max(9.5, Math.min(13.5, r * 0.38)),
        color: dashed ? color : C.ivory,
        weight: 'bold',
        align: 'center',
        baseline: 'middle'
      });
      if (topLabel) {
        drawTag(ctx, topLabel, cx, cy - r - 11, {
          size: 10.5, color: color, weight: '700', align: 'center', baseline: 'middle'
        });
      }
    }

    ctx.restore();
  }

  /**
   * Draw a miniature circular "excess-loss water meter" dial (z_s).
   */
  function drawWaterMeter(ctx, cx, cy, r, fillFrac, highlighted, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = highlighted ? 'rgba(15, 23, 42, 0.96)' : 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Meter arc (safe emerald -> overflow gold/red)
    ctx.strokeStyle = highlighted ? C.emeraldBright : 'rgba(38, 166, 154, 0.65)';
    ctx.lineWidth = highlighted ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Active overflow arc when fillFrac > 0.05
    if (fillFrac > 0.05) {
      var startA = Math.PI * 0.78;
      var sweep = clamp01(fillFrac) * Math.PI * 1.44;
      ctx.strokeStyle = fillFrac > 0.65 ? C.gold : C.emeraldBright;
      ctx.lineWidth = highlighted ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, startA, startA + sweep);
      ctx.stroke();
    }

    // Meter needle
    var nAng = Math.PI * 0.78 + clamp01(fillFrac) * Math.PI * 1.44;
    ctx.strokeStyle = highlighted ? C.gold : C.ivory;
    ctx.lineWidth = highlighted ? 1.6 : 1.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(nAng) * (r * 0.68), cy + Math.sin(nAng) * (r * 0.68));
    ctx.stroke();

    ctx.fillStyle = highlighted ? C.gold : C.emeraldBright;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.2, r * 0.16), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draw miniature flood-wall gauge icon (eta_1, eta_10).
   */
  function drawFloodWall(ctx, cx, cy, w, h, labelExpr, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var left = cx - w * 0.5;
    var top = cy - h * 0.5;
    // Water wave below dam
    ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
    roundRectPath(ctx, left, cy, w, h * 0.5, 3);
    ctx.fill();

    // Golden horizontal flood-wall bar
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(left - 2, cy);
    ctx.lineTo(left + w + 2, cy);
    ctx.stroke();

    // Small dam posts
    ctx.fillStyle = C.gold;
    ctx.fillRect(left - 2, cy - 4, 3, 8);
    ctx.fillRect(left + w - 1, cy - 4, 3, 8);

    drawMathSafe(ctx, labelExpr, cx, top + 6, {
      size: 10.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
    });

    ctx.restore();
  }

  /**
   * Draw miniature glowing 3D ice-cream cone (||x_k||_2 <= t_k).
   */
  function drawMini3DCone(ctx, cx, cy, rx, h, alpha, boost) {
    if (alpha <= 0.01) return;
    var rX = Math.max(3, rx);
    var rY = Math.max(1.2, rx * 0.34);
    var halfH = h * 0.5;
    var topY = cy - halfH + rY * 0.5;
    var apexY = cy + halfH;
    var b = boost || 0;

    ctx.save();
    ctx.globalAlpha *= alpha;

    ctx.fillStyle = 'rgba(192, 132, 252, ' + (0.24 + 0.18 * b).toFixed(2) + ')';
    ctx.beginPath();
    ctx.moveTo(cx - rX, topY);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(cx + rX, topY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(cx, apexY);
    ctx.lineTo(cx, topY);
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.strokeStyle = b > 0.2 ? C.ivory : C.put;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - rX, topY);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(cx + rX, topY);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, topY, rX, rY, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.arc(cx, apexY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  root.SCENE_STUDIO['w-socp-616-blueprint'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var BASE_W = 820;
    var BASE_H = 420;

    // Deterministic tangled chords for Act 2A scary 100% dense spiderweb
    var WEB_CHORDS = [];
    for (var wi = 0; wi < 68; wi++) {
      var a1 = Math.sin(wi * 1.91 + 0.4) * 0.5 + 0.5;
      var a2 = Math.cos(wi * 2.73 + 1.1) * 0.5 + 0.5;
      var b1 = Math.sin(wi * 3.17 + 2.2) * 0.5 + 0.5;
      var b2 = Math.cos(wi * 1.43 + 0.7) * 0.5 + 0.5;
      WEB_CHORDS.push({ u0: a1, v0: a2, u1: b1, v1: b2 });
    }

    // Deterministic water-meter needle values for Act 1 fan
    var METER_FILLS = [];
    for (var mi = 0; mi < 24; mi++) {
      METER_FILLS.push(mi % 5 === 0 ? (0.45 + 0.40 * Math.abs(Math.sin(mi * 1.7))) : 0.04);
    }

    return root.createStudioStage(el, {
      title: '616 变量 × 608 约束 SOCP 稀疏蓝图',
      height: BASE_H,
      duration: 22.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        // Uniform zoom = 1.0 fit inside viewport (zero pan clipping)
        var sc = Math.min(w / BASE_W, h / BASE_H);
        var ox = (w - BASE_W * sc) * 0.5;
        var oy = (h - BASE_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle ambient radial wash (no boxes, no top title bar)
        if (typeof ctx.createRadialGradient === 'function') {
          var bgGrad = ctx.createRadialGradient(410, 210, 30, 410, 210, 440);
          bgGrad.addColorStop(0, 'rgba(30, 41, 59, 0.24)');
          bgGrad.addColorStop(1, 'rgba(11, 15, 25, 0)');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, BASE_W, BASE_H);
        }

        // Mild impact shake on Act 2A spiderweb slam
        var webSlam = seg(p, 0.395, 0.445);
        var shakeImp = (webSlam > 0.01 && webSlam < 0.85) ? Math.pow(1 - webSlam / 0.85, 2.0) * 0.55 : 0;
        var shake = (shakeImp > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.0, freq: 44 })
          : null;

        // =====================================================================
        // ACT 1 (0.00 -> 0.38): 今天只要决定 2 个数，凭啥长出 616 个变量？
        // =====================================================================
        var act1FadeOut = 1 - easeInOutCubic(seg(p, 0.375, 0.415));
        if (act1FadeOut > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1FadeOut;

          var pDock      = seg(p, 0.085, 0.145);
          var pBranch10  = easeOutCubic(seg(p, 0.115, 0.205));
          var pBranch4   = easeOutCubic(seg(p, 0.205, 0.290));
          var pBranch600 = easeOutCubic(seg(p, 0.290, 0.365));

          // 2 Hero Knobs glide from center-stage to left trunk via tweenTransform
          var k1Rect = tweenRect(
            pDock,
            { x: 326, y: 204, w: 76, h: 76 },
            { x: 82,  y: 156, w: 52, h: 52 }
          );
          var k2Rect = tweenRect(
            pDock,
            { x: 494, y: 204, w: 76, h: 76 },
            { x: 82,  y: 254, w: 52, h: 52 }
          );

          // Opening micro-caption over centered 2 knobs (fades as knobs dock left)
          var introTagA = 1 - easeOutCubic(seg(p, 0.075, 0.125));
          if (introTagA > 0.01) {
            drawTag(ctx, '今天只要决定 2 个数', 410, 108, {
              size: 16, color: C.ivory, weight: '700', align: 'center', baseline: 'middle', alpha: introTagA
            });
            drawTag(ctx, '期货空头 + 看跌期权', 410, 134, {
              size: 12, color: C.muted, weight: '600', align: 'center', baseline: 'middle', alpha: introTagA
            });
          }

          // Docked left header for the 2 hero knobs
          if (pDock > 0.35) {
            var leftHdrA = easeOutCubic(seg(pDock, 0.35, 1.0));
            drawTag(ctx, '2', 82, 50, {
              size: 16, color: C.cyanBright, weight: '800', mono: true, align: 'center', baseline: 'middle', alpha: leftHdrA
            });
            drawTag(ctx, '今天 2 个数', 82, 72, {
              size: 11, color: C.cyanBright, weight: '700', align: 'center', baseline: 'middle', alpha: leftHdrA
            });
          }

          // Branch 1 (+10 -> 12 个仓位与买卖)
          if (pBranch10 > 0.01) {
            var b1X = 248;
            // Curved filaments from today's 2 knobs to tomorrow shadow & u^± splitters
            drawCurvedBranch(ctx, k1Rect.x + k1Rect.w * 0.5, k1Rect.y, b1X - 42, 134, C.cyan, pBranch10, 1.5, 0.65);
            drawCurvedBranch(ctx, k2Rect.x + k2Rect.w * 0.5, k2Rect.y, b1X - 42, 134, C.put, pBranch10, 1.3, 0.55);
            drawCurvedBranch(ctx, k1Rect.x + k1Rect.w * 0.5, k1Rect.y, b1X - 46, 250, C.cyan, pBranch10, 1.5, 0.65);
            drawCurvedBranch(ctx, k2Rect.x + k2Rect.w * 0.5, k2Rect.y, b1X - 46, 250, C.put, pBranch10, 1.3, 0.55);

            // Header
            drawTag(ctx, '+10', b1X, 50, {
              size: 16, color: C.cyan, weight: '800', mono: true, align: 'center', baseline: 'middle', alpha: pBranch10
            });
            drawTag(ctx, '12 个仓位与买卖', b1X, 72, {
              size: 11, color: C.text, weight: '700', align: 'center', baseline: 'middle', alpha: pBranch10
            });

            // 2 Tomorrow Shadow Knobs (x_{t+1})
            drawDecisionKnob(ctx, b1X - 24, 134, 17, C.cyan, '$x_{t+1}$', null, null, null, pBranch10 * 0.9, true);
            drawDecisionKnob(ctx, b1X + 24, 134, 17, C.put, '$x_{t+1}$', null, null, null, pBranch10 * 0.9, true);
            drawTag(ctx, '明天 2 个影子仓位', b1X, 168, {
              size: 10.5, color: C.muted, weight: '600', align: 'center', baseline: 'middle', alpha: pBranch10
            });

            // 8 Buy/Sell Splitter Nodes (u^+, u^-) in clean 2x4 array
            var uCols = [b1X - 39, b1X - 13, b1X + 13, b1X + 39];
            var uRows = [232, 268];
            for (var ur = 0; ur < 2; ur++) {
              for (var uc = 0; uc < 4; uc++) {
                var isBuy = (uc % 2 === 0);
                var ux = uCols[uc];
                var uy = uRows[ur];
                var uPop = easeOutBack(seg(pBranch10, (ur * 4 + uc) * 0.06, 0.55 + (ur * 4 + uc) * 0.05));
                if (uPop <= 0.01) continue;
                ctx.save();
                ctx.globalAlpha *= clamp01(uPop);
                ctx.fillStyle = isBuy ? 'rgba(38, 166, 154, 0.25)' : 'rgba(239, 83, 80, 0.25)';
                ctx.strokeStyle = isBuy ? C.emeraldBright : C.red;
                ctx.lineWidth = 1.2;
                roundRectPath(ctx, ux - 10, uy - 10, 20, 20, 5);
                ctx.fill();
                ctx.stroke();
                drawMathSafe(ctx, isBuy ? '$u^+$' : '$u^-$', ux, uy + 1, {
                  size: 9.5, color: isBuy ? C.emeraldBright : C.red, weight: 'bold', align: 'center', baseline: 'middle'
                });
                ctx.restore();
              }
            }
            drawTag(ctx, '今明 8 个买卖拆分', b1X, 300, {
              size: 10.5, color: C.muted, weight: '600', align: 'center', baseline: 'middle', alpha: pBranch10
            });
          }

          // Branch 2 (+4 -> 4 个辅助标尺: eta_1, eta_10 + t_1, t_2)
          if (pBranch4 > 0.01) {
            var b2X = 424;
            drawCurvedBranch(ctx, 298, 134, b2X - 44, 138, C.gold, pBranch4, 1.4, 0.65);
            drawCurvedBranch(ctx, 298, 250, b2X - 44, 254, C.put, pBranch4, 1.4, 0.65);

            drawTag(ctx, '+4', b2X, 50, {
              size: 16, color: C.gold, weight: '800', mono: true, align: 'center', baseline: 'middle', alpha: pBranch4
            });
            drawTag(ctx, '4 个辅助标尺', b2X, 72, {
              size: 11, color: C.gold, weight: '700', align: 'center', baseline: 'middle', alpha: pBranch4
            });

            // 2 Flood-Wall Gauges (eta_1, eta_10)
            drawFloodWall(ctx, b2X - 24, 136, 36, 36, '$\\eta_1$', pBranch4);
            drawFloodWall(ctx, b2X + 24, 136, 36, 36, '$\\eta_{10}$', pBranch4);
            drawTag(ctx, '两期防洪堤', b2X, 172, {
              size: 10.5, color: C.gold, weight: '600', align: 'center', baseline: 'middle', alpha: pBranch4
            });

            // 2 Miniature Glowing 3D Cones (t_1, t_2)
            drawMini3DCone(ctx, b2X - 24, 248, 15, 38, pBranch4, 0.25);
            drawMini3DCone(ctx, b2X + 24, 248, 15, 38, pBranch4, 0.25);
            drawMathSafe(ctx, '$t_1$', b2X - 24, 280, { size: 10, color: C.putBright, align: 'center', baseline: 'middle', alpha: pBranch4 });
            drawMathSafe(ctx, '$t_2$', b2X + 24, 280, { size: 10, color: C.putBright, align: 'center', baseline: 'middle', alpha: pBranch4 });
            drawTag(ctx, '蛋筒高度标尺', b2X, 302, {
              size: 10.5, color: C.putBright, weight: '600', align: 'center', baseline: 'middle', alpha: pBranch4
            });

            // Subtle vertical trunk divider separating left 16 from right 600
            ctx.save();
            ctx.globalAlpha *= pBranch4 * 0.45;
            setDashSafe(ctx, [4, 4]);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(492, 92);
            ctx.lineTo(492, 326);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          // Branch 3 (+600 -> 600 只情景水表)
          if (pBranch600 > 0.01) {
            var b3X = 656;
            // Fan filaments radiating from trunk into the 600 water meters
            for (var fi = 0; fi < 7; fi++) {
              var fy = 114 + fi * 31;
              drawCurvedBranch(ctx, 476, 136 + (fi > 3 ? 114 : 0), 530, fy, C.emerald, pBranch600, 1.1, 0.45);
            }

            drawTag(ctx, '+600', b3X, 50, {
              size: 16, color: C.emeraldBright, weight: '800', mono: true, align: 'center', baseline: 'middle', alpha: pBranch600
            });
            drawTag(ctx, '600 只情景水表', b3X, 72, {
              size: 11, color: C.emeraldBright, weight: '700', align: 'center', baseline: 'middle', alpha: pBranch600
            });

            // Left bank (5d: z_1, 300 meters) + Right bank (10d: z_10, 300 meters)
            var banks = [
              { x0: 544, label: '5 日 300 只' },
              { x0: 696, label: '10 日 300 只' }
            ];
            for (var bk = 0; bk < 2; bk++) {
              var bx0 = banks[bk].x0;
              for (var mr = 0; mr < 4; mr++) {
                for (var mc = 0; mc < 3; mc++) {
                  var mIdx = bk * 12 + mr * 3 + mc;
                  var mLocal = easeOutCubic(seg(pBranch600, (mr * 3 + mc) * 0.035, 0.55 + (mr * 3 + mc) * 0.035));
                  if (mLocal <= 0.01) continue;
                  var mx = bx0 + mc * 32;
                  var my = 114 + mr * 36;
                  // Skip middle cell near center hero meter
                  drawWaterMeter(ctx, mx, my, 10.5, METER_FILLS[mIdx], false, mLocal * 0.85);
                }
              }
              drawTag(ctx, '⋮', bx0 + 32, 246, {
                size: 14, color: C.emeraldBright, align: 'center', baseline: 'middle', alpha: pBranch600
              });
              drawTag(ctx, banks[bk].label, bx0 + 32, 268, {
                size: 10.5, color: C.muted, weight: '600', align: 'center', baseline: 'middle', alpha: pBranch600
              });
            }

            // Zoomed Hero Water Meter (z_s) explaining the concept visually at a glance!
            var heroP = easeOutBack(seg(pBranch600, 0.35, 0.92));
            if (heroP > 0.01) {
              var hx = 652;
              var hy = 310;
              drawDarkPill(ctx, hx, hy, 214, 42, clamp01(heroP), 'rgba(94, 234, 212, 0.45)');
              drawWaterMeter(ctx, hx - 76, hy, 14, 0.74, true, clamp01(heroP));
              drawMathSafe(ctx, '超额亏损水表 $z_s$', hx + 18, hy, {
                size: 11.5, color: C.emeraldBright, weight: 'bold', align: 'center', baseline: 'middle', alpha: clamp01(heroP)
              });
            }
          }

          // Render the 2 Hero Knobs on top of branch wires
          drawDecisionKnob(
            ctx, k1Rect.x, k1Rect.y, k1Rect.w * 0.5,
            C.cyan, '$x_{t,\\text{fut}}$', '期货', null, -Math.PI * 0.68, 1.0, false
          );
          drawDecisionKnob(
            ctx, k2Rect.x, k2Rect.y, k2Rect.w * 0.5,
            C.put, '$x_{t,\\text{put}}$', '期权', null, -Math.PI * 0.25, 1.0, false
          );

          // Bottom Live Variable Tally Spine (clean single line, no PPT card)
          var tallyExpr = '$\\text{今日决策：}2\\;\\text{个数}$';
          var tallyCol = C.cyanBright;
          if (p >= 0.29) {
            var curTotal = Math.round(lerp(16, 616, easeOutCubic(seg(p, 0.29, 0.355))));
            tallyExpr = '$12 + 4 + 600 = ' + curTotal + '\\;\\text{个变量}$';
            tallyCol = C.gold;
          } else if (p >= 0.205) {
            tallyExpr = '$12 + 4 = 16\\;\\text{核心主干}$';
            tallyCol = C.gold;
          } else if (p >= 0.115) {
            tallyExpr = '$2 + 10 = 12\\;\\text{仓位与买卖}$';
            tallyCol = C.cyanBright;
          }
          drawMathSafe(ctx, tallyExpr, 410, 382, {
            size: 13.5, color: tallyCol, weight: 'bold', align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (0.38 -> 0.72) & ACT 3 (0.72 -> 1.00):
        //   SPIDERWEB -> 99% SPARSE FISHBONE -> PARALLEL SOLVE -> PEEL TO 2 KNOBS
        // =====================================================================
        var act2Enter = easeOutCubic(seg(p, 0.385, 0.435));
        if (act2Enter > 0.01) {
          var mX = 128;
          var mY = 64;
          var mW = 564;
          var mH = 290;

          var cTrunkW = 108;             // 128..236 (16-column trunk: 12 + 4)
          var cCombX = mX + cTrunkW;     // 236..692 (600-column water meters)
          var cCombW = mW - cTrunkW;     // 456
          var cCombMid = cCombX + cCombW * 0.5; // 464

          var rCoreH = 74;               // 64..138 (8 core rows: 4 eq + 2 margin + 2 cones)
          var rZ1Y = mY + rCoreH;        // 138..246 (300 5d rows)
          var rZ1H = 108;
          var rZ2Y = rZ1Y + rZ1H;        // 246..354 (300 10d rows)
          var rZ2H = mY + mH - rZ2Y;

          // Transition envelopes
          var pDissolve  = seg(p, 0.495, 0.565);   // Spiderweb dissolves into sparse fishbone
          var pFishbone  = easeOutCubic(seg(p, 0.505, 0.580));
          var pSpotRow   = easeOutCubic(seg(p, 0.585, 0.640)) * (1 - easeOutCubic(seg(p, 0.720, 0.755)));
          var pSolveWave = easeInOutCubic(seg(p, 0.725, 0.795));
          var pFlash     = seg(p, 0.775, 0.855);
          var pPeel      = easeInOutCubic(seg(p, 0.805, 0.905));

          // In Act 3, keep only the faint matrix skeleton at alpha <= 0.10 (zero B3 text ghosting!)
          var matrixAlpha = act2Enter * lerp(1.0, 0.10, pPeel);
          var b3TextAlpha = 1 - easeOutCubic(seg(p, 0.705, 0.720));

          // -------------------------------------------------------------------
          // 2A. SCARY RED 100% DENSE SPIDERWEB (0.385 -> 0.565)
          // -------------------------------------------------------------------
          var webAlpha = act2Enter * (1 - easeInOutCubic(pDissolve));
          if (webAlpha > 0.01) {
            var webRect = tweenRect(
              pDissolve,
              { x: mX, y: mY, w: mW, h: mH },
              { x: mX + 18, y: mY + 14, w: mW - 36, h: mH - 28 }
            );
            ctx.save();
            ctx.globalAlpha = webAlpha;

            // Dense crimson tangled cell backdrop
            ctx.fillStyle = 'rgba(239, 83, 80, 0.17)';
            ctx.fillRect(webRect.x, webRect.y, webRect.w, webRect.h);

            // Dense red mesh grid
            ctx.strokeStyle = 'rgba(239, 83, 80, 0.24)';
            ctx.lineWidth = 0.85;
            for (var wx = 0; wx <= 24; wx++) {
              var gx = webRect.x + (wx / 24) * webRect.w;
              ctx.beginPath(); ctx.moveTo(gx, webRect.y); ctx.lineTo(gx, webRect.y + webRect.h); ctx.stroke();
            }
            for (var wy = 0; wy <= 14; wy++) {
              var gy = webRect.y + (wy / 14) * webRect.h;
              ctx.beginPath(); ctx.moveTo(webRect.x, gy); ctx.lineTo(webRect.x + webRect.w, gy); ctx.stroke();
            }

            // Chaotic crisscrossing red/orange spiderweb chords
            for (var ci = 0; ci < WEB_CHORDS.length; ci++) {
              var ch = WEB_CHORDS[ci];
              ctx.strokeStyle = ci % 3 === 0 ? 'rgba(251, 146, 60, 0.42)' : 'rgba(239, 83, 80, 0.48)';
              ctx.lineWidth = 1.05;
              ctx.beginPath();
              ctx.moveTo(webRect.x + ch.u0 * webRect.w, webRect.y + ch.v0 * webRect.h);
              ctx.lineTo(webRect.x + ch.u1 * webRect.w, webRect.y + ch.v1 * webRect.h);
              ctx.stroke();
            }

            // Red brackets
            drawBracket(ctx, webRect.x - 4, webRect.y - 2, webRect.y + webRect.h + 2, 1, 10, C.red, 2.2);
            drawBracket(ctx, webRect.x + webRect.w + 4, webRect.y - 2, webRect.y + webRect.h + 2, -1, 10, C.red, 2.2);

            // Crisp floating dark pill warning over the red web
            drawDarkPill(ctx, 410, 204, 344, 62, 0.96, 'rgba(239, 83, 80, 0.65)');
            drawTag(ctx, '100% 稠密蜘蛛网', 410, 190, {
              size: 16, color: C.red, weight: '800', align: 'center', baseline: 'middle'
            });
            drawTag(ctx, '608 × 616 ≈ 37.5 万格全纠缠 → 算不动 ✕', 410, 217, {
              size: 12, color: C.ivory, weight: '700', align: 'center', baseline: 'middle'
            });

            ctx.restore();
          }

          // -------------------------------------------------------------------
          // 2B. CRISP 99% SPARSE FISHBONE / COMB MATRIX (0.505 -> 1.00)
          // -------------------------------------------------------------------
          if (pFishbone > 0.01) {
            // Subtle dim of non-spotlight parts during Act 2C single-row spotlight
            var nonSpotMul = lerp(1.0, 0.48, pSpotRow);

            ctx.save();
            ctx.globalAlpha = pFishbone * matrixAlpha;

            // Matrix arena fill
            ctx.fillStyle = C.stageTint;
            ctx.fillRect(mX, mY, mW, mH);

            // Calm empty zero-dot lattice across the sparse void
            ctx.fillStyle = 'rgba(148, 163, 184, 0.13)';
            for (var zx = cCombX + 12; zx < mX + mW - 6; zx += 18) {
              for (var zy = mY + 10; zy < mY + mH - 6; zy += 16) {
                ctx.fillRect(zx, zy, 1.5, 1.5);
              }
            }

            // Partition dividers
            ctx.strokeStyle = C.rail;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(cCombX, mY); ctx.lineTo(cCombX, mY + mH);
            ctx.moveTo(mX, rZ1Y);   ctx.lineTo(mX + mW, rZ1Y);
            ctx.moveTo(mX, rZ2Y);   ctx.lineTo(mX + mW, rZ2Y);
            ctx.stroke();

            setDashSafe(ctx, [3, 4]);
            ctx.strokeStyle = 'rgba(38, 166, 154, 0.24)';
            ctx.beginPath();
            ctx.moveTo(cCombMid, rZ1Y);
            ctx.lineTo(cCombMid, mY + mH);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Outer matrix brackets
            drawBracket(ctx, mX - 4, mY - 2, mY + mH + 2, 1, 10, C.axis, 2.2);
            drawBracket(ctx, mX + mW + 4, mY - 2, mY + mH + 2, -1, 10, C.axis, 2.2);

            // Column headers & left row labels (hidden cleanly once Act 3 p >= 0.72 begins)
            if (b3TextAlpha > 0.01) {
              drawTag(ctx, '16 列核心主干', mX + cTrunkW * 0.5, 44, {
                size: 11.5, color: C.cyanBright, weight: '700', align: 'center', baseline: 'middle', alpha: b3TextAlpha
              });
              drawTag(ctx, '600 只独立情景水表', cCombX + cCombW * 0.5, 44, {
                size: 11.5, color: C.emeraldBright, weight: '700', align: 'center', baseline: 'middle', alpha: b3TextAlpha
              });

              drawTag(ctx, '8 条核心', mX - 14, mY + rCoreH * 0.5, {
                size: 10.5, color: C.cyanBright, weight: '700', align: 'right', baseline: 'middle', alpha: nonSpotMul * b3TextAlpha
              });
              drawTag(ctx, '300 条 5日', mX - 14, rZ1Y + rZ1H * 0.5, {
                size: 10.5, color: C.emeraldBright, weight: '700', align: 'right', baseline: 'middle',
                alpha: (1 - pSpotRow) * b3TextAlpha
              });
              drawTag(ctx, '300 条 10日', mX - 14, rZ2Y + rZ2H * 0.5, {
                size: 10.5, color: C.emeraldBright, weight: '700', align: 'right', baseline: 'middle', alpha: nonSpotMul * b3TextAlpha
              });
            }

            // Top-left 8x16 Dense Core inside the fishbone head
            ctx.save();
            ctx.globalAlpha *= nonSpotMul;
            // 4 continuity eqs
            ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
            roundRectPath(ctx, mX + 5, mY + 6, 64, 22, 3);
            ctx.fill();
            // 2 margin rows (30%)
            ctx.fillStyle = 'rgba(239, 83, 80, 0.65)';
            roundRectPath(ctx, mX + 5, mY + 32, 34, 12, 2.5);
            ctx.fill();
            // 2 miniature glowing 3D cones inside cone band
            drawMini3DCone(ctx, mX + 24, mY + 58, 9, 20, 1.0, 0.2);
            drawMini3DCone(ctx, mX + 54, mY + 58, 9, 20, 1.0, 0.2);
            // t_1, t_2 gold pins in cols 13..16
            ctx.fillStyle = C.gold;
            roundRectPath(ctx, mX + 82, mY + 50, 9, 7, 2); ctx.fill();
            roundRectPath(ctx, mX + 94, mY + 58, 9, 7, 2); ctx.fill();

            // Left 16-column vertical trunk spine (x_t, x_{t+1} + eta_1, eta_10)
            ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
            ctx.fillRect(mX + 8, rZ1Y + 4, 18, rZ1H - 8);
            ctx.fillRect(mX + 8, rZ2Y + 4, 18, rZ2H - 8);
            ctx.fillStyle = 'rgba(192, 132, 252, 0.36)';
            ctx.fillRect(mX + 30, rZ2Y + 4, 18, rZ2H - 8);
            ctx.fillStyle = 'rgba(247, 183, 49, 0.62)';
            ctx.fillRect(mX + 76, rZ1Y + 4, 8, rZ1H - 8);
            ctx.fillRect(mX + 88, rZ2Y + 4, 8, rZ2H - 8);
            ctx.restore();

            // Right 600-column sparse fishbone diagonal combs (each tooth = 1 independent water meter!)
            var drawCombBand = function (bx, by, bw, bh) {
              var nTeeth = 32;
              var pad = 6;
              var sx = (bw - pad * 2) / nTeeth;
              var sy = (bh - pad * 2) / nTeeth;
              var waveX = mX + mW * pSolveWave;
              for (var k = 0; k < nTeeth; k++) {
                var tx = bx + pad + k * sx;
                var ty = by + pad + k * sy;
                var inWave = (p >= 0.725 && p <= 0.82) ? Math.exp(-Math.pow((tx - waveX) / 42, 2)) : 0;
                ctx.save();
                ctx.globalAlpha *= nonSpotMul;
                ctx.fillStyle = inWave > 0.3 ? C.gold : (k % 2 === 0 ? C.emeraldBright : C.emerald);
                ctx.fillRect(tx, ty, Math.max(3.4, sx + 0.8), Math.max(2.2, sy + 0.6));
                ctx.restore();
              }
            };
            drawCombBand(cCombX, rZ1Y, cCombW * 0.5, rZ1H);
            drawCombBand(cCombMid, rZ2Y, cCombW * 0.5, rZ2H);

            // Huge empty upper-right zero-void watermark (hidden cleanly once Act 3 p >= 0.72 begins)
            if (b3TextAlpha > 0.01) {
              var voidCx = cCombX + cCombW * 0.52;
              ctx.save();
              ctx.globalAlpha *= lerp(1.0, 0.65, pSpotRow) * b3TextAlpha;
              drawTag(ctx, '99% 全是 0', voidCx, 90, {
                size: 22, color: C.emeraldBright, weight: '800', align: 'center', baseline: 'middle'
              });
              drawTag(ctx, '稀疏鱼骨 → 毫秒求唯一解 ✓', voidCx, 116, {
                size: 11.5, color: C.gold, weight: '700', align: 'center', baseline: 'middle'
              });
              // Subtle ghost "0" in the two massive off-diagonal empty quadrants
              drawTag(ctx, '0', cCombMid + cCombW * 0.25, rZ1Y + rZ1H * 0.5, {
                size: 24, color: C.dim, weight: '700', mono: true, align: 'center', baseline: 'middle', alpha: 0.45
              });
              drawTag(ctx, '0', cCombX + cCombW * 0.25, rZ2Y + rZ2H * 0.5, {
                size: 24, color: C.dim, weight: '700', mono: true, align: 'center', baseline: 'middle', alpha: 0.45
              });
              ctx.restore();
            }

            ctx.restore(); // end matrixAlpha scope

            // -----------------------------------------------------------------
            // 2C. SPOTLIGHT ONE SCENARIO ROW (0.585 -> 0.755)
            // -----------------------------------------------------------------
            if (pSpotRow > 0.01) {
              var rowY = rZ1Y + rZ1H * 0.54; // ~196
              var zColX = cCombX + 6 + (cCombW * 0.5 - 12) * 0.54; // ~362

              ctx.save();
              ctx.globalAlpha = pSpotRow;

              // Subtle golden highlight ribbon across the active scenario row
              ctx.fillStyle = 'rgba(247, 183, 49, 0.11)';
              ctx.fillRect(mX + 1, rowY - 12, mW - 2, 24);

              // Left row badge "第 s 条情景 ->"
              drawDarkPill(ctx, 64, rowY, 108, 24, 0.94, 'rgba(247, 183, 49, 0.55)');
              drawMathSafe(ctx, '第 $s$ 条情景', 60, rowY, {
                size: 11, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
              });
              drawArrowHead(ctx, 114, rowY, 125, rowY, 6, C.gold);

              // Bright lit trunk nodes (x_t and eta_1)
              ctx.fillStyle = C.cyanBright;
              roundRectPath(ctx, mX + 8, rowY - 6, 18, 12, 3);
              ctx.fill();
              ctx.fillStyle = C.gold;
              roundRectPath(ctx, mX + 76, rowY - 6, 10, 12, 3);
              ctx.fill();

              // Clean luminous ray hopping across the zero void to its OWN single water meter z_s
              ctx.strokeStyle = C.emeraldBright;
              ctx.lineWidth = 2.0;
              setDashSafe(ctx, [5, 4]);
              ctx.beginPath();
              ctx.moveTo(mX + 90, rowY);
              ctx.lineTo(zColX - 15, rowY);
              ctx.stroke();
              setDashSafe(ctx, []);

              // Small "跳过空白 0" tag floating cleanly below the empty hop
              drawTag(ctx, '跳过空白 0', (mX + 90 + zColX - 15) * 0.5, rowY + 18, {
                size: 10, color: C.muted, weight: '600', align: 'center', baseline: 'middle'
              });

              // Glowing circular water meter z_s popping right at (zColX, rowY)!
              ctx.strokeStyle = 'rgba(94, 234, 212, 0.45)';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.arc(zColX, rowY, 17, 0, Math.PI * 2);
              ctx.stroke();
              drawWaterMeter(ctx, zColX, rowY, 12, 0.72, true, 1.0);
              drawDarkPill(ctx, zColX, rowY - 26, 78, 20, 0.92, 'rgba(94, 234, 212, 0.5)');
              drawMathSafe(ctx, '水表 $z_s$', zColX, rowY - 26, {
                size: 10.5, color: C.emeraldBright, weight: 'bold', align: 'center', baseline: 'middle'
              });

              // Dim dashed marker showing the other 599 meters are completely untouched
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
              ctx.lineWidth = 1.2;
              setDashSafe(ctx, [3, 5]);
              ctx.beginPath();
              ctx.moveTo(zColX + 18, rowY);
              ctx.lineTo(mX + mW - 8, rowY);
              ctx.stroke();
              setDashSafe(ctx, []);
              drawTag(ctx, '其余 599 只水表互不串门', (zColX + 18 + mX + mW - 8) * 0.5, rowY - 17, {
                size: 10.5, color: C.muted, weight: '600', align: 'center', baseline: 'middle'
              });

              // Bottom clear plain-Chinese takeaway pill
              drawDarkPill(ctx, 410, 384, 488, 28, 0.94, 'rgba(94, 234, 212, 0.45)');
              drawMathSafe(ctx, '第 $s$ 条情景只连主干 $+$ 自己的 $1$ 只水表 $z_s$ · $300$ 条情景彼此互不打架！', 410, 384, {
                size: 11.5, color: C.ivory, weight: 'bold', align: 'center', baseline: 'middle'
              });

              ctx.restore();
            }

            // -----------------------------------------------------------------
            // 3A. PARALLEL GOLDEN SOLVE SWEEP + IMPACT FLASH (0.725 -> 0.855)
            // -----------------------------------------------------------------
            if (p >= 0.725 && p <= 0.86) {
              var waveX = mX + mW * pSolveWave;
              var waveA = (1 - easeOutCubic(seg(p, 0.785, 0.845))) * easeOutCubic(seg(p, 0.725, 0.745));
              if (waveA > 0.01) {
                ctx.save();
                ctx.globalAlpha = waveA;
                if (typeof ctx.createLinearGradient === 'function') {
                  var wg = ctx.createLinearGradient(waveX - 46, mY, waveX + 18, mY);
                  wg.addColorStop(0, 'rgba(247, 183, 49, 0)');
                  wg.addColorStop(0.75, 'rgba(247, 183, 49, 0.34)');
                  wg.addColorStop(1, 'rgba(248, 250, 252, 0.65)');
                  ctx.fillStyle = wg;
                  ctx.fillRect(Math.max(mX, waveX - 46), mY, Math.min(64, mX + mW - Math.max(mX, waveX - 46)), mH);
                }
                ctx.strokeStyle = C.gold;
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(waveX, mY - 4);
                ctx.lineTo(waveX, mY + mH + 4);
                ctx.stroke();
                ctx.restore();
              }

              // Golden convergence badge above matrix
              var badgeA = easeOutCubic(seg(p, 0.745, 0.785)) * (1 - easeOutCubic(seg(p, 0.835, 0.860)));
              if (badgeA > 0.01) {
                drawDarkPill(ctx, 410, 30, 196, 26, badgeA, 'rgba(247, 183, 49, 0.65)');
                drawTag(ctx, '内点法 3 毫秒收敛 ✓', 410, 30, {
                  size: 12.5, color: C.gold, weight: '800', align: 'center', baseline: 'middle', alpha: badgeA
                });
              }
            }

            // Impact flash on today's x_t core when interior-point locks optimum
            if (pFlash > 0.01 && pFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, mX + 20, mY + 26, 72, pFlash, {
                color: C.gold,
                sparks: 12
              });
            }
          }

          // -------------------------------------------------------------------
          // 3B. PEEL THE SHELL: 614 AUXILIARY FADE TO 0.14 -> ONLY TODAY'S 2 KNOBS!
          // -------------------------------------------------------------------
          if (pPeel > 0.01) {
            var dial1 = tweenRect(
              pPeel,
              { x: mX + 14, y: mY + 22, w: 22, h: 22 },
              { x: 286,     y: 212,     w: 128, h: 128 }
            );
            var dial2 = tweenRect(
              pPeel,
              { x: mX + 34, y: mY + 22, w: 22, h: 22 },
              { x: 534,     y: 212,     w: 128, h: 128 }
            );

            // Subtle ghost tag noting the 614 dismissed scaffolding variables
            var ghostA = easeOutCubic(seg(p, 0.85, 0.92));
            if (ghostA > 0.01) {
              drawTag(ctx, '614 个脚手架变量退场', 610, 100, {
                size: 11, color: C.dim, weight: '600', align: 'center', baseline: 'middle', alpha: ghostA * 0.72
              });
            }

            // Top celebratory stage anchor (no bordered box)
            var headA = easeOutCubic(seg(p, 0.84, 0.91));
            if (headA > 0.01) {
              drawTag(ctx, '剥壳取核：内点法 3 毫秒收敛 ✓', 410, 56, {
                size: 15, color: C.gold, weight: '800', align: 'center', baseline: 'middle', alpha: headA
              });
              drawMathSafe(ctx, '$x_t^{\\text{raw}} = (x_{t,\\text{fut}}^*,\\; x_{t,\\text{put}}^*)$', 410, 84, {
                size: 12.5, color: C.ivory, weight: 'bold', align: 'center', baseline: 'middle', alpha: headA
              });
            }

            // Center glowing link between the 2 extracted execution dials
            if (pPeel > 0.55) {
              var linkA = seg(pPeel, 0.55, 1.0);
              ctx.save();
              ctx.globalAlpha = linkA * 0.75;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.6;
              setDashSafe(ctx, [4, 4]);
              ctx.beginPath();
              ctx.moveTo(dial1.x + dial1.w * 0.5 + 8, dial1.y);
              ctx.lineTo(dial2.x - dial2.w * 0.5 - 8, dial2.y);
              ctx.stroke();
              setDashSafe(ctx, []);
              drawDarkPill(ctx, 410, 212, 68, 24, linkA, 'rgba(247, 183, 49, 0.55)');
              drawTag(ctx, '今日 2 数', 410, 212, {
                size: 11, color: C.gold, weight: '700', align: 'center', baseline: 'middle', alpha: linkA
              });
              ctx.restore();
            }

            // Render Today's 2 Radiant Execution Dials center-stage!
            drawDecisionKnob(
              ctx, dial1.x, dial1.y, dial1.w * 0.5,
              C.cyan, '$x_{t,\\text{fut}}^*$', '今日期货下单', '做空对冲', -Math.PI * 0.72, clamp01(pPeel * 1.4), false
            );
            drawDecisionKnob(
              ctx, dial2.x, dial2.y, dial2.w * 0.5,
              C.put, '$x_{t,\\text{put}}^*$', '今日期权下单', '买认沽保护', -Math.PI * 0.28, clamp01(pPeel * 1.4), false
            );

            // Bottom conclusion pill + next-scene handoff arrow
            var footA = easeOutCubic(seg(p, 0.87, 0.95));
            if (footA > 0.01) {
              drawDarkPill(ctx, 410, 354, 344, 30, footA, 'rgba(94, 234, 212, 0.55)');
              drawTag(ctx, '次期与水表全部作废 · 只执行今天 2 个数 ✓', 410, 354, {
                size: 12.5, color: C.emeraldBright, weight: '800', align: 'center', baseline: 'middle', alpha: footA
              });

              // Outgoing handoff arrow toward Scene 36 (滞回带)
              ctx.save();
              ctx.globalAlpha = footA * 0.9;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(612, 212);
              ctx.lineTo(682, 212);
              ctx.stroke();
              drawArrowHead(ctx, 612, 212, 686, 212, 7, C.gold);
              drawTag(ctx, '送入滞回带', 736, 212, {
                size: 11.5, color: C.gold, weight: '700', align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }
        }

        if (shake) shake.restore(ctx);
        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
