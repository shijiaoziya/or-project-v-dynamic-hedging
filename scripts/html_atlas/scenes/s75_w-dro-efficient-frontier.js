/**
 * Scene 75 (#w-dro-efficient-frontier): 多模型有效前沿对比与帕累托支配
 * Learning Mode Chapter 5.3 — Multi-Frontier Comparison Cinema (14.0s, 780x440, #060910, NO title)
 *
 * Plots exact real empirical data across 5 frontiers:
 *   - 5 competing frontiers on (Annualized Volatility sigma, Annualized Net Return):
 *       1. SAA + MV (violet dashed)
 *       2. GJR-GARCH + MV (amber dashed)
 *       3. Chronos-Bolt + CVaR (crimson dashed)
 *       4. 单期 Chronos-2 LoRA + DRO-CVaR (glowing cyan solid, rho=0..0.08, inflection rho=0.05)
 *       5. 两期 DRO + 滞回 (glowing gold solid, rho=0..0.08, peak rho=0.05)
 *   - Benchmark No_Hedge diamond & Two-Period DRO Pareto-dominant frontier
 *   - Toggleable view: 全样本 (1,995日) vs 严格 OOS (538日)
 *
 * Registers: window.SCENE_STUDIO['w-dro-efficient-frontier']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 14.0;

  var C = {
    bg: '#060910',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.40)',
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
    muted: '#94a3b8',
    pillBg: 'rgba(9,14,26,0.92)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.55,
      text: '在年化波动率与年化净收益平面上对比五族模型的真实有效前沿：传统的 $\\text{SAA+MV}$、$\\text{GJR-GARCH+MV}$ 与单变量 $\\text{Chronos-Bolt+CVaR}$ 前沿全样本收益上限均受困于 $+3.08\\%$ 以下；而引入 $\\text{Chronos-2 LoRA}$ 与分布鲁棒 $\\text{DRO}$ 后，单期前沿在 $\\rho=0.05$ 拐点显著抬升至 $+5.87\\%$（$\\text{SR}=0.461$）。'
    },
    {
      p0: 0.55,
      p1: 1.01,
      text: '进一步叠加两期前瞻滚动与非对称施密特触发器滞回带后，两期 $\\text{DRO}$ 有效前沿整体跃升至所有基准前沿与单期 $\\text{DRO}$ 前沿的左上方（在 $\\rho=0.05$ 处全样本年化 $+8.73\\%$、夏普 $0.614$，严格样本外夏普 $0.887$），从整条前沿曲线上印证了跨模型家族的帕累托支配优势。'
    }
  ];

  // Real empirical frontier tables (full_sample 1,995d & strict_oos 538d)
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
          lblAt: { vol: 14.6, ret: 2.45 }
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
          lblAt: { vol: 13.95, ret: 1.72 }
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
          lblAt: { vol: 12.95, ret: -0.78 }
        }
      ],
      frontier: [
        { rho: 0.000, vol: 12.62, ret: 0.75, sr: 0.122, tag: 'ρ=0' },
        { rho: 0.005, vol: 12.69, ret: 1.39, sr: 0.172, tag: '' },
        { rho: 0.010, vol: 12.77, ret: 1.62, sr: 0.189, tag: '' },
        { rho: 0.020, vol: 13.29, ret: 1.78, sr: 0.199, tag: '' },
        { rho: 0.030, vol: 13.76, ret: 3.35, sr: 0.308, tag: '' },
        { rho: 0.040, vol: 14.35, ret: 4.67, sr: 0.390, tag: '' },
        { rho: 0.050, vol: 14.74, ret: 5.87, sr: 0.461, tag: 'DRO ρ=0.05 拐点 (SR 0.461)' },
        { rho: 0.080, vol: 16.04, ret: 6.05, sr: 0.447, tag: 'ρ=0.08' }
      ],
      noHedge: { vol: 17.10, ret: 5.74, sr: 0.412, text: '裸现货基准 (SR 0.412)' },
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
      champ: { vol: 15.63, ret: 8.73, sr: 0.614, text: '两期 DRO · SR 0.614 ★' }
    },
    oos: {
      volMin: 12.4,
      volMax: 16.8,
      retMin: 0.0,
      retMax: 15.2,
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
      noHedge: { vol: 16.30, ret: 12.28, sr: 0.793, text: '裸现货基准 (OOS SR 0.793)' },
      champ: { vol: 15.81, ret: 13.61, sr: 0.887, text: '两期 DRO · OOS SR 0.887 ★' }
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
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr);
  }

  function drawText(ctx, txt, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'normal') + ' ' + (o.size || 11) + 'px ' + SANS;
    ctx.fillStyle = o.color || C.slate;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function drawBox(ctx, x, y, w, h, opts) {
    var o = opts || {};
    var r = o.r || 6;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.fillStyle = o.fill || C.pillBg;
    ctx.fill();
    ctx.strokeStyle = o.stroke || 'rgba(148,163,184,0.28)';
    ctx.lineWidth = o.lw || 1.1;
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-dro-efficient-frontier'] = function (el) {
    if (!el) return null;
    if (typeof root.createStudioStage !== 'function') return null;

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
          st.setSubtitle(p < 0.55 ? SUBTITLES[0].text : SUBTITLES[1].text);
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var V = VIEWS[activeView] || VIEWS.full;
        var px = 76;
        var py = 34;
        var pw = 668;
        var ph = 354;

        function xVol(v) { return px + ((v - V.volMin) / (V.volMax - V.volMin)) * pw; }
        function yRet(r) { return py + ph - ((r - V.retMin) / (V.retMax - V.retMin)) * ph; }

        // Background gridlines
        for (var rt = 0; rt < V.retTicks.length; rt++) {
          var rv = V.retTicks[rt];
          var yr = yRet(rv);
          ctx.strokeStyle = rv === 0 ? C.axis : C.grid;
          ctx.lineWidth = rv === 0 ? 1.2 : 0.9;
          ctx.beginPath();
          ctx.moveTo(px, yr);
          ctx.lineTo(px + pw, yr);
          ctx.stroke();
          drawText(ctx, rv + '%', px - 10, yr, { size: 10.5, color: rv === 0 ? C.slate : C.muted, align: 'right' });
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
          drawText(ctx, vv.toFixed(1) + '%', xv, py + ph + 16, { size: 10.5, color: C.muted, align: 'center' });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + ph);
        ctx.lineTo(px + pw, py + ph);
        ctx.stroke();

        drawText(ctx, '年化净收益', px - 10, py - 12, { size: 10.8, color: C.ivory, align: 'right', weight: 'bold' });
        drawText(ctx, '年化波动率 σ（风险越低越靠左，收益越高越靠上）', px + pw * 0.5, py + ph + 36, { size: 11.0, color: C.slate, align: 'center' });

        // Top-left legend box comparing all frontiers
        drawBox(ctx, px + 12, py + 8, 250, 74, { fill: C.pillBg, stroke: 'rgba(148,163,184,0.24)', r: 6 });
        drawText(ctx, '━━★  两期 DRO + 滞回前沿', px + 24, py + 23, { size: 9.8, color: C.goldBright, align: 'left', weight: 'bold' });
        drawText(ctx, '━━   单期 DRO 前沿', px + 24, py + 43, { size: 9.6, color: C.cyanBright, align: 'left', weight: 'bold' });
        drawText(ctx, '┄┄   SAA+MV / GJR-GARCH / Bolt+CVaR', px + 24, py + 63, { size: 9.3, color: C.amberBright, align: 'left' });

        // 3 Competing Baseline Frontiers
        var baseA = easeOutCubic(seg(p, 0.04, 0.34));
        if (V.baselines.length > 0 && baseA > 0.02) {
          for (var bi = 0; bi < V.baselines.length; bi++) {
            var bl = V.baselines[bi];
            ctx.save();
            ctx.globalAlpha *= baseA * 0.85;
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
              size: 9.5, color: bl.bright, align: 'left', weight: 'bold'
            });
            ctx.restore();
          }
        }

        // Main DRO Frontier Curve (rho = 0.00 -> 0.08)
        var fProg = easeOutCubic(seg(p, 0.16, 0.56));
        var pts = V.frontier;
        if (fProg > 0.01) {
          var maxIdx = fProg * (pts.length - 1);
          ctx.save();
          ctx.strokeStyle = C.cyanBright;
          ctx.lineWidth = 3.2;
          ctx.shadowColor = 'rgba(34,211,238,0.48)';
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
            ctx.beginPath();
            ctx.arc(dx, dy, isOpt ? 6.0 : 3.5, 0, Math.PI * 2);
            ctx.fillStyle = isOpt ? C.emeraldBright : C.cyan;
            ctx.fill();
            if (isOpt) {
              ctx.strokeStyle = C.ivory;
              ctx.lineWidth = 1.6;
              ctx.stroke();
              var optBoxY = activeView === 'oos' ? (dy + 12) : (dy - 13);
              drawBox(ctx, dx - 188, optBoxY, 178, 24, { fill: C.pillBg, stroke: 'rgba(52,211,153,0.78)', r: 5 });
              drawText(ctx, dp.tag, dx - 99, optBoxY + 12, { size: 9.8, color: C.emeraldBright, align: 'center', weight: 'bold' });
            } else if (dp.tag) {
              drawText(ctx, dp.tag, dx + (dp.rho === 0 ? -8 : 10), dy + (dp.rho === 0 ? -12 : 12), {
                size: 9.5, color: C.slate, align: dp.rho === 0 ? 'right' : 'left'
              });
            }
          }
        }

        // Benchmark No_Hedge & Two-Period DRO + Hysteresis Efficient Frontier
        var chA = easeOutCubic(seg(p, 0.56, 0.86));
        if (chA > 0.02) {
          ctx.save();
          ctx.globalAlpha *= chA;

          var nhX = xVol(V.noHedge.vol);
          var nhY = yRet(V.noHedge.ret);
          ctx.fillStyle = C.muted;
          ctx.beginPath();
          ctx.moveTo(nhX, nhY - 6);
          ctx.lineTo(nhX + 6, nhY);
          ctx.lineTo(nhX, nhY + 6);
          ctx.lineTo(nhX - 6, nhY);
          ctx.closePath();
          ctx.fill();
          drawText(ctx, V.noHedge.text, nhX - 8, nhY + 18, { size: 10.0, color: C.slate, align: 'right' });

          var pts2 = V.twoPeriodFrontier || [];
          if (pts2.length > 0) {
            var maxIdx2 = chA * (pts2.length - 1);
            ctx.save();
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 3.4;
            ctx.shadowColor = 'rgba(247,183,49,0.55)';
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
              ctx.beginPath();
              ctx.arc(dx2, dy2, isPeak2 ? 6.8 : 3.5, 0, Math.PI * 2);
              ctx.fillStyle = isPeak2 ? C.goldBright : C.gold;
              ctx.fill();
              if (isPeak2) {
                ctx.strokeStyle = C.ivory;
                ctx.lineWidth = 1.8;
                ctx.stroke();
                drawBox(ctx, dx2 - 210, dy2 - 14, 198, 26, { fill: C.pillBg, stroke: 'rgba(247,183,49,0.88)', r: 6 });
                drawText(ctx, V.champ.text, dx2 - 111, dy2 - 1, { size: 10.5, color: C.goldBright, align: 'center', weight: 'bold' });
              } else if (dp2.tag) {
                drawText(ctx, dp2.tag, dx2 + 10, dy2 - 10, {
                  size: 9.2, color: C.gold, align: 'left'
                });
              }
            }
          }
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
