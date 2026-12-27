/**
 * Scene 37 (#w-vss-umbrella): 随机规划价值 — Birge–Louveaux 不等式 WS ≤ RP ≤ EEV
 * Pure Rigorous Two-Scenario Quantitative Derivation (duration = 28.0s, zoom = 1.0)
 * ZERO childish analogies, ZERO PPT boxes, ZERO top title bar.
 *
 * Exact §3.5.2 two-scenario single-asset model (x ∈ [-1, 0], u = |x| = -x ∈ [0, 1]):
 *   情景 1（暴跌, p=0.5）: h_1 = -10%, Σ_1 = -12% => L_1(x) = 0.10 + 0.12x
 *   情景 2（反弹, p=0.5）: h_2 = +8%,  Σ_2 = +10% => L_2(x) = -0.08 - 0.10x
 *   鲁棒惩罚项: ρ|x| = -0.02x => f_1(x) = 0.10 + 0.10x, f_2(x) = -0.08 - 0.12x
 *   真实目标: J(x) = max(L_1(x), L_2(x)) - 0.02x = max(f_1(x), f_2(x))
 *
 *   Act 0 (0.00..0.18): 随机规划基准体系定义（EV/EEV, RP, WS 信息与决策时序；VSS & EVPI；WS ≤ RP ≤ EEV）
 *   Act 1 (0.18..0.46): 确定性均值解 EV (h̄=-1%, Σ̄=-1%, 梯度 0.01 < ρ=0.02 => x_EV*=0) -> EEV = J(0) = 10.00%
 *   Act 2 (0.46..0.74): 两期随机规划解 RP (0.10+0.12x=-0.08-0.10x => x_RP*=-9/11≈-0.82) -> RP = 1.82%, VSS = 8.18%
 *   Act 3 (0.74..1.00): 完全信息下界 WS (x_1*=-1 => 0.00%, x_2*=0 => -8.00% => WS = 0.00%), EVPI = 1.82%, 1,995d 0违约
 *
 * Registers: window.SCENE_STUDIO['w-vss-umbrella']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    grid: 'rgba(148, 163, 184, 0.11)',
    axis: 'rgba(148, 163, 184, 0.44)',
    zeroAxis: 'rgba(148, 163, 184, 0.62)',
    s1: '#26a69a',           // 情景 1（暴跌）
    s2: '#fb923c',           // 情景 2（反弹）
    envelope: '#f8fafc',     // J(x) 上包络
    eev: '#ef5350',          // EEV = 10.00%
    rp: '#f7b731',           // RP = 1.82%
    vss: '#34d399',          // VSS = 8.18%
    ws: '#38bdf8',           // WS = 0.00% & EVPI = 1.82%
    text: '#e2e8f0',
    sub: '#cbd5e1',
    muted: '#94a3b8',
    dim: '#64748b',
    pillBg: '#0b0f19'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.09,
      text: '第0幕（随机规划基准定义）：对比三种信息决策范式——$\\text{EV/EEV}$（先取均值 $\\bar{\\xi}$ 再决策）、$\\text{RP}$（面对完整分布事前最优）、$\\text{WS}$（先观测未来情景 $\\xi_s$ 再逐一选最优）。'
    },
    {
      p0: 0.09,
      p1: 0.18,
      text: '由此引出两大核心价值度量：随机建模价值 $\\text{VSS}=\\text{EEV}-\\text{RP}$ 与完全信息价值 $\\text{EVPI}=\\text{RP}-\\text{WS}$，理论上恒满足 $\\text{WS} \\le \\text{RP} \\le \\text{EEV}$。'
    },
    {
      p0: 0.18,
      p1: 0.32,
      text: '第1幕（确定性均值解 EV）：构造双情景单资产算例（$p=0.5$ 暴跌 $h_1=-10\\%,\\Sigma_1=-12\\%$；$p=0.5$ 反弹 $h_2=+8\\%,\\Sigma_2=+10\\%$），取期望得均值问题 $\\mathcal{J}_{\\text{EV}}(x)=0.01-0.01x$。'
    },
    {
      p0: 0.32,
      p1: 0.46,
      text: '因均值梯度 $0.01 < \\rho=0.02$，确定性均值解被鲁棒项锁零在 $x_{\\text{EV}}^*=0$；代回真实随机目标 $\\mathcal{J}(0)=\\max(10\\%,-8\\%)=10.00\\%$，即均值解评估值 $\\text{EEV}=10.00\\%$。'
    },
    {
      p0: 0.46,
      p1: 0.61,
      text: '第2幕（随机规划最优解 RP）：在 $|x|\\in[0,1]$ 上同时展开两条含鲁棒惩罚直线 $L_1(x)-0.02x$ 与 $L_2(x)-0.02x$，其逐点上包络 $\\mathcal{J}(x)$ 构成严格凸 V 形函数。'
    },
    {
      p0: 0.61,
      p1: 0.74,
      text: '令两支相等 $0.10+0.12x=-0.08-0.10x$ 解得全局最优 $x_{\\text{RP}}^*=-9/11\\approx -0.82$，最优值 $\\text{RP}=1.82\\%$；相比均值解净降尾部目标 $\\text{VSS}=\\text{EEV}-\\text{RP}=8.18\\%$。'
    },
    {
      p0: 0.74,
      p1: 0.87,
      text: '第3幕（完全信息下界 WS）：若事前确知实现情景，情景 1 取 $x_1^*=-1$ 得 $0.00\\%$，情景 2 取 $x_2^*=0$ 得 $-8.00\\%$，取最差 $50\\%$ CVaR 得理论下界 $\\text{WS}=\\max(0\\%,-8\\%)=0.00\\%$。'
    },
    {
      p0: 0.87,
      p1: 1.01,
      text: 'Birge–Louveaux 不等式 $\\text{WS}(0.00\\%) \\le \\text{RP}(1.82\\%) \\le \\text{EEV}(10.00\\%)$ 严格成立：$\\text{EVPI}=1.82\\%$、$\\text{VSS}=8.18\\%$；全样本 $1{,}995$ 个交易日 $0$ 次违约！'
    }
  ];

  function getSubtitle(p) {
    for (var i = 0; i < SUBTITLES.length; i++) {
      if (p >= SUBTITLES[i].p0 && p < SUBTITLES[i].p1) return SUBTITLES[i].text;
    }
    return SUBTITLES[SUBTITLES.length - 1].text;
  }

  // Exact §3.5.2 functions in u = |x| = -x ∈ [0, 1]
  var U_STAR = 9 / 11;        // 0.81818... => x_RP* = -0.82
  var Y_EEV = 0.10;           // 10.00%
  var Y_RP = 0.20 / 11;       // 1.81818...% => 1.82%
  var Y_WS = 0.00;            // 0.00%

  function f1(u) {
    // L_1(-u) + 0.02u = (0.10 - 0.12u) + 0.02u = 0.10 - 0.10u
    return 0.10 - 0.10 * u;
  }

  function f2(u) {
    // L_2(-u) + 0.02u = (-0.08 + 0.10u) + 0.02u = -0.08 + 0.12u
    return -0.08 + 0.12 * u;
  }

  function Jval(u) {
    return Math.max(f1(u), f2(u));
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

  function drawPillPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 6, w * 0.5, h * 0.5);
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

  function drawPill(ctx, x, y, w, h, r, fill, stroke, lw) {
    ctx.save();
    drawPillPath(ctx, x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    var sz = o.size || 11;
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + sz + 'px ' + (o.mono ? MONO : SANS);
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    if (o.pill) {
      var tw = ctx.measureText(text).width;
      var padX = o.padX || 12;
      var padY = o.padY || 7;
      var pw = tw + padX;
      var ph = sz + padY;
      var px = align === 'left' ? x - padX * 0.5 : (align === 'right' ? x - pw + padX * 0.5 : x - pw * 0.5);
      drawPillPath(ctx, px, y - ph * 0.5, pw, ph, o.radius || 5);
      ctx.fillStyle = o.pillBg || C.pillBg;
      ctx.fill();
      if (o.pillStroke) {
        ctx.strokeStyle = o.pillStroke;
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
    }
    ctx.fillStyle = o.color || C.text;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    var sz = o.size || 11.5;
    var drawOpts = {
      size: sz,
      color: o.color || C.text,
      align: align,
      baseline: baseline,
      weight: o.weight || 'normal'
    };
    if (o.pill) {
      var mw = 68;
      if (typeof root.measureMath === 'function') {
        var met = root.measureMath(ctx, expr, drawOpts);
        mw = met && typeof met.width === 'number' ? met.width : 68;
      } else {
        ctx.save();
        ctx.font = sz + 'px ' + MONO;
        mw = ctx.measureText(String(expr).replace(/[$\\{}]/g, '')).width;
        ctx.restore();
      }
      var padX = o.padX || 12;
      var padY = o.padY || 8;
      var pw = mw + padX;
      var ph = Math.max(18, sz + padY);
      var px = align === 'left' ? x - padX * 0.5 : (align === 'right' ? x - pw + padX * 0.5 : x - pw * 0.5);
      drawPill(ctx, px, y - ph * 0.5, pw, ph, o.radius || 5, o.pillBg || C.pillBg, o.pillStroke || null, 1.0);
    }
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, drawOpts);
    }
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, drawOpts);
    return { width: 68, height: sz };
  }

  function drawMarble(ctx, cx, cy, r, color, glowAlpha) {
    ctx.save();
    if (glowAlpha > 0.01) {
      ctx.fillStyle = color;
      ctx.globalAlpha = glowAlpha * 0.30;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    var grad = ctx.createRadialGradient(cx - r * 0.30, cy - r * 0.35, r * 0.14, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.38, color);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  function drawLaserBeam(ctx, x1, x2, y, color, progress, activeBoost, pulsePhase) {
    if (progress <= 0.01) return;
    var curX2 = lerp(x1, x2, progress);
    var boost = clamp01(activeBoost || 0);
    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.14 + 0.22 * boost;
    ctx.lineWidth = 6.0 + 2.4 * boost;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(curX2, y);
    ctx.stroke();

    ctx.globalAlpha = 0.55 + 0.42 * boost;
    ctx.lineWidth = 1.6 + 0.6 * boost;
    ctx.setLineDash(boost > 0.28 ? [] : [5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(curX2, y);
    ctx.stroke();
    ctx.setLineDash([]);

    if (progress > 0.15) {
      var u = ((pulsePhase % 1) + 1) % 1;
      var px = lerp(x1, curX2, u);
      ctx.globalAlpha = 0.40 + 0.55 * boost;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, y, 2.2 + 1.0 * boost, 0, Math.PI * 2);
      ctx.fill();
    }

    if (progress > 0.92) {
      ctx.globalAlpha = 0.45 + 0.45 * boost;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(curX2, y, 3.4 + 1.6 * boost, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCaliper(ctx, x, yTop, yBot, ticks, color, alpha) {
    if (alpha <= 0.01 || Math.abs(yBot - yTop) < 4) return;
    if (typeof root.drawPhysicalRuler === 'function') {
      root.drawPhysicalRuler(ctx, x, yTop, yBot, ticks, {
        color: color,
        side: 'left',
        jawWidth: 8,
        tickWidth: 4.5,
        lineWidth: 1.8,
        alpha: alpha
      });
      return;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 8, yTop);
    ctx.lineTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.lineTo(x - 8, yBot);
    ctx.stroke();
    ctx.restore();
  }

  function drawDiamond(ctx, cx, cy, r, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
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

  function drawHBracket(ctx, x1, x2, y, color, alpha) {
    if (alpha <= 0.01 || x2 <= x1 + 6) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y - 6);
    ctx.lineTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.lineTo(x2, y - 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawAct0Taxonomy(ctx, p) {
    // Full alpha = 1.0 through p = 0.168 (100% crisp at p = 0.16), fast clean fade 0.168..0.178, strictly 0 at p >= 0.178
    if (p >= 0.178) return;
    var act0FadeOut = 1 - easeInOutCubic(seg(p, 0.168, 0.178));
    if (act0FadeOut <= 0.005) return;

    var aTrack1 = easeOutCubic(seg(p, 0.00, 0.03)) * act0FadeOut;
    var aTrack2 = easeOutCubic(seg(p, 0.025, 0.06)) * act0FadeOut;
    var aTrack3 = easeOutCubic(seg(p, 0.055, 0.09)) * act0FadeOut;
    var aOrder = easeOutCubic(seg(p, 0.085, 0.125)) * act0FadeOut;
    var aGaps = easeOutCubic(seg(p, 0.105, 0.145)) * act0FadeOut;

    ctx.save();

    // Subtle open 3-stage column guide headers (ZERO PPT title bar!)
    ctx.globalAlpha = 0.85 * act0FadeOut;
    drawTag(ctx, '信息输入', 204, 24, { size: 10.6, color: C.muted, align: 'center', weight: '700' });
    drawTag(ctx, '决策规则', 398, 24, { size: 10.6, color: C.muted, align: 'center', weight: '700' });
    drawTag(ctx, '目标基准', 626, 24, { size: 10.6, color: C.muted, align: 'center', weight: '700' });

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1.0;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(122, 38); ctx.lineTo(122, 276);
    ctx.moveTo(296, 38); ctx.lineTo(296, 276);
    ctx.moveTo(500, 38); ctx.lineTo(500, 276);
    ctx.stroke();
    ctx.setLineDash([]);

    var tracks = [
      {
        y: 84,
        alpha: aTrack1,
        color: C.eev,
        code: '$\\text{EV} / \\text{EEV}$',
        name: '确定性均值解',
        s1: '先取均值 $\\bar{\\xi}$',
        s2: '求确定解 $x_{\\text{EV}}^*$',
        s3: '真分布评估 $\\text{EEV}=\\mathcal{J}(x_{\\text{EV}}^*)$'
      },
      {
        y: 160,
        alpha: aTrack2,
        color: C.rp,
        code: '$\\text{RP}$',
        name: '两阶段随机规划',
        s1: '保留完整分布 $\\{\\xi_s\\}$',
        s2: '事前求最优 $x_{\\text{RP}}^*$',
        s3: '随机最优 $\\text{RP}=\\min_x \\mathcal{J}(x)$'
      },
      {
        y: 236,
        alpha: aTrack3,
        color: C.ws,
        code: '$\\text{WS}$',
        name: '完全信息下界',
        s1: '先观测情景 $\\xi_s$',
        s2: '逐情景选 $x_s^*$',
        s3: '理论下界 $\\text{WS}=\\text{CVaR}(\\min_x L_s)$'
      }
    ];

    for (var ti = 0; ti < tracks.length; ti++) {
      var tr = tracks[ti];
      if (tr.alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = tr.alpha;

      // Left paradigm identifier
      drawMathSafe(ctx, tr.code, 64, tr.y - 8, {
        size: 12.0, color: tr.color, align: 'center', weight: '700'
      });
      drawTag(ctx, tr.name, 64, tr.y + 12, {
        size: 9.8, color: C.muted, align: 'center', weight: '600'
      });

      // Step 1 -> Step 2 -> Step 3 flow pills
      drawPill(ctx, 134, tr.y - 17, 140, 34, 8, 'rgba(15, 23, 42, 0.86)', 'rgba(148, 163, 184, 0.28)', 1.0);
      drawMathSafe(ctx, tr.s1, 204, tr.y, { size: 10.4, color: C.text, align: 'center' });

      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(276, tr.y);
      ctx.lineTo(312, tr.y);
      ctx.stroke();
      drawArrowHead(ctx, 276, tr.y, 314, tr.y, 5.5, tr.color);

      drawPill(ctx, 316, tr.y - 17, 164, 34, 8, 'rgba(15, 23, 42, 0.86)', 'rgba(148, 163, 184, 0.28)', 1.0);
      drawMathSafe(ctx, tr.s2, 398, tr.y, { size: 10.4, color: C.text, align: 'center' });

      ctx.strokeStyle = tr.color;
      ctx.beginPath();
      ctx.moveTo(482, tr.y);
      ctx.lineTo(516, tr.y);
      ctx.stroke();
      drawArrowHead(ctx, 482, tr.y, 518, tr.y, 5.5, tr.color);

      drawPill(ctx, 520, tr.y - 17, 212, 34, 8, 'rgba(15, 23, 42, 0.90)', tr.color, 1.2);
      drawMathSafe(ctx, tr.s3, 626, tr.y, { size: 10.4, color: tr.color, align: 'center', weight: '700' });

      ctx.restore();
    }

    // Bottom horizontal Birge-Louveaux ordering & value-gap definition strip
    if (aOrder > 0.01) {
      ctx.save();
      ctx.globalAlpha = aOrder;

      var axY = 336;
      var xW = 136, xRNode = 342, xE = 648;

      // Ordering axis spine
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(96, axY);
      ctx.lineTo(686, axY);
      ctx.stroke();
      drawArrowHead(ctx, 672, axY, 690, axY, 6.0, C.axis);
      drawTag(ctx, '目标损失', 742, axY, { size: 9.8, color: C.muted, align: 'right' });

      // Key ordering equation centered cleanly above axis
      drawMathSafe(ctx, '$\\text{WS} \\le \\text{RP} \\le \\text{EEV}$', 495, 312, {
        size: 12.2, color: C.envelope, align: 'center', weight: '700',
        pill: true, pillBg: 'rgba(15, 23, 42, 0.90)', pillStroke: 'rgba(247, 183, 49, 0.42)', padX: 14, padY: 6
      });

      // 3 Benchmark nodes
      var nodes = [
        { x: xW, col: C.ws, sym: '$\\text{WS}$', sub: '完全信息下界' },
        { x: xRNode, col: C.rp, sym: '$\\text{RP}$', sub: '随机规划最优' },
        { x: xE, col: C.eev, sym: '$\\text{EEV}$', sub: '均值解评估' }
      ];
      for (var ni = 0; ni < nodes.length; ni++) {
        var nd = nodes[ni];
        drawMarble(ctx, nd.x, axY, 5.8, nd.col, 0.75);
        drawMathSafe(ctx, nd.sym, nd.x, 314, { size: 11.6, color: nd.col, align: 'center', weight: '700' });
        drawTag(ctx, nd.sub, nd.x, 353, { size: 9.6, color: C.muted, align: 'center' });
      }

      // Two value-gap brackets: EVPI & VSS
      if (aGaps > 0.01) {
        drawHBracket(ctx, xW + 6, xRNode - 6, 376, C.ws, aGaps);
        drawMathSafe(ctx, '$\\text{EVPI}=\\text{RP}-\\text{WS}$（完全信息价值）', (xW + xRNode) * 0.5, 396, {
          size: 10.4, color: C.ws, align: 'center', weight: '700'
        });

        drawHBracket(ctx, xRNode + 6, xE - 6, 376, C.vss, aGaps);
        drawMathSafe(ctx, '$\\text{VSS}=\\text{EEV}-\\text{RP}$（随机建模价值）', (xRNode + xE) * 0.5, 396, {
          size: 10.4, color: C.vss, align: 'center', weight: '700'
        });
      }

      ctx.restore();
    }

    ctx.restore();
  }

  root.SCENE_STUDIO['w-vss-umbrella'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var W = 760;
    var H = 430;
    var keyframes = [
      { p: 0.00, cx: 380, cy: 215, zoom: 1.0 },
      { p: 1.00, cx: 380, cy: 215, zoom: 1.0 }
    ];

    return root.createStudioStage(el, {
      height: H,
      duration: 28.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        // Remap Acts 1-3 cleanly into p ∈ [0.178, 1.00] -> q ∈ [0.00, 1.00]
        var q = seg(p, 0.178, 1.00);
        var mainAlpha = easeOutCubic(seg(p, 0.178, 0.188));

        // Act 1 shock impulse when x_EV*=0 is evaluated on real J(0)=10.00%
        var eevImpulse = 0;
        if (q >= 0.21 && q <= 0.28) {
          var sLocal = (q - 0.21) / 0.07;
          eevImpulse = Math.sin(sLocal * Math.PI) * (1 - 0.4 * sLocal);
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : null;
        if (cam) cam.apply(ctx);

        // Act 0: Stochastic-Programming Taxonomy Definition Beat (p = 0.00..0.18)
        drawAct0Taxonomy(ctx, p);

        if (mainAlpha <= 0.005) {
          if (cam) cam.reset(ctx);
          return;
        }

        ctx.save();
        ctx.globalAlpha = mainAlpha;

        var shake = (eevImpulse > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, eevImpulse, t, { maxAmp: 3.2, freq: 38 })
          : null;

        // -------------------------------------------------------------------
        // Unified Open Coordinate Space (Shared Y-Scale: -8.5% .. +11.5%)
        // -------------------------------------------------------------------
        var pT = 44;
        var ph = 310;               // 1% = 15.5px
        var yBotAxis = pT + ph;     // 354
        var yMin = -0.085;
        var yMax = 0.115;

        var xL = 62;
        var xR = 372;
        var pw = xR - xL;           // 310

        // Right 3-bar ladder (WS <= RP <= EEV left-to-right)
        var barW = 40;
        var xWS = 440;
        var xRP = 502;
        var xEEV = 564;
        var xCaliper = 602;

        function mapX(u) {
          return xL + u * pw;
        }

        function mapY(v) {
          return yBotAxis - ((v - yMin) / (yMax - yMin)) * ph;
        }

        var yZero = mapY(0.0);      // 222.25
        var yEEV = mapY(Y_EEV);     // 67.25
        var yRP = mapY(Y_RP);       // 194.07
        var yWS = mapY(Y_WS);       // 222.25
        var yS2Opt = mapY(-0.08);   // 346.25
        var xUStar = mapX(U_STAR);  // 315.64

        // -------------------------------------------------------------------
        // Remapped 3-Act Timeline Phases (q ∈ [0, 1] maps to p ∈ [0.178, 1.00])
        // -------------------------------------------------------------------
        // Act 1 (q = 0.00..0.34): 2 scenarios hit alpha=1.0 by p=0.193 -> mean-value EV lock -> EEV=10.00%
        var pAct1Scen = easeOutCubic(seg(q, 0.00, 0.015)) * (1 - easeInOutCubic(seg(q, 0.31, 0.36)));
        var pAct1Mean = easeOutCubic(seg(q, 0.04, 0.11)) * (1 - easeInOutCubic(seg(q, 0.31, 0.36)));
        var pEevLift = easeOutCubic(seg(q, 0.15, 0.21));
        var pEevFlash = seg(q, 0.19, 0.27);
        var pEevBeam = easeOutCubic(seg(q, 0.19, 0.25));
        var pEevBar = easeOutCubic(seg(q, 0.20, 0.27));

        // Act 2 (q = 0.34..0.68): f1(x), f2(x) & upper envelope J(x) -> solve x_RP*=-0.82 -> RP=1.82%, VSS=8.18%
        var pLinesDraw = easeOutCubic(seg(q, 0.34, 0.40));
        var pEnvGlow = easeOutCubic(seg(q, 0.38, 0.43));
        var pSlideOut = easeInOutCubic(seg(q, 0.40, 0.49));
        var pRebound = easeOutCubic(seg(q, 0.49, 0.54));
        var marbleU = q < 0.49 ? lerp(0, 1.0, pSlideOut) : lerp(1.0, U_STAR, pRebound);
        var marbleActive = q >= 0.40;
        var marbleVal = Jval(marbleU);
        var marblePx = mapX(marbleU);
        var marblePy = mapY(marbleVal);
        var pRpLock = easeOutCubic(seg(q, 0.53, 0.57));
        var pVssFlash = seg(q, 0.53, 0.61);
        var pVssCaliper = easeOutCubic(seg(q, 0.53, 0.59));

        // Act 3 (q = 0.68..1.00): Conditional optima (0.00%, -8.00%) -> WS=0.00% -> EVPI=1.82% -> 1,995d footer
        var pCondOpt = easeOutCubic(seg(q, 0.69, 0.77));
        var pWsBeam = easeOutCubic(seg(q, 0.74, 0.81));
        var pEvpiCaliper = easeOutCubic(seg(q, 0.79, 0.86));
        var pSummary = easeOutCubic(seg(q, 0.83, 0.91));
        var pFooter = easeOutCubic(seg(q, 0.87, 0.94));

        // -------------------------------------------------------------------
        // 1. Shared Axes & Full Gridlines (VISIBLE FROM t=0, ZERO top title bar)
        // -------------------------------------------------------------------
        drawMathSafe(ctx, '目标损失 $\\mathcal{J}(x)$', xL - 4, 22, {
          size: 11.2, color: C.text, align: 'left', weight: '700'
        });

        var yTicks = [
          { v: 0.10, lbl: '+10%' },
          { v: 0.08, lbl: '+8%' },
          { v: 0.04, lbl: '+4%' },
          { v: 0.00, lbl: '0%' },
          { v: -0.04, lbl: '-4%' },
          { v: -0.08, lbl: '-8%' }
        ];

        ctx.save();
        for (var yi = 0; yi < yTicks.length; yi++) {
          var tk = yTicks[yi];
          var gy = mapY(tk.v);
          var isZero = Math.abs(tk.v) < 1e-6;
          ctx.strokeStyle = isZero ? C.zeroAxis : C.grid;
          ctx.lineWidth = isZero ? 1.5 : 1.0;
          ctx.beginPath();
          ctx.moveTo(xL, gy);
          ctx.lineTo(tk.v >= -1e-6 ? (xEEV + barW * 0.5 + 12) : xR, gy);
          ctx.stroke();

          drawTag(ctx, tk.lbl, xL - 8, gy, {
            size: 10.0,
            color: isZero ? C.text : C.muted,
            align: 'right',
            mono: true,
            weight: isZero ? '700' : '500'
          });
        }

        // Left Y-axis & X-axis bottom rail
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(xL, yBotAxis);
        ctx.lineTo(xL, pT - 6);
        ctx.moveTo(xL, yBotAxis);
        ctx.lineTo(xR + 6, yBotAxis);
        ctx.stroke();
        drawArrowHead(ctx, xL, pT + 10, xL, pT - 8, 6, C.axis);

        // Subtle vertical dashed divider between Left Objective Curve & Right Ladder
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1.0;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(398, pT + 4);
        ctx.lineTo(398, yBotAxis - 4);
        ctx.stroke();
        ctx.setLineDash([]);

        // Left X-axis ticks (u = |x| ∈ [0, 1], cleanly separated from x_RP* = -0.82)
        var xTicks = [
          { u: 0.0, lbl: '0 (x=0)', align: 'left' },
          { u: 0.5, lbl: '0.5', align: 'center' },
          { u: 1.0, lbl: '1.0', align: 'center' }
        ];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var xt = xTicks[xi];
          var tx = mapX(xt.u);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tx, yBotAxis);
          ctx.lineTo(tx, yBotAxis + 5);
          ctx.stroke();
          drawTag(ctx, xt.lbl, tx, yBotAxis + 15, {
            size: 9.8, color: C.muted, align: xt.align, mono: true
          });
        }
        drawMathSafe(ctx, '空头仓位幅度 $|x|\\;(x\\in[-1,0])$', (xL + xR) * 0.5, yBotAxis + 36, {
          size: 10.4, color: C.muted, align: 'center'
        });
        ctx.restore();

        // -------------------------------------------------------------------
        // 2. ACT 1 (0.00..0.34): 双情景取均值 -> EV 梯度 0.01 < ρ=0.02 锁零 -> EEV=10.00%
        // -------------------------------------------------------------------
        if (pAct1Scen > 0.01) {
          ctx.save();
          ctx.globalAlpha = pAct1Scen;

          // Two concise quantitative scenario strips floating cleanly in open upper-middle area
          var c1x = 152, c2x = 304, cyScen = 112;
          drawPill(ctx, c1x - 68, cyScen - 32, 136, 68, 7, 'rgba(15, 23, 42, 0.86)', 'rgba(38, 166, 154, 0.45)', 1.1);
          drawTag(ctx, '情景 1 · 暴跌 (p=0.5)', c1x, cyScen - 18, { size: 10.2, color: C.s1, align: 'center', weight: '700' });
          drawMathSafe(ctx, '$h_1=-10\\%,\\;\\Sigma_1=-12\\%$', c1x, cyScen + 2, { size: 9.6, color: C.text, align: 'center' });
          drawMathSafe(ctx, '$L_1(x)=0.10+0.12x$', c1x, cyScen + 21, { size: 9.8, color: C.s1, align: 'center', weight: '700' });

          drawPill(ctx, c2x - 68, cyScen - 32, 136, 68, 7, 'rgba(15, 23, 42, 0.86)', 'rgba(251, 146, 60, 0.45)', 1.1);
          drawTag(ctx, '情景 2 · 反弹 (p=0.5)', c2x, cyScen - 18, { size: 10.2, color: C.s2, align: 'center', weight: '700' });
          drawMathSafe(ctx, '$h_2=+8\\%,\\;\\Sigma_2=+10\\%$', c2x, cyScen + 2, { size: 9.6, color: C.text, align: 'center' });
          drawMathSafe(ctx, '$L_2(x)=-0.08-0.10x$', c2x, cyScen + 21, { size: 9.8, color: C.s2, align: 'center', weight: '700' });

          if (pAct1Mean > 0.01) {
            ctx.globalAlpha = pAct1Mean;
            // Converging arrows into mean-value problem
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(c1x, cyScen + 38);
            ctx.lineTo(228, 178);
            ctx.lineTo(c2x, cyScen + 38);
            ctx.stroke();
            ctx.setLineDash([]);

            drawPill(ctx, 98, 182, 260, 74, 8, 'rgba(15, 23, 42, 0.92)', 'rgba(239, 83, 80, 0.48)', 1.2);
            drawMathSafe(ctx, '均值参数：$\\bar{h}=-1\\%,\\;\\bar{\\Sigma}=-1\\%$', 228, 198, {
              size: 10.2, color: C.sub, align: 'center'
            });
            drawMathSafe(ctx, '$\\mathcal{J}_{\\text{EV}}(x)=0.01-0.01x\\;(0.01<\\rho=0.02)$', 228, 219, {
              size: 10.0, color: C.text, align: 'center'
            });
            drawMathSafe(ctx, '均值解(空仓扛跌)：$x_{\\text{EV}}^* = 0$', 228, 241, {
              size: 10.4, color: C.eev, align: 'center', weight: '700'
            });

            // Curved pointer to u=0 evaluation point
            ctx.strokeStyle = C.eev;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(98, 224);
            ctx.quadraticCurveTo(72, 214, xL + 6, yEEV + 14);
            ctx.stroke();
            drawArrowHead(ctx, 72, 214, xL + 6, yEEV + 14, 6.0, C.eev);
          }

          ctx.restore();
        }

        // Act 1 lift from EV objective J_EV(0)=1% up to real stochastic J(0)=10.00%
        if (pEevLift > 0.01) {
          var yEvZero = mapY(0.01);
          var curLiftY = lerp(yEvZero, yEEV, pEevLift);
          ctx.save();
          ctx.strokeStyle = C.eev;
          ctx.globalAlpha = lerp(0.88, 0.45, seg(q, 0.34, 0.42));
          ctx.lineWidth = 2.0;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(xL, yEvZero);
          ctx.lineTo(xL, curLiftY);
          ctx.stroke();
          ctx.setLineDash([]);

          drawMarble(ctx, xL, curLiftY, 6.2, C.eev, q < 0.34 ? 1.0 : 0.45);

          if (q >= 0.21 && q < 0.40) {
            var eevTagA = easeOutCubic(seg(q, 0.21, 0.25)) * (1 - seg(q, 0.34, 0.40));
            if (eevTagA > 0.01) {
              ctx.globalAlpha = eevTagA;
              drawMathSafe(ctx, '$\\mathcal{J}(0)=\\max(10\\%,-8\\%)=10.00\\%$', xL + 12, yEEV - 14, {
                size: 10.2,
                color: '#fca5a5',
                align: 'left',
                weight: '700',
                pill: true,
                pillBg: '#0b0f19',
                pillStroke: C.eev,
                padX: 10,
                padY: 5
              });
            }
          }
          ctx.restore();
        }

        if (pEevFlash > 0.01 && pEevFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, xL, yEEV, 36, pEevFlash, { color: C.eev, sparks: 8 });
        }

        // -------------------------------------------------------------------
        // 3. ACT 2 (0.34..0.68): L_1(x)-0.02x & L_2(x)-0.02x -> V-Envelope J(x) -> RP=1.82%
        // -------------------------------------------------------------------
        if (pLinesDraw > 0.01) {
          var uEnd = lerp(0, 1.0, pLinesDraw);

          // Subtle area fill under upper envelope J(x) down to 0%
          if (pEnvGlow > 0.02) {
            ctx.save();
            ctx.globalAlpha = pEnvGlow;
            ctx.beginPath();
            ctx.moveTo(xL, yZero);
            ctx.lineTo(xL, mapY(Jval(0)));
            ctx.lineTo(xUStar, yRP);
            ctx.lineTo(xR, mapY(Jval(1)));
            ctx.lineTo(xR, yZero);
            ctx.closePath();
            var envGrad = ctx.createLinearGradient(0, yEEV, 0, yZero);
            envGrad.addColorStop(0, 'rgba(248, 250, 252, 0.10)');
            envGrad.addColorStop(1, 'rgba(248, 250, 252, 0.015)');
            ctx.fillStyle = envGrad;
            ctx.fill();
            ctx.restore();
          }

          // Branch 1: f1(u) = L_1(x) - 0.02x = 0.10 - 0.10u (teal)
          ctx.save();
          ctx.strokeStyle = C.s1;
          ctx.lineWidth = 2.1;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.moveTo(mapX(0), mapY(f1(0)));
          ctx.lineTo(mapX(uEnd), mapY(f1(uEnd)));
          ctx.stroke();

          if (pLinesDraw > 0.55) {
            ctx.globalAlpha = seg(pLinesDraw, 0.55, 1.0);
            drawMathSafe(ctx, '暴跌情景1 $L_1(x)-0.02x$', mapX(0.28), mapY(f1(0.28)) - 17, {
              size: 9.8,
              color: C.s1,
              align: 'left',
              weight: '700',
              pill: true,
              pillBg: C.pillBg,
              padX: 8,
              padY: 4
            });
          }
          ctx.restore();

          // Branch 2: f2(u) = L_2(x) - 0.02x = -0.08 + 0.12u (amber)
          ctx.save();
          ctx.strokeStyle = C.s2;
          ctx.lineWidth = 2.1;
          ctx.globalAlpha = 0.90;
          ctx.beginPath();
          ctx.moveTo(mapX(0), mapY(f2(0)));
          ctx.lineTo(mapX(uEnd), mapY(f2(uEnd)));
          ctx.stroke();

          if (pLinesDraw > 0.65) {
            ctx.globalAlpha = seg(pLinesDraw, 0.65, 1.0);
            drawMathSafe(ctx, '上涨情景2 $L_2(x)-0.02x$', mapX(0.36), mapY(f2(0.36)) + 20, {
              size: 9.8,
              color: C.s2,
              align: 'left',
              weight: '700',
              pill: true,
              pillBg: C.pillBg,
              padX: 8,
              padY: 4
            });
          }
          ctx.restore();

          // Bold upper envelope J(x) = max(L_1, L_2) - 0.02x
          if (pEnvGlow > 0.01) {
            ctx.save();
            ctx.globalAlpha = pEnvGlow;
            ctx.strokeStyle = C.envelope;
            ctx.lineWidth = 3.0;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(mapX(0), mapY(Jval(0)));
            ctx.lineTo(xUStar, yRP);
            ctx.lineTo(mapX(1), mapY(Jval(1)));
            ctx.stroke();
            ctx.restore();
          }
        }

        // Golden trail & live optimization marble sliding along J(x)
        if (marbleActive) {
          ctx.save();
          ctx.strokeStyle = C.rp;
          ctx.lineWidth = 3.2;
          ctx.globalAlpha = 0.80;
          ctx.beginPath();
          ctx.moveTo(xL, yEEV);
          if (marbleU <= U_STAR) {
            ctx.lineTo(marblePx, marblePy);
          } else {
            ctx.lineTo(xUStar, yRP);
            ctx.lineTo(marblePx, marblePy);
          }
          ctx.stroke();
          ctx.restore();

          drawMarble(ctx, marblePx, marblePy, 6.8, C.rp, q < 0.68 ? 1.0 : 0.60);
        }

        // Optimal RP valley lock: x_RP* = -9/11 ≈ -0.82, RP = 1.82%
        if (pRpLock > 0.01) {
          ctx.save();
          ctx.globalAlpha = pRpLock;

          // Vertical dashed drop-line to X-axis
          ctx.strokeStyle = C.rp;
          ctx.lineWidth = 1.3;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(xUStar, yRP + 7);
          ctx.lineTo(xUStar, yBotAxis);
          ctx.stroke();
          ctx.setLineDash([]);

          // Pulse ring at exact analytical minimum
          ctx.strokeStyle = C.vss;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.arc(xUStar, yRP, 10.5 + 2.5 * Math.sin(t * 5.0), 0, Math.PI * 2);
          ctx.stroke();

          // X-axis tick label x_RP* = -0.82
          drawMathSafe(ctx, '$x_{\\text{RP}}^*=-0.82$', xUStar, yBotAxis + 15, {
            size: 9.8,
            color: C.rp,
            align: 'center',
            weight: '700',
            pill: true,
            pillBg: C.pillBg,
            padX: 6,
            padY: 4
          });

          // Clean leader + intersection callout in open upper-right sky (ZERO overlap with f1/f2!)
          ctx.strokeStyle = 'rgba(247, 183, 49, 0.65)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(xUStar, yRP - 11);
          ctx.lineTo(306, 152);
          ctx.stroke();

          drawPill(ctx, 236, 110, 140, 42, 6, C.pillBg, 'rgba(247, 183, 49, 0.55)', 1.1);
          drawMathSafe(ctx, '$\\text{RP}=\\mathcal{J}(-\\frac{9}{11})=1.82\\%$', 306, 123, {
            size: 10.2, color: C.rp, align: 'center', weight: '700'
          });
          drawTag(ctx, '两情景折中交点', 306, 141, {
            size: 9.6, color: '#fde68a', align: 'center', weight: '600'
          });
          ctx.restore();
        }

        if (pVssFlash > 0.01 && pVssFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, xUStar, yRP, 36, pVssFlash, { color: C.vss, sparks: 10 });
          root.drawImpactFlash(ctx, xRP, yRP, 32, pVssFlash, { color: C.rp, sparks: 8 });
        }

        // -------------------------------------------------------------------
        // 4. ACT 3 (0.68..1.00): 完全信息逐情景最优 (x_1*=-1 => 0%, x_2*=0 => -8%) -> WS=0.00%
        // -------------------------------------------------------------------
        if (pCondOpt > 0.01) {
          ctx.save();
          ctx.globalAlpha = pCondOpt;

          // Scenario 1 conditional optimum: x_1* = -1 (u=1) => f_1(1) = 0.00%
          // Pill sits cleanly in open center-left diamond (x∈[76,232], y∈[188,208]), ZERO line crossings!
          var s1LblX = 154, s1LblY = 198;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(s1LblX + 78, s1LblY + 2);
          ctx.quadraticCurveTo(298, 214, xR - 6, yZero - 2);
          ctx.stroke();
          ctx.setLineDash([]);
          drawArrowHead(ctx, 298, 214, xR - 6, yZero - 2, 5.5, C.ws);

          drawDiamond(ctx, xR, yZero, 5.6, 'rgba(56, 189, 248, 0.35)', C.ws);
          drawMathSafe(ctx, '已知情景1：$x_1^*=-1\\to 0.00\\%$', s1LblX, s1LblY, {
            size: 9.6,
            color: '#bae6fd',
            align: 'center',
            weight: '700',
            pill: true,
            pillBg: C.pillBg,
            pillStroke: 'rgba(56, 189, 248, 0.50)',
            padX: 9,
            padY: 5
          });

          // Scenario 2 conditional optimum: x_2* = 0 (u=0) => f_2(0) = -8.00%
          // Pill sits cleanly in open lower-center space (x∈[112,268], y∈[324,344]), strictly below f2 & left of x_RP*!
          var s2LblX = 190, s2LblY = 334;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(s2LblX - 78, s2LblY + 3);
          ctx.lineTo(xL + 6, yS2Opt - 1);
          ctx.stroke();
          ctx.setLineDash([]);
          drawArrowHead(ctx, s2LblX - 78, s2LblY + 3, xL + 6, yS2Opt - 1, 5.5, C.ws);

          drawDiamond(ctx, xL, yS2Opt, 5.6, 'rgba(56, 189, 248, 0.35)', C.ws);
          drawMathSafe(ctx, '已知情景2：$x_2^*=0\\to -8.00\\%$', s2LblX, s2LblY, {
            size: 9.6,
            color: '#bae6fd',
            align: 'center',
            weight: '700',
            pill: true,
            pillBg: C.pillBg,
            pillStroke: 'rgba(56, 189, 248, 0.50)',
            padX: 9,
            padY: 5
          });

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 5. Right Zone: 3-Bar Ladder (WS ≤ RP ≤ EEV) + Laser Beams + Calipers
        // -------------------------------------------------------------------
        // Subtle dashed ghost slots from t=0
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1.0;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(xEEV - barW * 0.5, yEEV, barW, yZero - yEEV);
        ctx.strokeRect(xRP - barW * 0.5, yRP, barW, yZero - yRP);
        ctx.setLineDash([]);
        ctx.restore();

        // --- BAR 3: EEV = 10.00% ---
        var eevCurTop = lerp(yZero, yEEV, pEevBar);
        if (pEevBar > 0.01) {
          ctx.save();
          var eevGrad = ctx.createLinearGradient(0, yEEV, 0, yZero);
          eevGrad.addColorStop(0, 'rgba(239, 83, 80, 0.88)');
          eevGrad.addColorStop(1, 'rgba(239, 83, 80, 0.26)');
          ctx.fillStyle = eevGrad;
          ctx.fillRect(xEEV - barW * 0.5, eevCurTop, barW, yZero - eevCurTop);

          ctx.strokeStyle = C.eev;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(xEEV - barW * 0.5, eevCurTop, barW, yZero - eevCurTop);

          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(xEEV - barW * 0.5, eevCurTop - 1.5, barW, 3);

          drawTag(ctx, (10.0 * pEevBar).toFixed(2) + '%', xEEV, eevCurTop - 13, {
            size: 11.4, color: C.eev, align: 'center', mono: true, weight: '700'
          });
          ctx.restore();
        }

        // --- BAR 2: RP = 1.82% (physically sculpted in real time by rolling marble!) ---
        if (marbleActive) {
          var rpCurY = marblePy;
          ctx.save();
          var rpGrad = ctx.createLinearGradient(0, rpCurY, 0, yZero);
          rpGrad.addColorStop(0, 'rgba(247, 183, 49, 0.90)');
          rpGrad.addColorStop(1, 'rgba(247, 183, 49, 0.28)');
          ctx.fillStyle = rpGrad;
          ctx.fillRect(xRP - barW * 0.5, rpCurY, barW, yZero - rpCurY);

          ctx.strokeStyle = C.rp;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(xRP - barW * 0.5, rpCurY, barW, yZero - rpCurY);

          ctx.fillStyle = '#fde68a';
          ctx.fillRect(xRP - barW * 0.5, rpCurY - 1.5, barW, 3);

          var rpShowA = easeOutCubic(seg(q, 0.40, 0.42));
          if (rpShowA > 0.01) {
            ctx.globalAlpha = rpShowA;
            drawTag(ctx, (marbleVal * 100).toFixed(2) + '%', xRP, rpCurY - 14, {
              size: 11.6,
              color: '#fde047',
              align: 'center',
              mono: true,
              weight: '700',
              pill: true,
              pillBg: '#0b0f19',
              padX: 7,
              padY: 3
            });
          }
          ctx.restore();
        }

        // --- BAR 1: WS = 0.00% ---
        if (pWsBeam > 0.05) {
          var wsA = seg(pWsBeam, 0.05, 1.0);
          ctx.save();
          ctx.globalAlpha = wsA;
          ctx.fillStyle = C.ws;
          ctx.fillRect(xWS - barW * 0.5, yWS - 2.8, barW, 5.6);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.1;
          ctx.strokeRect(xWS - barW * 0.5, yWS - 2.8, barW, 5.6);

          drawTag(ctx, '0.00%', xWS, yWS - 13, {
            size: 10.8, color: C.ws, align: 'center', mono: true, weight: '700'
          });
          ctx.restore();
        }

        // --- Glowing Horizontal Laser Beams transferring exact Y-heights ---
        if (pEevBeam > 0.01) {
          drawLaserBeam(ctx, xL + 6, xEEV - barW * 0.5, yEEV, C.eev, pEevBeam, q < 0.34 ? 1.0 : 0.22, t * 1.1);
        }
        if (marbleActive) {
          var rpBeamProg = easeOutCubic(seg(q, 0.40, 0.44));
          var rpBoost = (q >= 0.40 && q < 0.68) ? 1.0 : 0.26;
          drawLaserBeam(ctx, marblePx + 6, xRP - barW * 0.5, marblePy, C.rp, rpBeamProg, rpBoost, t * 1.2 + 0.3);
        }
        if (pWsBeam > 0.01) {
          drawLaserBeam(ctx, xR + 5, xWS - barW * 0.5, yWS, C.ws, pWsBeam, q >= 0.74 ? 0.90 : 0.35, t * 1.1 + 0.6);
        }

        // --- Emerald Caliper: VSS = EEV - RP = 8.18% ---
        if (pVssCaliper > 0.01) {
          var vssCurTop = lerp(yRP, yEEV, pVssCaliper);
          ctx.save();
          ctx.globalAlpha = pVssCaliper;
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.62)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(xEEV + barW * 0.5, yEEV);
          ctx.lineTo(xCaliper - 8, yEEV);
          ctx.moveTo(xRP + barW * 0.5, yRP);
          ctx.lineTo(xCaliper - 8, yRP);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          drawCaliper(ctx, xCaliper, vssCurTop, yRP, 6, C.vss, pVssCaliper);

          var vssMidY = (yEEV + yRP) * 0.5;
          ctx.save();
          ctx.globalAlpha = pVssCaliper;
          drawMathSafe(ctx, '$\\text{VSS} = 8.18\\%$', xCaliper + 10, vssMidY - 12, {
            size: 11.8, color: C.vss, align: 'left', weight: '700'
          });
          drawTag(ctx, '随机解价值 ✓', xCaliper + 10, vssMidY + 6, {
            size: 10.2, color: '#a7f3d0', align: 'left', weight: '600'
          });
          drawMathSafe(ctx, '$\\text{EEV} - \\text{RP}$', xCaliper + 10, vssMidY + 22, {
            size: 9.8, color: C.muted, align: 'left'
          });
          ctx.restore();
        }

        // --- Cyan Caliper: EVPI = RP - WS = 1.82% ---
        if (pEvpiCaliper > 0.01) {
          var evpiCurBot = lerp(yRP, yWS, pEvpiCaliper);
          ctx.save();
          ctx.globalAlpha = pEvpiCaliper;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(xWS + barW * 0.5, yWS);
          ctx.lineTo(xCaliper - 8, yWS);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          drawCaliper(ctx, xCaliper, yRP, evpiCurBot, 3, C.ws, pEvpiCaliper);

          var evpiMidY = (yRP + yWS) * 0.5;
          ctx.save();
          ctx.globalAlpha = pEvpiCaliper;
          drawMathSafe(ctx, '$\\text{EVPI} = 1.82\\%$', xCaliper + 10, evpiMidY - 10, {
            size: 11.0, color: C.ws, align: 'left', weight: '700'
          });
          drawTag(ctx, '完全信息价值', xCaliper + 10, evpiMidY + 5, {
            size: 9.8, color: '#bae6fd', align: 'left', weight: '600'
          });
          drawMathSafe(ctx, '$\\text{RP} - \\text{WS}$', xCaliper + 10, evpiMidY + 19, {
            size: 9.2, color: C.muted, align: 'left'
          });
          ctx.restore();
        }

        // --- Right Bar Formal Labels ---
        var wsLblA = lerp(0.36, 1.0, pWsBeam);
        var rpLblA = lerp(0.36, 1.0, seg(q, 0.42, 0.54));
        var eevLblA = lerp(0.36, 1.0, pEevBar);

        ctx.save();
        ctx.globalAlpha = wsLblA;
        drawMathSafe(ctx, '$\\text{WS}$', xWS, yZero + 19, { size: 11.4, color: C.ws, align: 'center', weight: '700' });
        drawTag(ctx, '完全信息下界', xWS - 4, yZero + 36, { size: 9.2, color: C.muted, align: 'center' });
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = rpLblA;
        drawMathSafe(ctx, '$\\text{RP}$', xRP, yZero + 19, { size: 11.4, color: C.rp, align: 'center', weight: '700' });
        drawTag(ctx, '随机规划', xRP, yZero + 36, { size: 9.2, color: C.muted, align: 'center' });
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = eevLblA;
        drawMathSafe(ctx, '$\\text{EEV}$', xEEV, yZero + 19, { size: 11.4, color: C.eev, align: 'center', weight: '700' });
        drawTag(ctx, '均值解(空仓扛跌)', xEEV + 6, yZero + 36, { size: 9.0, color: C.muted, align: 'center' });
        ctx.restore();

        // -------------------------------------------------------------------
        // 6. Act 3 Summary Equations & 1,995d Empirical Zero-Violation Footer
        // -------------------------------------------------------------------
        if (pSummary > 0.01) {
          ctx.save();
          ctx.globalAlpha = pSummary;
          drawMathSafe(ctx, '$\\text{WS} = \\max(0.00\\%,\\,-8.00\\%) = 0.00\\%$', 578, 294, {
            size: 10.4, color: '#bae6fd', align: 'center'
          });
          drawPill(ctx, 412, 316, 332, 28, 14, 'rgba(15, 23, 42, 0.88)', 'rgba(247, 183, 49, 0.40)', 1.1);
          drawMathSafe(
            ctx,
            '$\\text{WS}\\,(0.00\\%) \\le \\text{RP}\\,(1.82\\%) \\le \\text{EEV}\\,(10.00\\%)$',
            578,
            330,
            { size: 10.8, color: C.envelope, align: 'center', weight: '700' }
          );
          ctx.restore();
        }

        if (pFooter > 0.01) {
          ctx.save();
          ctx.globalAlpha = pFooter;
          drawPill(ctx, 408, 370, 340, 24, 12, 'rgba(15, 23, 42, 0.88)', 'rgba(52, 211, 153, 0.44)', 1.1);
          drawTag(ctx, '全样本 1,995 日严格满足 WS ≤ RP ≤ EEV（0 次违约 ✓）', 578, 382, {
            size: 10.2, color: C.vss, align: 'center', weight: '700'
          });
          ctx.restore();
        }

        if (shake) shake.restore(ctx);
        ctx.restore();
        if (cam) cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
