/**
 * Scene 75 (#w-dro-efficient-frontier): 多模型有效前沿对比与帕累托支配
 * Section 5.3.5 — 3-Act, 24.0s Multi-Frontier Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Traditional baseline frontiers (SAA+MV, GJR-GARCH+MV, Chronos-Bolt+CVaR <= +3.08%) & No_Hedge spot benchmark
 * Act 2 (p = 0.340..0.680): Single-period Chronos-2 LoRA + DRO-CVaR frontier (rho = 0..0.08, elbow rho = 0.05: +5.87%, SR 0.461 / OOS 0.875)
 * Act 3 (p = 0.680..1.010): Two-period DRO + hysteresis golden frontier (elbow rho = 0.05: +8.73%, SR 0.614 / OOS 0.887) & Pareto dominance
 *
 * Toggleable view: 全样本对比 (1,995日) vs 严格 OOS (538日)
 * Registers: window.SCENE_STUDIO['w-dro-efficient-frontier']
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
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.44)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    gold: '#f7b731',
    goldBright: '#fde68a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    amber: '#fb923c',
    amberBright: '#fdba74',
    ivory: '#f8fafc',
    slate: '#cbd5e1',
    muted: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在年化波动率与年化净收益平面上，传统对比前沿（SAA+MV、GJR-GARCH+MV 与 Chronos-Bolt+CVaR）全样本收益上限均受困于 $+3.08\\%$ 以下；无对冲红利底仓虽达 $+5.74\\%$，但波动率高达 $17.10\\%$（$\\mathrm{SR}=0.412$）。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '引入 Chronos-2 LoRA 与分布鲁棒 DRO 后，单期前沿随 $\\rho$ 从 $0$ 增至 $0.08$ 呈倒 U 形拐点，在 $\\rho=0.05$ 处抬升至 $+5.87\\%$（波动率降至 $14.74\\%$、$\\mathrm{SR}=0.461$，严格样本外 $\\mathrm{SR}=0.875$）。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '进一步叠加两期前瞻滚动与非对称滞回带后，两期 DRO 前沿整体跃升至所有基准与单期前沿左上方，在 $\\rho=0.05$ 拐点录得全样本 $+8.73\\%$（$\\mathrm{SR}=0.614$）与严格样本外 $\\mathrm{SR}=0.887$ 的帕累托支配优势。'
    }
  ];

  // Real empirical frontier tables (docs/study_guide.md §5.3.5)
  var VIEWS = {
    full: {
      volMin: 11.8,
      volMax: 17.6,
      retMin: -1.4,
      retMax: 9.8,
      volTicks: [12.5, 14.0, 15.5, 17.0],
      retTicks: [0, 3, 6, 9],
      baselines: [
        {
          name: 'SAA + MV',
          col: C.violet,
          bright: C.violetBright,
          pts: [
            { vol: 12.27, ret: 1.39 },
            { vol: 12.30, ret: 2.60 },
            { vol: 12.85, ret: 2.86 },
            { vol: 15.17, ret: 2.80 }
          ],
          lblAt: { vol: 15.26, ret: 2.80 }
        },
        {
          name: 'GJR-GARCH + MV',
          col: C.amber,
          bright: C.amberBright,
          pts: [
            { vol: 12.62, ret: -0.62 },
            { vol: 12.60, ret: 0.52 },
            { vol: 12.57, ret: 1.05 },
            { vol: 13.09, ret: 2.54 },
            { vol: 14.19, ret: 2.85 }
          ],
          lblAt: { vol: 14.28, ret: 1.50 }
        },
        {
          name: 'Chronos-Bolt + CVaR',
          col: C.crimson,
          bright: C.crimsonBright,
          pts: [
            { vol: 12.77, ret: -0.96 },
            { vol: 12.71, ret: -0.09 },
            { vol: 12.69, ret: 0.79 },
            { vol: 12.78, ret: 1.36 },
            { vol: 13.34, ret: 3.08 }
          ],
          lblAt: { vol: 13.02, ret: -0.82 }
        }
      ],
      frontier: [
        { rho: 0.000, vol: 12.62, ret: 0.75, sr: 0.122, tag: 'ρ=0' },
        { rho: 0.005, vol: 12.69, ret: 1.39, sr: 0.172, tag: '' },
        { rho: 0.010, vol: 12.77, ret: 1.62, sr: 0.189, tag: '' },
        { rho: 0.020, vol: 13.29, ret: 1.78, sr: 0.199, tag: '' },
        { rho: 0.030, vol: 13.76, ret: 3.35, sr: 0.308, tag: '' },
        { rho: 0.040, vol: 14.35, ret: 4.67, sr: 0.390, tag: '' },
        { rho: 0.050, vol: 14.74, ret: 5.87, sr: 0.461, tag: '单期 DRO ρ=0.05 (SR 0.461)' },
        { rho: 0.080, vol: 16.04, ret: 6.05, sr: 0.447, tag: 'ρ=0.08' }
      ],
      noHedge: { vol: 17.10, ret: 5.74, sr: 0.412, text: '无对冲基准 (SR 0.412)' },
      twoPeriodFrontier: [
        { rho: 0.000, vol: 12.75, ret: 0.67, sr: 0.116, tag: '' },
        { rho: 0.005, vol: 12.77, ret: 2.00, sr: 0.219, tag: '' },
        { rho: 0.010, vol: 13.11, ret: 1.47, sr: 0.177, tag: '' },
        { rho: 0.020, vol: 13.68, ret: 2.74, sr: 0.266, tag: '' },
        { rho: 0.030, vol: 14.48, ret: 4.88, sr: 0.402, tag: '' },
        { rho: 0.040, vol: 15.06, ret: 7.91, sr: 0.581, tag: '' },
        { rho: 0.050, vol: 15.63, ret: 8.73, sr: 0.614, tag: '两期 DRO ρ=0.05 (SR 0.614) ★' },
        { rho: 0.060, vol: 15.98, ret: 7.50, sr: 0.533, tag: '' },
        { rho: 0.080, vol: 16.79, ret: 5.46, sr: 0.401, tag: '两期 ρ=0.08' }
      ],
      champ: { vol: 15.63, ret: 8.73, sr: 0.614, text: '两期 DRO ρ=0.05 · SR 0.614 ★' }
    },
    oos: {
      volMin: 12.4,
      volMax: 16.8,
      retMin: 0.0,
      retMax: 15.6,
      volTicks: [13.0, 14.0, 15.0, 16.0],
      retTicks: [0, 5, 10, 15],
      baselines: [],
      frontier: [
        { rho: 0.000, vol: 12.76, ret: 0.72,  sr: 0.120, tag: 'ρ=0' },
        { rho: 0.005, vol: 13.07, ret: 1.80,  sr: 0.202, tag: '' },
        { rho: 0.010, vol: 13.42, ret: 3.76,  sr: 0.342, tag: '' },
        { rho: 0.020, vol: 14.73, ret: 5.72,  sr: 0.451, tag: '' },
        { rho: 0.030, vol: 15.25, ret: 10.19, sr: 0.713, tag: '' },
        { rho: 0.040, vol: 15.54, ret: 12.53, sr: 0.837, tag: '' },
        { rho: 0.050, vol: 15.66, ret: 13.29, sr: 0.875, tag: '单期 ρ=0.05 (OOS SR 0.875)' },
        { rho: 0.080, vol: 15.95, ret: 13.50, sr: 0.874, tag: 'ρ=0.08' }
      ],
      twoPeriodFrontier: [
        { rho: 0.000, vol: 12.85, ret: 0.25,  sr: 0.084, tag: '' },
        { rho: 0.005, vol: 12.98, ret: 2.80,  sr: 0.278, tag: '' },
        { rho: 0.010, vol: 14.24, ret: 3.41,  sr: 0.307, tag: '' },
        { rho: 0.020, vol: 14.97, ret: 10.39, sr: 0.736, tag: '' },
        { rho: 0.030, vol: 15.41, ret: 11.70, sr: 0.796, tag: '' },
        { rho: 0.040, vol: 15.76, ret: 13.61, sr: 0.889, tag: '' },
        { rho: 0.050, vol: 15.81, ret: 13.61, sr: 0.887, tag: '两期 DRO ρ=0.05 (OOS SR 0.887) ★' },
        { rho: 0.060, vol: 15.85, ret: 13.76, sr: 0.893, tag: '' },
        { rho: 0.080, vol: 16.25, ret: 12.34, sr: 0.797, tag: '两期 ρ=0.08' }
      ],
      noHedge: { vol: 16.30, ret: 12.28, sr: 0.793, text: '无对冲基准 (OOS SR 0.793)' },
      champ: { vol: 15.81, ret: 13.61, sr: 0.887, text: '两期 DRO ρ=0.05 · OOS SR 0.887 ★' }
    }
  };

  var CTRL_STYLE_DONE = false;
  function ensureCtrlStyles() {
    if (CTRL_STYLE_DONE || typeof document === 'undefined') return;
    CTRL_STYLE_DONE = true;
    if (document.getElementById('s75-ef-ctrl-style')) return;
    var st = document.createElement('style');
    st.id = 's75-ef-ctrl-style';
    st.textContent = [
      '.s75-ctrl-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 12px;background:rgba(15,23,42,0.92);border-top:1px solid rgba(148,163,184,0.16);font-family:' + SANS + ';}',
      '.s75-pill-grp{display:flex;align-items:center;gap:6px;}',
      '.s75-pill{appearance:none;border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.80);color:#94a3b8;font-size:11px;font-weight:600;padding:3px 10px;border-radius:999px;cursor:pointer;transition:all 0.16s ease;}',
      '.s75-pill.is-active{border-color:#22d3ee;color:#67e8f9;background:rgba(34,211,238,0.16);}',
      '.s75-note{font-size:10px;font-family:' + MONO + ';color:#64748b;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function drawText(ctx, txt, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'normal') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.slate;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.alpha !== undefined) ctx.globalAlpha *= clamp01(o.alpha);
    ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function drawPill(ctx, x, y, w, h, stroke, r, alpha) {
    var rad = Math.min(r || 6, w * 0.5, h * 0.5);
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 2) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.42);
    var hw = hl * 0.46;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.8;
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

  root.SCENE_STUDIO['w-dro-efficient-frontier'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var activeView = 'full';

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      buildControls: function (stage, _st, renderNow) {
        if (typeof document === 'undefined') return null;
        ensureCtrlStyles();
        var bar = document.createElement('div');
        bar.className = 's75-ctrl-bar';
        var grp = document.createElement('div');
        grp.className = 's75-pill-grp';
        var bFull = document.createElement('button');
        bFull.type = 'button';
        bFull.className = 's75-pill is-active';
        bFull.textContent = '全样本对比 (1,995日)';
        var bOos = document.createElement('button');
        bOos.type = 'button';
        bOos.className = 's75-pill';
        bOos.textContent = '严格 OOS (538日)';
        bFull.addEventListener('click', function () {
          activeView = 'full';
          bFull.classList.add('is-active');
          bOos.classList.remove('is-active');
          renderNow();
        });
        bOos.addEventListener('click', function () {
          activeView = 'oos';
          bOos.classList.add('is-active');
          bFull.classList.remove('is-active');
          renderNow();
        });
        grp.appendChild(bFull);
        grp.appendChild(bOos);
        var note = document.createElement('span');
        note.className = 's75-note';
        note.textContent = '数据来源：实证回测有效前沿（1,995日全样本 / 538日严格 OOS）';
        bar.appendChild(grp);
        bar.appendChild(note);
        stage.appendChild(bar);
        return bar;
      },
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

        var V = VIEWS[activeView] || VIEWS.full;
        var px = 74;
        var py = 36;
        var pw = 664;
        var ph = 338;

        function xVol(v) { return px + ((v - V.volMin) / (V.volMax - V.volMin)) * pw; }
        function yRet(r) { return py + ph - ((r - V.retMin) / (V.retMax - V.retMin)) * ph; }

        // 1. Background gridlines & open axes
        for (var rt = 0; rt < V.retTicks.length; rt++) {
          var rv = V.retTicks[rt];
          var yr = yRet(rv);
          ctx.strokeStyle = rv === 0 ? C.axis : C.grid;
          ctx.lineWidth = rv === 0 ? 1.2 : 0.9;
          ctx.beginPath();
          ctx.moveTo(px, yr);
          ctx.lineTo(px + pw, yr);
          ctx.stroke();
          drawText(ctx, rv + '%', px - 10, yr, { size: 10.4, color: rv === 0 ? C.slate : C.muted, align: 'right', mono: true });
        }
        for (var vt = 0; vt < V.volTicks.length; vt++) {
          var vv = V.volTicks[vt];
          var xv = xVol(vv);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(xv, py);
          ctx.lineTo(xv, py + ph);
          ctx.stroke();
          drawText(ctx, vv.toFixed(1) + '%', xv, py + ph + 16, { size: 10.4, color: C.muted, align: 'center', mono: true });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + ph);
        ctx.lineTo(px + pw, py + ph);
        ctx.stroke();

        drawText(ctx, '年化净收益', px - 8, py - 12, { size: 10.6, color: C.ivory, align: 'right', weight: 'bold' });
        drawText(ctx, '年化波动率 σ（风险越低越靠左，收益越高越靠上）', px + pw * 0.5, py + ph + 35, { size: 10.8, color: C.slate, align: 'center' });

        // =====================================================================
        // ACT 1 (p = 0.000..0.340): Competing Baselines + No_Hedge Spot Benchmark
        // =====================================================================
        var baseA = easeOutCubic(seg(p, 0.030, 0.250));
        if (V.baselines.length > 0 && baseA > 0.02) {
          for (var bi = 0; bi < V.baselines.length; bi++) {
            var bl = V.baselines[bi];
            ctx.save();
            ctx.globalAlpha *= baseA * 0.88;
            setDash(ctx, [5, 4]);
            ctx.strokeStyle = bl.col;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            for (var pi2 = 0; pi2 < bl.pts.length; pi2++) {
              var bp = bl.pts[pi2];
              if (pi2 === 0) ctx.moveTo(xVol(bp.vol), yRet(bp.ret));
              else ctx.lineTo(xVol(bp.vol), yRet(bp.ret));
            }
            ctx.stroke();
            setDash(ctx, []);
            for (var pi3 = 0; pi3 < bl.pts.length; pi3++) {
              var bp3 = bl.pts[pi3];
              ctx.beginPath();
              ctx.arc(xVol(bp3.vol), yRet(bp3.ret), 2.8, 0, Math.PI * 2);
              ctx.fillStyle = bl.bright;
              ctx.fill();
            }
            drawText(ctx, bl.name, xVol(bl.lblAt.vol), yRet(bl.lblAt.ret), {
              size: 9.4, color: bl.bright, align: 'left', weight: 'bold'
            });
            ctx.restore();
          }
        }

        // Unhedged Spot Benchmark diamond (enters in Act 1, stays visible)
        var nhA = easeOutCubic(seg(p, 0.160, 0.300));
        var nhX = xVol(V.noHedge.vol);
        var nhY = yRet(V.noHedge.ret);
        if (nhA > 0.01) {
          ctx.save();
          ctx.globalAlpha *= nhA;
          ctx.fillStyle = C.slate;
          ctx.beginPath();
          ctx.moveTo(nhX, nhY - 6.5);
          ctx.lineTo(nhX + 6.5, nhY);
          ctx.lineTo(nhX, nhY + 6.5);
          ctx.lineTo(nhX - 6.5, nhY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.340..0.680): Single-Period DRO Frontier (rho = 0..0.08)
        // =====================================================================
        var fProg = easeOutCubic(seg(p, 0.350, 0.620));
        var pts = V.frontier;
        var spOptPt = null;
        if (fProg > 0.01) {
          var maxIdx = fProg * (pts.length - 1);
          ctx.save();
          ctx.strokeStyle = C.cyanBright;
          ctx.lineWidth = 3.0;
          ctx.shadowColor = 'rgba(34,211,238,0.45)';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          for (var i = 0; i < pts.length; i++) {
            var pt = pts[i];
            if (i === 0) ctx.moveTo(xVol(pt.vol), yRet(pt.ret));
            else if (i <= maxIdx) ctx.lineTo(xVol(pt.vol), yRet(pt.ret));
            else {
              var pr = pts[i - 1];
              var fr = maxIdx - (i - 1);
              if (fr > 0) ctx.lineTo(xVol(lerp(pr.vol, pt.vol, fr)), yRet(lerp(pr.ret, pt.ret, fr)));
              break;
            }
          }
          ctx.stroke();
          ctx.restore();

          for (var di = 0; di < pts.length; di++) {
            if (di > maxIdx + 0.04) break;
            var dp = pts[di];
            var dx = xVol(dp.vol);
            var dy = yRet(dp.ret);
            var isOpt = dp.rho === 0.05;
            if (isOpt) spOptPt = { x: dx, y: dy, tag: dp.tag };
            ctx.beginPath();
            ctx.arc(dx, dy, isOpt ? 6.0 : 3.4, 0, Math.PI * 2);
            ctx.fillStyle = isOpt ? C.emeraldBright : C.cyan;
            ctx.fill();
            if (isOpt) {
              ctx.strokeStyle = C.ivory;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            } else if (dp.tag) {
              var lblX = dp.rho === 0 ? dx - 16 : dx - 4;
              var lblY = dp.rho === 0 ? dy - 4 : dy + 16;
              drawText(ctx, dp.tag, lblX, lblY, {
                size: 9.4, color: C.cyanBright, align: 'right', weight: '600'
              });
            }
          }
        }

        // =====================================================================
        // ACT 3 (p = 0.680..1.010): Two-Period DRO + Hysteresis Golden Frontier
        // =====================================================================
        var chA = easeOutCubic(seg(p, 0.685, 0.900));
        var tpOptPt = null;
        if (chA > 0.02) {
          var pts2 = V.twoPeriodFrontier || [];
          if (pts2.length > 0) {
            var maxIdx2 = chA * (pts2.length - 1);
            ctx.save();
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 3.4;
            ctx.shadowColor = 'rgba(247,183,49,0.52)';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            for (var i2 = 0; i2 < pts2.length; i2++) {
              var pt2 = pts2[i2];
              if (i2 === 0) ctx.moveTo(xVol(pt2.vol), yRet(pt2.ret));
              else if (i2 <= maxIdx2) ctx.lineTo(xVol(pt2.vol), yRet(pt2.ret));
              else {
                var pr2 = pts2[i2 - 1];
                var fr2 = maxIdx2 - (i2 - 1);
                if (fr2 > 0) ctx.lineTo(xVol(lerp(pr2.vol, pt2.vol, fr2)), yRet(lerp(pr2.ret, pt2.ret, fr2)));
                break;
              }
            }
            ctx.stroke();
            ctx.restore();

            for (var di2 = 0; di2 < pts2.length; di2++) {
              if (di2 > maxIdx2 + 0.04) break;
              var dp2 = pts2[di2];
              var dx2 = xVol(dp2.vol);
              var dy2 = yRet(dp2.ret);
              var isPeak2 = dp2.rho === 0.05;
              if (isPeak2) tpOptPt = { x: dx2, y: dy2 };
              ctx.beginPath();
              ctx.arc(dx2, dy2, isPeak2 ? 6.8 : 3.4, 0, Math.PI * 2);
              ctx.fillStyle = isPeak2 ? C.goldBright : C.gold;
              ctx.fill();
              if (isPeak2) {
                ctx.strokeStyle = C.ivory;
                ctx.lineWidth = 1.8;
                ctx.stroke();
              } else if (dp2.tag) {
                drawText(ctx, dp2.tag, dx2 - 6, dy2 + 14, {
                  size: 9.2, color: C.goldBright, align: 'right', weight: '600'
                });
              }
            }
          }
        }

        // Pareto upgrade arrow (Full view: from Single-Period rho=0.05 up to Two-Period rho=0.05)
        var arrA = easeOutCubic(seg(p, 0.870, 0.940));
        if (arrA > 0.01 && activeView === 'full' && spOptPt && tpOptPt) {
          ctx.save();
          ctx.globalAlpha *= arrA * 0.85;
          setDash(ctx, [4, 3]);
          drawArrow(ctx, spOptPt.x + 8, spOptPt.y - 8, tpOptPt.x - 8, tpOptPt.y + 8, C.goldBright, 1.7, 8);
          setDash(ctx, []);
          ctx.restore();
        }

        // =====================================================================
        // DRAW ALL OPAQUE PILLS & LEGEND LAST (Zero curve/axis overlap!)
        // =====================================================================

        // Top-left Legend Pill (x = 84..288, y = 44..116)
        drawPill(ctx, px + 10, py + 8, 204, 72, 'rgba(148,163,184,0.32)', 7);
        drawText(ctx, '━━★  两期 DRO + 滞回前沿', px + 20, py + 23, { size: 9.8, color: C.goldBright, align: 'left', weight: 'bold' });
        drawText(ctx, '━━   单期 DRO 前沿 (ρ = 0..0.08)', px + 20, py + 43, { size: 9.5, color: C.cyanBright, align: 'left', weight: 'bold' });
        drawText(ctx, '┄┄   SAA+MV / GJR / Bolt+CVaR', px + 20, py + 63, { size: 9.2, color: C.amberBright, align: 'left' });

        // 1. No_Hedge callout pill (drawn straight below diamond in clear zone)
        if (nhA > 0.05) {
          var nhPillX = activeView === 'oos' ? 542 : 566;
          var nhPillY = activeView === 'oos' ? 236 : 244;
          var nhPillW = activeView === 'oos' ? 188 : 166;
          ctx.save();
          ctx.globalAlpha *= nhA * 0.72;
          setDash(ctx, [3, 3]);
          ctx.strokeStyle = C.slate;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(nhX, nhY + 8);
          ctx.lineTo(nhX, nhPillY);
          ctx.stroke();
          setDash(ctx, []);
          ctx.restore();

          drawPill(ctx, nhPillX, nhPillY, nhPillW, 24, 'rgba(148,163,184,0.55)', 6, nhA);
          drawText(ctx, V.noHedge.text, nhPillX + nhPillW * 0.5, nhPillY + 12, {
            size: 9.8, color: C.slate, align: 'center', weight: 'bold', alpha: nhA
          });
        }

        // 2. Single-Period rho=0.05 elbow pill (placed strictly clear of golden two-period curve!)
        if (spOptPt) {
          var spPillX = activeView === 'oos' ? 524 : 434;
          var spPillY = activeView === 'oos' ? 184 : 198;
          var spPillW = 200;
          ctx.save();
          ctx.strokeStyle = 'rgba(52,211,153,0.72)';
          ctx.lineWidth = 1.1;
          setDash(ctx, [3, 3]);
          ctx.beginPath();
          if (activeView === 'oos') {
            ctx.moveTo(spOptPt.x, spOptPt.y + 7);
            ctx.lineTo(spOptPt.x, spPillY);
          } else {
            ctx.moveTo(spOptPt.x + 5, spOptPt.y + 5);
            ctx.lineTo(spPillX + 16, spPillY);
          }
          ctx.stroke();
          setDash(ctx, []);
          ctx.restore();

          drawPill(ctx, spPillX, spPillY, spPillW, 26, 'rgba(52,211,153,0.78)', 6);
          drawText(ctx, spOptPt.tag, spPillX + spPillW * 0.5, spPillY + 13, {
            size: 9.8, color: C.emeraldBright, align: 'center', weight: 'bold'
          });
        }

        // 3. Two-Period rho=0.05 peak pill (clear of top-left legend by >=44px in OOS & >=240px in Full)
        if (tpOptPt) {
          var tpPillW = activeView === 'oos' ? 234 : 208;
          var tpPillX = activeView === 'oos' ? (tpOptPt.x - tpPillW - 22) : 528;
          var tpPillY = activeView === 'oos' ? 46 : 38;
          ctx.save();
          ctx.strokeStyle = 'rgba(247,183,49,0.82)';
          ctx.lineWidth = 1.2;
          setDash(ctx, [3, 3]);
          ctx.beginPath();
          if (activeView === 'oos') {
            ctx.moveTo(tpPillX + tpPillW, tpPillY + 13);
            ctx.lineTo(tpOptPt.x - 7, tpOptPt.y);
          } else {
            ctx.moveTo(tpPillX, tpPillY + 13);
            ctx.lineTo(tpOptPt.x + 6, tpOptPt.y - 3);
          }
          ctx.stroke();
          setDash(ctx, []);
          ctx.restore();

          drawPill(ctx, tpPillX, tpPillY, tpPillW, 26, 'rgba(247,183,49,0.88)', 6);
          drawText(ctx, V.champ.text, tpPillX + tpPillW * 0.5, tpPillY + 13, {
            size: 10.2, color: C.goldBright, align: 'center', weight: 'bold'
          });
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
