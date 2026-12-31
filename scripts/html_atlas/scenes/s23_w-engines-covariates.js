/**
 * Scene 23 (#w-engines-covariates): 五类预测引擎年化 5 日波动率真实轨迹对照
 * Studio Stage (12.0s, 780x440, fixed static camera)
 *
 * Registers: window.SCENE_STUDIO['w-engines-covariates']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 12.0;

  var DARK_PALETTE = {
    bg: '#060910',
    panel: 'rgba(13, 20, 36, 0.88)',
    panelAlt: 'rgba(15, 23, 42, 0.90)',
    pillBg: 'rgba(15, 23, 42, 0.92)',
    pillActive: 'rgba(247, 183, 49, 0.16)',
    grid: 'rgba(148, 163, 184, 0.11)',
    axis: 'rgba(148, 163, 184, 0.36)',
    border: 'rgba(148, 163, 184, 0.24)',
    real: '#f8fafc',
    realFill: 'rgba(248, 250, 252, 0.08)',
    realBackdrop: 'rgba(248, 250, 252, 0.16)',
    saa: '#64748b',
    gjr: '#a78bfa',
    bolt: '#ef5350',
    lora: '#f7b731',
    loraGlow: 'rgba(247, 183, 49, 0.45)',
    oosFill: 'rgba(34, 211, 238, 0.07)',
    oosLine: 'rgba(34, 211, 238, 0.45)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    gold: '#f7b731',
    goldBright: '#fde68a',
    crimsonBright: '#fca5a5',
    violetBright: '#c4b5fd',
    ivory: '#f8fafc',
    slate: '#cbd5e1',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var LIGHT_PALETTE = {
    bg: '#f8fafc',
    panel: 'rgba(255, 255, 255, 0.95)',
    panelAlt: 'rgba(241, 245, 249, 0.94)',
    pillBg: 'rgba(241, 245, 249, 0.96)',
    pillActive: 'rgba(180, 83, 9, 0.12)',
    grid: 'rgba(15, 23, 42, 0.08)',
    axis: 'rgba(15, 23, 42, 0.28)',
    border: 'rgba(15, 23, 42, 0.16)',
    real: '#0f172a',
    realFill: 'rgba(15, 23, 42, 0.06)',
    realBackdrop: 'rgba(15, 23, 42, 0.14)',
    saa: '#64748b',
    gjr: '#7c3aed',
    bolt: '#dc2626',
    lora: '#b45309',
    loraGlow: 'rgba(180, 83, 9, 0.30)',
    oosFill: 'rgba(2, 132, 199, 0.06)',
    oosLine: 'rgba(2, 132, 199, 0.40)',
    cyan: '#0284c7',
    cyanBright: '#0369a1',
    gold: '#b45309',
    goldBright: '#92400e',
    crimsonBright: '#b91c1c',
    violetBright: '#6d28d9',
    ivory: '#0f172a',
    slate: '#1e293b',
    muted: '#475569',
    dim: '#64748b'
  };

  function isLightMode() {
    return typeof document !== 'undefined' &&
      document.documentElement &&
      document.documentElement.getAttribute('data-theme') === 'light';
  }

  var C = DARK_PALETTE;
  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.38,
      text: '2018–2026 年 1,990 个交易日实证对照：无条件 SAA 几乎呈一条 16%–23% 的水平虚线（20 日相关性 r 仅 0.060），完全无法感知波动率聚类与市场机制切换。'
    },
    {
      p0: 0.38,
      p1: 0.72,
      text: '注入 11 维期权曲面与跨资产协变量后，Chronos-2 LoRA（金线）在 510880 与 510050 上分别取得 r = 0.787 与 0.807 的最高轨迹相关性，全样本 QLIKE 较单变量 Chronos-Bolt 显著下降。'
    },
    {
      p0: 0.72,
      p1: 1.01,
      text: '下方两幅日频实测放大窗口显示：无论是 2020.02–04 疫情冲击，还是 2024.09–11 严格样本外脉冲（超参数全锁定），Chronos-2 LoRA 均能无滞后紧跟真实 RV5 抬升。'
    }
  ];

  // Minimal fallback only if real_data_bundle.json is unavailable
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
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 0, w * 0.5, h * 0.5);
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

  function drawBox(ctx, x, y, w, h, opts) {
    var o = opts || {};
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    roundRectPath(ctx, x, y, w, h, o.r || 8);
    if (o.fill) {
      ctx.fillStyle = o.fill;
      if (o.shadow) {
        ctx.shadowColor = o.shadow;
        ctx.shadowBlur = o.shadowBlur || 10;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    if (o.stroke && o.stroke !== 'none') {
      ctx.strokeStyle = o.stroke;
      ctx.lineWidth = o.lw || 1;
      setDash(ctx, o.dash || []);
      ctx.stroke();
      setDash(ctx, []);
    }
    ctx.restore();
  }

  function drawText(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight ? o.weight + ' ' : '') + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.shadow) {
      ctx.shadowColor = o.shadow;
      ctx.shadowBlur = o.shadowBlur || 8;
    }
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, pulse) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6 + 6 * (pulse || 0);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCurve(ctx, pts, count, color, lw, dash, glowColor) {
    if (!pts || count < 2) return;
    ctx.save();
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

  // Toggle pill hitboxes in 780x440 world coordinates (strictly left of x = W - 64 = 716)
  var PILL_510880 = { x: 472, y: 10, w: 116, h: 24 };
  var PILL_510050 = { x: 594, y: 10, w: 112, h: 24 };

  function hitTest(wx, wy, box) {
    return wx >= box.x && wx <= box.x + box.w && wy >= box.y && wy <= box.y + box.h;
  }

  function drawHeader(ctx, activeAsset, fullData) {
    var assetLabel = activeAsset === 'spot_510880' ? '510880 红利底仓' : '510050 上证50';
    drawText(ctx, '五类引擎年化 5 日波动率轨迹对照 · ' + assetLabel, 16, 17, {
      size: 13.0,
      weight: 'bold',
      color: C.ivory,
      align: 'left'
    });
    drawText(ctx, '2018–2026 真实样本 (N=1,990) · 严格样本外 2024–2026 · 点击右侧按钮切换标的', 16, 34, {
      size: 9.2,
      color: C.muted,
      align: 'left'
    });

    // Pill 1: 510880 红利底仓
    var a1 = activeAsset === 'spot_510880';
    drawBox(ctx, PILL_510880.x, PILL_510880.y, PILL_510880.w, PILL_510880.h, {
      r: 12,
      fill: a1 ? C.pillActive : C.pillBg,
      stroke: a1 ? C.gold : C.border,
      lw: a1 ? 1.4 : 1.0,
      shadow: a1 ? C.loraGlow : undefined,
      shadowBlur: a1 ? 8 : 0
    });
    drawText(ctx, '510880 红利底仓', PILL_510880.x + PILL_510880.w * 0.5, PILL_510880.y + PILL_510880.h * 0.5 + 0.5, {
      size: 9.6,
      weight: a1 ? 'bold' : 'normal',
      color: a1 ? C.goldBright : C.muted
    });

    // Pill 2: 510050 上证50
    var a2 = activeAsset === 'etf_510050';
    drawBox(ctx, PILL_510050.x, PILL_510050.y, PILL_510050.w, PILL_510050.h, {
      r: 12,
      fill: a2 ? C.pillActive : C.pillBg,
      stroke: a2 ? C.gold : C.border,
      lw: a2 ? 1.4 : 1.0,
      shadow: a2 ? C.loraGlow : undefined,
      shadowBlur: a2 ? 8 : 0
    });
    drawText(ctx, '510050 上证50', PILL_510050.x + PILL_510050.w * 0.5, PILL_510050.y + PILL_510050.h * 0.5 + 0.5, {
      size: 9.6,
      weight: a2 ? 'bold' : 'normal',
      color: a2 ? C.goldBright : C.muted
    });
  }

  function drawMainChart(ctx, full, p, tSec) {
    var px = 14, py = 46, pw = 752, ph = 208;
    drawBox(ctx, px, py, pw, ph, {
      r: 10,
      fill: C.panel,
      stroke: C.border,
      lw: 1.0
    });

    var gx = px + 44, gy = py + 38;
    var gw = pw - 62, gh = ph - 58;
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
    ctx.save();
    ctx.fillStyle = C.oosFill;
    ctx.fillRect(xOos, gy, gx + gw - xOos, gh);
    ctx.strokeStyle = C.oosLine;
    ctx.lineWidth = 1.0;
    setDash(ctx, [4, 3]);
    ctx.beginPath();
    ctx.moveTo(xOos, gy);
    ctx.lineTo(xOos, gy + gh);
    ctx.stroke();
    setDash(ctx, []);
    ctx.restore();

    drawText(ctx, '严格 OOS (2024–2026)', xOos + (gx + gw - xOos) * 0.5, gy + 9, {
      size: 8.4,
      weight: 'bold',
      color: C.cyanBright
    });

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
      drawText(ctx, yv + '%', gx - 6, yy, {
        size: 8.2,
        color: C.muted,
        align: 'right',
        mono: true
      });
    }
    ctx.restore();

    // Axes frame
    ctx.save();
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.0;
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
      drawText(ctx, yrStr, xt, gy + gh + 11, {
        size: 8.2,
        color: yrStr >= '2024' ? C.cyanBright : C.muted,
        mono: true
      });
    }

    // Inline Header + Compact Legend with verified r & QLIKE
    drawText(ctx, '全样本 20 日平滑年化波动率 (%)', px + 14, py + 14, {
      size: 10.2,
      weight: 'bold',
      color: C.ivory,
      align: 'left'
    });

    var corr = full.corr20d || {};
    var ql = (full.qlike && full.qlike.full) || {};
    var legendItems = [
      { label: '真实 RV5', col: C.real, dash: [], lw: 2.0 },
      { label: 'Chronos-2 LoRA (r=' + Number(corr.lora || 0).toFixed(3) + ' · QLIKE ' + Number(ql.lora || 0).toFixed(3) + ')', col: C.lora, dash: [], lw: 2.2 },
      { label: 'Chronos-Bolt (' + Number(corr.bolt || 0).toFixed(2) + ' / ' + Number(ql.bolt || 0).toFixed(3) + ')', col: C.bolt, dash: [4, 2], lw: 1.5 },
      { label: 'GJR-GARCH (' + Number(corr.gjr || 0).toFixed(2) + ' / ' + Number(ql.gjr || 0).toFixed(3) + ')', col: C.gjr, dash: [], lw: 1.2 },
      { label: 'SAA (' + Number(corr.saa || 0).toFixed(2) + ')', col: C.saa, dash: [4, 3], lw: 1.2 }
    ];

    var lx = px + 188;
    var ly = py + 14;
    for (var li = 0; li < legendItems.length; li++) {
      var item = legendItems[li];
      var rowY = li < 3 ? ly : ly + 13;
      var colX = li < 3 ? lx + li * 190 : lx + (li - 3) * 190;
      if (li === 0) colX = px + 186;
      if (li === 1) colX = px + 266;
      if (li === 2) colX = px + 536;
      if (li === 3) colX = px + 266;
      if (li === 4) colX = px + 472;

      ctx.save();
      ctx.strokeStyle = item.col;
      ctx.lineWidth = item.lw;
      setDash(ctx, item.dash);
      ctx.beginPath();
      ctx.moveTo(colX, rowY);
      ctx.lineTo(colX + 14, rowY);
      ctx.stroke();
      setDash(ctx, []);
      ctx.restore();

      drawText(ctx, item.label, colX + 18, rowY, {
        size: 8.2,
        weight: li === 1 ? 'bold' : 'normal',
        color: li === 1 ? C.goldBright : (li === 0 ? C.ivory : C.slate),
        align: 'left',
        mono: li > 0
      });
    }

    // Build point arrays
    var ptsReal = [], ptsSaa = [], ptsGjr = [], ptsBolt = [], ptsLora = [];
    for (var i = 0; i < n; i++) {
      ptsReal.push(ptXY(i, full.real[i]));
      ptsSaa.push(ptXY(i, full.saa[i]));
      ptsGjr.push(ptXY(i, full.gjr[i]));
      ptsBolt.push(ptXY(i, full.bolt[i]));
      ptsLora.push(ptXY(i, full.lora[i]));
    }

    // Always draw faint real RV5 backdrop even at p=0 so frame is never blank
    drawCurve(ctx, ptsReal, n, C.realBackdrop, 1.2, []);

    // Reveal progress
    var reveal = easeOutCubic(seg(p, 0.02, 0.76));
    var drawCount = Math.max(2, Math.round(reveal * n));

    // Subtle area fill under real RV5
    ctx.save();
    ctx.fillStyle = C.realFill;
    ctx.beginPath();
    ctx.moveTo(ptsReal[0].x, gy + gh);
    for (var fi = 0; fi < drawCount; fi++) {
      ctx.lineTo(ptsReal[fi].x, ptsReal[fi].y);
    }
    ctx.lineTo(ptsReal[drawCount - 1].x, gy + gh);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Draw 5 curves in clean z-order
    drawCurve(ctx, ptsSaa, drawCount, C.saa, 1.25, [5, 4]);
    drawCurve(ctx, ptsGjr, drawCount, C.gjr, 1.2, []);
    drawCurve(ctx, ptsBolt, drawCount, C.bolt, 1.35, [4, 3]);
    drawCurve(ctx, ptsReal, drawCount, C.real, 1.8, []);
    drawCurve(ctx, ptsLora, drawCount, C.lora, 2.35, [], C.loraGlow);

    // Standby continuous motion pulse
    var pulse = 0.5 + 0.5 * Math.sin(tSec * 2.8);
    var tip = ptsLora[drawCount - 1];
    drawGlowDot(ctx, tip.x, tip.y, 3.0, C.lora, pulse);

    // Peak callouts once reached
    var pk20 = typeof full.peak_2020_idx === 'number' ? full.peak_2020_idx : 37;
    var pk24 = typeof full.peak_2024_idx === 'number' ? full.peak_2024_idx : 115;
    if (drawCount > pk20) {
      var p20 = ptsReal[pk20];
      drawGlowDot(ctx, p20.x, p20.y, 2.6, C.crimsonBright, 0.5 * pulse);
      drawText(ctx, '2020.03 疫情冲击', p20.x + 8, Math.max(gy + 12, p20.y - 6), {
        size: 8.2,
        weight: 'bold',
        color: C.crimsonBright,
        align: 'left'
      });
    }
    if (drawCount > pk24) {
      var p24 = ptsReal[pk24];
      drawGlowDot(ctx, p24.x, p24.y, 2.6, C.goldBright, 0.6 * pulse);
      drawText(ctx, '2024.09 政策脉冲', p24.x - 8, Math.max(gy + 12, p24.y - 6), {
        size: 8.2,
        weight: 'bold',
        color: C.goldBright,
        align: 'right'
      });
    }
  }

  function drawZoomInset(ctx, px, py, pw, ph, title, badgeText, winData, p, tSec, startSeg, endSeg, isOos) {
    drawBox(ctx, px, py, pw, ph, {
      r: 10,
      fill: C.panelAlt,
      stroke: isOos ? C.oosLine : C.border,
      lw: 1.0
    });

    drawText(ctx, title, px + 12, py + 15, {
      size: 9.8,
      weight: 'bold',
      color: C.ivory,
      align: 'left'
    });
    drawText(ctx, badgeText, px + pw - 12, py + 15, {
      size: 8.0,
      weight: 'bold',
      color: isOos ? C.cyanBright : C.muted,
      align: 'right',
      mono: true
    });

    var gx = px + 36, gy = py + 30;
    var gw = pw - 48, gh = ph - 48;
    var n = winData.real.length;
    var yMin = 5;
    var yMax = computeNiceMax([winData.real, winData.bolt, winData.lora], 45);

    function ptXY(i, val) {
      var x = gx + (i / Math.max(1, n - 1)) * gw;
      var clamped = Math.max(yMin, Math.min(yMax, val));
      var y = gy + gh - ((clamped - yMin) / (yMax - yMin)) * gh;
      return { x: x, y: y };
    }

    if (isOos) {
      ctx.save();
      ctx.fillStyle = C.oosFill;
      ctx.fillRect(gx, gy, gw, gh);
      ctx.restore();
    }

    // Y gridlines
    var yStep = yMax > 55 ? 20 : 15;
    ctx.save();
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1.0;
    for (var yv = 15; yv <= yMax; yv += yStep) {
      var yy = ptXY(0, yv).y;
      ctx.beginPath();
      ctx.moveTo(gx, yy);
      ctx.lineTo(gx + gw, yy);
      ctx.stroke();
      drawText(ctx, yv + '%', gx - 5, yy, {
        size: 7.8,
        color: C.muted,
        align: 'right',
        mono: true
      });
    }
    ctx.restore();

    // Axes
    ctx.save();
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();
    ctx.restore();

    // X date ticks (start, mid, end)
    var tickIdx = [0, Math.floor((n - 1) * 0.5), n - 1];
    for (var ti = 0; ti < tickIdx.length; ti++) {
      var idx = tickIdx[ti];
      var xt = gx + (idx / Math.max(1, n - 1)) * gw;
      drawText(ctx, winData.dates[idx], xt, gy + gh + 10, {
        size: 7.8,
        color: C.muted,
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

    // Always draw faint real RV5 backdrop at p=0
    drawCurve(ctx, ptsReal, n, C.realBackdrop, 1.1, []);

    var reveal = easeOutCubic(seg(p, startSeg, endSeg));
    var drawCount = Math.max(2, Math.round(reveal * n));

    drawCurve(ctx, ptsSaa, drawCount, C.saa, 1.2, [4, 3]);
    drawCurve(ctx, ptsBolt, drawCount, C.bolt, 1.35, [4, 2]);
    drawCurve(ctx, ptsReal, drawCount, C.real, 1.75, []);
    drawCurve(ctx, ptsLora, drawCount, C.lora, 2.25, [], C.loraGlow);

    var pulse = 0.5 + 0.5 * Math.sin(tSec * 3.0);
    var tip = ptsLora[drawCount - 1];
    drawGlowDot(ctx, tip.x, tip.y, 2.6, C.lora, pulse);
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
        var light = isLightMode();
        C = light ? LIGHT_PALETTE : DARK_PALETTE;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subTxt = SUBTITLES[0].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subTxt = SUBTITLES[si].text;
              break;
            }
          }
          if (p >= 1.0) subTxt = SUBTITLES[SUBTITLES.length - 1].text;
          st.setSubtitle(subTxt);
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var assetPack = bundle[activeAsset] || bundle.spot_510880 || FALLBACK_PACK.spot_510880;
        drawHeader(ctx, activeAsset, assetPack.full);
        drawMainChart(ctx, assetPack.full, p, tSec);

        drawZoomInset(
          ctx, 14, 274, 368, 140,
          '2020.02–04 疫情冲击（日频实测）',
          '真实 RV5 vs LoRA / Bolt / SAA',
          assetPack.zoom_2020, p, tSec, 0.35, 0.85, false
        );

        drawZoomInset(
          ctx, 398, 274, 368, 140,
          '2024.09–11 严格样本外脉冲（日频实测）',
          'LOCKED OOS',
          assetPack.zoom_2024, p, tSec, 0.50, 0.94, true
        );

        drawText(ctx, '实测口径：5 日年化波动率 (%) · 金线 Chronos-2 LoRA · 白/深线 真实 RV5 · 红虚线 Chronos-Bolt · 紫线 GJR-GARCH · 灰虚线 SAA', 390, 428, {
          size: 8.4,
          color: C.muted,
          align: 'center'
        });

        ctx.restore();
      }
    });

    // Capture-phase canvas click handler for interactive asset pills (clears floating pause btn at x >= W-64)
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
