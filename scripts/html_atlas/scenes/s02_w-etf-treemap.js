/**
 * Scene 02 Studio (#w-etf-treemap) — 两只篮子的成分
 * Side-by-Side Calm Sector-Grouped Dual Treemaps (510880 vs 510050, 2018..2026)
 * + Smart Multi-Mode Stock Name Fitting + Hover Tooltip + Bottom Stacked Sector Bar.
 *
 * Registers: window.SCENE_STUDIO['w-etf-treemap']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(15,23,42,0.78)',
    border: 'rgba(148,163,184,0.18)',
    text: '#e2e8f0',
    muted: '#94a3b8',
    dim: '#64748b',
    spot: '#f7b731',
    fut: '#38bdf8',
    up: '#ef5350',
    down: '#26a69a'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SECTORS = [
    { key: 'bank',  label: '银行金融',   short: '银行', color: '#f7b731', rgb: '247,183,49',  col: 0 },
    { key: 'coal',  label: '煤炭能源',   short: '煤炭', color: '#22d3ee', rgb: '34,211,238',  col: 0 },
    { key: 'trans', label: '交运公用',   short: '交运', color: '#60a5fa', rgb: '96,165,250',  col: 0 },
    { key: 'mach',  label: '机械建筑',   short: '制造', color: '#c084fc', rgb: '192,132,252', col: 1 },
    { key: 'cons',  label: '消费医药',   short: '消费', color: '#34d399', rgb: '52,211,153',  col: 1 },
    { key: 'tech',  label: '科技半导体', short: '科技', color: '#fb7185', rgb: '251,113,133', col: 1 }
  ];

  var SHORT_NAME_MAP = {
    '农业银行': '农行', '建设银行': '建行', '工商银行': '工行', '中国银行': '中行',
    '交通银行': '交行', '招商银行': '招行', '兴业银行': '兴业', '邮储银行': '邮储',
    '浦发银行': '浦发', '中信银行': '中信', '光大银行': '光大', '民生银行': '民生',
    '华夏银行': '华夏', '平安银行': '平安', '北京银行': '京行', '上海银行': '沪行',
    '江苏银行': '苏行', '南京银行': '宁行', '宁波银行': '甬行', '成都银行': '成行',
    '杭州银行': '杭行', '中国神华': '神华', '陕西煤业': '陕煤', '兖矿能源': '兖矿',
    '大秦铁路': '大秦', '上港集团': '上港', '长江电力': '长电', '海螺水泥': '海螺',
    '中国平安': '平安', '贵州茅台': '茅台', '五粮液': '五粮', '海尔智家': '海尔',
    '伊利股份': '伊利', '恒瑞医药': '恒瑞', '中芯国际': '中芯', '海光信息': '海光',
    '中远海控': '海控', '紫金矿业': '紫金', '中国石油': '中油', '中国石化': '石化',
    '中国建筑': '中建', '中国交建': '中交', '中国铁建': '铁建', '中国中铁': '中铁',
    '中国电建': '电建', '中国核电': '核电', '华能国际': '华能', '国电电力': '国电',
    '北方稀土': '稀土', '山西汾酒': '汾酒', '药明康德': '药明', '片仔癀': '片仔'
  };

  function shortenStockName(name) {
    if (!name) return '';
    if (SHORT_NAME_MAP[name]) return SHORT_NAME_MAP[name];
    var s = String(name)
      .replace(/^(中国|中华)/, '')
      .replace(/(股份|控股|集团|有限|银行|能源|电力|科技|医药|生物)$/, '');
    if (s.length >= 2) return s.slice(0, 2);
    return String(name).slice(0, 2);
  }

  function mapSectorKey(etfCode, rawSector) {
    if (etfCode === '510880') {
      if (rawSector === '银行' || rawSector === '非银金融') return 'bank';
      if (rawSector === '煤炭' || rawSector === '石油石化') return 'coal';
      if (rawSector === '交运航运' || rawSector === '公用事业' || rawSector === '建筑地产') return 'trans';
      if (rawSector === '机械制造' || rawSector === '化工建材') return 'mach';
      if (rawSector === '消费医药') return 'cons';
      return 'tech';
    }
    if (rawSector === '银行' || rawSector === '非银金融') return 'bank';
    if (rawSector === '能源石化' || rawSector === '煤炭' || rawSector === '石油石化') return 'coal';
    if (rawSector === '公用事业' || rawSector === '交运航运') return 'trans';
    if (rawSector === '工业制造' || rawSector === '有色资源' || rawSector === '机械制造' || rawSector === '建筑地产') return 'mach';
    if (rawSector === '食品消费' || rawSector === '医药生物' || rawSector === '消费医药') return 'cons';
    return 'tech';
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function drawText(ctx, txt, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.82)';
      ctx.shadowBlur = 2.5;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 1;
    }
    ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function drawRoundRect(ctx, x, y, w, h, r, fill, stroke) {
    var rad = Math.min(r || 4, w * 0.5, h * 0.5);
    if (w <= 0 || h <= 0) return;
    ctx.save();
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
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function squarifyStocks(items, x, y, w, h) {
    if (!items || !items.length || w <= 0 || h <= 0) return [];
    var sorted = items.slice().sort(function (a, b) {
      if (b.weight !== a.weight) return b.weight - a.weight;
      return a.ticker < b.ticker ? -1 : 1;
    });
    var totalW = 0;
    for (var i = 0; i < sorted.length; i++) totalW += Math.max(sorted[i].weight, 0.01);
    var totalArea = w * h;
    var nodes = [];
    for (var j = 0; j < sorted.length; j++) {
      nodes.push({
        item: sorted[j],
        rank: j,
        area: (Math.max(sorted[j].weight, 0.01) / totalW) * totalArea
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
      var s2 = sum * sum, l2 = side * side;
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
          rects.push({ item: row[k2].item, rank: row[k2].rank, x: rx, y: cy, w: colW, h: ch });
          cy += ch;
        }
        return { x: rx + colW, y: ry, w: rw - colW, h: rh };
      } else {
        var rowH = rw > 0 ? sum / rw : 0;
        var cx = rx;
        for (var k3 = 0; k3 < row.length; k3++) {
          var cw = rowH > 0 ? row[k3].area / rowH : 0;
          rects.push({ item: row[k3].item, rank: row[k3].rank, x: cx, y: ry, w: cw, h: rowH });
          cx += cw;
        }
        return { x: rx, y: ry + rowH, w: rw, h: rh - rowH };
      }
    }

    var rx = x, ry = y, rw = w, rh = h, row = [];
    for (var idx = 0; idx < nodes.length; idx++) {
      var cand = nodes[idx];
      var side = Math.min(rw, rh);
      if (!row.length) {
        row.push(cand);
      } else if (worstRatio(row.concat([cand]), side) <= worstRatio(row, side)) {
        row.push(cand);
      } else {
        var rem = layoutRow(row, rx, ry, rw, rh);
        rx = rem.x; ry = rem.y; rw = rem.w; rh = rem.h;
        row = [cand];
      }
    }
    if (row.length) layoutRow(row, rx, ry, rw, rh);
    return rects;
  }

  /**
   * Clean heavyweight stock labeler: ONLY labels Top 2-3 stocks per sector,
   * strictly enforcing >= 10px font with generous padding. Smaller cells stay
   * clean unlabeled color mosaic tiles (still inspectable on hover).
   */
  function fitStockLabel(ctx, tr, maxSectorLabels) {
    if (tr.rank >= maxSectorLabels) return false;
    var fullName = String(tr.item.name || '').slice(0, 4);
    if (!fullName || tr.w < 30 || tr.h < 18) return false;

    var cx = tr.x + tr.w * 0.5;
    var cy = tr.y + tr.h * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.rect(tr.x + 2, tr.y + 2, Math.max(0, tr.w - 4), Math.max(0, tr.h - 4));
    ctx.clip();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.82)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 1;

    // Pass 1: Full name at >= 10px with clean padding (>= 8px horiz, >= 8px vert)
    var sizes = [11.5, 10.5, 10];
    for (var i = 0; i < sizes.length; i++) {
      var sz = sizes[i];
      if (tr.h < sz + 8) continue;
      ctx.font = '700 ' + sz + 'px ' + SANS;
      if (ctx.measureText(fullName).width <= tr.w - 8) {
        var showPct = (tr.h >= 34 && tr.w >= 44);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(fullName, cx, showPct ? cy - 6 : cy);
        if (showPct) {
          var pctSz = sz >= 11 ? 10 : 9.5;
          ctx.font = '600 ' + pctSz + 'px ' + MONO;
          ctx.fillStyle = 'rgba(226,232,240,0.88)';
          ctx.fillText(tr.item.weight.toFixed(1) + '%', cx, cy + 7.5);
        }
        ctx.restore();
        return true;
      }
    }

    // Pass 2: Crisp 2-char short name at 10px ONLY if comfortably padded
    var short2 = shortenStockName(fullName);
    if (short2 && tr.h >= 20) {
      ctx.font = '700 10px ' + SANS;
      if (ctx.measureText(short2).width <= tr.w - 10) {
        var showPct2 = (tr.h >= 34 && tr.w >= 40);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(short2, cx, showPct2 ? cy - 6 : cy);
        if (showPct2) {
          ctx.font = '600 9.5px ' + MONO;
          ctx.fillStyle = 'rgba(226,232,240,0.86)';
          ctx.fillText(tr.item.weight.toFixed(1) + '%', cx, cy + 7.5);
        }
        ctx.restore();
        return true;
      }
    }

    ctx.restore();
    return false;
  }

  function injectCtrlStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('s02-ctrl-style')) return;
    var st = document.createElement('style');
    st.id = 's02-ctrl-style';
    st.textContent = [
      '.s02-ctrl-bar{display:flex;align-items:center;gap:10px;padding:6px 14px 4px;font-size:12px;color:#94a3b8;background:rgba(15,23,42,0.55);border-top:1px solid rgba(148,163,184,0.12);}',
      '.s02-ctrl-bar input[type=range]{flex:1;max-width:260px;accent-color:#f7b731;cursor:pointer;}',
      '.s02-ctrl-yr{font-family:ui-monospace,Consolas,monospace;font-weight:700;font-size:13px;color:#f7b731;min-width:42px;}',
      '.s02-ctrl-hint{font-size:11px;color:#64748b;margin-left:auto;}'
    ].join('');
    document.head.appendChild(st);
  }

  function buildEtfModel(etfData, etfCode, years) {
    var snaps = {};
    for (var i = 0; i < years.length; i++) {
      var yr = years[i];
      var rawSnap = (etfData[etfCode] && etfData[etfCode].snapshots && etfData[etfCode].snapshots[yr]) || {};
      var list = rawSnap.constituents || [];
      var bySector = { bank: [], coal: [], trans: [], mach: [], cons: [], tech: [] };
      var sums = { bank: 0, coal: 0, trans: 0, mach: 0, cons: 0, tech: 0 };
      var total = 0;

      for (var j = 0; j < list.length; j++) {
        var it = list[j];
        var sk = mapSectorKey(etfCode, it.sector);
        var wt = Math.max(0, Number(it.weight_pct) || 0);
        bySector[sk].push({
          ticker: it.ticker || '',
          name: it.name || '',
          weight: wt,
          ret: Number(it.ret_pct) || 0
        });
        sums[sk] += wt;
        total += wt;
      }

      var norm = {};
      if (total > 0) {
        for (var s = 0; s < SECTORS.length; s++) {
          var key = SECTORS[s].key;
          norm[key] = (sums[key] / total) * 100;
        }
      } else {
        norm = { bank: 35, coal: 15, trans: 20, mach: 15, cons: 10, tech: 5 };
      }

      snaps[yr] = { bySector: bySector, pct: norm };
    }
    return snaps;
  }

  root.SCENE_STUDIO['w-etf-treemap'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var etfData = (data && data.etf_constituents) ? data.etf_constituents : {};
    var years = (etfData['510880'] && Array.isArray(etfData['510880'].years) && etfData['510880'].years.length)
      ? etfData['510880'].years
      : ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];

    var model880 = buildEtfModel(etfData, '510880', years);
    var model050 = buildEtfModel(etfData, '510050', years);

    injectCtrlStyles();

    var sliderEl = null;
    var yrValEl = null;
    var nYears = years.length;
    var P_START = 0.06;
    var P_END = 0.88;

    var mousePos = null;
    var drawnTiles = [];

    function pToYrFloat(p) {
      if (nYears <= 1) return 0;
      var u = easeInOutCubic(clamp01((p - P_START) / (P_END - P_START)));
      return u * (nYears - 1);
    }

    function yrIdxToP(idx) {
      if (nYears <= 1) return 0;
      if (idx <= 0) return 0.0;
      if (idx >= nYears - 1) return 0.92;
      return P_START + (idx / (nYears - 1)) * (P_END - P_START);
    }

    function getInterpolatedPct(model, yrFloat) {
      var i0 = Math.floor(yrFloat);
      var i1 = Math.min(i0 + 1, nYears - 1);
      var frac = yrFloat - i0;
      var p0 = model[years[i0]].pct;
      var p1 = model[years[i1]].pct;
      var out = {};
      var sum = 0;
      for (var s = 0; s < SECTORS.length; s++) {
        var k = SECTORS[s].key;
        out[k] = lerp(p0[k], p1[k], frac);
        sum += out[k];
      }
      if (sum > 0) {
        for (var s2 = 0; s2 < SECTORS.length; s2++) {
          var k2 = SECTORS[s2].key;
          out[k2] = (out[k2] / sum) * 100;
        }
      }
      return out;
    }

    function drawCalmTreemap(ctx, x, y, w, h, model, pct, yrSnapKey, titleLeft, statRight, accentColor) {
      drawText(ctx, titleLeft, x, y - 10, { size: 11.5, weight: '700', color: accentColor, align: 'left' });
      drawText(ctx, statRight, x + w, y - 10, { size: 11, weight: '700', color: C.text, align: 'right', mono: true });

      drawRoundRect(ctx, x - 1, y - 1, w + 2, h + 2, 5, '#070b14', C.border);

      var col0Pct = pct.bank + pct.coal + pct.trans;
      var col1Pct = pct.mach + pct.cons + pct.tech;
      var tot = col0Pct + col1Pct || 100;

      var col0W = (col0Pct / tot) * w;
      var col1W = w - col0W;

      var colRects = [
        { x: x, y: y, w: col0W, h: h, sum: col0Pct, keys: ['bank', 'coal', 'trans'] },
        { x: x + col0W, y: y, w: col1W, h: h, sum: col1Pct, keys: ['mach', 'cons', 'tech'] }
      ];

      var snap = model[yrSnapKey];
      var labeledCount = 0;
      var totalCount = 0;

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      for (var c = 0; c < colRects.length; c++) {
        var col = colRects[c];
        if (col.w <= 0.5 || col.sum <= 0.001) continue;
        var curY = col.y;
        for (var r = 0; r < col.keys.length; r++) {
          var sk = col.keys[r];
          var secPct = pct[sk];
          if (secPct <= 0.01) continue;
          var sh = (r === col.keys.length - 1)
            ? (col.y + col.h - curY)
            : (secPct / col.sum) * col.h;
          if (sh <= 0.5) continue;

          var meta = null;
          for (var m = 0; m < SECTORS.length; m++) {
            if (SECTORS[m].key === sk) { meta = SECTORS[m]; break; }
          }

          var hasHeader = (col.w >= 40 && sh >= 24);
          var headerH = hasHeader ? 16 : 0;

          if (hasHeader) {
            ctx.fillStyle = 'rgba(' + meta.rgb + ',0.24)';
            ctx.fillRect(col.x, curY, col.w, headerH);
            ctx.strokeStyle = 'rgba(' + meta.rgb + ',0.35)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(col.x, curY + headerH);
            ctx.lineTo(col.x + col.w, curY + headerH);
            ctx.stroke();
          }

          var stocks = snap.bySector[sk] || [];
          var tileRects = squarifyStocks(stocks, col.x, curY + headerH, col.w, Math.max(0, sh - headerH));
          var maxSectorLabels = secPct >= 14 ? 3 : 2;

          for (var ti = 0; ti < tileRects.length; ti++) {
            var tr = tileRects[ti];
            totalCount++;
            var isHeavyweight = tr.rank < maxSectorLabels;
            // Cohesive sector mass with subtle mosaic luminance variation
            var mosaicJitter = ((ti % 3) - 1) * 0.025;
            var alpha = isHeavyweight
              ? clamp01(0.32 + Math.min(tr.item.weight / 8, 1) * 0.22)
              : clamp01(0.18 + Math.min(tr.item.weight / 8, 1) * 0.18 + mosaicJitter);
            ctx.fillStyle = 'rgba(' + meta.rgb + ',' + alpha.toFixed(3) + ')';
            ctx.fillRect(tr.x, tr.y, tr.w, tr.h);

            // Whisper-soft mosaic inner hairline (eliminates harsh dark grid clutter)
            if (tr.w >= 6 && tr.h >= 6) {
              ctx.strokeStyle = 'rgba(11,15,25,0.22)';
              ctx.lineWidth = 0.6;
              ctx.strokeRect(tr.x + 0.3, tr.y + 0.3, Math.max(0, tr.w - 0.6), Math.max(0, tr.h - 0.6));
            }

            if (fitStockLabel(ctx, tr, maxSectorLabels)) {
              labeledCount++;
            }

            drawnTiles.push({
              x: tr.x, y: tr.y, w: tr.w, h: tr.h,
              ticker: tr.item.ticker,
              name: tr.item.name,
              weight: tr.item.weight,
              ret: tr.item.ret,
              sectorLabel: meta.label,
              color: meta.color
            });
          }

          ctx.strokeStyle = 'rgba(' + meta.rgb + ',0.72)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(col.x + 0.7, curY + 0.7, Math.max(0, col.w - 1.4), Math.max(0, sh - 1.4));

          if (hasHeader) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(col.x + 1, curY, Math.max(0, col.w - 2), headerH);
            ctx.clip();
            var badgeTxt = col.w >= 68
              ? (meta.short + ' ' + secPct.toFixed(1) + '%')
              : (meta.short + ' ' + Math.round(secPct) + '%');
            drawText(ctx, badgeTxt, col.x + 4, curY + headerH * 0.5, {
              size: col.w >= 68 ? 10 : 9.5,
              weight: '700',
              color: meta.color,
              align: 'left'
            });
            ctx.restore();
          }

          curY += sh;
        }
      }

      // Smooth physical column-split breathing divider
      ctx.save();
      ctx.strokeStyle = 'rgba(248,250,252,0.68)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + col0W, y);
      ctx.lineTo(x + col0W, y + h);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
      return { labeled: labeledCount, total: totalCount };
    }

    function drawStackedSectorBar(ctx, x, y, w, h, pct880, pct050, curYr) {
      drawRoundRect(ctx, x, y, w, h, 7, C.panel, C.border);

      var padL = 90;
      var padR = 14;
      var barW = Math.max(120, w - padL - padR);
      var barH = 20;

      drawText(ctx, '行业占比对比 · ' + curYr, x + 12, y + 13, {
        size: 10.5,
        weight: '700',
        color: C.muted,
        align: 'left'
      });

      var ticks = [0, 25, 50, 75, 100];
      for (var ti = 0; ti < ticks.length; ti++) {
        var tx = x + padL + (ticks[ti] / 100) * barW;
        drawText(ctx, ticks[ti] + '%', tx, y + 13, {
          size: 9,
          weight: '500',
          color: C.dim,
          align: ti === 0 ? 'left' : (ti === ticks.length - 1 ? 'right' : 'center'),
          mono: true
        });
      }

      var rows = [
        { label: '510880 红利', pct: pct880, ry: y + 24, color: C.spot },
        { label: '510050 50',   pct: pct050, ry: y + 50, color: C.fut }
      ];

      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        drawText(ctx, row.label, x + 12, row.ry + barH * 0.5, {
          size: 10.5,
          weight: '700',
          color: row.color,
          align: 'left',
          mono: true
        });

        var bx = x + padL;
        drawRoundRect(ctx, bx, row.ry, barW, barH, 4, 'rgba(11,15,25,0.85)', 'rgba(148,163,184,0.16)');

        ctx.save();
        ctx.beginPath();
        ctx.rect(bx, row.ry, barW, barH);
        ctx.clip();

        var cx = bx;
        for (var s = 0; s < SECTORS.length; s++) {
          var meta = SECTORS[s];
          var val = row.pct[meta.key] || 0;
          if (val <= 0.05) continue;
          var segW = (s === SECTORS.length - 1) ? (bx + barW - cx) : (val / 100) * barW;
          if (segW <= 0.5) continue;

          ctx.fillStyle = 'rgba(' + meta.rgb + ',0.78)';
          ctx.fillRect(cx, row.ry, segW, barH);

          ctx.strokeStyle = C.bg;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx + segW, row.ry);
          ctx.lineTo(cx + segW, row.ry + barH);
          ctx.stroke();

          if (segW >= 32) {
            drawText(ctx, val.toFixed(0) + '%', cx + segW * 0.5, row.ry + barH * 0.5, {
              size: 9.5,
              weight: '700',
              color: '#0b0f19',
              align: 'center',
              mono: true
            });
          }
          cx += segW;
        }
        ctx.restore();
      }
    }

    function drawHoverTooltip(ctx, w, h) {
      if (!mousePos) return;
      var hit = null;
      for (var i = drawnTiles.length - 1; i >= 0; i--) {
        var t = drawnTiles[i];
        if (mousePos.x >= t.x && mousePos.x <= t.x + t.w && mousePos.y >= t.y && mousePos.y <= t.y + t.h) {
          hit = t;
          break;
        }
      }
      if (!hit) return;

      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(hit.x + 0.9, hit.y + 0.9, Math.max(0, hit.w - 1.8), Math.max(0, hit.h - 1.8));

      var retSign = hit.ret >= 0 ? '+' : '';
      var tipTxt = hit.name + ' (' + hit.ticker + ') · 权重 ' + hit.weight.toFixed(2) + '% · 日涨跌 ' + retSign + hit.ret.toFixed(2) + '%';
      ctx.font = '600 11px ' + SANS;
      var tw = ctx.measureText(tipTxt).width + 20;
      var th = 26;
      var tx = Math.min(Math.max(8, mousePos.x + 10), w - tw - 8);
      var ty = (mousePos.y - th - 10 >= 8) ? (mousePos.y - th - 10) : (mousePos.y + 14);
      ty = Math.min(ty, h - th - 8);

      drawRoundRect(ctx, tx, ty, tw, th, 5, 'rgba(11,15,25,0.95)', hit.color);
      drawText(ctx, tipTxt, tx + 10, ty + th * 0.5, {
        size: 11,
        weight: '600',
        color: '#f8fafc',
        align: 'left'
      });
      ctx.restore();
    }

    var SUBTITLES = [
      { p0: 0.000, p1: 0.240, text: '刚才说到用上证50期货和 $510050$ 期权来对冲 $510880$，但这里有个大前提：现货和衍生品标的并不是同一只篮子，我们属于交叉对冲。' },
      { p0: 0.240, p1: 0.420, text: '先看 $2018$ 到 $2020$ 年初：左边 $510880$ 几乎全是银行、交运和建筑，传统红利接近八成；右边 $510050$ 虽有近半银行，但消费医药已经占了超过两成。' },
      { p0: 0.420, p1: 0.580, text: '时间推到 $2021$ 至 $2024$ 年，两只篮子越走越远：$510880$ 的煤炭与能源权重一路膨胀到两成多，而 $510050$ 则不断纳入科技与半导体龙头。' },
      { p0: 0.580, p1: 0.780, text: '定格在 $2026$ 年：$510880$ 里传统高息板块高达 $87.9\\%$、科技权重为 $0\\%$；反观 $510050$，科技加消费已达 $41.1\\%$，两只各五十只成分股里真正重合的只有 $13$ 只。' },
      { p0: 0.780, p1: 1.010, text: '成分不同步、行业在漂移，意味着两只指数不可能完全同涨同跌——这种不完全相关性就会带来实打实的基差风险，后续建模必须把跨品种风险正面算进去。' }
    ];

    return root.createStudioStage(el, {
      height: 480,
      duration: 10.0,
      subtitles: SUBTITLES,
      buildControls: function (stage, st, renderNow) {
        var bar = document.createElement('div');
        bar.className = 's02-ctrl-bar';

        var lbl = document.createElement('span');
        lbl.textContent = '成分年份';
        lbl.style.fontWeight = '600';

        sliderEl = document.createElement('input');
        sliderEl.type = 'range';
        sliderEl.min = '0';
        sliderEl.max = String(nYears - 1);
        sliderEl.step = '1';
        sliderEl.value = '0';
        sliderEl.setAttribute('aria-label', '年份');

        yrValEl = document.createElement('span');
        yrValEl.className = 's02-ctrl-yr';
        yrValEl.textContent = years[0];

        var hint = document.createElement('span');
        hint.className = 's02-ctrl-hint';
        hint.textContent = '拖动年份或悬停个股查看详情';

        bar.appendChild(lbl);
        bar.appendChild(sliderEl);
        bar.appendChild(yrValEl);
        bar.appendChild(hint);
        stage.appendChild(bar);

        sliderEl.addEventListener('input', function () {
          var idx = parseInt(sliderEl.value, 10) || 0;
          st.paused = true;
          st.t = st.duration * yrIdxToP(idx);
          yrValEl.textContent = years[idx];
          renderNow();
        });

        if (st.canvas && typeof st.canvas.addEventListener === 'function') {
          st.canvas.addEventListener('mousemove', function (ev) {
            var rect = st.canvas.getBoundingClientRect ? st.canvas.getBoundingClientRect() : null;
            if (!rect || !rect.width) return;
            mousePos = {
              x: (ev.clientX - rect.left) * (st.width / rect.width),
              y: (ev.clientY - rect.top) * (st.height / rect.height)
            };
            renderNow();
          });
          st.canvas.addEventListener('mouseleave', function () {
            mousePos = null;
            renderNow();
          });
        }
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);
        drawnTiles = [];

        var yrFloat = pToYrFloat(p);
        var yrIdx = Math.round(yrFloat);
        var curYr = years[yrIdx];

        if (sliderEl && document.activeElement !== sliderEl) {
          sliderEl.value = String(yrIdx);
        }
        if (yrValEl) {
          yrValEl.textContent = curYr;
        }

        var pct880 = getInterpolatedPct(model880, yrFloat);
        var pct050 = getInterpolatedPct(model050, yrFloat);

        var trad880 = pct880.bank + pct880.coal + pct880.trans;
        var growth050 = pct050.tech + pct050.cons;

        // Top row: Year pill + 6-sector legend + compact cross-hedge badge (kept >=42px clear of || button)
        var padX = 12;
        drawRoundRect(ctx, padX, 8, 64, 22, 5, 'rgba(247,183,49,0.14)', 'rgba(247,183,49,0.55)');
        drawText(ctx, curYr + ' 年', padX + 32, 19, { size: 11.5, weight: '700', color: C.spot, align: 'center', mono: true });

        var badgeTxt = '510880 ⇄ 510050';
        ctx.save();
        ctx.font = '700 10.5px ' + MONO;
        var badgeW = ctx.measureText(badgeTxt).width + 18;
        ctx.restore();
        var badgeX = w - padX - 42 - badgeW;
        drawRoundRect(ctx, badgeX, 9, badgeW, 20, 10, 'rgba(56,189,248,0.12)', 'rgba(56,189,248,0.48)');
        drawText(ctx, badgeTxt, badgeX + badgeW * 0.5, 19, { size: 10.5, weight: '700', color: C.fut, align: 'center', mono: true });

        var lx = padX + 74;
        ctx.save();
        ctx.font = '600 10px ' + SANS;
        for (var s = 0; s < SECTORS.length; s++) {
          var meta = SECTORS[s];
          var tw = ctx.measureText(meta.label).width;
          if (lx + 11 + tw > badgeX - 6) break;
          drawRoundRect(ctx, lx, 15, 8, 8, 2, meta.color, null);
          drawText(ctx, meta.label, lx + 11, 19, { size: 10, weight: '600', color: C.text, align: 'left' });
          lx += 11 + tw + 8;
        }
        ctx.restore();

        // Maximized treemap area + compact bottom stacked bar
        var barH = Math.round(h * 0.175); // ~84px on 480px
        var barY = h - barH - 6;
        var mapY = 52;
        var mapH = barY - mapY - 10;
        var gap = 16;
        var mapW = Math.floor((w - padX * 2 - gap) * 0.5);

        var stat880 = drawCalmTreemap(
          ctx,
          padX,
          mapY,
          mapW,
          mapH,
          model880,
          pct880,
          curYr,
          '510880 · ' + curYr + ' 上证红利',
          '传统红利 ' + trad880.toFixed(1) + '%',
          C.spot
        );

        var stat050 = drawCalmTreemap(
          ctx,
          padX + mapW + gap,
          mapY,
          mapW,
          mapH,
          model050,
          pct050,
          curYr,
          '510050 · ' + curYr + ' 上证50',
          '科技+消费 ' + growth050.toFixed(1) + '%',
          C.fut
        );

        drawStackedSectorBar(ctx, padX, barY, w - padX * 2, barH, pct880, pct050, curYr);
        drawHoverTooltip(ctx, w, h);

        st._lastLabelStats = { s880: stat880, s050: stat050 };
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
