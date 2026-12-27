/**
 * Scene 60 (#w-sec33-01-empirical-cloud): 经验分布 P̂：300 个等权情景与有限样本噪声
 * Duration: 20.0s | Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：让观众看到“300 个等权点 = 经验分布”，以及“只有 15 个红点决定 CVaR，所以噪声大、仓位会被噪声拖着反复开平”。
 *
 * Act 1 (p = 0.00..0.36, 7.2s): 点就是情景 — 300 个等权 CYAN 情景点落位，构成经验分布 \hat{P}。
 * Act 2 (p = 0.36..0.70, 6.8s): 只有 15 个点说了算，而它们会抖 — 最差 15 点变 CRIMSON，重抽样触发 0.10% 均值漂移与名义仓位反复开关。
 * Act 3 (p = 0.70..1.00, 6.0s): 真实分布 Q 在哪？ — AMBER 云 Q 叠现与 VIOLET 距离问号，推镜至 3 个 CYAN 点交接第 2 幕。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-01-empirical-cloud']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 20.0;

  // Section 1.2 Visual Bible Palette (strict one-color-per-object mapping)
  var C = {
    bg: '#060910',
    grid: 'rgba(148,163,184,0.065)',
    axis: 'rgba(148,163,184,0.52)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    amber: '#f59e0b',
    amberBright: '#fcd34d',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    slate: '#94a3b8',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.18,
      text: '第 2 章的每个情景，都是“衍生品收益平面”上的一个点：横轴期货收益，纵轴认沽期权收益。'
    },
    {
      p0: 0.18, p1: 0.36,
      text: '300 个点各分得 $\\frac{1}{300}$ 的概率，合起来就是经验分布 $\\hat{P}$。'
    },
    {
      p0: 0.36, p1: 0.48,
      text: '但 $\\text{CVaR}_{0.95}$ 只由最差的 $15$ 个点决定（$5\\% \\times 300$）：样本很少，噪声很大。'
    },
    {
      p0: 0.48, p1: 0.60,
      text: '换一个随机种子重新抽样，尾部平均就挪动约 $0.10\\%$。'
    },
    {
      p0: 0.60, p1: 0.70,
      text: '名义优化器把噪声当成信号：仓位反复开、反复平，每一次都白付交易成本。'
    },
    {
      p0: 0.70, p1: 0.86,
      text: '真实的未来分布 $Q$ 未知，我们只知道 $\\hat{P}$ 是从它抽出的 300 个样本。'
    },
    {
      p0: 0.86, p1: 1.01,
      text: '要防住“所有与 $\\hat{P}$ 足够接近的分布”，先得精确定义两个分布的距离。取 3 个点来手算。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Easing Helpers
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
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  // Borderless radial dark halo for readability over dense scatter clouds (NO boxes!)
  function drawSoftHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha == null ? 0.78 : alpha);
    if (a <= 0.005 || rx <= 2 || ry <= 2) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    var grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    grad.addColorStop(0, 'rgba(6,9,16,' + a.toFixed(3) + ')');
    grad.addColorStop(0.62, 'rgba(6,9,16,' + (a * 0.55).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrowHead(ctx, x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.44);
    ctx.lineTo(-size * 0.75, 0);
    ctx.lineTo(-size, size * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCross(ctx, x, y, arm, color, lineWidth, dashed) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth || 2.0;
    ctx.lineCap = 'round';
    if (dashed) setDashSafe(ctx, [2.5, 2.5]);
    ctx.beginPath();
    ctx.moveTo(x - arm, y);
    ctx.lineTo(x + arm, y);
    ctx.moveTo(x, y - arm);
    ctx.lineTo(x, y + arm);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Deterministic 300-Point Empirical Dataset (seed = 20261227) & Cloud Q
  // ---------------------------------------------------------------------------
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return (s + 0.5) / 4294967296;
    };
  }

  function nextNormalPair(rng) {
    var u1 = Math.max(1e-7, rng());
    var u2 = rng();
    var r = Math.sqrt(-2.0 * Math.log(u1));
    var th = 2.0 * Math.PI * u2;
    return [r * Math.cos(th), r * Math.sin(th)];
  }

  function buildConvexHull(pts) {
    if (pts.length <= 2) return pts.slice();
    var sorted = pts.slice().sort(function (a, b) {
      return a.x !== b.x ? a.x - b.x : a.y - b.y;
    });
    function cross(o, a, b) {
      return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    }
    var lower = [];
    for (var i = 0; i < sorted.length; i++) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], sorted[i]) <= 0) {
        lower.pop();
      }
      lower.push(sorted[i]);
    }
    var upper = [];
    for (var j = sorted.length - 1; j >= 0; j--) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], sorted[j]) <= 0) {
        upper.pop();
      }
      upper.push(sorted[j]);
    }
    lower.pop();
    upper.pop();
    return lower.concat(upper);
  }

  function buildSceneData() {
    var rng = makeRng(20261227);
    var sigmaFut = 0.018;
    var sigmaPut = 0.016;
    var corr = -0.85;
    var sqrtOneMinusR2 = Math.sqrt(1 - corr * corr);
    var N = 300;
    var points = [];

    for (var i = 0; i < N; i += 2) {
      var z = nextNormalPair(rng);
      var zExtra = nextNormalPair(rng);
      var pairs = [
        [z[0], z[1]],
        [zExtra[0], zExtra[1]]
      ];
      for (var k = 0; k < 2 && points.length < N; k++) {
        var g1 = pairs[k][0];
        var g2 = pairs[k][1];
        var fut = sigmaFut * g1;
        var put = sigmaPut * (corr * g1 + sqrtOneMinusR2 * g2);
        // Keep within visible xi-plane safe area
        if (fut < -0.076) fut = -0.076 + (fut + 0.076) * 0.15;
        if (fut > 0.076) fut = 0.076 + (fut - 0.076) * 0.15;
        if (put < -0.052) put = -0.052 + (put + 0.052) * 0.15;
        if (put > 0.052) put = 0.052 + (put - 0.052) * 0.15;

        // Deterministic decorative jitter (<= 0.9 px) for non-tail points
        var jAng = rng() * Math.PI * 2;
        var jMag = 0.35 + rng() * 0.55;
        points.push({
          idx: points.length,
          fut: fut,
          put: put,
          isTail: false,
          isResampleTarget: false,
          handoffId: 0,
          jx: Math.cos(jAng) * jMag,
          jy: Math.sin(jAng) * jMag
        });
      }
    }

    // Identify worst 15 points by smallest Sigma_fut
    var order = [];
    for (var oi = 0; oi < N; oi++) order.push(oi);
    order.sort(function (a, b) {
      return points[a].fut - points[b].fut;
    });

    var tailIndices = order.slice(0, 15);
    for (var ti = 0; ti < tailIndices.length; ti++) {
      points[tailIndices[ti]].isTail = true;
    }

    // Ensure 3rd worst point (tailIndices[2]) is exactly fut = -0.060,
    // while tailIndices[0..1] stay <= -0.061 and tailIndices[3..14] > -0.045
    // so moving tail[2] from -0.060 to -0.045 stays strictly inside worst 15.
    var p0 = points[tailIndices[0]];
    var p1 = points[tailIndices[1]];
    var p2 = points[tailIndices[2]];
    if (p0.fut > -0.064) p0.fut = -0.064;
    if (p1.fut > -0.062) p1.fut = -0.062;
    p2.fut = -0.060;
    // Keep realistic correlated put for p2 in upper-left tail
    p2.put = Math.max(0.036, Math.min(0.048, p2.put > 0.025 ? p2.put : 0.043));
    p2.isResampleTarget = true;

    // Guarantee tailIndices[14] is strictly > -0.045 so -0.045 remains inside worst 15
    if (points[tailIndices[14]].fut <= -0.045) {
      points[tailIndices[14]].fut = -0.032;
    }

    // Snap 3 non-tail points to exact Scene 1 -> Scene 2 handoff coordinates:
    // (-0.02, +0.01), (0, 0), (+0.02, -0.01)
    var handoffTargets = [
      { id: 1, fut: -0.02, put: 0.01 },
      { id: 2, fut: 0.00, put: 0.00 },
      { id: 3, fut: 0.02, put: -0.01 }
    ];
    var used = {};
    for (var hi = 0; hi < handoffTargets.length; hi++) {
      var ht = handoffTargets[hi];
      var bestIdx = -1;
      var bestD = 1e9;
      for (var pi = 0; pi < N; pi++) {
        if (points[pi].isTail || used[pi]) continue;
        var df = points[pi].fut - ht.fut;
        var dp = points[pi].put - ht.put;
        var d2 = df * df + dp * dp;
        if (d2 < bestD) {
          bestD = d2;
          bestIdx = pi;
        }
      }
      if (bestIdx >= 0) {
        used[bestIdx] = true;
        points[bestIdx].fut = ht.fut;
        points[bestIdx].put = ht.put;
        points[bestIdx].handoffId = ht.id;
      }
    }

    // Pick 1 clean non-tail, non-handoff point for Act 1 "1/300" highlight near (+0.028, -0.024)
    var sampleIdx = -1;
    var bestSampleD = 1e9;
    for (var si = 0; si < N; si++) {
      if (points[si].isTail || points[si].handoffId > 0) continue;
      var sdf = points[si].fut - 0.028;
      var sdp = points[si].put - (-0.024);
      var sd2 = sdf * sdf + sdp * sdp;
      if (sd2 < bestSampleD) {
        bestSampleD = sd2;
        sampleIdx = si;
      }
    }

    // Exact tail mean before (A) and after (B = A + 0.0010) moving tail[2] from -0.060 to -0.045
    var sumFutA = 0;
    var sumPut = 0;
    for (var mi = 0; mi < tailIndices.length; mi++) {
      sumFutA += points[tailIndices[mi]].fut;
      sumPut += points[tailIndices[mi]].put;
    }
    var tailMeanFutA = sumFutA / 15.0;
    var tailMeanFutB = tailMeanFutA + (0.015 / 15.0); // exact +0.0010 = +0.10%
    var tailMeanPut = sumPut / 15.0;

    // Precompute Q cloud (300 AMBER points shifted upper-left by (-0.004, +0.003))
    var rngQ = makeRng(20261228);
    var qPoints = [];
    for (var qi = 0; qi < N; qi += 2) {
      var qz1 = nextNormalPair(rngQ);
      var qz2 = nextNormalPair(rngQ);
      var qPairs = [
        [qz1[0], qz1[1]],
        [qz2[0], qz2[1]]
      ];
      for (var qk = 0; qk < 2 && qPoints.length < N; qk++) {
        var qg1 = qPairs[qk][0];
        var qg2 = qPairs[qk][1];
        var qf = sigmaFut * qg1 - 0.004;
        var qp = sigmaPut * (corr * qg1 + sqrtOneMinusR2 * qg2) + 0.003;
        if (qf < -0.078) qf = -0.078 + (qf + 0.078) * 0.15;
        if (qf > 0.074) qf = 0.074 + (qf - 0.074) * 0.15;
        if (qp < -0.050) qp = -0.050 + (qp + 0.050) * 0.15;
        if (qp > 0.054) qp = 0.054 + (qp - 0.054) * 0.15;
        qPoints.push({ fut: qf, put: qp });
      }
    }

    return {
      points: points,
      qPoints: qPoints,
      tailIndices: tailIndices,
      resampleIdx: tailIndices[2],
      sampleIdx: sampleIdx >= 0 ? sampleIdx : 10,
      tailMeanFutA: tailMeanFutA,
      tailMeanFutB: tailMeanFutB,
      tailMeanPut: tailMeanPut,
      meanAStr: (tailMeanFutA * 100).toFixed(2),
      meanBStr: (tailMeanFutB * 100).toFixed(2)
    };
  }

  // Smooth closed curve around the 15 tail points (curved envelope arc, NOT a box)
  function drawCurvedTailEnvelope(ctx, tailPixelPts, alpha) {
    if (alpha <= 0.005 || tailPixelPts.length < 3) return;
    var hull = buildConvexHull(tailPixelPts);
    if (hull.length < 3) return;

    var cx = 0;
    var cy = 0;
    for (var i = 0; i < hull.length; i++) {
      cx += hull[i].x;
      cy += hull[i].y;
    }
    cx /= hull.length;
    cy /= hull.length;

    // Pad vertices radially outward by 11 px for clean breathing room
    var padded = [];
    for (var j = 0; j < hull.length; j++) {
      var dx = hull[j].x - cx;
      var dy = hull[j].y - cy;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      padded.push({
        x: hull[j].x + (dx / len) * 11.5,
        y: hull[j].y + (dy / len) * 11.5
      });
    }

    var m = padded.length;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    var startMidX = (padded[m - 1].x + padded[0].x) * 0.5;
    var startMidY = (padded[m - 1].y + padded[0].y) * 0.5;
    ctx.moveTo(startMidX, startMidY);
    for (var k = 0; k < m; k++) {
      var curr = padded[k];
      var next = padded[(k + 1) % m];
      var midX = (curr.x + next.x) * 0.5;
      var midY = (curr.y + next.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
    }
    ctx.closePath();

    ctx.fillStyle = 'rgba(239,83,80,0.085)';
    ctx.fill();
    setDashSafe(ctx, [5, 4]);
    ctx.strokeStyle = 'rgba(239,83,80,0.68)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-01-empirical-cloud'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var data = buildSceneData();

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark canvas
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

        // Uniform 780x440 world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial ambient glow
        var bgGrad = ctx.createRadialGradient(390, 220, 32, 390, 220, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // -------------------------------------------------------------------
        // Camera transform: default (300, 220), 3000 px/unit ->
        // push-in p = 0.90..0.96 -> (260, 220), 9000 px/unit (held 0.96..1.00 = last 0.8s)
        // -------------------------------------------------------------------
        var zoomU = easeInOutCubic(seg(p, 0.90, 0.96));
        var originX = lerp(300, 260, zoomU);
        var originY = 220;
        var scale = lerp(3000, 9000, zoomU);

        function toX(fut) {
          return originX + fut * scale;
        }
        function toY(put) {
          return originY - put * scale;
        }

        // -------------------------------------------------------------------
        // Resampling motion state for tail[2] & mini-plane position
        // Act 2.2 (0.475..0.520): -0.060 -> -0.045 (0.9s)
        // Act 2.3 (0.610..0.665): 3 days oscillation (-4.5% -> -6.0% -> -4.5% -> -6.0%)
        // -------------------------------------------------------------------
        var shift1 = easeInOutCubic(seg(p, 0.475, 0.520));
        var osc1 = easeInOutCubic(seg(p, 0.610, 0.625)); // back to -0.060
        var osc2 = easeInOutCubic(seg(p, 0.630, 0.645)); // to -0.045
        var osc3 = easeInOutCubic(seg(p, 0.650, 0.665)); // back to -0.060

        var resampleFrac = shift1 - osc1 + osc2 - osc3; // 0 = -0.060, 1 = -0.045
        var jitterAmt = 0;
        if (p >= 0.475 && p <= 0.525) {
          jitterAmt = Math.sin(seg(p, 0.475, 0.525) * Math.PI);
        } else if (p >= 0.610 && p <= 0.668) {
          jitterAmt = 0.7 * Math.abs(Math.sin((p - 0.610) / 0.020 * Math.PI));
        }

        // Act phase alphas (clean handoffs, zero ghosting)
        var axisGrow = easeOutCubic(seg(p, 0.00, 0.08));
        var axisLblA = easeOutCubic(seg(p, 0.04, 0.08));
        var tickFadeOut = 1 - easeInOutCubic(seg(p, 0.895, 0.925));

        var act1FocusA = easeOutCubic(seg(p, 0.24, 0.29)) * (1 - easeInOutCubic(seg(p, 0.355, 0.380)));

        var act2TailIn = easeInOutCubic(seg(p, 0.365, 0.445));
        var act2Exit = 1 - easeInOutCubic(seg(p, 0.700, 0.728));
        var act2TailA = act2TailIn * act2Exit;

        var act2Label15A = easeOutCubic(seg(p, 0.395, 0.445)) * act2Exit;
        var magA = easeOutCubic(seg(p, 0.460, 0.490)) * act2Exit;
        var meanReadoutA = easeOutCubic(seg(p, 0.505, 0.540)) * act2Exit;
        var miniPlaneA = easeOutCubic(seg(p, 0.598, 0.618)) * act2Exit;

        var act3CloudIn = easeOutCubic(seg(p, 0.715, 0.785));
        var act3ZoomOut = 1 - easeInOutCubic(seg(p, 0.898, 0.930));
        var act3CloudA = act3CloudIn * act3ZoomOut;
        var act3DistA = easeOutCubic(seg(p, 0.820, 0.860)) * act3ZoomOut;

        var nonHandoffFade = 1 - easeInOutCubic(seg(p, 0.900, 0.945));
        var xiLabelA = easeOutCubic(seg(p, 0.932, 0.960));

        // -------------------------------------------------------------------
        // 1. Coordinate Grid & Axes (xi-plane)
        // -------------------------------------------------------------------
        ctx.save();
        var gridA = axisGrow * (0.35 + 0.65 * tickFadeOut);
        if (gridA > 0.01) {
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var xTicks = [-0.06, -0.04, -0.02, 0.02, 0.04, 0.06];
          for (var gx = 0; gx < xTicks.length; gx++) {
            var px = toX(xTicks[gx]);
            if (px > 34 && px < 740) {
              ctx.beginPath();
              ctx.moveTo(px, 32);
              ctx.lineTo(px, 412);
              ctx.stroke();
            }
          }
          var yTicks = [-0.04, -0.02, 0.02, 0.04];
          for (var gy = 0; gy < yTicks.length; gy++) {
            var py = toY(yTicks[gy]);
            if (py > 32 && py < 412) {
              ctx.beginPath();
              ctx.moveTo(32, py);
              ctx.lineTo(740, py);
              ctx.stroke();
            }
          }
        }

        // Main x and y axes growing from origin
        var xLeft = lerp(originX, 32, axisGrow);
        var xRight = lerp(originX, 744, axisGrow);
        var yTop = lerp(originY, 28, axisGrow);
        var yBot = lerp(originY, 414, axisGrow);

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(xLeft, originY);
        ctx.lineTo(xRight, originY);
        ctx.moveTo(originX, yBot);
        ctx.lineTo(originX, yTop);
        ctx.stroke();

        if (axisGrow > 0.35) {
          drawArrowHead(ctx, xRight, originY, 0, 7, C.axis);
          drawArrowHead(ctx, originX, yTop, -Math.PI * 0.5, 7, C.axis);
        }

        // Subtle axis ticks (fade before Act 3 zoom-in so handoff is spotless)
        if (axisLblA * tickFadeOut > 0.02) {
          ctx.save();
          ctx.globalAlpha = axisLblA * tickFadeOut * 0.72;
          var majorX = [
            { v: -0.06, s: '$-6\\%$' },
            { v: -0.03, s: '$-3\\%$' },
            { v: 0.03, s: '$+3\\%$' },
            { v: 0.06, s: '$+6\\%$' }
          ];
          for (var mx = 0; mx < majorX.length; mx++) {
            var tx = toX(majorX[mx].v);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tx, originY - 3);
            ctx.lineTo(tx, originY + 3);
            ctx.stroke();
            root.drawMath(ctx, majorX[mx].s, tx, originY + 14, {
              size: 10, color: C.muted, align: 'center', baseline: 'middle'
            });
          }
          var majorY = [
            { v: 0.04, s: '$+4\\%$' },
            { v: -0.04, s: '$-4\\%$' }
          ];
          for (var my = 0; my < majorY.length; my++) {
            var ty = toY(majorY[my].v);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(originX - 3, ty);
            ctx.lineTo(originX + 3, ty);
            ctx.stroke();
            root.drawMath(ctx, majorY[my].s, originX - 8, ty, {
              size: 10, color: C.muted, align: 'right', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // Persistent axis labels (always inside safe bounds [24, 756] x [20, 424])
        if (axisLblA > 0.01) {
          ctx.save();
          ctx.globalAlpha = axisLblA;
          root.drawMath(ctx, '期货收益 $\\Sigma_{\\text{fut}}$', 744, 238, {
            size: 12, color: C.muted, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '期权收益 $\\Sigma_{\\text{put}}$', originX + 12, 34, {
            size: 12, color: C.muted, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }
        ctx.restore();

        // -------------------------------------------------------------------
        // 2. Act 3 AMBER Cloud Q (drawn beneath CYAN cloud for clarity)
        // -------------------------------------------------------------------
        if (act3CloudA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3CloudA * 0.28;
          ctx.fillStyle = C.amber;
          for (var qj = 0; qj < data.qPoints.length; qj++) {
            var qp = data.qPoints[qj];
            var qpx = toX(qp.fut);
            var qpy = toY(qp.put);
            if (qpx < 20 || qpx > 760 || qpy < 18 || qpy > 426) continue;
            ctx.beginPath();
            ctx.arc(qpx, qpy, 2.7, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 3. Act 2 Curved CRIMSON Tail Envelope (behind dots)
        // -------------------------------------------------------------------
        var tailPixelPts = [];
        if (act2TailA > 0.01) {
          for (var ti = 0; ti < data.tailIndices.length; ti++) {
            var tp = data.points[data.tailIndices[ti]];
            var tfut = tp.isResampleTarget ? lerp(-0.060, -0.045, resampleFrac) : tp.fut;
            tailPixelPts.push({ x: toX(tfut), y: toY(tp.put) });
          }
          drawCurvedTailEnvelope(ctx, tailPixelPts, act2TailA);
        }

        // -------------------------------------------------------------------
        // 4. 300 Empirical CYAN Points (with Act 1 drop-in, Act 2 tail highlight,
        //    and Act 3 zoom-in to the 3 exact handoff points)
        // -------------------------------------------------------------------
        var nonTailBaseAlpha = lerp(0.86, 0.35, act2TailA);
        // Slightly restore CYAN cloud visibility in Act 3 when Q overlays
        nonTailBaseAlpha = lerp(nonTailBaseAlpha, 0.78, act3CloudIn * (1 - zoomU));

        for (var i = 0; i < data.points.length; i++) {
          var pt = data.points[i];
          var dropStart = 0.080 + (i / 299) * 0.118;
          var dropU = easeOutCubic(seg(p, dropStart, dropStart + 0.042));
          if (dropU <= 0.001) continue;

          var isHandoff = pt.handoffId > 0;
          var ptAlpha = isHandoff ? 1.0 : (pt.isTail ? lerp(nonTailBaseAlpha, 0.96, act2TailA) : nonTailBaseAlpha);
          if (!isHandoff) {
            ptAlpha *= nonHandoffFade;
          }
          ptAlpha *= dropU;
          if (ptAlpha <= 0.005) continue;

          var currFut = pt.fut;
          if (pt.isResampleTarget && act2TailA > 0.01) {
            currFut = lerp(pt.fut, lerp(-0.060, -0.045, resampleFrac), act2TailA);
          }

          var px = toX(currFut);
          var py = toY(pt.put) - (1 - dropU) * 12;

          if (!pt.isTail && jitterAmt > 0.001 && act2TailA > 0.01) {
            px += pt.jx * jitterAmt * act2TailA;
            py += pt.jy * jitterAmt * act2TailA;
          }

          if (px < 10 || px > 770 || py < 10 || py > 430) continue;

          // Radius: 2.6 normal, 3.4 tail in Act 2, 7.0 for the 3 handoff points at Act 3 end
          var rad = 2.6;
          if (pt.isTail && act2TailA > 0.01) {
            rad = lerp(2.6, 3.4, act2TailA);
          }
          if (isHandoff && zoomU > 0.001) {
            rad = lerp(2.6, 7.0, zoomU);
          }

          ctx.save();
          ctx.globalAlpha = ptAlpha;

          if (pt.isTail && act2TailA > 0.5) {
            ctx.fillStyle = C.crimson;
          } else if (pt.isTail && act2TailA > 0.01) {
            // Smooth crossfade CYAN -> CRIMSON without muddiness
            ctx.fillStyle = C.cyan;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = ptAlpha * act2TailA;
            ctx.fillStyle = C.crimson;
          } else {
            ctx.fillStyle = C.cyan;
          }

          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();

          // Subtle luminous rim on the 3 handoff points during zoom-in
          if (isHandoff && zoomU > 0.15) {
            ctx.globalAlpha = zoomU * 0.45;
            ctx.strokeStyle = C.cyanBright;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(px, py, rad + 3.5, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 5. Act 1 Focus (0.24..0.38): Highlight 1 point + 1/300 + Empirical Formula
        // -------------------------------------------------------------------
        if (act1FocusA > 0.01) {
          var sPt = data.points[data.sampleIdx];
          var spx = toX(sPt.fut);
          var spy = toY(sPt.put);

          ctx.save();
          ctx.globalAlpha = act1FocusA;

          // Luminous ring around chosen scenario point (radius 9 px)
          var ringPulse = 9 + Math.sin(p * 32) * 0.6;
          ctx.strokeStyle = C.cyanBright;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(spx, spy, ringPulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = C.cyanBright;
          ctx.beginPath();
          ctx.arc(spx, spy, 3.6, 0, Math.PI * 2);
          ctx.fill();

          // Label 1/300 right beside the highlighted dot
          drawSoftHalo(ctx, spx + 30, spy, 32, 22, 0.78 * act1FocusA);
          root.drawMath(ctx, '$\\frac{1}{300}$', spx + 15, spy, {
            size: 14, color: C.cyanBright, align: 'left', baseline: 'middle'
          });

          // Main formula on upper right (borderless floating text + radial halo)
          var eqX = 528;
          drawSoftHalo(ctx, eqX + 112, 106, 132, 46, 0.75 * act1FocusA);
          root.drawMath(ctx, '$\\hat{P} = \\frac{1}{300}\\sum_{s=1}^{300}\\delta_{\\xi^{(s)}}$', eqX, 92, {
            size: 17, color: C.text, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '$\\delta_{\\xi}$：把 1 份概率放在点 $\\xi$ 上', eqX, 130, {
            size: 11, color: C.muted, align: 'left', baseline: 'middle'
          });

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 6. Act 2 Focus (0.36..0.72): Tail 15, Ghost Ring, Magnifier, Mini x-plane
        // -------------------------------------------------------------------
        if (act2Label15A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2Label15A;
          drawSoftHalo(ctx, 152, 46, 108, 20, 0.78 * act2Label15A);
          root.drawMath(ctx, '最差 $15$ 个情景 ($5\\% \\times 300$)', 58, 46, {
            size: 13.5, color: C.crimsonBright, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // Resample target hollow CYAN ghost ring at old position (-0.060)
        var resampleLabelA = act2TailA * easeOutCubic(seg(p, 0.480, 0.505));
        if (act2TailA > 0.01 && (resampleFrac > 0.01 || resampleLabelA > 0.01)) {
          var rPt = data.points[data.resampleIdx];
          var oldX = toX(-0.060);
          var newX = toX(lerp(-0.060, -0.045, resampleFrac));
          var rY = toY(rPt.put);

          ctx.save();
          if (resampleFrac > 0.01) {
            // Dashed connector from old to current
            ctx.globalAlpha = act2TailA * Math.min(1, resampleFrac * 1.8) * 0.55;
            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(oldX + 4, rY);
            ctx.lineTo(newX - 4, rY);
            ctx.stroke();
            setDashSafe(ctx, []);

            // 0.25 alpha CYAN hollow ghost ring at original -6.0% location
            ctx.globalAlpha = act2TailA * 0.25;
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(oldX, rY, 3.6, 0, Math.PI * 2);
            ctx.stroke();

            // Highlight ring on moving target point
            ctx.globalAlpha = act2TailA * 0.85;
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(newX, rY, 6.2, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Explicit freshman shift label directly above the resampled point (-6.0% -> -4.5%)
          if (resampleLabelA > 0.01) {
            var midMoveX = 0.5 * (oldX + toX(-0.045));
            ctx.globalAlpha = resampleLabelA;
            drawSoftHalo(ctx, midMoveX, rY - 17, 54, 15, 0.78 * resampleLabelA);
            root.drawMath(ctx, '$-6.0\\% \\to -4.5\\%$', midMoveX, rY - 17, {
              size: 11.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // Tail mean CRIMSON cross (+) on main xi-plane
        var currMeanFut = lerp(data.tailMeanFutA, data.tailMeanFutB, resampleFrac);
        var meanPx = toX(currMeanFut);
        var meanPy = toY(data.tailMeanPut);
        if (act2TailA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2TailA;
          drawCross(ctx, meanPx, meanPy, 6.0, C.crimsonBright, 2.2, false);
          ctx.restore();
        }

        // Act 2.2: x10 Magnifier Circle at (96, 330), r = 52 px (thin circle ONLY, NO box!)
        if (magA > 0.01) {
          var magCx = 96;
          var magCy = 330;
          var magR = 52;

          ctx.save();
          ctx.globalAlpha = magA;

          // Subtle dashed leader line connecting main tail mean cross to magnifier rim
          var ldx = magCx - meanPx;
          var ldy = magCy - meanPy;
          var ldist = Math.sqrt(ldx * ldx + ldy * ldy) || 1;
          ctx.strokeStyle = 'rgba(239,83,80,0.34)';
          ctx.lineWidth = 1.0;
          setDashSafe(ctx, [3, 4]);
          ctx.beginPath();
          ctx.moveTo(meanPx + (ldx / ldist) * 9, meanPy + (ldy / ldist) * 9);
          ctx.lineTo(magCx - (ldx / ldist) * (magR + 2), magCy - (ldy / ldist) * (magR + 2));
          ctx.stroke();
          setDashSafe(ctx, []);

          // Circular clipped lens interior
          ctx.save();
          ctx.beginPath();
          ctx.arc(magCx, magCy, magR, 0, Math.PI * 2);
          ctx.clip();

          // Dark interior fill for lens clarity
          ctx.fillStyle = 'rgba(6,9,16,0.92)';
          ctx.fillRect(magCx - magR, magCy - magR, magR * 2, magR * 2);

          // Subtle crosshair grid inside lens
          ctx.strokeStyle = 'rgba(148,163,184,0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(magCx - magR, magCy);
          ctx.lineTo(magCx + magR, magCy);
          ctx.moveTo(magCx, magCy - magR);
          ctx.lineTo(magCx, magCy + magR);
          ctx.stroke();

          // x10 magnification (30000 px/unit -> 0.0010 shift = 30 px!)
          var magMidFut = 0.5 * (data.tailMeanFutA + data.tailMeanFutB);
          var magScale = 30000;
          var ax = magCx + (data.tailMeanFutA - magMidFut) * magScale; // magCx - 15
          var bx = magCx + (data.tailMeanFutB - magMidFut) * magScale; // magCx + 15
          var curX = magCx + (currMeanFut - magMidFut) * magScale;
          var cyLine = magCy + 4;

          // Old mean A (faded dashed cross)
          ctx.globalAlpha = magA * 0.45;
          drawCross(ctx, ax, cyLine, 7, C.crimson, 1.6, true);

          // Moving / current mean cross
          ctx.globalAlpha = magA;
          drawCross(ctx, curX, cyLine, 7.5, C.crimsonBright, 2.2, false);

          // Displacement dimension bracket and 0.10% label
          var dimVis = clamp01(Math.max(shift1, p >= 0.52 ? 1 : 0));
          if (dimVis > 0.15) {
            ctx.save();
            ctx.globalAlpha = magA * dimVis;
            var brY = cyLine - 15;
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(ax, brY + 4);
            ctx.lineTo(ax, brY);
            ctx.lineTo(bx, brY);
            ctx.lineTo(bx, brY + 4);
            ctx.stroke();
            drawArrowHead(ctx, bx, brY, 0, 5, C.crimsonBright);

            root.drawMath(ctx, '$0.10\\%$', magCx, brY - 11, {
              size: 11.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Subtle x10 scale indicator inside bottom of lens
          root.drawMath(ctx, '$\\times 10$', magCx, magCy + 34, {
            size: 10, color: C.muted, align: 'center', baseline: 'middle'
          });
          ctx.restore(); // end clip

          // Thin circular rim ONLY (no box)
          ctx.strokeStyle = 'rgba(239,83,80,0.62)';
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.arc(magCx, magCy, magR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.restore();
        }

        // Tail mean readout at (160, 404) with explicit (+1.5%)/15 = +0.10% arithmetic
        if (meanReadoutA > 0.01) {
          ctx.save();
          ctx.globalAlpha = meanReadoutA;
          drawSoftHalo(ctx, 336, 404, 192, 20, 0.78 * meanReadoutA);
          var meanExpr = '尾部平均期货收益 $' + data.meanAStr + '\\% \\to ' + data.meanBStr + '\\%$（$(+1.5\\%)/15 = +0.10\\%$）';
          root.drawMath(ctx, meanExpr, 160, 404, {
            size: 11.8, color: C.text, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // Act 2.3: Mini x-plane at (600..740, 260..400) — ONLY two thin axes, NO box!
        if (miniPlaneA > 0.01) {
          var mx0 = 706;
          var my0 = 362;
          var mLeft = 602;
          var mRight = 744;
          var mTop = 266;
          var mBot = 392;

          ctx.save();
          ctx.globalAlpha = miniPlaneA;

          // Subtle feasible Quadrant II (x_fut <= 0, x_put >= 0) wash
          ctx.fillStyle = 'rgba(52,211,153,0.045)';
          ctx.fillRect(mLeft, mTop, mx0 - mLeft, my0 - mTop);

          // Two thin axes only
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(mLeft, my0);
          ctx.lineTo(mRight, my0);
          ctx.moveTo(mx0, mBot);
          ctx.lineTo(mx0, mTop);
          ctx.stroke();
          drawArrowHead(ctx, mRight, my0, 0, 5.5, C.axis);
          drawArrowHead(ctx, mx0, mTop, -Math.PI * 0.5, 5.5, C.axis);

          // Mini axis labels (well clear of main x-axis label at y=238)
          root.drawMath(ctx, '$x_{\\text{fut}}$', mRight - 2, my0 + 13, {
            size: 10.5, color: C.muted, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$x_{\\text{put}}$', mx0 + 8, mTop + 6, {
            size: 10.5, color: C.muted, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '名义仓位', mLeft + 2, mTop + 8, {
            size: 11, color: C.emeraldBright, align: 'left', baseline: 'middle'
          });

          // EMERALD position jumps between origin (0,0) and small Q-II hedge (-0.18, +0.14)
          var hedgeX = mx0 - 62;
          var hedgeY = my0 - 48;
          var posLevel = osc1 - osc2 + osc3; // 0 -> 1 -> 0 -> 1
          var ex = lerp(mx0, hedgeX, posLevel);
          var ey = lerp(my0, hedgeY, posLevel);

          // Faint dashed churn path between origin and small position
          setDashSafe(ctx, [3, 3]);
          ctx.strokeStyle = 'rgba(52,211,153,0.38)';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(mx0, my0);
          ctx.lineTo(hedgeX, hedgeY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Origin anchor ring
          ctx.strokeStyle = 'rgba(52,211,153,0.45)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(mx0, my0, 3.2, 0, Math.PI * 2);
          ctx.stroke();

          // Flying CRIMSON cost ticks (one per jump: 3 total)
          var jumpStarts = [0.610, 0.630, 0.650];
          var jumpCount = 0;
          for (var ji = 0; ji < jumpStarts.length; ji++) {
            var js = jumpStarts[ji];
            if (p >= js) {
              jumpCount++;
              var flyU = easeOutCubic(seg(p, js, js + 0.018));
              var flyFade = 1 - seg(p, js + 0.014, js + 0.024);
              if (flyFade > 0.02) {
                var fx = lerp(ex, 690 + ji * 12, flyU);
                var fy = lerp(ey, 404, flyU);
                ctx.save();
                ctx.globalAlpha = miniPlaneA * flyFade;
                ctx.strokeStyle = C.crimson;
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(fx - 4, fy);
                ctx.lineTo(fx + 4, fy);
                ctx.moveTo(fx, fy - 4);
                ctx.lineTo(fx, fy + 4);
                ctx.stroke();
                ctx.restore();
              }
            }
          }

          // EMERALD nominal position point
          ctx.fillStyle = C.emerald;
          ctx.beginPath();
          ctx.arc(ex, ey, 5.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(ex, ey, 8.2, 0, Math.PI * 2);
          ctx.stroke();

          // Cost accumulation readout (right-aligned at x=746, y=412 — far right of tail readout)
          if (jumpCount > 0) {
            drawSoftHalo(ctx, 646, 412, 114, 18, 0.78 * miniPlaneA);
            var costExpr = '交易成本 $1.15$ bps $\\times |\\Delta x|$（$' + jumpCount + '$ 次）';
            root.drawMath(ctx, costExpr, 746, 412, {
              size: 11.5, color: C.crimsonBright, align: 'right', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 7. Act 3 Overlays (0.70..0.93): Q? + P-hat + VIOLET Distance Arrow
        // -------------------------------------------------------------------
        if (act3CloudA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3CloudA;

          drawSoftHalo(ctx, 164, 108, 36, 22, 0.78 * act3CloudA);
          root.drawMath(ctx, '$Q\\,?$', 164, 108, {
            size: 18, color: C.amberBright, align: 'center', baseline: 'middle'
          });

          drawSoftHalo(ctx, 434, 294, 30, 20, 0.78 * act3CloudA);
          root.drawMath(ctx, '$\\hat{P}$', 434, 294, {
            size: 16, color: C.cyanBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        if (act3DistA > 0.01) {
          // VIOLET dashed double-headed curved arrow bridging AMBER Q cloud & CYAN P-hat cloud
          var aStartX = 204;
          var aStartY = 122;
          var aCtrlX = 326;
          var aCtrlY = 104;
          var aEndX = 412;
          var aEndY = 188;

          ctx.save();
          ctx.globalAlpha = act3DistA;

          setDashSafe(ctx, [6, 5]);
          ctx.strokeStyle = C.violet;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(aStartX, aStartY);
          ctx.quadraticCurveTo(aCtrlX, aCtrlY, aEndX, aEndY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Arrowheads at both ends tangent to the quadratic curve
          var startAng = Math.atan2(aStartY - aCtrlY, aStartX - aCtrlX);
          var endAng = Math.atan2(aEndY - aCtrlY, aEndX - aCtrlX);
          drawArrowHead(ctx, aStartX, aStartY, startAng, 8, C.violetBright);
          drawArrowHead(ctx, aEndX, aEndY, endAng, 8, C.violetBright);

          // Label "距离 = ?" cleanly centered above curve apex (below y-axis label at y=34)
          drawSoftHalo(ctx, 336, 96, 56, 20, 0.80 * act3DistA);
          root.drawMath(ctx, '距离 $=\\ ?$', 336, 96, {
            size: 15, color: C.violetBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 8. Act 3 Push-in Handoff Labels (p = 0.93..1.00): xi_1, xi_2, xi_3
        //    Exact handoff coordinates at p >= 0.96:
        //    xi_1 = (80, 130), xi_2 = (260, 220), xi_3 = (440, 310), r = 7 px
        // -------------------------------------------------------------------
        if (xiLabelA > 0.01) {
          ctx.save();
          ctx.globalAlpha = xiLabelA;

          var x1 = toX(-0.02);
          var y1 = toY(0.01);
          var x2 = toX(0.00);
          var y2 = toY(0.00);
          var x3 = toX(0.02);
          var y3 = toY(-0.01);

          drawSoftHalo(ctx, x1, y1 - 24, 24, 16, 0.72 * xiLabelA);
          root.drawMath(ctx, '$\\xi_1$', x1, y1 - 22, {
            size: 15, color: C.cyanBright, align: 'center', baseline: 'middle'
          });

          drawSoftHalo(ctx, x2 - 22, y2 - 20, 24, 16, 0.72 * xiLabelA);
          root.drawMath(ctx, '$\\xi_2$', x2 - 16, y2 - 20, {
            size: 15, color: C.cyanBright, align: 'right', baseline: 'middle'
          });

          drawSoftHalo(ctx, x3, y3 + 24, 24, 16, 0.72 * xiLabelA);
          root.drawMath(ctx, '$\\xi_3$', x3, y3 + 24, {
            size: 15, color: C.cyanBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
