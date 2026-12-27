(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    put: '#a78bfa',
    thresh: '#fb923c',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, opts);
    }
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(ang - 0.42), y2 - size * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - size * Math.cos(ang + 0.42), y2 - size * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-constraint-sculptor'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
    ];

    var state = root.createStudioStage(el, {
      title: '庖丁解牛可行域',
      height: 440,
      duration: 10.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && st.setSubtitle) {
          if (p < 0.28) {
            st.setSubtitle('第一、二刀：$C_1$ 限制期货纯做空（$-1 \\le x_{\\text{fut}} \\le 0$），$C_2$ 限制期权纯多头（$0 \\le x_{\\text{put}} \\le 1$），切出单位正方形。');
          } else if (p < 0.64) {
            st.setSubtitle('第三刀 $C_3$：危机期权利金升至 $P/S=0.24$，保证金线 $0.12|x_{\\text{fut}}|+0.24x_{\\text{put}}\\le 0.30$ 切掉左上角形成五边形。');
          } else {
            st.setSubtitle('$C_8$ 刻出 $L_1$ 换手菱形，$C_{11}$ 在原点浮现静摩擦圆盘 $\\|g\\|_2 \\le \\rho$：微弱梯度向量 $g$ 滑入盘内即自动锁零。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, 720, 440, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Plot box inside 720x440 logical stage (zoom = 1.0, full feasible region & axes visible from t=0)
        var pL = 68, pR = 40, pT = 32, pB = 48;
        var pw = 720 - pL - pR;
        var ph = 440 - pT - pB;

        // Asymmetric domain gives clean upper-right quadrant for C11 callout
        var xMin = -1.35, xMax = 0.58;
        var yMin = -0.32, yMax = 1.32;

        function mapX(x) { return pL + ((x - xMin) / (xMax - xMin)) * pw; }
        function mapY(y) { return pT + ph - ((y - yMin) / (yMax - yMin)) * ph; }

        // Subtle background grid
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        ctx.lineWidth = 1;
        [-1.0, -0.5, 0.0, 0.5].forEach(function (gx) {
          var px = mapX(gx);
          ctx.beginPath(); ctx.moveTo(px, pT); ctx.lineTo(px, pT + ph); ctx.stroke();
        });
        [0.0, 0.5, 1.0].forEach(function (gy) {
          var py = mapY(gy);
          ctx.beginPath(); ctx.moveTo(pL, py); ctx.lineTo(pL + pw, py); ctx.stroke();
        });
        ctx.restore();

        // Main coordinate axes (visible from t=0)
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.42)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pL, mapY(0)); ctx.lineTo(pL + pw, mapY(0));
        ctx.moveTo(mapX(0), pT); ctx.lineTo(mapX(0), pT + ph);
        ctx.stroke();

        // Axis arrow tips
        drawArrowHead(ctx, pL, mapY(0), pL + pw, mapY(0), 6, 'rgba(148,163,184,0.55)');
        drawArrowHead(ctx, mapX(0), pT + ph, mapX(0), pT, 6, 'rgba(148,163,184,0.55)');

        // Axis tick marks & minimal labels
        drawMathSafe(ctx, '$-1$', mapX(-1), mapY(0) + 15, { size: 10.5, color: C.muted, align: 'center' });
        drawMathSafe(ctx, '$+1$', mapX(0) - 10, mapY(1), { size: 10.5, color: C.muted, align: 'right', baseline: 'middle' });
        drawMathSafe(ctx, '$x_{\\text{fut}}$', pL + pw - 4, mapY(0) + 16, { size: 12, color: C.fut, align: 'right' });
        drawMathSafe(ctx, '$x_{\\text{put}}$', mapX(0) + 10, pT + 10, { size: 12, color: C.put, align: 'left' });
        ctx.restore();

        // Animation progress variables
        var pC12 = easeOutCubic(seg(p, 0.00, 0.16));
        var pKnife = easeInOutCubic(seg(p, 0.22, 0.46));
        var pDetach = seg(p, 0.43, 0.66);
        var pL1 = easeOutCubic(seg(p, 0.62, 0.74));
        var pDisk = easeOutCubic(seg(p, 0.65, 0.76));
        var pTug = seg(p, 0.68, 0.92);
        var pSnap = clamp01((pTug - 0.35) / 0.65);

        // Origin '0' tick fades cleanly as C11 disk blooms so zero labels overlap the disk
        if (1 - pDisk > 0.02) {
          ctx.save();
          ctx.globalAlpha = 1 - pDisk;
          drawMathSafe(ctx, '$0$', mapX(0) + 10, mapY(0) + 15, { size: 10.5, color: C.muted, align: 'left' });
          ctx.restore();
        }

        // C3 linear half-plane sweep: P/S rises from 0.12 (outside) -> 0.24 (slices (-1,1) corner)
        var ps = lerp(0.12, 0.24, pKnife);
        var yAtNeg1 = Math.min(1.0, (0.30 - 0.12) / ps);
        var xAt1 = Math.max(-1.0, -(0.30 - ps) / 0.12);
        var isSliced = yAtNeg1 < 0.999 && xAt1 > -0.999;

        // 1. Feasible Region Polygon (visible from t=0, morphs from unit square to pentagon)
        ctx.save();
        ctx.globalAlpha = lerp(0.45, 1.0, pC12);
        ctx.fillStyle = 'rgba(247,183,49,0.13)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(mapX(-1), mapY(0));
        ctx.lineTo(mapX(0), mapY(0));
        ctx.lineTo(mapX(0), mapY(1));
        if (isSliced) {
          ctx.lineTo(mapX(xAt1), mapY(1));
          ctx.lineTo(mapX(-1), mapY(yAtNeg1));
        } else {
          ctx.lineTo(mapX(-1), mapY(1));
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Discarded upper-left triangle physically detaches, rotates, tumbles downward & fades
        if (isSliced && (1 - pDetach) > 0.01) {
          var tx0 = mapX(-1), ty0 = mapY(1);
          var tx1 = mapX(xAt1), ty1 = mapY(1);
          var tx2 = mapX(-1), ty2 = mapY(yAtNeg1);
          var tcx = (tx0 + tx1 + tx2) / 3;
          var tcy = (ty0 + ty1 + ty2) / 3;
          var fallX = -38 * pDetach;
          var fallY = 44 * pDetach * pDetach + 14 * pDetach;
          var fallAng = -0.36 * pDetach;

          ctx.save();
          ctx.globalAlpha = clamp01(1.15 - pDetach * 1.15);
          ctx.translate(tcx + fallX, tcy + fallY);
          ctx.rotate(fallAng);
          ctx.translate(-tcx, -tcy);
          ctx.fillStyle = 'rgba(239,83,80,0.34)';
          ctx.strokeStyle = 'rgba(239,83,80,0.75)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(tx0, ty0);
          ctx.lineTo(tx1, ty1);
          ctx.lineTo(tx2, ty2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Beat 1 micro-tags: C1 & C2 (C1 cleanly below X-axis at y = axisY + 26)
        ctx.save();
        ctx.globalAlpha = lerp(0.55, 1.0, pC12) * lerp(1.0, 0.55, pKnife);
        drawMathSafe(ctx, '$C_1:\\,-1 \\le x_{\\text{fut}} \\le 0$', mapX(-0.52), mapY(0) + 26, {
          size: 10.5, color: C.fut, align: 'center'
        });
        drawMathSafe(ctx, '$C_2:\\,0 \\le x_{\\text{put}} \\le 1$', mapX(0) + 14, mapY(0.88), {
          size: 10.5, color: C.put, align: 'left'
        });
        ctx.restore();

        // Beat 2: C3 linear half-plane knife + pentagon vertices
        if (pKnife > 0.01) {
          ctx.save();
          ctx.globalAlpha = clamp01(pKnife * 2.2);

          // Draw C3 knife line across viewport
          var xLineA = -1.28;
          var yLineA = (0.30 - 0.12 * Math.abs(xLineA)) / ps;
          var xLineB = 0.06;
          var yLineB = (0.30 - 0.12 * Math.abs(xLineB)) / ps;

          // Clamp line endpoints cleanly inside plot box
          if (yLineA > yMax) {
            yLineA = yMax;
            xLineA = -(0.30 - ps * yLineA) / 0.12;
          }
          if (yLineB > yMax) {
            yLineB = yMax;
            xLineB = -(0.30 - ps * yLineB) / 0.12;
          }

          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.4;
          ctx.setLineDash([7, 4]);
          ctx.beginPath();
          ctx.moveTo(mapX(xLineA), mapY(yLineA));
          ctx.lineTo(mapX(xLineB), mapY(yLineB));
          ctx.stroke();
          ctx.setLineDash([]);

          // Active slice spark at the two cut vertices while slicing
          if (isSliced) {
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(mapX(-1), mapY(yAtNeg1), 4.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(mapX(xAt1), mapY(1), 4.2, 0, Math.PI * 2); ctx.fill();
          }

          // C3 equation & tiny (P/S=...) readout in clean upper-left
          drawMathSafe(ctx, '$C_3:\\,0.12|x_{\\text{fut}}| + (P/S)\\,x_{\\text{put}} \\le 0.30$', pL + 6, pT + 14, {
            size: 10.5, color: C.up, align: 'left'
          });
          drawMathSafe(ctx, '$(P/S = ' + ps.toFixed(2) + ')$', pL + 6, pT + 30, {
            size: 9.5, color: C.title, align: 'left'
          });

          if (pKnife > 0.72) {
            var vAlpha = seg(pKnife, 0.72, 1.0);
            ctx.globalAlpha = vAlpha;
            drawMathSafe(ctx, '$(-1,\\,0.75)$', mapX(-1) - 8, mapY(0.75), {
              size: 10, color: C.spot, align: 'right', baseline: 'middle'
            });
            drawMathSafe(ctx, '$(-0.50,\\,1)$', mapX(-0.50), mapY(1) - 12, {
              size: 10, color: C.spot, align: 'center'
            });
          }
          ctx.restore();
        }

        // Beat 3: C8 L1 turnover diamond at (-0.58, 0.20) — strictly above X-axis (y < axisY - 8) & clear of C11
        if (pL1 > 0.01) {
          var l1x = -0.58, l1y = 0.20;
          var cxL1 = mapX(l1x), cyL1 = mapY(l1y);
          ctx.save();
          ctx.globalAlpha = pL1 * 0.85;
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = C.thresh;
          ctx.lineWidth = 1.25;
          [0.075, 0.15].forEach(function (rL1) {
            ctx.beginPath();
            ctx.moveTo(mapX(l1x + rL1), cyL1);
            ctx.lineTo(cxL1, mapY(l1y + rL1));
            ctx.lineTo(mapX(l1x - rL1), cyL1);
            ctx.lineTo(cxL1, mapY(l1y - rL1));
            ctx.closePath();
            ctx.stroke();
          });
          ctx.setLineDash([]);
          ctx.fillStyle = C.fut;
          ctx.beginPath(); ctx.arc(cxL1, cyL1, 3.8, 0, Math.PI * 2); ctx.fill();
          drawMathSafe(ctx, '$C_8:\\,L_1$', mapX(l1x), mapY(l1y + 0.21), {
            size: 10.5, color: C.thresh, align: 'center'
          });
          ctx.restore();
        }

        // C11 origin deadzone disk + gradient vector g tugging blue dot x & snapping back to (0,0)
        if (pDisk > 0.01) {
          var ox = mapX(0), oy = mapY(0);
          var rData = 0.13;
          var radPx = mapX(rData) - ox;

          ctx.save();
          ctx.globalAlpha = pDisk;

          // Disk fill & ring
          ctx.fillStyle = 'rgba(247,183,49,0.16)';
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(ox, oy, radPx, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Gradient vector g grows inside disk (norm = 0.105 < 0.13)
          var pGReach = easeOutCubic(clamp01(pTug / 0.35));
          var gxVal = lerp(-0.02, -0.078, pGReach);
          var gyVal = lerp(0.018, 0.070, pGReach);
          var gx = mapX(gxVal), gy = mapY(gyVal);

          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(gx, gy);
          ctx.stroke();
          drawArrowHead(ctx, ox, oy, gx, gy, 7, C.up);

          // Dark pill backdrop behind '$g$' so it never collides with lines
          ctx.save();
          ctx.fillStyle = 'rgba(11,15,25,0.88)';
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(gx - 22, gy - 18, 16, 15, 4) : ctx.rect(gx - 22, gy - 18, 16, 15);
          ctx.fill();
          ctx.restore();
          drawMathSafe(ctx, '$g$', gx - 14, gy - 10, {
            size: 11, color: C.up, align: 'center', baseline: 'middle'
          });

          // Blue dot x tugged outward along g, then physically snapping/springing back to (0,0)
          var tugAmp = pTug < 0.35
            ? easeOutCubic(pTug / 0.35)
            : Math.exp(-5.5 * pSnap) * Math.cos(13.0 * pSnap);
          var bxVal = -0.056 * tugAmp;
          var byVal = 0.050 * tugAmp;
          var bx = mapX(bxVal), by = mapY(byVal);

          // Elastic spring tether between origin and x while tugged
          if (Math.abs(tugAmp) > 0.04) {
            ctx.strokeStyle = 'rgba(56,189,248,0.65)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(bx, by);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Clear concentric emerald lock rings when x snaps back to (0,0)
          if (pSnap > 0.45) {
            var pLockIn = clamp01((pSnap - 0.45) / 0.40);
            ctx.save();
            ctx.globalAlpha = pDisk * pLockIn * 0.90;
            ctx.strokeStyle = C.down;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(ox, oy, radPx * 0.46, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = pDisk * pLockIn * 0.45;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(ox, oy, radPx * 0.72, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Blue dot x
          ctx.fillStyle = C.fut;
          ctx.strokeStyle = '#0b0f19';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx, by, 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Upper-right quadrant callout for C11 with crisp leader arrow (no verbose text)
          var callX = mapX(0.18);
          var callY = mapY(0.44);
          var diskEdgeX = ox + radPx * Math.cos(-Math.PI * 0.25);
          var diskEdgeY = oy + radPx * Math.sin(-Math.PI * 0.25);
          var leaderStartX = callX - 6;
          var leaderStartY = callY - 4;

          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(leaderStartX, leaderStartY);
          ctx.lineTo(diskEdgeX + 3, diskEdgeY - 3);
          ctx.stroke();
          drawArrowHead(ctx, leaderStartX, leaderStartY, diskEdgeX + 2, diskEdgeY - 2, 6, C.spot);

          drawMathSafe(ctx, '$C_{11}:\\,\\|g\\|_2 \\le \\rho$', callX, callY, {
            size: 11.5, color: C.spot, align: 'left'
          });
          drawMathSafe(ctx, '$\\|g\\|_2 = 0.018 < 0.05$', callX, callY + 18, {
            size: 10, color: C.down, align: 'left'
          });

          ctx.restore();
        }

        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
