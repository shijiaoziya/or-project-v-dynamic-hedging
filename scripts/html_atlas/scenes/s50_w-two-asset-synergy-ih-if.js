/**
 * Scene 50 (#w-two-asset-synergy-ih-if): 双工具分工与 IH 胜过 IF 的实证
 * Flagship 3Blue1Brown Single-Focal-Point 3-Act Cinema Choreography (Anti-PPT, ZERO bordered cards).
 *
 * Stage (720x430, zoom = 1.0, ONE lit focal point per act):
 *   - Act 1 (p = 0.00..0.34, Full-Screen Physical Springs):
 *       Golden 510880 mass tethered by two large oscillating helical springs:
 *         * Top cyan IH spring: tightly wound & stiff, tracking 510880 tightly in-phase (rho by physics!)
 *         * Bottom orange IF spring: loose & sagging with visible phase lag, pouring heavy red
 *           carry droplets into a glowing crimson pool ("2× 失血").
 *   - Act 2 (p = 0.34..0.68, Springs Dock Tiny -> Full-Screen Phase Portrait):
 *       Springs smoothly dock into a <=18%-width quiet thumbnail (opacity 0.14); full-screen
 *       (|x_fut|, x_put 平值认沽) scatter flies sequentially into 3 clusters:
 *         1) Origin emerald vortex swallows (0,0) ("休眠 83.4%")
 *         2) Cyan rail fires horizontally ("仅IH")
 *         3) Diagonal burst lights up cyan+purple joint quadrant ("联合 12.9%") — only active cluster bright!
 *   - Act 3 (p = 0.68..1.00, Clean Wipe -> Single Full-Screen OOS Sharpe Climax):
 *       Single full-screen "单期基准 CVaR (无DRO)" OOS Sharpe bar stage:
 *       IH+平值沽 (0.133) -> IF+平值沽 (0.119) rise one by one; 3rd bar IH+IF+沽 rises then
 *       physically CRACKS with jagged fractures & falling shards, sinking to 0.083 ("共线退化")!
 *
 * Reads data.two_asset_ih_if_real with exact verified fallback from champion_v3_daily.parquet,
 * market_panel.parquet, and outputs/tables/m6d_ih_vs_if_comparison.csv.
 *
 * Registers: window.SCENE_STUDIO['w-two-asset-synergy-ih-if'] via window.createStudioStage
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    gold: '#f7b731',
    goldCore: '#fef08a',
    cyan: '#38bdf8',
    cyanBright: '#7dd3fc',
    put: '#c084fc',
    emerald: '#34d399',
    orange: '#fb923c',
    red: '#ef5350',
    magenta: '#f472b6',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.44)',
    pillBg: 'rgba(11,15,25,0.88)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 430;
  var KEYFRAMES = [
    { p: 0.00, cx: 360, cy: 215, zoom: 1.0 },
    { p: 1.00, cx: 360, cy: 215, zoom: 1.0 }
  ];

  // ---------------------------------------------------------------------------
  // Verified Authentic Fallback Data (champion_v3_daily.parquet + m6d_ih_vs_if)
  // Format: [|x_fut|, x_put, iv_atm_put]
  // ---------------------------------------------------------------------------
  var FALLBACK_DORMANT = [
    [0.0, 0.0, 0.094], [0.0, 0.0, 0.123], [0.0, 0.0, 0.130], [0.0, 0.0, 0.136],
    [0.0, 0.0, 0.142], [0.0, 0.0, 0.148], [0.0, 0.0, 0.153], [0.0, 0.0, 0.157],
    [0.0, 0.0, 0.162], [0.0, 0.0, 0.167], [0.0, 0.0, 0.172], [0.0, 0.0, 0.179],
    [0.0, 0.0, 0.185], [0.0, 0.0, 0.193], [0.0, 0.0, 0.200], [0.0, 0.0, 0.210],
    [0.0, 0.0, 0.220], [0.0, 0.0, 0.231], [0.0, 0.0, 0.254], [0.0, 0.0, 0.310]
  ];

  var FALLBACK_IH_ONLY = [
    [0.414, 0.0, 0.412], [0.414, 0.0, 0.313], [0.396, 0.0, 0.316], [0.365, 0.0, 0.241],
    [0.332, 0.0, 0.354], [0.327, 0.0, 0.325], [0.309, 0.0, 0.230], [0.303, 0.0, 0.295],
    [0.291, 0.0, 0.286], [0.277, 0.0, 0.207], [0.256, 0.0, 0.252], [0.232, 0.0, 0.231],
    [0.226, 0.0, 0.212], [0.226, 0.0, 0.174], [0.216, 0.0, 0.215], [0.207, 0.0, 0.356],
    [0.195, 0.0, 0.204], [0.187, 0.0, 0.209], [0.170, 0.0, 0.226], [0.158, 0.0, 0.201],
    [0.153, 0.0, 0.175], [0.095, 0.0, 0.243], [0.043, 0.0, 0.185]
  ];

  var FALLBACK_JOINT = [
    [0.063, 0.055, 0.199], [0.213, 0.101, 0.289], [0.251, 0.129, 0.218], [0.177, 0.150, 0.258],
    [0.215, 0.151, 0.295], [0.261, 0.156, 0.221], [0.172, 0.165, 0.194], [0.201, 0.166, 0.183],
    [0.105, 0.168, 0.269], [0.161, 0.171, 0.188], [0.345, 0.173, 0.217], [0.372, 0.178, 0.208],
    [0.204, 0.183, 0.185], [0.327, 0.186, 0.310], [0.223, 0.187, 0.211], [0.320, 0.190, 0.312],
    [0.382, 0.192, 0.275], [0.423, 0.197, 0.303], [0.429, 0.201, 0.195], [0.297, 0.209, 0.194],
    [0.265, 0.212, 0.246], [0.237, 0.212, 0.205], [0.260, 0.219, 0.260], [0.432, 0.222, 0.332],
    [0.770, 0.224, 0.315], [0.338, 0.225, 0.264], [0.289, 0.226, 0.253], [0.242, 0.227, 0.245],
    [0.307, 0.230, 0.285], [0.370, 0.239, 0.298], [0.509, 0.243, 0.295], [0.217, 0.247, 0.176],
    [0.369, 0.249, 0.276], [0.286, 0.253, 0.280], [0.306, 0.256, 0.210], [0.335, 0.256, 0.207],
    [0.286, 0.259, 0.253], [0.297, 0.261, 0.230], [0.209, 0.262, 0.305], [0.330, 0.265, 0.236],
    [0.323, 0.268, 0.225], [0.319, 0.273, 0.295], [0.338, 0.276, 0.307], [0.421, 0.278, 0.160],
    [0.396, 0.282, 0.252], [0.319, 0.285, 0.213], [0.251, 0.287, 0.219], [0.452, 0.295, 0.401],
    [0.166, 0.299, 0.317], [0.461, 0.301, 0.272], [0.340, 0.306, 0.151], [0.325, 0.314, 0.303],
    [0.644, 0.322, 0.273], [0.376, 0.330, 0.185], [0.557, 0.336, 0.189], [0.313, 0.340, 0.246],
    [0.336, 0.355, 0.181], [0.505, 0.367, 0.182], [0.469, 0.373, 0.159], [0.452, 0.383, 0.382],
    [0.442, 0.395, 0.292], [0.618, 0.400, 0.353], [0.586, 0.403, 0.194], [0.467, 0.406, 0.195],
    [0.644, 0.449, 0.296], [0.515, 0.471, 0.290], [0.585, 0.641, 0.219]
  ];

  var FALLBACK_PUT_ONLY = [
    [0.0, 0.225, 0.258], [0.0, 0.186, 0.311], [0.0, 0.187, 0.331], [0.0, 0.220, 0.145]
  ];

  // ---------------------------------------------------------------------------
  // Math, Easing & Drawing Helpers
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

  function easeOutBack(t) {
    var x = clamp01(t);
    var c1 = 1.45;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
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

  function numOr(v, fb) {
    return (typeof v === 'number' && isFinite(v)) ? v : fb;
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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return { width: 42, height: (o.size || 11) * 1.2 };
  }

  function ivToRGB(iv) {
    var v = clamp(iv > 1.5 ? iv / 100 : iv, 0.10, 0.44);
    var stops = [
      { v: 0.12, r: 52,  g: 211, b: 153 },
      { v: 0.19, r: 56,  g: 189, b: 248 },
      { v: 0.25, r: 247, g: 183, b: 49  },
      { v: 0.32, r: 244, g: 114, b: 182 },
      { v: 0.42, r: 239, g: 83,  b: 80  }
    ];
    if (v <= stops[0].v) return stops[0];
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i], b = stops[i + 1];
      if (v <= b.v) {
        var t = (v - a.v) / Math.max(1e-6, b.v - a.v);
        return {
          r: Math.round(lerp(a.r, b.r, t)),
          g: Math.round(lerp(a.g, b.g, t)),
          b: Math.round(lerp(a.b, b.b, t))
        };
      }
    }
    return stops[stops.length - 1];
  }

  function ivToColor(iv, alpha) {
    var rgb = ivToRGB(iv);
    if (alpha == null) return 'rgb(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ')';
    return 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',' + clamp01(alpha).toFixed(3) + ')';
  }

  // ---------------------------------------------------------------------------
  // Real-Data Adapter (reads data.two_asset_ih_if_real + verified fallback)
  // ---------------------------------------------------------------------------
  function normalizeData(data) {
    var raw = (data && data.two_asset_ih_if_real) || {};

    var out = {
      dormantPct: 83.4,
      ihOnlyPct: 3.5,
      ihOnlyAbsFutPct: 22.4,
      jointPct: 12.9,
      jointAbsFutPct: 33.8,
      jointPutPct: 26.5,
      bars: [
        { key: 'IH+Put',    label: 'IH+平值沽', sharpe: 0.133, color: C.cyan },
        { key: 'IF+Put',    label: 'IF+平值沽', sharpe: 0.119, color: C.orange },
        { key: 'IH+IF+Put', label: 'IH+IF+沽',  sharpe: 0.083, color: C.red }
      ],
      dormantPts: FALLBACK_DORMANT.slice(),
      ihOnlyPts: FALLBACK_IH_ONLY.slice(),
      jointPts: FALLBACK_JOINT.slice(),
      putOnlyPts: FALLBACK_PUT_ONLY.slice()
    };

    var reg = raw.regimes || raw.division || raw.two_asset_division || raw.summary || null;
    if (reg && typeof reg === 'object') {
      if (reg.dormant) out.dormantPct = numOr(reg.dormant.pct, out.dormantPct);
      if (reg.ih_only) {
        out.ihOnlyPct = numOr(reg.ih_only.pct, out.ihOnlyPct);
        out.ihOnlyAbsFutPct = numOr(reg.ih_only.avg_fut_abs_pct, numOr(reg.ih_only.abs_x_fut_pct, out.ihOnlyAbsFutPct));
      }
      if (reg.ih_and_put || reg.joint || reg.ih_put_joint) {
        var j = reg.ih_and_put || reg.joint || reg.ih_put_joint;
        out.jointPct = numOr(j.pct, out.jointPct);
        out.jointAbsFutPct = numOr(j.avg_fut_abs_pct, numOr(j.abs_x_fut_pct, out.jointAbsFutPct));
        out.jointPutPct = numOr(j.avg_put_pct, numOr(j.x_put_pct, out.jointPutPct));
      }
    }

    var m6d = raw.m6d_comparison || raw.m6d_oos || raw.oos_strategies || raw.strategies || null;
    if (Array.isArray(m6d) && m6d.length >= 3) {
      for (var bi = 0; bi < 3; bi++) {
        var item = m6d[bi];
        if (item && typeof item === 'object') {
          var srVal = item.oos_sharpe != null ? item.oos_sharpe : item.sharpe;
          if (typeof srVal === 'number' && isFinite(srVal)) {
            out.bars[bi].sharpe = srVal;
          }
        }
      }
    }

    var pts = raw.portrait_points || raw.scatter || raw.points || raw.portrait || raw.samples || null;
    if (Array.isArray(pts) && pts.length >= 40) {
      var dList = [], iList = [], jList = [], pList = [];
      for (var k = 0; k < pts.length; k++) {
        var pt = pts[k];
        var xf, xp, iv;
        if (Array.isArray(pt) && pt.length >= 3) {
          xf = Math.abs(Number(pt[0]));
          xp = Math.max(0, Number(pt[1]));
          iv = Number(pt[2]);
        } else if (pt && typeof pt === 'object') {
          xf = Math.abs(Number(pt.x_fut != null ? pt.x_fut : (pt.xf != null ? pt.xf : pt.abs_x_fut)));
          xp = Math.max(0, Number(pt.x_put != null ? pt.x_put : pt.xp));
          iv = Number(pt.iv != null ? pt.iv : (pt.iv_pct != null ? pt.iv_pct : 0.20));
        } else {
          continue;
        }
        if (!isFinite(xf) || !isFinite(xp) || !isFinite(iv)) continue;
        if (iv > 1.5) iv = iv / 100;
        var row = [clamp(xf, 0, 0.80), clamp(xp, 0, 0.65), clamp(iv, 0.08, 0.60)];
        var futOn = xf > 1e-4;
        var putOn = xp > 1e-4;
        if (!futOn && !putOn) dList.push(row);
        else if (futOn && !putOn) iList.push(row);
        else if (futOn && putOn) jList.push(row);
        else pList.push(row);
      }
      if (iList.length >= 5 && jList.length >= 15) {
        if (dList.length >= 24) {
          var subD = [];
          for (var di2 = 0; di2 < 24; di2++) {
            subD.push(dList[Math.floor((di2 * dList.length) / 24)]);
          }
          out.dormantPts = subD;
        } else if (dList.length >= 8) {
          out.dormantPts = dList;
        }
        out.ihOnlyPts = iList;
        out.jointPts = jList;
        if (pList.length >= 1) out.putOnlyPts = pList;
      }
    }

    return out;
  }

  // ---------------------------------------------------------------------------
  // Physical Helical Spring & Teardrop Droplet Primitives
  // ---------------------------------------------------------------------------
  function drawHelicalSpring(ctx, x1, y1, x2, y2, opts) {
    var o = opts || {};
    var coils = o.coils || 10;
    var amp = o.amp || 7;
    var lead = o.lead != null ? o.lead : 18;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var dist = Math.max(1, Math.hypot(dx, dy));
    var ux = dx / dist;
    var uy = dy / dist;
    var nx = -uy;
    var ny = ux;
    var bodyLen = Math.max(10, dist - lead * 2);
    var steps = coils * 12;

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    function tracePath() {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + ux * lead, y1 + uy * lead);
      for (var i = 1; i <= steps; i++) {
        var u = i / steps;
        var along = lead + u * bodyLen;
        var env = Math.sin(Math.min(1, u * 6) * Math.PI * 0.5) *
                  Math.sin(Math.min(1, (1 - u) * 6) * Math.PI * 0.5);
        var sag = (o.sag || 0) * Math.sin(u * Math.PI);
        var off = Math.sin(u * coils * Math.PI * 2) * amp * env + sag;
        ctx.lineTo(x1 + ux * along + nx * off, y1 + uy * along + ny * off);
      }
      ctx.lineTo(x2, y2);
    }

    if (o.glow) {
      tracePath();
      ctx.strokeStyle = o.glow;
      ctx.lineWidth = (o.lineWidth || 2.6) + 6;
      ctx.stroke();
    }

    tracePath();
    ctx.strokeStyle = o.color || C.cyan;
    ctx.lineWidth = o.lineWidth || 2.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawDroplet(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha != null ? alpha : 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.65);
    ctx.bezierCurveTo(x + r * 0.95, y - r * 0.4, x + r, y + r * 0.65, x, y + r);
    ctx.bezierCurveTo(x - r, y + r * 0.65, x - r * 0.95, y - r * 0.4, x, y - r * 1.65);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y + r * 0.1, Math.max(0.8, r * 0.24), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ACT 1 Renderer: Physical 510880 -> IH / IF Springs (works at full-screen & docked)
  // ---------------------------------------------------------------------------
  function drawSpringArena(ctx, rect, p, alpha, isDocked) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);
    var sx = rect.w / WORLD_W;
    var sy = rect.h / WORLD_H;
    var s = Math.min(sx, sy);
    var ox = rect.x + (rect.w - WORLD_W * s) * 0.5;
    var oy = rect.y + (rect.h - WORLD_H * s) * 0.5;
    ctx.translate(ox, oy);
    ctx.scale(s, s);

    // Physical harmonic oscillation — tight phase lock for IH, sluggish lag for IF
    var omega = p * Math.PI * 10.5;
    var spotAmp = 28.0;
    var spotDy = Math.sin(omega) * spotAmp;
    var ihDy = Math.sin(omega - 0.12) * (spotAmp * 0.92); // High stiffness & correlation
    var ifDy = Math.sin(omega - 1.35) * (spotAmp * 0.42); // Loose, phase-lagged tracking error

    var massX = 166;
    var massY0 = 212;
    var massY = massY0 + spotDy;
    var massR = 38;

    var ihX = 544, ihY0 = 126, ihY = ihY0 + ihDy;
    var ifX = 544, ifY0 = 296, ifY = ifY0 + ifDy;
    var nodeR = 24;

    // Subtle vertical oscillation rails so tracking lock vs lag is visible even in still frames
    ctx.save();
    ctx.strokeStyle = 'rgba(247,183,49,0.22)';
    ctx.lineWidth = 1.6;
    setDashSafe(ctx, [4, 5]);
    ctx.beginPath(); ctx.moveTo(massX, massY0 - 44); ctx.lineTo(massX, massY0 + 44); ctx.stroke();

    ctx.strokeStyle = 'rgba(56,189,248,0.24)';
    ctx.beginPath(); ctx.moveTo(ihX, ihY0 - 38); ctx.lineTo(ihX, ihY0 + 38); ctx.stroke();

    ctx.strokeStyle = 'rgba(251,146,60,0.24)';
    ctx.beginPath(); ctx.moveTo(ifX, ifY0 - 38); ctx.lineTo(ifX, ifY0 + 38); ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();

    // Ghost target ring on IF rail showing where 510880's phase SHOULD be (visual tracking slip!)
    if (!isDocked) {
      var ifIdealY = ifY0 + spotDy * 0.90;
      ctx.save();
      ctx.strokeStyle = 'rgba(251,146,60,0.34)';
      ctx.lineWidth = 1.4;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      ctx.arc(ifX, ifIdealY, nodeR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      // Vertical slip line between ideal phase and actual lagging IF node
      ctx.strokeStyle = 'rgba(239,83,80,0.52)';
      ctx.beginPath();
      ctx.moveTo(ifX + nodeR + 10, ifIdealY);
      ctx.lineTo(ifX + nodeR + 10, ifY);
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();
    }

    // 1) TIGHT Cyan IH Spring (17 dense taut coils, bright cyan tension glow)
    drawHelicalSpring(ctx, massX + massR - 4, massY - 12, ihX - nodeR + 2, ihY, {
      coils: 17,
      amp: 7.5,
      lead: 16,
      sag: 0,
      color: C.cyan,
      glow: 'rgba(56,189,248,0.24)',
      lineWidth: 2.8
    });

    // 2) LOOSE Orange IF Spring (7 wide sagging coils, visible slack!)
    drawHelicalSpring(ctx, massX + massR - 4, massY + 12, ifX - nodeR + 2, ifY, {
      coils: 7,
      amp: 13.5,
      lead: 20,
      sag: 16.0,
      color: C.orange,
      glow: 'rgba(251,146,60,0.20)',
      lineWidth: 2.5
    });

    // Carry bleed physics:
    // IH: tiny sparse cyan mist (barely any bleed)
    var ihMidX = (massX + massR + ihX - nodeR) * 0.5;
    var ihMidY = (massY + ihY) * 0.5 + 14;
    var ihFloorY = 214;
    for (var id = 0; id < 2; id++) {
      var uD = (p * 4.2 + id * 0.50) % 1;
      var dyD = lerp(ihMidY, ihFloorY, uD * uD);
      var dxD = ihMidX + (id === 0 ? -18 : 22);
      var aD = uD < 0.85 ? 0.65 : (1 - uD) / 0.15;
      drawDroplet(ctx, dxD, dyD, 2.8, C.cyanBright, aD);
    }
    ctx.save();
    ctx.fillStyle = 'rgba(56,189,248,0.26)';
    ctx.beginPath();
    ctx.ellipse(ihMidX, ihFloorY + 3, 22, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // IF: heavy, rapid crimson-orange bleed droplets -> wide splashing crimson pool ("2× 失血")
    var ifMidX = (massX + massR + ifX - nodeR) * 0.5;
    var ifMidY = (massY + ifY) * 0.5 + 24;
    var ifFloorY = 376;
    for (var fd = 0; fd < 7; fd++) {
      var uF = (p * 6.8 + fd * 0.143) % 1;
      var dyF = lerp(ifMidY, ifFloorY, uF * uF);
      var dxF = ifMidX - 66 + fd * 22;
      var aF = uF < 0.86 ? 0.94 : (1 - uF) / 0.14;
      drawDroplet(ctx, dxF, dyF, 5.2, fd % 2 === 0 ? C.red : C.orange, aF);
    }
    ctx.save();
    var pGrad = ctx.createRadialGradient(ifMidX, ifFloorY + 4, 8, ifMidX, ifFloorY + 4, 78);
    pGrad.addColorStop(0, 'rgba(239,83,80,0.78)');
    pGrad.addColorStop(0.60, 'rgba(251,146,60,0.45)');
    pGrad.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.ellipse(ifMidX, ifFloorY + 4, 78, 9.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!isDocked) {
      drawTag(ctx, '2× 失血', ifMidX, ifFloorY + 24, {
        size: 13.5, color: C.red, align: 'center', weight: '800'
      });
    }

    // Golden 510880 Mass Sphere
    ctx.save();
    var mGlow = ctx.createRadialGradient(massX, massY, 8, massX, massY, massR + 22);
    mGlow.addColorStop(0, 'rgba(254,240,138,0.62)');
    mGlow.addColorStop(0.60, 'rgba(247,183,49,0.22)');
    mGlow.addColorStop(1, 'rgba(11,15,25,0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(massX, massY, massR + 22, 0, Math.PI * 2);
    ctx.fill();

    var mCore = ctx.createRadialGradient(massX - 9, massY - 9, 4, massX, massY, massR);
    mCore.addColorStop(0, C.goldCore);
    mCore.addColorStop(0.65, C.gold);
    mCore.addColorStop(1, '#d97706');
    ctx.fillStyle = mCore;
    ctx.beginPath();
    ctx.arc(massX, massY, massR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(254,240,138,0.88)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();

    drawTag(ctx, '510880', massX, massY - 6, { size: 13.5, color: '#0b0f19', align: 'center', weight: '800', mono: true });
    drawTag(ctx, '红利', massX, massY + 12, { size: 11.5, color: '#1e293b', align: 'center', weight: '700' });

    // IH Anchor Node (Cyan — tight & synchronized)
    ctx.save();
    ctx.fillStyle = 'rgba(56,189,248,0.22)';
    ctx.beginPath(); ctx.arc(ihX, ihY, nodeR + 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(ihX, ihY, nodeR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawTag(ctx, 'IH', ihX, ihY, { size: 15, color: C.cyanBright, align: 'center', weight: '800', mono: true });
    if (!isDocked) {
      drawTag(ctx, 'IH(50期货)', ihX + nodeR + 12, ihY, {
        size: 11.5, color: C.cyanBright, align: 'left', weight: '700'
      });
    }

    // IF Anchor Node (Orange — loose & lagging)
    ctx.save();
    ctx.fillStyle = 'rgba(251,146,60,0.18)';
    ctx.beginPath(); ctx.arc(ifX, ifY, nodeR + 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = C.orange;
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(ifX, ifY, nodeR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawTag(ctx, 'IF', ifX, ifY, { size: 15, color: C.orange, align: 'center', weight: '800', mono: true });
    if (!isDocked) {
      drawTag(ctx, 'IF(300期货)', ifX + nodeR + 16, ifY - 8, {
        size: 11.5, color: C.orange, align: 'left', weight: '700'
      });
      drawTag(ctx, '跟踪误差 2×', ifX + nodeR + 16, ifY + 10, {
        size: 10.5, color: C.red, align: 'left', weight: '700'
      });
    }

    if (!isDocked) {
      drawTag(ctx, 'IH 胜过 IF', 28, 26, { size: 13.5, color: C.gold, align: 'left', weight: '700' });
    }

    ctx.restore();
  }

  // ===========================================================================
  // Scene 50 Registration
  // ===========================================================================
  root.SCENE_STUDIO['w-two-asset-synergy-ih-if'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var D = normalizeData(data);

    var SUBTITLES = [
      {
        p0: 0.00, p1: 0.34,
        text: '先看跨品种期货选型：上证 50 期货 IH 与红利底仓联动更紧密（相关 $0.669$ 胜过 IF 的 $0.594$），且月均贴水失血只有沪深 300 期货 IF 的一半（$-0.16\\%$ 对比 $-0.32\\%$）。'
      },
      {
        p0: 0.34, p1: 0.68,
        text: '再看双工具日常分工：全样本 $83.4\\%$ 的交易日锁零休眠不折腾，波动初起时由 IH 单腿轻仓护盘，真正危机爆发才沿对角切入 IH 加平值认沽的联合保护象限（占 $12.9\\%$）。'
      },
      {
        p0: 0.68, p1: 1.01,
        text: '最后在无 DRO 的单期 CVaR 基准对照里检验样本外表现：IH 配平值认沽夏普 $0.133$ 胜过 IF 的 $0.119$；若同时混用 IH 和 IF，高度共线性会把年换手推高到 $58.9\\times$，夏普反而跌至 $0.083$。'
      }
    ];

    return root.createStudioStage(el, {
      title: '双工具分工与 IH 胜过 IF 的实证',
      height: WORLD_H,
      duration: 12.5,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && st.setSubtitle) {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subText = SUBTITLES[si].text;
              break;
            }
          }
          st.setSubtitle(subText);
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): Full-Screen Physical Springs — clean fade to alpha=0 (ZERO ghosting in Act 2!)
        // =====================================================================
        var fullRect = { x: 0, y: 0, w: WORLD_W, h: WORLD_H };
        var springAlpha = 1 - easeOutCubic(seg(p, 0.28, 0.34));

        if (springAlpha > 0.001) {
          drawSpringArena(ctx, fullRect, p, springAlpha, false);
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.71): FULL-SCREEN (|x_fut|, x_put) Phase Portrait
        // =====================================================================
        var pAct2In  = easeOutCubic(seg(p, 0.34, 0.40));
        var pAct2Out = 1 - easeOutCubic(seg(p, 0.65, 0.71));
        var act2Alpha = pAct2In * pAct2Out;

        if (act2Alpha > 0.01) {
          ctx.save();
          ctx.globalAlpha *= act2Alpha;

          var axX = 96, axY = 56, axW = 540, axH = 316;
          var axX2 = axX + axW; // 636 (cleanly centered full-screen stage, zero right-edge ghost!)
          var axY2 = axY + axH; // 372

          function mapX(xf) { return axX + (clamp(xf, 0, 0.80) / 0.80) * axW; }
          function mapY(xp) { return axY2 - (clamp(xp, 0, 0.65) / 0.65) * axH; }

          // Cluster sequential animation progress
          var pDormant = easeOutCubic(seg(p, 0.35, 0.42));
          var pIhGlide = easeOutCubic(seg(p, 0.41, 0.49));
          var pJoint   = easeOutCubic(seg(p, 0.48, 0.61));
          var pPutOnly = easeOutCubic(seg(p, 0.52, 0.60));

          // Active cluster spotlighting while keeping 83.4% + 3.7% + 12.9% = 100% cleanly legible!
          var aDormLbl = pDormant * (1 - 0.30 * seg(p, 0.43, 0.50));
          var aIhLbl   = seg(pIhGlide, 0.35, 0.90) * (1 - 0.25 * seg(p, 0.50, 0.54));
          var aJntLbl  = seg(pJoint, 0.25, 0.78);

          drawTag(ctx, '双工具分工', 28, 26, { size: 13.5, color: C.cyan, align: 'left', weight: '700' });

          // Open coordinate grid & axes (zero bordered boxes!)
          ctx.save();
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          [0.20, 0.40, 0.60, 0.80].forEach(function (xv) {
            var gx = mapX(xv);
            ctx.beginPath(); ctx.moveTo(gx, axY); ctx.lineTo(gx, axY2); ctx.stroke();
          });
          [0.20, 0.40, 0.60].forEach(function (yv) {
            var gy = mapY(yv);
            ctx.beginPath(); ctx.moveTo(axX, gy); ctx.lineTo(axX2, gy); ctx.stroke();
          });

          // Soft joint quadrant aura intensifying as Cluster 3 bursts
          var jCx = mapX(D.jointAbsFutPct / 100);
          var jCy = mapY(D.jointPutPct / 100);
          if (pJoint > 0.02) {
            var qGrad = ctx.createRadialGradient(jCx, jCy, 16, jCx, jCy, 185);
            qGrad.addColorStop(0, 'rgba(192,132,252,' + (0.18 * pJoint).toFixed(3) + ')');
            qGrad.addColorStop(0.55, 'rgba(56,189,248,' + (0.09 * pJoint).toFixed(3) + ')');
            qGrad.addColorStop(1, 'rgba(11,15,25,0)');
            ctx.fillStyle = qGrad;
            ctx.fillRect(axX, axY, axW, axH);
          }

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(axX, axY - 6);
          ctx.lineTo(axX, axY2);
          ctx.lineTo(axX2 + 6, axY2);
          ctx.stroke();
          ctx.restore();

          // Clean axis ticks & titles
          [0, 20, 40, 60].forEach(function (pct) {
            drawTag(ctx, pct + '%', axX - 8, mapY(pct / 100), { size: 10, color: C.slate, align: 'right', mono: true });
          });
          [0, 20, 40, 60, 80].forEach(function (pct) {
            drawTag(ctx, pct + '%', mapX(pct / 100), axY2 + 15, { size: 10, color: C.slate, align: 'center', mono: true });
          });
          dm(ctx, '$x_{\\text{put}}$', axX + 6, 44, { size: 12, color: C.put, align: 'left', baseline: 'middle', weight: 'bold' });
          drawTag(ctx, '平值认沽', axX + 42, 44, { size: 10.5, color: C.put, align: 'left', weight: '600' });
          dm(ctx, '$|x_{\\text{fut}}|\\ (\\text{IH})$', axX2, axY2 + 34, { size: 11.5, color: C.cyan, align: 'right', baseline: 'middle', weight: 'bold' });

          // Cyan IH-Only physical rail along X-axis
          if (pIhGlide > 0.01) {
            var curRailX2 = lerp(axX + 20, mapX(0.45), pIhGlide);
            ctx.save();
            ctx.strokeStyle = 'rgba(56,189,248,' + (0.62 * pIhGlide).toFixed(3) + ')';
            ctx.lineWidth = 5.5;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(axX + 2, axY2); ctx.lineTo(curRailX2, axY2); ctx.stroke();
            ctx.strokeStyle = C.cyanBright;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(axX + 2, axY2); ctx.lineTo(curRailX2, axY2); ctx.stroke();
            ctx.restore();
          }

          // Cluster 1: Origin Dormant Emerald Vortex (83.4%) — offset inside quadrant & clipped so 0% ticks stay crisp!
          var pulse = 0.5 + 0.5 * Math.sin(p * Math.PI * 14);
          var wellX = axX + 6;
          var wellY = axY2 - 6;
          var wellR = (22 + pulse * 4) * pDormant;
          ctx.save();
          ctx.beginPath();
          ctx.rect(axX + 1, axY, axW, axH - 1);
          ctx.clip();

          var oGrad = ctx.createRadialGradient(wellX, wellY, 3, wellX, wellY, Math.max(4, wellR + 6));
          oGrad.addColorStop(0, 'rgba(52,211,153,0.82)');
          oGrad.addColorStop(0.55, 'rgba(56,189,248,0.24)');
          oGrad.addColorStop(1, 'rgba(11,15,25,0)');
          ctx.fillStyle = oGrad;
          ctx.beginPath();
          ctx.arc(wellX, wellY, Math.max(4, wellR + 6), 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(52,211,153,0.78)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(wellX, wellY, Math.max(3, (12 + pulse * 1.8) * pDormant), 0, Math.PI * 2);
          ctx.stroke();

          for (var di = 0; di < D.dormantPts.length; di++) {
            var dpt = D.dormantPts[di];
            var ang = (di / D.dormantPts.length) * Math.PI * 2 + p * 6.5 + (di % 3) * 0.7;
            var rad = (3.0 + (di % 5) * 1.8) * pDormant;
            ctx.fillStyle = ivToColor(dpt[2], 0.88);
            ctx.beginPath();
            ctx.arc(wellX + Math.cos(ang) * rad, wellY + Math.sin(ang) * rad, 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Cluster 1 label (cleanly above-right of (0,0), zero overlap with 0% tick!)
          if (aDormLbl > 0.02) {
            ctx.save();
            ctx.globalAlpha *= aDormLbl;
            ctx.strokeStyle = 'rgba(52,211,153,0.68)';
            ctx.lineWidth = 1.1;
            setDashSafe(ctx, [2, 2]);
            ctx.beginPath();
            ctx.moveTo(axX + 10, axY2 - 12);
            ctx.lineTo(122, 330);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
            drawTag(ctx, '休眠 ' + D.dormantPct.toFixed(1) + '%', 124, 322, {
              size: 12.5, color: C.emerald, align: 'left', weight: '800', alpha: aDormLbl
            });
          }

          // Cluster 2: IH-Only Horizontal Rail Glide
          if (pIhGlide > 0.01) {
            ctx.save();
            for (var ii = 0; ii < D.ihOnlyPts.length; ii++) {
              var ipt = D.ihOnlyPts[ii];
              var delayI = (ii / D.ihOnlyPts.length) * 0.40;
              var uI = easeOutCubic(clamp01((pIhGlide - delayI * 0.45) / (1 - delayI * 0.45)));
              var txI = mapX(ipt[0]);
              var cxI = lerp(axX, txI, uI);
              var cyI = axY2 + (hash01(ii * 19 + 7) - 0.5) * 7.5 * uI;

              if (uI > 0.04 && uI < 0.96) {
                var trX = lerp(axX, txI, Math.max(0, uI - 0.28));
                var trG = ctx.createLinearGradient(trX, cyI, cxI, cyI);
                trG.addColorStop(0, 'rgba(56,189,248,0)');
                trG.addColorStop(1, 'rgba(56,189,248,0.72)');
                ctx.strokeStyle = trG;
                ctx.lineWidth = 2.0;
                ctx.beginPath(); ctx.moveTo(trX, cyI); ctx.lineTo(cxI, cyI); ctx.stroke();
              }
              if (uI > 0.02) {
                ctx.fillStyle = ivToColor(ipt[2], 0.45 + 0.52 * uI);
                ctx.beginPath(); ctx.arc(cxI, cyI, 3.8, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(56,189,248,0.75)';
                ctx.lineWidth = 0.9;
                ctx.stroke();
              }
            }
            ctx.restore();
          }

          // Cluster 2 label (cleanly above cyan rail, dims once Cluster 3 bursts)
          if (aIhLbl > 0.02) {
            var ihMeanX = mapX(D.ihOnlyAbsFutPct / 100);
            ctx.save();
            ctx.globalAlpha *= aIhLbl;
            ctx.fillStyle = C.cyan;
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(ihMeanX, axY2 - 6.5);
            ctx.lineTo(ihMeanX + 6.5, axY2);
            ctx.lineTo(ihMeanX, axY2 + 6.5);
            ctx.lineTo(ihMeanX - 6.5, axY2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            var ihSlicePct = Math.max(0, 100 - Number(D.dormantPct.toFixed(1)) - Number(D.jointPct.toFixed(1)));
            drawTag(ctx, '仅IH ' + ihSlicePct.toFixed(1) + '%', ihMeanX + 16, axY2 - 22, {
              size: 12.5, color: C.cyanBright, align: 'left', weight: '800', alpha: aIhLbl
            });
          }

          // Cluster 3: Joint (IH + ATM Put) Diagonal Burst — THE LIT FOCAL POINT OF ACT 2!
          if (pJoint > 0.01) {
            ctx.save();
            for (var ji = 0; ji < D.jointPts.length; ji++) {
              var jpt = D.jointPts[ji];
              var delayJ = (ji / D.jointPts.length) * 0.40;
              var uJ = easeOutCubic(clamp01((pJoint - delayJ * 0.55) / (1 - delayJ * 0.55)));
              if (uJ <= 0.01) continue;

              var txJ = mapX(jpt[0]);
              var tyJ = mapY(jpt[1]);
              var ctrlX = lerp(axX, txJ, 0.72);
              var ctrlY = axY2;
              var inv = 1 - uJ;
              var curX = inv * inv * axX + 2 * inv * uJ * ctrlX + uJ * uJ * txJ;
              var curY = inv * inv * axY2 + 2 * inv * uJ * ctrlY + uJ * uJ * tyJ;

              if (uJ < 0.95) {
                var uP = Math.max(0, uJ - 0.22);
                var invP = 1 - uP;
                var prevX = invP * invP * axX + 2 * invP * uP * ctrlX + uP * uP * txJ;
                var prevY = invP * invP * axY2 + 2 * invP * uP * ctrlY + uP * uP * tyJ;
                var jtG = ctx.createLinearGradient(prevX, prevY, curX, curY);
                jtG.addColorStop(0, 'rgba(192,132,252,0)');
                jtG.addColorStop(1, ivToColor(jpt[2], 0.65));
                ctx.strokeStyle = jtG;
                ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(prevX, prevY); ctx.lineTo(curX, curY); ctx.stroke();
              }

              var radJ = 3.8 + clamp01((jpt[2] - 0.18) / 0.22) * 1.8;
              ctx.fillStyle = ivToColor(jpt[2], 0.20 * uJ);
              ctx.beginPath(); ctx.arc(curX, curY, radJ + 3.2, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = ivToColor(jpt[2], 0.42 + 0.56 * uJ);
              ctx.beginPath(); ctx.arc(curX, curY, radJ, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }

          // Subtle Put-only dots along Y-axis (unlabeled to keep focus strictly on the 3 main clusters)
          if (pPutOnly > 0.05) {
            ctx.save();
            ctx.globalAlpha *= pPutOnly * 0.75;
            for (var pi = 0; pi < D.putOnlyPts.length; pi++) {
              var pyP = lerp(axY2, mapY(D.putOnlyPts[pi][1]), pPutOnly);
              ctx.fillStyle = C.put;
              ctx.beginPath(); ctx.arc(axX, pyP, 3.2, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }

          // Cluster 3 Contour + Centroid Bullseye + SINGLE bright headline label "联合 12.9%"
          if (aJntLbl > 0.02) {
            ctx.save();
            ctx.globalAlpha *= aJntLbl;
            ctx.strokeStyle = 'rgba(192,132,252,0.55)';
            ctx.lineWidth = 1.6;
            setDashSafe(ctx, [5, 5]);
            ctx.beginPath();
            ctx.ellipse(jCx + 10, jCy - 6, 110, 56, -0.32, 0, Math.PI * 2);
            ctx.stroke();
            setDashSafe(ctx, []);

            ctx.fillStyle = C.put;
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.arc(jCx, jCy, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            ctx.strokeStyle = 'rgba(192,132,252,0.72)';
            ctx.lineWidth = 1.3;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(jCx - 6, jCy - 8);
            ctx.quadraticCurveTo(jCx - 30, 146, 250, 120);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();

            drawTag(ctx, '联合 ' + D.jointPct.toFixed(1) + '%', 248, 108, {
              size: 16, color: C.ivory, align: 'center', weight: '800', alpha: aJntLbl
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.00): SINGLE FULL-SCREEN OOS Sharpe Climax
        // (Zero sprawl: ONE panel, sequential bars, 3rd bar CRACKS & SINKS!)
        // =====================================================================
        var pAct3In = easeOutCubic(seg(p, 0.68, 0.74));
        if (pAct3In > 0.01) {
          ctx.save();
          ctx.globalAlpha *= pAct3In;

          // Subtle deterministic camera impact shake right when Bar 3 cracks (p = 0.85..0.93)
          var pCrackFx = seg(p, 0.85, 0.93);
          var shakeImp = (pCrackFx > 0 && pCrackFx < 1) ? Math.sin(pCrackFx * Math.PI) * 0.75 : 0;
          var shake = (shakeImp > 0.01 && typeof root.applyImpactShake === 'function')
            ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.2, freq: 44 })
            : null;

          var bx = 132, by = 78, bw = 456, bh = 274;
          var bx2 = bx + bw; // 588
          var by2 = by + bh; // 352
          var colXs = [212, 360, 508];
          var barW = 86;

          function mapSR(sr) { return by2 - (clamp(sr, 0, 0.15) / 0.15) * bh; }

          // Clean centered top baseline chip (away from || icon!)
          ctx.save();
          roundRectPath(ctx, 272, 20, 176, 24, 6);
          ctx.fillStyle = 'rgba(30,41,59,0.86)';
          ctx.fill();
          ctx.restore();
          drawTag(ctx, '单期基准 CVaR (无DRO)', 360, 32, {
            size: 11, color: C.ivory, align: 'center', weight: '700'
          });

          // Open coordinate grid & single Y-axis (OOS Sharpe ONLY — zero dual-axis clutter!)
          ctx.save();
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          [0.05, 0.10, 0.15].forEach(function (sv) {
            var gy = mapSR(sv);
            ctx.beginPath(); ctx.moveTo(bx, gy); ctx.lineTo(bx2, gy); ctx.stroke();
          });
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx, by - 4);
          ctx.lineTo(bx, by2);
          ctx.lineTo(bx2 + 6, by2);
          ctx.stroke();
          ctx.restore();

          [0.00, 0.05, 0.10, 0.15].forEach(function (sv) {
            drawTag(ctx, sv.toFixed(2), bx - 10, mapSR(sv), { size: 10.5, color: C.slate, align: 'right', mono: true });
          });
          drawTag(ctx, 'OOS 夏普', bx, by - 16, { size: 11, color: C.slate, align: 'left', weight: '600' });

          // Sequential rising timings for the 3 bars
          var pBar0 = easeOutCubic(seg(p, 0.70, 0.77));
          var pBar1 = easeOutCubic(seg(p, 0.76, 0.82));
          // Bar 2 climbs toward 0.130 first, then CRACKS & SINKS down to 0.083!
          var pBar2Climb = easeOutCubic(seg(p, 0.80, 0.85));
          var pBar2Crack = easeInOutCubic(seg(p, 0.85, 0.92));
          var pStamp = easeOutBack(seg(p, 0.86, 0.92));

          // Gently dim Bar 1 once Bar 2's fracture climax hits, keeping IH+Put winner & cracked IH+IF sharp
          var dimBar1 = 1 - 0.35 * pBar2Crack;

          for (var i = 0; i < 3; i++) {
            var b = D.bars[i];
            var cxB = colXs[i];
            var curSR, barAlpha = 1;

            if (i === 0) {
              curSR = b.sharpe * pBar0;
            } else if (i === 1) {
              curSR = b.sharpe * pBar1;
              barAlpha = dimBar1;
            } else {
              var peakSR = 0.128;
              curSR = pBar2Crack > 0
                ? lerp(peakSR, b.sharpe, pBar2Crack)
                : peakSR * pBar2Climb;
            }

            var curTop = mapSR(curSR);
            var curH = Math.max(0, by2 - curTop);

            if (curH > 1) {
              ctx.save();
              ctx.globalAlpha *= barAlpha;
              var bGrad = ctx.createLinearGradient(0, curTop, 0, by2);
              if (i === 0) {
                bGrad.addColorStop(0, 'rgba(56,189,248,0.95)');
                bGrad.addColorStop(1, 'rgba(52,211,153,0.45)');
              } else if (i === 1) {
                bGrad.addColorStop(0, 'rgba(251,146,60,0.85)');
                bGrad.addColorStop(1, 'rgba(251,146,60,0.28)');
              } else {
                bGrad.addColorStop(0, 'rgba(239,83,80,0.88)');
                bGrad.addColorStop(1, 'rgba(100,116,139,0.28)');
              }
              roundRectPath(ctx, cxB - barW * 0.5, curTop, barW, curH, 6);
              ctx.fillStyle = bGrad;
              ctx.fill();

              // Crisp top glow edge
              ctx.strokeStyle = b.color;
              ctx.lineWidth = i === 0 ? 2.4 : 1.6;
              ctx.beginPath();
              ctx.moveTo(cxB - barW * 0.5 + 4, curTop + 0.5);
              ctx.lineTo(cxB + barW * 0.5 - 4, curTop + 0.5);
              ctx.stroke();

              // Winner emerald halo on Col 0 (IH + 平值沽)
              if (i === 0 && pBar0 > 0.85) {
                ctx.strokeStyle = 'rgba(52,211,153,' + (0.65 * seg(pBar0, 0.85, 1.0)).toFixed(3) + ')';
                ctx.lineWidth = 2.0;
                roundRectPath(ctx, cxB - barW * 0.5 - 3, curTop - 3, barW + 6, curH + 3, 7);
                ctx.stroke();
              }

              // UNIFIED GOLDEN FRACTURE CRACK + FALLING SHARDS + IMPACT FLASH on Col 2 (IH+IF+沽)!
              if (i === 2 && pBar2Crack > 0.04) {
                // Single unified glowing fracture zig-zag (no crossing dark branch!)
                ctx.save();
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = 'rgba(254,240,138,0.32)';
                ctx.lineWidth = 6.0;
                ctx.beginPath();
                ctx.moveTo(cxB - barW * 0.48, curTop + 14);
                ctx.lineTo(cxB - 16, curTop + 26);
                ctx.lineTo(cxB + 6, curTop + 17);
                ctx.lineTo(cxB + 22, curTop + 31);
                ctx.lineTo(cxB + barW * 0.48, curTop + 23);
                ctx.stroke();

                ctx.strokeStyle = C.goldCore;
                ctx.lineWidth = 2.2;
                ctx.stroke();
                ctx.restore();

                // Deterministic impact flash burst right on fracture initiation
                if (pCrackFx > 0 && pCrackFx < 1 && typeof root.drawImpactFlash === 'function') {
                  root.drawImpactFlash(ctx, cxB, curTop + 22, 44, pCrackFx, {
                    color: C.red,
                    sparks: 8
                  });
                }

                // Falling glowing crimson shards breaking off the sinking top!
                var shardBaseY = mapSR(0.128);
                for (var sh = 0; sh < 7; sh++) {
                  var uS = clamp01(pBar2Crack * 1.15 - sh * 0.06);
                  if (uS <= 0 || uS >= 1) continue;
                  var shX = cxB - 32 + sh * 11 + (sh % 2 === 0 ? -1 : 1) * uS * 18;
                  var shY = shardBaseY + uS * uS * 95;
                  var shRot = uS * (sh % 2 === 0 ? 2.4 : -2.6);
                  ctx.save();
                  ctx.globalAlpha = (1 - uS) * 0.92;
                  ctx.translate(shX, shY);
                  ctx.rotate(shRot);
                  ctx.fillStyle = sh % 2 === 0 ? C.red : C.orange;
                  ctx.beginPath();
                  ctx.moveTo(-5, -3);
                  ctx.lineTo(6, -1);
                  ctx.lineTo(2, 5);
                  ctx.closePath();
                  ctx.fill();
                  ctx.restore();
                }
              }

              ctx.restore();
            }

            // Clean numerical value above each bar (prominent climax on 0.083 & 0.133)
            if (i === 0 && pBar0 > 0.45) {
              dm(ctx, '$' + b.sharpe.toFixed(3) + '$', cxB, curTop - 16, {
                size: 14, color: C.cyanBright, align: 'center', baseline: 'middle', weight: 'bold',
                alpha: seg(pBar0, 0.45, 0.90)
              });
            } else if (i === 1 && pBar1 > 0.45) {
              dm(ctx, '$' + b.sharpe.toFixed(3) + '$', cxB, curTop - 15, {
                size: 12.5, color: C.orange, align: 'center', baseline: 'middle', weight: 'bold',
                alpha: seg(pBar1, 0.45, 0.90) * dimBar1
              });
            } else if (i === 2 && pBar2Crack > 0.35) {
              var aClimax = seg(pBar2Crack, 0.35, 0.85);
              dm(ctx, '$' + b.sharpe.toFixed(3) + '$', cxB, curTop - 18, {
                size: 16.5, color: C.red, align: 'center', baseline: 'middle', weight: 'bold',
                alpha: aClimax
              });
            }

            // Category X-label
            drawTag(ctx, b.label, cxB, by2 + 18, {
              size: 11.5,
              color: i === 0 ? C.cyanBright : (i === 1 ? C.orange : C.red),
              align: 'center',
              weight: '700',
              alpha: i === 1 ? dimBar1 : 1
            });
          }

          // Final Climax Stamp "共线退化" + 1-line freshman gloss above the fractured sinking 3rd bar!
          if (pStamp > 0.05) {
            var aStamp = clamp01(pStamp);
            var yStamp = mapSR(D.bars[2].sharpe) - 62;
            ctx.save();
            ctx.globalAlpha *= aStamp;
            ctx.translate(colXs[2], yStamp);
            var sc = lerp(1.30, 1.0, aStamp);
            ctx.scale(sc, sc);
            roundRectPath(ctx, -40, -12, 80, 24, 5);
            ctx.fillStyle = 'rgba(239,83,80,0.18)';
            ctx.fill();
            ctx.strokeStyle = C.red;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();

            drawTag(ctx, '共线退化', colXs[2], yStamp, {
              size: 12.5, color: C.red, align: 'center', weight: '800', alpha: aStamp
            });
            drawTag(ctx, '两期货高度相关 → 过拟合', colXs[2], yStamp + 22, {
              size: 10.0, color: '#fca5a5', align: 'center', weight: '600', alpha: aStamp
            });
          }

          if (shake) shake.restore(ctx);
          ctx.restore();
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
