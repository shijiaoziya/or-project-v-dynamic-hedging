/**
 * Scene 52 (#w-vrp-cost-stress): VRP 溢价自适应替代与双倍成本压测
 * Anti-PPT 3Blue1Brown Hydraulic Physical Choreography (720x410, zoom = 1.0,
 * full axes & ticks visible from t = 0, ZERO bordered PPT cards, 0-4 字 micro-tags + window.drawMath).
 *
 * Two connected open physical chambers:
 *   Left  (Hydraulic δ_VRP U-Tube):
 *     Glowing purple option-price piston presses down (δ_VRP: 0% -> +2% -> +4%),
 *     draining purple liquid down the x_put glass arm (39.2% -> 32.7% -> 28.0%)
 *     through the bottom U-bend and pushing cyan liquid UP the |x_fut| arm
 *     (40.4% -> 43.1% -> 45.0%), mechanically driving a coupled Sharpe dial
 *     upward (0.057 -> 0.100 -> 0.122) while tightening MaxDD (-40.4% -> -39.2%).
 *   Right (Friction Stress Valve 0× -> 1× -> 2×):
 *     Rotating the friction valve widens green drag leaks out of the wide 52.1x
 *     Nominal CVaR pipe (0.00% -> 1.03% -> 2.06%), plunging its Sharpe bar below
 *     zero (0.166 -> 0.057 -> -0.024), while the narrow 14.25x 两期+滞回 pipe leaks
 *     only a tiny 0.28% (1×) / 0.56% (2×) trickle keeping Sharpe rock-solid on
 *     the emerald plateau (0.632 -> 0.614 -> 0.596).
 *
 * Driven by data.vrp_cost_stress_real (with exact verified fallback from
 * outputs/tables/m5_sensitivity.csv & champion_v3_summary.csv).
 *
 * Registers: window.SCENE_STUDIO['w-vrp-cost-stress']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    put: '#c084fc',
    putDeep: '#7e22ce',
    putBright: '#e9d5ff',
    fut: '#38bdf8',
    futDeep: '#0284c7',
    futBright: '#bae6fd',
    emerald: '#34d399',
    emeraldDeep: '#059669',
    leak: '#26a69a',
    leakBright: '#5eead4',
    gold: '#f7b731',
    amber: '#fb923c',
    red: '#ef5350',
    redBright: '#f87171',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    glass: 'rgba(203,213,225,0.42)',
    glassHi: 'rgba(248,250,252,0.22)',
    glassBg: 'rgba(15,23,42,0.52)',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.42)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 410;

  var KEYFRAMES = [
    { p: 0.00, cx: 360, cy: 205, zoom: 1.0 },
    { p: 1.00, cx: 360, cy: 205, zoom: 1.0 }
  ];

  // ---------------------------------------------------------------------------
  // Exact Verified Defaults (outputs/tables/m5_sensitivity.csv & champion_v3_summary.csv)
  // ---------------------------------------------------------------------------
  var DEFAULT_DATA = {
    vrp: [
      { delta_pct: 0.0, x_put_pct: 39.2, x_fut_abs_pct: 40.4, sharpe: 0.057, max_dd_pct: -40.4, drag_pct: 1.03 },
      { delta_pct: 2.0, x_put_pct: 32.7, x_fut_abs_pct: 43.1, sharpe: 0.100, max_dd_pct: -40.0, drag_pct: 0.99 },
      { delta_pct: 4.0, x_put_pct: 28.0, x_fut_abs_pct: 45.0, sharpe: 0.122, max_dd_pct: -39.2, drag_pct: 0.97 }
    ],
    cost: {
      nominal_turnover: 52.1,
      champion_turnover: 14.25,
      plateau_low: 0.576,
      plateau_high: 0.614,
      nominal: [
        { mult: 0.0, drag_pct: 0.00, sharpe: 0.166, max_dd_pct: -37.5 },
        { mult: 1.0, drag_pct: 1.03, sharpe: 0.057, max_dd_pct: -40.4 },
        { mult: 2.0, drag_pct: 2.06, sharpe: -0.024, max_dd_pct: -42.1 }
      ],
      champion: [
        { mult: 0.0, drag_pct: 0.00, sharpe: 0.632, max_dd_pct: -20.0 },
        { mult: 1.0, drag_pct: 0.28, sharpe: 0.614, max_dd_pct: -20.3 },
        { mult: 2.0, drag_pct: 0.56, sharpe: 0.596, max_dd_pct: -20.6 }
      ]
    }
  };

  function numOr(v, fb) {
    var n = Number(v);
    return isFinite(n) ? n : fb;
  }

  function extractRealData(data) {
    var src = (data && data.vrp_cost_stress_real) || null;
    if (!src || typeof src !== 'object') return DEFAULT_DATA;

    // Extract VRP 3-point curve flexibly
    var vrpSrc = src.vrp || src.vrp_curve || src.vrp_steps || src.vrp_substitution || null;
    var vrp = DEFAULT_DATA.vrp.map(function (d) { return Object.assign({}, d); });
    if (Array.isArray(vrpSrc) && vrpSrc.length >= 3) {
      for (var i = 0; i < 3; i++) {
        var r = vrpSrc[i] || {};
        var fb = DEFAULT_DATA.vrp[i];
        var xp = numOr(r.x_put_pct != null ? r.x_put_pct : (r.avg_put_weight != null ? r.avg_put_weight * 100 : r.x_put), fb.x_put_pct);
        var xf = numOr(r.x_fut_abs_pct != null ? r.x_fut_abs_pct : (r.avg_fut_weight != null ? Math.abs(r.avg_fut_weight) * 100 : (r.x_fut_abs != null ? r.x_fut_abs : r.x_fut)), fb.x_fut_abs_pct);
        var md = numOr(r.max_dd_pct != null ? r.max_dd_pct : (r.max_drawdown != null ? r.max_drawdown * 100 : r.max_dd), fb.max_dd_pct);
        vrp[i] = {
          delta_pct: numOr(r.delta_pct != null ? r.delta_pct : r.delta_vrp_pct, fb.delta_pct),
          x_put_pct: xp <= 1.0 ? xp * 100 : xp,
          x_fut_abs_pct: Math.abs(xf) <= 1.0 ? Math.abs(xf) * 100 : Math.abs(xf),
          sharpe: numOr(r.sharpe != null ? r.sharpe : r.sr, fb.sharpe),
          max_dd_pct: Math.abs(md) <= 1.0 ? -Math.abs(md) * 100 : (md > 0 ? -md : md),
          drag_pct: numOr(r.drag_pct != null ? r.drag_pct : (r.ann_cost_drag != null ? r.ann_cost_drag * 100 : fb.drag_pct), fb.drag_pct)
        };
      }
    }

    // Extract Cost Stress curves flexibly
    var cSrc = src.cost_stress || src.cost || src.friction_stress || src;
    var nomArr = Array.isArray(cSrc.nominal) ? cSrc.nominal : (Array.isArray(cSrc.nominal_cvar) ? cSrc.nominal_cvar : null);
    var chArr = Array.isArray(cSrc.champion) ? cSrc.champion : (Array.isArray(cSrc.champion_v3) ? cSrc.champion_v3 : (Array.isArray(cSrc.hyst) ? cSrc.hyst : null));

    function parseCostList(arr, fallback) {
      return fallback.map(function (fb, idx) {
        if (!arr || !arr[idx]) return Object.assign({}, fb);
        var r = arr[idx];
        var dg = numOr(r.drag_pct != null ? r.drag_pct : (r.ann_cost_drag != null ? r.ann_cost_drag * 100 : r.drag), fb.drag_pct);
        return {
          mult: numOr(r.mult != null ? r.mult : r.cost_mult, fb.mult),
          drag_pct: dg < 0.05 && fb.drag_pct > 0.1 ? dg * 100 : dg,
          sharpe: numOr(r.sharpe != null ? r.sharpe : r.sr, fb.sharpe),
          max_dd_pct: numOr(r.max_dd_pct != null ? r.max_dd_pct : fb.max_dd_pct, fb.max_dd_pct)
        };
      });
    }

    return {
      vrp: vrp,
      cost: {
        nominal_turnover: numOr(cSrc.nominal_turnover != null ? cSrc.nominal_turnover : cSrc.turnover_nominal, DEFAULT_DATA.cost.nominal_turnover),
        champion_turnover: numOr(cSrc.champion_turnover != null ? cSrc.champion_turnover : cSrc.turnover_champion, DEFAULT_DATA.cost.champion_turnover),
        plateau_low: numOr(cSrc.plateau_low, DEFAULT_DATA.cost.plateau_low),
        plateau_high: numOr(cSrc.plateau_high, DEFAULT_DATA.cost.plateau_high),
        nominal: parseCostList(nomArr, DEFAULT_DATA.cost.nominal),
        champion: parseCostList(chArr, DEFAULT_DATA.cost.champion)
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Math & Drawing Helpers
  // ---------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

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

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '700') + ' ' + (o.size || 10.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    var plain = String(expr).replace(/[$\\{}]|\\text|\\times/g, function (m) {
      return m === '\\times' ? '×' : '';
    });
    drawTag(ctx, plain, x, y, o);
    return { width: plain.length * (o.size || 10.5) * 0.56, height: (o.size || 10.5) * 1.2 };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 4, Math.max(0, w * 0.5), Math.max(0, h * 0.5));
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

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(ang - 0.44), y2 - size * Math.sin(ang - 0.44));
    ctx.lineTo(x2 - size * Math.cos(ang + 0.44), y2 - size * Math.sin(ang + 0.44));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Piecewise linear interpolation along 3 verified knots
  function interp3(pts, keyX, xVal) {
    var p0 = pts[0], p1 = pts[1], p2 = pts[2];
    if (xVal <= p0[keyX]) return p0;
    if (xVal >= p2[keyX]) return p2;
    var a, b, u;
    if (xVal <= p1[keyX]) {
      a = p0; b = p1;
      u = (xVal - a[keyX]) / Math.max(1e-9, b[keyX] - a[keyX]);
    } else {
      a = p1; b = p2;
      u = (xVal - a[keyX]) / Math.max(1e-9, b[keyX] - a[keyX]);
    }
    var out = {};
    for (var k in a) {
      if (Object.prototype.hasOwnProperty.call(a, k) && typeof a[k] === 'number' && typeof b[k] === 'number') {
        out[k] = lerp(a[k], b[k], u);
      }
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Choreography Timeline Mapping across p in [0, 1]
  //   p = 0.00      -> δ_VRP = 0.0%, cost = 0.0× (pristine baseline, full axes)
  //   p = 0.02..0.20 -> δ_VRP: 0% -> +2% (at p=0.18: ~+1.9%, piston pressing + beads flowing!)
  //   p = 0.24..0.44 -> δ_VRP: +2% -> +4% (completes left chamber equilibrium)
  //   p = 0.44..0.58 -> cost: 0× -> 1× (at p=0.55: ~0.95×..1.0× real cost!)
  //   p = 0.64..0.84 -> cost: 1× -> 2× (at p=0.90: locked at 2.0× stress!)
  // ---------------------------------------------------------------------------
  function autoDeltaVrpAt(p) {
    if (p <= 0.02) return 0.0;
    if (p < 0.20) return lerp(0.0, 2.0, easeInOutCubic(seg(p, 0.02, 0.20)));
    if (p < 0.24) return 2.0;
    if (p < 0.43) return lerp(2.0, 4.0, easeInOutCubic(seg(p, 0.24, 0.43)));
    return 4.0;
  }

  function autoCostMultAt(p) {
    if (p <= 0.43) return 0.0;
    if (p < 0.56) return lerp(0.0, 1.0, easeInOutCubic(seg(p, 0.43, 0.56)));
    if (p < 0.62) return 1.0;
    if (p < 0.84) return lerp(1.0, 2.0, easeInOutCubic(seg(p, 0.62, 0.84)));
    return 2.0;
  }

  function flowActivityVrp(p) {
    // Active hydraulic transfer pulses during Beat 1
    var a1 = Math.sin(clamp01(seg(p, 0.02, 0.22)) * Math.PI);
    var a2 = Math.sin(clamp01(seg(p, 0.23, 0.45)) * Math.PI);
    return Math.max(a1, a2);
  }

  // ===========================================================================
  // Main Studio Scene Registration
  // ===========================================================================
  root.SCENE_STUDIO['w-vrp-cost-stress'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var ds = extractRealData(data);

    // Interactive override state (null = follow auto-play timeline p)
    var userDelta = null;
    var userCost = null;
    var btnEls = [];

    function syncBtnHighlight(activeKey) {
      for (var i = 0; i < btnEls.length; i++) {
        var b = btnEls[i];
        var isOn = b.dataset.key === activeKey;
        b.style.background = isOn ? 'rgba(192,132,252,0.22)' : 'rgba(15,23,42,0.72)';
        b.style.borderColor = isOn ? 'rgba(192,132,252,0.72)' : 'rgba(148,163,184,0.22)';
        b.style.color = isOn ? C.ivory : C.slate;
      }
    }

    var SUBTITLES = [
      {
        p0: 0.00, p1: 0.22,
        text: '左边我们在无 DRO 的单期 CVaR 对照基准上测期权溢价：当 $\\delta_{\\text{VRP}}$ 从 $0\\%$ 升至 $+2\\%$，期权变贵后，优化器自动压低认沽仓位并把对冲任务平顺转移给更便宜的股指期货。'
      },
      {
        p0: 0.22, p1: 0.44,
        text: '继续把溢价加压到 $+4\\%$：认沽均仓从 $39.2\\%$ 主动压缩到 $28.0\\%$，期货空头从 $40.4\\%$ 顺滑补位到 $45.0\\%$，靠低成本工具替代昂贵保单，单期基准夏普反而稳步抬升。'
      },
      {
        p0: 0.44, p1: 0.64,
        text: '右边切换到交易费率压测，在 $1\\times$ 真实成本下对比：高频短视的名义 CVaR（年换手 $52.1\\times$）磨损掉 $0.91\\%$ 收益，而两期+滞回方案（年换手仅 $14.25\\times$）只漏出 $0.28\\%$，夏普稳居 $0.614$。'
      },
      {
        p0: 0.64, p1: 1.01,
        text: '即使遭遇 $2\\times$ 双倍滑点与手续费冲击，高频名义基线因严重成本拖累直接跌破零轴至 $-0.024$，而两期+滞回方案仅轻微磨损至 $0.596$，依然稳稳站在高原之上。'
      }
    ];

    return root.createStudioStage(el, {
      title: 'VRP 溢价自适应替代与双倍成本压测',
      height: WORLD_H,
      duration: 11.5,
      subtitles: SUBTITLES,
      buildControls: function (stage, st, renderNow) {
        var bar = document.createElement('div');
        bar.style.cssText = [
          'display:flex',
          'flex-wrap:wrap',
          'align-items:center',
          'gap:6px',
          'padding:5px 12px',
          'background:rgba(15,23,42,0.88)',
          'border-top:1px solid rgba(148,163,184,0.16)',
          'font-family:' + SANS,
          'font-size:11px',
          'color:' + C.text
        ].join(';');

        var presets = [
          { key: 'auto', label: '自动演进', d: null, c: null },
          { key: 'v0', label: 'VRP 0%', d: 0.0, c: 0.0 },
          { key: 'v2', label: 'VRP +2%', d: 2.0, c: 0.0 },
          { key: 'v4', label: 'VRP +4%', d: 4.0, c: 0.0 },
          { key: 'c1', label: '1× 成本', d: 4.0, c: 1.0 },
          { key: 'c2', label: '2× 压测', d: 4.0, c: 2.0 }
        ];

        btnEls = [];
        presets.forEach(function (pr) {
          var b = document.createElement('button');
          b.type = 'button';
          b.dataset.key = pr.key;
          b.textContent = pr.label;
          b.style.cssText = [
            'padding:2px 8px',
            'border-radius:4px',
            'border:1px solid rgba(148,163,184,0.22)',
            'background:rgba(15,23,42,0.72)',
            'color:' + C.slate,
            'font-family:' + MONO,
            'font-size:10.5px',
            'cursor:pointer',
            'transition:all 0.15s ease'
          ].join(';');
          b.addEventListener('click', function () {
            if (pr.key === 'auto') {
              userDelta = null;
              userCost = null;
              st.t = 0;
              st.paused = false;
              syncBtnHighlight('auto');
              renderNow();
            } else {
              st.paused = true;
              userDelta = pr.d;
              userCost = pr.c;
              syncBtnHighlight(pr.key);
              renderNow();
            }
          });
          bar.appendChild(b);
          btnEls.push(b);
        });
        syncBtnHighlight('auto');
        stage.appendChild(bar);
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && !st.paused && (userDelta !== null || userCost !== null)) {
          userDelta = null;
          userCost = null;
          syncBtnHighlight('auto');
        }

        var manual = (userDelta !== null || userCost !== null);
        var deltaVrp = manual ? (userDelta != null ? userDelta : 0) : autoDeltaVrpAt(p);
        var costMult = manual ? (userCost != null ? userCost : 0) : autoCostMultAt(p);

        var curVrp = interp3(ds.vrp, 'delta_pct', deltaVrp);
        var curNom = interp3(ds.cost.nominal, 'mult', costMult);
        var curChamp = interp3(ds.cost.champion, 'mult', costMult);

        var baseVrp = ds.vrp[0];
        var vrpFlow = manual ? (deltaVrp > 0.2 ? 0.55 : 0) : flowActivityVrp(p);
        var phaseTime = manual ? (deltaVrp * 0.4 + costMult * 0.5) : (p * 11.5);

        // Presenter-style Documentary Subtitle (auto uses SUBTITLES beats; manual preset shows live interpolated readout)
        if (st && typeof st.setSubtitle === 'function') {
          if (!manual) {
            var subText = SUBTITLES[SUBTITLES.length - 1].text;
            for (var si = 0; si < SUBTITLES.length; si++) {
              if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
                subText = SUBTITLES[si].text;
                break;
              }
            }
            st.setSubtitle(subText);
          } else if (costMult < 0.05) {
            if (deltaVrp < 0.4) {
              st.setSubtitle('无 DRO 单期基准（$\\delta_{\\text{VRP}}=0\\%$）：认沽期权均仓 $39.2\\%$ 与期货空头 $40.4\\%$ 均衡分担保护，夏普 $0.057$。');
            } else {
              st.setSubtitle('期权溢价升至 $\\delta_{\\text{VRP}}=+' + deltaVrp.toFixed(1) + '\\%$（单期对照）：认沽压至 $' + curVrp.x_put_pct.toFixed(1) + '\\%$，期货补位至 $' + curVrp.x_fut_abs_pct.toFixed(1) + '\\%$，夏普升至 $' + curVrp.sharpe.toFixed(3) + '$（最大回撤 $' + curVrp.max_dd_pct.toFixed(1) + '\\%$）。');
            }
          } else if (costMult < 1.35) {
            st.setSubtitle('旋至 $' + costMult.toFixed(1) + '\\times$ 真实费率：高频名义 CVaR（$52.1\\times$）摩擦拖累 $' + curNom.drag_pct.toFixed(2) + '\\%$（夏普跌至 $' + curNom.sharpe.toFixed(3) + '$），而两期+滞回（$14.25\\times$）仅磨损 $' + curChamp.drag_pct.toFixed(2) + '\\%$（夏普 $' + curChamp.sharpe.toFixed(3) + '$）。');
          } else {
            st.setSubtitle('进入 $' + costMult.toFixed(1) + '\\times$ 双倍成本压测：名义高频方案拖累高达 $' + curNom.drag_pct.toFixed(2) + '\\%$，夏普跌破零轴至 $' + curNom.sharpe.toFixed(3) + '$；两期+滞回仍稳守 $' + curChamp.sharpe.toFixed(3) + '$ 高原。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // =====================================================================
        // Subtle Open-Stage Center Hairline Divider (ZERO PPT Boxes/Cards!)
        // =====================================================================
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.14)';
        ctx.lineWidth = 1;
        setDashSafe(ctx, [3, 5]);
        ctx.beginPath();
        ctx.moveTo(368, 16);
        ctx.lineTo(368, 396);
        ctx.stroke();
        ctx.restore();

        // Sequential focus dimming (eliminates 50/50 split-screen sprawl):
        //   Beat 1 (p = 0.00..0.45): VRP U-Tube spotlighted (1.0), Right dimmed (0.14 <= 0.15)
        //   Beat 2 (p = 0.45..1.00): Cost Stress spotlighted (1.0), Left dimmed (0.16 <= 0.18)
        var focusRight = manual
          ? (costMult > 0.02 ? 1.0 : 0.0)
          : easeInOutCubic(seg(p, 0.43, 0.48));
        var leftAlpha = lerp(1.0, 0.16, focusRight);
        var rightAlpha = lerp(0.14, 1.0, focusRight);

        // =====================================================================
        // CHAMBER 1 (LEFT): Hydraulic δ_VRP U-Tube + Coupled Sharpe Dial
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = leftAlpha;

        // Chamber 1 Micro-Header (always visible from t=0)
        drawTag(ctx, 'VRP 溢价替代（期权变贵）', 18, 18, { size: 11, color: C.put, align: 'left', weight: '700' });
        drawTag(ctx, '单期 CVaR 压测', 216, 18, { size: 9.5, color: C.amber, align: 'center', weight: '700' });
        dm(ctx, '$\\delta_{\\text{VRP}} = ' + (deltaVrp > 0.05 ? '+' : '') + deltaVrp.toFixed(1) + '\\%$', 354, 18, {
          size: 11, color: deltaVrp > 0.1 ? C.putBright : C.slate, align: 'right', baseline: 'middle', weight: 'bold'
        });

        // U-Tube Geometry
        var tubeTopY = 76;
        var tubeBotY = 274;
        var tubeH = tubeBotY - tubeTopY; // 198px -> 0%..60%
        var xPut = 92;
        var xFut = 184;
        var halfW = 19; // inner tube width = 38px
        var cxU = (xPut + xFut) * 0.5; // 138
        var rMid = (xFut - xPut) * 0.5; // 46
        var rIn = rMid - halfW; // 27
        var rOut = rMid + halfW; // 65 (bottom outer y = 339)

        function mapPctY(pct) {
          return tubeBotY - (clamp(pct, 0, 60) / 60) * tubeH;
        }

        var yPut = mapPctY(curVrp.x_put_pct);
        var yFut = mapPctY(curVrp.x_fut_abs_pct);
        var yPutBase = mapPctY(baseVrp.x_put_pct);
        var yFutBase = mapPctY(baseVrp.x_fut_abs_pct);

        // Graduated Left Ruler Axis (full ticks visible from t=0)
        var rulerX = 48;
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(rulerX, tubeTopY);
        ctx.lineTo(rulerX, tubeBotY);
        ctx.stroke();

        var pctTicks = [0, 15, 30, 45, 60];
        for (var ti = 0; ti < pctTicks.length; ti++) {
          var pv = pctTicks[ti];
          var ty = mapPctY(pv);
          ctx.strokeStyle = C.axis;
          ctx.beginPath();
          ctx.moveTo(rulerX - 4, ty);
          ctx.lineTo(rulerX + 2, ty);
          ctx.stroke();

          ctx.strokeStyle = C.grid;
          ctx.beginPath();
          ctx.moveTo(rulerX + 6, ty);
          ctx.lineTo(xFut + halfW + 8, ty);
          ctx.stroke();

          drawTag(ctx, pv + '%', rulerX - 7, ty, {
            size: 9, color: C.muted, align: 'right', weight: '600', mono: true
          });
        }
        ctx.restore();

        // Helper: trace full U-tube interior path for liquid clipping
        function traceUTubeInterior() {
          ctx.beginPath();
          ctx.moveTo(xPut - halfW, tubeTopY);
          ctx.lineTo(xPut - halfW, tubeBotY);
          ctx.arc(cxU, tubeBotY, rOut, Math.PI, 0, true);
          ctx.lineTo(xFut + halfW, tubeTopY);
          ctx.lineTo(xFut - halfW, tubeTopY);
          ctx.lineTo(xFut - halfW, tubeBotY);
          ctx.arc(cxU, tubeBotY, rIn, 0, Math.PI, false);
          ctx.lineTo(xPut + halfW, tubeTopY);
          ctx.closePath();
        }

        // Glass interior subtle backing
        ctx.save();
        traceUTubeInterior();
        ctx.fillStyle = C.glassBg;
        ctx.fill();
        ctx.restore();

        // Liquid fill clipped inside U-tube glass
        ctx.save();
        traceUTubeInterior();
        ctx.clip();

        // Bottom U-bend liquid (smooth purple -> cyan blend)
        var bendGrad = ctx.createLinearGradient(xPut, tubeBotY, xFut, tubeBotY);
        bendGrad.addColorStop(0.0, 'rgba(168,85,247,0.88)');
        bendGrad.addColorStop(0.5, 'rgba(129,140,248,0.86)');
        bendGrad.addColorStop(1.0, 'rgba(56,189,248,0.88)');
        ctx.fillStyle = bendGrad;
        ctx.fillRect(xPut - halfW - 2, tubeBotY - 1, (xFut - xPut) + halfW * 2 + 4, rOut + 4);

        // Left arm purple liquid column (x_put)
        var putGrad = ctx.createLinearGradient(xPut - halfW, yPut, xPut + halfW, tubeBotY);
        putGrad.addColorStop(0.0, 'rgba(192,132,252,0.92)');
        putGrad.addColorStop(0.65, 'rgba(147,51,234,0.86)');
        putGrad.addColorStop(1.0, 'rgba(168,85,247,0.88)');
        ctx.fillStyle = putGrad;
        ctx.fillRect(xPut - halfW - 1, yPut, halfW * 2 + 2, tubeBotY - yPut + 2);

        // Right arm cyan liquid column (|x_fut|)
        var futGrad = ctx.createLinearGradient(xFut - halfW, yFut, xFut + halfW, tubeBotY);
        futGrad.addColorStop(0.0, 'rgba(56,189,248,0.94)');
        futGrad.addColorStop(0.65, 'rgba(2,132,199,0.88)');
        futGrad.addColorStop(1.0, 'rgba(56,189,248,0.88)');
        ctx.fillStyle = futGrad;
        ctx.fillRect(xFut - halfW - 1, yFut, halfW * 2 + 2, tubeBotY - yFut + 2);

        // Animated hydraulic flow beads moving down left arm -> around U-bend -> up right arm
        var flowStrength = Math.max(vrpFlow, deltaVrp > 0.15 ? 0.35 : 0);
        if (flowStrength > 0.04) {
          var numBeads = 9;
          var sDown = Math.max(20, tubeBotY - yPut);
          var sArc = Math.PI * rMid;
          var sUp = Math.max(20, tubeBotY - yFut);
          var sTotal = sDown + sArc + sUp;
          var beadSpeed = 62;
          for (var bi = 0; bi < numBeads; bi++) {
            var dist = ((phaseTime * beadSpeed) + (bi / numBeads) * sTotal) % sTotal;
            var bx, by, frac;
            if (dist < sDown) {
              bx = xPut;
              by = yPut + dist;
              frac = 0.0;
            } else if (dist < sDown + sArc) {
              var aFrac = (dist - sDown) / sArc;
              var ang = Math.PI - aFrac * Math.PI; // PI -> 0 along bottom
              bx = cxU + Math.cos(ang) * rMid;
              by = tubeBotY + Math.sin(ang) * rMid;
              frac = aFrac;
            } else {
              var uDist = dist - sDown - sArc;
              bx = xFut;
              by = tubeBotY - uDist;
              frac = 1.0;
            }
            var beadCol = frac < 0.45 ? C.putBright : (frac > 0.65 ? C.futBright : '#c4b5fd');
            ctx.save();
            ctx.globalAlpha = leftAlpha * 0.78 * clamp01(flowStrength * 1.35);
            ctx.fillStyle = beadCol;
            ctx.beginPath();
            ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // Meniscus specular highlights
        ctx.strokeStyle = C.putBright;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(xPut - halfW + 1, yPut + 1);
        ctx.quadraticCurveTo(xPut, yPut + 3.2, xPut + halfW - 1, yPut + 1);
        ctx.stroke();

        ctx.strokeStyle = C.futBright;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(xFut - halfW + 1, yFut + 1);
        ctx.quadraticCurveTo(xFut, yFut + 3.2, xFut + halfW - 1, yFut + 1);
        ctx.stroke();

        ctx.restore(); // end interior clip

        // U-Tube Glass Walls & Specular Sheen
        ctx.save();
        ctx.strokeStyle = C.glass;
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        // Outer wall
        ctx.beginPath();
        ctx.moveTo(xPut - halfW, tubeTopY);
        ctx.lineTo(xPut - halfW, tubeBotY);
        ctx.arc(cxU, tubeBotY, rOut, Math.PI, 0, true);
        ctx.lineTo(xFut + halfW, tubeTopY);
        ctx.stroke();
        // Inner wall
        ctx.beginPath();
        ctx.moveTo(xPut + halfW, tubeTopY);
        ctx.lineTo(xPut + halfW, tubeBotY);
        ctx.arc(cxU, tubeBotY, rIn, Math.PI, 0, true);
        ctx.lineTo(xFut - halfW, tubeTopY);
        ctx.stroke();
        // Subtle vertical specular reflections on glass
        ctx.strokeStyle = C.glassHi;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xPut - halfW + 4, tubeTopY + 6);
        ctx.lineTo(xPut - halfW + 4, tubeBotY - 4);
        ctx.moveTo(xFut - halfW + 4, tubeTopY + 6);
        ctx.lineTo(xFut - halfW + 4, tubeBotY - 4);
        ctx.stroke();
        ctx.restore();

        // Baseline 0% dashed meniscus markers (so shifts are immediately legible on stills)
        ctx.save();
        setDashSafe(ctx, [3, 2]);
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = 'rgba(192,132,252,0.55)';
        ctx.beginPath();
        ctx.moveTo(xPut - halfW - 5, yPutBase);
        ctx.lineTo(xPut + halfW + 5, yPutBase);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(56,189,248,0.55)';
        ctx.beginPath();
        ctx.moveTo(xFut - halfW - 5, yFutBase);
        ctx.lineTo(xFut + halfW + 5, yFutBase);
        ctx.stroke();
        ctx.restore();

        // Glowing Purple Option-Price Piston pressing down into Left Arm
        var pistonTop = yPut - 12;
        var pistonH = 11;
        var pressGlow = clamp01(deltaVrp / 4.0);
        ctx.save();
        // Piston push rod
        var rodTopY = 50;
        var rodW = 8;
        var rodGrad = ctx.createLinearGradient(xPut - 4, rodTopY, xPut + 4, rodTopY);
        rodGrad.addColorStop(0, '#581c87');
        rodGrad.addColorStop(0.5, '#d8b4fe');
        rodGrad.addColorStop(1, '#581c87');
        ctx.fillStyle = rodGrad;
        ctx.fillRect(xPut - rodW * 0.5, rodTopY, rodW, Math.max(8, pistonTop - rodTopY));

        // Top pressure cap
        roundRectPath(ctx, xPut - 16, rodTopY - 5, 32, 7, 3);
        ctx.fillStyle = '#a855f7';
        ctx.fill();

        // Piston plunger head (with glow proportional to δ_VRP)
        if (pressGlow > 0.05) {
          ctx.shadowColor = 'rgba(192,132,252,0.85)';
          ctx.shadowBlur = 10 * pressGlow;
        }
        roundRectPath(ctx, xPut - halfW + 2, pistonTop, halfW * 2 - 4, pistonH, 3);
        var capGrad = ctx.createLinearGradient(xPut - halfW, pistonTop, xPut + halfW, pistonTop + pistonH);
        capGrad.addColorStop(0, '#9333ea');
        capGrad.addColorStop(0.5, '#e9d5ff');
        capGrad.addColorStop(1, '#7e22ce');
        ctx.fillStyle = capGrad;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Pressure seal rings on piston head
        ctx.strokeStyle = '#3b0764';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xPut - halfW + 3, pistonTop + 4);
        ctx.lineTo(xPut + halfW - 3, pistonTop + 4);
        ctx.moveTo(xPut - halfW + 3, pistonTop + 7.5);
        ctx.lineTo(xPut + halfW - 3, pistonTop + 7.5);
        ctx.stroke();

        // Downward force arrows along piston shaft when pressing
        var arrowLen = 12 + pressGlow * 20;
        var arrowStartY = Math.max(rodTopY + 12, pistonTop - arrowLen - 14);
        var arrowEndY = arrowStartY + arrowLen;
        ctx.strokeStyle = pressGlow > 0.08 ? C.putBright : 'rgba(192,132,252,0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xPut - 12, arrowStartY);
        ctx.lineTo(xPut - 12, arrowEndY);
        ctx.moveTo(xPut + 12, arrowStartY);
        ctx.lineTo(xPut + 12, arrowEndY);
        ctx.stroke();
        drawArrowHead(ctx, xPut - 12, arrowStartY, xPut - 12, arrowEndY + 2, 5.2, pressGlow > 0.08 ? C.putBright : 'rgba(192,132,252,0.6)');
        drawArrowHead(ctx, xPut + 12, arrowStartY, xPut + 12, arrowEndY + 2, 5.2, pressGlow > 0.08 ? C.putBright : 'rgba(192,132,252,0.6)');
        ctx.restore();

        // Top column micro-tags (0-4 chars, zero overlap)
        drawTag(ctx, '溢价压头', xPut, 38, { size: 10, color: C.put, weight: '700' });
        drawTag(ctx, '期货承接', xFut, 62, { size: 10, color: C.fut, weight: '700' });

        // Live percentage readouts centered cleanly inside both liquid columns
        drawTag(ctx, curVrp.x_put_pct.toFixed(1) + '%', xPut, 240, {
          size: 11, color: C.ivory, weight: '700', mono: true
        });
        drawTag(ctx, curVrp.x_fut_abs_pct.toFixed(1) + '%', xFut, 240, {
          size: 11, color: C.ivory, weight: '700', mono: true
        });

        // Live delta micro-callouts above menisci when active
        var dPut = curVrp.x_put_pct - baseVrp.x_put_pct;
        var dFut = curVrp.x_fut_abs_pct - baseVrp.x_fut_abs_pct;
        if (Math.abs(dPut) >= 0.3) {
          drawTag(ctx, dPut.toFixed(1) + '%', xPut, 258, {
            size: 9.5, color: C.putBright, weight: '700', mono: true
          });
        }
        if (Math.abs(dFut) >= 0.2) {
          drawTag(ctx, '+' + dFut.toFixed(1) + '%', xFut, yFut - 13, {
            size: 9.5, color: C.futBright, weight: '700', mono: true
          });
        }

        // Bottom U-bend labels (clean horizontal separation)
        dm(ctx, '$x_{\\text{put}}$', 84, 354, { size: 11, color: C.put, align: 'center', baseline: 'middle', weight: 'bold' });
        drawTag(ctx, '自动替代', cxU, 354, { size: 9.5, color: C.slate, weight: '700' });
        dm(ctx, '$|x_{\\text{fut}}|$', 192, 354, { size: 11, color: C.fut, align: 'center', baseline: 'middle', weight: 'bold' });

        // Curved flow direction chevron inside bottom U-bend
        ctx.save();
        ctx.strokeStyle = flowStrength > 0.1 ? C.futBright : 'rgba(148,163,184,0.38)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cxU, tubeBotY, rMid, Math.PI * 0.62, Math.PI * 0.38, true);
        ctx.stroke();
        var tipAng = Math.PI * 0.38;
        var tipX = cxU + Math.cos(tipAng) * rMid;
        var tipY = tubeBotY + Math.sin(tipAng) * rMid;
        drawArrowHead(ctx, tipX - 5, tipY + 2, tipX + 2, tipY - 1, 5.5, flowStrength > 0.1 ? C.futBright : 'rgba(148,163,184,0.45)');
        ctx.restore();

        // ---------------------------------------------------------------------
        // Coupled Sharpe Analog Dial (Driven Mechanically by |x_fut| Meniscus)
        // ---------------------------------------------------------------------
        var cxD = 298;
        var cyD = 152;
        var rDial = 44;
        var srMinD = 0.00;
        var srMaxD = 0.15;
        var aStart = (145 * Math.PI) / 180; // lower-left (2.53 rad)
        var aSweep = (250 * Math.PI) / 180; // clockwise sweep to lower-right (395 deg = 35 deg)

        function mapDialAngle(srVal) {
          var frac = clamp01((srVal - srMinD) / (srMaxD - srMinD));
          return aStart + frac * aSweep;
        }

        // Hydraulic linkage tube from right U-tube wall to Sharpe dial collar
        ctx.save();
        var linkStartX = xFut + halfW + 1;
        var linkStartY = yFut;
        var linkEndX = cxD - rDial - 4;
        var linkEndY = cyD;
        var linkGrad = ctx.createLinearGradient(linkStartX, linkStartY, linkEndX, linkEndY);
        linkGrad.addColorStop(0, C.fut);
        linkGrad.addColorStop(1, deltaVrp > 1.5 ? C.emerald : C.fut);
        ctx.strokeStyle = linkGrad;
        ctx.lineWidth = 2.0;
        setDashSafe(ctx, [4, 3]);
        ctx.beginPath();
        ctx.moveTo(linkStartX, linkStartY);
        ctx.bezierCurveTo(linkStartX + 18, linkStartY, linkEndX - 16, linkEndY, linkEndX, linkEndY);
        ctx.stroke();
        setDashSafe(ctx, []);
        drawArrowHead(ctx, linkEndX - 8, linkEndY, linkEndX + 1, linkEndY, 5.5, deltaVrp > 1.5 ? C.emerald : C.fut);
        ctx.restore();

        // Dial background track & ticks (visible from t=0)
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cxD, cyD, rDial, aStart, aStart + aSweep, false);
        ctx.stroke();

        // Active glowing Sharpe arc
        var curAng = mapDialAngle(curVrp.sharpe);
        var dialCol = deltaVrp >= 3.2 ? C.emerald : (deltaVrp >= 1.2 ? C.fut : C.gold);
        ctx.strokeStyle = dialCol;
        ctx.lineWidth = 6;
        if (deltaVrp > 0.3) {
          ctx.shadowColor = dialCol;
          ctx.shadowBlur = 8;
        }
        ctx.beginPath();
        ctx.arc(cxD, cyD, rDial, aStart, curAng, false);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Baseline 0.057 reference tick on rim
        var baseAng = mapDialAngle(baseVrp.sharpe);
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cxD + Math.cos(baseAng) * (rDial - 6), cyD + Math.sin(baseAng) * (rDial - 6));
        ctx.lineTo(cxD + Math.cos(baseAng) * (rDial + 6), cyD + Math.sin(baseAng) * (rDial + 6));
        ctx.stroke();

        // Major ticks: 0.00, 0.05, 0.10, 0.15
        var dTicks = [0.00, 0.05, 0.10, 0.15];
        for (var dt = 0; dt < dTicks.length; dt++) {
          var dv = dTicks[dt];
          var da = mapDialAngle(dv);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(cxD + Math.cos(da) * (rDial - 5), cyD + Math.sin(da) * (rDial - 5));
          ctx.lineTo(cxD + Math.cos(da) * (rDial + 3), cyD + Math.sin(da) * (rDial + 3));
          ctx.stroke();
          var lx = cxD + Math.cos(da) * (rDial + 14);
          var ly = cyD + Math.sin(da) * (rDial + 13);
          drawTag(ctx, dv.toFixed(2), lx, ly, { size: 8.5, color: C.muted, mono: true, weight: '600' });
        }

        // Physical needle
        var nLen = rDial - 11;
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cxD, cyD);
        ctx.lineTo(cxD + Math.cos(curAng) * nLen, cyD + Math.sin(curAng) * nLen);
        ctx.stroke();

        ctx.fillStyle = dialCol;
        ctx.beginPath();
        ctx.arc(cxD, cyD, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Dial live numeric readout & micro-tag
        drawTag(ctx, curVrp.sharpe.toFixed(3), cxD, cyD + 24, {
          size: 13.5, color: dialCol, weight: '700', mono: true
        });
        drawTag(ctx, '夏普表', cxD, cyD + 41, { size: 9.5, color: C.slate, weight: '700' });

        // ---------------------------------------------------------------------
        // MaxDD Compression Vernier (below Sharpe dial, NO bordered card!)
        // ---------------------------------------------------------------------
        var ddX0 = 248;
        var ddX1 = 350;
        var ddY = 278;
        var ddMin = -41.5;
        var ddMax = -38.5;

        function mapDdX(val) {
          return ddX0 + clamp01((val - ddMin) / (ddMax - ddMin)) * (ddX1 - ddX0);
        }

        drawTag(ctx, '最大回撤', (ddX0 + ddX1) * 0.5, 240, { size: 10, color: C.slate, weight: '700' });
        drawTag(ctx, curVrp.max_dd_pct.toFixed(1) + '%', (ddX0 + ddX1) * 0.5, 258, {
          size: 12, color: deltaVrp >= 3.0 ? C.emerald : C.gold, weight: '700', mono: true
        });

        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ddX0, ddY);
        ctx.lineTo(ddX1, ddY);
        ctx.stroke();

        // Show improvement segment from -40.4% to current MaxDD
        var xDdBase = mapDdX(baseVrp.max_dd_pct);
        var xDdCur = mapDdX(curVrp.max_dd_pct);
        ctx.strokeStyle = C.emerald;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(xDdBase, ddY);
        ctx.lineTo(xDdCur, ddY);
        ctx.stroke();

        // Ticks -41%, -40%, -39%
        [-41, -40, -39].forEach(function (tv) {
          var tx = mapDdX(tv);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tx, ddY - 4);
          ctx.lineTo(tx, ddY + 4);
          ctx.stroke();
          drawTag(ctx, tv + '%', tx, ddY + 14, { size: 8.5, color: C.muted, mono: true, weight: '600' });
        });

        // Baseline marker + live diamond slider
        ctx.fillStyle = C.muted;
        ctx.beginPath();
        ctx.arc(xDdBase, ddY, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = deltaVrp >= 3.0 ? C.emerald : C.gold;
        ctx.beginPath();
        ctx.moveTo(xDdCur, ddY - 5.5);
        ctx.lineTo(xDdCur + 4.8, ddY);
        ctx.lineTo(xDdCur, ddY + 5.5);
        ctx.lineTo(xDdCur - 4.8, ddY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Micro-note below MaxDD track
        drawTag(ctx, '回撤微敛', (ddX0 + ddX1) * 0.5, 314, {
          size: 9.5, color: deltaVrp >= 2.0 ? C.emerald : C.muted, weight: '600'
        });

        // Bottom δ_VRP Checkpoint Rail (y = 387, open stage)
        var railL0 = 64, railL1 = 334, railLY = 387;
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(railL0, railLY);
        ctx.lineTo(railL1, railLY);
        ctx.stroke();

        var activeLX = lerp(railL0, railL1, clamp01(deltaVrp / 4.0));
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(railL0, railLY);
        ctx.lineTo(activeLX, railLY);
        ctx.stroke();

        var vrpSteps = [
          { d: 0, lbl: '0%' },
          { d: 2, lbl: '+2%' },
          { d: 4, lbl: '+4%' }
        ];
        vrpSteps.forEach(function (stItem) {
          var sx = lerp(railL0, railL1, stItem.d / 4.0);
          var reached = deltaVrp >= stItem.d - 0.15;
          ctx.fillStyle = reached ? C.put : '#1e293b';
          ctx.strokeStyle = reached ? C.putBright : C.muted;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sx, railLY, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          drawTag(ctx, stItem.lbl, sx, railLY + 12, {
            size: 9, color: reached ? C.putBright : C.muted, mono: true, weight: '700'
          });
        });

        // Glowing slider knob
        ctx.fillStyle = C.putBright;
        ctx.beginPath();
        ctx.arc(activeLX, railLY, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.restore(); // end Chamber 1 alpha

        // =====================================================================
        // CHAMBER 2 (RIGHT): Friction Stress Valve (0× -> 1× -> 2×) + Twin Pipes
        //                    + Connected Sharpe Pressure Bar Chart
        // NOTE: Top-right [668, 720] x [0, 46] kept 100% CLEAR for `⏸` ghost button!
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = rightAlpha;

        // Chamber 2 Micro-Header (strictly left of x=650 to avoid `||` pause icon!)
        drawTag(ctx, '成本压测', 384, 18, { size: 12, color: C.gold, align: 'left', weight: '700' });
        var multColor = costMult >= 1.65 ? C.redBright : (costMult >= 0.7 ? C.gold : C.slate);
        dm(ctx, '$\\text{Cost} = ' + costMult.toFixed(1) + '\\times$', 646, 18, {
          size: 11, color: multColor, align: 'right', baseline: 'middle', weight: 'bold'
        });

        // ---------------------------------------------------------------------
        // Top-Center Physical Rotary Friction Valve (0× -> 1× -> 2×)
        // ---------------------------------------------------------------------
        var cxV = 542;
        var cyV = 70;
        var rV = 21;
        // Angle: 0× -> -150° (left-up), 1× -> -90° (top), 2× -> -30° (right-up)
        var vAng = ((-150 + costMult * 60) * Math.PI) / 180;

        var xNom = 456;
        var wNom = 34; // Wide 52.1x pipe
        var xChamp = 626;
        var wChamp = 12; // Narrow 14.25x pipe
        var pipeTopY = 136;
        var pipeBotY = 204;
        var slitY = 168;

        // Mechanical linkage rods from valve rim to both pipe aperture collars
        ctx.save();
        ctx.strokeStyle = 'rgba(247,183,49,0.45)';
        ctx.lineWidth = 1.4;
        setDashSafe(ctx, [3, 3]);
        ctx.beginPath();
        ctx.moveTo(cxV - rV + 2, cyV + 10);
        ctx.lineTo(xNom + wNom * 0.5 + 4, slitY - 12);
        ctx.moveTo(cxV + rV - 2, cyV + 10);
        ctx.lineTo(xChamp + wChamp * 0.5 + 4, slitY - 12);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Valve Detent Arc & Labels (0×, 1×, 2×)
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cxV, cyV, rV + 7, (-150 * Math.PI) / 180, (-30 * Math.PI) / 180, false);
        ctx.stroke();

        // Active torque arc
        if (costMult > 0.02) {
          ctx.strokeStyle = multColor;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(cxV, cyV, rV + 7, (-150 * Math.PI) / 180, vAng, false);
          ctx.stroke();
        }

        // Detent labels (safely below y=36 and left of x=600)
        [
          { m: 0, deg: -150, txt: '0×' },
          { m: 1, deg: -90, txt: '1×' },
          { m: 2, deg: -30, txt: '2×' }
        ].forEach(function (dtItem) {
          var rad = (dtItem.deg * Math.PI) / 180;
          var tx = cxV + Math.cos(rad) * (rV + 18);
          var ty = cyV + Math.sin(rad) * (rV + 16);
          var active = Math.abs(costMult - dtItem.m) < 0.35;
          drawTag(ctx, dtItem.txt, tx, ty, {
            size: 9.5, color: active ? multColor : C.muted, mono: true, weight: '700'
          });
        });

        // Valve metallic wheel
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = multColor;
        ctx.lineWidth = 2.4;
        if (costMult > 0.5) {
          ctx.shadowColor = multColor;
          ctx.shadowBlur = 7;
        }
        ctx.beginPath();
        ctx.arc(cxV, cyV, rV, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 4 Rotating spokes
        ctx.strokeStyle = 'rgba(226,232,240,0.65)';
        ctx.lineWidth = 2;
        for (var sp = 0; sp < 4; sp++) {
          var sa = vAng + (sp * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(cxV, cyV);
          ctx.lineTo(cxV + Math.cos(sa) * (rV - 2), cyV + Math.sin(sa) * (rV - 2));
          ctx.stroke();
        }
        // Highlighted pointer spoke & rim notch
        ctx.strokeStyle = multColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cxV, cyV);
        ctx.lineTo(cxV + Math.cos(vAng) * (rV + 3), cyV + Math.sin(vAng) * (rV + 3));
        ctx.stroke();

        ctx.fillStyle = C.ivory;
        ctx.beginPath();
        ctx.arc(cxV, cyV, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawTag(ctx, '摩擦阀', cxV, cyV + rV + 11, { size: 9.5, color: C.slate, weight: '700' });

        // ---------------------------------------------------------------------
        // Twin Friction Pipes + Animated Green Drag Leaks
        // ---------------------------------------------------------------------
        function drawFrictionPipe(opts) {
          var px = opts.cx;
          var pw = opts.width;
          var hw = pw * 0.5;
          var aperture = opts.aperture; // px opening on right wall
          var dragPct = opts.dragPct;
          var pipeCol = opts.pipeCol;
          var jetWidth = opts.jetWidth;
          var jetReach = opts.jetReach;
          var numDrops = opts.numDrops;

          // Headers above pipe
          drawTag(ctx, opts.name, px, 112, { size: 10.5, color: opts.titleCol, weight: '700' });
          dm(ctx, '$\\text{年换手 }' + opts.turnoverText + '$', px, 126, {
            size: 9.5, color: C.slate, align: 'center', baseline: 'middle', weight: 'bold'
          });

          // Pipe fluid interior
          ctx.save();
          var fGrad = ctx.createLinearGradient(px - hw, pipeTopY, px + hw, pipeTopY);
          fGrad.addColorStop(0, 'rgba(15,23,42,0.85)');
          fGrad.addColorStop(0.5, pipeCol);
          fGrad.addColorStop(1, 'rgba(15,23,42,0.85)');
          ctx.fillStyle = fGrad;
          ctx.fillRect(px - hw, pipeTopY, pw, pipeBotY - pipeTopY);

          // Internal downward flow streamlines
          ctx.strokeStyle = 'rgba(248,250,252,0.34)';
          ctx.lineWidth = 1.2;
          for (var li = 0; li < 3; li++) {
            var yOff = ((phaseTime * 44 + li * 22) % (pipeBotY - pipeTopY - 8));
            var fy = pipeTopY + 4 + yOff;
            ctx.beginPath();
            ctx.moveTo(px - hw * 0.35, fy);
            ctx.lineTo(px, fy + 4);
            ctx.lineTo(px + hw * 0.35, fy);
            ctx.stroke();
          }

          // Pipe outer glass/metal walls (with physical gap on right wall for leak slit!)
          ctx.strokeStyle = C.glass;
          ctx.lineWidth = 2.0;
          // Left intact wall
          ctx.beginPath();
          ctx.moveTo(px - hw, pipeTopY);
          ctx.lineTo(px - hw, pipeBotY);
          ctx.stroke();

          // Right wall split around leak aperture
          var halfAp = aperture * 0.5;
          ctx.beginPath();
          ctx.moveTo(px + hw, pipeTopY);
          ctx.lineTo(px + hw, slitY - halfAp);
          ctx.moveTo(px + hw, slitY + halfAp);
          ctx.lineTo(px + hw, pipeBotY);
          ctx.stroke();

          // Top & bottom pipe flanges
          ctx.fillStyle = 'rgba(148,163,184,0.45)';
          ctx.fillRect(px - hw - 3, pipeTopY - 2, pw + 6, 3);
          ctx.fillRect(px - hw - 3, pipeBotY - 1, pw + 6, 3);

          // Sliding valve slit jaws
          ctx.fillStyle = costMult > 0.05 ? multColor : C.slate;
          ctx.fillRect(px + hw - 1, slitY - halfAp - 3, 5, 3);
          ctx.fillRect(px + hw - 1, slitY + halfAp, 5, 3);

          // Green Drag Leak Jet & Animated Falling Droplets
          if (aperture > 0.8 && dragPct > 0.01) {
            var sx = px + hw + 1;
            var sy = slitY;
            var ex = sx + jetReach;
            var ey = pipeBotY + 4;

            // Translucent green stream ribbon
            ctx.strokeStyle = C.leak;
            ctx.lineWidth = jetWidth;
            ctx.lineCap = 'round';
            ctx.globalAlpha = rightAlpha * 0.78;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(sx + jetReach * 0.65, sy + 2, ex, ey);
            ctx.stroke();

            // Bright emerald core stream
            ctx.strokeStyle = C.leakBright;
            ctx.lineWidth = Math.max(1.2, jetWidth * 0.42);
            ctx.globalAlpha = rightAlpha * 0.92;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(sx + jetReach * 0.65, sy + 2, ex, ey);
            ctx.stroke();

            // Animated parabolic droplets along leak trajectory
            ctx.fillStyle = C.leakBright;
            ctx.globalAlpha = rightAlpha * 0.95;
            for (var di = 0; di < numDrops; di++) {
              var u = ((phaseTime * 1.45) + di / numDrops) % 1.0;
              var omt = 1 - u;
              var qx = omt * omt * sx + 2 * omt * u * (sx + jetReach * 0.65) + u * u * ex;
              var qy = omt * omt * sy + 2 * omt * u * (sy + 2) + u * u * ey;
              ctx.beginPath();
              ctx.arc(qx, qy, Math.max(1.6, jetWidth * 0.34), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();

          // Live Green Drag Readout beside slit
          var lblX = opts.dragLabelX;
          var lblColor = dragPct > 0.02 ? (dragPct > 0.9 ? C.leakBright : C.emerald) : C.muted;
          drawTag(ctx, '拖累', lblX, slitY - 17, { size: 9, color: C.muted, weight: '600' });
          drawTag(ctx, (dragPct > 0.005 ? '-' : '') + dragPct.toFixed(2) + '%', lblX, slitY - 3, {
            size: dragPct > 0.9 ? 11.5 : 10.5,
            color: lblColor,
            weight: '700',
            mono: true
          });
        }

        // Left Pipe: Nominal CVaR (52.1x wide pipe -> massive green leak!)
        drawFrictionPipe({
          cx: xNom,
          width: wNom,
          name: '名义CVaR',
          titleCol: C.amber,
          turnoverText: ds.cost.nominal_turnover.toFixed(1) + '\\times',
          pipeCol: costMult >= 1.5 ? 'rgba(239,83,80,0.72)' : 'rgba(251,146,60,0.78)',
          aperture: costMult * 13.5, // 0 -> 13.5 -> 27px wide open!
          dragPct: curNom.drag_pct,
          jetWidth: 2.0 + costMult * 4.2,
          jetReach: 18 + costMult * 22,
          numDrops: 6,
          dragLabelX: 522
        });

        // Right Pipe: Champion 两期+滞回 (14.25x narrow pipe -> tiny hairline trickle!)
        drawFrictionPipe({
          cx: xChamp,
          width: wChamp,
          name: '两期+滞回',
          titleCol: C.emerald,
          turnoverText: ds.cost.champion_turnover.toFixed(2) + '\\times',
          pipeCol: 'rgba(52,211,153,0.84)',
          aperture: costMult * 2.4, // 0 -> 2.4 -> 4.8px hairline!
          dragPct: curChamp.drag_pct,
          jetWidth: 1.2 + costMult * 0.75,
          jetReach: 10 + costMult * 7,
          numDrops: 2,
          dragLabelX: 676
        });

        // ---------------------------------------------------------------------
        // Connected Bottom Sharpe Pressure Bar Chart (SR: -0.10 .. +0.72)
        // ---------------------------------------------------------------------
        var chX0 = 414;
        var chX1 = 696;
        var chTopY = 228;
        var chBotY = 350;
        var srMinC = -0.10;
        var srMaxC = 0.72;

        function mapSRY(val) {
          return chBotY - ((clamp(val, srMinC, srMaxC) - srMinC) / (srMaxC - srMinC)) * (chBotY - chTopY);
        }

        var yZero = mapSRY(0.0);
        var yPlatHi = mapSRY(ds.cost.plateau_high + 0.012);
        var yPlatLo = mapSRY(ds.cost.plateau_low);

        // Subtle vertical pressure-feed drop lines connecting pipes directly to bars
        ctx.save();
        setDashSafe(ctx, [2, 3]);
        ctx.strokeStyle = 'rgba(251,146,60,0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xNom, pipeBotY + 2);
        ctx.lineTo(xNom, Math.min(yZero, mapSRY(curNom.sharpe)) - 14);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(52,211,153,0.40)';
        ctx.beginPath();
        ctx.moveTo(xChamp, pipeBotY + 2);
        ctx.lineTo(xChamp, mapSRY(curChamp.sharpe) - 16);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Emerald Plateau Band (SR 0.576..0.614+) always visible from t=0
        ctx.save();
        ctx.fillStyle = 'rgba(52,211,153,0.13)';
        ctx.fillRect(chX0, yPlatHi, chX1 - chX0, yPlatLo - yPlatHi);
        ctx.strokeStyle = 'rgba(52,211,153,0.35)';
        ctx.lineWidth = 1;
        setDashSafe(ctx, [3, 3]);
        ctx.beginPath();
        ctx.moveTo(chX0, yPlatLo);
        ctx.lineTo(chX1, yPlatLo);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();
        drawTag(ctx, '高原区', 542, yPlatHi - 6, { size: 9, color: C.emerald, weight: '700' });

        // Full Y-Axis & Grid Ticks (always visible from t=0)
        drawTag(ctx, 'SR', chX0 - 4, chTopY - 8, {
          size: 10, color: C.slate, align: 'right', baseline: 'middle', weight: '700', mono: true
        });
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(chX0, chTopY);
        ctx.lineTo(chX0, chBotY);
        ctx.stroke();

        var srTicks = [-0.1, 0.0, 0.2, 0.4, 0.6];
        for (var si = 0; si < srTicks.length; si++) {
          var sv = srTicks[si];
          var syTick = mapSRY(sv);
          ctx.strokeStyle = C.axis;
          ctx.beginPath();
          ctx.moveTo(chX0 - 4, syTick);
          ctx.lineTo(chX0 + 1, syTick);
          ctx.stroke();

          if (Math.abs(sv) > 1e-6) {
            ctx.strokeStyle = C.grid;
            ctx.beginPath();
            ctx.moveTo(chX0 + 2, syTick);
            ctx.lineTo(chX1, syTick);
            ctx.stroke();
          }

          drawTag(ctx, sv.toFixed(1), chX0 - 6, syTick, {
            size: 9, color: Math.abs(sv) < 1e-6 ? C.redBright : C.muted, align: 'right', mono: true, weight: '600'
          });
        }

        // Prominent SR = 0 Zero Waterline
        ctx.strokeStyle = curNom.sharpe < 0 ? 'rgba(239,83,80,0.88)' : 'rgba(248,113,113,0.52)';
        ctx.lineWidth = curNom.sharpe < 0 ? 1.6 : 1.2;
        setDashSafe(ctx, [4, 3]);
        ctx.beginPath();
        ctx.moveTo(chX0, yZero);
        ctx.lineTo(chX1, yZero);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        drawTag(ctx, '零线', 542, yZero - 8, {
          size: 9, color: curNom.sharpe < 0 ? C.redBright : C.slate, weight: '700'
        });

        // 0× Ghost Baseline Outlines for Both Bars
        var barW = 46;
        var yNom0 = mapSRY(ds.cost.nominal[0].sharpe);
        var yChamp0 = mapSRY(ds.cost.champion[0].sharpe);
        ctx.save();
        setDashSafe(ctx, [3, 3]);
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = 'rgba(251,146,60,0.42)';
        ctx.strokeRect(xNom - barW * 0.5, yNom0, barW, yZero - yNom0);
        ctx.strokeStyle = 'rgba(52,211,153,0.38)';
        ctx.strokeRect(xChamp - barW * 0.5, yChamp0, barW, yZero - yChamp0);
        setDashSafe(ctx, []);
        ctx.restore();

        // Left Sharpe Bar: Nominal CVaR (0.166 -> 0.057 -> -0.024 plunges below 0!)
        var yNomCur = mapSRY(curNom.sharpe);
        var isNeg = curNom.sharpe < 0;
        ctx.save();
        if (isNeg) {
          var negH = Math.max(6, yNomCur - yZero);
          ctx.shadowColor = 'rgba(239,83,80,0.75)';
          ctx.shadowBlur = 9;
          ctx.fillStyle = C.red;
          roundRectPath(ctx, xNom - barW * 0.5, yZero, barW, negH, 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          // Downward breach indicator arrow + crisp value below zero line
          drawTag(ctx, curNom.sharpe.toFixed(3), xNom, yZero + negH + 9, {
            size: 11, color: C.redBright, weight: '700', mono: true
          });
          drawTag(ctx, '破零', xNom + barW * 0.5 + 18, yZero + 9, {
            size: 10, color: C.redBright, weight: '700'
          });
        } else {
          var posH = Math.max(2, yZero - yNomCur);
          var nGrad = ctx.createLinearGradient(xNom, yNomCur, xNom, yZero);
          nGrad.addColorStop(0, costMult > 0.7 ? C.amber : C.gold);
          nGrad.addColorStop(1, 'rgba(247,183,49,0.35)');
          ctx.fillStyle = nGrad;
          roundRectPath(ctx, xNom - barW * 0.5, yNomCur, barW, posH, 3);
          ctx.fill();
          drawTag(ctx, curNom.sharpe.toFixed(3), xNom, yNomCur - 9, {
            size: 11, color: costMult > 0.7 ? C.amber : C.gold, weight: '700', mono: true
          });
        }
        ctx.restore();

        // Right Sharpe Bar: 两期+滞回 (0.632 -> 0.614 -> 0.596 rock-solid on plateau!)
        var yChampCur = mapSRY(curChamp.sharpe);
        var champH = Math.max(4, yZero - yChampCur);
        ctx.save();
        var cGrad = ctx.createLinearGradient(xChamp, yChampCur, xChamp, yZero);
        cGrad.addColorStop(0, C.emerald);
        cGrad.addColorStop(1, 'rgba(5,150,105,0.45)');
        if (costMult >= 1.2) {
          ctx.shadowColor = 'rgba(52,211,153,0.55)';
          ctx.shadowBlur = 10;
        }
        ctx.fillStyle = cGrad;
        roundRectPath(ctx, xChamp - barW * 0.5, yChampCur, barW, champH, 3);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();

        // Live Sharpe readout cleanly above green bar
        drawTag(ctx, curChamp.sharpe.toFixed(3), xChamp, yChampCur - 10, {
          size: 11.5, color: C.emerald, weight: '700', mono: true
        });

        // Bottom Cost Multiplier Checkpoint Rail (y = 387, aligned with Left Chamber!)
        var railR0 = 434, railR1 = 648, railRY = 387;
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(railR0, railRY);
        ctx.lineTo(railR1, railRY);
        ctx.stroke();

        var activeRX = lerp(railR0, railR1, clamp01(costMult / 2.0));
        ctx.strokeStyle = multColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(railR0, railRY);
        ctx.lineTo(activeRX, railRY);
        ctx.stroke();

        [
          { m: 0, lbl: '0×' },
          { m: 1, lbl: '1×' },
          { m: 2, lbl: '2×' }
        ].forEach(function (cs) {
          var sx = lerp(railR0, railR1, cs.m / 2.0);
          var reached = costMult >= cs.m - 0.1;
          ctx.fillStyle = reached ? multColor : '#1e293b';
          ctx.strokeStyle = reached ? C.ivory : C.muted;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sx, railRY, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          drawTag(ctx, cs.lbl, sx, railRY + 12, {
            size: 9, color: reached ? multColor : C.muted, mono: true, weight: '700'
          });
        });

        ctx.fillStyle = C.ivory;
        ctx.beginPath();
        ctx.arc(activeRX, railRY, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.restore(); // end Chamber 2 alpha

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
