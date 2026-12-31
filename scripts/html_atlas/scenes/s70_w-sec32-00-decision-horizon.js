/**
 * Scene 70 (ID: w-sec32-00-decision-horizon) — Duration: 26.0 s
 * Section 3.2.0: 4 个核心决策变量与两期 10 日滚动时间轴
 *
 * 本幕唯一使命：让读者一眼看懂 4 个连续决策变量 (x_t, x_{t+1}) 如何覆盖未来
 * 10 个交易日 (5 日 + 5 日)，以及“按 5 日分期规划、按日滚动执行”的滑动窗口机制。
 *
 * Stage: 780 x 440, zoom = 1.0, dark #060910 full-bleed canvas, ZERO PPT boxes,
 * ZERO top title bar, ultra-low canvas text.
 *
 * 3-Act Structure:
 *   - Act 1 (p = 0.00..0.34, 8.8 s): 1 亿元现货底仓基准 + 10 日标尺 t -> t+5 -> t+10，
 *     展示第 1 期实盘 (x_{t,fut}=-0.40, x_{t,put}=+0.30) 与第 2 期影子 (x_{t+1,fut}=-0.24, x_{t+1,put}=+0.18)。
 *   - Act 2 (p = 0.34..0.66, 8.3 s): 10 日 K 线路径分两段 (Day 1..5 配对 x_t，Day 6..10
 *     配对 x_{t+1})，下方两段收益首尾相连汇总为 W_{10}^{(s)} = W_1^{(s)} + W_2^{(s)}。
 *   - Act 3 (p = 0.66..1.00, 8.8 s): 按日滚动前瞻日历 (t, t+1, ..., t+12)，三行依次演示
 *     仅执行第 1 期、丢弃昨日影子、整体右移 1 天重新求解两期。
 *
 * Registers: window.SCENE_STUDIO['w-sec32-00-decision-horizon']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 26.0;

  var C = {
    bg: '#060910',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    gold: '#f7b731',
    goldBright: '#fde68a',
    slate: '#94a3b8',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 1.010,
      text: '以 $1$ 亿元 510880 现货为基准，系统在每日 $14:57$ 尾盘集合竞价开始时都会求解 $4$ 个连续决策变量 $(x_t, x_{t+1})$，它们分别覆盖前后两段 $5$ 日规划期的股指期货与认沽期权仓位，并串联起完整的 $10$ 日组合收益 $W_{10}^{(s)}$。在当日 $14:57\\text{–}15:00$ 尾盘窗口，系统仅实际执行当期最优解 $x_t^*$（近似假设竞价价格不变），次日则丢弃影子解并向右滚动 $1$ 个交易日重新求解。'
    }
  ];

  // Deterministic 30-bar TradingView OHLC path (15 solid bars for [t, t+5], 15 translucent bars for [t+5, t+10])
  function localGenBrownianCandles(n, opts) {
    var count = Math.max(1, Math.round(n || 15));
    var o = opts || {};
    var startP = (typeof o.start === 'number' && o.start > 0) ? o.start : 100.0;
    var vol = (typeof o.vol === 'number' && o.vol > 0) ? o.vol : 0.011;
    var seed = (typeof o.seed === 'number' ? o.seed : 20260701) >>> 0;
    function rnd() {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function randn() {
      var u1 = Math.max(1e-9, rnd());
      var u2 = rnd();
      return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    }
    var shockMap = {};
    var shockCount = 0;
    if (Array.isArray(o.shocks)) {
      for (var s = 0; s < o.shocks.length; s++) {
        var sk = o.shocks[s];
        if (sk && typeof sk.idx === 'number' && sk.idx >= 0 && sk.idx < count) {
          shockMap[sk.idx] = Math.log(Math.max(0.05, 1 + (sk.ret || 0)));
          shockCount++;
        }
      }
    }
    var rets = [];
    var sumLog = 0;
    for (var i = 0; i < count; i++) {
      var r = (shockMap[i] !== undefined) ? shockMap[i] : (randn() * vol - 0.5 * vol * vol);
      rets.push(r);
      sumLog += r;
    }
    var hasEnd = (typeof o.end === 'number' && o.end > 0);
    if (hasEnd && count > shockCount) {
      var targetLog = Math.log(o.end / startP);
      var driftAdj = (targetLog - sumLog) / (count - shockCount);
      for (i = 0; i < count; i++) {
        if (shockMap[i] === undefined) rets[i] += driftAdj;
      }
    }
    var out = [];
    var prevClose = startP;
    for (i = 0; i < count; i++) {
      var gap = randn() * vol * 0.15;
      var openP = prevClose * Math.exp(gap);
      var closeP = (i === count - 1 && hasEnd) ? o.end : prevClose * Math.exp(rets[i]);
      var hiEx = Math.abs(randn()) * vol * 0.55 + vol * 0.12;
      var loEx = Math.abs(randn()) * vol * 0.55 + vol * 0.12;
      out.push({
        o: openP,
        h: Math.max(openP, closeP) * Math.exp(hiEx),
        l: Math.min(openP, closeP) * Math.exp(-loEx),
        c: closeP
      });
      prevClose = closeP;
    }
    return out;
  }

  var _genCandles = (typeof root.genBrownianCandles === 'function') ? root.genBrownianCandles : localGenBrownianCandles;
  var CANDLES_P1 = _genCandles(15, {
    start: 100.0,
    end: 96.6,
    vol: 0.011,
    seed: 20260701,
    shocks: [
      { idx: 1, ret: -0.008 },
      { idx: 4, ret: 0.009 },
      { idx: 7, ret: -0.016 },
      { idx: 9, ret: -0.012 },
      { idx: 11, ret: 0.011 },
      { idx: 13, ret: -0.009 }
    ]
  });
  var CANDLES_P2 = _genCandles(15, {
    start: CANDLES_P1[CANDLES_P1.length - 1].c,
    end: 99.4,
    vol: 0.010,
    seed: 20260702,
    shocks: [
      { idx: 1, ret: -0.007 },
      { idx: 4, ret: 0.012 },
      { idx: 7, ret: -0.008 },
      { idx: 10, ret: 0.014 },
      { idx: 13, ret: 0.010 }
    ]
  });
  var CANDLES_MIN_P = Infinity;
  var CANDLES_MAX_P = -Infinity;
  for (var _ci = 0; _ci < CANDLES_P1.length; _ci++) {
    if (CANDLES_P1[_ci].l < CANDLES_MIN_P) CANDLES_MIN_P = CANDLES_P1[_ci].l;
    if (CANDLES_P1[_ci].h > CANDLES_MAX_P) CANDLES_MAX_P = CANDLES_P1[_ci].h;
  }
  for (var _cj = 0; _cj < CANDLES_P2.length; _cj++) {
    if (CANDLES_P2[_cj].l < CANDLES_MIN_P) CANDLES_MIN_P = CANDLES_P2[_cj].l;
    if (CANDLES_P2[_cj].h > CANDLES_MAX_P) CANDLES_MAX_P = CANDLES_P2[_cj].h;
  }
  var _padP = (CANDLES_MAX_P - CANDLES_MIN_P) * 0.08 || 0.25;
  CANDLES_MIN_P -= _padP;
  CANDLES_MAX_P += _padP;

  // ---------------------------------------------------------------------------
  // Pure Math & Drawing Helpers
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

  function drawArrowHead(ctx, tipX, tipY, ang, headLen, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - headLen * Math.cos(ang - 0.44), tipY - headLen * Math.sin(ang - 0.44));
    ctx.lineTo(tipX - headLen * Math.cos(ang + 0.44), tipY - headLen * Math.sin(ang + 0.44));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCurlyBraceDown(ctx, x0, x1, yTop, depth, color, lw) {
    var mid = (x0 + x1) * 0.5;
    var r = Math.min(12, (x1 - x0) * 0.08);
    var yMid = yTop + depth * 0.52;
    var yTip = yTop + depth;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, yTop);
    ctx.quadraticCurveTo(x0, yMid, x0 + r, yMid);
    ctx.lineTo(mid - r, yMid);
    ctx.quadraticCurveTo(mid, yMid, mid, yTip);
    ctx.quadraticCurveTo(mid, yMid, mid + r, yMid);
    ctx.lineTo(x1 - r, yMid);
    ctx.quadraticCurveTo(x1, yMid, x1, yTop);
    ctx.stroke();
    ctx.restore();
  }

  function drawBracketTop(ctx, x0, x1, yBase, tickH, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, yBase + tickH);
    ctx.lineTo(x0, yBase);
    ctx.lineTo(x1, yBase);
    ctx.lineTo(x1, yBase + tickH);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec32-00-decision-horizon'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark canvas background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync documentary subtitle bar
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

        // Uniform 780 x 440 world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Clean non-overlapping Act envelopes (zero ghosting across Acts; brisk Act 2 entry so p=0.35 is fully lit)
        var act1A = easeOutCubic(seg(p, 0.00, 0.025)) * (1 - easeOutCubic(seg(p, 0.315, 0.334)));
        var act2A = easeOutCubic(seg(p, 0.334, 0.348)) * (1 - easeOutCubic(seg(p, 0.638, 0.658)));
        var act3A = easeOutCubic(seg(p, 0.662, 0.692));

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): 4 CORE DECISION VARIABLES ON 1 亿元 SPOT BASE
        // =====================================================================
        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var spotGrow = easeOutCubic(seg(p, 0.01, 0.075));
          var rulerGrow = easeOutCubic(seg(p, 0.04, 0.105));
          var p1Grow = easeOutCubic(seg(p, 0.08, 0.165));
          var p2Grow = easeOutCubic(seg(p, 0.165, 0.245));
          var p1LblIn = easeOutCubic(seg(p, 0.11, 0.17));
          var p2LblIn = easeOutCubic(seg(p, 0.195, 0.255));
          var noteIn = easeOutCubic(seg(p, 0.055, 0.11));

          // --- Left: 1 亿元 Spot Column (x = 92..154, base y = 336, height 200 px) ---
          var spotX = 92;
          var spotW = 62;
          var spotBaseY = 336;
          var spotFullH = 200;
          var spotH = spotFullH * spotGrow;

          // Subtle baseline & scale ticks on left of spot column
          ctx.strokeStyle = 'rgba(148,163,184,0.34)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(74, spotBaseY);
          ctx.lineTo(176, spotBaseY);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(148,163,184,0.22)';
          ctx.beginPath();
          ctx.moveTo(84, spotBaseY - 100);
          ctx.lineTo(90, spotBaseY - 100);
          ctx.moveTo(84, spotBaseY - 200);
          ctx.lineTo(90, spotBaseY - 200);
          ctx.stroke();

          root.drawMath(ctx, '$0$', 76, spotBaseY, {
            size: 10, color: C.muted, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$0.5$亿', 78, spotBaseY - 100, {
            size: 10, color: C.muted, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$1.0$亿', 78, spotBaseY - 200, {
            size: 10, color: C.cyanBright, align: 'right', baseline: 'middle'
          });

          // CYAN spot column fill
          if (spotH > 1) {
            var spotGrad = ctx.createLinearGradient(0, spotBaseY - spotH, 0, spotBaseY);
            spotGrad.addColorStop(0, 'rgba(34,211,238,0.34)');
            spotGrad.addColorStop(1, 'rgba(34,211,238,0.08)');
            ctx.fillStyle = spotGrad;
            ctx.fillRect(spotX, spotBaseY - spotH, spotW, spotH);

            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(spotX, spotBaseY - spotH, spotW, spotH);

            // Bright top cap
            ctx.strokeStyle = C.cyanBright;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(spotX, spotBaseY - spotH);
            ctx.lineTo(spotX + spotW, spotBaseY - spotH);
            ctx.stroke();
          }

          root.drawMath(ctx, '510880 底仓', 123, 92, {
            size: 13, color: C.cyanBright, align: 'center'
          });
          root.drawMath(ctx, '$1.00$ 亿元（基准 $1$）', 123, 114, {
            size: 11.5, color: C.text, align: 'center'
          });

          if (p2LblIn > 0.01) {
            ctx.save();
            ctx.globalAlpha *= p2LblIn;
            root.drawMath(ctx, '共 $4$ 个连续变量', 123, 376, {
              size: 12, color: C.goldBright, align: 'center'
            });
            ctx.restore();
          }

          // Subtle vertical separator between spot column and right 10-day horizon
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(222, 62);
          ctx.lineTo(222, 392);
          ctx.stroke();

          // --- Right Top: 10-Day Horizon Ruler (t -> t+5 -> t+10) ---
          var rLeft = 276;
          var rMid = 506;
          var rRight = 736;
          var rY = 100;
          var dayPx = (rRight - rLeft) / 10; // 46 px / trading day

          if (noteIn > 0.01) {
            ctx.save();
            ctx.globalAlpha *= noteIn;
            root.drawMath(ctx, '下标 $t,\\,t+1$ = 两段 $5$ 日规划期（非今天 / 明天）', rMid, 38, {
              size: 12.2, color: C.goldBright, align: 'center'
            });
            ctx.restore();
          }

          // Ruler baseline & ticks
          var rEndCur = lerp(rLeft, rRight, rulerGrow);
          ctx.strokeStyle = 'rgba(148,163,184,0.52)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(rLeft, rY);
          ctx.lineTo(rEndCur, rY);
          ctx.stroke();

          if (rulerGrow > 0.92) {
            drawArrowHead(ctx, rRight + 4, rY, 0, 6, 'rgba(148,163,184,0.65)');
          }

          for (var d = 0; d <= 10; d++) {
            var dx = rLeft + d * dayPx;
            if (dx > rEndCur + 2) break;
            var isMajor = (d === 0 || d === 5 || d === 10);
            ctx.strokeStyle = isMajor ? C.text : 'rgba(148,163,184,0.38)';
            ctx.lineWidth = isMajor ? 1.6 : 1.0;
            ctx.beginPath();
            ctx.moveTo(dx, rY - (isMajor ? 6 : 3.5));
            ctx.lineTo(dx, rY + (isMajor ? 6 : 3.5));
            ctx.stroke();

            if (isMajor) {
              var mLbl = d === 0 ? '$t$' : (d === 5 ? '$t+5$' : '$t+10$');
              root.drawMath(ctx, mLbl, dx, rY + 20, {
                size: 11.8, color: C.text, align: 'center'
              });
            } else {
              root.drawMath(ctx, String(d), dx, rY + 18, {
                size: 9.5, color: C.muted, align: 'center'
              });
            }
          }

          // Period 1 & Period 2 brackets above ruler
          if (p1Grow > 0.05) {
            ctx.save();
            ctx.globalAlpha *= p1Grow;
            drawBracketTop(ctx, rLeft + 2, rMid - 4, 82, 7, C.emerald, 1.3);
            root.drawMath(ctx, '第 $1$ 期 $[t,\\,t+5]$ · 当期实盘', (rLeft + rMid) * 0.5, 70, {
              size: 11.8, color: C.emeraldBright, align: 'center'
            });
            ctx.restore();
          }

          if (p2Grow > 0.05) {
            ctx.save();
            ctx.globalAlpha *= p2Grow;
            setDashSafe(ctx, [4, 3]);
            drawBracketTop(ctx, rMid + 4, rRight - 2, 82, 7, C.cyan, 1.3);
            setDashSafe(ctx, []);
            root.drawMath(ctx, '第 $2$ 期 $[t+5,\\,t+10]$ · 影子规划', (rMid + rRight) * 0.5, 70, {
              size: 11.8, color: C.cyanBright, align: 'center'
            });
            ctx.restore();
          }

          // Vertical dashed divider at t+5 (x = 506)
          ctx.save();
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(148,163,184,0.24)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(rMid, 134);
          ctx.lineTo(rMid, 396);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          // --- Right Lower: Zero-Position Axis + 4 Decision Variable Bars ---
          var zY = 266;
          var posScale = 190; // 1.0 -> 190 px

          ctx.strokeStyle = 'rgba(148,163,184,0.38)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(rLeft - 8, zY);
          ctx.lineTo(rRight + 4, zY);
          ctx.stroke();

          root.drawMath(ctx, '$0$', rLeft - 14, zY, {
            size: 10.5, color: C.muted, align: 'right', baseline: 'middle'
          });

          // Period 1 SOLID bars: x_{t,put} = +0.30 (EMERALD up), x_{t,fut} = -0.40 (CRIMSON down)
          if (p1Grow > 0.01) {
            var p1PutH = 0.30 * posScale * p1Grow; // 57 px
            var p1FutH = 0.40 * posScale * p1Grow; // 76 px

            // Solid EMERALD put bar
            ctx.fillStyle = 'rgba(52,211,153,0.32)';
            ctx.fillRect(310, zY - p1PutH, 66, p1PutH);
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(310, zY - p1PutH, 66, p1PutH);

            // Solid CRIMSON futures bar
            ctx.fillStyle = 'rgba(239,83,80,0.32)';
            ctx.fillRect(404, zY, 66, p1FutH);
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(404, zY, 66, p1FutH);

            if (p1LblIn > 0.01) {
              ctx.save();
              ctx.globalAlpha *= p1LblIn;
              root.drawMath(ctx, '$x_{t,\\text{put}} = +0.30$', 343, zY - 57 - 16, {
                size: 12, color: C.emeraldBright, align: 'center'
              });
              root.drawMath(ctx, '买认沽 $+3,000$万', 343, zY - 57 - 36, {
                size: 10.8, color: C.text, align: 'center'
              });

              root.drawMath(ctx, '$x_{t,\\text{fut}} = -0.40$', 437, zY + 76 + 18, {
                size: 12, color: C.crimsonBright, align: 'center'
              });
              root.drawMath(ctx, '空期货 $-4,000$万', 437, zY + 76 + 38, {
                size: 10.8, color: C.text, align: 'center'
              });
              ctx.restore();
            }
          }

          // Period 2 DASHED shadow bars: x_{t+1,put} = +0.18, x_{t+1,fut} = -0.24
          if (p2Grow > 0.01) {
            var p2PutH = 0.18 * posScale * p2Grow; // 34.2 px
            var p2FutH = 0.24 * posScale * p2Grow; // 45.6 px

            ctx.save();
            setDashSafe(ctx, [5, 3.5]);

            ctx.fillStyle = 'rgba(52,211,153,0.14)';
            ctx.fillRect(540, zY - p2PutH, 66, p2PutH);
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(540, zY - p2PutH, 66, p2PutH);

            ctx.fillStyle = 'rgba(239,83,80,0.14)';
            ctx.fillRect(634, zY, 66, p2FutH);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(634, zY, 66, p2FutH);

            setDashSafe(ctx, []);
            ctx.restore();

            if (p2LblIn > 0.01) {
              ctx.save();
              ctx.globalAlpha *= p2LblIn;
              root.drawMath(ctx, '$x_{t+1,\\text{put}} = +0.18$', 573, zY - 34.2 - 16, {
                size: 11.8, color: C.emeraldBright, align: 'center'
              });
              root.drawMath(ctx, '预演 $+1,800$万', 573, zY - 34.2 - 36, {
                size: 10.8, color: C.slate, align: 'center'
              });

              root.drawMath(ctx, '$x_{t+1,\\text{fut}} = -0.24$', 667, zY + 45.6 + 18, {
                size: 11.8, color: C.crimsonBright, align: 'center'
              });
              root.drawMath(ctx, '预演 $-2,400$万', 667, zY + 45.6 + 38, {
                size: 10.8, color: C.slate, align: 'center'
              });
              ctx.restore();
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.66): TWO-SEGMENT 5d + 5d CANDLESTICK PAIRING
        // =====================================================================
        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var cLeft = 78;
          var cMid = 390;
          var cRight = 702;
          var cTop = 76;
          var cBot = 178;

          // Price mapping: [95.0, 101.0] -> [cBot, cTop]
          function priceToY(pr) {
            return cBot - ((pr - 95.0) / 6.0) * (cBot - cTop);
          }

          // Subtle shaded period backdrops behind candles (fast reveal so Beat 3 at p=0.35 is richly populated)
          var seg1In = easeOutCubic(seg(p, 0.334, 0.346));
          var seg2In = easeOutCubic(seg(p, 0.337, 0.350));

          ctx.fillStyle = 'rgba(52,211,153,' + (0.045 * seg1In).toFixed(3) + ')';
          ctx.fillRect(cLeft, cTop - 4, cMid - cLeft, cBot - cTop + 10);

          ctx.fillStyle = 'rgba(34,211,238,' + (0.045 * seg2In).toFixed(3) + ')';
          ctx.fillRect(cMid, cTop - 4, cRight - cMid, cBot - cTop + 10);

          // Horizontal chart hairlines
          ctx.strokeStyle = 'rgba(148,163,184,0.12)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          for (var gl = 0; gl < 3; gl++) {
            var gy = lerp(cTop, cBot, gl / 2);
            ctx.moveTo(cLeft, gy);
            ctx.lineTo(cRight, gy);
          }
          ctx.stroke();

          // Vertical Day-5 split divider
          ctx.save();
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(247,183,49,0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cMid, cTop - 12);
          ctx.lineTo(cMid, cBot + 24);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          // Top segment brackets
          drawBracketTop(ctx, cLeft + 4, cMid - 4, 58, 6, C.emerald, 1.3);
          root.drawMath(ctx, '前 $5$ 天 $[t,\\,t+5]$', (cLeft + cMid) * 0.5, 46, {
            size: 12.2, color: C.emeraldBright, align: 'center'
          });

          if (seg2In > 0.05) {
            ctx.save();
            ctx.globalAlpha *= seg2In;
            setDashSafe(ctx, [4, 3]);
            drawBracketTop(ctx, cMid + 4, cRight - 4, 58, 6, C.cyan, 1.3);
            setDashSafe(ctx, []);
            root.drawMath(ctx, '后 $5$ 天 $[t+5,\\,t+10]$', (cMid + cRight) * 0.5, 46, {
              size: 12.2, color: C.cyanBright, align: 'center'
            });
            ctx.restore();
          }

          // 30 authentic TradingView candles (15 solid for [t, t+5] + 15 translucent for [t+5, t+10])
          var p1Wipe = easeOutCubic(seg(p, 0.334, 0.348));
          var p2Wipe = easeOutCubic(seg(p, 0.339, 0.354));
          if (typeof root.drawTVCandles === 'function') {
            if (p1Wipe > 0.01) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(cLeft, cTop - 4, (cMid - cLeft) * p1Wipe, cBot - cTop + 8);
              ctx.clip();
              root.drawTVCandles(ctx, CANDLES_P1, cLeft, cTop, cMid - cLeft, cBot - cTop, {
                minPrice: CANDLES_MIN_P,
                maxPrice: CANDLES_MAX_P,
                gridLines: 0,
                compactWhenSparse: false,
                alpha: seg1In
              });
              ctx.restore();
            }
            if (p2Wipe > 0.01) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(cMid, cTop - 4, (cRight - cMid) * p2Wipe, cBot - cTop + 8);
              ctx.clip();
              root.drawTVCandles(ctx, CANDLES_P2, cMid, cTop, cRight - cMid, cBot - cTop, {
                minPrice: CANDLES_MIN_P,
                maxPrice: CANDLES_MAX_P,
                gridLines: 0,
                compactWhenSparse: false,
                alpha: 0.62 * seg2In
              });
              ctx.restore();
            }
          }

          // Clean D1..D10 day ticks neatly spaced underneath across [cLeft, cRight]
          var dayPitch = (cRight - cLeft) / 10;
          for (var di = 0; di < 10; di++) {
            var isP2 = di >= 5;
            var dProg = easeOutCubic(seg(p, 0.334 + di * 0.0012, 0.340 + di * 0.0012));
            if (dProg <= 0.01) continue;
            var dx = cLeft + (di + 0.5) * dayPitch;
            ctx.save();
            ctx.globalAlpha *= dProg * (isP2 ? 0.72 : 1.0);
            root.drawMath(ctx, 'D' + (di + 1), dx, cBot + 16, {
              size: 9.8, color: isP2 ? C.cyan : C.slate, align: 'center'
            });
            ctx.restore();
          }

          // Pairing callouts directly beneath each 5-day candle window (visible right at Beat 3 p=0.35)
          var pair1A = easeOutCubic(seg(p, 0.337, 0.349));
          var pair2A = easeOutCubic(seg(p, 0.340, 0.352));

          if (pair1A > 0.01) {
            ctx.save();
            ctx.globalAlpha *= pair1A;
            root.drawMath(ctx, '情景 $(h_{1,t}^{(s)},\\,\\Sigma_{1,t,s})$ 配对 $x_t$', (cLeft + cMid) * 0.5, 222, {
              size: 12.2, color: C.emeraldBright, align: 'center'
            });
            ctx.restore();
          }

          if (pair2A > 0.01) {
            ctx.save();
            ctx.globalAlpha *= pair2A;
            root.drawMath(ctx, '情景 $(h_{2,t}^{(s)},\\,\\Sigma_{2,t,s})$ 配对 $x_{t+1}$', (cMid + cRight) * 0.5, 222, {
              size: 12.2, color: C.cyanBright, align: 'center'
            });
            ctx.restore();
          }

          // --- Bottom Zone: Connected Two-Segment Return Bar + GOLD Brace ---
          var barY = 270;
          var barH = 42;
          var bLeft = 98;
          var bMid = 390;
          var bRight = 682;

          var w1Grow = easeOutCubic(seg(p, 0.339, 0.356));
          var w2Grow = easeOutCubic(seg(p, 0.343, 0.362));
          var braceIn = easeOutCubic(seg(p, 0.495, 0.555));

          // Vertical connector arrows from candle pairing down to return bars
          if (w1Grow > 0.05) {
            ctx.save();
            ctx.globalAlpha *= w1Grow;
            ctx.strokeStyle = 'rgba(52,211,153,0.55)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(244, 234);
            ctx.lineTo(244, barY - 6);
            ctx.stroke();
            drawArrowHead(ctx, 244, barY - 3, Math.PI * 0.5, 5.5, C.emerald);

            // EMERALD Segment 1 bar
            var w1Cur = (bMid - bLeft) * w1Grow;
            ctx.fillStyle = 'rgba(52,211,153,0.20)';
            ctx.fillRect(bLeft, barY, w1Cur, barH);
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 1.7;
            ctx.strokeRect(bLeft, barY, w1Cur, barH);

            if (w1Grow > 0.72) {
              root.drawMath(
                ctx,
                '$W_1^{(s)}(x_t) = h_{1,t}^{(s)} + \\Sigma_{1,t,s}\\,x_t$',
                (bLeft + bMid) * 0.5, barY + barH * 0.5,
                { size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle' }
              );
            }
            ctx.restore();
          }

          if (w2Grow > 0.05) {
            ctx.save();
            ctx.globalAlpha *= w2Grow;
            ctx.strokeStyle = 'rgba(34,211,238,0.55)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(536, 234);
            ctx.lineTo(536, barY - 6);
            ctx.stroke();
            drawArrowHead(ctx, 536, barY - 3, Math.PI * 0.5, 5.5, C.cyan);

            // CYAN Segment 2 bar (dashed shadow outline)
            var w2Cur = (bRight - bMid) * w2Grow;
            ctx.fillStyle = 'rgba(34,211,238,0.16)';
            ctx.fillRect(bMid, barY, w2Cur, barH);
            setDashSafe(ctx, [5, 3.5]);
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 1.7;
            ctx.strokeRect(bMid, barY, w2Cur, barH);
            setDashSafe(ctx, []);

            if (w2Grow > 0.72) {
              root.drawMath(
                ctx,
                '$W_2^{(s)}(x_{t+1}) = h_{2,t}^{(s)} + \\Sigma_{2,t,s}\\,x_{t+1}$',
                (bMid + bRight) * 0.5, barY + barH * 0.5,
                { size: 11.8, color: C.cyanBright, align: 'center', baseline: 'middle' }
              );
            }

            // Plus sign neatly above junction
            root.drawMath(ctx, '$+$', bMid, barY - 12, {
              size: 14, color: C.goldBright, align: 'center'
            });
            ctx.restore();
          }

          // GOLD Brace uniting both 5-day segments into 10-day cumulative return
          if (braceIn > 0.01) {
            ctx.save();
            ctx.globalAlpha *= braceIn;
            var halfSpan = (bRight - bLeft) * 0.5 * braceIn;
            drawCurlyBraceDown(ctx, bMid - halfSpan, bMid + halfSpan, barY + barH + 8, 18, C.gold, 1.8);

            root.drawMath(
              ctx,
              '$W_{10}^{(s)}(x_t, x_{t+1}) = W_1^{(s)}(x_t) + W_2^{(s)}(x_{t+1})$',
              390, 366,
              { size: 14.5, color: C.goldBright, align: 'center', weight: 'bold' }
            );
            var oldFootFade = 1 - easeOutCubic(seg(p, 0.555, 0.578));
            var bridgeFade = easeOutCubic(seg(p, 0.575, 0.602));
            if (oldFootFade > 0.01) {
              ctx.save();
              ctx.globalAlpha *= oldFootFade;
              root.drawMath(
                ctx,
                '$4$ 个决策变量 $\\rightarrow$ 覆盖完整 $10$ 个交易日',
                390, 396,
                { size: 12.2, color: C.text, align: 'center' }
              );
              ctx.restore();
            }
            if (bridgeFade > 0.01) {
              ctx.save();
              ctx.globalAlpha *= bridgeFade;
              root.drawMath(
                ctx,
                '$W_1^{(s)},\\,W_{10}^{(s)} \\;\\Rightarrow\\; \\min\\,(0.25\\,\\text{CVaR}_{5\\text{d}} + 0.75\\,\\text{CVaR}_{10\\text{d}})$',
                390, 396,
                { size: 12.4, color: C.goldBright, align: 'center', weight: 'bold' }
              );
              ctx.restore();
            }

            // Subtle gold lock flash at brace tip
            var bFlash = seg(p, 0.575, 0.615);
            if (bFlash > 0.01 && bFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, bMid, barY + barH + 26, 26, bFlash, {
                color: C.gold, sparks: 8
              });
            }
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.66..1.00): DAILY SLIDING RECEDING-HORIZON CALENDAR
        // =====================================================================
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          var calLeft = 152;
          var calStep = 48.5; // 12 steps -> 152 + 12*48.5 = 734 <= 756
          var calTopY = 72;
          var calBotY = 324;

          root.drawMath(ctx, '交易日历', 136, 52, {
            size: 11.8, color: C.goldBright, align: 'right', baseline: 'middle'
          });

          // Horizontal calendar axis + 13 ticks (t .. t+12)
          ctx.strokeStyle = 'rgba(148,163,184,0.42)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(calLeft, calTopY);
          ctx.lineTo(calLeft + 12 * calStep + 10, calTopY);
          ctx.stroke();
          drawArrowHead(ctx, calLeft + 12 * calStep + 14, calTopY, 0, 5.5, 'rgba(148,163,184,0.55)');

          for (var k = 0; k <= 12; k++) {
            var kx = calLeft + k * calStep;
            var isKeyDay = (k <= 2 || k === 5 || k === 10 || k === 12);

            // Vertical calendar column hairline
            ctx.strokeStyle = 'rgba(148,163,184,0.09)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(kx, calTopY);
            ctx.lineTo(kx, calBotY);
            ctx.stroke();

            // Tick mark
            ctx.strokeStyle = isKeyDay ? C.text : 'rgba(148,163,184,0.40)';
            ctx.lineWidth = isKeyDay ? 1.4 : 1.0;
            ctx.beginPath();
            ctx.moveTo(kx, calTopY - 4);
            ctx.lineTo(kx, calTopY + 4);
            ctx.stroke();

            var tickStr = k === 0 ? '$t$' : ('$t+' + k + '$');
            root.drawMath(ctx, tickStr, kx, 52, {
              size: 10.2,
              color: (k <= 2) ? C.goldBright : C.slate,
              align: 'center',
              baseline: 'middle'
            });
          }

          // Progressive 3-Row Receding-Horizon Cascade
          var row1In = easeOutCubic(seg(p, 0.672, 0.728));
          var row1Dissolve = easeOutCubic(seg(p, 0.768, 0.805));
          var row2In = easeOutCubic(seg(p, 0.768, 0.822));
          var row2Dissolve = easeOutCubic(seg(p, 0.848, 0.885));
          var row3In = easeOutCubic(seg(p, 0.848, 0.902));
          var footIn = easeOutCubic(seg(p, 0.898, 0.942));

          var rows = [
            {
              dayOff: 0,
              y: 120,
              enter: row1In,
              dissolve: row1Dissolve,
              rowLbl: '第 $t$ 日 14:57',
              p1Lbl: '$x_t^*$（执行 ✓）',
              p2Lbl: '$x_{t+1}^*$（影子）',
              shiftFrom: -1
            },
            {
              dayOff: 1,
              y: 202,
              enter: row2In,
              dissolve: row2Dissolve,
              rowLbl: '第 $t+1$ 日 14:57',
              p1Lbl: '新第 $1$ 期（执行 ✓）',
              p2Lbl: '新影子 $[t+6,t+11]$',
              shiftFrom: 0
            },
            {
              dayOff: 2,
              y: 284,
              enter: row3In,
              dissolve: 0,
              rowLbl: '第 $t+2$ 日 14:57',
              p1Lbl: '新第 $1$ 期（执行 ✓）',
              p2Lbl: '新影子 $[t+7,t+12]$',
              shiftFrom: 1
            }
          ];

          var winW = 5 * calStep; // 242.5 px
          var rowH = 34;

          for (var ri = 0; ri < rows.length; ri++) {
            var rw = rows[ri];
            if (rw.enter <= 0.01) continue;

            var xStart = calLeft + rw.dayOff * calStep;
            var xMid = xStart + winW;
            var xEnd = xMid + winW;

            ctx.save();
            ctx.globalAlpha *= rw.enter;

            // "+1 day" golden shift arrow between consecutive rows
            if (rw.shiftFrom >= 0) {
              var prevX = calLeft + rw.shiftFrom * calStep;
              var midRowY = rw.y - 41;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(prevX + 2, midRowY);
              ctx.lineTo(xStart - 5, midRowY);
              ctx.stroke();
              drawArrowHead(ctx, xStart - 1, midRowY, 0, 5.5, C.gold);

              root.drawMath(ctx, '右移 $1$ 天', xStart + 6, midRowY, {
                size: 10.5, color: C.goldBright, align: 'left', baseline: 'middle'
              });
            }

            // Left row timestamp
            root.drawMath(ctx, rw.rowLbl, calLeft - 14, rw.y, {
              size: 11.5, color: C.text, align: 'right', baseline: 'middle'
            });

            // Period 1 SOLID Execution Bar (EMERALD)
            var p1CurW = winW * rw.enter;
            ctx.fillStyle = 'rgba(52,211,153,0.24)';
            ctx.fillRect(xStart, rw.y - rowH * 0.5, p1CurW, rowH);
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 1.9;
            ctx.strokeRect(xStart, rw.y - rowH * 0.5, p1CurW, rowH);

            // Highlighted first-day active slice on left edge
            ctx.fillStyle = 'rgba(52,211,153,0.42)';
            ctx.fillRect(xStart, rw.y - rowH * 0.5, Math.min(calStep, p1CurW), rowH);

            if (rw.enter > 0.65) {
              root.drawMath(ctx, rw.p1Lbl, xStart + winW * 0.5, rw.y, {
                size: 11.8, color: C.emeraldBright, align: 'center', baseline: 'middle', weight: 'bold'
              });
            }

            // Period 2 DASHED Shadow Bar (CYAN -> dissolves to MUTED when next day arrives)
            var p2Alpha = lerp(1.0, 0.34, rw.dissolve);
            ctx.save();
            ctx.globalAlpha *= p2Alpha;
            setDashSafe(ctx, [5, 3.5]);
            ctx.fillStyle = rw.dissolve > 0.4 ? 'rgba(100,116,139,0.10)' : 'rgba(34,211,238,0.14)';
            ctx.fillRect(xMid, rw.y - rowH * 0.5, p1CurW, rowH);
            ctx.strokeStyle = rw.dissolve > 0.4 ? C.muted : C.cyan;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(xMid, rw.y - rowH * 0.5, p1CurW, rowH);
            setDashSafe(ctx, []);

            // Subtle diagonal discard stroke on dissolved shadow
            if (rw.dissolve > 0.45) {
              ctx.strokeStyle = 'rgba(148,163,184,0.55)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(xMid + 14, rw.y + rowH * 0.32);
              ctx.lineTo(xEnd - 14, rw.y - rowH * 0.32);
              ctx.stroke();
            }
            ctx.restore();

            if (rw.enter > 0.65) {
              if (rw.dissolve > 0.45) {
                root.drawMath(ctx, '丢弃重算', xMid + winW * 0.5, rw.y, {
                  size: 11.2, color: C.slate, align: 'center', baseline: 'middle'
                });
              } else {
                root.drawMath(ctx, rw.p2Lbl, xMid + winW * 0.5, rw.y, {
                  size: 11.5, color: C.cyanBright, align: 'center', baseline: 'middle'
                });
              }
            }

            ctx.restore();
          }

          // Subtle impact flash on Row 3 sliding lock
          var r3Flash = seg(p, 0.895, 0.935);
          if (r3Flash > 0.01 && r3Flash < 0.99 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, calLeft + 2 * calStep, 284, 24, r3Flash, {
              color: C.emerald, sparks: 8
            });
          }

          // Crisp bottom summary line
          if (footIn > 0.01) {
            ctx.save();
            ctx.globalAlpha *= footIn;
            root.drawMath(
              ctx,
              '每天解两期（$10$ 日视野）$\\rightarrow$ 仅执行第 $1$ 期 $\\rightarrow$ 次日右移 $1$ 天重算',
              390, 366,
              { size: 13.5, color: C.goldBright, align: 'center', weight: 'bold' }
            );
            root.drawMath(
              ctx,
              '$5$ 日分期规划，按日滚动执行',
              390, 396,
              { size: 11.8, color: C.slate, align: 'center' }
            );
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
