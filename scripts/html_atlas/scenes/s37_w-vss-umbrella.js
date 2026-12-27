/**
 * Scene 37 (#w-vss-umbrella): 带伞决策的价值 — 50% 暴雨 / 50% 晴天 3幕入门故事
 * OR-Novice Crystal-Clear 3-Act Animation (duration = 24.0s, zoom = 1.0)
 * ZERO PPT boxes, ZERO top title bar, shared non-negative Y-axis [0%, 12%].
 *
 * Exact §3.5.2 2-scenario model in umbrella-protection coordinates u = -x ∈ [0, 1]:
 *   暴雨风险线: R_storm(u) = 0.10 - 0.10u  (u=0 -> 10.00%, u=9/11 -> 1.82%, u=1 -> 0.00%)
 *   晴天保费线: R_sun(u)   = max(0, -0.08 + 0.12u) (u=0 -> 0.00%, u=9/11 -> 1.82%, u=1 -> 4.00%)
 *   最坏亏损包络: J(u) = max(R_storm(u), R_sun(u))
 *   Act 1 (0.00..0.34): 平均天气不带伞 x=0 -> 暴雨淋透 EEV = 10.0% (applyImpactShake + crimson splash)
 *   Act 2 (0.34..0.68): 提前带伞沿 V 形谷滑落 -> 谷底 x*=-0.82 (RP = 1.82%), 立省 VSS = 8.18% (drawImpactFlash)
 *   Act 3 (0.68..1.00): 水晶球先知两边 0% (WS = 0.00%) -> 三级台阶 WS ≤ RP ≤ EEV + EVPI = 1.82% + 1,995日0违约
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
    storm: '#38bdf8',        // 暴雨风险线 (sky-cyan)
    sun: '#fb923c',          // 晴天保费线 (warm amber-orange)
    envelope: '#f8fafc',     // V形上包络
    eev: '#ef5350',          // 平均法 EEV 10.0%
    rp: '#f7b731',           // 随机规划 RP 1.82%
    vss: '#34d399',          // 随机解价值 VSS 8.18% (emerald)
    ws: '#38bdf8',           // 先知底线 WS 0.00% & EVPI 1.82%
    text: '#e2e8f0',
    sub: '#cbd5e1',
    muted: '#94a3b8',
    dim: '#64748b',
    pillBg: 'rgba(11, 15, 25, 0.90)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.17,
      text: '第1幕（平均天气陷阱）：明天 $50\\%$ 下暴雨（不带伞亏 $10\\%$）、$50\\%$ 大晴天（不带伞亏 $0\\%$）；只看「平均天气」的人以为是微风毛毛雨，决定空手出门（$x=0$）。'
    },
    {
      p0: 0.17,
      p1: 0.34,
      text: '结果暴雨真来了！没带伞在真实世界里被淋成落汤鸡，最坏亏损直接飙到 $\\text{EEV}=10.0\\%$——这就是只用均值做决策的惨痛代价。'
    },
    {
      p0: 0.34,
      p1: 0.52,
      text: '第2幕（面对不确定性提前带伞）：蓝线「暴雨风险」随带伞力度下降，橙线「晴天保费」随过度保护上升，两条线托出一条清晰的白色 V 形最坏亏损谷。'
    },
    {
      p0: 0.52,
      p1: 0.68,
      text: '随机规划沿 V 形谷滚至唯一最低点 $x^*=-0.82$，把最坏亏损死死压到 $\\text{RP}=1.82\\%$；相比平均法一口气省下 $\\text{VSS}=8.18\\%$！'
    },
    {
      p0: 0.68,
      p1: 0.84,
      text: '第3幕（凡人 vs 水晶球先知）：若能预知未来，暴雨日带满伞亏 $0\\%$、晴天日不带伞也亏 $0\\%$，构筑绝对理想底线 $\\text{WS}=0.00\\%$。'
    },
    {
      p0: 0.84,
      p1: 1.01,
      text: '三级台阶定格 $\\text{WS}(0.0\\%) \\le \\text{RP}(1.82\\%) \\le \\text{EEV}(10.0\\%)$：$1.82\\%$ 是凡人不是神仙的信息代价（$\\text{EVPI}$），$8.18\\%$ 是随机建模的真实价值（$\\text{VSS}$）；全样本 $1{,}995$ 日严格 $0$ 违约！'
    }
  ];

  function getSubtitle(p) {
    for (var i = 0; i < SUBTITLES.length; i++) {
      if (p >= SUBTITLES[i].p0 && p < SUBTITLES[i].p1) return SUBTITLES[i].text;
    }
    return SUBTITLES[SUBTITLES.length - 1].text;
  }

  // Exact §3.5.2 model in umbrella protection u = -x ∈ [0, 1]
  var U_STAR = 9 / 11;        // 0.81818... (x* = -0.82)
  var Y_EEV = 0.10;           // 10.00%
  var Y_RP = 0.20 / 11;       // 1.81818...% -> 1.82%
  var Y_WS = 0.00;            // 0.00%

  function stormLoss(u) {
    return Math.max(0, 0.10 - 0.10 * u);
  }

  function sunCost(u) {
    return Math.max(0, -0.08 + 0.12 * u);
  }

  function worstLoss(u) {
    return Math.max(stormLoss(u), sunCost(u));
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
      var pw = tw + (o.padX || 12);
      var ph = sz + (o.padY || 7);
      var px = align === 'left' ? x - (o.padX || 12) * 0.5 : (align === 'right' ? x - pw + (o.padX || 12) * 0.5 : x - pw * 0.5);
      var py = y - ph * 0.5;
      drawPillPath(ctx, px, py, pw, ph, o.radius || 5);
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
      var mw = 64;
      if (typeof root.measureMath === 'function') {
        var met = root.measureMath(ctx, expr, drawOpts);
        mw = met && typeof met.width === 'number' ? met.width : 64;
      } else {
        ctx.save();
        ctx.font = sz + 'px ' + MONO;
        mw = ctx.measureText(String(expr).replace(/[$\\{}]/g, '')).width;
        ctx.restore();
      }
      var pw = mw + (o.padX || 12);
      var ph = Math.max(18, sz + (o.padY || 8));
      var px = align === 'left' ? x - (o.padX || 12) * 0.5 : (align === 'right' ? x - pw + (o.padX || 12) * 0.5 : x - pw * 0.5);
      drawPill(ctx, px, y - ph * 0.5, pw, ph, o.radius || 5, o.pillBg || C.pillBg, o.pillStroke || null, 1.0);
    }
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, drawOpts);
    }
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, drawOpts);
    return { width: 64, height: sz };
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

  // Vector Weather & Metaphor Icons (crisp geometric canvas paths)
  function drawStormCloudIcon(ctx, cx, cy, scale, rainPhase, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Cloud body
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(-9, -2, 8.5, Math.PI * 0.5, Math.PI * 1.55);
    ctx.arc(0, -7, 10.5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.arc(10, -2, 7.5, Math.PI * 1.45, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated slanted rain streaks
    ctx.strokeStyle = '#ef5350';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    var cols = [-9, -2, 5, 11];
    for (var i = 0; i < cols.length; i++) {
      var off = ((rainPhase + i * 0.27) % 1) * 8;
      var rx = cols[i] - off * 0.32;
      var ry = 8 + off;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2.6, ry + 6.0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSunIcon(ctx, cx, cy, scale, rotPhase, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(251, 146, 60, 0.24)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineCap = 'round';
    for (var i = 0; i < 8; i++) {
      var ang = (i / 8) * Math.PI * 2 + rotPhase;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 11.5, Math.sin(ang) * 11.5);
      ctx.lineTo(Math.cos(ang) * 15.5, Math.sin(ang) * 15.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCrystalIcon(ctx, cx, cy, scale, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    var g = ctx.createRadialGradient(-2.5, -3.5, 1.2, 0, -1, 10);
    g.addColorStop(0, '#e0f2fe');
    g.addColorStop(0.45, 'rgba(56, 189, 248, 0.36)');
    g.addColorStop(1, 'rgba(14, 116, 144, 0.16)');
    ctx.fillStyle = g;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -1, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sparkle highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3.0, -3.8, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Stand base
    ctx.beginPath();
    ctx.moveTo(-6.5, 9.2);
    ctx.lineTo(6.5, 9.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawUmbrellaIcon(ctx, cx, cy, scale, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(247, 183, 49, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0.5, 8.5, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -8.8);
    ctx.lineTo(0, 6.4);
    ctx.arc(2.3, 6.4, 2.3, Math.PI, 0, true);
    ctx.stroke();
    ctx.restore();
  }

  function drawRainSlashIcon(ctx, cx, cy, scale, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    var drops = [
      { x: -5.5, y: -5.5, len: 5.5 },
      { x: 0.5, y: -6.5, len: 7.0 },
      { x: 6.0, y: -4.5, len: 5.5 },
      { x: -2.5, y: 1.5, len: 5.0 },
      { x: 3.5, y: 2.0, len: 5.0 }
    ];
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 2.2, d.y + d.len);
      ctx.stroke();
    }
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
      duration: 24.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(getSubtitle(p));
        }

        // Act 1 storm impact shake when rain drenches x=0 (p = 0.21..0.29)
        var stormImpulse = 0;
        if (p >= 0.21 && p <= 0.29) {
          var sLocal = (p - 0.21) / 0.08;
          stormImpulse = Math.sin(sLocal * Math.PI) * (1 - 0.35 * sLocal);
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : null;
        if (cam) cam.apply(ctx);

        var shake = (stormImpulse > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, stormImpulse, t, { maxAmp: 4.0, freq: 38 })
          : null;

        // -------------------------------------------------------------------
        // Unified Open Coordinate Geometry (Shared Non-Negative Y: 0%..12%)
        // -------------------------------------------------------------------
        var pT = 46;
        var ph = 300;               // 1% loss = 25.0px!
        var yZero = pT + ph;        // 346
        var yMin = 0.0;
        var yMax = 0.12;

        var xL = 62;
        var xR = 372;
        var pw = xR - xL;           // 310

        // Right 3-bar ladder (WS <= RP <= EEV left-to-right, compact so right calipers have 148px lane)
        var barW = 40;
        var xWS = 438;
        var xRP = 500;
        var xEEV = 562;
        var xCaliper = 602;

        function mapX(u) {
          return xL + u * pw;
        }

        function mapY(v) {
          return yZero - ((v - yMin) / (yMax - yMin)) * ph;
        }

        var yEEV = mapY(Y_EEV);     // 96.0
        var yRP = mapY(Y_RP);       // 300.5
        var yWS = mapY(Y_WS);       // 346.0
        var xUStar = mapX(U_STAR);  // 315.6

        // -------------------------------------------------------------------
        // 3-Act Timeline Phases (duration = 24.0s)
        // -------------------------------------------------------------------
        // Act 1 (0.00..0.34): 50/50 weather -> average says x=0 -> storm hits -> EEV = 10.0%
        var pAct1Weather = easeOutCubic(seg(p, 0.01, 0.09)) * (1 - easeInOutCubic(seg(p, 0.31, 0.36)));
        var pAvgRule = easeOutCubic(seg(p, 0.10, 0.18)) * (1 - easeInOutCubic(seg(p, 0.31, 0.36)));
        var pStormHit = seg(p, 0.20, 0.30);
        var pEevBeam = easeOutCubic(seg(p, 0.21, 0.27));
        var pEevBar = easeOutCubic(seg(p, 0.22, 0.29));

        // Act 2 (0.34..0.68): Two plain-Chinese lines cross -> V-valley -> RP = 1.82% & VSS = 8.18%
        var pLinesDraw = easeOutCubic(seg(p, 0.34, 0.42));
        var pEnvGlow = easeOutCubic(seg(p, 0.39, 0.45));
        // Marble slides u: 0 -> 1.00 (overshoot to show sunny cost) -> rebounds to U_STAR (0.8182)
        var pSlideOut = easeInOutCubic(seg(p, 0.42, 0.50));
        var pRebound = easeOutCubic(seg(p, 0.50, 0.55));
        var marbleU = p < 0.50 ? lerp(0, 1.0, pSlideOut) : lerp(1.0, U_STAR, pRebound);
        var marbleActive = p >= 0.42;
        var marbleVal = worstLoss(marbleU);
        var marblePx = mapX(marbleU);
        var marblePy = mapY(marbleVal);
        var pRpLock = easeOutCubic(seg(p, 0.54, 0.58));
        var pVssFlash = seg(p, 0.54, 0.62);
        var pVssCaliper = easeOutCubic(seg(p, 0.54, 0.60));

        // Act 3 (0.68..1.00): Crystal-ball oracle (both 0%) -> WS = 0.00% -> EVPI = 1.82% -> 1,995d footer
        var pOracle = easeOutCubic(seg(p, 0.69, 0.77));
        var pWsBeam = easeOutCubic(seg(p, 0.74, 0.81));
        var pEvpiCaliper = easeOutCubic(seg(p, 0.79, 0.87));
        var pFooter = easeOutCubic(seg(p, 0.85, 0.93));

        // -------------------------------------------------------------------
        // 1. Shared Non-Negative Y-Axis & Gridlines (VISIBLE FROM t=0, ZERO top bar)
        // -------------------------------------------------------------------
        drawTag(ctx, '最坏亏损（越低越好）', xL - 4, 24, {
          size: 11.5, color: C.text, align: 'left', weight: '700'
        });

        var yTicks = [
          { v: 0.12, lbl: '12%' },
          { v: 0.10, lbl: '10%' },
          { v: 0.08, lbl: '8%' },
          { v: 0.06, lbl: '6%' },
          { v: 0.04, lbl: '4%' },
          { v: 0.02, lbl: '2%' },
          { v: 0.00, lbl: '0%' }
        ];

        ctx.save();
        for (var yi = 0; yi < yTicks.length; yi++) {
          var tk = yTicks[yi];
          var gy = mapY(tk.v);
          var isZero = tk.v === 0;
          ctx.strokeStyle = isZero ? C.zeroAxis : C.grid;
          ctx.lineWidth = isZero ? 1.5 : 1.0;
          ctx.beginPath();
          ctx.moveTo(xL, gy);
          ctx.lineTo(xEEV + barW * 0.5 + 12, gy);
          ctx.stroke();

          drawTag(ctx, tk.lbl, xL - 8, gy, {
            size: 10.2,
            color: isZero ? C.text : C.muted,
            align: 'right',
            mono: true,
            weight: isZero ? '700' : '500'
          });
        }

        // Left Y-axis spine (with upward arrow tip)
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xL, yZero);
        ctx.lineTo(xL, pT - 6);
        ctx.stroke();
        drawArrowHead(ctx, xL, pT + 10, xL, pT - 8, 6, C.axis);

        // Subtle open dashed lane marker between Left Risk Chart and Right 3-Bar Ladder
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1.0;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(396, pT + 4);
        ctx.lineTo(396, yZero - 4);
        ctx.stroke();
        ctx.setLineDash([]);

        // Left X-axis ticks (always visible from t=0, cleanly spaced from x*=-0.82)
        var xTicks = [
          { u: 0.0, lbl: '0% 不带伞', align: 'left' },
          { u: 0.5, lbl: '50%', align: 'center' },
          { u: 1.0, lbl: '100%', align: 'center' }
        ];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var xt = xTicks[xi];
          var tx = mapX(xt.u);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tx, yZero);
          ctx.lineTo(tx, yZero + 5);
          ctx.stroke();
          drawTag(ctx, xt.lbl, tx, yZero + 17, {
            size: 9.8,
            color: C.muted,
            align: xt.align
          });
        }
        drawTag(ctx, '带伞保护力度（期货做空比例）', (xL + xR) * 0.5, yZero + 38, {
          size: 10.5, color: C.muted, align: 'center'
        });
        ctx.restore();

        // -------------------------------------------------------------------
        // 2. ACT 1 (0.00..0.34): 50% 暴雨 vs 50% 晴天 -> 平均法锁死 x=0 -> 淋透 10%
        // -------------------------------------------------------------------
        if (pAct1Weather > 0.01) {
          ctx.save();
          ctx.globalAlpha = pAct1Weather;

          // 50% Storm actor (floating cleanly in open upper-middle canvas)
          var stormCx = 166;
          var stormCy = 136;
          drawStormCloudIcon(ctx, stormCx, stormCy, 1.25, t * 2.4, C.storm, pAct1Weather);
          drawTag(ctx, '50% 暴雨', stormCx, stormCy + 34, {
            size: 12, color: C.storm, align: 'center', weight: '700'
          });
          drawTag(ctx, '不带伞亏 10%', stormCx, stormCy + 51, {
            size: 10.5, color: C.eev, align: 'center', weight: '600'
          });

          // 50% Sunny actor
          var sunCx = 294;
          var sunCy = 136;
          drawSunIcon(ctx, sunCx, sunCy, 1.25, t * 0.8, C.sun, pAct1Weather);
          drawTag(ctx, '50% 晴天', sunCx, sunCy + 34, {
            size: 12, color: C.sun, align: 'center', weight: '700'
          });
          drawTag(ctx, '不带伞亏 0%', sunCx, sunCy + 51, {
            size: 10.5, color: C.vss, align: 'center', weight: '600'
          });

          // Plus / balance divider between the two 50/50 scenarios
          drawTag(ctx, 'vs', 230, 140, { size: 11, color: C.dim, align: 'center', weight: '700' });

          // Naive average-weather arrow & conclusion
          if (pAvgRule > 0.01) {
            ctx.globalAlpha = pAvgRule;
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(stormCx, 198);
            ctx.lineTo(230, 224);
            ctx.lineTo(sunCx, 198);
            ctx.stroke();
            ctx.setLineDash([]);

            drawTag(ctx, '傻瓜平均法：折中成毛毛雨 → 不带伞 (x=0)', 230, 240, {
              size: 10.8,
              color: C.text,
              align: 'center',
              weight: '700',
              pill: true,
              pillBg: 'rgba(15, 23, 42, 0.90)',
              pillStroke: 'rgba(239, 83, 80, 0.45)',
              padX: 14,
              padY: 9
            });

            // Dashed arrow pointing left to u=0 (x=0) unprotected point
            ctx.strokeStyle = C.eev;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(118, 240);
            ctx.quadraticCurveTo(80, 224, xL + 6, yEEV + 12);
            ctx.stroke();
            drawArrowHead(ctx, 80, 224, xL + 6, yEEV + 12, 6.5, C.eev);
          }

          ctx.restore();
        }

        // Act 1 unprotected marble at (u=0, 10.0%) + crimson storm splash!
        var pZeroDot = easeOutCubic(seg(p, 0.14, 0.21));
        if (pZeroDot > 0.01) {
          ctx.save();
          ctx.globalAlpha = pZeroDot;
          // Vertical danger drop-column at u=0 up to 10.0%
          var curDotY = lerp(yZero, yEEV, easeOutCubic(seg(p, 0.18, 0.23)));
          ctx.strokeStyle = 'rgba(239, 83, 80, 0.45)';
          ctx.lineWidth = 2.0;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(xL, yZero);
          ctx.lineTo(xL, curDotY);
          ctx.stroke();
          ctx.setLineDash([]);

          drawMarble(ctx, xL, curDotY, 6.4, C.eev, p < 0.34 ? 1.0 : 0.40);

          if (p >= 0.21 && p < 0.44) {
            var splashLabelA = easeOutCubic(seg(p, 0.21, 0.26)) * (1 - seg(p, 0.38, 0.44));
            if (splashLabelA > 0.01) {
              ctx.globalAlpha = splashLabelA;
              drawTag(ctx, '淋透 10.0%!', xL + 14, yEEV - 14, {
                size: 11,
                color: '#fca5a5',
                align: 'left',
                weight: '700',
                pill: true,
                pillBg: 'rgba(127, 29, 29, 0.85)',
                pillStroke: C.eev
              });
            }
          }
          ctx.restore();
        }

        // Crimson splash flash on storm impact (p = 0.20..0.30)
        if (pStormHit > 0.01 && pStormHit < 0.99 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, xL, yEEV, 42, pStormHit, { color: C.eev, sparks: 10 });
          if (typeof root.drawVignettePulse === 'function') {
            root.drawVignettePulse(ctx, W, H, Math.sin(pStormHit * Math.PI) * 0.65, C.eev);
          }
        }

        // -------------------------------------------------------------------
        // 3. ACT 2 (0.34..0.68): 暴雨风险线(↓) + 晴天保费线(↑) -> V 形谷底 RP=1.82%
        // -------------------------------------------------------------------
        if (pLinesDraw > 0.01) {
          var uEnd = lerp(0, 1.0, pLinesDraw);

          // Subtle shaded area under V-envelope down to 0%
          if (pEnvGlow > 0.02) {
            ctx.save();
            ctx.globalAlpha = pEnvGlow;
            ctx.beginPath();
            ctx.moveTo(xL, yZero);
            ctx.lineTo(xL, mapY(worstLoss(0)));
            ctx.lineTo(xUStar, yRP);
            ctx.lineTo(xR, mapY(worstLoss(1)));
            ctx.lineTo(xR, yZero);
            ctx.closePath();
            var envGrad = ctx.createLinearGradient(0, yEEV, 0, yZero);
            envGrad.addColorStop(0, 'rgba(248, 250, 252, 0.10)');
            envGrad.addColorStop(1, 'rgba(248, 250, 252, 0.015)');
            ctx.fillStyle = envGrad;
            ctx.fill();
            ctx.restore();
          }

          // Line 1: 暴雨风险线 (descending from 10% at u=0 down to 0% at u=1)
          ctx.save();
          ctx.strokeStyle = C.storm;
          ctx.lineWidth = 2.2;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.moveTo(mapX(0), mapY(stormLoss(0)));
          ctx.lineTo(mapX(uEnd), mapY(stormLoss(uEnd)));
          ctx.stroke();

          if (pLinesDraw > 0.55) {
            var lblStormA = seg(pLinesDraw, 0.55, 1.0);
            ctx.globalAlpha = lblStormA;
            drawTag(ctx, '暴雨风险线（带伞↓）', mapX(0.38), mapY(stormLoss(0.38)) - 18, {
              size: 10.6,
              color: C.storm,
              align: 'left',
              weight: '700',
              pill: true,
              pillBg: C.pillBg
            });
          }
          ctx.restore();

          // Line 2: 晴天保费线 (0% up to u=2/3, then rising smoothly through 1.82% to 4.00%)
          ctx.save();
          ctx.strokeStyle = C.sun;
          ctx.lineWidth = 2.2;
          ctx.globalAlpha = 0.90;
          ctx.beginPath();
          var steps = 60;
          for (var si = 0; si <= steps; si++) {
            var uu = (si / steps) * uEnd;
            var px = mapX(uu);
            var py = mapY(sunCost(uu));
            if (si === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          if (pLinesDraw > 0.82) {
            var lblSunA = seg(pLinesDraw, 0.82, 1.0);
            ctx.globalAlpha = lblSunA;
            drawTag(ctx, '晴天保费线（带伞↑）', xR - 4, mapY(0.04) - 20, {
              size: 10.6,
              color: C.sun,
              align: 'right',
              weight: '700',
              pill: true,
              pillBg: C.pillBg
            });
          }
          ctx.restore();

          // Bold white/gold V-valley upper envelope J(u) = max(stormLoss, sunCost)
          if (pEnvGlow > 0.01) {
            ctx.save();
            ctx.globalAlpha = pEnvGlow;
            ctx.strokeStyle = C.envelope;
            ctx.lineWidth = 3.0;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(mapX(0), mapY(worstLoss(0)));
            ctx.lineTo(xUStar, yRP);
            ctx.lineTo(mapX(1), mapY(worstLoss(1)));
            ctx.stroke();
            ctx.restore();
          }
        }

        // Golden trail & active marble sliding along V-envelope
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

          // Live marble + tiny umbrella gliding right above it
          drawMarble(ctx, marblePx, marblePy, 7.0, C.rp, p < 0.68 ? 1.0 : 0.60);
          drawUmbrellaIcon(ctx, marblePx, marblePy - 18, 0.82, C.rp, p < 0.68 ? 0.95 : 0.55);
        }

        // V-valley bottom lock: x* = -0.82, RP = 1.82% + emerald-gold impact flash!
        if (pRpLock > 0.01) {
          ctx.save();
          ctx.globalAlpha = pRpLock;

          // Vertical dashed drop-line to X-axis
          ctx.strokeStyle = C.rp;
          ctx.lineWidth = 1.3;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(xUStar, yRP + 7);
          ctx.lineTo(xUStar, yZero);
          ctx.stroke();
          ctx.setLineDash([]);

          // Pulse ring on valley minimum
          ctx.strokeStyle = C.vss;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.arc(xUStar, yRP, 10.5 + 2.5 * Math.sin(t * 5.0), 0, Math.PI * 2);
          ctx.stroke();

          // Exact X-axis optimal tag
          drawMathSafe(ctx, '$x^*=-0.82$', xUStar, yZero + 17, {
            size: 10.2,
            color: C.rp,
            align: 'center',
            weight: '700',
            pill: true,
            pillBg: C.pillBg,
            padX: 6,
            padY: 4
          });

          // Valley minimum callout (placed cleanly left-above valley so zero collision with right leg!)
          drawTag(ctx, 'V 谷最低点：1.82%', xUStar - 16, yRP - 24, {
            size: 10.6,
            color: C.rp,
            align: 'right',
            weight: '700',
            pill: true,
            pillBg: C.pillBg,
            pillStroke: 'rgba(247, 183, 49, 0.55)'
          });
          ctx.restore();
        }

        if (pVssFlash > 0.01 && pVssFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, xUStar, yRP, 38, pVssFlash, { color: C.vss, sparks: 10 });
          root.drawImpactFlash(ctx, xRP, yRP, 34, pVssFlash, { color: C.rp, sparks: 8 });
        }

        // -------------------------------------------------------------------
        // 4. ACT 3 (0.68..1.00): 水晶球先知 (暴雨满伞 0% / 晴天不带 0%) -> WS = 0.00%
        // -------------------------------------------------------------------
        if (pOracle > 0.01) {
          ctx.save();
          ctx.globalAlpha = pOracle;

          var oraX = 132;
          var oraY = 246;
          var sunLblX = 104;
          var rainLblX = 212;
          var lblY = 324;

          // Dotted choice rays routed cleanly through the two open-space pills to (u=0, 0%) & (u=1, 0%)
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          // Left branch: oracle -> 晴天不带 pill -> (0%, 0%) diamond
          ctx.moveTo(oraX - 12, oraY + 18);
          ctx.lineTo(sunLblX, lblY - 10);
          ctx.moveTo(76, lblY + 9);
          ctx.lineTo(xL + 4, yZero - 5);
          // Right branch: oracle -> 暴雨满伞 pill -> (100%, 0%) diamond
          ctx.moveTo(oraX + 14, oraY + 18);
          ctx.lineTo(rainLblX - 6, lblY - 10);
          ctx.moveTo(rainLblX + 42, lblY + 2);
          ctx.lineTo(xR - 6, yZero - 4);
          ctx.stroke();
          ctx.setLineDash([]);

          // Arrowheads landing cleanly on both 0% diamonds
          drawArrowHead(ctx, 76, lblY + 9, xL + 4, yZero - 5, 5.5, C.ws);
          drawArrowHead(ctx, rainLblX + 42, lblY + 2, xR - 6, yZero - 4, 5.5, C.ws);

          // Two glowing cyan zero-loss oracle diamonds at (u=0, 0%) and (u=1, 0%)
          drawDiamond(ctx, xL, yZero, 5.5, 'rgba(56, 189, 248, 0.35)', C.ws);
          drawDiamond(ctx, xR, yZero, 5.5, 'rgba(56, 189, 248, 0.35)', C.ws);

          // Crystal-ball icon + plain Chinese novice explanation (clear of V-valley tag!)
          drawCrystalIcon(ctx, oraX, oraY - 12, 1.12, C.ws, pOracle);
          drawTag(ctx, '水晶球先知', oraX, oraY + 11, {
            size: 10.6,
            color: C.ws,
            align: 'center',
            weight: '700',
            pill: true,
            pillBg: '#0b0f19',
            pillStroke: 'rgba(56, 189, 248, 0.48)'
          });
          // Both 0% tags sit in open dark space with opaque #0b0f19 pill backdrops (ZERO lines cross glyphs!)
          drawTag(ctx, '晴天不带 → 0%', sunLblX, lblY, {
            size: 9.6,
            color: '#bae6fd',
            align: 'center',
            weight: '600',
            pill: true,
            pillBg: '#0b0f19',
            pillStroke: 'rgba(56, 189, 248, 0.45)',
            padX: 8,
            padY: 5
          });
          drawTag(ctx, '暴雨满伞 → 0%', rainLblX, lblY, {
            size: 9.6,
            color: '#bae6fd',
            align: 'center',
            weight: '600',
            pill: true,
            pillBg: '#0b0f19',
            pillStroke: 'rgba(56, 189, 248, 0.45)',
            padX: 8,
            padY: 5
          });
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 5. Right Zone: 3-Bar Ladder (WS ≤ RP ≤ EEV) + Laser Beams + Calipers
        // -------------------------------------------------------------------
        // Subtle dashed ghost slots from t=0 so right side is grounded without PPT borders
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1.0;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(xEEV - barW * 0.5, yEEV, barW, yZero - yEEV);
        ctx.strokeRect(xRP - barW * 0.5, yRP, barW, yZero - yRP);
        ctx.setLineDash([]);
        ctx.restore();

        // --- BAR 3: 平均法 EEV = 10.0% ---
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

          var eevPct = 10.0 * pEevBar;
          drawTag(ctx, eevPct.toFixed(1) + '%', xEEV, eevCurTop - 13, {
            size: 12, color: C.eev, align: 'center', mono: true, weight: '700'
          });
          ctx.restore();
        }

        // --- BAR 2: 随机规划 RP = 1.82% (physically sculpted in real time by rolling marble!) ---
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

          var rpShowA = seg(p, 0.45, 0.50);
          if (rpShowA > 0.01) {
            ctx.globalAlpha = rpShowA;
            drawTag(ctx, (marbleVal * 100).toFixed(2) + '%', xRP, rpCurY - 13, {
              size: 11.5, color: C.rp, align: 'center', mono: true, weight: '700'
            });
          }
          ctx.restore();
        }

        // --- BAR 1: 先知底线 WS = 0.00% ---
        if (pWsBeam > 0.05) {
          var wsA = seg(pWsBeam, 0.05, 1.0);
          ctx.save();
          ctx.globalAlpha = wsA;
          ctx.fillStyle = C.ws;
          ctx.fillRect(xWS - barW * 0.5, yWS - 3.0, barW, 6.0);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.1;
          ctx.strokeRect(xWS - barW * 0.5, yWS - 3.0, barW, 6.0);

          drawTag(ctx, '0.0%', xWS, yWS - 14, {
            size: 11.5, color: C.ws, align: 'center', mono: true, weight: '700'
          });
          ctx.restore();
        }

        // --- Glowing Horizontal Laser Beams transferring exact Y-heights ---
        if (pEevBeam > 0.01) {
          drawLaserBeam(ctx, xL + 6, xEEV - barW * 0.5, yEEV, C.eev, pEevBeam, p < 0.34 ? 1.0 : 0.22, t * 1.1);
        }
        if (marbleActive) {
          var rpBeamProg = easeOutCubic(seg(p, 0.43, 0.47));
          var rpBoost = (p >= 0.43 && p < 0.68) ? 1.0 : 0.28;
          drawLaserBeam(ctx, marblePx + 6, xRP - barW * 0.5, marblePy, C.rp, rpBeamProg, rpBoost, t * 1.2 + 0.3);
        }
        if (pWsBeam > 0.01) {
          drawLaserBeam(ctx, xR + 4, xWS - barW * 0.5, yWS, C.ws, pWsBeam, p >= 0.74 ? 0.90 : 0.35, t * 1.1 + 0.6);
        }

        // --- Giant Emerald Savings Caliper: VSS = 8.18% (1.82% -> 10.0%) ---
        if (pVssCaliper > 0.01) {
          var vssCurTop = lerp(yRP, yEEV, pVssCaliper);
          ctx.save();
          ctx.globalAlpha = pVssCaliper;
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.62)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          // Top rail from EEV right edge -> caliper
          ctx.beginPath();
          ctx.moveTo(xEEV + barW * 0.5, yEEV);
          ctx.lineTo(xCaliper - 8, yEEV);
          ctx.stroke();
          // Lower cut rail from RP right edge across EEV -> caliper
          ctx.beginPath();
          ctx.moveTo(xRP + barW * 0.5, yRP);
          ctx.lineTo(xCaliper - 8, yRP);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          drawCaliper(ctx, xCaliper, vssCurTop, yRP, 8, C.vss, pVssCaliper);

          var vssMidY = (yEEV + yRP) * 0.5;
          ctx.save();
          ctx.globalAlpha = pVssCaliper;
          drawTag(ctx, '立省 8.18% ✓', xCaliper + 10, vssMidY - 12, {
            size: 12.2, color: C.vss, align: 'left', weight: '700'
          });
          drawTag(ctx, '随机建模真实价值', xCaliper + 10, vssMidY + 6, {
            size: 10.2, color: '#a7f3d0', align: 'left', weight: '600'
          });
          drawMathSafe(ctx, '$\\text{VSS} = \\text{EEV} - \\text{RP}$', xCaliper + 10, vssMidY + 23, {
            size: 9.8, color: C.muted, align: 'left'
          });
          ctx.restore();
        }

        // --- Cyan Caliper: EVPI = 1.82% (0.0% -> 1.82%, 凡人不是神仙的信息代价) ---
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
          drawTag(ctx, '信息代价 1.82%', xCaliper + 10, evpiMidY - 9, {
            size: 11.0, color: C.ws, align: 'left', weight: '700'
          });
          drawTag(ctx, '凡人不是神仙 (EVPI)', xCaliper + 10, evpiMidY + 8, {
            size: 9.8, color: '#bae6fd', align: 'left', weight: '600'
          });
          ctx.restore();
        }

        // --- Bar Base Labels & Tiny Icons ---
        var wsLblA = lerp(0.36, 1.0, pWsBeam);
        var rpLblA = lerp(0.36, 1.0, seg(p, 0.43, 0.54));
        var eevLblA = lerp(0.36, 1.0, pEevBar);

        ctx.save();
        ctx.globalAlpha = wsLblA;
        drawTag(ctx, '先知 WS', xWS, yZero + 17, { size: 10.6, color: C.ws, align: 'center', weight: '700' });
        drawCrystalIcon(ctx, xWS, yZero + 38, 0.72, C.ws, wsLblA);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = rpLblA;
        drawTag(ctx, '带伞 RP', xRP, yZero + 17, { size: 10.6, color: C.rp, align: 'center', weight: '700' });
        drawUmbrellaIcon(ctx, xRP, yZero + 38, 0.78, C.rp, rpLblA);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = eevLblA;
        drawTag(ctx, '平均 EEV', xEEV, yZero + 17, { size: 10.6, color: C.eev, align: 'center', weight: '700' });
        drawRainSlashIcon(ctx, xEEV, yZero + 38, 0.78, C.eev, eevLblA);
        ctx.restore();

        // -------------------------------------------------------------------
        // 6. Clean Finale Footer: 1,995d Empirical Zero-Violation Proof
        // -------------------------------------------------------------------
        if (pFooter > 0.01) {
          ctx.save();
          ctx.globalAlpha = pFooter;
          drawPill(ctx, 404, 400, 342, 23, 11.5, 'rgba(15, 23, 42, 0.86)', 'rgba(52, 211, 153, 0.44)', 1.1);
          drawTag(ctx, '实证 1,995 日严格满足 WS ≤ RP ≤ EEV（0 次违约 ✓）', 575, 411.5, {
            size: 10.4, color: C.vss, align: 'center', weight: '700'
          });
          ctx.restore();
        }

        if (shake) shake.restore(ctx);
        if (cam) cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
