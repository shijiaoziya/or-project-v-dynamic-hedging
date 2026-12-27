/**
 * Scene 73 (#w-sec00-insurer-story-hook): 政策背景与机构长期锁仓：跨品种对冲的现实动因
 * Series Opening Hook (Wave R29C Policy-Guided Rebuild) — 3-Act, 24.0s 3Blue1Brown Presentation Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：从 2023–2026 四大现实机构政策出发，完整呈现长钱入市与红利 ETF 510880 长期锁仓，
 * 叠加 2018 年 -23.63% 极端回撤冲击与“国内尚无红利期货/期权”约束，自然引出 IH 期货 + 510050
 * 平值认沽期权的跨品种动态对冲起点，并顺滑衔接 s47。
 *
 * Act 1 (p = 0.00..0.50, 12.00s): 2023–2026 四大机构政策时间轴与长钱入市 -> 汇聚至 510880 长期锁仓底仓
 * Act 2 (p = 0.50..0.76,  6.24s): 510880 全收益 2.96x vs 除权 1.63x & 息差锁仓 + 2018 -23.63% 极端回撤
 * Act 3 (p = 0.76..1.00,  5.76s): 国内无红利衍生品约束 -> IH 上证50期货 + 510050 平值认沽期权跨品种动态对冲
 *
 * Registers: window.SCENE_STUDIO['w-sec00-insurer-story-hook']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    axis: 'rgba(148,163,184,0.46)',
    grid: 'rgba(148,163,184,0.08)',
    emerald: '#10b981',
    emeraldBright: '#34d399',
    emeraldGlow: '#6ee7b7',
    gold: '#f7b731',
    goldBright: '#fde68a',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SUBTITLES = [
    { p0: 0.000, p1: 0.160, text: '各位老师同学好。今天我们汇报 Project V：《基于时序情景预测的衍生品动态对冲与鲁棒组合优化》，先从驱动这项研究的现实政策背景讲起。' },
    { p0: 0.160, p1: 0.330, text: '2023 年 1 月 1 日，上市险企全面实施新金融工具准则 IFRS 9，将高股息权益资产计入 FVOCI——现金分红进利润表、股价波动不进利润表，形成不可频繁倒手的长期锁仓约束。' },
    { p0: 0.330, p1: 0.500, text: '2024 年 10 月 10 日，央行创设首期 5,000 亿元互换便利 SFISF 支持机构质押增持股市，并于 2026 年 11 月 3 日开展第三次 1,000 亿元操作，累计 2,050 亿元、扩围至 31 家机构。' },
    { p0: 0.500, p1: 0.660, text: '2025 年 1 月 22 日，六部门方案要求大型国有险企每年新增保费 30% 投资 A 股；2026 年 9 月 6 日，财政部首次向 5 家国有大型险企注资 700 亿元补充核心资本，进一步打开长期重仓红利资产空间。' },
    { p0: 0.660, p1: 0.830, text: '上述政策合力引导保险与年金等机构长期重仓并锁定高股息红利 ETF 510880——但 2018 年单边熊市最大回撤高达 -23.63%，在大幅下跌时无法靠抛售现货规避风险。' },
    { p0: 0.830, p1: 1.010, text: '由于国内尚无红利指数期货或期权，机构只能借助上证 50 股指期货 IH 与 50ETF 平值认沽期权实施跨品种动态对冲——这就是本项研究的起点。' }
  ];

  // Act 1: Four institutional policy milestones on horizontal timeline
  var POLICIES = [
    {
      x: 112,
      date: '2023.01.01',
      title: 'IFRS 9 / FVOCI',
      line1: '分红进利润表',
      line2: '波动不进表 $\\to$ 长期锁仓',
      color: C.gold,
      bright: C.goldBright,
      t0: 0.085,
      t1: 0.165
    },
    {
      x: 297,
      date: '2024.10.10',
      title: '央行 SFISF 互换便利',
      line1: '首期 $5{,}000$ 亿',
      line2: '2026.11 累计 $2{,}050$ 亿 · $31$ 家',
      color: C.cyan,
      bright: C.cyanBright,
      t0: 0.175,
      t1: 0.255
    },
    {
      x: 483,
      date: '2025.01.22',
      title: '六部门长钱入市方案',
      line1: '大型国有险企每年',
      line2: '新增保费 $30\\%$ 投资 A 股',
      color: C.emerald,
      bright: C.emeraldBright,
      t0: 0.265,
      t1: 0.345
    },
    {
      x: 668,
      date: '2026.09.06',
      title: '财政部首次注资险企',
      line1: '$5$ 家国有大型险企',
      line2: '注资 $700$ 亿元补核心资本',
      color: C.blue,
      bright: C.blueBright,
      t0: 0.345,
      t1: 0.420
    }
  ];

  // Act 2 Left: Stylized 510880 cumulative Total Return (2.96x) vs Ex-Div Price (1.63x), 2007..2026
  var TR_PATH = [1.00, 0.88, 1.18, 1.12, 1.05, 1.48, 1.42, 1.74, 1.38, 1.66, 1.85, 2.18, 2.54, 2.96];
  var PX_PATH = [1.00, 0.84, 1.08, 0.98, 0.88, 1.18, 1.08, 1.26, 0.96, 1.12, 1.20, 1.34, 1.48, 1.63];

  // Act 2 Right: Stylized 2018 drawdown path for 510880 reaching -23.63% max drawdown
  var DD_2018 = [0.00, -0.025, -0.068, -0.052, -0.105, -0.148, -0.132, -0.186, -0.214, -0.2363];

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

  function sampleArr(arr, fIdx) {
    var i0 = Math.floor(fIdx);
    var i1 = Math.min(arr.length - 1, i0 + 1);
    return lerp(arr[i0], arr[i1], fIdx - i0);
  }

  function drawDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var rad = Math.max(18, rx, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rad, ry / rad);
    var grad = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.80 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.44 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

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

  function drawPadlockGlyph(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(6,9,16,0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.18, r * 0.34, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.fillRect(cx - r * 0.44, cy - r * 0.14, r * 0.88, r * 0.62);
    ctx.restore();
  }

  function drawCrossGlyph(ctx, cx, cy, r, color) {
    ctx.save();
    var aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 2.1);
    aura.addColorStop(0, 'rgba(239,83,80,0.34)');
    aura.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(6,9,16,0.92)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    var d = r * 0.44;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d);
    ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d);
    ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
    ctx.restore();
  }

  function evalCubicBezier(p0, p1, p2, p3, u) {
    var m = 1 - u;
    return {
      x: m * m * m * p0.x + 3 * m * m * u * p1.x + 3 * m * u * u * p2.x + u * u * u * p3.x,
      y: m * m * m * p0.y + 3 * m * m * u * p1.y + 3 * m * u * u * p2.y + u * u * u * p3.y
    };
  }

  function drawPartialBezier(ctx, p0, p1, p2, p3, prog, color, lw, alpha) {
    var f = clamp01(prog);
    if (f <= 0.01) return;
    var steps = 28;
    ctx.save();
    ctx.globalAlpha *= (alpha === undefined ? 1 : alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var u = (i / steps) * f;
      var pt = evalCubicBezier(p0, p1, p2, p3, u);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec00-insurer-story-hook'] = function (el) {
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

        // Uniform 780x440 fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.000..0.500): 2023-2026 Four Institutional Policy Drivers
        // =====================================================================
        if (p < 0.500) {
          var act1In = easeOutCubic(seg(p, 0.000, 0.045));
          var act1Out = 1 - easeInOutCubic(seg(p, 0.478, 0.499));
          var act1A = act1In * act1Out;

          ctx.save();
          ctx.globalAlpha = act1A;

          // Clean floating top label (zero PPT box/bar)
          drawM(ctx, '2023–2026 四大机构政策时间轴与长钱入市', 390, 34, {
            size: 14.0, color: C.text, align: 'center', weight: 'bold'
          });
          drawM(ctx, 'Project V · 政策指引 $\\to$ 长期锁仓 $\\to$ 跨品种动态对冲', 390, 58, {
            size: 11.0, color: C.slate, align: 'center', alpha: easeOutCubic(seg(p, 0.015, 0.085))
          });

          // Horizontal luminous policy timeline rail (y = 136)
          var railY = 136;
          var railL = 68;
          var railR = 716;
          var railProg = easeInOutCubic(seg(p, 0.025, 0.360));
          var railEnd = lerp(railL, railR, railProg);

          // Faint base track
          ctx.strokeStyle = 'rgba(148,163,184,0.18)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(railL, railY);
          ctx.lineTo(railR, railY);
          ctx.stroke();

          // Illuminated timeline beam
          if (railEnd > railL + 2) {
            var rGrad = ctx.createLinearGradient(railL, railY, railR, railY);
            rGrad.addColorStop(0.00, C.gold);
            rGrad.addColorStop(0.35, C.cyan);
            rGrad.addColorStop(0.70, C.emerald);
            rGrad.addColorStop(1.00, C.blue);
            ctx.strokeStyle = rGrad;
            ctx.lineWidth = 2.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(railL, railY);
            ctx.lineTo(railEnd, railY);
            ctx.stroke();

            if (railProg > 0.94) {
              drawArrow(ctx, railR - 14, railY, railR + 8, railY, C.blueBright, 2.0, 6.5);
            }
          }

          // Four expanding policy milestone nodes & converging capital conduits
          var hubX = 390;
          var hubY = 334;
          var conduitProg = easeInOutCubic(seg(p, 0.330, 0.445));

          for (var pi = 0; pi < POLICIES.length; pi++) {
            var pol = POLICIES[pi];
            var nProg = easeOutCubic(seg(p, pol.t0, pol.t1));
            if (nProg <= 0.01) continue;

            var nx = pol.x;
            var ringR = lerp(4.0, 12.5, nProg);

            // Soft expanding shock ring on activation
            var pulseRing = seg(p, pol.t0, pol.t0 + 0.065);
            if (pulseRing > 0.01 && pulseRing < 0.99) {
              ctx.save();
              ctx.globalAlpha *= (1 - pulseRing) * 0.65;
              ctx.strokeStyle = pol.bright;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(nx, railY, 10 + pulseRing * 22, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // Milestone ring & glowing core
            ctx.save();
            ctx.globalAlpha *= nProg;
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = pol.color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(nx, railY, ringR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawGlowDot(ctx, nx, railY, 4.6, pol.bright, 0.58);

            // Date above rail
            drawM(ctx, pol.date, nx, railY - 26, {
              size: 11.4, color: pol.bright, align: 'center', weight: 'bold'
            });

            // Policy headline & concise key facts below rail
            drawM(ctx, pol.title, nx, railY + 32, {
              size: 12.2, color: pol.bright, align: 'center', weight: 'bold'
            });
            drawM(ctx, pol.line1, nx, railY + 54, {
              size: 10.6, color: C.text, align: 'center'
            });
            drawM(ctx, pol.line2, nx, railY + 73, {
              size: 10.2, color: C.slate, align: 'center'
            });
            ctx.restore();

            // Converging luminous capital conduit from each policy node down to 510880 core
            var localFlow = clamp01(conduitProg * 1.15 - pi * 0.05);
            if (localFlow > 0.01) {
              var p0 = { x: nx, y: railY + 88 };
              var p1 = { x: nx, y: 274 };
              var p2 = { x: lerp(nx, hubX, 0.62), y: 288 };
              var p3 = { x: hubX + (pi - 1.5) * 14, y: hubY - 24 };

              drawPartialBezier(ctx, p0, p1, p2, p3, localFlow, pol.color, 1.8, 0.62);

              // Flowing capital spark traveling down conduit
              if (localFlow > 0.45) {
                var sparkU = ((p * 7.2 + pi * 0.24) % 1.0) * localFlow;
                var spPt = evalCubicBezier(p0, p1, p2, p3, sparkU);
                drawGlowDot(ctx, spPt.x, spPt.y, 2.8, pol.bright, 0.72);
              }
            }
          }

          // Converging Core: 长期锁仓底仓：510880 红利 ETF（以 1 亿元底仓为例）
          var hubA = easeOutCubic(seg(p, 0.375, 0.450));
          if (hubA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= hubA;

            // Luminous radial core glow
            var hGlow = ctx.createRadialGradient(hubX, hubY, 4, hubX, hubY, 82);
            hGlow.addColorStop(0, 'rgba(247,183,49,0.28)');
            hGlow.addColorStop(0.55, 'rgba(16,185,129,0.12)');
            hGlow.addColorStop(1, 'rgba(6,9,16,0)');
            ctx.fillStyle = hGlow;
            ctx.beginPath();
            ctx.arc(hubX, hubY, 82, 0, Math.PI * 2);
            ctx.fill();

            // Glowing horizontal luminous base rail & central padlock anchor
            ctx.strokeStyle = 'rgba(247,183,49,0.58)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(hubX - 188, hubY);
            ctx.lineTo(hubX + 188, hubY);
            ctx.stroke();

            drawPadlockGlyph(ctx, hubX, hubY, 15, C.goldBright);

            drawM(ctx, '长期锁仓底仓：510880 红利 ETF（以 $1$ 亿元底仓为例）', hubX, hubY + 38, {
              size: 13.6, color: C.goldBright, align: 'center', weight: 'bold', halo: true
            });
            drawM(ctx, '长钱持续沉淀高股息现货，形成制度与会计刚性锁仓', hubX, hubY + 64, {
              size: 11.2, color: C.emeraldGlow, align: 'center'
            });

            var hubFlash = seg(p, 0.425, 0.465);
            if (hubFlash > 0.01 && hubFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, hubX, hubY, 34, hubFlash, { color: C.gold, sparks: 10 });
            }
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.500..0.760): 510880 Locked Core & 2018 -23.63% Shockwave
        // =====================================================================
        if (p >= 0.500 && p < 0.760) {
          var act2In = easeOutCubic(seg(p, 0.502, 0.528));
          var act2Out = 1 - easeInOutCubic(seg(p, 0.740, 0.759));
          var act2A = act2In * act2Out;

          // Mild deterministic impact shake at 2018 trough (p = 0.648..0.686)
          var shockFlash = seg(p, 0.648, 0.688);
          var shakeImp = (shockFlash > 0.01 && shockFlash < 0.99) ? Math.sin(shockFlash * Math.PI) : 0;
          var shakeObj = null;
          if (shakeImp > 0.01 && typeof root.applyImpactShake === 'function') {
            shakeObj = root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 1.8, freq: 40 });
          }

          ctx.save();
          ctx.globalAlpha = act2A;

          // Floating top caption
          drawM(ctx, '红利底仓长期锁死 $\\times$ 2018 极端回撤冲击', 390, 32, {
            size: 13.8, color: C.text, align: 'center', weight: 'bold'
          });

          // --- Left Zone: 510880 2007-2026 Total Return 2.96x vs Price-Only 1.63x ---
          var lLeft = 72;
          var lRight = 348;
          var lTop = 92;
          var lBot = 286;
          var mapTrX = function (fIdx) { return lerp(lLeft, lRight, fIdx / (TR_PATH.length - 1)); };
          var mapTrY = function (val) { return lerp(lBot, lTop, (val - 0.6) / 2.6); };

          // Subtle horizontal guide lines (1.0x, 2.0x, 3.0x)
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1.0;
          var trTicks = [1.0, 2.0, 3.0];
          for (var ti = 0; ti < trTicks.length; ti++) {
            var ty = mapTrY(trTicks[ti]);
            ctx.beginPath();
            ctx.moveTo(lLeft, ty);
            ctx.lineTo(lRight, ty);
            ctx.stroke();
            drawM(ctx, '$' + trTicks[ti].toFixed(0) + '\\times$', lLeft - 10, ty, {
              size: 10.6, color: C.muted, align: 'right'
            });
          }

          // Axes
          drawArrow(ctx, lLeft, lBot, lRight + 14, lBot, C.axis, 1.2, 6);
          drawArrow(ctx, lLeft, lBot, lLeft, lTop - 12, C.axis, 1.2, 6);
          drawM(ctx, '2007', lLeft, lBot + 15, { size: 10.4, color: C.muted, align: 'center' });
          drawM(ctx, '2016', lerp(lLeft, lRight, 0.48), lBot + 15, { size: 10.4, color: C.muted, align: 'center' });
          drawM(ctx, '2026', lRight, lBot + 15, { size: 10.4, color: C.muted, align: 'center' });

          var trProg = easeInOutCubic(seg(p, 0.514, 0.610));
          var trMaxF = trProg * (TR_PATH.length - 1);

          if (trMaxF > 0.05) {
            // Dividend reinvestment compounding ribbon between Total Return & Ex-Div
            var ribGrad = ctx.createLinearGradient(0, lTop, 0, lBot);
            ribGrad.addColorStop(0, 'rgba(247,183,49,0.26)');
            ribGrad.addColorStop(1, 'rgba(16,185,129,0.06)');
            ctx.fillStyle = ribGrad;
            ctx.beginPath();
            for (var r1 = 0; r1 <= 36; r1++) {
              var fr1 = (r1 / 36) * trMaxF;
              var rx1 = mapTrX(fr1);
              var ry1 = mapTrY(sampleArr(TR_PATH, fr1));
              if (r1 === 0) ctx.moveTo(rx1, ry1);
              else ctx.lineTo(rx1, ry1);
            }
            for (var r2 = 36; r2 >= 0; r2--) {
              var fr2 = (r2 / 36) * trMaxF;
              ctx.lineTo(mapTrX(fr2), mapTrY(sampleArr(PX_PATH, fr2)));
            }
            ctx.closePath();
            ctx.fill();

            // Ex-Div price curve (1.63x)
            ctx.strokeStyle = C.blue;
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            for (var pxi = 0; pxi <= 36; pxi++) {
              var fpx = (pxi / 36) * trMaxF;
              var pxX = mapTrX(fpx);
              var pxY = mapTrY(sampleArr(PX_PATH, fpx));
              if (pxi === 0) ctx.moveTo(pxX, pxY);
              else ctx.lineTo(pxX, pxY);
            }
            ctx.stroke();

            // Total Return curve (2.96x)
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            for (var tri = 0; tri <= 36; tri++) {
              var ftr = (tri / 36) * trMaxF;
              var trX = mapTrX(ftr);
              var trY = mapTrY(sampleArr(TR_PATH, ftr));
              if (tri === 0) ctx.moveTo(trX, trY);
              else ctx.lineTo(trX, trY);
            }
            ctx.stroke();

            var trEndX = mapTrX(trMaxF);
            drawGlowDot(ctx, trEndX, mapTrY(sampleArr(TR_PATH, trMaxF)), 4.6, C.goldBright, 0.55);
            drawGlowDot(ctx, trEndX, mapTrY(sampleArr(PX_PATH, trMaxF)), 3.8, C.blueBright, 0.45);
          }

          var lLblA = easeOutCubic(seg(p, 0.560, 0.618));
          if (lLblA > 0.01) {
            drawM(ctx, '510880 全收益 $2.96\\times$', 86, 108, {
              size: 12.2, color: C.goldBright, align: 'left', alpha: lLblA, weight: 'bold', halo: true
            });
            drawM(ctx, '除权价格 $1.63\\times$', 226, 232, {
              size: 11.4, color: C.blueBright, align: 'left', alpha: lLblA, halo: true
            });
            drawM(ctx, '股息率 $5.2\\%\\text{–}6.0\\%$ vs 国债 $\\sim 1.8\\%$', 210, 336, {
              size: 11.6, color: C.emeraldGlow, align: 'center', alpha: lLblA, weight: 'bold'
            });
            drawM(ctx, '政策与会计双锁 $\\to$ 重仓锁死底仓', 210, 364, {
              size: 11.2, color: C.slate, align: 'center', alpha: lLblA
            });
            drawPadlockGlyph(ctx, 84, 364, 11.5, C.gold);
          }

          // Subtle vertical divider between Left & Right zones
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.lineWidth = 1.0;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(392, 86);
          ctx.lineTo(392, 378);
          ctx.stroke();
          setDashSafe(ctx, []);

          // --- Right Zone: 2018 -23.63% Max Drawdown Shockwave ---
          var dLeft = 434;
          var dRight = 724;
          var dTop = 104;
          var dBot = 282;
          var ddProg = easeInOutCubic(seg(p, 0.568, 0.660));
          var ddMaxF = ddProg * (DD_2018.length - 1);

          // High-water-mark baseline
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(148,163,184,0.42)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(dLeft, dTop);
          ctx.lineTo(dRight + 10, dTop);
          ctx.stroke();
          setDashSafe(ctx, []);
          drawM(ctx, '2018 年初净值 $1.00$', dLeft, dTop - 16, {
            size: 11.0, color: C.muted, align: 'left'
          });

          if (ddMaxF > 0.05) {
            var mapDdX = function (fIdx) { return lerp(dLeft, dRight, fIdx / (DD_2018.length - 1)); };
            var mapDdY = function (dd) { return dTop + (-dd / 0.24) * (dBot - dTop); };

            // Underwater crimson fill
            var ddGrad = ctx.createLinearGradient(0, dTop, 0, dBot);
            ddGrad.addColorStop(0, 'rgba(239,83,80,0.06)');
            ddGrad.addColorStop(1, 'rgba(239,83,80,0.30)');
            ctx.fillStyle = ddGrad;
            ctx.beginPath();
            ctx.moveTo(dLeft, dTop);
            for (var k1 = 0; k1 <= 36; k1++) {
              var fk1 = (k1 / 36) * ddMaxF;
              ctx.lineTo(mapDdX(fk1), mapDdY(sampleArr(DD_2018, fk1)));
            }
            ctx.lineTo(mapDdX(ddMaxF), dTop);
            ctx.closePath();
            ctx.fill();

            // Crimson drawdown path
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 2.8;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            for (var k2 = 0; k2 <= 36; k2++) {
              var fk2 = (k2 / 36) * ddMaxF;
              var px = mapDdX(fk2);
              var py = mapDdY(sampleArr(DD_2018, fk2));
              if (k2 === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            var endDdX = mapDdX(ddMaxF);
            var endDdY = mapDdY(sampleArr(DD_2018, ddMaxF));
            drawGlowDot(ctx, endDdX, endDdY, 5.2, C.crimsonBright, 0.62);

            // Expanding crimson shockwave rings at trough
            if (p >= 0.648) {
              for (var sw = 0; sw < 2; sw++) {
                var swU = ((p - 0.648) * 9.5 + sw * 0.5) % 1.0;
                ctx.save();
                ctx.globalAlpha *= (1 - swU) * 0.65;
                ctx.strokeStyle = C.crimsonBright;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(endDdX, endDdY, 8 + swU * 42, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
            }

            if (shockFlash > 0.01 && shockFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, endDdX, endDdY, 36, shockFlash, { color: C.crimson, sparks: 10 });
            }
          }

          var ddLblA = easeOutCubic(seg(p, 0.635, 0.678));
          if (ddLblA > 0.01) {
            drawM(ctx, '$-23.63\\%$', 576, 212, {
              size: 21.0, color: C.crimsonBright, align: 'center', alpha: ddLblA, weight: 'bold', halo: true
            });
            drawM(ctx, '2018 年单边熊市最大回撤', 576, 336, {
              size: 12.2, color: C.crimsonBright, align: 'center', alpha: ddLblA, weight: 'bold'
            });
            drawM(ctx, '锁仓刚性约束 $\\to$ 现货无法抛售避险', 576, 364, {
              size: 11.4, color: C.goldBright, align: 'center', alpha: ddLblA
            });
          }

          ctx.restore();
          if (shakeObj) shakeObj.restore(ctx);
        }

        // =====================================================================
        // ACT 3 (p = 0.760..1.000): No Domestic Dividend Derivatives -> Cross-Asset Hedge
        // =====================================================================
        if (p >= 0.760) {
          var act3In = easeOutCubic(seg(p, 0.762, 0.790));

          ctx.save();
          ctx.globalAlpha = act3In;

          // Floating top caption
          drawM(ctx, '国内无红利衍生品约束 $\\to$ 跨品种动态对冲破局', 390, 32, {
            size: 14.0, color: C.text, align: 'center', weight: 'bold'
          });

          // --- Left Anchor: Locked 510880 Spot Core ---
          var vCx = 128;
          var vCy = 224;
          var vR = 44;

          var vGlow = ctx.createRadialGradient(vCx, vCy, 6, vCx, vCy, 84);
          vGlow.addColorStop(0, 'rgba(247,183,49,0.28)');
          vGlow.addColorStop(0.55, 'rgba(16,185,129,0.12)');
          vGlow.addColorStop(1, 'rgba(6,9,16,0)');
          ctx.fillStyle = vGlow;
          ctx.beginPath();
          ctx.arc(vCx, vCy, 84, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(vCx, vCy, vR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(52,211,153,0.52)';
          ctx.lineWidth = 1.4;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.arc(vCx, vCy, vR + 9, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawM(ctx, '510880', vCx, vCy - 6, {
            size: 15.8, color: C.ivory, align: 'center', weight: 'bold'
          });
          drawM(ctx, '红利 ETF', vCx, vCy + 15, {
            size: 11.0, color: C.emeraldGlow, align: 'center'
          });
          drawPadlockGlyph(ctx, vCx, vCy - vR - 4, 12.5, C.goldBright);
          drawM(ctx, '$1$ 亿元锁仓底仓', vCx, vCy + 72, {
            size: 11.6, color: C.goldBright, align: 'center', weight: 'bold'
          });

          // --- Center-Top Red Cross-Barrier: 国内尚无红利期货/期权 ---
          var barX = 358;
          var barY = 124;
          var blockLineProg = easeOutCubic(seg(p, 0.778, 0.822));
          var barReveal = easeOutCubic(seg(p, 0.798, 0.840));

          // Attempted direct hedge path hitting the red cross-barrier
          if (blockLineProg > 0.01) {
            ctx.save();
            ctx.strokeStyle = 'rgba(239,83,80,0.58)';
            ctx.lineWidth = 1.8;
            setDashSafe(ctx, [5, 5]);
            ctx.beginPath();
            ctx.moveTo(vCx + vR + 10, vCy - 24);
            ctx.lineTo(lerp(vCx + vR + 10, barX - 24, blockLineProg), lerp(vCy - 24, barY + 4, blockLineProg));
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          if (barReveal > 0.01) {
            ctx.save();
            ctx.globalAlpha *= barReveal;

            // Vertical red barrier bar
            ctx.strokeStyle = 'rgba(239,83,80,0.65)';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(barX, barY - 26);
            ctx.lineTo(barX, barY + 26);
            ctx.stroke();

            drawCrossGlyph(ctx, barX, barY, 17, C.crimsonBright);

            drawM(ctx, '国内尚无红利期货 / 期权', barX, barY - 40, {
              size: 13.0, color: C.crimsonBright, align: 'center', weight: 'bold', halo: true
            });
            drawM(ctx, '同品种直接对冲路径缺失', barX, barY + 42, {
              size: 10.8, color: C.slate, align: 'center'
            });

            var barFlash = seg(p, 0.812, 0.848);
            if (barFlash > 0.01 && barFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, barX, barY, 30, barFlash, { color: C.crimson, sparks: 8 });
            }
            ctx.restore();
          }

          // --- Two Luminous Conduits Opening Toward IH Futures + 510050 ATM Put ---
          var condProg = easeInOutCubic(seg(p, 0.832, 0.925));
          var hubReveal = easeOutCubic(seg(p, 0.875, 0.935));

          var upP0 = { x: vCx + vR + 12, y: vCy + 4 };
          var upP1 = { x: 274, y: 234 };
          var upP2 = { x: 392, y: 196 };
          var upP3 = { x: 492, y: 196 };

          var dnP0 = { x: vCx + vR + 12, y: vCy + 16 };
          var dnP1 = { x: 276, y: 282 };
          var dnP2 = { x: 392, y: 298 };
          var dnP3 = { x: 492, y: 298 };

          if (condProg > 0.01) {
            // Outer glow pass
            drawPartialBezier(ctx, upP0, upP1, upP2, upP3, condProg, C.cyan, 6.0, 0.16);
            drawPartialBezier(ctx, upP0, upP1, upP2, upP3, condProg, C.cyanBright, 2.4, 0.92);

            drawPartialBezier(ctx, dnP0, dnP1, dnP2, dnP3, condProg, C.violet, 6.0, 0.16);
            drawPartialBezier(ctx, dnP0, dnP1, dnP2, dnP3, condProg, C.violetBright, 2.4, 0.92);

            if (condProg > 0.92) {
              drawArrow(ctx, 474, 196, 496, 196, C.cyanBright, 2.2, 7);
              drawArrow(ctx, 474, 298, 496, 298, C.violetBright, 2.2, 7);
            }

            // Animated luminous energy packets along both conduits
            for (var ep = 0; ep < 2; ep++) {
              var eu = ((p * 8.0 + ep * 0.5) % 1.0) * condProg;
              var upPt = evalCubicBezier(upP0, upP1, upP2, upP3, eu);
              var dnPt = evalCubicBezier(dnP0, dnP1, dnP2, dnP3, (eu + 0.25) % 1.0 * condProg);
              drawGlowDot(ctx, upPt.x, upPt.y, 3.0, C.cyanBright, 0.72);
              drawGlowDot(ctx, dnPt.x, dnPt.y, 3.0, C.violetBright, 0.72);
            }
          }

          // Right-hand cross-asset derivative instrument hubs
          if (hubReveal > 0.01) {
            ctx.save();
            ctx.globalAlpha *= hubReveal;

            // Instrument 1: IH 上证50股指期货
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(514, 196, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawGlowDot(ctx, 514, 196, 5.2, C.cyanBright, 0.62);

            drawM(ctx, 'IH 上证50股指期货', 540, 187, {
              size: 13.8, color: C.cyanBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '纯做空线性防御 · 成本低、高流动', 540, 209, {
              size: 11.0, color: C.slate, align: 'left'
            });

            // Instrument 2: 510050 平值认沽期权
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = C.violet;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(514, 298, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawGlowDot(ctx, 514, 298, 5.2, C.violetBright, 0.62);

            drawM(ctx, '510050 平值认沽期权', 540, 289, {
              size: 13.8, color: C.violetBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '纯买入凸性保险 · 暴跌自动加速赔付', 540, 311, {
              size: 11.0, color: C.slate, align: 'left'
            });

            var hFlash = seg(p, 0.905, 0.945);
            if (hFlash > 0.01 && hFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, 514, 196, 26, hFlash, { color: C.cyan, sparks: 7 });
              root.drawImpactFlash(ctx, 514, 298, 26, hFlash, { color: C.violet, sparks: 7 });
            }

            ctx.restore();
          }

          // Closing synthesis banner
          var hookA = easeOutCubic(seg(p, 0.915, 0.965));
          if (hookA > 0.01) {
            drawM(ctx, '跨品种动态对冲（Cross-Asset Dynamic Hedging） $\\to$ 下一幕：制度双锁机制详解', 390, 388, {
              size: 12.6, color: C.goldBright, align: 'center', alpha: hookA, weight: 'bold'
            });
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
