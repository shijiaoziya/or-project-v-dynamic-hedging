/**
 * Scene 72 (#w-sec54-five-stage-finale): 五阶段研究框架总览（汇报总结幕）
 * Section 5.4 — 3-Act, 22.0s 3Blue1Brown Presentation Finale
 *
 * 本幕唯一使命：串联五阶段端到端研究框架，收束 8.2 年全周期与 538 日严格样本外核心成绩单，金色定格总结。
 *
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.52, 11.4 s): 五阶段全系统串联发光流水线逐站亮起（① 锁仓定价 -> ② Chronos-2/FHS -> ③ DRO-CVaR/滞回 -> ④ 1亿零泄漏盯市 -> ⑤ 8.2年+538日 OOS）
 * Act 2 (p = 0.52..0.84,  7.0 s): 全片最终实证成绩单收束（1.94亿 vs 1.56亿, CAGR +8.73%, MaxDD -20.31% vs 基准 -23.63%, SR 0.614 / OOS 0.887, PBO 0.3571, DSR 0.6959, ADV 2.86%, 0 违约）
 * Act 3 (p = 0.84..1.00,  3.5 s): 金色定格总结（Project V · 五阶段研究汇报完毕）
 *
 * Registers: window.SCENE_STUDIO['w-sec54-five-stage-finale']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 22.0;

  var C = {
    bg: '#060910',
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

  // 6 fluent on-stage presenter subtitles covering [0.00, 1.01) seamlessly
  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.18,
      text: '最后用五阶段全景框架做个总结：从红利现货锁仓、期权定价与展期摩擦出发，把跨合约展期收益率误差压到 $10^{-12}$ 以下。'
    },
    {
      p0: 0.18, p1: 0.36,
      text: '第二、三阶段串联起 Chronos-2 LoRA 预测、300 情景生成，以及 616 变量 608 约束的两期 DRO-CVaR 与施密特滞回带。'
    },
    {
      p0: 0.36, p1: 0.52,
      text: '第四、五阶段经过 1 亿元零泄漏逐日盯市（资金守恒误差小于 $10^{-10}$）与 8.2 年全周期、538 日严格样本外检验，整条因果链路首尾贯通。'
    },
    {
      p0: 0.52, p1: 0.68,
      text: '看最终成绩单：期末净值 1.94 亿跑赢基准 1.56 亿（$+24.4\\%$），年化 $+8.73\\%$，最大回撤较裸现货的 $-23.63\\%$ 压低至 $-20.31\\%$。'
    },
    {
      p0: 0.68, p1: 0.84,
      text: '全样本夏普 0.614、严格样本外升至 0.887；PBO 0.3571、DSR 0.6959、ADV 峰值 2.86% 且全周期零违约。'
    },
    {
      p0: 0.84, p1: 1.01,
      text: '从现实约束出发、用数学建模破局、最后拿八年实盘检验——Project V 五阶段研究汇报完毕，谢谢各位老师同学！'
    }
  ];

  // Five-stage pipeline metadata (spacing 149px across x in [92, 688])
  var STAGES = [
    {
      idx: 0, x: 92, num: '①',
      color: C.cyan, bright: C.cyanBright,
      tOn: 0.025,
      label: '① 锁仓与定价摩擦',
      sub: '510880 + IH + BS',
      metric: '误差 $< 10^{-12}$'
    },
    {
      idx: 1, x: 241, num: '②',
      color: C.violet, bright: C.violetBright,
      tOn: 0.115,
      label: '② 预测与情景生成',
      sub: 'Chronos-2 LoRA',
      metric: 'Paired FHS ($S=300$)'
    },
    {
      idx: 2, x: 390, num: '③',
      color: C.gold, bright: C.goldBright,
      tOn: 0.205,
      label: '③ DRO-CVaR + 滞回',
      sub: '两期 SOCP + 施密特带',
      metric: '规模 $616 \\times 608$'
    },
    {
      idx: 3, x: 539, num: '④',
      color: C.emerald, bright: C.emeraldBright,
      tOn: 0.295,
      label: '④ 1 亿逐日盯市',
      sub: '日终零泄漏核算',
      metric: '守恒 $< 10^{-10}$'
    },
    {
      idx: 4, x: 688, num: '⑤',
      color: C.amber, bright: C.amberBright,
      tOn: 0.385,
      label: '⑤ 全周期与样本外',
      sub: '8.2 年 + 538 日 OOS',
      metric: 'CSCV-PBO + DSR'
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

  function drawSoftHalo(ctx, cx, cy, rx, ry, alpha) {
    if (alpha <= 0.01) return;
    var r = Math.max(rx, ry, 20);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / r, ry / r);
    var g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.76 * alpha).toFixed(3) + ')');
    g.addColorStop(0.6, 'rgba(6,9,16,' + (0.40 * alpha).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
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

  // Subtle glowing 5-node crest for Act 3 golden finale (NO boxes)
  function drawFinaleCrest(ctx, cx, cy, r, tSec, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    // Soft central radial gold bloom
    var bloom = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 2.4);
    bloom.addColorStop(0, 'rgba(247,183,49,0.24)');
    bloom.addColorStop(0.5, 'rgba(247,183,49,0.07)');
    bloom.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Outer & inner golden orbital rings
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

    // 5 stage constellation stars around ring + connecting pentagon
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

    for (var k = 0; k < 5; k++) {
      drawGlowNode(ctx, pts[k].x, pts[k].y, 5.2, pts[k].col, pts[k].br, 1.0, 1.0);
    }

    // Center crisp golden "V" emblem
    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 10);
    ctx.lineTo(cx, cy + 12);
    ctx.lineTo(cx + 11, cy - 10);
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

        // Uniform 780x440 world fit, zoom = 1.0
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle deep-space radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 215, 36, 390, 215, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // PERSISTENT 5-STAGE SPINE (Act 1 main y = 200 -> Act 2 mini header y = 44)
        // Retires cleanly before Act 3 crest takes over (p = 0.818..0.840)
        // =====================================================================
        var toHeaderU = easeInOutCubic(seg(p, 0.495, 0.540));
        var spineOut = 1 - easeInOutCubic(seg(p, 0.818, 0.840));
        var spineA = easeOutCubic(seg(p, 0.00, 0.035)) * spineOut;
        var spineY = lerp(202, 44, toHeaderU);
        var nodeR = lerp(14.5, 5.5, toHeaderU);

        if (spineA > 0.01) {
          ctx.save();
          ctx.globalAlpha = spineA;

          var xStart = STAGES[0].x;
          var xEnd = STAGES[4].x;
          var beamProg = easeInOutCubic(seg(p, 0.025, 0.420));
          var beamX = lerp(xStart, xEnd, beamProg);

          // Dim unlit backbone rail
          ctx.strokeStyle = 'rgba(100,116,139,0.28)';
          ctx.lineWidth = lerp(2.0, 1.1, toHeaderU);
          ctx.beginPath();
          ctx.moveTo(xStart, spineY);
          ctx.lineTo(xEnd, spineY);
          ctx.stroke();

          // Illuminated multi-stage gradient rail
          if (beamProg > 0.005) {
            var railGrad = ctx.createLinearGradient(xStart, spineY, xEnd, spineY);
            railGrad.addColorStop(0.00, C.cyan);
            railGrad.addColorStop(0.25, C.violet);
            railGrad.addColorStop(0.50, C.gold);
            railGrad.addColorStop(0.75, C.emerald);
            railGrad.addColorStop(1.00, C.amber);
            ctx.strokeStyle = railGrad;
            ctx.lineWidth = lerp(2.8, 1.4, toHeaderU);
            ctx.beginPath();
            ctx.moveTo(xStart, spineY);
            ctx.lineTo(beamX, spineY);
            ctx.stroke();

            // Traveling energy head during Act 1 sweep
            if (p < 0.445) {
              var pulseA = 1 - easeInOutCubic(seg(p, 0.415, 0.445));
              drawGlowNode(ctx, beamX, spineY, 4.2, C.ivory, C.ivory, 1.0, pulseA);
            }
          }

          // Five stage nodes along the spine
          for (var i = 0; i < STAGES.length; i++) {
            var stg = STAGES[i];
            var lit = easeOutCubic(seg(p, stg.tOn, stg.tOn + 0.045));
            drawGlowNode(ctx, stg.x, spineY, nodeR, stg.color, stg.bright, lit, 1.0);
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 1 (p = 0.00..0.52, 11.4 s): 五阶段全系统串联发光流水线
        // =====================================================================
        var act1TextOut = 1 - easeInOutCubic(seg(p, 0.492, 0.516));
        if (act1TextOut > 0.01 && p < 0.518) {
          ctx.save();
          ctx.globalAlpha = act1TextOut;

          // Subtle top eyebrow (NO title bar, NO box)
          var head1A = easeOutCubic(seg(p, 0.005, 0.040));
          if (head1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1TextOut * head1A;
            root.drawMath(ctx, 'Project V · 五阶段端到端研究框架', 390, 48, {
              size: 15.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Per-stage floating labels (cleanly above & below each node, 149px horizontal pitch)
          for (var si1 = 0; si1 < STAGES.length; si1++) {
            var node = STAGES[si1];
            var nA = easeOutCubic(seg(p, node.tOn, node.tOn + 0.050));
            if (nA <= 0.01) continue;

            ctx.save();
            ctx.globalAlpha = act1TextOut * nA;

            // Fine vertical connector hairlines (top & bottom)
            ctx.strokeStyle = hexToRgba(node.color, 0.45);
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(node.x, 182);
            ctx.lineTo(node.x, 154);
            ctx.moveTo(node.x, 222);
            ctx.lineTo(node.x, 244);
            ctx.stroke();

            // Above node: stage heading + technical engine
            root.drawMath(ctx, node.label, node.x, 114, {
              size: 11.8, color: node.bright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, node.sub, node.x, 140, {
              size: 10.6, color: C.text, align: 'center', baseline: 'middle'
            });

            // Below node: quantitative invariant / scale
            root.drawMath(ctx, node.metric, node.x, 260, {
              size: 11.0, color: node.bright, align: 'center', baseline: 'middle'
            });

            // Subtle spark flash on node ignition
            var flashP = seg(p, node.tOn, node.tOn + 0.055);
            if (flashP > 0.01 && flashP < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, node.x, 202, 26, flashP, {
                color: node.color, sparks: 6
              });
            }

            ctx.restore();
          }

          // Closed-loop return arc beneath Stage 5 -> Stage 1 once all 5 stages ignite (p = 0.425..0.515)
          var loopA = easeOutCubic(seg(p, 0.425, 0.460));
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

            // Tiny arrowhead arriving back at Stage 1
            ctx.fillStyle = C.goldBright;
            ctx.beginPath();
            ctx.moveTo(STAGES[0].x, 284);
            ctx.lineTo(STAGES[0].x + 2, 294);
            ctx.lineTo(STAGES[0].x + 10, 288);
            ctx.closePath();
            ctx.fill();

            drawSoftHalo(ctx, 390, 344, 155, 16, 0.8);
            root.drawMath(ctx, '严格因果零泄漏 · 全链路数值验真架构', 390, 344, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });

            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.52..0.84, 7.0 s): 全片最终实证成绩单收束
        // Pure typographic scorecard — ZERO PPT boxes, clean hairlines + comparative bars
        // =====================================================================
        var act2A = easeOutCubic(seg(p, 0.522, 0.555)) * (1 - easeInOutCubic(seg(p, 0.818, 0.840)));
        if (act2A > 0.01 && p >= 0.520 && p < 0.842) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // --- Top Row (y = 88..204): Final Wealth Comparison (Left) + CAGR & MaxDD (Right) ---
          var topRowA = easeOutCubic(seg(p, 0.526, 0.562));
          if (topRowA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * topRowA;

            // Left: 1.94 亿 vs 1.56 亿 (+24.4%) with clean comparative bars
            root.drawMath(ctx, '1 亿元初始资金 · 8.2 年期末净值', 66, 92, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$1.94$ 亿', 66, 126, {
              size: 24.0, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, 'vs 基准 $1.56$ 亿（$+24.4\\%$）', 166, 128, {
              size: 12.5, color: C.emeraldBright, align: 'left', baseline: 'middle'
            });

            // Clean comparative horizontal bars (Project V 1.94 vs Spot 1.56)
            var barGrow = easeOutCubic(seg(p, 0.540, 0.600));
            var barX = 66;
            var barMaxW = 282;
            var wHero = barMaxW * barGrow;
            var wBase = barMaxW * (1.56 / 1.94) * barGrow;

            // Project V gold gradient bar
            var gBar = ctx.createLinearGradient(barX, 158, barX + barMaxW, 158);
            gBar.addColorStop(0, C.gold);
            gBar.addColorStop(1, C.goldBright);
            ctx.fillStyle = gBar;
            ctx.fillRect(barX, 154, wHero, 8);
            root.drawMath(ctx, 'Project V', barX + barMaxW + 8, 158, {
              size: 10.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });

            // Unhedged baseline slate bar
            ctx.fillStyle = 'rgba(148,163,184,0.48)';
            ctx.fillRect(barX, 174, wBase, 7);
            root.drawMath(ctx, '未对冲现货', barX + barMaxW + 8, 178, {
              size: 10.5, color: C.muted, align: 'left', baseline: 'middle'
            });

            // Right: CAGR +8.73% vs +5.74% AND MaxDD -20.31% vs -23.63%
            // Subtle vertical divider at x = 444
            ctx.strokeStyle = 'rgba(148,163,184,0.20)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(444, 86);
            ctx.lineTo(444, 192);
            ctx.stroke();

            root.drawMath(ctx, '复合年化收益 CAGR', 474, 92, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$+8.73\\%$', 474, 122, {
              size: 20.0, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, 'vs 基准 $+5.74\\%$', 574, 124, {
              size: 12.0, color: C.slateBright, align: 'left', baseline: 'middle'
            });

            root.drawMath(ctx, '全周期最大回撤 MaxDD', 474, 156, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$-20.31\\%$', 474, 184, {
              size: 19.5, color: C.emeraldBright, align: 'left', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, 'vs 基准 $-23.63\\%$', 586, 186, {
              size: 12.0, color: C.slateBright, align: 'left', baseline: 'middle'
            });

            ctx.restore();
          }

          // Subtle horizontal separator hairline at y = 220
          var divA = easeOutCubic(seg(p, 0.595, 0.625));
          if (divA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * divA * 0.35;
            var hSep = ctx.createLinearGradient(56, 220, 724, 220);
            hSep.addColorStop(0, 'rgba(148,163,184,0)');
            hSep.addColorStop(0.5, C.gold);
            hSep.addColorStop(1, 'rgba(148,163,184,0)');
            ctx.strokeStyle = hSep;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(56, 220);
            ctx.lineTo(724, 220);
            ctx.stroke();
            ctx.restore();
          }

          // --- Bottom Row (y = 248..330): Three Independent Audit Pillars ---
          // Pillar 1 (x = 148): Sharpe 0.614 / Strict OOS 0.887
          var p1A = easeOutCubic(seg(p, 0.615, 0.655));
          if (p1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * p1A;
            root.drawMath(ctx, '风险调整收益', 148, 250, {
              size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\text{SR} = 0.614$', 148, 282, {
              size: 18.0, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, 'Strict OOS：$0.887$', 148, 314, {
              size: 13.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Pillar 2 (x = 390): PBO 0.3571 & DSR 0.6959
          var p2A = easeOutCubic(seg(p, 0.660, 0.700));
          if (p2A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * p2A;
            ctx.strokeStyle = 'rgba(148,163,184,0.18)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(272, 244);
            ctx.lineTo(272, 326);
            ctx.stroke();

            root.drawMath(ctx, '防过拟合双验真', 390, 250, {
              size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\text{PBO} = 0.3571$', 390, 282, {
              size: 17.5, color: C.cyanBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, '$\\text{DSR} = 0.6959$', 390, 314, {
              size: 13.0, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Pillar 3 (x = 632): ADV 2.86% < 10% & 0 Violations
          var p3A = easeOutCubic(seg(p, 0.705, 0.745));
          if (p3A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * p3A;
            ctx.strokeStyle = 'rgba(148,163,184,0.18)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(508, 244);
            ctx.lineTo(508, 326);
            ctx.stroke();

            root.drawMath(ctx, '实盘容量与数学铁律', 632, 250, {
              size: 11.5, color: C.muted, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\text{ADV}\\ 2.86\\% < 10\\%$', 632, 282, {
              size: 16.5, color: C.emeraldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            root.drawMath(ctx, '$\\text{WS} \\le \\text{RP} \\le \\text{EEV}$ · $0$ 违约', 632, 314, {
              size: 12.2, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Bottom closing summary line (y = 376)
          var sumLineA = easeOutCubic(seg(p, 0.745, 0.785));
          if (sumLineA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * sumLineA;
            root.drawMath(ctx, '收益更厚 · 回撤更浅 · 样本外更强 · 全周期零违约', 390, 376, {
              size: 13.5, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.84..1.00, 3.5 s): 金色定格总结
        // =====================================================================
        if (p >= 0.842) {
          var finIn = easeOutCubic(seg(p, 0.844, 0.885));
          var finSubIn = easeOutCubic(seg(p, 0.875, 0.915));
          var finFootIn = easeOutCubic(seg(p, 0.905, 0.945));

          // Golden 5-stage orbital crest centered at (390, 146)
          drawFinaleCrest(ctx, 390, 146, 48, tSec, finIn);

          // Subtle golden lock flash & vignette pulse (p = 0.858..0.925)
          var fFlash = seg(p, 0.858, 0.925);
          if (fFlash > 0.01 && fFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, 390, 146, 62, fFlash, { color: C.gold, sparks: 14 });
          }
          if (fFlash > 0.01 && fFlash < 0.99 && typeof root.drawVignettePulse === 'function') {
            root.drawVignettePulse(ctx, WORLD_W, WORLD_H, Math.sin(fFlash * Math.PI) * 0.34, C.gold);
          }

          // Main Finale Heading — Project V · 五阶段研究汇报完毕
          if (finIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = finIn;
            root.drawMath(ctx, 'Project V · 五阶段研究汇报完毕', 390, 246, {
              size: 21.0, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
            });
            ctx.restore();
          }

          // Clean golden hairline rule
          if (finSubIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = finSubIn;
            var lineW = 240 * finSubIn;
            var lg = ctx.createLinearGradient(390 - lineW, 282, 390 + lineW, 282);
            lg.addColorStop(0, 'rgba(247,183,49,0)');
            lg.addColorStop(0.5, C.gold);
            lg.addColorStop(1, 'rgba(247,183,49,0)');
            ctx.strokeStyle = lg;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(390 - lineW, 282);
            ctx.lineTo(390 + lineW, 282);
            ctx.stroke();

            root.drawMath(ctx, '锁仓定锚 · 智能预测 · 分布鲁棒 · 精确盯市 · 样本外验真', 390, 314, {
              size: 13.0, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Compact golden quantitative signature
          if (finFootIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = finFootIn;
            root.drawMath(ctx, '$1.94$ 亿期末净值 · $\\text{SR}\\ 0.614$ / $\\text{OOS}\\ 0.887$ · $0$ 违约', 390, 354, {
              size: 12.5, color: C.gold, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
