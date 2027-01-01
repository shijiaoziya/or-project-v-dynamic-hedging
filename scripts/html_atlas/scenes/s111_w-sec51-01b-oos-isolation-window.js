/**
 * Scene 111 (#w-sec51-01b-oos-isolation-window): 统一主回测窗口与严格样本外留出集时间边界
 * Section 5.1.1 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Full 2012-2026 timeline showing pre-warm (2012-01-04 spot,
 *   2015-02-10 50ETF option IV with >500 trading days warmup) strictly isolated from evaluation.
 * Act 2 (p = 0.34..0.68): Unified main backtest window (2018-01-02 ~ 2026-03-26,
 *   1,995 trading days / 8.2 years) running 100% on real ATM option IV with causal cutoff.
 * Act 3 (p = 0.68..1.01): Frozen Strict OOS holdout (2024-01-02 ~ 2026-03-26,
 *   538 trading days, zero hyperparameter peeking), delivering OOS Sharpe 0.8867 vs 0.793.
 *
 * Registers: window.SCENE_STUDIO['w-sec51-01b-oos-isolation-window']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    pillBg: 'rgba(8,13,24,0.96)',
    gold: '#f7b731',
    goldBright: '#fde68a',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    slate: '#94a3b8',
    axis: 'rgba(148,163,184,0.46)',
    grid: 'rgba(148,163,184,0.08)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '完整时间轴横跨 $2012\\text{--}2026$ 年：现货自 $2012\\text{-}01\\text{-}04$ 起步，上证 50ETF 期权于 $2015\\text{-}02\\text{-}10$ 上市，连续累积逾 $500$ 个交易日真实平值 IV 完成预热，并与评估区间严格隔离。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '越过 $2018\\text{-}01\\text{-}02$ 隔离线进入统一主回测窗口（$2018\\text{-}01\\text{-}02\\sim 2026\\text{-}03\\text{-}26$，共 $1{,}995$ 个交易日、约 $8.2$ 年），全程运行于真实平值期权隐含波动率之上，绝无合成数据。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '末尾 $538$ 个交易日（$2024\\text{-}01\\text{-}02\\sim 2026\\text{-}03\\text{-}26$）为永久封存的严格样本外留出集：超参数于 $2023$ 年底彻底冻结、零反向调参，最终录得 OOS 夏普 $0.8867$，显著优于基准 $0.793$。'
    }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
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
      ctx.setLineDash(arr || []);
    }
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var r = Math.min(8, w * 0.5, h * 0.5);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.48;
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen, dash) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.46;
    var sx = x2 - ux * (hl * 0.72);
    var sy = y2 - uy * (hl * 0.72);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dash && dash.length) setDashSafe(ctx, dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    setDashSafe(ctx, []);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPadlock(ctx, cx, cy, scale, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, -4, 5.2, Math.PI, 0, false);
    ctx.lineTo(5.2, 0);
    ctx.moveTo(-5.2, -4);
    ctx.lineTo(-5.2, 0);
    ctx.stroke();

    ctx.fillStyle = C.pillBg;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.rect(-7.5, 0, 15, 11);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 5.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Deterministic realistic ATM Option IV curve (2018.0 .. 2026.25), values in [0.11, 0.44]
  var IV_SAMPLES = (function () {
    var pts = [];
    var N = 84;
    for (var i = 0; i <= N; i++) {
      var u = i / N;
      var yr = 2018.0 + u * 8.23;
      var v = 0.165;
      // 2018 bear market surge
      v += 0.115 * Math.exp(-Math.pow((yr - 2018.75) / 0.42, 2));
      // 2020 COVID spike
      v += 0.195 * Math.exp(-Math.pow((yr - 2020.22) / 0.22, 2));
      // 2022 spring/autumn vol bumps
      v += 0.085 * Math.exp(-Math.pow((yr - 2022.35) / 0.30, 2));
      v += 0.065 * Math.exp(-Math.pow((yr - 2022.85) / 0.24, 2));
      // 2024 summer calm dip
      v -= 0.032 * Math.exp(-Math.pow((yr - 2024.42) / 0.28, 2));
      // 2024-09 "924" policy pulse spike
      v += 0.215 * Math.exp(-Math.pow((yr - 2024.75) / 0.14, 2));
      // Deterministic micro-ripple
      v += 0.014 * Math.sin(i * 0.93) + 0.008 * Math.cos(i * 1.71);
      pts.push({ u: u, yr: yr, iv: Math.max(0.105, Math.min(0.43, v)) });
    }
    return pts;
  })();

  // Deterministic Strict OOS 538-day cumulative NAV curves (2024-01-02 ~ 2026-03-26)
  // Benchmark 510880: ~+12.28% CAGR (~1.29x over 2.13y); Strategy: ~+13.61% CAGR (~1.32x)
  var OOS_NAV = (function () {
    var pts = [];
    var N = 64;
    for (var i = 0; i <= N; i++) {
      var u = i / N; // 0 = 2024-01-02, 1 = 2026-03-26
      // Smooth benchmark path with 2024-04 rally, 2024-07..08 dip, 924 jump (u~0.34), 2025-2026 steady climb
      var b = 1.00 + 0.292 * u
        + 0.048 * Math.sin(u * Math.PI * 2.4) * Math.exp(-Math.pow((u - 0.18) / 0.16, 2))
        - 0.088 * Math.exp(-Math.pow((u - 0.29) / 0.085, 2))
        + 0.052 * (1 / (1 + Math.exp(-(u - 0.34) * 28))) * 0.45
        + 0.012 * Math.sin(u * 23.0) * (1 - 0.3 * u);
      // Strategy stays identical in quiet sleep, captures +2.70% alpha around 924 pulse (u~0.34..0.40) and holds steady lead
      var alphaStep = 0.036 * (1 / (1 + Math.exp(-(u - 0.35) * 22)));
      var smoothBonus = 0.010 * Math.exp(-Math.pow((u - 0.29) / 0.09, 2)) * 0.25;
      var s = b + alphaStep + smoothBonus - 0.004 * Math.sin(u * 23.0) * (u > 0.34 ? 0.35 : 0);
      if (i === 0) {
        b = 1.0;
        s = 1.0;
      }
      pts.push({ u: u, bench: b, strat: s });
    }
    return pts;
  })();

  // Timeline coordinate mapper for Acts 1 & 2 (2012.00 .. 2026.25 -> x = 56 .. 724)
  var TL_X0 = 56;
  var TL_X1 = 724;
  var TL_Y0 = 2012.0;
  var TL_Y1 = 2026.25;
  function yrToX(yr) {
    return TL_X0 + ((yr - TL_Y0) / (TL_Y1 - TL_Y0)) * (TL_X1 - TL_X0);
  }

  var X_2012 = yrToX(2012.01); // 56
  var X_2015 = yrToX(2015.11); // ~201.4
  var X_2018 = yrToX(2018.00); // ~337.3
  var X_2024 = yrToX(2024.00); // ~618.5
  var X_2026 = TL_X1;          // 724

  root.SCENE_STUDIO['w-sec51-01b-oos-isolation-window'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;
    var drawMath = root.drawMath;

    return root.createStudioStage(el, {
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

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Soft ambient radial glow
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): Full 2012-2026 Timeline & Pre-Warm Isolation
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var axisY = 236;

          // Faint vertical grid lines for key years
          var years1 = [2012, 2015, 2018, 2020, 2022, 2024, 2026];
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var yi = 0; yi < years1.length; yi++) {
            var gx = yrToX(years1[yi]);
            ctx.beginPath();
            ctx.moveTo(gx, 108);
            ctx.lineTo(gx, axisY);
            ctx.stroke();
          }

          // Segment 1: 2012-01-04 ~ 2015-02-10 Spot-only pre-warm band
          var pSeg1 = easeOutCubic(seg(p, 0.02, 0.11));
          if (pSeg1 > 0.01) {
            var s1W = (X_2015 - X_2012) * pSeg1;
            var g1 = ctx.createLinearGradient(0, 184, 0, axisY);
            g1.addColorStop(0, 'rgba(96,165,250,0.22)');
            g1.addColorStop(1, 'rgba(96,165,250,0.05)');
            ctx.fillStyle = g1;
            ctx.fillRect(X_2012, 184, s1W, axisY - 184);
            ctx.strokeStyle = 'rgba(96,165,250,0.52)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(X_2012, 184);
            ctx.lineTo(X_2012 + s1W, 184);
            ctx.stroke();

            // Subtle deterministic spot curve inside segment 1
            ctx.strokeStyle = 'rgba(147,197,253,0.72)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (var k1 = 0; k1 <= 24; k1++) {
              var u1 = k1 / 24;
              if (u1 > pSeg1) break;
              var px1 = lerp(X_2012 + 3, X_2015 - 3, u1);
              var py1 = 214 - 14 * Math.sin(u1 * 5.2) - 8 * u1;
              if (k1 === 0) ctx.moveTo(px1, py1);
              else ctx.lineTo(px1, py1);
            }
            ctx.stroke();
          }

          // Segment 2: 2015-02-10 ~ 2017-12-29 Option IV launch & >500d rolling warmup
          var pSeg2 = easeOutCubic(seg(p, 0.10, 0.21));
          if (pSeg2 > 0.01) {
            var s2W = (X_2018 - X_2015) * pSeg2;
            var g2 = ctx.createLinearGradient(0, 166, 0, axisY);
            g2.addColorStop(0, 'rgba(247,183,49,0.28)');
            g2.addColorStop(1, 'rgba(247,183,49,0.06)');
            ctx.fillStyle = g2;
            ctx.fillRect(X_2015, 166, s2W, axisY - 166);

            // Diagonal hatching inside warmup band
            ctx.save();
            ctx.beginPath();
            ctx.rect(X_2015, 166, s2W, axisY - 166);
            ctx.clip();
            ctx.strokeStyle = 'rgba(253,230,138,0.16)';
            ctx.lineWidth = 1.1;
            for (var hx = X_2015 - 80; hx < X_2018 + 80; hx += 14) {
              ctx.beginPath();
              ctx.moveTo(hx, axisY);
              ctx.lineTo(hx + 70, 166);
              ctx.stroke();
            }
            ctx.restore();

            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(X_2015, 166);
            ctx.lineTo(X_2015 + s2W, 166);
            ctx.stroke();

            // Rising warmup fill progress wave (500d pool filling up)
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            for (var k2 = 0; k2 <= 28; k2++) {
              var u2 = k2 / 28;
              if (u2 > pSeg2) break;
              var px2 = lerp(X_2015 + 2, X_2018 - 3, u2);
              var py2 = 224 - 44 * easeOutCubic(u2) + 4.5 * Math.sin(u2 * 13.0);
              if (k2 === 0) ctx.moveTo(px2, py2);
              else ctx.lineTo(px2, py2);
            }
            ctx.stroke();
          }

          // Evaluation preview zone (dimmed slate right of X_2018)
          var pEvalPrev = easeOutCubic(seg(p, 0.19, 0.28));
          if (pEvalPrev > 0.01) {
            ctx.fillStyle = 'rgba(52,211,153,' + (0.09 * pEvalPrev).toFixed(3) + ')';
            ctx.fillRect(X_2018, 166, (X_2026 - X_2018) * pEvalPrev, axisY - 166);
            ctx.strokeStyle = 'rgba(52,211,153,' + (0.45 * pEvalPrev).toFixed(3) + ')';
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [6, 4]);
            ctx.beginPath();
            ctx.moveTo(X_2018, 166);
            ctx.lineTo(lerp(X_2018, X_2026, pEvalPrev), 166);
            ctx.stroke();
            setDashSafe(ctx, []);
          }

          // Main horizontal timeline axis
          drawArrow(ctx, TL_X0 - 10, axisY, TL_X1 + 14, axisY, C.axis, 1.8, 8, null);

          // Year tick marks and labels
          for (var yi2 = 0; yi2 < years1.length; yi2++) {
            var tx = yrToX(years1[yi2]);
            ctx.strokeStyle = C.slate;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(tx, axisY - 4);
            ctx.lineTo(tx, axisY + 5);
            ctx.stroke();
            var lblCol = (years1[yi2] === 2015) ? C.goldBright : (years1[yi2] === 2018 ? C.crimsonBright : C.slate);
            drawMath(ctx, '$' + years1[yi2] + '$', tx, axisY + 20, {
              size: 11.8, color: lblCol, align: 'center', baseline: 'middle'
            });
          }

          // 2015-02-10 Option IV Launch marker (split around 2015 tick label so dashed line never cuts through text)
          var pOptMark = easeOutCubic(seg(p, 0.09, 0.15));
          if (pOptMark > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pOptMark;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.6;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(X_2015, 148);
            ctx.lineTo(X_2015, axisY);
            ctx.moveTo(X_2015, axisY + 34);
            ctx.lineTo(X_2015, 292);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawGlowDot(ctx, X_2015, axisY, 4.4, C.goldBright, 0.65);
            ctx.restore();
          }

          // Vertical Causal Isolation Wall at 2018-01-02
          var pWall = easeOutCubic(seg(p, 0.17, 0.25));
          if (pWall > 0.01) {
            var wallTop = lerp(axisY, 82, pWall);
            ctx.save();
            ctx.globalAlpha = act1A * pWall;
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(X_2018 - 2, wallTop);
            ctx.lineTo(X_2018 - 2, axisY + 6);
            ctx.moveTo(X_2018 + 2, wallTop);
            ctx.lineTo(X_2018 + 2, axisY + 6);
            ctx.stroke();
            drawGlowDot(ctx, X_2018, axisY, 4.8, C.crimsonBright, 0.72);
            ctx.restore();
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          // Top-left pre-warm header pill: x=28..318, y=28..84
          var pPill1 = easeOutCubic(seg(p, 0.03, 0.09));
          if (pPill1 > 0.01) {
            drawPill(ctx, 28, 28, 290, 56, 'rgba(96,165,250,0.58)', act1A * pPill1);
            ctx.save();
            ctx.globalAlpha = act1A * pPill1;
            drawMath(ctx, '历史预热与特征孵化期（$2012\\text{-}01\\text{-}04$ 起）', 173, 46, {
              size: 12.4, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '仅用于初始化窗口，不计入策略绩效', 173, 68, {
              size: 11.4, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // 2015-02-10 Option IV callout pill below axis: x=42..320, y=292..348
          if (pOptMark > 0.01) {
            drawPill(ctx, 42, 292, 278, 56, 'rgba(247,183,49,0.62)', act1A * pOptMark);
            ctx.save();
            ctx.globalAlpha = act1A * pOptMark;
            drawMath(ctx, '$2015\\text{-}02\\text{-}10$ 上证 50ETF 期权上市', 181, 310, {
              size: 12.4, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '连续累积 $> 500$ 交易日真实平值 IV 预热', 181, 332, {
              size: 11.5, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Isolation wall & evaluation preview pill: x=362..742, y=94..148
          if (pWall > 0.01) {
            drawPill(ctx, 362, 94, 380, 54, 'rgba(251,113,133,0.62)', act1A * pWall);
            ctx.save();
            ctx.globalAlpha = act1A * pWall;
            drawMath(ctx, '$2018\\text{-}01\\text{-}02$ 隔离墙：预热区与评估区严禁越界', 552, 112, {
              size: 12.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '右侧为统一主回测与严格样本外评估区间', 552, 134, {
              size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Bottom-right summary pill: x=356..742, y=366..406
          var pBot1 = easeOutCubic(seg(p, 0.22, 0.28));
          if (pBot1 > 0.01) {
            drawPill(ctx, 356, 366, 386, 40, 'rgba(52,211,153,0.52)', act1A * pBot1);
            ctx.save();
            ctx.globalAlpha = act1A * pBot1;
            drawMath(ctx, '$500$ 日 FHS 残差池 + EWMA + LoRA 满载后方启回测', 549, 386, {
              size: 12.0, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): Main Unified Backtest Window (1,995d / 8.2y)
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.385));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var axisY2 = 242;
          var chartTop2 = 96;
          var chartH2 = axisY2 - chartTop2; // 146 px

          // Dimmed pre-warm region on left (x = 56..337)
          ctx.fillStyle = 'rgba(100,116,139,0.08)';
          ctx.fillRect(X_2012, 186, X_2018 - X_2012, axisY2 - 186);
          ctx.strokeStyle = 'rgba(148,163,184,0.22)';
          ctx.lineWidth = 1.0;
          ctx.strokeRect(X_2012, 186, X_2018 - X_2012, axisY2 - 186);
          drawMath(ctx, '已完成预热（隔离）', (X_2012 + X_2018) * 0.5, 214, {
            size: 11.4, color: C.muted, align: 'center', baseline: 'middle'
          });

          // Horizontal grid inside main backtest chart (x = 337..724)
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var g2 = 1; g2 <= 3; g2++) {
            var gy2 = axisY2 - g2 * (chartH2 / 3.4);
            ctx.beginPath();
            ctx.moveTo(X_2018, gy2);
            ctx.lineTo(X_2026, gy2);
            ctx.stroke();
          }

          // Vertical active boundary at X_2018
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(X_2018, chartTop2 - 10);
          ctx.lineTo(X_2018, axisY2 + 6);
          ctx.stroke();

          // Animated scan progress of real ATM Option IV across 2018-01-02 ~ 2026-03-26
          var scanP = easeInOutCubic(seg(p, 0.36, 0.59));
          var maxIdx = Math.floor(scanP * (IV_SAMPLES.length - 1));
          var headX = X_2018;
          var headY = axisY2 - 40;

          if (scanP > 0.01) {
            // Area fill under IV curve
            ctx.beginPath();
            for (var i2 = 0; i2 <= maxIdx; i2++) {
              var sPt = IV_SAMPLES[i2];
              var sx = yrToX(sPt.yr);
              var sy = axisY2 - ((sPt.iv - 0.08) / 0.38) * chartH2;
              if (i2 === 0) ctx.moveTo(sx, axisY2);
              ctx.lineTo(sx, sy);
              headX = sx;
              headY = sy;
            }
            ctx.lineTo(headX, axisY2);
            ctx.closePath();
            var ivFill = ctx.createLinearGradient(0, chartTop2, 0, axisY2);
            ivFill.addColorStop(0, 'rgba(52,211,153,0.34)');
            ivFill.addColorStop(1, 'rgba(52,211,153,0.03)');
            ctx.fillStyle = ivFill;
            ctx.fill();

            // Crisp IV curve stroke
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 2.3;
            ctx.beginPath();
            for (var j2 = 0; j2 <= maxIdx; j2++) {
              var sPt2 = IV_SAMPLES[j2];
              var sx2 = yrToX(sPt2.yr);
              var sy2 = axisY2 - ((sPt2.iv - 0.08) / 0.38) * chartH2;
              if (j2 === 0) ctx.moveTo(sx2, sy2);
              else ctx.lineTo(sx2, sy2);
            }
            ctx.stroke();

            // Causal playhead vertical line + glowing dot
            ctx.strokeStyle = 'rgba(247,183,49,0.55)';
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(headX, chartTop2 - 4);
            ctx.lineTo(headX, axisY2);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawGlowDot(ctx, headX, headY, 4.5, C.goldBright, 0.72);
          }

          // Regime peak callouts on the IV curve once swept past
          if (scanP > 0.32) {
            var a20 = easeOutCubic(seg(scanP, 0.28, 0.38));
            ctx.save();
            ctx.globalAlpha = act2A * a20;
            drawMath(ctx, '2020 疫情脉冲', yrToX(2020.22), 92, {
              size: 11.2, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
          if (scanP > 0.85) {
            var a24 = easeOutCubic(seg(scanP, 0.82, 0.92));
            ctx.save();
            ctx.globalAlpha = act2A * a24;
            drawMath(ctx, '2024 “924”脉冲', yrToX(2024.75), 86, {
              size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Main timeline axis & year ticks
          drawArrow(ctx, TL_X0 - 10, axisY2, TL_X1 + 14, axisY2, C.axis, 1.8, 8, null);
          var years2 = [2012, 2015, 2018, 2020, 2022, 2024, 2026];
          for (var yj = 0; yj < years2.length; yj++) {
            var tx2 = yrToX(years2[yj]);
            ctx.strokeStyle = years2[yj] >= 2018 ? C.emeraldBright : C.muted;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(tx2, axisY2 - 4);
            ctx.lineTo(tx2, axisY2 + 5);
            ctx.stroke();
            drawMath(ctx, '$' + years2[yj] + '$', tx2, axisY2 + 19, {
              size: 11.8, color: years2[yj] >= 2018 ? C.ivory : C.muted, align: 'center', baseline: 'middle'
            });
          }

          // Glowing bottom span bracket across 2018..2026
          var pBrk = easeOutCubic(seg(p, 0.44, 0.54));
          if (pBrk > 0.01) {
            var brkY = 278;
            ctx.save();
            ctx.globalAlpha = act2A * pBrk;
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(X_2018, brkY - 6);
            ctx.lineTo(X_2018, brkY);
            ctx.lineTo(X_2026, brkY);
            ctx.lineTo(X_2026, brkY - 6);
            ctx.stroke();
            ctx.restore();
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          // Left verification pill 1: x=30..312, y=38..92
          var pL1 = easeOutCubic(seg(p, 0.36, 0.43));
          if (pL1 > 0.01) {
            drawPill(ctx, 30, 38, 282, 54, 'rgba(52,211,153,0.58)', act2A * pL1);
            ctx.save();
            ctx.globalAlpha = act2A * pL1;
            drawMath(ctx, '$100\\%$ 真实平值期权 IV 驱动', 171, 56, {
              size: 12.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '零人工合成、零反推补齐波动率', 171, 77, {
              size: 11.4, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Left verification pill 2: x=30..312, y=106..160
          var pL2 = easeOutCubic(seg(p, 0.42, 0.49));
          if (pL2 > 0.01) {
            drawPill(ctx, 30, 106, 282, 54, 'rgba(247,183,49,0.55)', act2A * pL2);
            ctx.save();
            ctx.globalAlpha = act2A * pL2;
            drawMath(ctx, '逐日严格因果截断（信息集 $\\mathcal{F}_t$）', 171, 124, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '仅用当日收盘可得信息预测与求解', 171, 145, {
              size: 11.4, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Main window stat pill below bracket: x=340..736, y=292..346
          if (pBrk > 0.01) {
            drawPill(ctx, 340, 292, 396, 54, 'rgba(52,211,153,0.65)', act2A * pBrk);
            ctx.save();
            ctx.globalAlpha = act2A * pBrk;
            drawMath(ctx, '统一主回测窗口：$2018\\text{-}01\\text{-}02 \\sim 2026\\text{-}03\\text{-}26$', 538, 310, {
              size: 12.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '完整覆盖 $1{,}995$ 个交易日（约 $8.2$ 年）', 538, 332, {
              size: 12.2, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Bottom regime coverage pill: x=340..736, y=364..404
          var pBot2 = easeOutCubic(seg(p, 0.54, 0.61));
          if (pBot2 > 0.01) {
            drawPill(ctx, 340, 364, 396, 40, 'rgba(96,165,250,0.48)', act2A * pBot2);
            ctx.save();
            ctx.globalAlpha = act2A * pBot2;
            drawMath(ctx, '囊括 2018 熊市、2020 疫情、2022–23 分化与 2024–26 牛市', 538, 384, {
              size: 11.4, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Frozen Strict OOS Holdout (538d) & OOS Sharpe
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          // --- TOP STRIP: Compact 2018..2026 bar with Freeze Lock at 2023-12-29 ---
          var barY = 78;
          var barH = 30;
          var barX0 = 46;
          var barLockX = 482; // 2018..2023 (~6.0y) vs 2024..2026.23 (~2.23y)
          var barX1 = 734;

          // Research & calibration span (2018-01 ~ 2023-12)
          ctx.fillStyle = 'rgba(96,165,250,0.18)';
          ctx.fillRect(barX0, barY, barLockX - barX0, barH);
          ctx.strokeStyle = 'rgba(96,165,250,0.52)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(barX0, barY, barLockX - barX0, barH);
          drawMath(ctx, '研发定型期：$2018\\text{-}01\\text{-}02 \\sim 2023\\text{-}12\\text{-}29$（$1{,}457$ 日）', (barX0 + barLockX) * 0.5, barY + 15, {
            size: 11.8, color: C.blueBright, align: 'center', baseline: 'middle'
          });

          // Frozen Strict OOS holdout span (2024-01-02 ~ 2026-03-26, 538 days)
          var pOosBand = easeOutCubic(seg(p, 0.69, 0.77));
          var oosW = (barX1 - barLockX) * pOosBand;
          var oosGrad = ctx.createLinearGradient(barLockX, barY, barX1, barY);
          oosGrad.addColorStop(0, 'rgba(247,183,49,0.28)');
          oosGrad.addColorStop(1, 'rgba(52,211,153,0.32)');
          ctx.fillStyle = oosGrad;
          ctx.fillRect(barLockX, barY, oosW, barH);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          ctx.strokeRect(barLockX, barY, oosW, barH);
          if (pOosBand > 0.55) {
            drawMath(ctx, 'Strict OOS：$538$ 交易日', (barLockX + barX1) * 0.5, barY + 15, {
              size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
          }

          // Vertical Gold Freeze Barrier + Padlock Icon at barLockX
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(barLockX, barY - 12);
          ctx.lineTo(barLockX, barY + barH + 10);
          ctx.stroke();
          drawPadlock(ctx, barLockX, barY - 22, 1.05, C.goldBright);

          // Date labels under top strip
          drawMath(ctx, '$2018\\text{-}01\\text{-}02$', barX0 + 36, barY + barH + 16, {
            size: 10.8, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$2024\\text{-}01\\text{-}02$（参数冻结）', barLockX, barY + barH + 16, {
            size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$2026\\text{-}03\\text{-}26$', barX1 - 36, barY + barH + 16, {
            size: 10.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Top-left freeze rule pill: x=46..436, y=26..60
          drawPill(ctx, 46, 26, 390, 34, 'rgba(247,183,49,0.58)', act3In);
          drawMath(ctx, '$\\rho$ 与滞回参数于 $2023$ 年底永久冻结：零超参数前视偷看', 241, 43, {
            size: 11.6, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Top-right OOS pill: x=516..734, y=26..60
          drawPill(ctx, 516, 26, 218, 34, 'rgba(52,211,153,0.58)', act3In);
          drawMath(ctx, '单次独立样本外终审', 625, 43, {
            size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // --- BOTTOM LEFT: Strict OOS 538-Day NAV Trajectory ---
          var nlX0 = 64;
          var nlX1 = 376;
          var nlY0 = 200;
          var nlY1 = 356;
          var navMin = 0.96;
          var navMax = 1.38;
          function navToY(v) {
            return nlY1 - ((v - navMin) / (navMax - navMin)) * (nlY1 - nlY0);
          }

          // Grid & Axes
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var navTicks = [1.0, 1.1, 1.2, 1.3];
          for (var nt = 0; nt < navTicks.length; nt++) {
            var nty = navToY(navTicks[nt]);
            ctx.beginPath();
            ctx.moveTo(nlX0, nty);
            ctx.lineTo(nlX1, nty);
            ctx.stroke();
            drawMath(ctx, '$' + navTicks[nt].toFixed(1) + '$', nlX0 - 16, nty, {
              size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(nlX0, nlY0 - 8);
          ctx.lineTo(nlX0, nlY1);
          ctx.lineTo(nlX1 + 8, nlY1);
          ctx.stroke();

          // Animate OOS NAV curves
          var pNav = easeInOutCubic(seg(p, 0.72, 0.89));
          var maxN = Math.max(1, Math.floor(pNav * (OOS_NAV.length - 1)));

          // Benchmark curve (510880)
          ctx.strokeStyle = C.blue;
          ctx.lineWidth = 2.0;
          setDashSafe(ctx, [5, 3]);
          ctx.beginPath();
          for (var bi = 0; bi <= maxN; bi++) {
            var bx = lerp(nlX0, nlX1, OOS_NAV[bi].u);
            var by = navToY(OOS_NAV[bi].bench);
            if (bi === 0) ctx.moveTo(bx, by);
            else ctx.lineTo(bx, by);
          }
          ctx.stroke();
          setDashSafe(ctx, []);

          // Strategy curve (Frozen OOS)
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var si3 = 0; si3 <= maxN; si3++) {
            var sx3 = lerp(nlX0, nlX1, OOS_NAV[si3].u);
            var sy3 = navToY(OOS_NAV[si3].strat);
            if (si3 === 0) ctx.moveTo(sx3, sy3);
            else ctx.lineTo(sx3, sy3);
          }
          ctx.stroke();

          // End dots on OOS curves
          var lastPt = OOS_NAV[maxN];
          var endX = lerp(nlX0, nlX1, lastPt.u);
          drawGlowDot(ctx, endX, navToY(lastPt.bench), 3.4, C.blueBright, 0.5);
          drawGlowDot(ctx, endX, navToY(lastPt.strat), 4.2, C.emeraldBright, 0.7);

          // X-axis date labels under NAV plot
          drawMath(ctx, '2024-01', nlX0 + 18, nlY1 + 14, {
            size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '2025-02', (nlX0 + nlX1) * 0.5, nlY1 + 14, {
            size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '2026-03', nlX1 - 18, nlY1 + 14, {
            size: 10.6, color: C.slate, align: 'center', baseline: 'middle'
          });

          // --- BOTTOM RIGHT: Strict OOS Sharpe Comparison Bars ---
          var brLeft = 442;
          var brRight = 730;
          var brBaseY = 344;
          var brMaxH = 144; // corresponds to Sharpe = 1.00

          // Subtle horizontal guides (0.50, 0.80, 1.00)
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var sGuides = [0.4, 0.8];
          for (var sg = 0; sg < sGuides.length; sg++) {
            var sgy = brBaseY - sGuides[sg] * brMaxH;
            ctx.beginPath();
            ctx.moveTo(brLeft, sgy);
            ctx.lineTo(brRight, sgy);
            ctx.stroke();
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(brLeft, brBaseY - brMaxH - 12);
          ctx.lineTo(brLeft, brBaseY);
          ctx.lineTo(brRight, brBaseY);
          ctx.stroke();

          var pBars = easeOutCubic(seg(p, 0.77, 0.88));
          var barW3 = 78;
          var benchX = 486;
          var stratX = 608;
          var benchH = 0.793 * brMaxH * pBars;
          var stratH = 0.8867 * brMaxH * pBars;

          // Benchmark bar (0.793)
          var bGrad = ctx.createLinearGradient(0, brBaseY - benchH, 0, brBaseY);
          bGrad.addColorStop(0, 'rgba(96,165,250,0.72)');
          bGrad.addColorStop(1, 'rgba(96,165,250,0.22)');
          ctx.fillStyle = bGrad;
          ctx.fillRect(benchX, brBaseY - benchH, barW3, benchH);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(benchX, brBaseY - benchH, barW3, benchH);

          // Strategy bar (0.8867)
          var sGrad = ctx.createLinearGradient(0, brBaseY - stratH, 0, brBaseY);
          sGrad.addColorStop(0, C.emerald);
          sGrad.addColorStop(1, 'rgba(52,211,153,0.28)');
          ctx.fillStyle = sGrad;
          ctx.fillRect(stratX, brBaseY - stratH, barW3, stratH);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(stratX, brBaseY - stratH, barW3, stratH);

          // Value labels above bars & x-labels under bars
          var pLbl3 = easeOutCubic(seg(p, 0.83, 0.89));
          if (pLbl3 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pLbl3;

            drawMath(ctx, '$0.793$', benchX + barW3 * 0.5, brBaseY - benchH - 14, {
              size: 13.6, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$0.8867$', stratX + barW3 * 0.5, brBaseY - stratH - 14, {
              size: 14.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });

            drawMath(ctx, '510880 基准', benchX + barW3 * 0.5, brBaseY + 15, {
              size: 11.4, color: C.text, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '本文冻结策略', stratX + barW3 * 0.5, brBaseY + 15, {
              size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });

            // Dashed horizontal reference from benchmark top to strategy bar + delta arrow
            var yBenchTop = brBaseY - benchH;
            var yStratTop = brBaseY - stratH;
            ctx.strokeStyle = 'rgba(247,183,49,0.68)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(benchX + barW3, yBenchTop);
            ctx.lineTo(stratX - 4, yBenchTop);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawArrow(ctx, stratX - 18, yBenchTop, stratX - 18, yStratTop, C.goldBright, 1.8, 6, null);

            ctx.restore();
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          // Left chart header pill: x=58..376, y=156..186
          drawPill(ctx, 58, 156, 318, 30, 'rgba(52,211,153,0.48)', act3In);
          drawMath(ctx, '严格样本外净值：策略 $+13.61\\%$ vs 基准 $+12.28\\%$', 217, 171, {
            size: 11.2, color: C.ivory, align: 'center', baseline: 'middle'
          });

          // Right chart header pill: x=440..734, y=156..186
          drawPill(ctx, 440, 156, 294, 30, 'rgba(247,183,49,0.52)', act3In);
          drawMath(ctx, 'Strict OOS 零基准夏普比率对比', 587, 171, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Bottom full-width conclusion pill: x=62..724, y=380..414
          var pFinal3 = easeOutCubic(seg(p, 0.85, 0.91));
          if (pFinal3 > 0.01) {
            drawPill(ctx, 62, 380, 662, 34, 'rgba(52,211,153,0.62)', act3In * pFinal3);
            ctx.save();
            ctx.globalAlpha = act3In * pFinal3;
            drawMath(ctx, '严格封存 $538$ 交易日样本外检验：OOS 夏普 $0.8867$ 领先基准 $0.793$（$+0.094$）', 393, 397, {
              size: 12.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
