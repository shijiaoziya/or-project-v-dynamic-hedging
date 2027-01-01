/**
 * Scene 72 (#w-sec54-five-stage-finale): 五阶段全书研究框架总览与核心成绩单
 * Section 5.4 — 3-Act, 24.0s 3Blue1Brown Documentary Finale
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 五阶段端到端研究流水线逐站亮起（多源基准 -> 定价展期 -> 预测情景 -> DRO滞回 -> 盯市验真）
 * Act 2 (p = 0.340..0.680): 1 亿元全周期与 538 日严格样本外核心成绩单（1.94亿 vs 1.56亿, CAGR +8.73%, MaxDD -20.31%, SR 0.614 / OOS 0.887）
 * Act 3 (p = 0.680..1.010): 稳健性与防过拟合闭环认证（±20% 高原 0.576–0.614, PBO 0.3571, DSR 0.6959, ADV 2.86%, 0/1,995 违约）+ 金色定格
 *
 * Registers: window.SCENE_STUDIO['w-sec54-five-stage-finale']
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
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    amber: '#f59e0b',
    amberBright: '#fcd34d',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    slateBright: '#cbd5e1',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '全书五阶段研究架构逐级递进：多源对齐基准（展期误差 $<10^{-12}$）、BS 期权定价与 $T-5$ 展期、Chronos-2 LoRA 与 Paired FHS 情景生成、两期 DRO-CVaR 与滞回门控，以及严格资金守恒的逐日盯市验真。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '在 $1{,}995$ 日全样本实证中，策略将 $1$ 亿元本金增值至 $1.94$ 亿元（对比基准 $1.56$ 亿元），年化收益率 $+8.73\\%$、最大回撤收窄至 $-20.31\\%$、全周期夏普达 $0.614$，且在 $538$ 日严格样本外跃升至 $0.887$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '同时，策略通过了 $\\pm 20\\%$ 参数高原（夏普稳居 $0.576\\text{–}0.614$）、$12{,}870$ 次 CSCV 检验（$\\mathrm{PBO}=0.3571$）、$\\mathrm{DSR}=0.6959$ 以及 $1$ 亿元容量核验（$\\mathrm{ADV}\\,2.86\\%$、保证金峰值 $11.46\\%$），全程零违约收官。'
    }
  ];

  // Five-stage pipeline matching study_guide.md §5.4 table (spacing 149px across x in [92, 688])
  var STAGES = [
    {
      idx: 0, x: 92,
      color: C.cyan, bright: C.cyanBright,
      tOn: 0.020,
      label: '① 多源对齐基准',
      shortLabel: '① 多源基准',
      sub: '510880 + IH + 真实 IV',
      metric: '展期误差 $< 10^{-12}$'
    },
    {
      idx: 1, x: 241,
      color: C.violet, bright: C.violetBright,
      tOn: 0.075,
      label: '② 定价与展期',
      shortLabel: '② 定价展期',
      sub: 'BS 认沽 + 线性摩擦',
      metric: '锁定 $T_{\\text{act}}-t > 5$'
    },
    {
      idx: 2, x: 390,
      color: C.gold, bright: C.goldBright,
      tOn: 0.130,
      label: '③ 预测与情景',
      shortLabel: '③ 预测情景',
      sub: 'Chronos-2 LoRA',
      metric: 'Paired FHS ($S=300$)'
    },
    {
      idx: 3, x: 539,
      color: C.emerald, bright: C.emeraldBright,
      tOn: 0.185,
      label: '④ DRO + 滞回',
      shortLabel: '④ DRO 滞回',
      sub: '两期 SOCP ($616$ 变量)',
      metric: '$0/1{,}995$ 零违约'
    },
    {
      idx: 4, x: 688,
      color: C.amber, bright: C.amberBright,
      tOn: 0.240,
      label: '⑤ 盯市与验真',
      shortLabel: '⑤ 盯市验真',
      sub: '8.2 年 + 538 日 OOS',
      metric: '守恒 $< 10^{-10}$'
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math, Color & Easing Utilities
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
    var u = clamp01(t);
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  function hexToRgba(hex, a) {
    var h = String(hex || '#e2e8f0').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16) || 226;
    var g = parseInt(h.slice(2, 4), 16) || 232;
    var b = parseInt(h.slice(4, 6), 16) || 240;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + clamp01(a).toFixed(3) + ')';
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function drawPill(ctx, x, y, w, h, stroke, r, alpha) {
    var rad = Math.min(r || 8, w * 0.5, h * 0.5);
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= clamp01(alpha);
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
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGlowNode(ctx, x, y, r, color, bright, lit, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    if (lit > 0.02) {
      var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.1);
      g.addColorStop(0, hexToRgba(color, 0.45 * lit));
      g.addColorStop(0.55, hexToRgba(color, 0.14 * lit));
      g.addColorStop(1, hexToRgba(color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = lit > 0.05 ? hexToRgba(color, 0.22 * lit) : 'rgba(15,23,42,0.75)';
    ctx.strokeStyle = lit > 0.05 ? color : 'rgba(100,116,139,0.45)';
    ctx.lineWidth = lit > 0.4 ? 2.0 : 1.3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (lit > 0.15) {
      ctx.fillStyle = bright;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(2.5, r * 0.34), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawFinaleCrest(ctx, cx, cy, r, tSec, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var bloom = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 2.4);
    bloom.addColorStop(0, 'rgba(247,183,49,0.24)');
    bloom.addColorStop(0.5, 'rgba(247,183,49,0.07)');
    bloom.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(247,183,49,0.58)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    setDashSafe(ctx, [3, 4]);
    ctx.strokeStyle = 'rgba(253,230,138,0.34)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    setDashSafe(ctx, []);

    var baseAng = -Math.PI * 0.5 + tSec * 0.18;
    var pts = [];
    for (var i = 0; i < 5; i++) {
      var ang = baseAng + (i / 5) * Math.PI * 2;
      pts.push({
        x: cx + r * Math.cos(ang),
        y: cy + r * Math.sin(ang),
        col: STAGES[i].color,
        br: STAGES[i].bright
      });
    }

    ctx.strokeStyle = 'rgba(247,183,49,0.34)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (var j = 0; j < 5; j++) {
      if (j === 0) ctx.moveTo(pts[j].x, pts[j].y);
      else ctx.lineTo(pts[j].x, pts[j].y);
    }
    ctx.closePath();
    ctx.stroke();

    var kS = r / 48;
    for (var k = 0; k < 5; k++) {
      drawGlowNode(ctx, pts[k].x, pts[k].y, Math.max(2.6, 5.2 * kS), pts[k].col, pts[k].br, 1.0, 1.0);
    }

    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = Math.max(1.6, 2.6 * kS);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 11 * kS, cy - 10 * kS);
    ctx.lineTo(cx, cy + 12 * kS);
    ctx.lineTo(cx + 11 * kS, cy - 10 * kS);
    ctx.stroke();

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec54-five-stage-finale'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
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

        var bgGrad = ctx.createRadialGradient(390, 215, 36, 390, 215, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // PERSISTENT 5-STAGE SPINE (Act 1 main y = 202 -> Act 2/3 header y = 34)
        // =====================================================================
        var toHeaderU = easeInOutCubic(seg(p, 0.325, 0.365));
        var spineA = easeOutCubic(seg(p, 0.000, 0.030));
        var spineY = lerp(202, 34, toHeaderU);
        var nodeR = lerp(14.5, 6.0, toHeaderU);

        if (spineA > 0.01) {
          ctx.save();
          ctx.globalAlpha = spineA;

          var xStart = STAGES[0].x;
          var xEnd = STAGES[4].x;
          var beamProg = easeInOutCubic(seg(p, 0.020, 0.265));
          var beamX = lerp(xStart, xEnd, beamProg);

          ctx.strokeStyle = 'rgba(100,116,139,0.28)';
          ctx.lineWidth = lerp(2.0, 1.2, toHeaderU);
          ctx.beginPath();
          ctx.moveTo(xStart, spineY);
          ctx.lineTo(xEnd, spineY);
          ctx.stroke();

          if (beamProg > 0.005) {
            var railGrad = ctx.createLinearGradient(xStart, spineY, xEnd, spineY);
            railGrad.addColorStop(0.00, C.cyan);
            railGrad.addColorStop(0.25, C.violet);
            railGrad.addColorStop(0.50, C.gold);
            railGrad.addColorStop(0.75, C.emerald);
            railGrad.addColorStop(1.00, C.amber);
            ctx.strokeStyle = railGrad;
            ctx.lineWidth = lerp(2.8, 1.6, toHeaderU);
            ctx.beginPath();
            ctx.moveTo(xStart, spineY);
            ctx.lineTo(beamX, spineY);
            ctx.stroke();

            if (p < 0.285) {
              var pulseA = 1 - easeInOutCubic(seg(p, 0.260, 0.285));
              drawGlowNode(ctx, beamX, spineY, 4.2, C.ivory, C.ivory, 1.0, pulseA);
            }
          }

          var hdrLblA = easeOutCubic(seg(p, 0.350, 0.390));
          for (var i = 0; i < STAGES.length; i++) {
            var stg = STAGES[i];
            var lit = easeOutCubic(seg(p, stg.tOn, stg.tOn + 0.035));
            drawGlowNode(ctx, stg.x, spineY, nodeR, stg.color, stg.bright, lit, 1.0);
            if (hdrLblA > 0.01) {
              ctx.save();
              ctx.globalAlpha = spineA * hdrLblA;
              root.drawMath(ctx, stg.shortLabel, stg.x, spineY + 20, {
                size: 10.0, color: stg.bright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 1 (p = 0.000..0.340): 五阶段端到端研究流水线
        // =====================================================================
        var act1TextOut = 1 - easeInOutCubic(seg(p, 0.318, 0.340));
        if (act1TextOut > 0.01 && p < 0.342) {
          ctx.save();
          ctx.globalAlpha = act1TextOut;

          var head1A = easeOutCubic(seg(p, 0.005, 0.035));
          if (head1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1TextOut * head1A;
            root.drawMath(ctx, 'Project V · 五阶段端到端研究框架', 390, 48, {
              size: 15.0, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            ctx.restore();
          }

          for (var si1 = 0; si1 < STAGES.length; si1++) {
            var node = STAGES[si1];
            var nA = easeOutCubic(seg(p, node.tOn, node.tOn + 0.040));
            if (nA <= 0.01) continue;

            ctx.save();
            ctx.globalAlpha = act1TextOut * nA;

            ctx.strokeStyle = hexToRgba(node.color, 0.45);
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(node.x, 182);
            ctx.lineTo(node.x, 154);
            ctx.moveTo(node.x, 222);
            ctx.lineTo(node.x, 244);
            ctx.stroke();

            root.drawMath(ctx, node.label, node.x, 114, {
              size: 11.8, color: node.bright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, node.sub, node.x, 140, {
              size: 10.4, color: C.text, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, node.metric, node.x, 260, {
              size: 10.8, color: node.bright, align: 'center', baseline: 'middle'
            });

            var flashP = seg(p, node.tOn, node.tOn + 0.045);
            if (flashP > 0.01 && flashP < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, node.x, 202, 26, flashP, {
                color: node.color, sparks: 6
              });
            }

            ctx.restore();
          }

          var loopA = easeOutCubic(seg(p, 0.265, 0.305));
          if (loopA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1TextOut * loopA;

            setDashSafe(ctx, [5, 4]);
            ctx.strokeStyle = 'rgba(247,183,49,0.52)';
            ctx.lineWidth = 1.35;
            ctx.beginPath();
            ctx.moveTo(STAGES[4].x, 286);
            ctx.quadraticCurveTo(390, 356, STAGES[0].x, 286);
            ctx.stroke();
            setDashSafe(ctx, []);

            ctx.fillStyle = C.goldBright;
            ctx.beginPath();
            ctx.moveTo(STAGES[0].x, 284);
            ctx.lineTo(STAGES[0].x + 2, 294);
            ctx.lineTo(STAGES[0].x + 10, 288);
            ctx.closePath();
            ctx.fill();

            drawPill(ctx, 210, 336, 360, 32, 'rgba(247,183,49,0.55)', 12);
            root.drawMath(ctx, '严格因果零泄漏 · 阶段定量门禁逐级验真', 390, 352, {
              size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });

            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 & 3 PERSISTENT KPI SCORECARD (p = 0.340..1.010)
        // =====================================================================
        var act2A = easeOutCubic(seg(p, 0.345, 0.382));
        if (act2A > 0.01 && p >= 0.340) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // --- Top Row (y = 82..182): Final Wealth Comparison + CAGR & MaxDD ---
          var topRowA = easeOutCubic(seg(p, 0.355, 0.405));
          if (topRowA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * topRowA;

            root.drawMath(ctx, '1 亿元初始资金 · 8.2 年（$1{,}995$ 日）期末净值', 62, 86, {
              size: 11.0, color: C.muted, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$1.94$ 亿', 62, 118, {
              size: 23.0, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, 'vs 基准 $1.56$ 亿（$+24.4\\%$）', 162, 120, {
              size: 12.0, color: C.emeraldBright, align: 'left', baseline: 'middle'
            });

            var barGrow = easeOutCubic(seg(p, 0.380, 0.470));
            var barX = 62;
            var barMaxW = 276;
            var wHero = barMaxW * barGrow;
            var wBase = barMaxW * (1.56 / 1.94) * barGrow;

            var gBar = ctx.createLinearGradient(barX, 150, barX + barMaxW, 150);
            gBar.addColorStop(0, C.gold);
            gBar.addColorStop(1, C.goldBright);
            ctx.fillStyle = gBar;
            ctx.fillRect(barX, 146, wHero, 8);
            root.drawMath(ctx, 'Project V', barX + barMaxW + 8, 150, {
              size: 10.4, color: C.goldBright, align: 'left', baseline: 'middle'
            });

            ctx.fillStyle = 'rgba(148,163,184,0.48)';
            ctx.fillRect(barX, 166, wBase, 7);
            root.drawMath(ctx, '未对冲现货', barX + barMaxW + 8, 170, {
              size: 10.4, color: C.muted, align: 'left', baseline: 'middle'
            });

            ctx.strokeStyle = 'rgba(148,163,184,0.20)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(440, 80);
            ctx.lineTo(440, 182);
            ctx.stroke();

            root.drawMath(ctx, '复合年化收益 CAGR', 468, 86, {
              size: 11.0, color: C.muted, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$+8.73\\%$', 468, 114, {
              size: 19.2, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, 'vs 基准 $+5.74\\%$', 566, 116, {
              size: 11.6, color: C.slateBright, align: 'left', baseline: 'middle'
            });

            root.drawMath(ctx, '全周期最大回撤 MaxDD', 468, 146, {
              size: 11.0, color: C.muted, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$-20.31\\%$', 468, 174, {
              size: 18.8, color: C.emeraldBright, align: 'left', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, 'vs 基准 $-23.63\\%$', 578, 176, {
              size: 11.6, color: C.slateBright, align: 'left', baseline: 'middle'
            });

            ctx.restore();
          }

          var divA = easeOutCubic(seg(p, 0.440, 0.480));
          if (divA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * divA * 0.35;
            var hSep = ctx.createLinearGradient(56, 198, 724, 198);
            hSep.addColorStop(0, 'rgba(148,163,184,0)');
            hSep.addColorStop(0.5, C.gold);
            hSep.addColorStop(1, 'rgba(148,163,184,0)');
            ctx.strokeStyle = hSep;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(56, 198);
            ctx.lineTo(724, 198);
            ctx.stroke();
            ctx.restore();
          }

          // --- Middle Row (y = 214..294): Three Independent Audit Pillars ---
          // Pillar 1: Sharpe 0.614 / Strict OOS 0.887 (enters in Act 2)
          var p1A = easeOutCubic(seg(p, 0.480, 0.540));
          if (p1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * p1A;
            root.drawMath(ctx, '风险调整收益（全样本 / OOS）', 148, 220, {
              size: 10.8, color: C.muted, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\mathrm{SR} = 0.614$', 148, 250, {
              size: 17.2, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, 'Strict OOS：$0.887$', 148, 280, {
              size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Pillar 2: PBO 0.3571 & DSR 0.6959 (enters late Act 2 / highlighted Act 3)
          var p2A = easeOutCubic(seg(p, 0.545, 0.605));
          if (p2A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * p2A;
            ctx.strokeStyle = 'rgba(148,163,184,0.18)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(272, 212);
            ctx.lineTo(272, 294);
            ctx.stroke();

            root.drawMath(ctx, '防过拟合双验真（$12{,}870$ 次）', 390, 220, {
              size: 10.8, color: C.muted, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\mathrm{PBO} = 0.3571$', 390, 250, {
              size: 16.8, color: C.cyanBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, '$\\mathrm{DSR} = 0.6959 > 0.50$', 390, 280, {
              size: 12.0, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Pillar 3: ADV 2.86% < 10%, Margin Peak 11.46% & 0 Violations
          var p3A = easeOutCubic(seg(p, 0.605, 0.660));
          if (p3A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * p3A;
            ctx.strokeStyle = 'rgba(148,163,184,0.18)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(508, 212);
            ctx.lineTo(508, 294);
            ctx.stroke();

            root.drawMath(ctx, '1 亿元容量与数学铁律', 632, 220, {
              size: 10.8, color: C.muted, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\mathrm{ADV}\\,2.86\\% < 10\\%$', 632, 250, {
              size: 15.8, color: C.emeraldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, '保证金峰值 $11.46\\%$ · $0$ 违约', 632, 280, {
              size: 11.6, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Interim Act 2 summary pill (yields cleanly to Act 3 closing banner at 0.675..0.700)
          var sumLineA = easeOutCubic(seg(p, 0.620, 0.655)) * (1 - easeInOutCubic(seg(p, 0.676, 0.698)));
          if (sumLineA > 0.01) {
            drawPill(ctx, 134, 338, 512, 34, 'rgba(247,183,49,0.48)', 10, act2A * sumLineA);
            root.drawMath(ctx, '收益更厚 · 回撤更浅 · 样本外夏普 $0.887$ · 全周期零违约', 390, 355, {
              size: 12.6, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.680..1.010): 稳健性高原 + 金色闭环定格
        // =====================================================================
        if (p >= 0.680) {
          var finIn = easeOutCubic(seg(p, 0.695, 0.760));
          var finSubIn = easeOutCubic(seg(p, 0.760, 0.830));

          if (finIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = finIn;

            var lineW = 310 * finIn;
            var lg = ctx.createLinearGradient(390 - lineW, 310, 390 + lineW, 310);
            lg.addColorStop(0, 'rgba(247,183,49,0)');
            lg.addColorStop(0.5, C.gold);
            lg.addColorStop(1, 'rgba(247,183,49,0)');
            ctx.strokeStyle = lg;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(390 - lineW, 310);
            ctx.lineTo(390 + lineW, 310);
            ctx.stroke();

            // Opaque dark closing synthesis card (strictly inside y <= 414)
            drawPill(ctx, 64, 324, 652, 86, 'rgba(247,183,49,0.58)', 12, finIn);

            drawFinaleCrest(ctx, 118, 367, 20, tSec, finIn);

            root.drawMath(ctx, 'Project V · 五阶段研究框架全景闭环', 416, 350, {
              size: 16.8, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            ctx.restore();
          }

          var fFlash = seg(p, 0.735, 0.815);
          if (fFlash > 0.01 && fFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, 118, 367, 32, fFlash, { color: C.gold, sparks: 10 });
          }
          if (fFlash > 0.01 && fFlash < 0.99 && typeof root.drawVignettePulse === 'function') {
            root.drawVignettePulse(ctx, WORLD_W, WORLD_H, Math.sin(fFlash * Math.PI) * 0.24, C.gold);
          }

          if (finSubIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = finSubIn;
            root.drawMath(ctx, '$\\pm 20\\%$ 参数高原 $0.576\\text{–}0.614$ · $\\mathrm{WS}\\le\\mathrm{RP}\\le\\mathrm{EEV}$ 零违约 · 严格样本外验真', 416, 386, {
              size: 11.4, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
