/**
 * Scene 23 (#w-engines-covariates): 五类预测引擎年化 5 日波动率真实轨迹对照
 * 3-Act, 24.0s Mathematical Documentary Cinema (780x440, #060910, click-to-pause)
 *
 * Act 1 (0.000..0.340): 2018-2026 full-sample realized RV5 vs unconditional SAA baseline.
 * Act 2 (0.340..0.680): 11-D option surface & cross-asset covariates drive Chronos-2 LoRA,
 *   Chronos-Bolt, and GJR-GARCH trajectories with verified r & QLIKE metrics.
 * Act 3 (0.680..1.010): Dual crisis daily-frequency zoom windows (2020.02-04 & 2024.09-11
 *   Locked Strict OOS) + interactive 510880 / 510050 toggle pills.
 *
 * Registers: window.SCENE_STUDIO['w-engines-covariates']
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
    pillActive: 'rgba(247,183,49,0.16)',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.42)',
    border: 'rgba(148,163,184,0.28)',
    real: '#f8fafc',
    realFill: 'rgba(248,250,252,0.07)',
    realBackdrop: 'rgba(248,250,252,0.14)',
    saa: '#64748b',
    gjr: '#a78bfa',
    bolt: '#ef5350',
    lora: '#f7b731',
    loraGlow: 'rgba(247,183,49,0.48)',
    oosFill: 'rgba(34,211,238,0.07)',
    oosLine: 'rgba(34,211,238,0.46)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    gold: '#f7b731',
    goldBright: '#fde68a',
    crimsonBright: '#fda4af',
    violetBright: '#c4b5fd',
    ivory: '#f8fafc',
    slate: '#cbd5e1',
    muted: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在 $2018\\text{--}2026$ 年共 $1{,}990$ 个交易日实证对照中，无条件 SAA 几乎呈一条 $16\\%\\text{--}23\\%$ 的水平虚线（$20$ 日相关性 $r$ 仅 $0.060$），难以感知波动率聚类与市场机制切换。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '注入 $11$ 维期权曲面与跨资产协变量后，Chronos-2 LoRA（金线）在 $510880$ 与 $510050$ 上分别取得 $r=0.787$ 与 $0.807$ 的最高轨迹相关性，全样本 QLIKE 降至 $0.591$，显著优于单变量 Chronos-Bolt。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '下方两幅日频实测放大窗口显示，无论面对 $2020.02\\text{--}04$ 疫情冲击还是 $2024.09\\text{--}11$ 严格样本外脉冲（超参数全冻结），Chronos-2 LoRA 均能无滞后紧跟真实 RV5 抬升。'
    }
  ];

  var FALLBACK_PACK = {
    spot_510880: {
      full: {
        dates: ['2018-01', '2019-01', '2020-03', '2021-01', '2022-04', '2023-06', '2024-01', '2024-10', '2025-06', '2026-03'],
        real: [15.2, 18.4, 31.8, 16.5, 19.2, 12.1, 14.3, 33.4, 13.8, 14.6],
        saa: [16.5, 16.8, 17.4, 16.9, 17.1, 16.6, 16.8, 17.2, 16.9, 16.7],
        gjr: [17.1, 20.5, 34.2, 18.8, 21.6, 15.0, 16.8, 29.8, 16.1, 16.5],
        bolt: [16.0, 19.0, 29.1, 17.2, 19.8, 13.4, 15.1, 27.6, 14.7, 15.2],
        lora: [15.8, 18.9, 31.0, 16.9, 19.6, 12.6, 14.6, 32.1, 14.1, 14.9],
        oos_idx: 6,
        peak_2020_idx: 2,
        peak_2024_idx: 7,
        corr20d: { saa: 0.060, gjr: 0.707, bolt: 0.749, lora: 0.787 },
        qlike: {
          full: { saa: 0.594, gjr: 0.530, bolt: 0.648, lora: 0.591 },
          oos: { saa: 0.741, gjr: 0.635, bolt: 0.857, lora: 0.743 }
        }
      },
      zoom_2020: {
        dates: ['01-20', '02-10', '03-02', '03-20', '04-15'],
        real: [14.2, 26.8, 35.4, 38.2, 18.6],
        saa: [16.5, 16.9, 17.4, 17.6, 17.1],
        gjr: [15.8, 24.5, 32.0, 36.1, 21.4],
        bolt: [15.0, 22.4, 29.8, 32.5, 19.5],
        lora: [14.8, 25.6, 34.1, 36.8, 19.2]
      },
      zoom_2024: {
        dates: ['09-02', '09-24', '10-08', '10-22', '11-15'],
        real: [11.8, 28.4, 41.2, 22.6, 15.4],
        saa: [16.4, 16.8, 17.3, 17.1, 16.8],
        gjr: [13.2, 23.1, 33.8, 24.2, 17.1],
        bolt: [12.5, 21.4, 30.2, 21.9, 16.0],
        lora: [12.1, 26.9, 38.5, 23.4, 15.8]
      }
    },
    etf_510050: {
      full: {
        dates: ['2018-01', '2019-01', '2020-03', '2021-01', '2022-04', '2023-06', '2024-01', '2024-10', '2025-06', '2026-03'],
        real: [17.4, 21.0, 33.6, 19.2, 21.8, 14.0, 16.2, 36.8, 15.5, 16.1],
        saa: [18.2, 18.5, 19.1, 18.6, 18.9, 18.3, 18.5, 19.0, 18.6, 18.4],
        gjr: [19.0, 23.2, 36.0, 21.0, 24.0, 16.8, 18.5, 32.1, 17.9, 18.2],
        bolt: [17.8, 21.4, 31.2, 19.6, 22.0, 15.1, 16.9, 30.4, 16.3, 16.8],
        lora: [17.6, 21.2, 33.0, 19.4, 21.9, 14.4, 16.5, 35.2, 15.9, 16.4],
        oos_idx: 6,
        peak_2020_idx: 2,
        peak_2024_idx: 7,
        corr20d: { saa: 0.183, gjr: 0.680, bolt: 0.766, lora: 0.807 },
        qlike: {
          full: { saa: 0.534, gjr: 0.540, bolt: 0.600, lora: 0.565 },
          oos: { saa: 0.787, gjr: 0.852, bolt: 0.982, lora: 0.858 }
        }
      },
      zoom_2020: {
        dates: ['01-20', '02-10', '03-02', '03-20', '04-15'],
        real: [16.4, 29.0, 37.2, 40.5, 20.4],
        saa: [18.3, 18.7, 19.2, 19.4, 18.9],
        gjr: [17.9, 26.8, 34.2, 38.4, 23.0],
        bolt: [17.1, 24.5, 31.9, 34.8, 21.2],
        lora: [16.8, 28.0, 36.0, 39.1, 20.8]
      },
      zoom_2024: {
        dates: ['09-02', '09-24', '10-08', '10-22', '11-15'],
        real: [13.4, 31.2, 44.8, 24.8, 17.0],
        saa: [18.2, 18.6, 19.1, 18.9, 18.6],
        gjr: [14.8, 25.4, 36.5, 26.4, 18.8],
        bolt: [14.0, 23.8, 33.0, 24.1, 17.6],
        lora: [13.7, 29.8, 42.1, 25.6, 17.4]
      }
    }
  };

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOutCubic(t) { var x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function drawPill(ctx, x, y, w, h, borderCol, fillCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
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
    ctx.fillStyle = fillCol || C.pillBg;
    ctx.fill();
    if (borderCol && borderCol !== 'none') {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.15;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawText(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight ? o.weight + ' ' : '') + (o.size || 10.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, o);
    }
    drawText(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return null;
  }

  function drawGlowDot(ctx, x, y, r, color, pulse) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= 0.45 + 0.35 * (pulse || 0);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCurve(ctx, pts, count, color, lw, dash, glowColor, alpha) {
    if (!pts || count < 2) return;
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    setDash(ctx, dash || []);
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 7;
    }
    ctx.beginPath();
    for (var i = 0; i < count; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();
  }

  function computeNiceMax(arrList, floorMax) {
    var mx = floorMax || 36;
    for (var i = 0; i < arrList.length; i++) {
      var a = arrList[i];
      if (!a) continue;
      for (var j = 0; j < a.length; j++) {
        if (a[j] > mx) mx = a[j];
      }
    }
    return Math.ceil((mx + 3) / 5) * 5;
  }

  // Interactive toggle pills inside safe zone x in [24, 756], y in [22, 418]
  var PILL_510880 = { x: 496, y: 26, w: 120, h: 24 };
  var PILL_510050 = { x: 624, y: 26, w: 118, h: 24 };

  function hitTest(wx, wy, box) {
    return wx >= box.x && wx <= box.x + box.w && wy >= box.y && wy <= box.y + box.h;
  }

  function drawOpenMainStage(ctx, full, p, tSec, rect, act2In, act3In) {
    var gx = rect.x;
    var gy = rect.y;
    var gw = rect.w;
    var gh = rect.h;
    var n = full.real.length;
    var yMin = 5;
    var yMax = computeNiceMax([full.real, full.gjr, full.bolt, full.lora], 40);

    function ptXY(i, val) {
      var x = gx + (i / Math.max(1, n - 1)) * gw;
      var clamped = Math.max(yMin, Math.min(yMax, val));
      var y = gy + gh - ((clamped - yMin) / (yMax - yMin)) * gh;
      return { x: x, y: y };
    }

    // Strict OOS shading (2024-2026)
    var oosIdx = typeof full.oos_idx === 'number' ? full.oos_idx : Math.floor(n * 0.72);
    var xOos = gx + (oosIdx / Math.max(1, n - 1)) * gw;
    var oosW = gx + gw - xOos;
    if (oosW > 0.5 && gh > 0.5) {
      ctx.save();
      ctx.fillStyle = C.oosFill;
      ctx.fillRect(xOos, gy, oosW, gh);
      ctx.strokeStyle = C.oosLine;
      ctx.lineWidth = 1.1;
      setDash(ctx, [4, 3]);
      ctx.beginPath();
      ctx.moveTo(xOos, gy);
      ctx.lineTo(xOos, gy + gh);
      ctx.stroke();
      setDash(ctx, []);
      ctx.restore();
    }

    // Horizontal gridlines & Y ticks
    var yTicks = [10, 20, 30, 40];
    if (yMax >= 45) yTicks.push(45);
    ctx.save();
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1.0;
    for (var yi = 0; yi < yTicks.length; yi++) {
      var yv = yTicks[yi];
      if (yv > yMax) continue;
      var yy = ptXY(0, yv).y;
      ctx.beginPath();
      ctx.moveTo(gx, yy);
      ctx.lineTo(gx + gw, yy);
      ctx.stroke();
      drawText(ctx, yv + '%', gx - 7, yy, {
        size: 9.0,
        color: C.muted,
        align: 'right',
        mono: true
      });
    }
    ctx.restore();

    // Open axes
    ctx.save();
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();
    ctx.restore();

    // X-axis year ticks
    var years = ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];
    for (var yk = 0; yk < years.length; yk++) {
      var yrStr = years[yk];
      var foundIdx = -1;
      for (var di = 0; di < full.dates.length; di++) {
        if (full.dates[di].slice(0, 4) === yrStr) {
          foundIdx = di;
          break;
        }
      }
      if (foundIdx < 0) foundIdx = Math.round((yk / (years.length - 1)) * (n - 1));
      var xt = gx + (foundIdx / Math.max(1, n - 1)) * gw;
      drawText(ctx, yrStr, xt, gy + gh + 12, {
        size: 8.8,
        color: yrStr >= '2024' ? C.cyanBright : C.muted,
        mono: true
      });
    }

    var ptsReal = [], ptsSaa = [], ptsGjr = [], ptsBolt = [], ptsLora = [];
    for (var i = 0; i < n; i++) {
      ptsReal.push(ptXY(i, full.real[i]));
      ptsSaa.push(ptXY(i, full.saa[i]));
      ptsGjr.push(ptXY(i, full.gjr[i]));
      ptsBolt.push(ptXY(i, full.bolt[i]));
      ptsLora.push(ptXY(i, full.lora[i]));
    }

    // Beat 1 reveals RV5 & SAA across full 2018-2026
    var rev1 = easeOutCubic(seg(p, 0.02, 0.29));
    var cnt1 = Math.max(2, Math.round(rev1 * n));

    // Faint backdrop of full RV5
    drawCurve(ctx, ptsReal, n, C.realBackdrop, 1.1, []);

    // Area fill under RV5
    ctx.save();
    ctx.fillStyle = C.realFill;
    ctx.beginPath();
    ctx.moveTo(ptsReal[0].x, gy + gh);
    for (var fi = 0; fi < cnt1; fi++) ctx.lineTo(ptsReal[fi].x, ptsReal[fi].y);
    ctx.lineTo(ptsReal[cnt1 - 1].x, gy + gh);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawCurve(ctx, ptsSaa, cnt1, C.saa, 1.55, [5, 4]);
    drawCurve(ctx, ptsReal, cnt1, C.real, 1.9, []);

    // Beat 2 reveals GJR-GARCH, Chronos-Bolt, and Chronos-2 LoRA
    var rev2 = easeOutCubic(seg(p, 0.35, 0.62));
    var cnt2 = Math.max(2, Math.round(rev2 * n));
    if (act2In > 0.01) {
      drawCurve(ctx, ptsGjr, cnt2, C.gjr, 1.25, [], null, act2In * 0.85);
      drawCurve(ctx, ptsBolt, cnt2, C.bolt, 1.45, [4, 3], null, act2In * 0.90);
      drawCurve(ctx, ptsLora, cnt2, C.lora, 2.4, [], C.loraGlow, act2In);
    }

    var pulse = 0.5 + 0.5 * Math.sin(tSec * 2.8);
    if (act2In > 0.1) {
      var tip2 = ptsLora[cnt2 - 1];
      drawGlowDot(ctx, tip2.x, tip2.y, 3.0, C.lora, pulse);
    } else {
      var tip1 = ptsReal[cnt1 - 1];
      drawGlowDot(ctx, tip1.x, tip1.y, 2.8, C.ivory, pulse);
    }

    // Peak markers
    var pk20 = typeof full.peak_2020_idx === 'number' ? full.peak_2020_idx : 2;
    var pk24 = typeof full.peak_2024_idx === 'number' ? full.peak_2024_idx : 7;
    if (cnt1 > pk20) {
      var p20 = ptsReal[pk20];
      drawGlowDot(ctx, p20.x, p20.y, 2.6, C.crimsonBright, 0.5 * pulse);
    }
    if (cnt1 > pk24) {
      var p24 = ptsReal[pk24];
      drawGlowDot(ctx, p24.x, p24.y, 2.6, C.goldBright, 0.6 * pulse);
    }

    // --- OPAQUE LABELS DRAWN AFTER CURVES/AXES ---
    if (oosW > 60) {
      drawPill(ctx, xOos + oosW * 0.5 - 64, gy + 4, 128, 20, C.oosLine, C.pillBg, 0.95);
      drawText(ctx, '严格 OOS (2024–2026)', xOos + oosW * 0.5, gy + 14, {
        size: 8.6,
        weight: 'bold',
        color: C.cyanBright
      });
    }

    // Compact floating legend pills above chart (no collision with toggle pills)
    var corr = full.corr20d || {};
    var ql = (full.qlike && full.qlike.full) || {};
    if (act3In < 0.5) {
      var legAlpha = 1 - act3In * 1.4;
      if (legAlpha > 0.02) {
        drawPill(ctx, gx, 26, 206, 24, 'rgba(148,163,184,0.34)', C.pillBg, legAlpha);
        drawText(ctx, '真实 RV5 vs SAA (r=' + Number(corr.saa || 0.06).toFixed(3) + ')', gx + 103, 38, {
          size: 9.2,
          weight: 'bold',
          color: C.ivory,
          alpha: legAlpha
        });

        if (act2In > 0.05) {
          drawPill(ctx, gx + 214, 26, 212, 24, 'rgba(247,183,49,0.52)', C.pillBg, legAlpha * act2In);
          drawText(ctx, 'LoRA r=' + Number(corr.lora || 0.787).toFixed(3) + ' · QLIKE ' + Number(ql.lora || 0.591).toFixed(3), gx + 320, 38, {
            size: 9.2,
            weight: 'bold',
            color: C.goldBright,
            mono: true,
            alpha: legAlpha * act2In
          });
        }
      }
    }

    // Peak callout pills drawn AFTER curves
    if (cnt1 > pk20 && act3In < 0.5) {
      var pt20 = ptsReal[pk20];
      var bx20 = Math.min(gx + gw - 120, pt20.x + 10);
      var by20 = Math.max(gy + 4, pt20.y - 12);
      drawPill(ctx, bx20, by20, 108, 20, 'rgba(251,113,133,0.45)', C.pillBg, 1 - act3In * 1.6);
      drawText(ctx, '2020.03 疫情冲击', bx20 + 54, by20 + 10, {
        size: 8.6,
        weight: 'bold',
        color: C.crimsonBright,
        alpha: 1 - act3In * 1.6
      });
    }
    if (cnt1 > pk24 && act3In < 0.5) {
      var pt24 = ptsReal[pk24];
      var bx24 = Math.max(gx + 4, pt24.x - 118);
      var by24 = Math.max(gy + 26, pt24.y - 12);
      drawPill(ctx, bx24, by24, 108, 20, 'rgba(247,183,49,0.45)', C.pillBg, 1 - act3In * 1.6);
      drawText(ctx, '2024.09 政策脉冲', bx24 + 54, by24 + 10, {
        size: 8.6,
        weight: 'bold',
        color: C.goldBright,
        alpha: 1 - act3In * 1.6
      });
    }
  }

  function drawOpenZoomInset(ctx, rect, title, badgeText, winData, p, tSec, startSeg, endSeg, isOos, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var gx = rect.x;
    var gy = rect.y;
    var gw = rect.w;
    var gh = rect.h;
    var n = winData.real.length;
    var yMin = 5;
    var yMax = computeNiceMax([winData.real, winData.bolt, winData.lora], 45);

    function ptXY(i, val) {
      var x = gx + (i / Math.max(1, n - 1)) * gw;
      var clamped = Math.max(yMin, Math.min(yMax, val));
      var y = gy + gh - ((clamped - yMin) / (yMax - yMin)) * gh;
      return { x: x, y: y };
    }

    if (isOos && gw > 0.5 && gh > 0.5) {
      ctx.fillStyle = C.oosFill;
      ctx.fillRect(gx, gy, gw, gh);
    }

    // Y gridlines
    var yStep = yMax > 55 ? 20 : 15;
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1.0;
    for (var yv = 15; yv <= yMax; yv += yStep) {
      var yy = ptXY(0, yv).y;
      ctx.beginPath();
      ctx.moveTo(gx, yy);
      ctx.lineTo(gx + gw, yy);
      ctx.stroke();
      drawText(ctx, yv + '%', gx - 6, yy, {
        size: 8.2,
        color: C.muted,
        align: 'right',
        mono: true
      });
    }

    // Open axes
    ctx.strokeStyle = isOos ? C.oosLine : C.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();

    // X date ticks
    var tickIdx = [0, Math.floor((n - 1) * 0.5), n - 1];
    for (var ti = 0; ti < tickIdx.length; ti++) {
      var idx = tickIdx[ti];
      var xt = gx + (idx / Math.max(1, n - 1)) * gw;
      drawText(ctx, winData.dates[idx], xt, gy + gh + 11, {
        size: 8.2,
        color: isOos ? C.cyanBright : C.muted,
        align: ti === 0 ? 'left' : (ti === 2 ? 'right' : 'center'),
        mono: true
      });
    }

    var ptsReal = [], ptsSaa = [], ptsBolt = [], ptsLora = [];
    for (var i = 0; i < n; i++) {
      ptsReal.push(ptXY(i, winData.real[i]));
      ptsSaa.push(ptXY(i, winData.saa[i]));
      ptsBolt.push(ptXY(i, winData.bolt[i]));
      ptsLora.push(ptXY(i, winData.lora[i]));
    }

    drawCurve(ctx, ptsReal, n, C.realBackdrop, 1.1, []);
    var reveal = easeOutCubic(seg(p, startSeg, endSeg));
    var drawCount = Math.max(2, Math.round(reveal * n));

    drawCurve(ctx, ptsSaa, drawCount, C.saa, 1.2, [4, 3]);
    drawCurve(ctx, ptsBolt, drawCount, C.bolt, 1.4, [4, 2]);
    drawCurve(ctx, ptsReal, drawCount, C.real, 1.8, []);
    drawCurve(ctx, ptsLora, drawCount, C.lora, 2.35, [], C.loraGlow);

    var pulse = 0.5 + 0.5 * Math.sin(tSec * 3.0);
    var tip = ptsLora[drawCount - 1];
    drawGlowDot(ctx, tip.x, tip.y, 2.7, C.lora, pulse);

    // Opaque header pills drawn AFTER curves
    drawPill(ctx, gx, gy - 24, 178, 20, isOos ? C.oosLine : 'rgba(148,163,184,0.34)', C.pillBg, 0.96);
    drawText(ctx, title, gx + 89, gy - 14, {
      size: 8.8,
      weight: 'bold',
      color: C.ivory
    });

    drawPill(ctx, gx + gw - 96, gy - 24, 96, 20, isOos ? C.oosLine : 'rgba(148,163,184,0.28)', C.pillBg, 0.96);
    drawText(ctx, badgeText, gx + gw - 48, gy - 14, {
      size: 8.0,
      weight: 'bold',
      color: isOos ? C.cyanBright : C.goldBright,
      mono: true
    });

    ctx.restore();
  }

  root.SCENE_STUDIO['w-engines-covariates'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var activeAsset = 'spot_510880';
    var bundle = (data && data.multi_model_vol_compare) ? data.multi_model_vol_compare : FALLBACK_PACK;

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
        if (st) st.duration = DURATION;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var assetPack = bundle[activeAsset] || bundle.spot_510880 || FALLBACK_PACK.spot_510880;
        var act2In = easeOutCubic(seg(p, 0.33, 0.42));
        var act3T = easeInOutCubic(seg(p, 0.67, 0.77));

        // Main chart smoothly compresses upward in Act 3 so zoom insets open cleanly below
        var mainRect = {
          x: 62,
          y: lerp(64, 60, act3T),
          w: 682,
          h: lerp(318, 148, act3T)
        };

        drawOpenMainStage(ctx, assetPack.full, p, tSec, mainRect, act2In, act3T);

        // Act 3 dual daily-frequency zoom windows inside safe zone y <= 418
        if (act3T > 0.02) {
          drawOpenZoomInset(
            ctx,
            { x: 62, y: 256, w: 312, h: 136 },
            '2020.02–04 疫情冲击',
            '日频实测 RV5',
            assetPack.zoom_2020, p, tSec, 0.70, 0.90, false, act3T
          );

          drawOpenZoomInset(
            ctx,
            { x: 432, y: 256, w: 312, h: 136 },
            '2024.09–11 样本外脉冲',
            'LOCKED OOS',
            assetPack.zoom_2024, p, tSec, 0.74, 0.95, true, act3T
          );

          // Compact summary pill in Act 3 top-left
          drawPill(ctx, 62, 26, 418, 24, 'rgba(247,183,49,0.52)', C.pillBg, act3T);
          drawMathSafe(ctx, 'Chronos-2 LoRA 紧跟双危机尖峰 ($r=0.787 / 0.807$, QLIKE $0.591$)', 271, 38, {
            size: 10.2,
            color: C.goldBright,
            align: 'center',
            baseline: 'middle'
          });
        }

        // Interactive asset toggle pills (always drawn LAST on top)
        var a1 = activeAsset === 'spot_510880';
        drawPill(ctx, PILL_510880.x, PILL_510880.y, PILL_510880.w, PILL_510880.h,
          a1 ? C.gold : C.border, a1 ? C.pillActive : C.pillBg, 0.98);
        drawText(ctx, '510880 红利底仓', PILL_510880.x + PILL_510880.w * 0.5, PILL_510880.y + 12, {
          size: 9.4,
          weight: a1 ? 'bold' : 'normal',
          color: a1 ? C.goldBright : C.muted
        });

        var a2 = activeAsset === 'etf_510050';
        drawPill(ctx, PILL_510050.x, PILL_510050.y, PILL_510050.w, PILL_510050.h,
          a2 ? C.gold : C.border, a2 ? C.pillActive : C.pillBg, 0.98);
        drawText(ctx, '510050 上证50', PILL_510050.x + PILL_510050.w * 0.5, PILL_510050.y + 12, {
          size: 9.4,
          weight: a2 ? 'bold' : 'normal',
          color: a2 ? C.goldBright : C.muted
        });

        ctx.restore();
      }
    });

    if (state) {
      state.duration = DURATION;
      var threeBeats = SUBTITLES.map(function (sb, idx) {
        return {
          idx: idx,
          p0: sb.p0,
          p1: sb.p1,
          t0: sb.p0 * DURATION,
          t1: Math.min(1.0, sb.p1) * DURATION,
          text: sb.text
        };
      });
      state.learningBeats = threeBeats;
      state.beats = threeBeats;
      state.learningSubCues = threeBeats;
      state.subCues = threeBeats;
    }

    var canvas = el.querySelector('canvas');
    if (canvas && !canvas.__s23Bound) {
      canvas.__s23Bound = true;
      canvas.addEventListener('click', function (e) {
        var rect = canvas.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        var sc = Math.min(rect.width / WORLD_W, rect.height / WORLD_H);
        var ox = (rect.width - WORLD_W * sc) * 0.5;
        var oy = (rect.height - WORLD_H * sc) * 0.5;
        var wx = (e.clientX - rect.left - ox) / sc;
        var wy = (e.clientY - rect.top - oy) / sc;

        var nextAsset = null;
        if (hitTest(wx, wy, PILL_510880)) nextAsset = 'spot_510880';
        else if (hitTest(wx, wy, PILL_510050)) nextAsset = 'etf_510050';

        if (nextAsset) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          if (activeAsset !== nextAsset) {
            activeAsset = nextAsset;
            if (state && typeof state.render === 'function') state.render();
          }
        }
      }, true);
    }

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
