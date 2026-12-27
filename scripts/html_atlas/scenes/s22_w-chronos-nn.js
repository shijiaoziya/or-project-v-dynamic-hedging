/**
 * Scene 22 (#w-chronos-nn): Chronos-2 + LoRA 神经网络全景
 * Ultra-wide 3200x440 continuous 3B1B neural cinema (zoom = 1.0)
 * Uses math_canvas.js primitives: createStudioStage, applyTrackCamera,
 * drawTVCandles, genBrownianCandles, drawMath, cam.reset(ctx).
 *
 * Registers: window.SCENE_STUDIO['w-chronos-nn']
 */
(function (global) {
  'use strict';

  var C = {
    bg: '#0b0f19',
    panel: '#0f172a',
    rail: 'rgba(148,163,184,0.08)',
    gold: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    num: '#e2e8f0',
    title: '#94a3b8',
    muted: '#64748b',
    frost: 'rgba(148,197,235,0.34)',
    whiteDash: 'rgba(248,250,252,0.52)'
  };

  var FONT_UI = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  var FONT_MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  var WORLD_W = 3200;
  var WORLD_H = 440;

  // 5 Zones with 150px-160px inter-zone gutters so neighboring zones NEVER bleed into 720px viewports
  // cx1=360 [64..580], cx2=980 [740..1220], cx3=1600 [1370..1840], cx4=2220 [1990..2450], cx5=2840 [2610..3136]
  var CAM_KEYFRAMES = [
    { p: 0.00, cx: 360,  cy: 220, zoom: 1.0 },
    { p: 0.21, cx: 360,  cy: 220, zoom: 1.0 },
    { p: 0.27, cx: 980,  cy: 220, zoom: 1.0 },
    { p: 0.46, cx: 980,  cy: 220, zoom: 1.0 },
    { p: 0.52, cx: 1600, cy: 220, zoom: 1.0 },
    { p: 0.65, cx: 1600, cy: 220, zoom: 1.0 },
    { p: 0.72, cx: 2220, cy: 220, zoom: 1.0 },
    { p: 0.83, cx: 2220, cy: 220, zoom: 1.0 },
    { p: 0.89, cx: 2840, cy: 220, zoom: 1.0 },
    { p: 1.00, cx: 2840, cy: 220, zoom: 1.0 }
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function nY(idx, total, yTop, yBot) {
    return total <= 1 ? (yTop + yBot) * 0.5 : yTop + (idx / (total - 1)) * (yBot - yTop);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 5, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? FONT_MONO : FONT_UI);
    ctx.fillStyle = o.color || C.num;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    if (typeof global.drawMath === 'function') {
      return global.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return null;
  }

  function buildFallbackRv() {
    var arr = [];
    for (var i = 0; i < 252; i++) {
      var base = 1.6 + 0.55 * Math.sin(i * 0.08) + 0.25 * Math.cos(i * 0.21);
      if (i > 225) {
        base += Math.pow((i - 225) / 26, 2) * 8.4;
      } else if (i > 45 && i < 72) {
        base += 2.1 * Math.sin(((i - 45) / 27) * Math.PI);
      } else if (i > 158 && i < 186) {
        base += 1.6 * Math.sin(((i - 158) / 28) * Math.PI);
      }
      arr.push(clamp(base, 0.8, 11.2));
    }
    arr[251] = 10.129;
    return arr;
  }

  function buildContextCandles(rvSeries) {
    var nBars = 42;
    var step = Math.floor(rvSeries.length / nBars);
    var barRv = [];
    for (var b = 0; b < nBars; b++) {
      var i0 = b * step;
      var i1 = b === nBars - 1 ? rvSeries.length : (b + 1) * step;
      var sumRv = 0;
      for (var k = i0; k < i1; k++) sumRv += rvSeries[k];
      barRv.push(sumRv / Math.max(1, i1 - i0));
    }

    if (typeof global.genBrownianCandles === 'function') {
      var gbm = global.genBrownianCandles(nBars, {
        start: 2.86,
        end: 3.49,
        vol: 0.018,
        seed: 20241011,
        shocks: [
          { idx: 37, ret: 0.032 },
          { idx: 38, ret: 0.068 },
          { idx: 40, ret: -0.052 }
        ]
      });
      return { candles: gbm, barRv: barRv };
    }

    var candles = [];
    var price = 2.86;
    for (var j = 0; j < nBars; j++) {
      var avgRv = barRv[j];
      var wave = Math.sin(j * 0.72) * 0.55 + Math.cos(j * 1.43) * 0.45;
      var rally = j >= 37 ? (j === 38 ? 0.068 : (j === 40 ? -0.052 : 0.018)) : 0;
      var ret = wave * (avgRv / 100) * 0.85 + rally;
      var openP = price;
      var closeP = clamp(openP * (1 + ret), 2.35, 3.68);
      var wickScale = (avgRv / 100) * 0.75 + 0.006;
      var highP = Math.max(openP, closeP) * (1 + wickScale * (0.4 + 0.35 * Math.abs(Math.sin(j * 2.1))));
      var lowP = Math.min(openP, closeP) * (1 - wickScale * (0.4 + 0.35 * Math.abs(Math.cos(j * 1.7))));
      candles.push({ o: openP, h: highP, l: lowP, c: closeP });
      price = closeP;
    }
    return { candles: candles, barRv: barRv };
  }

  function zoneFocusAlpha(p, pStart, pEnd) {
    var mid = (pStart + pEnd) * 0.5;
    var half = Math.max(0.08, (pEnd - pStart) * 0.5);
    var dist = Math.max(0, Math.abs(p - mid) - half * 0.70);
    return clamp(1.0 - dist * 16.0, 0.0, 1.0);
  }

  global.SCENE_STUDIO = global.SCENE_STUDIO || {};

  global.SCENE_STUDIO['w-chronos-nn'] = function (el, data) {
    var d = data || (global.ATLAS_DATA || {});
    var chronos = (d.chronos_252d_real && Array.isArray(d.chronos_252d_real.rv_5d_pct))
      ? d.chronos_252d_real
      : { rv_5d_pct: buildFallbackRv(), end_rv5_pct: 10.129 };

    var rvSeries = chronos.rv_5d_pct;
    var nDays = rvSeries.length;
    var endRv = typeof chronos.end_rv5_pct === 'number' ? chronos.end_rv5_pct : rvSeries[nDays - 1];

    var fhs = d.fhs_6scenarios_real || {};
    var targetMedian = typeof fhs.sigma_hat_spot === 'number' ? fhs.sigma_hat_spot * 100 : 10.4505;

    var bus = global.STORY_BUS;
    if (bus && typeof bus.emit === 'function') {
      bus.emit('sigma_hat', targetMedian / 100);
    }

    var ctxPack = buildContextCandles(rvSeries);
    var candles = ctxPack.candles;
    var barRv = ctxPack.barRv;

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.210,
        text: '进入完整的 Chronos-2 加 LoRA 网络：左侧把过去 $252$ 个交易日的 K 线与 $\\text{RV}_5$（末值 $' + endRv.toFixed(2) + '\\%$）切成时序块 $P_1 \\ldots P_T$，并连同隐波、偏度、基差等 $11$ 路外部市场协变量一起送入 $8$ 维嵌入层。'
      },
      {
        p0: 0.210, p1: 0.460,
        text: '来到自注意力层：下三角因果掩码确保模型绝不偷看未来，当前状态 $P_T$ 自动把主要权重分配给历史高波片段 $P_2\\,(0.42)$ 与 $P_5\\,(0.36)$，把过往危机记忆拉回当下。'
      },
      {
        p0: 0.460, p1: 0.650,
        text: '主干权重 $W_0$ 全程冻结锁定，只放行下方秩 $r = 8$ 的 LoRA 低秩旁路参与训练，两路特征在 $\\oplus$ 节点汇合，既保留大模型先验又防止小样本过拟合。'
      },
      {
        p0: 0.650, p1: 0.830,
        text: '随后特征进入 $8 \\to 14 \\to 8$ 的前馈网络，中间用 $\\text{GELU}$ 激活函数做平滑非线性门控（按概率平缓放行弱信号而不生硬截断），并由顶部残差跳跃连接把原始特征直通输出端，防止深层训练丢信息。'
      },
      {
        p0: 0.830, p1: 1.010,
        text: '最后由 $9$ 个分位头输出对数波动率分布并取指数还原，上下越界的异常点被 $[0.5\\%,\\,25\\%]$ 虚线护栏挡回，中位数预测精准锁定在 $e^{q_{0.5}} = ' + targetMedian.toFixed(2) + '\\%$。'
      }
    ];

    global.createStudioStage(el, {
      subtitles: SUBTITLES,
      height: WORLD_H,
      duration: 13.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = global.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, CAM_KEYFRAMES, p);
        cam.apply(ctx);

        // Background rails dropped to ~8% opacity
        ctx.save();
        ctx.strokeStyle = C.rail;
        ctx.lineWidth = 1;
        for (var ry = 68; ry <= 356; ry += 72) {
          ctx.beginPath();
          ctx.moveTo(60, ry);
          ctx.lineTo(WORLD_W - 60, ry);
          ctx.stroke();
        }
        ctx.restore();

        // Single-focal-point alpha weights per zone
        var aZ1 = zoneFocusAlpha(p, 0.00, 0.22);
        var aZ2 = zoneFocusAlpha(p, 0.24, 0.48) * smoothstep(0.20, 0.25, p);
        var aZ3 = zoneFocusAlpha(p, 0.50, 0.68);
        var aZ4 = zoneFocusAlpha(p, 0.70, 0.85);
        var aZ5 = zoneFocusAlpha(p, 0.86, 1.00);

        // =====================================================================
        // ZONE 1 (cx=360, [64..580]): TV K-lines + Aligned RV5 + 11 Covariates -> Embed(8)
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = aZ1;

        var chartX = 100, chartW = 280;
        var kTopY = 64, kH = 76;
        var rvSubY = 146, rvSubH = 52;
        var nPatch = 6, pGap = 4.8;
        var patchW = (chartW - pGap * (nPatch - 1)) / nPatch;
        var patchCenters = [];

        for (var pc = 0; pc < nPatch; pc++) {
          var px = chartX + pc * (patchW + pGap);
          var isLast = pc === nPatch - 1;
          var isHistHit = pc === 1 || pc === 4;
          roundRectPath(ctx, px, kTopY - 3, patchW, (rvSubY + rvSubH) - kTopY + 8, 5);
          ctx.fillStyle = isLast
            ? 'rgba(247,183,49,0.10)'
            : (isHistHit ? 'rgba(56,189,248,0.06)' : 'rgba(15,23,42,0.55)');
          ctx.strokeStyle = isLast
            ? C.gold
            : (isHistHit ? 'rgba(56,189,248,0.45)' : 'rgba(148,163,184,0.20)');
          ctx.lineWidth = isLast ? 1.5 : 1;
          ctx.fill();
          ctx.stroke();

          dm(ctx, isLast ? 'P_T' : 'P_' + (pc + 1), px + patchW * 0.5, rvSubY + rvSubH + 14, {
            size: 10, color: isLast ? C.gold : C.muted, weight: isLast ? 'bold' : 'normal', align: 'center', baseline: 'middle', mathMode: true
          });
          patchCenters.push({ x: px + patchW, y: (kTopY + rvSubY + rvSubH) * 0.5 });
        }

        if (typeof global.drawTVCandles === 'function') {
          global.drawTVCandles(ctx, candles, chartX, kTopY, chartW, kH, {
            gridLines: 3,
            upColor: C.up,
            downColor: C.down,
            highlightIdx: [36, 37, 38, 39, 40, 41],
            highlightColor: 'rgba(247,183,49,0.12)'
          });
        }
        drawTag(ctx, '510880', chartX + 2, kTopY - 12, { size: 9.5, color: C.title, mono: true });
        drawTag(ctx, '252日', chartX + chartW - 2, kTopY - 12, { size: 9.5, color: C.gold, align: 'right' });

        ctx.strokeStyle = 'rgba(148,163,184,0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(chartX, rvSubY - 3);
        ctx.lineTo(chartX + chartW, rvSubY - 3);
        ctx.stroke();

        var maxRv = 12.2;
        var barStep = chartW / barRv.length;
        for (var bi = 0; bi < barRv.length; bi++) {
          var bh = (clamp(barRv[bi], 0, maxRv) / maxRv) * (rvSubH - 12);
          var bx = chartX + bi * barStep + 1;
          ctx.fillStyle = bi >= 35 ? 'rgba(247,183,49,0.34)' : 'rgba(56,189,248,0.22)';
          ctx.fillRect(bx, rvSubY + rvSubH - bh, Math.max(2, barStep - 2), bh);
        }

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (var ri = 0; ri < nDays; ri++) {
          var rx = chartX + 2 + (ri / (nDays - 1)) * (chartW - 4);
          var ry = rvSubY + rvSubH - (clamp(rvSeries[ri], 0, maxRv) / maxRv) * (rvSubH - 12);
          if (ri === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();

        var endX = chartX + chartW - 4;
        var endY = rvSubY + rvSubH - (clamp(endRv, 0, maxRv) / maxRv) * (rvSubH - 12);
        ctx.fillStyle = C.gold;
        ctx.beginPath();
        ctx.arc(endX, endY, 3.6, 0, Math.PI * 2);
        ctx.fill();

        dm(ctx, '\\text{RV}_5', chartX + 4, rvSubY + 8, { size: 9, color: C.fut, align: 'left', baseline: 'middle', mathMode: true });
        dm(ctx, endRv.toFixed(2) + '\\%', chartX + chartW - 4, rvSubY + 8, { size: 9, color: C.gold, weight: 'bold', align: 'right', baseline: 'middle', mathMode: true });

        // 11 Covariate nodes
        var covNames = ['IV 41%', '偏度', '期限', '情绪', '基差', '跨标的', '成交量', 'PCR 沽购比', '利率', '动量', '日历'];
        var covNodes = [];
        var covX = 286;
        for (var cv = 0; cv < 11; cv++) {
          var cy = nY(cv, 11, 230, 366);
          covNodes.push({ x: covX, y: cy });
          ctx.fillStyle = cv === 0 ? C.gold : C.fut;
          ctx.beginPath();
          ctx.arc(covX, cy, 3.5, 0, Math.PI * 2);
          ctx.fill();
          drawTag(ctx, covNames[cv], covX - 10, cy, {
            size: 9.5, color: cv === 0 ? C.gold : C.num, align: 'right'
          });
        }

        // 8-Neuron Embedding column (no "Patch(8)" label)
        var embX = 564;
        var embNodes = [];
        for (var e = 0; e < 8; e++) {
          embNodes.push({ x: embX, y: nY(e, 8, 74, 346) });
        }

        ctx.save();
        ctx.lineWidth = 0.7;
        for (var pc2 = 0; pc2 < nPatch; pc2++) {
          for (var e2 = 0; e2 < 8; e2++) {
            ctx.strokeStyle = pc2 === 5 ? 'rgba(247,183,49,0.20)' : 'rgba(148,163,184,0.08)';
            ctx.beginPath();
            ctx.moveTo(patchCenters[pc2].x, patchCenters[pc2].y);
            ctx.lineTo(embNodes[e2].x, embNodes[e2].y);
            ctx.stroke();
          }
        }
        for (var cv2 = 0; cv2 < 11; cv2++) {
          for (var e3 = 0; e3 < 8; e3++) {
            ctx.strokeStyle = cv2 === 0 ? 'rgba(247,183,49,0.14)' : 'rgba(148,163,184,0.07)';
            ctx.beginPath();
            ctx.moveTo(covNodes[cv2].x, covNodes[cv2].y);
            ctx.lineTo(embNodes[e3].x, embNodes[e3].y);
            ctx.stroke();
          }
        }
        ctx.restore();

        for (var e4 = 0; e4 < 8; e4++) {
          ctx.fillStyle = C.gold;
          ctx.beginPath();
          ctx.arc(embNodes[e4].x, embNodes[e4].y, 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore(); // end Zone 1 alpha

        // =====================================================================
        // ZONE 2 (cx=980, [740..1220]): Q/K/V + Synced Matrix + Weight-Scaled Token Flows -> Attn(8)
        // =====================================================================
        var qkvX = 768;
        var qNodes = [], kNodes = [], vNodes = [];
        for (var qk = 0; qk < 6; qk++) {
          qNodes.push({ x: qkvX, y: nY(qk, 6, 70, 142) });
          kNodes.push({ x: qkvX, y: nY(qk, 6, 174, 246) });
          vNodes.push({ x: qkvX, y: nY(qk, 6, 278, 350) });
        }

        // Faint 8% inter-zone bridge from Zone 1 -> Zone 2
        ctx.save();
        ctx.globalAlpha = Math.min(aZ1, aZ2) * 0.55;
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        for (var e5 = 0; e5 < 8; e5++) {
          for (var qk2 = 0; qk2 < 6; qk2++) {
            ctx.beginPath(); ctx.moveTo(embX, embNodes[e5].y); ctx.lineTo(qkvX, qNodes[qk2].y); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(embX, embNodes[e5].y); ctx.lineTo(qkvX, kNodes[qk2].y); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(embX, embNodes[e5].y); ctx.lineTo(qkvX, vNodes[qk2].y); ctx.stroke();
          }
        }
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = aZ2;

        drawTag(ctx, '因果自注意力 · Attention', qkvX - 18, 38, { size: 11.5, color: C.fut, weight: '700', align: 'left' });

        for (var qk3 = 0; qk3 < 6; qk3++) {
          ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(qkvX, qNodes[qk3].y, 4.3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.fut;  ctx.beginPath(); ctx.arc(qkvX, kNodes[qk3].y, 4.3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.put;  ctx.beginPath(); ctx.arc(qkvX, vNodes[qk3].y, 4.3, 0, Math.PI * 2); ctx.fill();
        }
        dm(ctx, 'Q', qkvX - 18, 106, { size: 12, color: C.gold, weight: 'bold', align: 'right', baseline: 'middle', mathMode: true });
        dm(ctx, 'K', qkvX - 18, 210, { size: 12, color: C.fut,  weight: 'bold', align: 'right', baseline: 'middle', mathMode: true });
        dm(ctx, 'V', qkvX - 18, 314, { size: 12, color: C.put,  weight: 'bold', align: 'right', baseline: 'middle', mathMode: true });

        // Causal Attention Matrix (6x6) with crisp P_1..P_T row & column axis labels
        var matX = 860, matY = 78, cellS = 28;
        var attnRow = [0.06, 0.42, 0.03, 0.13, 0.36, 0.00];
        var pLabs = ['P_1', 'P_2', 'P_3', 'P_4', 'P_5', 'P_T'];
        var pulseSync = 0.5 + 0.5 * Math.sin(t * 4.5);

        for (var axIdx = 0; axIdx < 6; axIdx++) {
          var isKeyPatch = axIdx === 1 || axIdx === 4 || axIdx === 5;
          // Top column axis labels P_1..P_T
          dm(ctx, pLabs[axIdx], matX + (axIdx + 0.5) * cellS - 1, matY - 12, {
            size: 9.5,
            color: isKeyPatch ? C.gold : C.muted,
            weight: isKeyPatch ? 'bold' : 'normal',
            align: 'center',
            baseline: 'middle',
            mathMode: true
          });
          // Left row axis labels P_1..P_T
          dm(ctx, pLabs[axIdx], matX - 8, matY + (axIdx + 0.5) * cellS - 1, {
            size: 9.5,
            color: axIdx === 5 ? C.gold : C.muted,
            weight: axIdx === 5 ? 'bold' : 'normal',
            align: 'right',
            baseline: 'middle',
            mathMode: true
          });
        }

        for (var mr = 0; mr < 6; mr++) {
          for (var mc = 0; mc < 6; mc++) {
            var isCausal = mc > mr;
            var val = isCausal ? 0 : (mr === 5 ? attnRow[mc] : (mr === mc ? 0.30 : 0.08));
            var isHot = mr === 5 && (mc === 1 || mc === 4);
            var cellPulse = isHot ? (0.62 + 0.35 * pulseSync) : (0.10 + val * 0.72);

            ctx.fillStyle = isCausal
              ? 'rgba(15,23,42,0.45)'
              : (isHot ? 'rgba(247,183,49,' + cellPulse.toFixed(2) + ')' : 'rgba(56,189,248,' + cellPulse.toFixed(2) + ')');
            ctx.strokeStyle = isHot ? C.gold : 'rgba(148,163,184,0.16)';
            ctx.lineWidth = isHot ? (1.2 + 0.8 * pulseSync) : 0.8;
            ctx.fillRect(matX + mc * cellS, matY + mr * cellS, cellS - 2, cellS - 2);
            ctx.strokeRect(matX + mc * cellS, matY + mr * cellS, cellS - 2, cellS - 2);
          }
        }

        drawTag(ctx, '屏蔽未来', matX + 6 * cellS + 10, matY + 34, { size: 9.5, color: C.muted, align: 'left' });
        drawTag(ctx, '危机记忆加权', matX + 6 * cellS + 10, matY + 5.5 * cellS, { size: 9.5, color: C.gold, align: 'left' });

        // Token flow arcs: P_2 / P_5 -> P_T, arc width & particle count scaled by weight
        var arcY = 318, arcW = 246, arcX0 = 818;
        function aSlot(idx) { return arcX0 + (idx + 0.5) * (arcW / 6); }

        for (var as = 0; as < 6; as++) {
          var ax = aSlot(as);
          var isHiA = as === 1 || as === 4 || as === 5;
          roundRectPath(ctx, ax - 15, arcY, 30, 22, 4);
          ctx.fillStyle = isHiA ? 'rgba(247,183,49,0.20)' : 'rgba(148,163,184,0.08)';
          ctx.strokeStyle = isHiA ? C.gold : 'rgba(148,163,184,0.25)';
          ctx.lineWidth = isHiA ? 1.4 : 1;
          ctx.fill();
          ctx.stroke();
          dm(ctx, pLabs[as], ax, arcY + 11, {
            size: 9.5, color: isHiA ? C.gold : C.muted, align: 'center', baseline: 'middle', mathMode: true
          });
        }

        var qDstX = aSlot(5);
        var flowPhase = (t * 0.65) % 1;
        for (var aa = 0; aa < 5; aa++) {
          var srcAx = aSlot(aa);
          var wAA = attnRow[aa];
          var hiAA = wAA > 0.25;
          var ctrlY = arcY - (14 + (5 - aa) * 8);
          var arcWidth = 0.6 + wAA * 7.5;
          ctx.save();
          ctx.strokeStyle = hiAA ? C.gold : C.fut;
          ctx.lineWidth = arcWidth;
          ctx.globalAlpha *= (hiAA ? 0.88 : 0.22);
          ctx.beginPath();
          ctx.moveTo(srcAx, arcY);
          ctx.quadraticCurveTo((srcAx + qDstX) * 0.5, ctrlY, qDstX, arcY);
          ctx.stroke();
          ctx.restore();

          // Particle count scaled by attention weight (P2: 4, P5: 3, others: 1)
          var pCount = Math.max(1, Math.round(wAA * 9));
          for (var pcIdx = 0; pcIdx < pCount; pcIdx++) {
            var u = (flowPhase + pcIdx / pCount) % 1;
            var bx = (1 - u) * (1 - u) * srcAx + 2 * (1 - u) * u * ((srcAx + qDstX) * 0.5) + u * u * qDstX;
            var by = (1 - u) * (1 - u) * arcY + 2 * (1 - u) * u * ctrlY + u * u * arcY;
            ctx.fillStyle = hiAA ? C.ivory : 'rgba(56,189,248,0.65)';
            ctx.beginPath();
            ctx.arc(bx, by, hiAA ? 3.0 : 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        drawTag(ctx, '0.42', aSlot(1), arcY + 34, { size: 10, color: C.gold, align: 'center', weight: '700', mono: true });
        drawTag(ctx, '0.36', aSlot(4), arcY + 34, { size: 10, color: C.gold, align: 'center', weight: '700', mono: true });

        // 8-Neuron Attention Output column (x = 1200)
        var attOutX = 1200, attOutNodes = [];
        for (var ao = 0; ao < 8; ao++) attOutNodes.push({ x: attOutX, y: nY(ao, 8, 74, 346) });
        ctx.save();
        ctx.lineWidth = 0.85;
        ctx.strokeStyle = 'rgba(192,132,252,0.15)';
        for (var vv = 0; vv < 6; vv++) {
          for (var ao2 = 0; ao2 < 8; ao2++) {
            ctx.beginPath(); ctx.moveTo(qkvX, vNodes[vv].y); ctx.lineTo(attOutX, attOutNodes[ao2].y); ctx.stroke();
          }
        }
        ctx.restore();
        for (var ao3 = 0; ao3 < 8; ao3++) {
          ctx.fillStyle = C.put;
          ctx.beginPath(); ctx.arc(attOutX, attOutNodes[ao3].y, 5.2, 0, Math.PI * 2); ctx.fill();
        }
        drawTag(ctx, '注意力表征 (8)', attOutX, 372, { size: 10, color: C.put, align: 'center' });
        ctx.restore(); // end Zone 2 alpha

        // =====================================================================
        // ZONE 3 (cx=1600, [1370..1840]):
        // Frost-Locked W_0 Grid (no rounded box) vs Hourglass r=8 Bottleneck -> (+) Ripple Burst -> Merged(8)
        // =====================================================================
        var w0InX = 1380, w0OutX = 1620;
        var w0In = [], w0Out = [];
        for (var u0 = 0; u0 < 8; u0++) {
          w0In.push({ x: w0InX, y: nY(u0, 8, 70, 184) });
          w0Out.push({ x: w0OutX, y: nY(u0, 8, 70, 184) });
        }

        // Faint 8% inter-zone bridge from Zone 2 -> Zone 3
        ctx.save();
        ctx.globalAlpha = Math.min(aZ2, aZ3) * 0.55;
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        for (var u1b = 0; u1b < 8; u1b++) {
          ctx.beginPath(); ctx.moveTo(attOutX, attOutNodes[u1b].y); ctx.lineTo(w0InX, w0In[u1b].y); ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = aZ3;

        drawTag(ctx, 'LoRA (r=8)', w0InX, 42, { size: 11, color: C.gold, weight: '700', align: 'left', mono: true });

        // Dim frost-locked W_0 grid (no rounded box, subtle frost lattice)
        ctx.save();
        ctx.lineWidth = 0.65;
        ctx.strokeStyle = 'rgba(148,163,184,0.10)';
        for (var u1 = 0; u1 < 8; u1++) {
          for (var u2 = 0; u2 < 8; u2++) {
            ctx.beginPath(); ctx.moveTo(w0InX, w0In[u1].y); ctx.lineTo(w0OutX, w0Out[u2].y); ctx.stroke();
          }
        }
        // Subtle diagonal cross-hatch frost shading across W_0 (never '+' signs)
        ctx.strokeStyle = C.frost;
        ctx.lineWidth = 0.9;
        for (var fi = 0; fi < 7; fi++) {
          var fx = 1412 + fi * 32;
          ctx.beginPath();
          ctx.moveTo(fx - 12, 82); ctx.lineTo(fx + 12, 170);
          ctx.moveTo(fx + 12, 82); ctx.lineTo(fx - 12, 170);
          ctx.stroke();
        }
        ctx.restore();

        for (var u3 = 0; u3 < 8; u3++) {
          ctx.fillStyle = 'rgba(148,197,235,0.42)';
          ctx.beginPath(); ctx.arc(w0InX, w0In[u3].y, 3.8, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(w0OutX, w0Out[u3].y, 3.8, 0, Math.PI * 2); ctx.fill();
        }
        dm(ctx, 'W_0', 1500, 126, { size: 14, color: 'rgba(148,197,235,0.60)', weight: 'bold', align: 'center', baseline: 'middle', mathMode: true });

        // Lower Road: Physical Hourglass Bottleneck r=8 (8 -> tightly pinched 3 -> 8), NO "A / r=8 / B" text
        var lInX = 1380, lMidX = 1500, lOutX = 1620;
        var lIn = [], lMid = [], lOut = [];
        for (var li = 0; li < 8; li++) {
          lIn.push({ x: lInX, y: nY(li, 8, 224, 356) });
          lOut.push({ x: lOutX, y: nY(li, 8, 224, 356) });
        }
        // Physically pinched hourglass waist (only 24px tall!)
        for (var lm = 0; lm < 3; lm++) lMid.push({ x: lMidX, y: nY(lm, 3, 278, 302) });

        // Hourglass funnel silhouette
        ctx.save();
        ctx.fillStyle = 'rgba(247,183,49,0.05)';
        ctx.strokeStyle = 'rgba(247,183,49,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lInX, 220);
        ctx.lineTo(lMidX, 272);
        ctx.lineTo(lOutX, 220);
        ctx.lineTo(lOutX, 360);
        ctx.lineTo(lMidX, 308);
        ctx.lineTo(lInX, 360);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = 'rgba(247,183,49,0.18)';
        for (var li2 = 0; li2 < 8; li2++) {
          for (var lm2 = 0; lm2 < 3; lm2++) {
            ctx.beginPath(); ctx.moveTo(lInX, lIn[li2].y); ctx.lineTo(lMidX, lMid[lm2].y); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(lMidX, lMid[lm2].y); ctx.lineTo(lOutX, lOut[li2].y); ctx.stroke();
          }
        }
        ctx.restore();

        // Particles squeezing through hourglass bottleneck -> arriving at ⊕ -> bursting ripple
        var loraPhase = (t * 0.78) % 1;
        var plusX = 1726, plusY = 208;
        var ripplePhase = (loraPhase + 0.15) % 1;
        var burstStrength = Math.max(0, 1 - ripplePhase * 1.4);

        for (var lp = 0; lp < 6; lp++) {
          var lphs = (loraPhase + lp / 6) % 1;
          var liIdx = (lp * 2) % 8;
          var lmIdx = lp % 3;
          var loIdx = (lp * 3 + 1) % 8;
          var lx, ly;
          if (lphs < 0.38) {
            var u1p = lphs / 0.38;
            lx = lerp(lInX, lMidX, u1p);
            ly = lerp(lIn[liIdx].y, lMid[lmIdx].y, u1p);
          } else if (lphs < 0.76) {
            var u2p = (lphs - 0.38) / 0.38;
            lx = lerp(lMidX, lOutX, u2p);
            ly = lerp(lMid[lmIdx].y, lOut[loIdx].y, u2p);
          } else {
            var u3p = (lphs - 0.76) / 0.24;
            lx = lerp(lOutX, plusX - 16, u3p);
            ly = lerp(290, plusY + 4, u3p);
          }
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(lx, ly, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        for (var li3 = 0; li3 < 8; li3++) {
          ctx.fillStyle = C.gold;
          ctx.beginPath(); ctx.arc(lInX, lIn[li3].y, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(lOutX, lOut[li3].y, 4.2, 0, Math.PI * 2); ctx.fill();
        }
        for (var lm3 = 0; lm3 < 3; lm3++) {
          ctx.fillStyle = 'rgba(247,183,49,0.28)';
          ctx.beginPath(); ctx.arc(lMidX, lMid[lm3].y, 8.0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.gold;
          ctx.beginPath(); ctx.arc(lMidX, lMid[lm3].y, 4.6, 0, Math.PI * 2); ctx.fill();
        }

        // Merge ⊕ with expanding ripple burst lighting up output nodes
        var mrgX = 1832, mrgNodes = [];
        for (var mg = 0; mg < 8; mg++) mrgNodes.push({ x: mrgX, y: nY(mg, 8, 74, 346) });

        ctx.strokeStyle = 'rgba(148,197,235,0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(w0OutX, 127); ctx.lineTo(plusX - 16, plusY - 4); ctx.stroke();

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(lOutX, 290); ctx.lineTo(plusX - 16, plusY + 4); ctx.stroke();

        if (burstStrength > 0.02) {
          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.globalAlpha *= burstStrength * 0.75;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(plusX, plusY, 18 + ripplePhase * 34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = C.bg;
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(plusX, plusY, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(plusX - 7, plusY); ctx.lineTo(plusX + 7, plusY);
        ctx.moveTo(plusX, plusY - 7); ctx.lineTo(plusX, plusY + 7);
        ctx.stroke();

        ctx.save();
        ctx.lineWidth = 1.1 + burstStrength * 1.2;
        ctx.strokeStyle = 'rgba(247,183,49,' + (0.20 + burstStrength * 0.45).toFixed(2) + ')';
        for (var mg2 = 0; mg2 < 8; mg2++) {
          ctx.beginPath(); ctx.moveTo(plusX + 16, plusY); ctx.lineTo(mrgX, mrgNodes[mg2].y); ctx.stroke();
        }
        ctx.restore();
        for (var mg3 = 0; mg3 < 8; mg3++) {
          if (burstStrength > 0.2) {
            ctx.fillStyle = 'rgba(247,183,49,' + (burstStrength * 0.35).toFixed(2) + ')';
            ctx.beginPath(); ctx.arc(mrgX, mrgNodes[mg3].y, 9.5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = C.gold;
          ctx.beginPath(); ctx.arc(mrgX, mrgNodes[mg3].y, 5.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore(); // end Zone 3 alpha

        // =====================================================================
        // ZONE 4 (cx=2220, [1990..2450]): 8 -> 14 (GELU) -> 8 MLP Multi-Layer Firing
        // =====================================================================
        var mlpInX = 2000, mlpHidX = 2220, mlpOutX = 2440;
        var mlpIn = [], mlpHid = [], mlpOut = [];
        for (var mi = 0; mi < 8; mi++)  mlpIn.push({ x: mlpInX,  y: nY(mi, 8, 96, 352) });
        for (var mh = 0; mh < 14; mh++) mlpHid.push({ x: mlpHidX, y: nY(mh, 14, 92, 356) });
        for (var mo = 0; mo < 8; mo++)  mlpOut.push({ x: mlpOutX, y: nY(mo, 8, 96, 352) });

        // Faint 8% inter-zone bridge
        ctx.save();
        ctx.globalAlpha = Math.min(aZ3, aZ4) * 0.55;
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        for (var mb = 0; mb < 8; mb++) {
          ctx.beginPath(); ctx.moveTo(mrgX, mrgNodes[mb].y); ctx.lineTo(mlpInX, mlpIn[mb].y); ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = aZ4;

        ctx.save();
        ctx.lineWidth = 0.75;
        ctx.strokeStyle = 'rgba(148,163,184,0.12)';
        for (var m1 = 0; m1 < 8; m1++) {
          for (var m2 = 0; m2 < 14; m2++) {
            ctx.beginPath(); ctx.moveTo(mlpInX, mlpIn[m1].y); ctx.lineTo(mlpHidX, mlpHid[m2].y); ctx.stroke();
          }
        }
        for (var m3 = 0; m3 < 14; m3++) {
          for (var m4 = 0; m4 < 8; m4++) {
            ctx.beginPath(); ctx.moveTo(mlpHidX, mlpHid[m3].y); ctx.lineTo(mlpOutX, mlpOut[m4].y); ctx.stroke();
          }
        }
        ctx.restore();

        var pulsePhase = (t * 0.75) % 1;
        var activeHid = {};
        var activeOut = {};
        for (var fp = 0; fp < 7; fp++) {
          var phs = (pulsePhase + fp / 7) % 1;
          var inIdx = fp % 8;
          var hidIdx = (fp * 2 + 1) % 14;
          var outIdx = (fp + 2) % 8;

          ctx.save();
          ctx.strokeStyle = phs < 0.5 ? 'rgba(247,183,49,0.52)' : 'rgba(192,132,252,0.52)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          if (phs < 0.5) {
            ctx.moveTo(mlpInX, mlpIn[inIdx].y);
            ctx.lineTo(mlpHidX, mlpHid[hidIdx].y);
          } else {
            ctx.moveTo(mlpHidX, mlpHid[hidIdx].y);
            ctx.lineTo(mlpOutX, mlpOut[outIdx].y);
          }
          ctx.stroke();
          ctx.restore();

          var px1 = lerp(mlpInX, mlpOutX, phs);
          var py1 = phs < 0.5
            ? lerp(mlpIn[inIdx].y, mlpHid[hidIdx].y, phs * 2)
            : lerp(mlpHid[hidIdx].y, mlpOut[outIdx].y, (phs - 0.5) * 2);

          if (phs > 0.38 && phs < 0.65) activeHid[hidIdx] = true;
          if (phs > 0.80) activeOut[outIdx] = true;

          ctx.fillStyle = C.gold;
          ctx.beginPath();
          ctx.arc(px1, py1, 3.3, 0, Math.PI * 2);
          ctx.fill();
        }

        for (var mi2 = 0; mi2 < 8; mi2++) {
          ctx.fillStyle = C.gold;
          ctx.beginPath(); ctx.arc(mlpInX, mlpIn[mi2].y, 5.0, 0, Math.PI * 2); ctx.fill();
        }
        for (var mh2 = 0; mh2 < 14; mh2++) {
          if (activeHid[mh2]) {
            ctx.fillStyle = 'rgba(247,183,49,0.28)';
            ctx.beginPath(); ctx.arc(mlpHidX, mlpHid[mh2].y, 9.0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = activeHid[mh2] ? C.gold : C.fut;
          ctx.beginPath(); ctx.arc(mlpHidX, mlpHid[mh2].y, activeHid[mh2] ? 5.0 : 4.1, 0, Math.PI * 2); ctx.fill();
        }
        for (var mo2 = 0; mo2 < 8; mo2++) {
          if (activeOut[mo2]) {
            ctx.fillStyle = 'rgba(192,132,252,0.32)';
            ctx.beginPath(); ctx.arc(mlpOutX, mlpOut[mo2].y, 9.5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = activeOut[mo2] ? C.gold : C.put;
          ctx.beginPath(); ctx.arc(mlpOutX, mlpOut[mo2].y, 5.2, 0, Math.PI * 2); ctx.fill();
        }
        // Concise Chinese column headers: 历史波动特征 -> 隐藏层 GELU -> 未来分位表征
        drawTag(ctx, '历史波动特征', mlpInX, 382, { size: 10.5, color: C.gold, weight: '700', align: 'center' });
        drawTag(ctx, '→', (mlpInX + mlpHidX) * 0.5, 382, { size: 11, color: C.title, align: 'center' });
        drawTag(ctx, '隐藏层 GELU', mlpHidX, 382, { size: 10.5, color: C.fut, weight: '700', align: 'center' });
        drawTag(ctx, '→', (mlpHidX + mlpOutX) * 0.5, 382, { size: 11, color: C.title, align: 'center' });
        drawTag(ctx, '未来分位表征', mlpOutX, 382, { size: 10.5, color: C.put, weight: '700', align: 'center' });

        // Dashed residual skip arc (apex at y=60, clear above top hidden node y=92)
        ctx.save();
        ctx.strokeStyle = C.whiteDash;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(mlpInX, 88);
        ctx.quadraticCurveTo(mlpHidX, 32, mlpOutX, 88);
        ctx.stroke();
        ctx.setLineDash([]);
        // Small directional arrowhead landing at mlpOut top
        ctx.fillStyle = C.ivory;
        ctx.beginPath();
        ctx.moveTo(mlpOutX, 88);
        ctx.lineTo(mlpOutX - 7, 81);
        ctx.lineTo(mlpOutX - 3, 89);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // '残差跳跃' lifted >=14px clear above the dashed arc apex (y=60 -> y=44) with dark halo
        ctx.save();
        ctx.font = '700 10.5px ' + FONT_UI;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = C.bg;
        ctx.strokeText('残差跳跃', mlpHidX, 44);
        ctx.fillStyle = C.ivory;
        ctx.fillText('残差跳跃', mlpHidX, 44);
        ctx.restore();
        ctx.restore(); // end Zone 4 alpha

        // =====================================================================
        // ZONE 5 (cx=2840, [2610..3136]):
        // 9 Quantile Particles -> Condensing Bell onto q50 -> Elastic Wall Bounce -> 10.45%
        // =====================================================================
        var qOutX = 2628, qOutNodes = [];
        for (var qo = 0; qo < 9; qo++) qOutNodes.push({ x: qOutX, y: nY(qo, 9, 74, 346) });

        // Faint 8% inter-zone bridge
        ctx.save();
        ctx.globalAlpha = Math.min(aZ4, aZ5) * 0.55;
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        for (var mo3 = 0; mo3 < 8; mo3++) {
          for (var qo2 = 0; qo2 < 9; qo2++) {
            ctx.beginPath(); ctx.moveTo(mlpOutX, mlpOut[mo3].y); ctx.lineTo(qOutX, qOutNodes[qo2].y); ctx.stroke();
          }
        }
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = aZ5;

        drawTag(ctx, 'Quantile', qOutX, 42, { size: 11, color: C.put, weight: '700', align: 'left', mono: true });

        for (var qo3 = 0; qo3 < 9; qo3++) {
          var isMedQ = qo3 === 4;
          ctx.fillStyle = isMedQ ? C.gold : C.put;
          ctx.beginPath(); ctx.arc(qOutX, qOutNodes[qo3].y, isMedQ ? 5.8 : 4.0, 0, Math.PI * 2); ctx.fill();
        }

        // Dashed guardrail walls only (NO "上限25%/下限0.5%" text)
        var distL = 2792, distR = 3132;
        var distT = 66, distB = 362, distH = distB - distT;
        var maxPct = 28;
        function yVolPct(v) { return distB - (clamp(v, 0, maxPct) / maxPct) * distH; }

        var yUpper = yVolPct(25), yLower = yVolPct(0.5);
        ctx.save();
        ctx.strokeStyle = C.whiteDash;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(distL - 8, yUpper); ctx.lineTo(distR, yUpper);
        ctx.moveTo(distL - 8, yLower); ctx.lineTo(distR, yLower);
        ctx.stroke();
        ctx.restore();

        drawTag(ctx, '25%', distR, yUpper - 10, { size: 10, color: C.ivory, align: 'right', mono: true });
        drawTag(ctx, '0.5%', distR, yLower + 12, { size: 10, color: C.ivory, align: 'right', mono: true });

        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(distL, distT); ctx.lineTo(distL, distB); ctx.stroke();

        // Condensing bell onto q50 median line
        var morph = smoothstep(0.68, 0.94, p);
        var centerBell = lerp(9.2, targetMedian, morph);
        var sigBell = lerp(4.4, 2.7, morph);
        var bellMaxW = (distR - distL) * 0.64;

        ctx.beginPath();
        ctx.moveTo(distL, yVolPct(22));
        for (var v = 22; v >= 2; v -= 0.4) {
          var dens = Math.exp(-0.5 * Math.pow((v - centerBell) / sigBell, 2));
          ctx.lineTo(distL + dens * bellMaxW, yVolPct(v));
        }
        ctx.lineTo(distL, yVolPct(2));
        ctx.closePath();
        ctx.fillStyle = 'rgba(192,132,252,0.16)';
        ctx.fill();
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        var qValsBase = [4.4, 5.8, 7.1, 8.2, 9.2, 10.6, 12.2, 14.2, 16.8];
        var qValsLora = [5.2, 6.8, 8.1, 9.3, targetMedian, 11.7, 13.2, 15.0, 17.4];
        // Settle all 9 quantile particles cleanly onto bell endpoints by p = 0.86
        var qFlight = smoothstep(0.74, 0.86, p);

        for (var q = 0; q < 9; q++) {
          var qv = lerp(qValsBase[q], qValsLora[q], morph);
          var qy = yVolPct(qv);
          var isMed = q === 4;
          var densQ = Math.exp(-0.5 * Math.pow((qv - centerBell) / sigBell, 2));
          var barLen = densQ * bellMaxW;

          ctx.strokeStyle = isMed ? C.gold : 'rgba(192,132,252,0.75)';
          ctx.lineWidth = isMed ? 3.0 : 1.2;
          ctx.beginPath(); ctx.moveTo(distL, qy); ctx.lineTo(distL + barLen, qy); ctx.stroke();

          ctx.fillStyle = isMed ? C.gold : C.put;
          ctx.beginPath(); ctx.arc(distL + barLen, qy, isMed ? 5 : 2.6, 0, Math.PI * 2); ctx.fill();

          // Faint 8% connection + shot particle settling cleanly at bell endpoint by p = 0.86
          ctx.save();
          ctx.strokeStyle = isMed ? 'rgba(247,183,49,0.45)' : 'rgba(148,163,184,0.08)';
          ctx.lineWidth = isMed ? 1.8 : 0.7;
          ctx.beginPath(); ctx.moveTo(qOutX, qOutNodes[q].y); ctx.lineTo(distL + barLen, qy); ctx.stroke();
          ctx.restore();

          if (qFlight > 0.01 && qFlight < 0.99) {
            var qpx = lerp(qOutX, distL + barLen, qFlight);
            var qpy = lerp(qOutNodes[q].y, qy, qFlight);
            ctx.fillStyle = isMed ? C.gold : C.ivory;
            ctx.beginPath(); ctx.arc(qpx, qpy, isMed ? 3.2 : 2.2, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Only e^{q_{0.5}} tick on volatility percentage axis
        var medY = yVolPct(centerBell);
        dm(ctx, 'e^{q_{0.5}}', distL - 10, medY, {
          size: 11, color: C.gold, weight: 'bold', align: 'right', baseline: 'middle', mathMode: true
        });

        // Bounced red outliers stop right ON the [0.5%, 25%] dashed walls with tiny drawImpactFlash
        var wallHit = smoothstep(0.80, 0.88, p);
        var bX = distL + 42;
        var bUpperY = wallHit < 1 ? lerp(yUpper + 26, yUpper, wallHit) : yUpper;
        var bLowerY = wallHit < 1 ? lerp(yLower - 22, yLower, wallHit) : yLower;

        if (typeof global.drawImpactFlash === 'function' && p >= 0.84 && p <= 0.96) {
          var flashProg = clamp((p - 0.84) / 0.12, 0, 1);
          global.drawImpactFlash(ctx, bX, yUpper, 15, flashProg, { sparks: 6, color: C.up });
          global.drawImpactFlash(ctx, bX, yLower, 15, flashProg, { sparks: 6, color: C.up });
        }

        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.arc(bX, bUpperY, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(bX, bLowerY, 3.6, 0, Math.PI * 2); ctx.fill();

        // ONLY "10.45%" (no "σ̂=q0.5=" text)
        dm(ctx, targetMedian.toFixed(2) + '\\%', distR, medY - 16, {
          size: 14,
          color: C.gold,
          weight: 'bold',
          align: 'right',
          baseline: 'middle',
          mathMode: true
        });

        ctx.restore(); // end Zone 5 alpha
        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
