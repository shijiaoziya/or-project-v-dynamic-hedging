/**
 * Scene 84 (#w-sec33-05d-upper-bound-and-kink-loss): 上界安全保证与耦合尖角消融
 * Section 3.3.5d — 3-Act, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Left Panel — Upper Bound vs Lower Bound
 *   - Minimizing conservative upper bound f_bar >= f at 3.2% strictly guarantees true risk f <= 3.2%,
 *     vs minimizing lower bound f_under <= f at 1% hiding a 10% true risk spike.
 *
 * Act 2 (p = 0.34..0.68): Right Panel — Coupled Kink Loss
 *   - Plotting g(a) = sqrt(a^2 + b^2) as b = ||x_{t+1}||_2 rises from 0 to 0.30:
 *     the sharp V-kink at a = 0 visibly flattens to slope 0 (partial/partial a = 0).
 *
 * Act 3 (p = 0.68..1.01): Decoupled Bound Preserves Sharp V-Kink
 *   - Overlaying decoupled |a| + 0.80b preserving the sharp V-kink at a = 0 for all b,
 *     with numeric margin 0.02375 -> 0.03200.
 *
 * Registers: window.SCENE_STUDIO['w-sec33-05d-upper-bound-and-kink-loss']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    grid: 'rgba(148,163,184,0.075)',
    axis: 'rgba(148,163,184,0.44)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8',
    badgeBg: 'rgba(8,13,24,0.96)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '左图对比：极小化保守上界 $\\bar{f} \\ge f$ 至 $3.2\\%$，可严格封顶真实风险 $f \\le 3.2\\%$；若改为极小化乐观下界 $\\underline{f} \\le f$ 至 $1\\%$，真实风险却可能飙升至 $10\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '右图耦合惩罚：$g(a) = \\sqrt{a^2 + b^2}$ 随着未来仓位 $b = \\|x_{t+1}\\|_2$ 从 $0$ 升至 $0.30$，$a = 0$ 处的尖锐 V 形折角被迅速磨平，局部斜率退化为 $\\partial g/\\partial a|_{a=0} = 0$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '解耦线性上界 $|a| + 0.80b$ 在所有 $b$ 下都完整保留 $a = 0$ 处的尖锐 V 形折角，代价仅是从 $0.02375$ 温和放宽到 $0.03200$。'
    }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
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

  function drawDarkHalo(ctx, x, y, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.84 * a).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.48 * a).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    var ha = haloAlpha !== undefined ? haloAlpha : 0.45;
    ctx.save();
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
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

  function drawM(ctx, drawMath, expr, x, y, opts) {
    if (typeof drawMath !== 'function') return;
    var o = opts || {};
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= a;
    if (o.halo) {
      drawDarkHalo(ctx, x, y, o.haloRx || 88, o.haloRy || 17, 1);
    }
    drawMath(ctx, expr, x, y, {
      size: o.size || 13,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    });
    ctx.restore();
  }

  function drawStatusBadge(ctx, drawMath, x, y, w, h, text, dotCol, borderCol, textCol, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    drawRoundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = C.badgeBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawGlowDot(ctx, x + 14, y + h * 0.5, 3.6, dotCol, 0.5);
    drawM(ctx, drawMath, text, x + 26, y + h * 0.5, {
      size: 11.8, color: textCol, align: 'left', weight: 'bold'
    });
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec33-05d-upper-bound-and-kink-loss'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;
    var drawMath = root.drawMath;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, _t, p, st) {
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

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // LEFT PANEL (Act 1 active, dimmed in Act 2..3): Upper vs Lower Bound
        // =====================================================================
        var leftAlpha = p < 0.34 ? easeOutCubic(seg(p, 0.00, 0.06)) : 0.42;
        ctx.save();
        ctx.globalAlpha = leftAlpha;

        var lpBaseY = 334;
        var lpMaxH = 224; // 11% -> 224 px
        var lpLeft = 54;
        var lpRight = 354;

        // Subtle grid & baseline
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gi = 1; gi <= 5; gi++) {
          var gy = lpBaseY - (gi * 2 / 11) * lpMaxH;
          ctx.beginPath();
          ctx.moveTo(lpLeft, gy);
          ctx.lineTo(lpRight, gy);
          ctx.stroke();
        }
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(lpLeft, lpBaseY - lpMaxH - 12);
        ctx.lineTo(lpLeft, lpBaseY);
        ctx.lineTo(lpRight, lpBaseY);
        ctx.stroke();

        // Group 1: Minimize Upper Bound f_up = 3.2%, True f <= 3.2% (e.g. 2.7%)
        var pBar1 = easeOutCubic(seg(p, 0.03, 0.14));
        var hUpper = (3.2 / 11) * lpMaxH * pBar1;
        var hTrueSafe = (2.7 / 11) * lpMaxH * pBar1;
        var gx1 = 72;

        ctx.fillStyle = 'rgba(247,183,49,0.45)';
        ctx.fillRect(gx1, lpBaseY - hUpper, 34, hUpper);
        ctx.strokeStyle = C.goldBright;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(gx1, lpBaseY - hUpper, 34, hUpper);

        ctx.fillStyle = 'rgba(52,211,153,0.62)';
        ctx.fillRect(gx1 + 52, lpBaseY - hTrueSafe, 34, hTrueSafe);
        ctx.strokeStyle = C.emeraldBright;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx1 + 52, lpBaseY - hTrueSafe, 34, hTrueSafe);

        // Ceiling line at 3.2%
        var yCeil = lpBaseY - (3.2 / 11) * lpMaxH;
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.6;
        setDashSafe(ctx, [4, 3]);
        ctx.beginPath();
        ctx.moveTo(gx1 - 8, yCeil);
        ctx.lineTo(gx1 + 94, yCeil);
        ctx.stroke();
        setDashSafe(ctx, []);

        // Group 2: Minimize Lower Bound f_low = 1.0%, True f spikes to 10.0%
        var pBar2 = easeOutCubic(seg(p, 0.11, 0.24));
        var hLower = (1.0 / 11) * lpMaxH * pBar2;
        var hSpike = (10.0 / 11) * lpMaxH * pBar2;
        var gx2 = 212;

        ctx.fillStyle = 'rgba(34,211,238,0.45)';
        ctx.fillRect(gx2, lpBaseY - hLower, 34, hLower);
        ctx.strokeStyle = C.cyanBright;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(gx2, lpBaseY - hLower, 34, hLower);

        var spikeGrad = ctx.createLinearGradient(0, lpBaseY - hSpike, 0, lpBaseY);
        spikeGrad.addColorStop(0, C.crimson);
        spikeGrad.addColorStop(1, 'rgba(251,113,133,0.30)');
        ctx.fillStyle = spikeGrad;
        ctx.fillRect(gx2 + 52, lpBaseY - hSpike, 34, hSpike);
        ctx.strokeStyle = C.crimsonBright;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(gx2 + 52, lpBaseY - hSpike, 34, hSpike);

        // Labels on Left Panel (staggered vertically & spaced horizontally to avoid bar borders)
        drawM(ctx, drawMath, '$f_{up}=3.2\\%$', gx1 + 17, lpBaseY - hUpper - 32, {
          size: 11.2, color: C.goldBright, halo: true, haloRx: 42
        });
        drawM(ctx, drawMath, '$f \\le 3.2\\%$', gx1 + 69, yCeil - 14, {
          size: 11.2, color: C.emeraldBright, halo: true, haloRx: 44
        });
        drawM(ctx, drawMath, '极小化上界 $f_{up}$', gx1 + 43, lpBaseY + 18, {
          size: 11.6, color: C.emeraldBright, halo: true, haloRx: 56
        });

        drawM(ctx, drawMath, '$f_{low}=1.0\\%$', gx2 + 17, lpBaseY - hLower - 16, {
          size: 11.0, color: C.cyanBright, halo: true, haloRx: 42
        });
        drawM(ctx, drawMath, '$f = 10.0\\%$', gx2 + 69, lpBaseY - hSpike - 16, {
          size: 11.6, color: C.crimsonBright, halo: true, haloRx: 48
        });
        drawM(ctx, drawMath, '极小化下界 $f_{low}$', gx2 + 43, lpBaseY + 18, {
          size: 11.6, color: C.crimsonBright, halo: true, haloRx: 56
        });

        if (p < 0.34) {
          drawStatusBadge(
            ctx, drawMath, 42, 374, 326, 30,
            '上界最小化严格封顶真实风险 f ≤ 3.2%',
            C.emerald, 'rgba(52,211,153,0.65)', C.emeraldBright,
            easeOutCubic(seg(p, 0.16, 0.25))
          );
        }

        ctx.restore();

        // Vertical subtle divider
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(384, 36);
        ctx.lineTo(384, 404);
        ctx.stroke();

        // =====================================================================
        // RIGHT PANEL (Act 2..3): Coupled sqrt(a^2+b^2) vs Decoupled |a|+0.80b
        // =====================================================================
        var rpAppear = easeOutCubic(seg(p, 0.335, 0.395));
        if (rpAppear > 0.01) {
          ctx.save();
          ctx.globalAlpha = rpAppear;

          var rx0 = 418;
          var rx1 = 742;
          var rOx = 580; // a = 0
          var rBaseY = 334;
          var rSx = 360; // a in [-0.42, +0.42]
          var rSy = 370; // value in [0, 0.65]

          function mapA(a) { return rOx + a * rSx; }
          function mapG(val) { return rBaseY - val * rSy; }

          // Grid & Axes
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var rg = 1; rg <= 5; rg++) {
            var rgy = mapG(rg * 0.1);
            ctx.beginPath();
            ctx.moveTo(rx0, rgy);
            ctx.lineTo(rx1, rgy);
            ctx.stroke();
          }
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(rx0, rBaseY);
          ctx.lineTo(rx1, rBaseY);
          ctx.moveTo(rOx, 64);
          ctx.lineTo(rOx, rBaseY + 6);
          ctx.stroke();

          // Current b = ||x_{t+1}||_2 animates from 0 to 0.30 in Act 2
          var bCur = p < 0.68
            ? 0.30 * easeInOutCubic(seg(p, 0.39, 0.59))
            : 0.30;

          // Ghost reference V-kink |a| (when b=0)
          ctx.strokeStyle = 'rgba(148,163,184,0.32)';
          ctx.lineWidth = 1.5;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(mapA(-0.40), mapG(0.40));
          ctx.lineTo(mapA(0), mapG(0));
          ctx.lineTo(mapA(0.40), mapG(0.40));
          ctx.stroke();
          setDashSafe(ctx, []);

          // Coupled curve: g(a) = sqrt(a^2 + b^2)
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          var steps = 120;
          for (var i = 0; i <= steps; i++) {
            var aVal = lerp(-0.40, 0.40, i / steps);
            var gVal = Math.sqrt(aVal * aVal + bCur * bCur);
            var px = mapA(aVal);
            var py = mapG(gVal);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Horizontal tangent at a = 0 when b > 0.03
          if (bCur > 0.03) {
            var yApex = mapG(bCur);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(rOx - 54, yApex);
            ctx.lineTo(rOx + 54, yApex);
            ctx.stroke();
            drawGlowDot(ctx, rOx, yApex, 4.4, C.crimsonBright, 0.6);
          } else {
            drawGlowDot(ctx, rOx, rBaseY, 4.4, C.orangeBright, 0.6);
          }

          drawM(ctx, drawMath, '$b = \\|x_{t+1}\\|_2 = ' + bCur.toFixed(2) + '$', 580, 46, {
            size: 13.5, color: C.goldBright, halo: true, haloRx: 110
          });

          if (p < 0.68) {
            drawM(ctx, drawMath, '$g(a) = \\sqrt{a^2 + b^2}$', 674, 114, {
              size: 12.6, color: C.orangeBright, halo: true, haloRx: 72
            });
            if (bCur > 0.12) {
              drawM(ctx, drawMath, '原点斜率 $\\partial g/\\partial a = 0$', 580, mapG(bCur) + 22, {
                size: 12.2, color: C.crimsonBright, halo: true, haloRx: 98
              });
            }
            drawStatusBadge(
              ctx, drawMath, 412, 374, 338, 30,
              '耦合惩罚磨平 a=0 尖角：∂g/∂a = 0',
              C.crimson, 'rgba(251,113,133,0.68)', C.crimsonBright,
              easeOutCubic(seg(p, 0.48, 0.58))
            );
          }

          // ACT 3: Overlay Decoupled |a| + 0.80 b
          if (p >= 0.68) {
            var decIn = easeOutCubic(seg(p, 0.68, 0.77));
            ctx.save();
            ctx.globalAlpha = rpAppear * decIn;

            var yKink = mapG(0.80 * bCur);
            var yLeft = mapG(0.40 + 0.80 * bCur);
            var yRight = mapG(0.40 + 0.80 * bCur);

            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(mapA(-0.40), yLeft);
            ctx.lineTo(rOx, yKink);
            ctx.lineTo(mapA(0.40), yRight);
            ctx.stroke();

            drawGlowDot(ctx, rOx, yKink, 4.8, C.emeraldBright, 0.7);

            drawM(ctx, drawMath, '$|a| + 0.80b$（尖角完整保留）', 580, 74, {
              size: 12.8, color: C.emeraldBright, halo: true, haloRx: 118
            });
            drawM(ctx, drawMath, '余量：$0.02375 → 0.03200$', 580, mapG(0.80 * bCur) + 26, {
              size: 12.4, color: C.cyanBright, halo: true, haloRx: 118
            });

            drawStatusBadge(
              ctx, drawMath, 412, 374, 338, 30,
              '解耦上界保留 V 形尖角（0.02375 → 0.03200）',
              C.emerald, 'rgba(52,211,153,0.68)', C.emeraldBright,
              easeOutCubic(seg(p, 0.76, 0.85))
            );
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
