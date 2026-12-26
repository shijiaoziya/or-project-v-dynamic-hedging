/**
 * Interactive HTML5 Canvas Widgets for Chapters 0 - 2a
 * - #w-etf-treemap      : 510880 (50 stocks) & 510050 (50 stocks) Squarified Treemap + Year Evolution (2018-2026)
 * - #w-exdiv-tr         : 510880 Real Ex-Dividend Cliff vs Total Return NAV (2021-01-18)
 * - #w-mtm-put-lab      : MTM Margin Water Tank + Put Option Payoff / Delta / Gamma Sandbox
 * - #w-orderbook-impact : 5-Level Bid Order Book Sweep + Square-Root Market Impact Curve
 * - #w-ewma-ghost       : 20-Day Equal-Weight MA Ghost Drop vs Causal EWMA (lambda=0.94)
 */
(function (global) {
  'use strict';

  var COLORS = {
    up: '#ef5350',      // A-share RED = UP / gain / alert
    down: '#26a69a',    // A-share GREEN = DOWN / loss
    gold: '#f7b731',    // Highlight / accent
    blue: '#2962ff',    // Secondary series
    canvasBg: '#131722',
    grid: 'rgba(255, 255, 255, 0.06)',
    axis: 'rgba(255, 255, 255, 0.18)',
    text: '#e6edf3',
    muted: '#8b949e',
    panelBg: 'rgba(22, 27, 34, 0.85)'
  };

  var STYLE_INJECTED = false;
  function injectStyles() {
    if (STYLE_INJECTED || typeof document === 'undefined') return;
    STYLE_INJECTED = true;
    var css = [
      '.atlas-w-card{background:var(--card-bg,#161b22);color:var(--text,#e6edf3);border:1px solid var(--border,rgba(255,255,255,0.12));border-radius:12px;padding:14px 16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif;box-sizing:border-box;position:relative;}',
      '.atlas-w-card *{box-sizing:border-box;}',
      '.atlas-w-hdr{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;}',
      '.atlas-w-title{font-size:15px;font-weight:700;color:var(--text,#e6edf3);display:flex;align-items:center;gap:8px;}',
      '.atlas-w-sub{font-size:12px;color:var(--muted,#8b949e);font-weight:400;}',
      '.atlas-w-ctrls{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}',
      '.atlas-btn{background:rgba(41,98,255,0.14);color:var(--text,#e6edf3);border:1px solid rgba(41,98,255,0.38);border-radius:6px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;transition:all .15s ease;user-select:none;}',
      '.atlas-btn:hover{background:rgba(41,98,255,0.28);}',
      '.atlas-btn.active{background:#2962ff;color:#fff;border-color:#2962ff;}',
      '.atlas-btn.gold{background:rgba(247,183,49,0.15);border-color:rgba(247,183,49,0.45);color:#f7b731;}',
      '.atlas-btn.gold.active,.atlas-btn.gold:hover{background:rgba(247,183,49,0.3);}',
      '.atlas-btn.danger{background:rgba(239,83,80,0.15);border-color:rgba(239,83,80,0.45);color:#ef5350;}',
      '.atlas-btn.danger:hover{background:rgba(239,83,80,0.3);}',
      '.atlas-slider-wrap{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted,#8b949e);}',
      '.atlas-slider{accent-color:#f7b731;cursor:pointer;height:4px;}',
      '.atlas-val{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:700;color:var(--text,#e6edf3);min-width:42px;text-align:right;}',
      '.atlas-canvas-wrap{position:relative;width:100%;border-radius:8px;overflow:hidden;border:1px solid var(--border,rgba(255,255,255,0.08));background:#131722;}',
      '.atlas-canvas-wrap canvas{display:block;width:100%;height:100%;}',
      '.atlas-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;font-size:11.5px;align-items:center;}',
      '.atlas-badge{padding:3px 8px;border-radius:5px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:rgba(255,255,255,0.05);border:1px solid var(--border,rgba(255,255,255,0.1));color:var(--text,#e6edf3);}',
      '.atlas-badge.up{background:rgba(239,83,80,0.14);border-color:rgba(239,83,80,0.4);color:#ef5350;}',
      '.atlas-badge.down{background:rgba(38,166,154,0.14);border-color:rgba(38,166,154,0.4);color:#26a69a;}',
      '.atlas-badge.gold{background:rgba(247,183,49,0.14);border-color:rgba(247,183,49,0.4);color:#f7b731;}',
      '.atlas-tooltip{position:fixed;z-index:9999;pointer-events:none;background:rgba(19,23,34,0.96);color:#e6edf3;border:1px solid rgba(247,183,49,0.45);border-radius:8px;padding:8px 11px;font-size:12px;line-height:1.5;box-shadow:0 8px 24px rgba(0,0,0,0.45);display:none;min-width:170px;}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'atlas-widgets-ch0-ch2a-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function getTooltip() {
    var el = document.getElementById('atlas-shared-tooltip');
    if (!el) {
      el = document.createElement('div');
      el.id = 'atlas-shared-tooltip';
      el.className = 'atlas-tooltip';
      document.body.appendChild(el);
    }
    return el;
  }

  function showTooltip(e, html) {
    var tt = getTooltip();
    tt.innerHTML = html;
    tt.style.display = 'block';
    var pad = 14;
    var w = tt.offsetWidth || 190;
    var h = tt.offsetHeight || 90;
    var x = e.clientX + pad;
    var y = e.clientY + pad;
    if (x + w > window.innerWidth - 8) x = e.clientX - w - pad;
    if (y + h > window.innerHeight - 8) y = e.clientY - h - pad;
    tt.style.left = x + 'px';
    tt.style.top = y + 'px';
  }

  function hideTooltip() {
    var tt = document.getElementById('atlas-shared-tooltip');
    if (tt) tt.style.display = 'none';
  }

  function setupHiDPI(canvas, wrap, heightPx) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.max(wrap.clientWidth || 720, 300);
    var h = heightPx;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }

  function observeResize(wrap, onResize) {
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () { onResize(); });
      ro.observe(wrap);
      return ro;
    }
    window.addEventListener('resize', onResize);
    return null;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    if (rr < 0) rr = 0;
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

  function normCdf(x) {
    var a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
    var a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
    var sign = x < 0 ? -1 : 1;
    var z = Math.abs(x) / Math.SQRT2;
    var t = 1.0 / (1.0 + p * z);
    var y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);
    return 0.5 * (1.0 + sign * y);
  }

  function normPdf(x) {
    return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  }

  // =========================================================================
  // 1. #w-etf-treemap : Squarified Treemap (50 stocks, 2018-2026 + 510880 vs 510050)
  // =========================================================================
  function squarifyLayout(items, x, y, w, h) {
    var sorted = items.slice().sort(function (a, b) { return b.weight_pct - a.weight_pct; });
    var totalW = 0;
    for (var i = 0; i < sorted.length; i++) totalW += Math.max(sorted[i].weight_pct, 0.05);
    var totalArea = w * h;
    var nodes = [];
    for (var j = 0; j < sorted.length; j++) {
      nodes.push({
        item: sorted[j],
        area: (Math.max(sorted[j].weight_pct, 0.05) / totalW) * totalArea
      });
    }

    var rects = [];
    function worstRatio(row, side) {
      if (!row.length || side <= 0) return Infinity;
      var sum = 0, maxA = 0, minA = Infinity;
      for (var k = 0; k < row.length; k++) {
        sum += row[k].area;
        if (row[k].area > maxA) maxA = row[k].area;
        if (row[k].area < minA) minA = row[k].area;
      }
      var s2 = sum * sum;
      var l2 = side * side;
      return Math.max((l2 * maxA) / s2, s2 / (l2 * minA));
    }

    function layoutRow(row, rx, ry, rw, rh) {
      var sum = 0;
      for (var k = 0; k < row.length; k++) sum += row[k].area;
      if (rw >= rh) {
        var colW = rh > 0 ? sum / rh : 0;
        var cy = ry;
        for (var k2 = 0; k2 < row.length; k2++) {
          var ch = colW > 0 ? row[k2].area / colW : 0;
          rects.push({ item: row[k2].item, x: rx, y: cy, w: colW, h: ch });
          cy += ch;
        }
        return { x: rx + colW, y: ry, w: rw - colW, h: rh };
      } else {
        var rowH = rw > 0 ? sum / rw : 0;
        var cx = rx;
        for (var k3 = 0; k3 < row.length; k3++) {
          var cw = rowH > 0 ? row[k3].area / rowH : 0;
          rects.push({ item: row[k3].item, x: cx, y: ry, w: cw, h: rowH });
          cx += cw;
        }
        return { x: rx, y: ry + rowH, w: rw, h: rh - rowH };
      }
    }

    var rx = x, ry = y, rw = w, rh = h;
    var row = [];
    for (var idx = 0; idx < nodes.length; idx++) {
      var cand = nodes[idx];
      var side = Math.min(rw, rh);
      if (row.length === 0) {
        row.push(cand);
      } else {
        var r1 = worstRatio(row, side);
        var nextRow = row.concat([cand]);
        var r2 = worstRatio(nextRow, side);
        if (r2 <= r1) {
          row.push(cand);
        } else {
          var rem = layoutRow(row, rx, ry, rw, rh);
          rx = rem.x; ry = rem.y; rw = rem.w; rh = rem.h;
          row = [cand];
        }
      }
    }
    if (row.length > 0) {
      layoutRow(row, rx, ry, rw, rh);
    }
    return rects;
  }

  function tileFillColor(retPct) {
    var intensity = clamp(Math.abs(retPct) / 35, 0.18, 0.92);
    if (retPct >= 0) {
      var r = Math.round(lerp(85, 239, intensity));
      var g = Math.round(lerp(35, 72, intensity * 0.6));
      var b = Math.round(lerp(38, 70, intensity * 0.6));
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    } else {
      var r2 = Math.round(lerp(24, 34, intensity * 0.7));
      var g2 = Math.round(lerp(72, 166, intensity));
      var b2 = Math.round(lerp(68, 154, intensity));
      return 'rgb(' + r2 + ',' + g2 + ',' + b2 + ')';
    }
  }

  function initEtfTreemap(el, etfData) {
    if (!el || !etfData || !etfData['510880']) return;
    var years = etfData['510880'].years || ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];
    var yearIdx = years.length - 1;
    var mode = 'single'; // 'single' | 'compare'
    var playing = false;
    var playTimer = null;
    var hoveredRect = null;

    // Animated tile positions keyed by "etf:ticker"
    var animTiles = {};

    el.innerHTML = '';
    el.className = 'atlas-w-card';
    el.innerHTML = [
      '<div class="atlas-w-hdr">',
      '  <div class="atlas-w-title"><span>510880 (000015) 50成分股动态权重矩阵</span><span class="atlas-w-sub">Squarified Treemap · 2018–2026 逐年调仓</span></div>',
      '  <div class="atlas-w-ctrls">',
      '    <button class="atlas-btn active" data-mode="single">510880 单图 (50股)</button>',
      '    <button class="atlas-btn" data-mode="compare">510880 vs 510050 双50股对比</button>',
      '    <button class="atlas-btn gold" data-act="play">▶ 逐年演变</button>',
      '    <div class="atlas-slider-wrap"><span>年份</span><input class="atlas-slider" type="range" min="0" max="' + (years.length - 1) + '" value="' + yearIdx + '" style="width:120px;"><span class="atlas-val" data-role="yr">' + years[yearIdx] + '</span></div>',
      '  </div>',
      '</div>',
      '<div class="atlas-canvas-wrap"><canvas></canvas></div>',
      '<div class="atlas-badges" data-role="badges"></div>'
    ].join('');

    var wrap = el.querySelector('.atlas-canvas-wrap');
    var canvas = el.querySelector('canvas');
    var slider = el.querySelector('.atlas-slider');
    var yrLabel = el.querySelector('[data-role="yr"]');
    var playBtn = el.querySelector('[data-act="play"]');
    var badgesEl = el.querySelector('[data-role="badges"]');
    var modeBtns = el.querySelectorAll('[data-mode]');

    var targetRects = [];
    var geom = { w: 720, h: 460, ctx: null };

    function updateBadges() {
      var yr = years[yearIdx];
      var snap = etfData['510880'].snapshots[yr];
      if (!snap) return;
      var added = snap.added || [];
      var removed = snap.removed || [];
      var html = '<span class="atlas-badge gold">年份 ' + yr + ' · 50只成分股 (权重和 ' + snap.weight_sum_pct + '%)</span>';
      if (added.length > 0) {
        var addNames = added.slice(0, 5).map(function (s) { return s.name; }).join('、') + (added.length > 5 ? ' 等' : '');
        html += '<span class="atlas-badge up">调入 (+' + added.length + '): ' + addNames + '</span>';
      } else {
        html += '<span class="atlas-badge">基期基准年 (2018)</span>';
      }
      if (removed.length > 0) {
        var remNames = removed.slice(0, 5).map(function (s) { return s.name; }).join('、') + (removed.length > 5 ? ' 等' : '');
        html += '<span class="atlas-badge down">调出 (-' + removed.length + '): ' + remNames + '</span>';
      }
      badgesEl.innerHTML = html;
    }

    function computeTargets() {
      var h = mode === 'compare' ? 560 : 440;
      geom = setupHiDPI(canvas, wrap, h);
      var w = geom.w;
      var yr = years[yearIdx];
      targetRects = [];

      if (mode === 'single') {
        var snap = etfData['510880'].snapshots[yr];
        var addedSet = {};
        (snap.added || []).forEach(function (a) { addedSet[a.ticker] = true; });
        var rects = squarifyLayout(snap.constituents, 8, 28, w - 16, h - 36);
        rects.forEach(function (r) {
          r.key = '510880:' + r.item.ticker;
          r.etf = '510880';
          r.isNew = !!addedSet[r.item.ticker];
          targetRects.push(r);
        });
      } else {
        var halfW = (w - 24) / 2;
        var treeH = h - 180;
        ['510880', '510050'].forEach(function (code, idx) {
          var snapC = etfData[code].snapshots[yr];
          var addedC = {};
          (snapC.added || []).forEach(function (a) { addedC[a.ticker] = true; });
          var ox = 8 + idx * (halfW + 8);
          var rectsC = squarifyLayout(snapC.constituents, ox, 28, halfW, treeH);
          rectsC.forEach(function (r) {
            r.key = code + ':' + r.item.ticker;
            r.etf = code;
            r.isNew = !!addedC[r.item.ticker];
            targetRects.push(r);
          });
        });
      }
    }

    var rafId = null;
    function drawFrame() {
      var ctx = geom.ctx, w = geom.w, h = geom.h;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = COLORS.canvasBg;
      ctx.fillRect(0, 0, w, h);

      var yr = years[yearIdx];
      ctx.font = '600 12px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = COLORS.text;
      if (mode === 'single') {
        ctx.fillText('510880 上证红利指数 (000015) · ' + yr + ' 年 50只成分股', 10, 19);
      } else {
        var halfW = (w - 24) / 2;
        ctx.fillStyle = COLORS.gold;
        ctx.fillText('510880 上证红利 (50股 · ' + yr + ')', 10, 19);
        ctx.fillStyle = COLORS.blue;
        ctx.fillText('510050 上证50 (50股 · ' + yr + ')', 16 + halfW, 19);
      }

      var moving = false;
      for (var i = 0; i < targetRects.length; i++) {
        var tr = targetRects[i];
        var st = animTiles[tr.key];
        if (!st) {
          st = { x: tr.x, y: tr.y, w: tr.w, h: tr.h };
          animTiles[tr.key] = st;
        } else {
          var dx = tr.x - st.x, dy = tr.y - st.y, dw = tr.w - st.w, dh = tr.h - st.h;
          if (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4 || Math.abs(dw) > 0.4 || Math.abs(dh) > 0.4) {
            st.x += dx * 0.22;
            st.y += dy * 0.22;
            st.w += dw * 0.22;
            st.h += dh * 0.22;
            moving = true;
          } else {
            st.x = tr.x; st.y = tr.y; st.w = tr.w; st.h = tr.h;
          }
        }

        var pad = 1.2;
        var rx = st.x + pad, ry = st.y + pad, rw = Math.max(0, st.w - pad * 2), rh = Math.max(0, st.h - pad * 2);
        if (rw < 1 || rh < 1) continue;

        var isHov = hoveredRect && hoveredRect.key === tr.key;
        ctx.fillStyle = tileFillColor(tr.item.ret_pct);
        ctx.fillRect(rx, ry, rw, rh);

        if (isHov) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
        } else if (tr.isNew) {
          ctx.strokeStyle = COLORS.gold;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(rx + 0.8, ry + 0.8, rw - 1.6, rh - 1.6);
        } else {
          ctx.strokeStyle = 'rgba(19,23,34,0.7)';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(rx, ry, rw, rh);
        }

        // Labels inside tile (measureText-guarded to prevent any clipping)
        if (rw > 22 && rh > 14) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(rx + 2, ry + 2, rw - 4, rh - 4);
          ctx.clip();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          var cx = rx + rw / 2, cy = ry + rh / 2;
          var showBadgeText = tr.isNew && rw > 56 && rh > 38;
          if (tr.isNew && !showBadgeText) {
            // Compact gold corner triangle for small newly-added tiles
            ctx.fillStyle = COLORS.gold;
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx + 9, ry);
            ctx.lineTo(rx, ry + 9);
            ctx.closePath();
            ctx.fill();
          }

          ctx.fillStyle = '#ffffff';
          var fSize = rw > 78 && rh > 44 ? 12 : (rw > 46 && rh > 26 ? 10.5 : 8.5);
          ctx.font = '700 ' + fSize + 'px -apple-system, "PingFang SC", sans-serif';
          var nameStr = tr.item.name;
          if (ctx.measureText(nameStr).width > rw - 6 && nameStr.length > 2) {
            nameStr = nameStr.slice(0, 2);
          }

          var sign = tr.item.ret_pct >= 0 ? '+' : '';
          var subFull = tr.item.weight_pct.toFixed(1) + '% · ' + sign + tr.item.ret_pct.toFixed(1) + '%';
          var subShort = tr.item.weight_pct.toFixed(1) + '%';

          if (rw > 54 && rh > 36) {
            ctx.font = '600 9.5px ui-monospace, monospace';
            var subText = ctx.measureText(subFull).width <= rw - 8 ? subFull : (ctx.measureText(subShort).width <= rw - 8 ? subShort : '');
            if (subText) {
              ctx.font = '700 ' + fSize + 'px -apple-system, "PingFang SC", sans-serif';
              ctx.fillText(nameStr, cx, cy - 6);
              ctx.font = '600 9.5px ui-monospace, monospace';
              ctx.fillStyle = 'rgba(255,255,255,0.88)';
              ctx.fillText(subText, cx, cy + 8);
            } else {
              ctx.font = '700 ' + fSize + 'px -apple-system, "PingFang SC", sans-serif';
              ctx.fillText(nameStr, cx, cy);
            }
          } else {
            ctx.fillText(nameStr, cx, cy);
          }
          if (showBadgeText) {
            ctx.fillStyle = COLORS.gold;
            ctx.font = '700 9px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('+新', rx + 3, ry + 7);
          }
          ctx.restore();
        }
      }

      // Sector comparison bars in compare mode
      if (mode === 'compare' && etfData.sector_comparison_2026) {
        var sc = etfData.sector_comparison_2026;
        var buckets = sc.buckets || [];
        var topY = h - 140;
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.fillRect(8, topY, w - 16, 132);
        ctx.strokeStyle = COLORS.axis;
        ctx.lineWidth = 1;
        ctx.strokeRect(8, topY, w - 16, 132);

        ctx.fillStyle = COLORS.text;
        ctx.font = '700 12px -apple-system, "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('2026 行业板块结构对比 (510880 红利低波 vs 510050 上证50)', 18, topY + 18);

        // Legend
        ctx.fillStyle = COLORS.gold;
        ctx.fillRect(w - 205, topY + 10, 10, 10);
        ctx.fillStyle = COLORS.text;
        ctx.font = '11px sans-serif';
        ctx.fillText('510880', w - 190, topY + 19);
        ctx.fillStyle = COLORS.blue;
        ctx.fillRect(w - 125, topY + 10, 10, 10);
        ctx.fillStyle = COLORS.text;
        ctx.fillText('510050', w - 110, topY + 19);

        var colW = (w - 36) / Math.max(buckets.length, 1);
        for (var b = 0; b < buckets.length; b++) {
          var bName = buckets[b];
          var v880 = sc['510880'][bName] || 0;
          var v050 = sc['510050'][bName] || 0;
          var bx = 18 + b * colW;
          var barMaxW = colW - 20;
          ctx.fillStyle = COLORS.muted;
          ctx.font = '11px "PingFang SC", sans-serif';
          ctx.fillText(bName, bx, topY + 42);

          // 510880 bar
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(bx, topY + 50, barMaxW, 13);
          ctx.fillStyle = COLORS.gold;
          ctx.fillRect(bx, topY + 50, (v880 / 45) * barMaxW, 13);
          ctx.fillStyle = COLORS.text;
          ctx.font = '600 10px ui-monospace, monospace';
          ctx.fillText(v880.toFixed(1) + '%', bx + Math.min((v880 / 45) * barMaxW + 4, barMaxW - 32), topY + 60);

          // 510050 bar
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(bx, topY + 69, barMaxW, 13);
          ctx.fillStyle = COLORS.blue;
          ctx.fillRect(bx, topY + 69, (v050 / 45) * barMaxW, 13);
          ctx.fillStyle = COLORS.text;
          ctx.fillText(v050.toFixed(1) + '%', bx + Math.min((v050 / 45) * barMaxW + 4, barMaxW - 32), topY + 79);

          if (bName === '科技半导体' && v880 === 0) {
            ctx.fillStyle = COLORS.up;
            ctx.font = '700 10px "PingFang SC", sans-serif';
            ctx.fillText('红利 0% 科技暴露', bx, topY + 102);
          }
        }
      }

      if (moving) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        rafId = null;
      }
    }

    function triggerRender() {
      computeTargets();
      updateBadges();
      if (!rafId) rafId = requestAnimationFrame(drawFrame);
    }

    slider.addEventListener('input', function () {
      yearIdx = parseInt(slider.value, 10) || 0;
      yrLabel.textContent = years[yearIdx];
      triggerRender();
    });

    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        modeBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        mode = btn.getAttribute('data-mode');
        animTiles = {};
        triggerRender();
      });
    });

    function togglePlay() {
      playing = !playing;
      playBtn.textContent = playing ? '⏸ 暂停' : '▶ 逐年演变';
      playBtn.classList.toggle('active', playing);
      if (playing) {
        if (yearIdx >= years.length - 1) yearIdx = 0;
        playTimer = setInterval(function () {
          yearIdx = (yearIdx + 1) % years.length;
          slider.value = yearIdx;
          yrLabel.textContent = years[yearIdx];
          triggerRender();
        }, 1250);
      } else if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
      }
    }
    playBtn.addEventListener('click', togglePlay);

    canvas.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var found = null;
      for (var i = 0; i < targetRects.length; i++) {
        var tr = targetRects[i];
        if (mx >= tr.x && mx <= tr.x + tr.w && my >= tr.y && my <= tr.y + tr.h) {
          found = tr;
          break;
        }
      }
      if (found !== hoveredRect) {
        hoveredRect = found;
        if (!rafId) rafId = requestAnimationFrame(drawFrame);
      }
      if (found) {
        var it = found.item;
        var sign = it.ret_pct >= 0 ? '+' : '';
        var col = it.ret_pct >= 0 ? COLORS.up : COLORS.down;
        showTooltip(e,
          '<div style="font-weight:700;color:#fff;margin-bottom:3px;">' + it.name + ' <span style="color:#8b949e;font-weight:400;">(' + it.ticker + ')</span></div>' +
          '<div>ETF: <b>' + found.etf + '</b> · 行业: <b>' + it.sector + '</b></div>' +
          '<div>权重: <b style="color:#f7b731;">' + it.weight_pct.toFixed(2) + '%</b></div>' +
          '<div>当年涨跌: <b style="color:' + col + ';">' + sign + it.ret_pct.toFixed(2) + '%</b></div>' +
          (found.isNew ? '<div style="color:#f7b731;margin-top:2px;">★ ' + years[yearIdx] + ' 年新调入成分股</div>' : '')
        );
      } else {
        hideTooltip();
      }
    });
    canvas.addEventListener('mouseleave', function () {
      hoveredRect = null;
      hideTooltip();
      if (!rafId) rafId = requestAnimationFrame(drawFrame);
    });

    observeResize(wrap, triggerRender);
    triggerRender();
  }

  // =========================================================================
  // 2. #w-exdiv-tr : Ex-Dividend Fake Cliff vs Total Return NAV
  // =========================================================================
  function initExdivTr(el, exData) {
    if (!el || !exData || !exData.dates) return;
    var dates = exData.dates;
    var unitNav = exData.unit_nav;
    var trNav = exData.nav;
    var exIdx = exData.exdiv_idx || 17;
    var n = dates.length;
    var curIdx = n - 1;
    var playing = false;
    var playTimer = null;
    var divPulse = 0;
    var hoverIdx = -1;

    el.innerHTML = '';
    el.className = 'atlas-w-card';
    el.innerHTML = [
      '<div class="atlas-w-hdr">',
      '  <div class="atlas-w-title"><span>510880 除息假悬崖 vs 全收益净值还原</span><span class="atlas-w-sub">' + exData.exdiv_date + ' 真实分红日</span></div>',
      '  <div class="atlas-w-ctrls">',
      '    <button class="atlas-btn gold" data-act="play">▶ 播放</button>',
      '    <button class="atlas-btn" data-act="step">⏭ 单步 (+1日)</button>',
      '    <button class="atlas-btn" data-act="reset">⏮ 重置</button>',
      '    <div class="atlas-slider-wrap"><span>日期</span><input class="atlas-slider" type="range" min="0" max="' + (n - 1) + '" value="' + curIdx + '" style="width:120px;"><span class="atlas-val" data-role="dt">' + dates[curIdx] + '</span></div>',
      '  </div>',
      '</div>',
      '<div class="atlas-canvas-wrap"><canvas></canvas></div>',
      '<div class="atlas-badges">',
      '  <span class="atlas-badge down">除权单位净值: ' + exData.unit_nav_prev.toFixed(4) + ' → ' + exData.unit_nav_exdiv.toFixed(4) + ' (' + exData.unit_drop_pct.toFixed(2) + '%)</span>',
      '  <span class="atlas-badge up">复权全收益净值: ' + exData.tr_nav_prev.toFixed(4) + ' → ' + exData.tr_nav_exdiv.toFixed(4) + ' (+' + exData.tr_ret_pct.toFixed(2) + '%)</span>',
      '  <span class="atlas-badge gold">现金分红回流缺口: +' + exData.div_gap_pct.toFixed(2) + '%</span>',
      '</div>'
    ].join('');

    var wrap = el.querySelector('.atlas-canvas-wrap');
    var canvas = el.querySelector('canvas');
    var slider = el.querySelector('.atlas-slider');
    var dtLabel = el.querySelector('[data-role="dt"]');
    var playBtn = el.querySelector('[data-act="play"]');
    var stepBtn = el.querySelector('[data-act="step"]');
    var resetBtn = el.querySelector('[data-act="reset"]');

    var minY = 2.32, maxY = 2.80;
    var padL = 56, padR = 24, padT = 32, padB = 34;

    function draw() {
      var g = setupHiDPI(canvas, wrap, 340);
      var ctx = g.ctx, w = g.w, h = g.h;
      var plotW = w - padL - padR, plotH = h - padT - padB;

      ctx.fillStyle = COLORS.canvasBg;
      ctx.fillRect(0, 0, w, h);

      function xOf(i) { return padL + (i / (n - 1)) * plotW; }
      function yOf(v) { return padT + (1 - (v - minY) / (maxY - minY)) * plotH; }

      // Grid & Y labels
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = 'right';
      for (var yv = 2.35; yv <= 2.801; yv += 0.10) {
        var yy = yOf(yv);
        ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
        ctx.fillText(yv.toFixed(2), padL - 8, yy + 4);
      }

      // Ex-div vertical marker
      var exX = xOf(exIdx);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(247,183,49,0.55)';
      ctx.beginPath(); ctx.moveTo(exX, padT); ctx.lineTo(exX, h - padB); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = COLORS.gold;
      ctx.textAlign = 'center';
      ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.fillText('除息日 ' + exData.exdiv_date, exX, padT - 10);

      // Draw faint full ghost lines
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(38,166,154,0.22)';
      ctx.beginPath();
      for (var i0 = 0; i0 < n; i0++) {
        if (i0 === 0) ctx.moveTo(xOf(i0), yOf(unitNav[i0]));
        else ctx.lineTo(xOf(i0), yOf(unitNav[i0]));
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(239,83,80,0.22)';
      ctx.beginPath();
      for (var i1 = 0; i1 < n; i1++) {
        if (i1 === 0) ctx.moveTo(xOf(i1), yOf(trNav[i1]));
        else ctx.lineTo(xOf(i1), yOf(trNav[i1]));
      }
      ctx.stroke();

      // Active lines up to curIdx
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = COLORS.down;
      ctx.beginPath();
      for (var j = 0; j <= curIdx; j++) {
        if (j === 0) ctx.moveTo(xOf(j), yOf(unitNav[j]));
        else ctx.lineTo(xOf(j), yOf(unitNav[j]));
      }
      ctx.stroke();

      ctx.strokeStyle = COLORS.up;
      ctx.beginPath();
      for (var k = 0; k <= curIdx; k++) {
        if (k === 0) ctx.moveTo(xOf(k), yOf(trNav[k]));
        else ctx.lineTo(xOf(k), yOf(trNav[k]));
      }
      ctx.stroke();

      // Animated Cash Dividend Blocks flowing back on/after exIdx
      if (curIdx >= exIdx) {
        var yDropTop = yOf(exData.unit_nav_prev);
        var yDropBot = yOf(exData.unit_nav_exdiv);
        var yTrEx = yOf(exData.tr_nav_exdiv);

        // Red/Green cliff highlight bracket
        ctx.strokeStyle = COLORS.down;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(exX - 10, yDropTop); ctx.lineTo(exX, yDropTop);
        ctx.lineTo(exX, yDropBot); ctx.lineTo(exX + 10, yDropBot);
        ctx.stroke();

        // Dividend blocks flowing from cliff to TR curve
        for (var b = 0; b < 4; b++) {
          var t = ((divPulse + b * 0.25) % 1);
          var bx = lerp(exX, exX + 16, t);
          var by = lerp((yDropTop + yDropBot) / 2, yTrEx, t);
          ctx.fillStyle = 'rgba(247, 183, 49, ' + (1 - t * 0.65) + ')';
          ctx.fillRect(bx - 4, by - 4, 8, 8);
        }

        // Callout tags
        ctx.fillStyle = 'rgba(19,23,34,0.9)';
        roundRect(ctx, exX + 14, yDropTop - 12, 134, 22, 4);
        ctx.fill();
        ctx.strokeStyle = COLORS.down;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = COLORS.down;
        ctx.textAlign = 'left';
        ctx.font = '700 11px "PingFang SC", sans-serif';
        ctx.fillText('假悬崖 ' + exData.unit_drop_pct.toFixed(2) + '%', exX + 20, yDropTop + 3);

        ctx.fillStyle = 'rgba(19,23,34,0.9)';
        roundRect(ctx, exX + 14, yTrEx - 10, 146, 22, 4);
        ctx.fill();
        ctx.strokeStyle = COLORS.up;
        ctx.stroke();
        ctx.fillStyle = COLORS.up;
        ctx.fillText('全收益 +' + exData.tr_ret_pct.toFixed(2) + '% (分红回流)', exX + 20, yTrEx + 5);
      }

      // Current dots
      ctx.fillStyle = COLORS.down;
      ctx.beginPath(); ctx.arc(xOf(curIdx), yOf(unitNav[curIdx]), 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.up;
      ctx.beginPath(); ctx.arc(xOf(curIdx), yOf(trNav[curIdx]), 4.5, 0, Math.PI * 2); ctx.fill();

      // Legend top-left
      ctx.textAlign = 'left';
      ctx.font = '600 11.5px "PingFang SC", sans-serif';
      ctx.fillStyle = COLORS.down; ctx.fillRect(padL + 8, padT + 6, 12, 3);
      ctx.fillStyle = COLORS.text; ctx.fillText('单位净值 (含除息跳水)', padL + 26, padT + 11);
      ctx.fillStyle = COLORS.up; ctx.fillRect(padL + 168, padT + 6, 12, 3);
      ctx.fillStyle = COLORS.text; ctx.fillText('复权全收益净值 (真实表现)', padL + 186, padT + 11);

      // X axis dates
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = 'center';
      ctx.font = '10.5px ui-monospace, monospace';
      [0, exIdx, n - 1].forEach(function (idx) {
        ctx.fillText(dates[idx], xOf(idx), h - 10);
      });

      // Hover crosshair
      if (hoverIdx >= 0 && hoverIdx < n) {
        var hx = xOf(hoverIdx);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, h - padB); ctx.stroke();
      }
    }

    var rafId = null;
    function tick() {
      divPulse = (divPulse + 0.018) % 1;
      draw();
      if (curIdx >= exIdx || playing) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }
    function ensureAnim() {
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function setIdx(v) {
      curIdx = clamp(v, 0, n - 1);
      slider.value = curIdx;
      dtLabel.textContent = dates[curIdx];
      draw();
      ensureAnim();
    }

    slider.addEventListener('input', function () { setIdx(parseInt(slider.value, 10)); });
    stepBtn.addEventListener('click', function () { setIdx(curIdx >= n - 1 ? 0 : curIdx + 1); });
    resetBtn.addEventListener('click', function () {
      if (playing) togglePlay();
      setIdx(0);
    });

    function togglePlay() {
      playing = !playing;
      playBtn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
      playBtn.classList.toggle('active', playing);
      if (playing) {
        if (curIdx >= n - 1) setIdx(0);
        playTimer = setInterval(function () {
          if (curIdx >= n - 1) {
            togglePlay();
            return;
          }
          setIdx(curIdx + 1);
        }, 160);
      } else if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
      }
    }
    playBtn.addEventListener('click', togglePlay);

    canvas.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var plotW = rect.width - padL - padR;
      var idx = Math.round(((mx - padL) / plotW) * (n - 1));
      if (idx >= 0 && idx < n) {
        hoverIdx = idx;
        showTooltip(e,
          '<div style="font-weight:700;color:#f7b731;">' + dates[idx] + (idx === exIdx ? ' (除息日)' : '') + '</div>' +
          '<div>单位净值: <b style="color:#26a69a;">' + unitNav[idx].toFixed(4) + '</b></div>' +
          '<div>全收益净值: <b style="color:#ef5350;">' + trNav[idx].toFixed(4) + '</b></div>'
        );
        draw();
      }
    });
    canvas.addEventListener('mouseleave', function () { hoverIdx = -1; hideTooltip(); draw(); });

    observeResize(wrap, draw);
    ensureAnim();
  }

  // =========================================================================
  // 3. #w-mtm-put-lab : MTM Margin Water Tank + Put Payoff/Delta/Gamma Sandbox
  // =========================================================================
  function initMtmPutLab(el) {
    if (!el) return;
    var S = 2.95, targetS = 2.95;
    var sigma = 0.22, targetSigma = 0.22;
    var K = 2.95, r = 0.02, T = 0.25;
    var wavePhase = 0;

    el.innerHTML = '';
    el.className = 'atlas-w-card';
    el.innerHTML = [
      '<div class="atlas-w-hdr">',
      '  <div class="atlas-w-title"><span>逐日盯市保证金水箱 &amp; Put 期权 Δ·Gamma 沙盘</span><span class="atlas-w-sub">行权价 K = 2.95 · 初始保证金 600万 / 强平红线 500万</span></div>',
      '  <div class="atlas-w-ctrls">',
      '    <div class="atlas-slider-wrap"><span>标的价 S</span><input class="atlas-slider" data-k="S" type="range" min="2.50" max="3.40" step="0.01" value="2.95" style="width:110px;"><span class="atlas-val" data-v="S">2.95</span></div>',
      '    <div class="atlas-slider-wrap"><span>波动率 σ</span><input class="atlas-slider" data-k="sig" type="range" min="10" max="60" step="1" value="22" style="width:95px;"><span class="atlas-val" data-v="sig">22%</span></div>',
      '    <button class="atlas-btn danger" data-act="crash">💥 模拟急跌</button>',
      '    <button class="atlas-btn" data-act="reset">🔄 复位</button>',
      '  </div>',
      '</div>',
      '<div class="atlas-canvas-wrap"><canvas></canvas></div>',
      '<div class="atlas-badges" data-role="badges"></div>'
    ].join('');

    var wrap = el.querySelector('.atlas-canvas-wrap');
    var canvas = el.querySelector('canvas');
    var sSlider = el.querySelector('[data-k="S"]');
    var sigSlider = el.querySelector('[data-k="sig"]');
    var sValEl = el.querySelector('[data-v="S"]');
    var sigValEl = el.querySelector('[data-v="sig"]');
    var badgesEl = el.querySelector('[data-role="badges"]');

    function bsPut(spot, strike, rate, vol, t) {
      var sqrtT = Math.sqrt(t);
      var d1 = (Math.log(spot / strike) + (rate + 0.5 * vol * vol) * t) / (vol * sqrtT);
      var d2 = d1 - vol * sqrtT;
      var price = strike * Math.exp(-rate * t) * normCdf(-d2) - spot * normCdf(-d1);
      var delta = normCdf(d1) - 1;
      var gamma = normPdf(d1) / (spot * vol * sqrtT);
      return { price: price, delta: delta, gamma: gamma };
    }

    function draw() {
      var g = setupHiDPI(canvas, wrap, 360);
      var ctx = g.ctx, w = g.w, h = g.h;
      ctx.fillStyle = COLORS.canvasBg;
      ctx.fillRect(0, 0, w, h);

      var splitX = Math.round(w * 0.37);

      // --- Left: MTM Margin Water Tank ---
      var tankMargin = 600 + (S - 2.95) * 500; // 2.95->600w, 2.75->500w
      var tankClamped = clamp(tankMargin, 300, 850);
      var tankX = 48, tankY = 52, tankW = Math.max(splitX - 96, 110), tankH = h - 98;
      var liqFrac = clamp((tankClamped - 300) / 550, 0.04, 0.96);
      var redLineFrac = (500 - 300) / 550;
      var redY = tankY + tankH * (1 - redLineFrac);
      var initLineFrac = (600 - 300) / 550;
      var initY = tankY + tankH * (1 - initLineFrac);
      var liqTop = tankY + tankH * (1 - liqFrac);
      var breached = tankMargin < 500;

      ctx.fillStyle = COLORS.text;
      ctx.font = '700 12.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MTM 保证金水箱 (万元)', tankX + tankW / 2, 28);

      // Tank liquid with wave
      ctx.save();
      roundRect(ctx, tankX, tankY, tankW, tankH, 8);
      ctx.clip();

      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(tankX, tankY, tankW, tankH);

      ctx.beginPath();
      ctx.moveTo(tankX, tankY + tankH);
      for (var wx = 0; wx <= tankW; wx += 4) {
        var wy = liqTop + Math.sin(wavePhase + wx * 0.05) * 3.2;
        ctx.lineTo(tankX + wx, wy);
      }
      ctx.lineTo(tankX + tankW, tankY + tankH);
      ctx.closePath();
      ctx.fillStyle = breached ? 'rgba(239, 83, 80, 0.65)' : 'rgba(41, 98, 255, 0.52)';
      ctx.fill();

      // Surface highlight
      ctx.beginPath();
      for (var wx2 = 0; wx2 <= tankW; wx2 += 4) {
        var wy2 = liqTop + Math.sin(wavePhase + wx2 * 0.05) * 3.2;
        if (wx2 === 0) ctx.moveTo(tankX + wx2, wy2);
        else ctx.lineTo(tankX + wx2, wy2);
      }
      ctx.strokeStyle = breached ? COLORS.up : '#64b5f6';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Tank border
      roundRect(ctx, tankX, tankY, tankW, tankH, 8);
      ctx.strokeStyle = breached ? COLORS.up : COLORS.axis;
      ctx.lineWidth = breached ? 2.2 : 1.4;
      ctx.stroke();

      // 600万 initial line
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = COLORS.gold;
      ctx.beginPath(); ctx.moveTo(tankX - 6, initY); ctx.lineTo(tankX + tankW + 6, initY); ctx.stroke();
      ctx.fillStyle = COLORS.gold;
      ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('600万 初始', tankX + tankW + 8, initY + 4);

      // 500万 red liquidation line
      ctx.strokeStyle = COLORS.up;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(tankX - 8, redY); ctx.lineTo(tankX + tankW + 8, redY); ctx.stroke();
      ctx.fillStyle = COLORS.up;
      ctx.fillText('500万 强平红线', tankX + tankW + 8, redY + 4);
      ctx.restore();

      // Current value centered in tank
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '700 18px ui-monospace, monospace';
      ctx.fillText(tankMargin.toFixed(0) + ' 万', tankX + tankW / 2, clamp(liqTop + 26, tankY + 28, tankY + tankH - 18));
      if (breached) {
        ctx.fillStyle = COLORS.up;
        ctx.font = '700 11.5px "PingFang SC", sans-serif';
        ctx.fillText('⚠ 跌破强平线! 需追保 ' + (500 - tankMargin).toFixed(0) + ' 万', tankX + tankW / 2, h - 18);
      } else {
        ctx.fillStyle = COLORS.down;
        ctx.font = '600 11.5px "PingFang SC", sans-serif';
        ctx.fillText('安全缓冲 +' + (tankMargin - 500).toFixed(0) + ' 万', tankX + tankW / 2, h - 18);
      }

      // Divider
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(splitX, 16); ctx.lineTo(splitX, h - 16); ctx.stroke();

      // --- Right: Put Option Payoff / Price / Tangent Delta / Gamma ---
      var pL = splitX + 46, pR = w - 24, pT = 46, pB = h - 42;
      var pW = pR - pL, pH = pB - pT;
      var minS = 2.50, maxS = 3.40, maxP = 0.55;

      function xS(sv) { return pL + ((sv - minS) / (maxS - minS)) * pW; }
      function yP(pv) { return pB - (pv / maxP) * pH; }

      ctx.fillStyle = COLORS.text;
      ctx.font = '700 12.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('看跌期权价值曲线 P(S) 与 切线斜率 Δ · 凸性 Gamma', pL, 28);

      // Grid
      ctx.strokeStyle = COLORS.grid;
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = 'right';
      for (var pv = 0; pv <= 0.51; pv += 0.1) {
        var yp = yP(pv);
        ctx.beginPath(); ctx.moveTo(pL, yp); ctx.lineTo(pR, yp); ctx.stroke();
        ctx.fillText(pv.toFixed(2), pL - 6, yp + 3);
      }
      ctx.textAlign = 'center';
      [2.50, 2.75, 2.95, 3.15, 3.40].forEach(function (sv) {
        var xs = xS(sv);
        ctx.beginPath(); ctx.moveTo(xs, pT); ctx.lineTo(xs, pB); ctx.stroke();
        ctx.fillText(sv.toFixed(2), xs, pB + 15);
      });

      // Intrinsic payoff max(K-S, 0)
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(139,148,158,0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xS(minS), yP(Math.max(K - minS, 0)));
      ctx.lineTo(xS(K), yP(0));
      ctx.lineTo(xS(maxS), yP(0));
      ctx.stroke();
      ctx.restore();

      // BS Put curve
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var step = 0; step <= 90; step++) {
        var sv2 = minS + (step / 90) * (maxS - minS);
        var res = bsPut(sv2, K, r, sigma, T);
        if (step === 0) ctx.moveTo(xS(sv2), yP(res.price));
        else ctx.lineTo(xS(sv2), yP(res.price));
      }
      ctx.stroke();

      // Current spot point + tangent line
      var cur = bsPut(S, K, r, sigma, T);
      var cx = xS(S), cy = yP(cur.price);
      var dS = 0.16;
      var s1 = clamp(S - dS, minS, maxS), s2 = clamp(S + dS, minS, maxS);
      var p1 = cur.price + cur.delta * (s1 - S);
      var p2 = cur.price + cur.delta * (s2 - S);

      ctx.strokeStyle = COLORS.up;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xS(s1), yP(clamp(p1, 0, maxP)));
      ctx.lineTo(xS(s2), yP(clamp(p2, 0, maxP)));
      ctx.stroke();

      // Glowing dot
      ctx.fillStyle = 'rgba(239,83,80,0.28)';
      ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.up;
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();

      // Live HUD box inside top-right of chart
      var hudW = 176, hudH = 74, hudX = pR - hudW - 6, hudY = pT + 4;
      ctx.fillStyle = 'rgba(19,23,34,0.88)';
      roundRect(ctx, hudX, hudY, hudW, hudH, 6);
      ctx.fill();
      ctx.strokeStyle = COLORS.axis;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.font = '600 11.5px ui-monospace, monospace';
      ctx.fillStyle = COLORS.gold; ctx.fillText('Put 理论价: ' + cur.price.toFixed(4), hudX + 10, hudY + 20);
      ctx.fillStyle = COLORS.up;   ctx.fillText('切线 Δ:     ' + cur.delta.toFixed(3), hudX + 10, hudY + 40);
      ctx.fillStyle = COLORS.blue; ctx.fillText('凸性 Gamma: ' + cur.gamma.toFixed(3), hudX + 10, hudY + 60);

      badgesEl.innerHTML = [
        '<span class="atlas-badge">当前标的 S = ' + S.toFixed(2) + '</span>',
        '<span class="atlas-badge gold">Put 权利金 = ' + cur.price.toFixed(4) + '</span>',
        '<span class="atlas-badge up">Delta (Δ) = ' + cur.delta.toFixed(3) + '</span>',
        '<span class="atlas-badge">Gamma (Γ) 凸性保护 = ' + cur.gamma.toFixed(3) + '</span>'
      ].join('');
    }

    function loop() {
      wavePhase = (wavePhase + 0.08) % (Math.PI * 2);
      S += (targetS - S) * 0.16;
      sigma += (targetSigma - sigma) * 0.16;
      draw();
      requestAnimationFrame(loop);
    }

    sSlider.addEventListener('input', function () {
      targetS = parseFloat(sSlider.value);
      sValEl.textContent = targetS.toFixed(2);
    });
    sigSlider.addEventListener('input', function () {
      var v = parseInt(sigSlider.value, 10);
      targetSigma = v / 100;
      sigValEl.textContent = v + '%';
    });
    el.querySelector('[data-act="crash"]').addEventListener('click', function () {
      targetS = 2.66; targetSigma = 0.44;
      sSlider.value = '2.66'; sValEl.textContent = '2.66';
      sigSlider.value = '44'; sigValEl.textContent = '44%';
    });
    el.querySelector('[data-act="reset"]').addEventListener('click', function () {
      targetS = 2.95; targetSigma = 0.22;
      sSlider.value = '2.95'; sValEl.textContent = '2.95';
      sigSlider.value = '22'; sigValEl.textContent = '22%';
    });

    observeResize(wrap, draw);
    requestAnimationFrame(loop);
  }

  // =========================================================================
  // 4. #w-orderbook-impact : 5-Level Order Book + Square-Root Impact Curve
  // =========================================================================
  function initOrderbookImpact(el) {
    if (!el) return;
    var orderWan = 6000; // 1,000万 .. 20,000万 (2亿元)
    var targetOrderWan = 6000;
    var ADV_WAN = 50000; // 5亿元日均成交
    var SIGMA_DAY = 0.20 / Math.sqrt(252); // 日波动率 ≈ 1.26% (年化20%)
    var ETA = 0.65;

    var bids = [
      { level: '买一 Bid-1', price: 2.949, depthWan: 2500 },
      { level: '买二 Bid-2', price: 2.948, depthWan: 3200 },
      { level: '买三 Bid-3', price: 2.947, depthWan: 3800 },
      { level: '买四 Bid-4', price: 2.946, depthWan: 4200 },
      { level: '买五 Bid-5', price: 2.945, depthWan: 4800 }
    ];

    el.innerHTML = '';
    el.className = 'atlas-w-card';
    el.innerHTML = [
      '<div class="atlas-w-hdr">',
      '  <div class="atlas-w-title"><span>五档盘口扫单 &amp; 平方根市场冲击曲线</span><span class="atlas-w-sub">η·σ·√(Q/ADV) 凹性冲击模型</span></div>',
      '  <div class="atlas-w-ctrls">',
      '    <div class="atlas-slider-wrap"><span>下单规模</span><input class="atlas-slider" type="range" min="1000" max="20000" step="500" value="6000" style="width:130px;"><span class="atlas-val" data-v="q">6,000万</span></div>',
      '    <button class="atlas-btn danger" data-act="sweep">▶ 模拟巨额扫单</button>',
      '    <button class="atlas-btn" data-act="reset">🔄 重置</button>',
      '  </div>',
      '</div>',
      '<div class="atlas-canvas-wrap"><canvas></canvas></div>',
      '<div class="atlas-badges" data-role="badges"></div>'
    ].join('');

    var wrap = el.querySelector('.atlas-canvas-wrap');
    var canvas = el.querySelector('canvas');
    var slider = el.querySelector('.atlas-slider');
    var qValEl = el.querySelector('[data-v="q"]');
    var badgesEl = el.querySelector('[data-role="badges"]');

    function formatWan(w) {
      return w >= 10000 ? (w / 10000).toFixed(2) + '亿' : Math.round(w) + '万';
    }

    function draw() {
      var g = setupHiDPI(canvas, wrap, 350);
      var ctx = g.ctx, w = g.w, h = g.h;
      ctx.fillStyle = COLORS.canvasBg;
      ctx.fillRect(0, 0, w, h);

      var splitX = Math.round(w * 0.45);
      // --- Left: 5-Level Bid Order Book ---
      ctx.fillStyle = COLORS.text;
      ctx.font = '700 12.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('实时买盘五档深度 (总挂单 1.85 亿元)', 18, 28);

      var rem = orderWan;
      var eatenLevels = 0;
      var rowH = 44, startY = 52;
      var barMaxW = Math.max(splitX - 180, 90);

      for (var i = 0; i < bids.length; i++) {
        var b = bids[i];
        var eaten = Math.min(rem, b.depthWan);
        rem = Math.max(0, rem - eaten);
        if (eaten > 0) eatenLevels++;

        var ry = startY + i * (rowH + 8);
        ctx.fillStyle = COLORS.muted;
        ctx.font = '600 11.5px "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(b.level, 18, ry + 18);

        ctx.fillStyle = COLORS.up;
        ctx.font = '700 12px ui-monospace, monospace';
        ctx.fillText(b.price.toFixed(3), 86, ry + 18);

        var bx = 136;
        var fullW = (b.depthWan / 5000) * barMaxW;
        var eatenW = (eaten / 5000) * barMaxW;

        // Remaining depth in green/teal
        ctx.fillStyle = 'rgba(38, 166, 154, 0.28)';
        roundRect(ctx, bx, ry + 4, fullW, 24, 4);
        ctx.fill();

        // Eaten depth in red
        if (eatenW > 0) {
          ctx.fillStyle = eaten >= b.depthWan ? 'rgba(239, 83, 80, 0.85)' : 'rgba(247, 183, 49, 0.78)';
          roundRect(ctx, bx, ry + 4, eatenW, 24, 4);
          ctx.fill();
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = '600 10.5px ui-monospace, monospace';
        ctx.fillText(Math.round(eaten) + ' / ' + b.depthWan + '万', bx + 8, ry + 20);
      }

      if (rem > 0) {
        ctx.fillStyle = COLORS.up;
        ctx.font = '700 12px "PingFang SC", sans-serif';
        ctx.fillText('⚠ 买五已全部击穿! 剩余 ' + Math.round(rem) + '万 陷入流动性真空', 18, h - 18);
      } else {
        ctx.fillStyle = COLORS.gold;
        ctx.font = '600 11.5px "PingFang SC", sans-serif';
        ctx.fillText('当前吃单穿透至: 买' + eatenLevels + '档', 18, h - 18);
      }

      // Divider
      ctx.strokeStyle = COLORS.grid;
      ctx.beginPath(); ctx.moveTo(splitX, 16); ctx.lineTo(splitX, h - 16); ctx.stroke();

      // --- Right: Square-Root Impact Curve ---
      var pL = splitX + 50, pR = w - 24, pT = 48, pB = h - 42;
      var pW = pR - pL, pH = pB - pT;
      var maxPct = 40, maxBps = 95;

      function xPct(pct) { return pL + (pct / maxPct) * pW; }
      function yBps(bps) { return pB - (bps / maxBps) * pH; }

      ctx.fillStyle = COLORS.text;
      ctx.font = '700 12.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('平方根冲击成本曲线 (bps)', pL, 28);

      ctx.strokeStyle = COLORS.grid;
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = 'right';
      [0, 20, 40, 60, 80].forEach(function (bp) {
        var yb = yBps(bp);
        ctx.beginPath(); ctx.moveTo(pL, yb); ctx.lineTo(pR, yb); ctx.stroke();
        ctx.fillText(bp + 'bp', pL - 6, yb + 3);
      });
      ctx.textAlign = 'center';
      [0, 10, 20, 30, 40].forEach(function (pc) {
        var xp = xPct(pc);
        ctx.beginPath(); ctx.moveTo(xp, pT); ctx.lineTo(xp, pB); ctx.stroke();
        ctx.fillText(pc + '%', xp, pB + 15);
      });

      // Clip curve to plot area
      ctx.save();
      ctx.beginPath();
      ctx.rect(pL, pT, pW, pH);
      ctx.clip();

      // Naive linear dashed reference
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(139,148,158,0.45)';
      ctx.beginPath();
      ctx.moveTo(xPct(0), yBps(0));
      ctx.lineTo(xPct(40), yBps(80));
      ctx.stroke();
      ctx.restore();

      // Concave sqrt curve
      ctx.strokeStyle = COLORS.blue;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var s = 0; s <= 80; s++) {
        var advPct = (s / 80) * maxPct;
        var bps = ETA * SIGMA_DAY * Math.sqrt(advPct / 100) * 10000;
        if (s === 0) ctx.moveTo(xPct(advPct), yBps(bps));
        else ctx.lineTo(xPct(advPct), yBps(bps));
      }
      ctx.stroke();
      ctx.restore();

      var curAdvPct = (orderWan / ADV_WAN) * 100;
      var curBps = ETA * SIGMA_DAY * Math.sqrt(curAdvPct / 100) * 10000;
      var mx = xPct(curAdvPct), my = yBps(curBps);

      ctx.fillStyle = 'rgba(247,183,49,0.28)';
      ctx.beginPath(); ctx.arc(mx, my, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();

      var costWan = (orderWan * curBps) / 10000;
      badgesEl.innerHTML = [
        '<span class="atlas-badge">下单规模: ' + formatWan(orderWan) + '</span>',
        '<span class="atlas-badge gold">占日均成交(ADV): ' + curAdvPct.toFixed(1) + '%</span>',
        '<span class="atlas-badge up">预估冲击成本: ' + curBps.toFixed(1) + ' bps (≈ ' + costWan.toFixed(1) + ' 万元)</span>'
      ].join('');
    }

    var rafId = null;
    function anim() {
      var diff = targetOrderWan - orderWan;
      if (Math.abs(diff) > 5) {
        orderWan += diff * 0.18;
        draw();
        rafId = requestAnimationFrame(anim);
      } else {
        orderWan = targetOrderWan;
        draw();
        rafId = null;
      }
    }
    function trigger() { if (!rafId) rafId = requestAnimationFrame(anim); }

    slider.addEventListener('input', function () {
      targetOrderWan = parseFloat(slider.value);
      qValEl.textContent = formatWan(targetOrderWan);
      trigger();
    });
    el.querySelector('[data-act="sweep"]').addEventListener('click', function () {
      targetOrderWan = 20000;
      slider.value = '20000';
      qValEl.textContent = '2.00亿';
      trigger();
    });
    el.querySelector('[data-act="reset"]').addEventListener('click', function () {
      targetOrderWan = 6000;
      slider.value = '6000';
      qValEl.textContent = '6000万';
      trigger();
    });

    observeResize(wrap, draw);
    draw();
  }

  // =========================================================================
  // 5. #w-ewma-ghost : 20-Day Equal-Weight MA Ghost Drop vs Causal EWMA
  // =========================================================================
  function initEwmaGhost(el, ewData) {
    if (!el || !ewData || !ewData.dates) return;
    var dates = ewData.dates;
    var rets = ewData.ret_1d_pct;
    var ma20 = ewData.ma20_ann_pct;
    var ewma = ewData.ewma_ann_pct;
    var crashIdx = ewData.crash_idx || 59;
    var ghostIdx = ewData.ghost_drop_idx || 79;
    var n = dates.length;
    var curIdx = n - 1;
    var playing = false;
    var playTimer = null;
    var hoverIdx = -1;

    el.innerHTML = '';
    el.className = 'atlas-w-card';
    el.innerHTML = [
      '<div class="atlas-w-hdr">',
      '  <div class="atlas-w-title"><span>20日等权 MA 幽灵跌落 vs 因果 EWMA (λ=' + (ewData.lambda || 0.94) + ')</span><span class="atlas-w-sub">2019-11-01 ~ 2020-03-09 · 85个真实交易日</span></div>',
      '  <div class="atlas-w-ctrls">',
      '    <button class="atlas-btn gold" data-act="play">▶ 播放 (85日)</button>',
      '    <button class="atlas-btn danger" data-act="jump">⚡ 跳至幽灵跌落日</button>',
      '    <button class="atlas-btn" data-act="reset">⏮ 重置</button>',
      '    <div class="atlas-slider-wrap"><span>交易日</span><input class="atlas-slider" type="range" min="0" max="' + (n - 1) + '" value="' + curIdx + '" style="width:120px;"><span class="atlas-val" data-role="dt">' + dates[curIdx] + '</span></div>',
      '  </div>',
      '</div>',
      '<div class="atlas-canvas-wrap"><canvas></canvas></div>',
      '<div class="atlas-badges" data-role="badges"></div>'
    ].join('');

    var wrap = el.querySelector('.atlas-canvas-wrap');
    var canvas = el.querySelector('canvas');
    var slider = el.querySelector('.atlas-slider');
    var dtLabel = el.querySelector('[data-role="dt"]');
    var playBtn = el.querySelector('[data-act="play"]');
    var badgesEl = el.querySelector('[data-role="badges"]');

    var padL = 52, padR = 24, padT = 32, padB = 30;

    function draw() {
      var g = setupHiDPI(canvas, wrap, 380);
      var ctx = g.ctx, w = g.w, h = g.h;
      ctx.fillStyle = COLORS.canvasBg;
      ctx.fillRect(0, 0, w, h);

      var plotW = w - padL - padR;
      var topH = Math.round((h - padT - padB) * 0.65);
      var botTop = padT + topH + 22;
      var botH = h - padB - botTop;
      var maxVol = 45;

      function xOf(i) { return padL + (i / (n - 1)) * plotW; }
      function yVol(v) { return padT + (1 - v / maxVol) * topH; }
      function yRet(r) { return botTop + botH * 0.5 - (r / 10) * (botH * 0.48); }

      // Grid
      ctx.strokeStyle = COLORS.grid;
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = 'right';
      [0, 10, 20, 30, 40].forEach(function (v) {
        var yy = yVol(v);
        ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
        ctx.fillText(v + '%', padL - 6, yy + 3);
      });

      // 20-day sliding window highlight on bottom return strip
      var winStart = Math.max(0, curIdx - 19);
      var wx1 = xOf(winStart) - 2, wx2 = xOf(curIdx) + 2;
      ctx.fillStyle = 'rgba(247, 183, 49, 0.10)';
      ctx.fillRect(wx1, botTop, wx2 - wx1, botH);
      ctx.strokeStyle = 'rgba(247, 183, 49, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx1, botTop, wx2 - wx1, botH);

      // Crash & Ghost markers
      var crashX = xOf(crashIdx), ghostX = xOf(ghostIdx);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(239,83,80,0.45)';
      ctx.beginPath(); ctx.moveTo(crashX, padT); ctx.lineTo(crashX, h - padB); ctx.stroke();
      ctx.strokeStyle = 'rgba(247,183,49,0.55)';
      ctx.beginPath(); ctx.moveTo(ghostX, padT); ctx.lineTo(ghostX, h - padB); ctx.stroke();
      ctx.restore();

      ctx.font = '600 10.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.up;
      ctx.fillText('冲击日 ' + dates[crashIdx], crashX, padT - 10);
      ctx.fillStyle = COLORS.gold;
      ctx.fillText('幽灵跌落 ' + dates[ghostIdx], ghostX, padT - 10);

      // Ghost curves (faint full)
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(247,183,49,0.20)';
      ctx.beginPath();
      for (var i0 = 0; i0 < n; i0++) {
        if (i0 === 0) ctx.moveTo(xOf(i0), yVol(ma20[i0]));
        else ctx.lineTo(xOf(i0), yVol(ma20[i0]));
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(41,98,255,0.20)';
      ctx.beginPath();
      for (var i1 = 0; i1 < n; i1++) {
        if (i1 === 0) ctx.moveTo(xOf(i1), yVol(ewma[i1]));
        else ctx.lineTo(xOf(i1), yVol(ewma[i1]));
      }
      ctx.stroke();

      // Active lines up to curIdx
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.gold;
      ctx.beginPath();
      for (var j = 0; j <= curIdx; j++) {
        if (j === 0) ctx.moveTo(xOf(j), yVol(ma20[j]));
        else ctx.lineTo(xOf(j), yVol(ma20[j]));
      }
      ctx.stroke();

      ctx.strokeStyle = COLORS.blue;
      ctx.beginPath();
      for (var k = 0; k <= curIdx; k++) {
        if (k === 0) ctx.moveTo(xOf(k), yVol(ewma[k]));
        else ctx.lineTo(xOf(k), yVol(ewma[k]));
      }
      ctx.stroke();

      // Ghost drop callout when curIdx >= ghostIdx
      if (curIdx >= ghostIdx) {
        var yBefore = yVol(ma20[ghostIdx - 1]);
        var yAfter = yVol(ma20[ghostIdx]);
        ctx.fillStyle = COLORS.up;
        ctx.beginPath(); ctx.arc(ghostX, yAfter, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(19,23,34,0.92)';
        roundRect(ctx, ghostX - 178, (yBefore + yAfter) / 2 - 14, 170, 26, 5);
        ctx.fill();
        ctx.strokeStyle = COLORS.up;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = COLORS.up;
        ctx.textAlign = 'left';
        ctx.font = '700 11px "PingFang SC", sans-serif';
        ctx.fillText('假崖跌落 ' + ma20[ghostIdx - 1].toFixed(2) + '% → ' + ma20[ghostIdx].toFixed(2) + '%', ghostX - 171, (yBefore + yAfter) / 2 + 3);
      }

      // Bottom daily return bars
      var zeroY = yRet(0);
      ctx.strokeStyle = COLORS.axis;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, zeroY); ctx.lineTo(w - padR, zeroY); ctx.stroke();

      var barW = Math.max(plotW / n - 1.5, 2);
      for (var b = 0; b <= curIdx; b++) {
        var bx = xOf(b) - barW / 2;
        var by = yRet(rets[b]);
        ctx.fillStyle = rets[b] >= 0 ? COLORS.up : COLORS.down;
        if (b === crashIdx) ctx.fillStyle = '#ff1744';
        ctx.fillRect(bx, Math.min(by, zeroY), barW, Math.max(Math.abs(by - zeroY), 1.5));
      }

      // Legend
      ctx.textAlign = 'left';
      ctx.font = '600 11.5px "PingFang SC", sans-serif';
      ctx.fillStyle = COLORS.gold; ctx.fillRect(padL + 8, padT + 6, 12, 3);
      ctx.fillStyle = COLORS.text; ctx.fillText('20日等权 MA', padL + 26, padT + 11);
      ctx.fillStyle = COLORS.blue; ctx.fillRect(padL + 118, padT + 6, 12, 3);
      ctx.fillStyle = COLORS.text; ctx.fillText('因果 EWMA (λ=0.94)', padL + 136, padT + 11);

      // X dates (non-overlapping alignment; ghostIdx date is already shown at top)
      ctx.fillStyle = COLORS.muted;
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(dates[0], padL, h - 8);
      ctx.textAlign = 'center';
      ctx.fillText(dates[crashIdx], xOf(crashIdx), h - 8);
      ctx.textAlign = 'right';
      ctx.fillText(dates[n - 1], w - padR, h - 8);

      if (hoverIdx >= 0 && hoverIdx < n) {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath(); ctx.moveTo(xOf(hoverIdx), padT); ctx.lineTo(xOf(hoverIdx), h - padB); ctx.stroke();
      }

      badgesEl.innerHTML = [
        '<span class="atlas-badge">当前: ' + dates[curIdx] + '</span>',
        '<span class="atlas-badge gold">20日等权 MA: ' + ma20[curIdx].toFixed(2) + '%</span>',
        '<span class="atlas-badge">因果 EWMA: ' + ewma[curIdx].toFixed(2) + '%</span>',
        (curIdx >= ghostIdx
          ? '<span class="atlas-badge up">第21天冲击出窗 → 等权MA骤降 ' + ma20[ghostIdx - 1].toFixed(2) + '%→' + ma20[ghostIdx].toFixed(2) + '%</span>'
          : '<span class="atlas-badge">20日滑动窗口: [' + dates[winStart] + ' .. ' + dates[curIdx] + ']</span>')
      ].join('');
    }

    function setIdx(v) {
      curIdx = clamp(v, 0, n - 1);
      slider.value = curIdx;
      dtLabel.textContent = dates[curIdx];
      draw();
    }

    function togglePlay() {
      playing = !playing;
      playBtn.textContent = playing ? '⏸ 暂停' : '▶ 播放 (85日)';
      playBtn.classList.toggle('active', playing);
      if (playing) {
        if (curIdx >= n - 1) setIdx(0);
        playTimer = setInterval(function () {
          if (curIdx >= n - 1) { togglePlay(); return; }
          setIdx(curIdx + 1);
        }, 85);
      } else if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
      }
    }

    slider.addEventListener('input', function () { setIdx(parseInt(slider.value, 10)); });
    playBtn.addEventListener('click', togglePlay);
    el.querySelector('[data-act="jump"]').addEventListener('click', function () {
      if (playing) togglePlay();
      setIdx(ghostIdx);
    });
    el.querySelector('[data-act="reset"]').addEventListener('click', function () {
      if (playing) togglePlay();
      setIdx(0);
    });

    canvas.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var plotW = rect.width - padL - padR;
      var idx = Math.round(((mx - padL) / plotW) * (n - 1));
      if (idx >= 0 && idx < n) {
        hoverIdx = idx;
        var sign = rets[idx] >= 0 ? '+' : '';
        showTooltip(e,
          '<div style="font-weight:700;color:#f7b731;">' + dates[idx] + '</div>' +
          '<div>当日涨跌: <b>' + sign + rets[idx].toFixed(2) + '%</b></div>' +
          '<div>20日等权 MA: <b style="color:#f7b731;">' + ma20[idx].toFixed(2) + '%</b></div>' +
          '<div>因果 EWMA: <b style="color:#2962ff;">' + ewma[idx].toFixed(2) + '%</b></div>'
        );
        draw();
      }
    });
    canvas.addEventListener('mouseleave', function () { hoverIdx = -1; hideTooltip(); draw(); });

    observeResize(wrap, draw);
    draw();
  }

  // =========================================================================
  // Public Entrypoint
  // =========================================================================
  global.initWidgetsCh0Ch2a = function (data) {
    injectStyles();
    var d = data || global.ATLAS_DATA || {};
    initEtfTreemap(document.getElementById('w-etf-treemap'), d.etf_constituents);
    initExdivTr(document.getElementById('w-exdiv-tr'), d.exdiv_real);
    initMtmPutLab(document.getElementById('w-mtm-put-lab'));
    initOrderbookImpact(document.getElementById('w-orderbook-impact'));
    initEwmaGhost(document.getElementById('w-ewma-ghost'), d.ewma_real);
  };
})(typeof window !== 'undefined' ? window : this);
