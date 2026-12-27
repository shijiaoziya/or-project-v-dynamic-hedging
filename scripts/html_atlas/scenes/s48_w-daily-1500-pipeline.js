/**
 * Scene 48 (#w-daily-1500-pipeline): 每日 15:00 全系统闭环流水线
 * Pure Orbital Relay Single-Focal-Point Choreography (720x440, zoom = 1.0, ZERO bordered PPT boxes).
 *
 * Strict Token-Synchronized Single-Focal-Point Architecture:
 *   - One glowing clockwise orbital token travels around the circular 15:00 clock ring and lights
 *     STRICTLY the 1 station directly under the token (all 3 inactive stations strictly at 0.12 opacity):
 *     1. Station 1 (Top-Right): Tight 12-bar real 510880 TV K-line (window.drawTVCandles) closing at 15:00,
 *        passing physical swinging T-5 shutter blades.
 *     2. Station 2 (Bottom-Right): Pulsing golden neural lattice (Chronos-2) fanning out S = 300 paired FHS
 *        trajectories (fhs_6scenarios_real) into interlocking spinning cyan/purple BS+Futures gears.
 *     3. Station 3 (Bottom-Left): Miniature 3D SOCP cone + static-friction disc + metallic caliper.
 *        In crisis, cyan IH & purple Put bars physically grow out of the cone while ghost x_{t+1} dissolves.
 *     4. Station 4 (Top-Left): Coaxial NAV arc + elevated upper inner Margin arc (16.7px clear above 1.014亿,
 *        crimson 30% notch, ledger_3day_real). Finale lights ONLY Station 4 as NAV fills to sole 1.014亿.
 *   - Center Physical ||g|| Needle Gauge vs 0.05 Threshold Tick:
 *     * Rotation 1 (p = 0.00..0.44, 平静日): Emerald needle stays inside 0.05 (0.018), bounces off
 *       friction disc, and short-circuits along the glowing inner emerald dormant bypass to 12 o'clock.
 *     * Rotation 2 (p = 0.44..1.00, 危机日): Amber needle breaks through 0.05 -> 0.1257 IMMEDIATELY when
 *       危机日 begins (p = 0.48..0.55) with window.drawImpactFlash + subtle window.applyImpactShake!
 *   - 5 Tiny Anchor Micro-Tags ONLY: 15:00, ||g||, 0.05 (at threshold tick), IH, Put (+ sole finale 1.014亿).
 *
 * Registers: window.SCENE_STUDIO['w-daily-1500-pipeline']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  // Unified Project V Palette (documentary_screenplay.md §2.1)
  var C = {
    bg: '#0b0f19',
    gold: '#f7b731',
    goldCore: '#fef08a',
    amber: '#fb923c',
    cyan: '#38bdf8',
    cyanSoft: '#7dd3fc',
    put: '#c084fc',
    emerald: '#34d399',
    up: '#ef5350',
    down: '#26a69a',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 440;
  var KEYFRAMES = [
    { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
    { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
  ];

  // Orbital Clock Ring geometry
  var RING_CX = 360;
  var RING_CY = 224;
  var RING_R = 148;
  var DIM_OPACITY = 0.12;

  // Clockwise angular anchors (radians: -PI/2 = 12 o'clock, 0 = 3 o'clock)
  var ANG_SEAM = -Math.PI * 0.5;          // 12:00 seam (360, 76)
  var ANG_S1   = -0.628;                  // ~1:45 Station 1 junction
  var ANG_T5   = -0.068;                  // ~2:52 T-5 shutter gate
  var ANG_S2   =  0.663;                  // ~4:15 Station 2 junction
  var ANG_S3   =  Math.PI - 0.663;        // ~7:45 Station 3 junction (2.478)
  var ANG_S4   =  Math.PI + 0.628;        // ~10:15 Station 4 junction (3.770, continuous clockwise!)
  var ANG_SEAM_END = Math.PI * 1.5;       // 12:00 seam after full 2*PI clockwise sweep (4.712)

  // Verified 12-day real 510880 OHLC fallbacks (from real_data_bundle.json)
  var FALLBACK_CALM_12 = [
    [0.9648, 0.9680, 0.9589, 0.9641],
    [0.9614, 0.9638, 0.9550, 0.9577],
    [0.9576, 0.9623, 0.9458, 0.9488],
    [0.9472, 0.9498, 0.9377, 0.9403],
    [0.9386, 0.9445, 0.9337, 0.9417],
    [0.9398, 0.9447, 0.9355, 0.9389],
    [0.9361, 0.9411, 0.9309, 0.9337],
    [0.9370, 0.9421, 0.9329, 0.9360],
    [0.9360, 0.9412, 0.9263, 0.9320],
    [0.9347, 0.9430, 0.9294, 0.9403],
    [0.9403, 0.9450, 0.9382, 0.9405],
    [0.9383, 0.9408, 0.9337, 0.9389]
  ];

  var FALLBACK_CRISIS_12 = [
    [0.9994, 1.0030, 0.9973, 1.0000],
    [0.9969, 1.0208, 0.9920, 1.0148],
    [1.0133, 1.0521, 1.0086, 1.0488],
    [1.0493, 1.0622, 1.0432, 1.0569],
    [1.0555, 1.1231, 1.0489, 1.1181],
    [1.1169, 1.1241, 1.1100, 1.1176],
    [1.1208, 1.1280, 1.0324, 1.0368],
    [1.0417, 1.0781, 1.0379, 1.0745],
    [1.0738, 1.0806, 1.0576, 1.0601],
    [1.0641, 1.0934, 1.0581, 1.0885],
    [1.0893, 1.0956, 1.0580, 1.0637],
    [1.0613, 1.0826, 1.0583, 1.0785]
  ];

  var FALLBACK_FHS_6 = [
    { z:  1.28, r1:  0.133, r2:  0.182 },
    { z: -0.07, r1: -0.007, r2: -0.014 },
    { z:  1.42, r1:  0.149, r2: -0.130 },
    { z: -0.03, r1: -0.004, r2: -0.015 },
    { z: -0.59, r1: -0.061, r2:  0.356 },
    { z: -2.39, r1: -0.250, r2:  0.157 }
  ];

  // ---------------------------------------------------------------------------
  // Math & Easing Helpers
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

  function hash01(seed) {
    var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function ringPt(ang, r) {
    var rad = r !== undefined ? r : RING_R;
    return {
      x: RING_CX + rad * Math.cos(ang),
      y: RING_CY + rad * Math.sin(ang)
    };
  }

  function evalCubicBezier(p0, p1, p2, p3, t) {
    var u = 1 - t;
    var tt = t * t;
    var uu = u * u;
    var uuu = uu * u;
    var ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
    };
  }

  // Smooth spotlight [0..1] strictly tied to angular distance between token and station!
  function stationFocus(tokenAng, stationAng) {
    var d = Math.abs(tokenAng - stationAng);
    if (d > Math.PI) d = Math.abs(Math.PI * 2 - d);
    if (d <= 0.16) return 1.0;
    if (d >= 0.58) return 0.0;
    return 1.0 - easeInOutCubic((d - 0.16) / 0.42);
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '700') + ' ' + (o.size || 10.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.glow) {
      ctx.shadowColor = o.glow;
      ctx.shadowBlur = o.glowBlur || 6;
    }
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    var res;
    if (typeof root.drawMath === 'function') {
      res = root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]|\\text|\\mathrm/g, ''), x, y, o);
      res = { width: 44, height: (o.size || 10) * 1.2 };
    }
    ctx.restore();
    return res;
  }

  function drawGlowOrb(ctx, x, y, r, color, coreColor, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (typeof ctx.createRadialGradient === 'function') {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.8);
      g.addColorStop(0, color);
      g.addColorStop(0.32, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = coreColor || C.ivory;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAmbientHalo(ctx, x, y, r, rgbaCenter, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (typeof ctx.createRadialGradient === 'function') {
      var g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, rgbaCenter);
      g.addColorStop(1, 'rgba(11,15,25,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Real Data Extraction (fhs_6scenarios_real + ledger_3day_real + second_half_gating_real)
  // ---------------------------------------------------------------------------
  function rowsToCandles(rows) {
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      out.push({ o: r[0], h: r[1], l: r[2], c: r[3] });
    }
    return out;
  }

  function extractRealPayload(data) {
    var d = data || {};
    var fhs = d.fhs_6scenarios_real || {};
    var led = d.ledger_3day_real || {};
    var shg = d.second_half_gating_real || {};

    var sigmaCrisisPct = typeof fhs.sigma_hat_spot === 'number'
      ? fhs.sigma_hat_spot * 100
      : 10.45;
    var fhsScens = [];
    if (Array.isArray(fhs.scenarios) && fhs.scenarios.length >= 6) {
      for (var i = 0; i < 6; i++) {
        var sc = fhs.scenarios[i];
        fhsScens.push({
          z: typeof sc.z_spot === 'number' ? sc.z_spot : FALLBACK_FHS_6[i].z,
          r1: typeof sc.r1_spot_scaled === 'number' ? sc.r1_spot_scaled : FALLBACK_FHS_6[i].r1,
          r2: typeof sc.p2_r_spot === 'number' ? sc.p2_r_spot : FALLBACK_FHS_6[i].r2
        });
      }
    } else {
      fhsScens = FALLBACK_FHS_6.slice();
    }

    var day0 = (Array.isArray(led.days) && led.days.length > 0) ? led.days[0] : {};
    var xFut = typeof day0.x_fut === 'number' ? day0.x_fut : -0.414467;
    var xPut = typeof day0.x_put === 'number' ? day0.x_put : 0.166249;
    var marginPct = typeof day0.margin_pct === 'number' ? day0.margin_pct : 5.43;
    var netRetPct = typeof day0.net_ret_pct === 'number' ? day0.net_ret_pct : 1.4087;
    var endEqYi = typeof day0.end_equity_rmb === 'number'
      ? day0.end_equity_rmb / 1e8
      : 1.014087;

    var th = shg.thresholds || {};
    var rho = typeof th.dro_rho === 'number' ? th.dro_rho : 0.05;
    var gCrisis = 0.1257;
    var gCalm = 0.018;
    var sigmaCalmPct = 1.64;

    var calmCandles = null;
    var crisisCandles = null;
    if (Array.isArray(shg.episodes)) {
      for (var e = 0; e < shg.episodes.length; e++) {
        var ep = shg.episodes[e];
        if (!ep) continue;
        if (ep.id === 'ep4_2024sum_dual_lock' && ep.kline_window && Array.isArray(ep.kline_window.c_880)) {
          var kw4 = ep.kline_window;
          if (kw4.c_880.length >= 52) {
            calmCandles = [];
            for (var k4 = 40; k4 < 52; k4++) {
              calmCandles.push({
                o: kw4.o_880[k4],
                h: kw4.h_880[k4],
                l: kw4.l_880[k4],
                c: kw4.c_880[k4]
              });
            }
          }
        }
        if (ep.id === 'ep5_2024sep_breakthrough') {
          if (ep.metrics && typeof ep.metrics.g_net_max === 'number') {
            gCrisis = ep.metrics.g_net_max;
          }
          var kw5 = ep.kline_window;
          if (kw5 && Array.isArray(kw5.c_880) && kw5.c_880.length >= 12) {
            crisisCandles = [];
            for (var k5 = 0; k5 < 12; k5++) {
              crisisCandles.push({
                o: kw5.o_880[k5],
                h: kw5.h_880[k5],
                l: kw5.l_880[k5],
                c: kw5.c_880[k5]
              });
            }
          }
        }
      }
    }

    if (!calmCandles) calmCandles = rowsToCandles(FALLBACK_CALM_12);
    if (!crisisCandles) crisisCandles = rowsToCandles(FALLBACK_CRISIS_12);

    return {
      sigmaCrisisPct: sigmaCrisisPct,
      sigmaCalmPct: sigmaCalmPct,
      fhsScens: fhsScens,
      xFut: xFut,
      xPut: xPut,
      marginPct: marginPct,
      netRetPct: netRetPct,
      endEqYi: endEqYi,
      rho: rho,
      gCrisis: gCrisis,
      gCalm: gCalm,
      calmCandles: calmCandles,
      crisisCandles: crisisCandles
    };
  }

  function blendCandles(a, b, t) {
    var out = [];
    var n = Math.min(a.length, b.length);
    for (var i = 0; i < n; i++) {
      var o = lerp(a[i].o, b[i].o, t);
      var c = lerp(a[i].c, b[i].c, t);
      var h = Math.max(lerp(a[i].h, b[i].h, t), o, c);
      var l = Math.min(lerp(a[i].l, b[i].l, t), o, c);
      out.push({ o: o, h: h, l: l, c: c });
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Master Clockwise Token State (Single Source of Truth for Token + Lit Station!)
  // ---------------------------------------------------------------------------
  function evalTokenState(p) {
    var isCrisis = p >= 0.44;
    if (!isCrisis) {
      // Rotation 1 (Calm Day): dwells strictly on S1 (0..0.08), S2 (0.14..0.22), S3 (0.27..0.33), then emerald bypass (0.33..0.44)
      if (p < 0.08) {
        return { isCrisis: false, onRing: true, ang: ANG_S1, col: C.cyan, bypassT: 0 };
      }
      if (p < 0.14) {
        return { isCrisis: false, onRing: true, ang: lerp(ANG_S1, ANG_S2, easeInOutCubic(seg(p, 0.08, 0.14))), col: C.cyan, bypassT: 0 };
      }
      if (p < 0.22) {
        return { isCrisis: false, onRing: true, ang: ANG_S2, col: C.cyan, bypassT: 0 };
      }
      if (p < 0.27) {
        return { isCrisis: false, onRing: true, ang: lerp(ANG_S2, ANG_S3, easeInOutCubic(seg(p, 0.22, 0.27))), col: C.emerald, bypassT: 0 };
      }
      if (p < 0.33) {
        return { isCrisis: false, onRing: true, ang: ANG_S3, col: C.emerald, bypassT: 0 };
      }
      return { isCrisis: false, onRing: false, ang: ANG_S3, col: C.emerald, bypassT: easeInOutCubic(seg(p, 0.33, 0.435)) };
    }

    // Rotation 2 (Crisis Day): dwells strictly on S1 (0.48..0.57), S2 (0.62..0.70), S3 (0.74..0.83), S4 (0.88..0.94), seam close (0.94..1.00)
    if (p < 0.48) {
      return { isCrisis: true, onRing: true, ang: lerp(ANG_SEAM, ANG_S1, easeInOutCubic(seg(p, 0.44, 0.48))), col: C.gold, bypassT: 0 };
    }
    if (p < 0.57) {
      return { isCrisis: true, onRing: true, ang: ANG_S1, col: C.gold, bypassT: 0 };
    }
    if (p < 0.62) {
      return { isCrisis: true, onRing: true, ang: lerp(ANG_S1, ANG_S2, easeInOutCubic(seg(p, 0.57, 0.62))), col: C.gold, bypassT: 0 };
    }
    if (p < 0.70) {
      return { isCrisis: true, onRing: true, ang: ANG_S2, col: C.gold, bypassT: 0 };
    }
    if (p < 0.74) {
      return { isCrisis: true, onRing: true, ang: lerp(ANG_S2, ANG_S3, easeInOutCubic(seg(p, 0.70, 0.74))), col: C.put, bypassT: 0 };
    }
    if (p < 0.83) {
      return { isCrisis: true, onRing: true, ang: ANG_S3, col: C.put, bypassT: 0 };
    }
    if (p < 0.88) {
      return { isCrisis: true, onRing: true, ang: lerp(ANG_S3, ANG_S4, easeInOutCubic(seg(p, 0.83, 0.88))), col: C.cyan, bypassT: 0 };
    }
    if (p < 0.94) {
      return { isCrisis: true, onRing: true, ang: ANG_S4, col: C.goldCore, bypassT: 0 };
    }
    return { isCrisis: true, onRing: true, ang: lerp(ANG_S4, ANG_SEAM_END, easeInOutCubic(seg(p, 0.94, 0.995))), col: C.goldCore, bypassT: 0 };
  }

  // ---------------------------------------------------------------------------
  // Layer 1: Circular 15:00 Orbital Ring + Physical Center ||g|| Needle Gauge
  // ---------------------------------------------------------------------------
  function drawOrbitalRingAndCenterGauge(ctx, p, tok, payload, act) {
    var isCrisis = tok.isCrisis;
    var s3Pt = ringPt(ANG_S3);
    var seamPt = ringPt(ANG_SEAM);

    ctx.save();
    // Base circular orbital rail
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(RING_CX, RING_CY, RING_R, 0, Math.PI * 2);
    ctx.stroke();

    // Minimal 12 hour ticks around ring
    for (var tk = 0; tk < 12; tk++) {
      var a = -Math.PI * 0.5 + (tk / 12) * Math.PI * 2;
      var isCard = (tk % 3 === 0);
      var rIn = isCard ? RING_R - 8 : RING_R - 4;
      ctx.strokeStyle = isCard ? 'rgba(148,163,184,0.34)' : 'rgba(148,163,184,0.14)';
      ctx.lineWidth = isCard ? 1.5 : 0.9;
      ctx.beginPath();
      ctx.moveTo(RING_CX + rIn * Math.cos(a), RING_CY + rIn * Math.sin(a));
      ctx.lineTo(RING_CX + RING_R * Math.cos(a), RING_CY + RING_R * Math.sin(a));
      ctx.stroke();
    }

    // Minimalist 12 o'clock seam slit
    ctx.strokeStyle = isCrisis ? C.goldCore : C.emerald;
    ctx.globalAlpha = 0.30 + 0.70 * act.seam;
    ctx.lineWidth = 2.0 + act.seam * 1.4;
    ctx.beginPath();
    ctx.moveTo(seamPt.x, seamPt.y - 9);
    ctx.lineTo(seamPt.x, seamPt.y + 9);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Inner Green Dormant Short-Circuit Arc (S3 -> 12 o'clock seam)
    var bp0 = s3Pt;
    var bp1 = { x: 266, y: 232 };
    var bp2 = { x: 288, y: 130 };
    var bp3 = seamPt;
    var bGlow = act.bypass;

    ctx.strokeStyle = bGlow > 0.05
      ? 'rgba(52,211,153,' + (0.20 + 0.78 * bGlow).toFixed(2) + ')'
      : 'rgba(52,211,153,0.10)';
    ctx.lineWidth = bGlow > 0.05 ? 2.6 : 1.1;
    setDashSafe(ctx, bGlow > 0.05 ? [] : [4, 5]);
    ctx.beginPath();
    ctx.moveTo(bp0.x, bp0.y);
    ctx.bezierCurveTo(bp1.x, bp1.y, bp2.x, bp2.y, bp3.x, bp3.y);
    ctx.stroke();
    setDashSafe(ctx, []);

    if (bGlow > 0.05) {
      ctx.strokeStyle = 'rgba(52,211,153,' + (0.24 * bGlow).toFixed(2) + ')';
      ctx.lineWidth = 8.0;
      ctx.beginPath();
      ctx.moveTo(bp0.x, bp0.y);
      ctx.bezierCurveTo(bp1.x, bp1.y, bp2.x, bp2.y, bp3.x, bp3.y);
      ctx.stroke();

      var bPos = evalCubicBezier(bp0, bp1, bp2, bp3, tok.bypassT);
      drawGlowOrb(ctx, bPos.x, bPos.y, 5.0, C.emerald, C.ivory, bGlow);
    }
    ctx.restore();

    // Top Regime Tag + Anchor #1: crisp tiny "15:00" above 12 o'clock seam
    drawTag(ctx, isCrisis ? '危机日' : '平静日', RING_CX, 22, {
      size: 12,
      color: isCrisis ? C.amber : C.emerald,
      weight: '700',
      alpha: 0.90
    });
    drawTag(ctx, '15:00', RING_CX, 54, {
      size: 9.5,
      color: C.slate,
      mono: true,
      weight: '700',
      alpha: 0.78
    });

    // =========================================================================
    // CENTER PHYSICAL ||g|| NEEDLE GAUGE vs 0.05 THRESHOLD TICK
    // =========================================================================
    var gCx = RING_CX;
    var gCy = 242;
    var gR = 72;
    var gA0 = Math.PI * 0.92;
    var gSpan = Math.PI * 1.16;
    var gMax = 0.15;
    var threshFrac = payload.rho / gMax;
    var threshAng = gA0 + gSpan * threshFrac;

    // Live ||g|| needle value:
    //   - Calm (p < 0.44): stays green at 0.018 (rebounds softly at S3)
    //   - Crisis (p >= 0.44): breaks through 0.05 -> 0.1257 RIGHT AT p = 0.46..0.54!
    var curG;
    if (!isCrisis) {
      var calmRise = easeOutCubic(seg(p, 0.00, 0.08));
      var calmReb = seg(p, 0.28, 0.35);
      curG = payload.gCalm * (0.65 + 0.35 * calmRise) * (1 - 0.18 * Math.sin(calmReb * Math.PI));
    } else {
      var criSweep = easeOutCubic(seg(p, 0.46, 0.54));
      curG = lerp(payload.gCalm, payload.gCrisis, criSweep);
    }
    var gFrac = clamp01(curG / gMax);
    var needleAng = gA0 + gSpan * gFrac;
    var brokeThrough = curG > payload.rho;
    var cAlpha = lerp(0.22, 1.0, act.center);

    ctx.save();
    ctx.globalAlpha *= cAlpha;

    if (act.center > 0.05) {
      drawAmbientHalo(
        ctx, gCx, gCy - 12, 90,
        brokeThrough ? 'rgba(251,146,60,0.16)' : 'rgba(52,211,153,0.14)',
        act.center
      );
    }

    // Safe inner arc (0 .. 0.05, emerald tint)
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(52,211,153,0.34)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(gCx, gCy, gR, gA0, threshAng);
    ctx.stroke();

    // Breakthrough outer arc (0.05 .. 0.15, amber tint)
    ctx.strokeStyle = 'rgba(251,146,60,0.30)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(gCx, gCy, gR, threshAng, gA0 + gSpan);
    ctx.stroke();

    // Active swept arc behind needle
    if (gFrac > 0.005) {
      ctx.strokeStyle = brokeThrough ? C.amber : C.emerald;
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.arc(gCx, gCy, gR, gA0, needleAng);
      ctx.stroke();
    }

    // Physical 0.05 Threshold Barrier Tick
    var bx = gCx + gR * Math.cos(threshAng);
    var by = gCy + gR * Math.sin(threshAng);
    var tx0 = gCx + (gR - 10) * Math.cos(threshAng);
    var ty0 = gCy + (gR - 10) * Math.sin(threshAng);
    var tx1 = gCx + (gR + 10) * Math.cos(threshAng);
    var ty1 = gCy + (gR + 10) * Math.sin(threshAng);
    ctx.strokeStyle = brokeThrough ? C.goldCore : C.ivory;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tx0, ty0);
    ctx.lineTo(tx1, ty1);
    ctx.stroke();

    // Cinematic Impact Flash right as amber needle breaks through 0.05 (p = 0.49..0.60)!
    if (isCrisis && p >= 0.49 && p <= 0.60 && typeof root.drawImpactFlash === 'function') {
      var flashP = seg(p, 0.49, 0.60);
      root.drawImpactFlash(ctx, bx, by, 38, flashP, { color: '#fb923c', sparks: 8 });
    }

    // Physical Pivoting ||g|| Needle
    var nLen = gR - 8;
    var nx = gCx + nLen * Math.cos(needleAng);
    var ny = gCy + nLen * Math.sin(needleAng);
    ctx.strokeStyle = brokeThrough ? C.amber : C.emerald;
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gCx, gCy);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    drawGlowOrb(ctx, nx, ny, 3.0, brokeThrough ? C.amber : C.emerald, C.ivory, 0.45 + 0.55 * act.center);
    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(gCx, gCy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Anchor #2: "门槛 0.05" cleanly clear right of green bypass & above gauge arc
    drawTag(ctx, '门槛 0.05', tx1 - 6, 158, {
      size: 9.5,
      color: brokeThrough ? C.goldCore : C.slate,
      align: 'left',
      weight: '700',
      alpha: lerp(0.36, 1.0, act.center)
    });

    // Anchor #3: "风险拉力 ||g||" anchored under center pivot; appends live number ONLY when center active!
    if (act.center > 0.35) {
      drawTag(ctx, '风险拉力', gCx, gCy + 23, {
        size: 9.5,
        color: brokeThrough ? C.goldCore : C.slate,
        align: 'center',
        weight: '700',
        alpha: act.center * 0.92
      });
      var dispG = brokeThrough ? curG : payload.gCalm;
      var gExpr = brokeThrough
        ? '$\\|g\\|=' + dispG.toFixed(4) + '$'
        : '$\\|g\\|=' + dispG.toFixed(3) + '$';
      dm(ctx, gExpr, gCx, gCy + 42, {
        size: 13.0,
        color: brokeThrough ? C.amber : C.emerald,
        weight: 'bold',
        align: 'center',
        baseline: 'middle',
        alpha: act.center
      });
    } else {
      drawTag(ctx, '风险拉力', gCx, gCy + 22, {
        size: 9.0,
        color: C.slate,
        align: 'center',
        weight: '700',
        alpha: 0.36
      });
      dm(ctx, '$\\|g\\|$', gCx, gCy + 37, {
        size: 10.5,
        color: C.slate,
        weight: 'bold',
        align: 'center',
        baseline: 'middle',
        alpha: 0.36
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Station 1 (Top-Right): Tight Real TV K-Line + Physical Swinging T-5 Shutter
  // ---------------------------------------------------------------------------
  function drawStation1(ctx, p, isCrisis, crisisBlend, payload, act) {
    var a = lerp(DIM_OPACITY, 1.0, act.s1);
    var s1Pt = ringPt(ANG_S1);
    var t5Pt = ringPt(ANG_T5);

    if (act.s1 > 0.05) {
      drawAmbientHalo(ctx, 604, 122, 66, isCrisis ? 'rgba(247,183,49,0.16)' : 'rgba(56,189,248,0.12)', act.s1);
    }

    ctx.save();
    ctx.globalAlpha *= a;

    // Optical tether
    ctx.strokeStyle = isCrisis ? C.gold : C.cyanSoft;
    ctx.lineWidth = 1.2 + act.s1 * 0.8;
    ctx.beginPath();
    ctx.moveTo(s1Pt.x, s1Pt.y);
    ctx.lineTo(522, 122);
    ctx.stroke();

    // Station 1 functional micro-label (strictly below || icon y <= 48, clear above K-line)
    drawTag(ctx, '① 收盘行情', 607, 64, {
      size: 10.5, color: isCrisis ? C.gold : C.cyanSoft, align: 'center', weight: '700'
    });

    // Tight 12-Bar Real 510880 TV K-Line (strictly below top-right || icon y <= 48!)
    var kx = 524, ky = 78, kw = 166, kh = 84;
    var curCandles = blendCandles(payload.calmCandles, payload.crisisCandles, crisisBlend);

    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(kx, ky + kh);
    ctx.lineTo(kx + kw, ky + kh);
    ctx.stroke();

    var tvInfo = null;
    if (typeof root.drawTVCandles === 'function') {
      tvInfo = root.drawTVCandles(ctx, curCandles, kx, ky, kw, kh, {
        upColor: C.up,
        downColor: C.down,
        gridLines: 2,
        gridColor: 'rgba(148,163,184,0.08)',
        highlightIdx: isCrisis ? [8, 11] : [11],
        highlightColor: isCrisis ? 'rgba(247,183,49,0.16)' : 'rgba(56,189,248,0.12)'
      });
    }

    // Glowing 15:00 close cursor ONLY when Station 1 is lit (no stray glowing dot when dim!)
    var lastX = tvInfo ? tvInfo.idxToX(11) : (kx + kw - 7);
    var lastY = tvInfo ? tvInfo.priceToY(curCandles[11].c) : (ky + kh * 0.4);
    ctx.strokeStyle = isCrisis ? 'rgba(247,183,49,0.85)' : 'rgba(56,189,248,0.75)';
    ctx.lineWidth = 1.2;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(lastX, ky - 2);
    ctx.lineTo(lastX, ky + kh + 2);
    ctx.stroke();
    setDashSafe(ctx, []);
    if (act.s1 > 0.25) {
      drawGlowOrb(ctx, lastX, lastY, 2.8 + act.s1 * 1.4, isCrisis ? C.gold : C.cyan, C.ivory, act.s1);
    }
    ctx.restore();

    // Physical Swinging T-5 Shutter Blades on Ring
    var gateOpen = isCrisis ? seg(p, 0.57, 0.62) : seg(p, 0.08, 0.14);
    var gateAct = Math.sin(gateOpen * Math.PI);
    var swing = gateAct * 0.72;
    var gateCol = isCrisis ? C.amber : C.cyanSoft;
    ctx.save();
    ctx.globalAlpha *= lerp(DIM_OPACITY, 1.0, Math.max(act.s1 * 0.5, gateAct));
    ctx.translate(t5Pt.x, t5Pt.y);
    ctx.strokeStyle = gateCol;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(-10, 0);
    ctx.rotate(-swing);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(10, 0);
    ctx.rotate(swing);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-8, 0);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(-10, 0, 1.8, 0, Math.PI * 2);
    ctx.arc(10, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGear(ctx, cx, cy, r, teeth, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.fillStyle = color === C.cyan ? 'rgba(56,189,248,0.16)' : 'rgba(192,132,252,0.16)';
    ctx.lineWidth = 1.5;
    var rOut = r + 3.2;
    var rIn = r - 1.2;
    ctx.beginPath();
    for (var i = 0; i < teeth; i++) {
      var a0 = (i / teeth) * Math.PI * 2;
      var a1 = ((i + 0.22) / teeth) * Math.PI * 2;
      var a2 = ((i + 0.50) / teeth) * Math.PI * 2;
      var a3 = ((i + 0.72) / teeth) * Math.PI * 2;
      if (i === 0) ctx.moveTo(rIn * Math.cos(a0), rIn * Math.sin(a0));
      else ctx.lineTo(rIn * Math.cos(a0), rIn * Math.sin(a0));
      ctx.lineTo(rOut * Math.cos(a1), rOut * Math.sin(a1));
      ctx.lineTo(rOut * Math.cos(a2), rOut * Math.sin(a2));
      ctx.lineTo(rIn * Math.cos(a3), rIn * Math.sin(a3));
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Station 2 (Bottom-Right): Golden Neural Lattice -> S=300 FHS Fan -> Meshing Gears
  // ---------------------------------------------------------------------------
  function drawStation2(ctx, p, isCrisis, crisisBlend, payload, act) {
    var a = lerp(DIM_OPACITY, 1.0, act.s2);
    var s2Pt = ringPt(ANG_S2);

    if (act.s2 > 0.05) {
      drawAmbientHalo(ctx, 604, 316, 90, isCrisis ? 'rgba(247,183,49,0.18)' : 'rgba(56,189,248,0.12)', act.s2);
    }

    ctx.save();
    ctx.globalAlpha *= a;

    // Optical tether
    ctx.strokeStyle = isCrisis ? C.gold : C.cyanSoft;
    ctx.lineWidth = 1.2 + act.s2 * 0.8;
    ctx.beginPath();
    ctx.moveTo(s2Pt.x, s2Pt.y);
    ctx.lineTo(516, 314);
    ctx.stroke();

    // Station 2 functional micro-label
    drawTag(ctx, '② AI预测', 606, 256, {
      size: 10.5, color: isCrisis ? C.gold : C.cyanSoft, align: 'center', weight: '700'
    });

    // (A) Pulsing Golden Neural Lattice (3 -> 4 -> 3)
    var layers = [
      [{ x: 520, y: 294 }, { x: 520, y: 314 }, { x: 520, y: 334 }],
      [{ x: 542, y: 280 }, { x: 542, y: 302 }, { x: 542, y: 326 }, { x: 542, y: 348 }],
      [{ x: 564, y: 292 }, { x: 564, y: 314 }, { x: 564, y: 336 }]
    ];
    var pulsePhase = (p * 18) % 1;
    for (var l = 0; l < layers.length - 1; l++) {
      var L0 = layers[l];
      var L1 = layers[l + 1];
      for (var i0 = 0; i0 < L0.length; i0++) {
        for (var i1 = 0; i1 < L1.length; i1++) {
          var wave = 0.5 + 0.5 * Math.sin((pulsePhase * 2 - l * 0.45 - (i0 + i1) * 0.15) * Math.PI * 2);
          ctx.strokeStyle = isCrisis
            ? 'rgba(247,183,49,' + (0.20 + 0.50 * wave).toFixed(2) + ')'
            : 'rgba(125,211,252,' + (0.18 + 0.36 * wave).toFixed(2) + ')';
          ctx.lineWidth = 0.8 + wave * 0.7;
          ctx.beginPath();
          ctx.moveTo(L0[i0].x, L0[i0].y);
          ctx.lineTo(L1[i1].x, L1[i1].y);
          ctx.stroke();
        }
      }
    }
    for (var ln = 0; ln < layers.length; ln++) {
      for (var ni = 0; ni < layers[ln].length; ni++) {
        drawGlowOrb(ctx, layers[ln][ni].x, layers[ln][ni].y, 2.5, isCrisis ? C.gold : C.cyan, C.ivory, 0.95);
      }
    }

    // (B) S = 300 Paired FHS Paths Fanning Outward
    var fx0 = 566, fx1 = 640, fyMid = 314;
    var fanReveal = isCrisis ? easeOutCubic(seg(p, 0.60, 0.67)) : easeOutCubic(seg(p, 0.12, 0.19));
    var spreadScale = lerp(0.22, 1.0, crisisBlend) * (0.45 + 0.55 * fanReveal);

    for (var bg = 0; bg < 18; bg++) {
      var u = (bg / 17) * 2 - 1;
      var amp1 = u * 28 * spreadScale;
      var amp2 = (u * 0.85 + (hash01(bg + 13) - 0.5) * 0.7) * 40 * spreadScale;
      ctx.strokeStyle = isCrisis
        ? (bg % 3 === 0 ? 'rgba(192,132,252,0.24)' : 'rgba(247,183,49,0.22)')
        : 'rgba(56,189,248,0.18)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(fx0, fyMid);
      ctx.quadraticCurveTo(lerp(fx0, fx1, 0.45), fyMid - amp1, fx1, fyMid - amp2);
      ctx.stroke();
    }

    for (var s = 0; s < payload.fhsScens.length; s++) {
      var sc = payload.fhsScens[s];
      var yMid = fyMid - clamp(sc.r1 * 105, -28, 28) * spreadScale;
      var yEnd = fyMid - clamp((sc.r1 + sc.r2 * 0.45) * 105, -42, 42) * spreadScale;
      var isTail = sc.z < -1.5;
      ctx.strokeStyle = isTail
        ? (isCrisis ? C.up : C.cyanSoft)
        : (s % 2 === 0 ? (isCrisis ? C.gold : C.cyan) : C.put);
      ctx.lineWidth = isTail ? 1.9 : 1.25;
      ctx.beginPath();
      ctx.moveTo(fx0, fyMid);
      ctx.bezierCurveTo(
        lerp(fx0, fx1, 0.36), yMid,
        lerp(fx0, fx1, 0.72), lerp(yMid, yEnd, 0.6),
        fx1, yEnd
      );
      ctx.stroke();
    }

    // (C) Spinning Interlocking BS / Futures Gears
    var spinRate = isCrisis ? (p * 18.0) : (p * 7.5);
    drawGear(ctx, 660, 296, 15, 8, spinRate, C.cyan);
    drawGear(ctx, 680, 326, 13, 7, -spinRate * (8 / 7) + 0.25, C.put);

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Station 3 (Bottom-Left): 3D SOCP Cone + Growing IH/Put Bars Out of Cone
  // ---------------------------------------------------------------------------
  function drawStation3(ctx, p, isCrisis, payload, act) {
    var a = lerp(DIM_OPACITY, 1.0, act.s3);
    var s3Pt = ringPt(ANG_S3);

    if (act.s3 > 0.05) {
      drawAmbientHalo(ctx, 124, 316, 90, isCrisis ? 'rgba(192,132,252,0.18)' : 'rgba(52,211,153,0.14)', act.s3);
    }

    ctx.save();
    ctx.globalAlpha *= a;

    // Optical tether
    ctx.strokeStyle = isCrisis ? C.put : C.emerald;
    ctx.lineWidth = 1.2 + act.s3 * 0.8;
    ctx.beginPath();
    ctx.moveTo(s3Pt.x, s3Pt.y);
    ctx.lineTo(198, 314);
    ctx.stroke();

    // Station 3 functional micro-label
    drawTag(ctx, '③ 寻优下仓', 114, 258, {
      size: 10.5, color: isCrisis ? C.put : C.emerald, align: 'center', weight: '700'
    });

    // (A) Miniature 3D SOCP Ice-Cream Cone + Static-Friction Disc at (164, 310)
    var cx = 164, cy = 310, rx = 30, h = 58;
    var topY = cy - h * 0.48;
    var apexY = cy + h * 0.44;
    var rY = rx * 0.34;
    var boost = isCrisis ? act.s3 : 0.15 * act.s3;

    var bodyFill = 'rgba(192,132,252,0.24)';
    if (typeof ctx.createLinearGradient === 'function') {
      var lg = ctx.createLinearGradient(cx - rx, topY, cx + rx, topY);
      lg.addColorStop(0, 'rgba(56,189,248,' + (0.28 + 0.30 * boost).toFixed(2) + ')');
      lg.addColorStop(0.5, 'rgba(192,132,252,' + (0.28 + 0.32 * boost).toFixed(2) + ')');
      lg.addColorStop(1, 'rgba(109,40,217,' + (0.16 + 0.22 * boost).toFixed(2) + ')');
      bodyFill = lg;
    }
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(cx - rx, topY);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(cx + rx, topY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(192,132,252,' + (0.20 + 0.24 * boost).toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(cx, topY, rx, rY, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = boost > 0.35 ? C.ivory : C.put;
    ctx.lineWidth = 1.4 + boost * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - rx, topY);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(cx + rx, topY);
    ctx.stroke();
    ctx.strokeStyle = C.put;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(cx, topY, rx, rY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Static-friction disc at apex
    var discRx = 28, discRy = 9.5;
    ctx.fillStyle = isCrisis ? 'rgba(251,146,60,0.22)' : 'rgba(52,211,153,0.24)';
    ctx.strokeStyle = isCrisis ? C.amber : C.emerald;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, apexY, discRx, discRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Calm day emerald rebound ripple off friction disc
    if (!isCrisis && p >= 0.27 && p <= 0.36) {
      var reb = seg(p, 0.27, 0.35);
      ctx.strokeStyle = 'rgba(52,211,153,' + ((1 - reb) * 0.85).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, apexY, discRx * (0.85 + 0.55 * reb), discRy * (0.85 + 0.55 * reb), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // (B) IH (Cyan) & Put (Purple) Bars Physically Growing OUT of the Cone!
    var barOriginX = cx - rx + 2;
    var barGrow = isCrisis ? easeOutCubic(seg(p, 0.72, 0.80)) : 0;
    var maxTrackW = 86;

    var calX = barOriginX - maxTrackW - 10;
    ctx.strokeStyle = isCrisis ? 'rgba(247,183,49,0.75)' : 'rgba(52,211,153,0.55)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(calX + 8, 284);
    ctx.lineTo(calX, 284);
    ctx.lineTo(calX, 336);
    ctx.lineTo(calX + 8, 336);
    ctx.stroke();

    ctx.fillStyle = 'rgba(56,189,248,0.12)';
    ctx.fillRect(barOriginX - maxTrackW, 290, maxTrackW, 14);
    ctx.fillStyle = 'rgba(192,132,252,0.12)';
    ctx.fillRect(barOriginX - maxTrackW, 314, maxTrackW, 14);

    // Anchors #4 & #5: tiny "IH" and "Put" labels clearly identifying the two bars!
    var ihLen = Math.min(maxTrackW, maxTrackW * Math.abs(payload.xFut) * 2.15 * barGrow);
    if (ihLen > 1) {
      ctx.fillStyle = C.cyan;
      ctx.fillRect(barOriginX - ihLen, 290, ihLen, 14);
    }
    drawTag(ctx, 'IH', calX - 8, 297, {
      size: 8.5, color: ihLen > 4 ? C.cyan : C.slate, mono: true, weight: '700', align: 'right'
    });

    var putLen = Math.min(maxTrackW, maxTrackW * Math.abs(payload.xPut) * 2.15 * barGrow);
    if (putLen > 1) {
      ctx.fillStyle = C.put;
      ctx.fillRect(barOriginX - putLen, 314, putLen, 14);
    }
    drawTag(ctx, 'Put', calX - 8, 321, {
      size: 8.5, color: putLen > 4 ? C.put : C.slate, mono: true, weight: '700', align: 'right'
    });

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Station 4 (Top-Left): Coaxial NAV Arc Filling to SOLE Headline 1.014亿
  // ---------------------------------------------------------------------------
  function drawStation4(ctx, p, isCrisis, payload, act) {
    var a = lerp(DIM_OPACITY, 1.0, act.s4);
    var s4Pt = ringPt(ANG_S4);

    if (act.s4 > 0.05) {
      drawAmbientHalo(ctx, 118, 132, 86, 'rgba(247,183,49,0.18)', act.s4);
    }

    ctx.save();
    ctx.globalAlpha *= a;

    // Optical tether
    ctx.strokeStyle = isCrisis ? C.gold : C.slate;
    ctx.lineWidth = 1.2 + act.s4 * 0.8;
    ctx.beginPath();
    ctx.moveTo(s4Pt.x, s4Pt.y);
    ctx.lineTo(176, 132);
    ctx.stroke();

    // Station 4 functional micro-label (clear above outer NAV arc y = 78)
    drawTag(ctx, '④ 盘后算账', 118, 62, {
      size: 10.5, color: C.gold, align: 'center', weight: '700'
    });

    var settleT = isCrisis ? easeOutCubic(seg(p, 0.83, 0.895)) : 0;
    var curEqYi = lerp(1.000, payload.endEqYi, settleT);
    var curMargin = lerp(0.0, payload.marginPct, settleT);

    var cx = 118, cy = 132;
    var navR = 54;
    var arcStart = Math.PI * 0.76;
    var arcEnd = Math.PI * 2.24;
    var arcSpan = arcEnd - arcStart;

    // Outer Coaxial NAV Arc Track
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(148,163,184,0.20)';
    ctx.lineWidth = 6.0;
    ctx.beginPath();
    ctx.arc(cx, cy, navR, arcStart, arcEnd);
    ctx.stroke();

    // Filling Luminous Gold/Ivory NAV Arc (1.000 -> 1.014亿)
    var eqFrac = 0.48 + 0.40 * settleT;
    var navTipAng = arcStart + arcSpan * eqFrac;
    ctx.strokeStyle = settleT > 0.05 ? C.gold : C.slate;
    ctx.lineWidth = 6.0;
    ctx.beginPath();
    ctx.arc(cx, cy, navR, arcStart, navTipAng);
    ctx.stroke();

    if (act.s4 > 0.25) {
      drawGlowOrb(
        ctx,
        cx + navR * Math.cos(navTipAng),
        cy + navR * Math.sin(navTipAng),
        3.6, C.goldCore, C.ivory, act.s4
      );
    }

    // Elevated Upper-Cap Inner Margin Arc (1.12*PI .. 1.88*PI -> lowest y = 117.3, >=16px CLEAR above 1.014亿!)
    var mgR = 40;
    var mgA0 = Math.PI * 1.12;
    var mgSpan = Math.PI * 0.76;
    var mgRedAng = mgA0 + mgSpan * 0.75; // 30% / 40% = 0.75
    ctx.strokeStyle = 'rgba(56,189,248,0.18)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, mgR, mgA0, mgRedAng);
    ctx.stroke();

    // Crimson >30% redline zone & notch
    ctx.strokeStyle = 'rgba(239,83,80,0.72)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, mgR, mgRedAng, mgA0 + mgSpan);
    ctx.stroke();
    ctx.strokeStyle = C.up;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + (mgR - 5) * Math.cos(mgRedAng), cy + (mgR - 5) * Math.sin(mgRedAng));
    ctx.lineTo(cx + (mgR + 5) * Math.cos(mgRedAng), cy + (mgR + 5) * Math.sin(mgRedAng));
    ctx.stroke();

    // Safe emerald-cyan margin fill (5.43% << 30%)
    var mFrac = clamp01(curMargin / 40.0);
    if (mFrac > 0.005) {
      ctx.strokeStyle = C.emerald;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy, mgR, mgA0, mgA0 + mgSpan * mFrac);
      ctx.stroke();
    }

    // SOLE HEADLINE NUMBER: centered cleanly at y = cy + 10 = 142 (16.7px below inner margin arc!)
    if (act.s4 > 0.25) {
      drawTag(ctx, curEqYi.toFixed(3) + '亿', cx, cy + 10, {
        size: 16.0,
        color: C.ivory,
        mono: true,
        weight: '700',
        glow: 'rgba(247,183,49,0.55)',
        glowBlur: 10,
        alpha: act.s4
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Layer 3: Glowing Clockwise Orbital Token + Dissolving Ghost x_{t+1}
  // ---------------------------------------------------------------------------
  function drawOrbitalToken(ctx, p, tok) {
    if (tok.onRing) {
      ctx.save();
      var tailSpan = 0.24;
      ctx.strokeStyle = tok.col;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(RING_CX, RING_CY, RING_R, tok.ang - tailSpan, tok.ang);
      ctx.stroke();
      ctx.restore();

      var pt = ringPt(tok.ang);
      drawGlowOrb(ctx, pt.x, pt.y, 5.2, tok.col, C.ivory, 1.0);
    }

    // Ghost x_{t+1} detaches & dissolves into sparkles near 9 o'clock during S3->S4 launch
    if (tok.isCrisis && p >= 0.80 && p <= 0.89) {
      var gT = seg(p, 0.80, 0.89);
      var gAlpha = Math.sin(gT * Math.PI) * (1 - gT * 0.3);
      var gx = lerp(212, 166, easeOutCubic(gT));
      var gy = lerp(236, 206, easeOutCubic(gT));
      ctx.save();
      ctx.globalAlpha = gAlpha;
      ctx.strokeStyle = C.put;
      ctx.lineWidth = 1.3;
      setDashSafe(ctx, [2, 2]);
      ctx.beginPath();
      ctx.arc(gx, gy, 7 + gT * 5, 0, Math.PI * 2);
      ctx.stroke();
      setDashSafe(ctx, []);
      for (var dp = 0; dp < 10; dp++) {
        var da = (dp / 10) * Math.PI * 2 + gT * 1.4;
        var dr = 5 + gT * (14 + hash01(dp + 5) * 14);
        ctx.fillStyle = dp % 2 === 0 ? C.put : C.cyanSoft;
        ctx.globalAlpha = gAlpha * (1 - gT * 0.65);
        ctx.beginPath();
        ctx.arc(gx + dr * Math.cos(da), gy + dr * Math.sin(da), 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Expanding resonance pulse right as feedback token crosses 12 o'clock seam
    if (tok.isCrisis && p >= 0.95) {
      var crossT = seg(p, 0.95, 1.00);
      var sp = ringPt(ANG_SEAM);
      ctx.save();
      ctx.strokeStyle = 'rgba(254,240,138,' + ((1 - crossT) * 0.85).toFixed(2) + ')';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7 + crossT * 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // Studio Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-daily-1500-pipeline'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var payload = extractRealPayload(data);

    return root.createStudioStage(el, {
      title: '每日 15:00 全系统闭环流水线',
      height: WORLD_H,
      duration: 13.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Documentary subtitles carry full math & data narrative
        if (st && typeof st.setSubtitle === 'function') {
          if (p < 0.12) {
            st.setSubtitle('【平静日 · Ch1】15:00 收盘打包 $(S_t,\\mathrm{IV}_t,c_t,x_{t-1}^{\\mathrm{eff}})$，穿过 $T{-}5$ 展期闸门。');
          } else if (p < 0.24) {
            st.setSubtitle('【平静日 · Ch2】Chronos-2 预测低波 $\\hat{\\sigma}=' + payload.sigmaCalmPct.toFixed(2) + '\\%$，$S=300$ 情景束紧凑，齿轮输出 $(h,\\Sigma)$。');
          } else if (p < 0.34) {
            st.setSubtitle('【平静日 · Ch3】$\\|g\\|=' + payload.gCalm.toFixed(3) + ' < \\rho=0.05$，指针留在安全绿区，被静摩擦圆盘弹回锁零。');
          } else if (p < 0.44) {
            st.setSubtitle('【平静日 · 休眠短路】无需调仓！令牌直走绿色 $x=0$ 休眠回路回传至次日，零换手零损耗。');
          } else if (p < 0.58) {
            st.setSubtitle('【2024.924 危机日 · 破闸启动】高波收盘 15:00，$\\|g\\|=' + payload.gCrisis.toFixed(4) + '>0.05$ 瞬间击穿静摩擦，冲开 $T{-}5$ 闸门！');
          } else if (p < 0.72) {
            st.setSubtitle('【2024.924 · Ch2】2024-10-11 预测飙至 $\\hat{\\sigma}=' + payload.sigmaCrisisPct.toFixed(2) + '\\%$，$S=300$ 情景扇大幅张开，齿轮输出 $300\\times 6$ 矩阵。');
          } else if (p < 0.85) {
            st.setSubtitle('【2024.924 · Ch3】SOCP 锥长出实盘仓位条 $x_t^{\\mathrm{exec}}=(' + payload.xFut.toFixed(3) + ',+' + payload.xPut.toFixed(3) + ')$，次期幻影 $x_{t+1}$ 消散。');
          } else {
            st.setSubtitle('【2024.924 · Ch4 盯市闭环】2024-10-16 一亿净值升至 $V=' + payload.endEqYi.toFixed(3) + '$ 亿（$R_{\\mathrm{net}}=+' + payload.netRetPct.toFixed(2) + '\\%$，保证金 $' + payload.marginPct.toFixed(2) + '\\%\\ll 30\\%$），跨缝回传第 $t{+}1$ 日。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };

        cam.apply(ctx);

        // Subtle camera micro-shake right when amber ||g|| needle smashes past 0.05 (p = 0.49..0.57)
        var shakeImpulse = (p >= 0.49 && p < 0.57) ? Math.pow(1 - seg(p, 0.49, 0.57), 2) : 0;
        var shake = (shakeImpulse > 0.005 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 2.8, freq: 44 })
          : null;

        var tok = evalTokenState(p);
        var isCrisis = tok.isCrisis;
        var crisisBlend = easeInOutCubic(seg(p, 0.43, 0.47));

        // STRICT Token-Synchronized Station Activation (ONLY the station under the token is lit!)
        var act = {
          s1: tok.onRing ? stationFocus(tok.ang, ANG_S1) : 0,
          s2: tok.onRing ? stationFocus(tok.ang, ANG_S2) : 0,
          s3: tok.onRing ? stationFocus(tok.ang, ANG_S3) : 0,
          s4: tok.onRing ? (isCrisis && p >= 0.93 ? 1.0 : stationFocus(tok.ang, ANG_S4)) : 0,
          bypass: !isCrisis && !tok.onRing ? (1 - seg(p, 0.425, 0.44)) : 0,
          center: !isCrisis
            ? (p >= 0.25 && p <= 0.43 ? 1.0 : 0.0)
            : (p >= 0.48 && p <= 0.83 ? 1.0 : (p > 0.83 && p < 0.87 ? 1 - seg(p, 0.83, 0.87) : 0.0)),
          seam: isCrisis ? seg(p, 0.94, 0.99) : seg(p, 0.40, 0.44)
        };

        // Layer 1: Master Orbital Clock Ring + Inner Dormant Bypass + Physical Center ||g|| Needle Gauge
        drawOrbitalRingAndCenterGauge(ctx, p, tok, payload, act);

        // Layer 2: 4 Borderless Micro-Machines (ONLY the token's active station is lit; others at 0.12 opacity!)
        drawStation1(ctx, p, isCrisis, crisisBlend, payload, act);
        drawStation2(ctx, p, isCrisis, crisisBlend, payload, act);
        drawStation3(ctx, p, isCrisis, payload, act);
        drawStation4(ctx, p, isCrisis, payload, act);

        // Layer 3: Glowing Clockwise Orbital Token + Dissolving Ghost x_{t+1} + Seam Resonance
        drawOrbitalToken(ctx, p, tok);

        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
