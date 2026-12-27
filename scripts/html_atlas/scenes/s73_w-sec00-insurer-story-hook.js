/**
 * Scene 73 (#w-sec00-insurer-story-hook): 开场情景：中国人寿 1 亿元底仓、低利率息差与制度双锁
 * Series Opening Hook (Wave R24B, before s47) — 3-Act, 22.0s 3Blue1Brown Presentation Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：用中国人寿 1 亿元险资配置视角开场，直观呈现低利率时代 510880 高股息
 * +3.5% 长期息差窗口、2018 年 -23.63% 最大回撤冲击，以及 FVOCI 与 SFISF 双重制度锁仓，
 * 自然引出核心问题“不能卖现货，如何用衍生品护住这 1 亿元？”并顺滑衔接 s47。
 *
 * Act 1 (p = 0.00..0.32, 7.04s): 角色代入 — 中国人寿矢量徽标与 1 亿元长期配置资金光柱
 * Act 2 (p = 0.32..0.68, 7.92s): 低利率环境下的高股息套利息差 (2018->2026) 与 1 亿元流入 510880
 * Act 3 (p = 0.68..1.00, 7.04s): 2018 -23.63% 回撤冲击 + FVOCI / SFISF 制度双锁 -> 引出 s47
 *
 * Registers: window.SCENE_STUDIO['w-sec00-insurer-story-hook']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 22.0;

  var C = {
    bg: '#060910',
    axis: 'rgba(148,163,184,0.48)',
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
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SUBTITLES = [
    { p0: 0.000, p1: 0.165, text: '各位评委老师好！假设你现在是中国人寿的资产配置负责人，手里管着 1 亿元长期配置资金。' },
    { p0: 0.165, p1: 0.320, text: '这笔钱既要穿越周期稳健增值，又要扛住极端市场冲击——该投向哪里？' },
    { p0: 0.320, p1: 0.500, text: '2018 至 2026 年国债利率一路下探至 1.8% 左右，而上证红利 ETF（510880）股息率稳在 5.2%–6.0%。' },
    { p0: 0.500, p1: 0.680, text: '两者之间张开约 +3.5% 的长期息差窗口，1 亿元顺势配置进 510880 高股息底仓。' },
    { p0: 0.680, p1: 0.840, text: '但高股息股票也会深跌：2018 年单边熊市最大回撤高达 -23.63%，绝不能裸奔硬扛。' },
    { p0: 0.840, p1: 1.010, text: '更棘手的是 FVOCI 准则与 SFISF 互换便利双双把底仓锁死——不能卖现货，怎么用衍生品护住这 1 亿元？' }
  ];

  // Macro bond yield vs 510880 dividend yield (2018..2026)
  var RATE_YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
  var BOND_YIELD = [3.85, 3.20, 3.05, 2.95, 2.78, 2.62, 2.15, 1.88, 1.82];
  var DIV_YIELD  = [4.45, 4.70, 4.85, 5.15, 5.65, 5.85, 5.55, 5.42, 5.32];

  // Stylized 2018 drawdown path for 510880 reaching -23.63% max drawdown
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

  // Minimalist geometric China Life (中国人寿) emblem: interlocking emerald C-sphere & ivory inner ribbon
  function drawChinaLifeEmblem(ctx, cx, cy, r, reveal) {
    var f = clamp01(reveal);
    if (f <= 0.01) return;

    ctx.save();
    ctx.translate(cx, cy);
    var s = lerp(0.84, 1.0, f);
    ctx.scale(s, s);

    // Soft emerald aura behind emblem
    var aura = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.65);
    aura.addColorStop(0, 'rgba(16,185,129,' + (0.28 * f).toFixed(3) + ')');
    aura.addColorStop(0.6, 'rgba(16,185,129,' + (0.08 * f).toFixed(3) + ')');
    aura.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Outer emerald C-arc (open on right-lower side)
    ctx.strokeStyle = C.emeraldBright;
    ctx.lineWidth = r * 0.19;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, Math.PI * 0.22, Math.PI * 1.82 * f + Math.PI * 0.22 * (1 - f));
    ctx.stroke();

    // Inner interlocking ivory-silver C-ribbon + rising L core
    ctx.strokeStyle = C.ivory;
    ctx.lineWidth = r * 0.13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(r * 0.06, 0, r * 0.54, Math.PI * 0.34, Math.PI * 1.66 * f + Math.PI * 0.34 * (1 - f));
    ctx.stroke();

    // Central emerald-gold nucleus dot (life & capital core)
    if (f > 0.35) {
      var coreA = clamp01((f - 0.35) / 0.65);
      ctx.globalAlpha *= coreA;
      ctx.strokeStyle = C.emeraldGlow;
      ctx.lineWidth = r * 0.11;
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, -r * 0.24);
      ctx.lineTo(-r * 0.12, r * 0.18);
      ctx.lineTo(r * 0.26, r * 0.18);
      ctx.stroke();

      drawGlowDot(ctx, r * 0.42, -r * 0.32, r * 0.11, C.goldBright, 0.55);
    }

    ctx.restore();
  }

  // Pure vector geometric padlock icon (no boxes/cards)
  function drawPadlockGlyph(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(6,9,16,0.90)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shackle
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.18, r * 0.34, Math.PI, 0);
    ctx.stroke();

    // Body
    ctx.fillStyle = color;
    ctx.fillRect(cx - r * 0.44, cy - r * 0.14, r * 0.88, r * 0.62);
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
        // ACT 1 (p = 0.000..0.320): China Life Insurer Perspective + 100M Beam
        // =====================================================================
        if (p < 0.320) {
          var act1Out = 1 - easeInOutCubic(seg(p, 0.298, 0.319));
          var embReveal = easeOutCubic(seg(p, 0.006, 0.110));

          ctx.save();
          ctx.globalAlpha = act1Out;

          // Left-center: Minimalist China Life vector emblem
          drawChinaLifeEmblem(ctx, 232, 198, 56, embReveal);

          var embLblA = easeOutCubic(seg(p, 0.045, 0.115));
          drawM(ctx, '中国人寿 · 险资配置视角', 232, 294, {
            size: 15.2, color: C.emeraldBright, align: 'center', alpha: embLblA, weight: 'bold'
          });
          drawM(ctx, 'China Life · 穿越周期的长期负债资金', 232, 326, {
            size: 11.6, color: C.slate, align: 'center', alpha: embLblA
          });

          // Connecting flow arc from emblem to capital pillar
          var linkProg = easeInOutCubic(seg(p, 0.100, 0.165));
          if (linkProg > 0.01) {
            ctx.save();
            ctx.strokeStyle = 'rgba(247,183,49,0.45)';
            ctx.lineWidth = 1.6;
            setDashSafe(ctx, [5, 4]);
            ctx.beginPath();
            ctx.moveTo(308, 198);
            ctx.lineTo(lerp(308, 458, linkProg), 198);
            ctx.stroke();
            setDashSafe(ctx, []);
            if (linkProg > 0.85) {
              drawArrow(ctx, 444, 198, 466, 198, C.goldBright, 1.8, 6.5);
            }
            ctx.restore();
          }

          // Right-center: Luminous 100M RMB (1 亿元) long-term capital beam
          var beamProg = easeOutCubic(seg(p, 0.115, 0.235));
          if (beamProg > 0.01) {
            var colCx = 556;
            var colW = 86;
            var colBot = 324;
            var colFullH = 192;
            var colH = colFullH * beamProg;
            var colTop = colBot - colH;

            // Soft outer glow halo around capital beam
            var beamGlow = ctx.createRadialGradient(colCx, colTop + colH * 0.45, 12, colCx, colTop + colH * 0.45, 118);
            beamGlow.addColorStop(0, 'rgba(247,183,49,' + (0.20 * beamProg).toFixed(3) + ')');
            beamGlow.addColorStop(1, 'rgba(6,9,16,0)');
            ctx.fillStyle = beamGlow;
            ctx.fillRect(colCx - 120, colTop - 40, 240, colH + 80);

            // Beam body gradient (gold top -> emerald base)
            var bGrad = ctx.createLinearGradient(0, colTop, 0, colBot);
            bGrad.addColorStop(0, C.gold);
            bGrad.addColorStop(0.55, 'rgba(247,183,49,0.52)');
            bGrad.addColorStop(1, 'rgba(16,185,129,0.28)');
            ctx.fillStyle = bGrad;
            ctx.fillRect(colCx - colW * 0.5, colTop, colW, colH);

            // Crisp luminous top edge & baseline
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(colCx - colW * 0.5, colTop);
            ctx.lineTo(colCx + colW * 0.5, colTop);
            ctx.stroke();

            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(colCx - 66, colBot);
            ctx.lineTo(colCx + 66, colBot);
            ctx.stroke();

            // Subtle graduation ticks on right side of beam
            var ticks1 = [0.25, 0.50, 0.75, 1.00];
            ctx.strokeStyle = 'rgba(148,163,184,0.35)';
            ctx.lineWidth = 1.0;
            for (var ti = 0; ti < ticks1.length; ti++) {
              if (beamProg < ticks1[ti]) continue;
              var ty = colBot - colFullH * ticks1[ti];
              ctx.beginPath();
              ctx.moveTo(colCx + colW * 0.5 + 4, ty);
              ctx.lineTo(colCx + colW * 0.5 + 12, ty);
              ctx.stroke();
            }

            // Readouts above & below beam
            var capValA = easeOutCubic(seg(p, 0.175, 0.240));
            drawM(ctx, '$1$ 亿元', colCx, colTop - 28, {
              size: 22.0, color: C.goldBright, align: 'center', alpha: capValA, weight: 'bold'
            });
            drawM(ctx, '长期配置核心资金', colCx, colBot + 24, {
              size: 12.6, color: C.text, align: 'center', alpha: capValA
            });
            drawM(ctx, '目标：稳息差 · 控回撤 · 严风控', colCx, colBot + 48, {
              size: 11.4, color: C.muted, align: 'center', alpha: capValA
            });

            var capFlash = seg(p, 0.225, 0.265);
            if (capFlash > 0.01 && capFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, colCx, colTop, 36, capFlash, { color: C.gold, sparks: 10 });
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.320..0.680): Low-Rate Macro vs 510880 Dividend Spread
        // =====================================================================
        if (p >= 0.320 && p < 0.680) {
          var act2In = easeOutCubic(seg(p, 0.322, 0.348));
          var act2Out = 1 - easeInOutCubic(seg(p, 0.660, 0.679));
          var act2A = act2In * act2Out;

          ctx.save();
          ctx.globalAlpha = act2A;

          // Top banner
          drawM(ctx, '低利率时代的高股息套利息差（$2018 \\to 2026$）', 390, 32, {
            size: 13.6, color: C.text, align: 'center', weight: 'bold'
          });

          // Chart bounds: x in [82, 502], y in [80, 344] (yield 0%..7%)
          var cLeft = 82;
          var cRight = 502;
          var cTop = 80;
          var cBot = 344;
          var mapYrX = function (idx) {
            return lerp(cLeft, cRight, idx / (RATE_YEARS.length - 1));
          };
          var mapRateY = function (pct) {
            return lerp(cBot, cTop, pct / 7.0);
          };

          // Subtle horizontal grid + Y ticks (2%, 4%, 6%)
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1.0;
          var yTicks = [2, 4, 6];
          for (var yti = 0; yti < yTicks.length; yti++) {
            var yPos = mapRateY(yTicks[yti]);
            ctx.beginPath();
            ctx.moveTo(cLeft, yPos);
            ctx.lineTo(cRight, yPos);
            ctx.stroke();
            drawM(ctx, '$' + yTicks[yti] + '\\%$', cLeft - 10, yPos, {
              size: 11.0, color: C.muted, align: 'right'
            });
          }

          // Axes
          drawArrow(ctx, cLeft, cBot, cRight + 16, cBot, C.axis, 1.2, 6);
          drawArrow(ctx, cLeft, cBot, cLeft, cTop - 12, C.axis, 1.2, 6);

          // Year ticks (2018, 2020, 2022, 2024, 2026)
          var yrIndices = [0, 2, 4, 6, 8];
          for (var yi = 0; yi < yrIndices.length; yi++) {
            var idx = yrIndices[yi];
            var xPos = mapYrX(idx);
            drawM(ctx, String(RATE_YEARS[idx]), xPos, cBot + 16, {
              size: 10.8, color: C.muted, align: 'center'
            });
          }

          // Progressive curve drawing over 0.340..0.460
          var curveProg = easeInOutCubic(seg(p, 0.340, 0.460));
          var nPts = RATE_YEARS.length;
          var maxF = curveProg * (nPts - 1);

          function sampleArr(arr, fIdx) {
            var i0 = Math.floor(fIdx);
            var i1 = Math.min(arr.length - 1, i0 + 1);
            return lerp(arr[i0], arr[i1], fIdx - i0);
          }

          // Glowing +3.5% spread fill between the two curves (0.435..0.510)
          var spreadA = easeOutCubic(seg(p, 0.435, 0.505));
          if (spreadA > 0.01 && maxF > 0.1) {
            var sGrad = ctx.createLinearGradient(0, mapRateY(5.8), 0, mapRateY(1.8));
            sGrad.addColorStop(0, 'rgba(247,183,49,' + (0.24 * spreadA).toFixed(3) + ')');
            sGrad.addColorStop(1, 'rgba(16,185,129,' + (0.08 * spreadA).toFixed(3) + ')');
            ctx.fillStyle = sGrad;
            ctx.beginPath();
            var segs = 40;
            for (var si2 = 0; si2 <= segs; si2++) {
              var fi = (si2 / segs) * maxF;
              var px = mapYrX(fi);
              var py = mapRateY(sampleArr(DIV_YIELD, fi));
              if (si2 === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            for (var si3 = segs; si3 >= 0; si3--) {
              var fi2 = (si3 / segs) * maxF;
              ctx.lineTo(mapYrX(fi2), mapRateY(sampleArr(BOND_YIELD, fi2)));
            }
            ctx.closePath();
            ctx.fill();
          }

          // Draw downward slate-blue 10Y bond / policy rate curve
          if (maxF > 0.02) {
            ctx.strokeStyle = C.blue;
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            for (var bi2 = 0; bi2 <= 40; bi2++) {
              var fb = (bi2 / 40) * maxF;
              var bx = mapYrX(fb);
              var by = mapRateY(sampleArr(BOND_YIELD, fb));
              if (bi2 === 0) ctx.moveTo(bx, by);
              else ctx.lineTo(bx, by);
            }
            ctx.stroke();

            // Draw upper steady emerald-gold 510880 dividend yield curve
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            for (var di2 = 0; di2 <= 40; di2++) {
              var fd = (di2 / 40) * maxF;
              var dx = mapYrX(fd);
              var dy = mapRateY(sampleArr(DIV_YIELD, fd));
              if (di2 === 0) ctx.moveTo(dx, dy);
              else ctx.lineTo(dx, dy);
            }
            ctx.stroke();

            var endX = mapYrX(maxF);
            drawGlowDot(ctx, endX, mapRateY(sampleArr(BOND_YIELD, maxF)), 4.2, C.blueBright, 0.45);
            drawGlowDot(ctx, endX, mapRateY(sampleArr(DIV_YIELD, maxF)), 4.6, C.goldBright, 0.50);
          }

          // Curve identification labels cleanly above/below curves
          var lbl2A = easeOutCubic(seg(p, 0.390, 0.445));
          if (lbl2A > 0.01) {
            drawM(ctx, '上证红利 ETF 510880 股息率（$5.2\\%\\text{–}6.0\\%$）', 102, 102, {
              size: 11.8, color: C.goldBright, align: 'left', alpha: lbl2A, weight: 'bold', halo: true
            });
            drawM(ctx, '10 年期国债利率（降至 $1.8\\%\\text{–}2.2\\%$）', 112, 314, {
              size: 11.6, color: C.blueBright, align: 'left', alpha: lbl2A, halo: true
            });
          }

          // +3.5% spread double-arrow indicator at 2025 (idx = 7, x = 449.5)
          if (spreadA > 0.01) {
            var spX = mapYrX(7);
            var spTopY = mapRateY(DIV_YIELD[7]) + 6;
            var spBotY = mapRateY(BOND_YIELD[7]) - 6;
            ctx.save();
            ctx.globalAlpha *= spreadA;
            drawArrow(ctx, spX, (spTopY + spBotY) * 0.5, spX, spTopY, C.goldBright, 1.8, 6);
            drawArrow(ctx, spX, (spTopY + spBotY) * 0.5, spX, spBotY, C.emeraldBright, 1.8, 6);
            drawM(ctx, '$+3.5\\%$ 长期息差', spX - 14, (spTopY + spBotY) * 0.5, {
              size: 12.6, color: C.goldBright, align: 'right', weight: 'bold', halo: true
            });
            ctx.restore();
          }

          // Right allocation flow: 100M RMB flows smoothly into 510880 core position (0.505..0.660)
          var flowIn = easeOutCubic(seg(p, 0.505, 0.565));
          if (flowIn > 0.01) {
            ctx.save();
            ctx.globalAlpha *= flowIn;

            // Curved glowing stream arrow from spread window into 510880 pillar
            var streamEnd = lerp(516, 594, easeInOutCubic(seg(p, 0.510, 0.585)));
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(516, 206);
            ctx.lineTo(streamEnd, 206);
            ctx.stroke();
            if (streamEnd > 580) {
              drawArrow(ctx, 578, 206, 600, 206, C.goldBright, 2.0, 7);
            }

            // Flowing capital sparks along stream
            for (var ki = 0; ki < 3; ki++) {
              var kPhase = ((p * 8.5 + ki * 0.33) % 1.0);
              var kx = lerp(518, 594, kPhase);
              drawGlowDot(ctx, kx, 206, 3.0, C.goldBright, 0.60);
            }

            // 510880 core position column (x = 612..728, y = 148..324)
            var fillP = easeOutCubic(seg(p, 0.535, 0.625));
            var pCx = 670;
            var pW = 108;
            var pBot = 326;
            var pFullH = 166;
            var pH = pFullH * fillP;
            var pTop = pBot - pH;

            var pGrad = ctx.createLinearGradient(0, pTop, 0, pBot);
            pGrad.addColorStop(0, 'rgba(16,185,129,0.52)');
            pGrad.addColorStop(1, 'rgba(247,183,49,0.22)');
            ctx.fillStyle = pGrad;
            ctx.fillRect(pCx - pW * 0.5, pTop, pW, pH);

            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(pCx - pW * 0.5, pTop);
            ctx.lineTo(pCx + pW * 0.5, pTop);
            ctx.stroke();

            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(pCx - 62, pBot);
            ctx.lineTo(pCx + 62, pBot);
            ctx.stroke();

            drawM(ctx, '$1$ 亿元流入底仓', pCx, 128, {
              size: 12.6, color: C.goldBright, align: 'center', weight: 'bold'
            });
            drawM(ctx, '510880', pCx, 232, {
              size: 16.5, color: C.ivory, align: 'center', weight: 'bold'
            });
            drawM(ctx, '上证红利 ETF', pCx, 260, {
              size: 11.4, color: C.emeraldGlow, align: 'center'
            });
            drawM(ctx, '吃稳长期股息息差', pCx, pBot + 24, {
              size: 11.4, color: C.slate, align: 'center'
            });

            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.680..1.000): 2018 -23.63% Shock + FVOCI/SFISF Double Lock
        // =====================================================================
        if (p >= 0.680) {
          var act3In = easeOutCubic(seg(p, 0.682, 0.708));

          // Mild impact shake at -23.63% trough (p = 0.748..0.778)
          var shockFlash = seg(p, 0.748, 0.782);
          var shakeImp3 = (shockFlash > 0.01 && shockFlash < 0.99) ? Math.sin(shockFlash * Math.PI) : 0;
          var shakeObj3 = null;
          if (shakeImp3 > 0.01 && typeof root.applyImpactShake === 'function') {
            shakeObj3 = root.applyImpactShake(ctx, shakeImp3, t, { maxAmp: 1.6, freq: 40 });
          }

          ctx.save();
          ctx.globalAlpha = act3In;

          // Top banner
          drawM(ctx, '核心矛盾：高股息也会深跌，但制度把底仓彻底锁死', 390, 30, {
            size: 13.6, color: C.text, align: 'center', weight: 'bold'
          });

          // --- Left panel: 2018 -23.63% Max Drawdown Shock (x = 58..396, y = 92..308) ---
          var dLeft = 64;
          var dRight = 368;
          var dTop = 104;
          var dBot = 286;
          var ddProg = easeInOutCubic(seg(p, 0.692, 0.758));
          var ddMaxF = ddProg * (DD_2018.length - 1);

          // High-water-mark 0% baseline
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(148,163,184,0.40)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(dLeft, dTop);
          ctx.lineTo(dRight + 14, dTop);
          ctx.stroke();
          setDashSafe(ctx, []);
          drawM(ctx, '2018 年初净值 $1.00$', dLeft, dTop - 16, {
            size: 11.0, color: C.muted, align: 'left'
          });

          if (ddMaxF > 0.05) {
            var sampleDd = function (fIdx) {
              var i0 = Math.floor(fIdx);
              var i1 = Math.min(DD_2018.length - 1, i0 + 1);
              return lerp(DD_2018[i0], DD_2018[i1], fIdx - i0);
            };
            var mapDdX = function (fIdx) { return lerp(dLeft, dRight, fIdx / (DD_2018.length - 1)); };
            var mapDdY = function (dd) { return dTop + (-dd / 0.24) * (dBot - dTop); };

            // Crimson underwater drawdown shading
            var ddGrad = ctx.createLinearGradient(0, dTop, 0, dBot);
            ddGrad.addColorStop(0, 'rgba(239,83,80,0.06)');
            ddGrad.addColorStop(1, 'rgba(239,83,80,0.28)');
            ctx.fillStyle = ddGrad;
            ctx.beginPath();
            ctx.moveTo(dLeft, dTop);
            for (var k = 0; k <= 36; k++) {
              var fk = (k / 36) * ddMaxF;
              ctx.lineTo(mapDdX(fk), mapDdY(sampleDd(fk)));
            }
            ctx.lineTo(mapDdX(ddMaxF), dTop);
            ctx.closePath();
            ctx.fill();

            // Crimson drawdown curve
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 2.8;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            for (var k2 = 0; k2 <= 36; k2++) {
              var fk2 = (k2 / 36) * ddMaxF;
              var px = mapDdX(fk2);
              var py = mapDdY(sampleDd(fk2));
              if (k2 === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            var endDdX = mapDdX(ddMaxF);
            var endDdY = mapDdY(sampleDd(ddMaxF));
            drawGlowDot(ctx, endDdX, endDdY, 5.2, C.crimsonBright, 0.60);

            if (shockFlash > 0.01 && shockFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, endDdX, endDdY, 34, shockFlash, { color: C.crimson, sparks: 10 });
            }
          }

          var ddLblA = easeOutCubic(seg(p, 0.742, 0.778));
          if (ddLblA > 0.01) {
            drawM(ctx, '$-23.63\\%$', 218, 224, {
              size: 20.0, color: C.crimsonBright, align: 'center', alpha: ddLblA, weight: 'bold', halo: true
            });
            drawM(ctx, '2018 市场暴跌最大回撤', 218, 322, {
              size: 12.2, color: C.crimsonBright, align: 'center', alpha: ddLblA
            });
          }

          // --- Right panel: FVOCI + SFISF Institutional Double Lock (x = 456..748) ---
          var lock1T = easeOutCubic(seg(p, 0.772, 0.822));
          var lock2T = easeOutCubic(seg(p, 0.816, 0.866));
          var clampT = easeOutCubic(seg(p, 0.858, 0.896));

          // Lock ①: FVOCI New Accounting Standard (slides in smoothly from right)
          if (lock1T > 0.01) {
            var lx1 = lerp(524, 488, lock1T);
            ctx.save();
            ctx.globalAlpha *= lock1T;
            drawPadlockGlyph(ctx, lx1, 122, 16, C.gold);
            drawM(ctx, 'FVOCI 新会计准则', lx1 + 26, 112, {
              size: 13.4, color: C.goldBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '卖出价差不计入当期利润表', lx1 + 26, 136, {
              size: 11.4, color: C.slate, align: 'left'
            });
            ctx.restore();
          }

          // Lock ②: SFISF PBoC Swap Facility (slides in smoothly from right)
          if (lock2T > 0.01) {
            var lx2 = lerp(524, 488, lock2T);
            ctx.save();
            ctx.globalAlpha *= lock2T;
            drawPadlockGlyph(ctx, lx2, 294, 16, C.cyan);
            drawM(ctx, 'SFISF 央行互换便利', lx2 + 26, 284, {
              size: 13.4, color: C.cyanBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '质押现货底仓不得随意减持', lx2 + 26, 308, {
              size: 11.4, color: C.slate, align: 'left'
            });
            ctx.restore();
          }

          // Vertical clamp connectors + central "底仓不能卖！" seal
          if (clampT > 0.01) {
            ctx.save();
            ctx.globalAlpha *= clampT;

            // Vertical converging clamp arrows from Lock ① & Lock ② onto center
            drawArrow(ctx, 488, 144, 488, 186, C.goldBright, 1.8, 6);
            drawArrow(ctx, 488, 272, 488, 230, C.cyanBright, 1.8, 6);

            // Subtle horizontal crimson lock rail
            ctx.strokeStyle = 'rgba(239,83,80,0.50)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(466, 208);
            ctx.lineTo(724, 208);
            ctx.stroke();

            drawM(ctx, '$1$ 亿元 510880 底仓不能卖！', 596, 208, {
              size: 14.4, color: C.crimsonBright, align: 'center', weight: 'bold', halo: true
            });

            var lockFlash = seg(p, 0.870, 0.906);
            if (lockFlash > 0.01 && lockFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, 488, 208, 32, lockFlash, { color: C.gold, sparks: 10 });
            }
            ctx.restore();
          }

          // Closing question leading naturally into s47
          var hookA = easeOutCubic(seg(p, 0.905, 0.955));
          if (hookA > 0.01) {
            drawM(ctx, '不能卖现货，如何用衍生品护住这 $1$ 亿元？ $\\to$ 下一幕：制度双锁与对冲工具', 390, 386, {
              size: 12.6, color: C.goldBright, align: 'center', alpha: hookA, weight: 'bold'
            });
          }

          ctx.restore();
          if (shakeObj3) shakeObj3.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
