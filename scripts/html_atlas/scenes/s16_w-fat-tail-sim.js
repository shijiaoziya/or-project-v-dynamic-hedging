/**
 * Scene 16 (#w-fat-tail-sim): 正态分布与 Student-t(df=4) 尾部崩盘概率对比
 * Section 2.1.2 — 3-Act, 24.0s Textbook-Grade Animation
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Linear PDF view of N(0,1) vs t_4 on [-5.5, 5.5].
 * Act 2 (p = 0.340..0.680): Morph to left-tail log10 P(X < -z) view on [-5.6, -1.6].
 * Act 3 (p = 0.680..1.010): Reveal z = -3 (14.8x), -4 (254.6x), -5 (13,065.4x) markers & 267 vs 3.48M periods.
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
    up: '#ef5350',
    down: '#26a69a',
    cyan: '#38bdf8',
    ivory: '#f8fafc',
    muted: '#64748b',
    slate: '#94a3b8',
    text: '#e2e8f0',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.42)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在常规概率密度坐标下，标准正态分布 $\\mathcal{N}(0,1)$ 与自由度为 $4$ 的厚尾分布 $t_4$ 在中段高度十分接近，很容易让人误以为正态假设已经足够。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '把坐标轴切换到对数左尾概率视角后，正态曲线以二次指数速度急速下坠，而 $t_4$ 曲线则按幂律缓慢衰减，两条曲线在左侧拉开惊人的差距。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '在 $z=-3,-4,-5$ 处逐一对比，正态分布分别低估了 $14.8$ 倍、$254.6$ 倍与 $13{,}065.4$ 倍崩盘概率；因此情景模拟必须采用厚尾分布与真实历史残差。'
    }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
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

  function fillRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return { width: 60, height: 14 };
  }

  function drawPillBox(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
    var r = Math.min(7, w * 0.5, h * 0.5);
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
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function normPdf(x) {
    return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  }

  function normCdf(x) {
    var t = 1 / (1 + 0.2316419 * Math.abs(x));
    var d = 0.3989422804014327 * Math.exp(-0.5 * x * x);
    var p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x >= 0 ? 1 - p : p;
  }

  function t4Pdf(x) {
    return 0.375 * Math.pow(1 + (x * x) / 4, -2.5);
  }

  function t4Cdf(x) {
    var u = x / Math.sqrt(x * x + 4);
    return 0.5 + (3 * u - u * u * u) / 4;
  }

  root.SCENE_STUDIO['w-fat-tail-sim'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        fillRectSafe(ctx, 0, 0, w, h);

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

        var pDraw = easeOutCubic(seg(p, 0.02, 0.24));
        var pMorph = easeInOutCubic(seg(p, 0.35, 0.58));
        var pZ3 = easeOutCubic(seg(p, 0.68, 0.78));
        var pZ4 = easeOutCubic(seg(p, 0.76, 0.86));
        var pZ5 = easeOutCubic(seg(p, 0.84, 0.94));

        var padL = 78;
        var padR = 718;
        var padT = 36;
        var padB = 384;
        var pw = padR - padL;
        var ph = padB - padT;

        var xMin = lerp(-5.5, -5.6, pMorph);
        var xMax = lerp(5.5, -1.6, pMorph);

        function xOf(x) {
          return padL + ((x - xMin) / (xMax - xMin)) * pw;
        }

        var linMax = 0.45;
        var logFloor = -7.2;
        var logCeil = -0.3;

        function yLin(pdf) {
          return padB - clamp(pdf / linMax, 0, 1) * ph;
        }

        function yLog(prob) {
          var lg = Math.log10(Math.max(prob, 1e-9));
          return padB - clamp((lg - logFloor) / (logCeil - logFloor), 0, 1) * ph;
        }

        function yNorm(x) {
          return lerp(yLin(normPdf(x)), yLog(normCdf(x)), pMorph);
        }

        function yT4(x) {
          return lerp(yLin(t4Pdf(x)), yLog(t4Cdf(x)), pMorph);
        }

        // 1. Axes & Gridlines
        ctx.save();
        if (pMorph < 0.99) {
          ctx.save();
          ctx.globalAlpha = 1 - pMorph;
          [0.1, 0.2, 0.3, 0.4].forEach(function (lv) {
            var ly = yLin(lv);
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, ly);
            ctx.lineTo(padR, ly);
            ctx.stroke();
            drawTag(ctx, lv.toFixed(1), padL - 8, ly, { size: 9.5, color: C.muted, align: 'right' });
          });
          ctx.restore();
        }

        if (pMorph > 0.01) {
          ctx.save();
          ctx.globalAlpha = pMorph;
          [-1, -2, -3, -4, -5, -6, -7].forEach(function (ex) {
            var ly = yLog(Math.pow(10, ex));
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, ly);
            ctx.lineTo(padR, ly);
            ctx.stroke();
            drawMathSafe(ctx, '$10^{' + ex + '}$', padL - 8, ly, {
              size: 9.5, color: C.muted, align: 'right', baseline: 'middle'
            });
          });
          ctx.restore();
        }

        // X-axis ticks
        var xTicks = [-5, -4, -3, -2, 0, 2, 4];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var xv = xTicks[xi];
          if (xv < xMin - 0.1 || xv > xMax + 0.1) continue;
          var xx = xOf(xv);
          ctx.strokeStyle = C.grid;
          ctx.beginPath();
          ctx.moveTo(xx, padT);
          ctx.lineTo(xx, padB);
          ctx.stroke();
          drawMathSafe(ctx, '$' + xv + '\\sigma$', xx, padB + 16, {
            size: 10, color: xv <= -3 ? C.goldBright : C.muted, align: 'center', baseline: 'middle'
          });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, padB);
        ctx.lineTo(padR, padB);
        ctx.stroke();
        ctx.restore();

        // 2. Shaded Fat-Tail Gap between t_4 and N(0,1)
        var samples = 140;
        var maxIdx = Math.max(2, Math.floor(samples * pDraw));
        if (pMorph > 0.15) {
          ctx.save();
          ctx.globalAlpha = 0.24 * pMorph;
          ctx.fillStyle = C.up;
          ctx.beginPath();
          for (var si = 0; si <= maxIdx; si++) {
            var ux = lerp(xMin, xMax, si / samples);
            if (si === 0) ctx.moveTo(xOf(ux), yT4(ux));
            else ctx.lineTo(xOf(ux), yT4(ux));
          }
          for (var sj = maxIdx; sj >= 0; sj--) {
            var vx = lerp(xMin, xMax, sj / samples);
            ctx.lineTo(xOf(vx), yNorm(vx));
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // 3. Curves: N(0,1) (Cyan) & Student-t4 (Gold)
        ctx.save();
        ctx.strokeStyle = C.cyan;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (var ni = 0; ni <= maxIdx; ni++) {
          var nx = lerp(xMin, xMax, ni / samples);
          if (ni === 0) ctx.moveTo(xOf(nx), yNorm(nx));
          else ctx.lineTo(xOf(nx), yNorm(nx));
        }
        ctx.stroke();

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (var ti = 0; ti <= maxIdx; ti++) {
          var tx = lerp(xMin, xMax, ti / samples);
          if (ti === 0) ctx.moveTo(xOf(tx), yT4(tx));
          else ctx.lineTo(xOf(tx), yT4(tx));
        }
        ctx.stroke();
        ctx.restore();

        // 4. Act 3 Tail Multiplier Vertical Connectors at z = -3, -4, -5
        var markers = [
          { z: -3, prog: pZ3, mult: '14.8\\times', freq: '50 期 vs 741 期' },
          { z: -4, prog: pZ4, mult: '254.6\\times', freq: '124 期 vs 3.16 万期' },
          { z: -5, prog: pZ5, mult: '13{,}065.4\\times', freq: '267 期 vs 348 万期' }
        ];

        for (var mi = 0; mi < markers.length; mi++) {
          var mk = markers[mi];
          if (mk.prog <= 0.01) continue;
          var mx = xOf(mk.z);
          var yTop = yT4(mk.z);
          var yBot = yNorm(mk.z);
          var yCur = lerp(yTop, yBot, mk.prog);

          ctx.save();
          ctx.globalAlpha = mk.prog;
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(mx, yTop);
          ctx.lineTo(mx, yCur);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.fillStyle = C.gold;
          ctx.beginPath();
          ctx.arc(mx, yTop, 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = C.cyan;
          ctx.beginPath();
          ctx.arc(mx, yBot, 4.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // -----------------------------------------------------------------
        // OPAQUE PILLS DRAWN LAST
        // -----------------------------------------------------------------
        drawPillBox(ctx, 514, 36, 206, 52, 'rgba(148,163,184,0.42)', 1);
        drawMathSafe(ctx, '$t_4\\;(\\nu=4)$ 厚尾分布', 528, 52, { size: 11, color: C.goldBright, align: 'left' });
        drawMathSafe(ctx, '$\\mathcal{N}(0,1)$ 标准正态', 528, 72, { size: 11, color: C.cyan, align: 'left' });

        drawPillBox(ctx, 90, 36, 224, 28, pMorph > 0.5 ? 'rgba(239,83,80,0.55)' : 'rgba(148,163,184,0.40)', 1);
        drawMathSafe(ctx, pMorph > 0.5 ? '左尾对数概率 $\\log_{10} \\mathbb{P}(X < z)$' : '概率密度函数 $\\mathrm{PDF}(x)$', 202, 50, {
          size: 11, color: C.ivory, align: 'center', baseline: 'middle'
        });

        for (var mj = 0; mj < markers.length; mj++) {
          var m2 = markers[mj];
          if (m2.prog <= 0.1) continue;
          var xM = xOf(m2.z);
          var yMid = (yT4(m2.z) + yNorm(m2.z)) * 0.5;
          var boxW = mj === 2 ? 142 : 122;
          var boxX = clamp(xM - boxW * 0.5, 84, 738 - boxW);
          var boxY = clamp(yMid - 20, 96, 332);
          drawPillBox(ctx, boxX, boxY, boxW, 40, 'rgba(239,83,80,0.68)', m2.prog);
          ctx.save();
          ctx.globalAlpha = m2.prog;
          drawMathSafe(ctx, '$' + m2.mult + '$', boxX + boxW * 0.5, boxY + 13, {
            size: 11.2, color: '#fda4af', align: 'center', baseline: 'middle'
          });
          drawTag(ctx, m2.freq, boxX + boxW * 0.5, boxY + 29, {
            size: 9.2, color: C.slate
          });
          ctx.restore();
        }

        ctx.restore();
      }
    });

    if (state) {
      var customBeats = SUBTITLES.map(function (s, idx) {
        return {
          idx: idx,
          p0: s.p0,
          p1: s.p1,
          t0: s.p0 * DURATION,
          t1: s.p1 * DURATION,
          text: s.text
        };
      });
      state.duration = DURATION;
      state.learningSubCues = customBeats;
      state.learningBeats = customBeats;
      state.subCues = customBeats;
      state.beats = customBeats;
      if (typeof state.setPresentationMode === 'function') {
        state.setPresentationMode(false);
      }
    }

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
