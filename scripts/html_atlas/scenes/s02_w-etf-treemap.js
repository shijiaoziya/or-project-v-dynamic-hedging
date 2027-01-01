/**
 * Scene 02 (#w-etf-treemap): 两只篮子的成分 — 510880 vs 510050
 * 3-Act, 24.0s Textbook Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Beat 1 (0.00..0.34): 2018-2020 initial dual treemap structure (510880 high-dividend vs 510050 blue-chip/growth).
 * Beat 2 (0.34..0.68): 2020-2024 divergence evolution & live stacked sector comparison bar.
 * Beat 3 (0.68..1.01): 2026 snapshot (510880 87.86% traditional dividend vs 510050 41.14% tech+cons, only 13 overlapping stocks).
 *
 * Registers: window.SCENE_STUDIO['w-etf-treemap']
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
    panel: 'rgba(15,23,42,0.72)',
    border: 'rgba(148,163,184,0.20)',
    text: '#e2e8f0',
    muted: '#94a3b8',
    dim: '#64748b',
    spot: '#f7b731',
    fut: '#38bdf8',
    emerald: '#34d399',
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

  function safeFillRect(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function safeStrokeRect(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.strokeRect(x, y, w, h);
    }
  }

  function drawText(ctx, txt, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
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

  function drawRoundRect(ctx, x, y, w, h, r, fill, stroke, alpha) {
    if (w <= 0.5 || h <= 0.5) return;
    var rad = Math.min(r || 5, w * 0.5, h * 0.5);
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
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
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function squarifyStocks(items, x, y, w, h) {
    if (!items || !items.length || w <= 0.5 || h <= 0.5) return [];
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
        norm = etfCode === '510880'
          ? { bank: 38.87, coal: 18.67, trans: 30.32, mach: 8.5, cons: 3.64, tech: 0 }
          : { bank: 31.87, coal: 6.0, trans: 5.79, mach: 15.2, cons: 20.13, tech: 21.01 };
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
    var P_START = 0.04;
    var P_END = 0.72;

    var mousePos = null;
    var drawnTiles = [];

    function pToYrFloat(p) {
      if (nYears <= 1) return 0;
      // Beat 1 (0..0.34): 2018..2020; Beat 2 (0.34..0.68): 2020..2025; Beat 3 (0.68..1.01): settle at 2026
      if (p < 0.34) {
        return easeInOutCubic(seg(p, 0.02, 0.32)) * Math.min(nYears - 1, 2);
      } else if (p < 0.68) {
        var u2 = easeInOutCubic(seg(p, 0.34, 0.66));
        return lerp(Math.min(nYears - 1, 2), Math.max(0, nYears - 2), u2);
      }
      var u3 = easeOutCubic(seg(p, 0.68, 0.78));
      return lerp(Math.max(0, nYears - 2), nYears - 1, u3);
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

    function drawCalmTreemap(ctx, x, y, w, h, model, pct, yrSnapKey) {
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
            safeFillRect(ctx, col.x, curY, col.w, headerH);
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
            var mosaicJitter = ((ti % 3) - 1) * 0.025;
            var alpha = isHeavyweight
              ? clamp01(0.32 + Math.min(tr.item.weight / 8, 1) * 0.22)
              : clamp01(0.18 + Math.min(tr.item.weight / 8, 1) * 0.18 + mosaicJitter);
            ctx.fillStyle = 'rgba(' + meta.rgb + ',' + alpha.toFixed(3) + ')';
            safeFillRect(ctx, tr.x, tr.y, tr.w, tr.h);

            if (tr.w >= 6 && tr.h >= 6) {
              ctx.strokeStyle = 'rgba(6,9,16,0.24)';
              ctx.lineWidth = 0.6;
              safeStrokeRect(ctx, tr.x + 0.3, tr.y + 0.3, tr.w - 0.6, tr.h - 0.6);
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
          safeStrokeRect(ctx, col.x + 0.7, curY + 0.7, col.w - 1.4, sh - 1.4);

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

      var padL = 96;
      var padR = 14;
      var barW = Math.max(120, w - padL - padR);
      var barH = 20;

      drawText(ctx, '行业对比 · ' + curYr, x + 12, y + 14, {
        size: 10.5,
        weight: '700',
        color: C.muted,
        align: 'left'
      });

      var ticks = [25, 50, 75, 100];
      for (var ti = 0; ti < ticks.length; ti++) {
        var tx = x + padL + (ticks[ti] / 100) * barW;
        drawText(ctx, ticks[ti] + '%', tx, y + 14, {
          size: 9,
          weight: '500',
          color: C.dim,
          align: ti === ticks.length - 1 ? 'right' : 'center',
          mono: true
        });
      }

      var rows = [
        { label: '510880 红利', pct: pct880, ry: y + 26, color: C.spot },
        { label: '510050 50',   pct: pct050, ry: y + 52, color: C.fut }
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
        drawRoundRect(ctx, bx, row.ry, barW, barH, 4, 'rgba(6,9,16,0.88)', 'rgba(148,163,184,0.16)');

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
          safeFillRect(ctx, cx, row.ry, segW, barH);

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
              color: '#060910',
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
      safeStrokeRect(ctx, hit.x + 0.9, hit.y + 0.9, hit.w - 1.8, hit.h - 1.8);

      var retSign = hit.ret >= 0 ? '+' : '';
      var tipTxt = hit.name + ' (' + hit.ticker + ') · 权重 ' + hit.weight.toFixed(2) + '% · 日涨跌 ' + retSign + hit.ret.toFixed(2) + '%';
      ctx.font = '600 11px ' + SANS;
      var tw = ctx.measureText(tipTxt).width + 20;
      var th = 26;
      var tx = Math.min(Math.max(24, mousePos.x + 10), w - tw - 24);
      var ty = (mousePos.y - th - 10 >= 22) ? (mousePos.y - th - 10) : (mousePos.y + 14);
      ty = Math.min(ty, h - th - 22);

      drawRoundRect(ctx, tx, ty, tw, th, 5, C.pillBg, hit.color);
      drawText(ctx, tipTxt, tx + 10, ty + th * 0.5, {
        size: 11,
        weight: '600',
        color: '#f8fafc',
        align: 'left'
      });
      ctx.restore();
    }

    var KEYFRAMES = [
      { p: 0.00, cx: 390, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 390, cy: 220, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '由于国内还没有红利指数期货或期权，系统只能借用流动性充足的上证 $50$ 衍生品（$510050$ 与 $\\mathrm{IH}$）做交叉对冲，两只指数篮子的成分差异决定了基差风险的来源。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '沿着 $2018$ 至 $2025$ 年推进可见，红利底仓（$510880$）持续重仓银行、煤炭与交运公用等高股息板块，而上证 $50$（$510050$）中科技半导体与消费医药占比不断抬升。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '定格 $2026$ 年快照，$510880$ 三大高股息板块合计达 $87.86\\%$ 且科技为零，而 $510050$ 科技与消费合计达 $41.14\\%$；两只篮子仅有 $13$ 只成分股重合，风格切换时容易出现跨品种基差偏离。'
      }
    ];

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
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

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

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

        // Safe zone x=[24, 756], y=[22, 418]
        var padX = 28;
        var mapY = 74;
        var barH = 80;
        var barY = 416 - barH;
        var mapH = barY - mapY - 34;
        var gap = 16;
        var mapW = Math.floor((780 - padX * 2 - gap) * 0.5);

        // 1. Draw Treemaps and Bottom Stacked Bar first
        var stat880 = drawCalmTreemap(ctx, padX, mapY, mapW, mapH, model880, pct880, curYr);
        var stat050 = drawCalmTreemap(ctx, padX + mapW + gap, mapY, mapW, mapH, model050, pct050, curYr);
        drawStackedSectorBar(ctx, padX, barY, 780 - padX * 2, barH, pct880, pct050, curYr);

        // 2. ALL OPAQUE PILLS & LABELS DRAWN LAST (never pierced)
        // Top row: Year pill + 6-sector legend + overlap badge (y=24..46, clear of playback controls)
        drawRoundRect(ctx, padX, 24, 68, 22, 5, C.pillBg, 'rgba(247,183,49,0.65)');
        drawText(ctx, curYr + ' 年', padX + 34, 35, { size: 11, weight: '700', color: C.spot, align: 'center', mono: true });

        var badgeTxt = p >= 0.68 ? '仅 13 只重合' : '510880 vs 510050';
        ctx.save();
        ctx.font = '700 10.5px ' + SANS;
        var badgeW = ctx.measureText(badgeTxt).width + 20;
        ctx.restore();
        var badgeX = 752 - badgeW - 36;
        drawRoundRect(ctx, badgeX, 24, badgeW, 22, 6, C.pillBg, p >= 0.68 ? 'rgba(251,113,133,0.75)' : 'rgba(56,189,248,0.55)');
        drawText(ctx, badgeTxt, badgeX + badgeW * 0.5, 35, { size: 10.2, weight: '700', color: p >= 0.68 ? '#fda4af' : C.fut, align: 'center' });

        var lx = padX + 78;
        ctx.save();
        ctx.font = '600 10px ' + SANS;
        for (var s = 0; s < SECTORS.length; s++) {
          var meta = SECTORS[s];
          var tw = ctx.measureText(meta.label).width;
          if (lx + 12 + tw > badgeX - 8) break;
          drawRoundRect(ctx, lx, 31, 8, 8, 2, meta.color, null);
          drawText(ctx, meta.label, lx + 11, 35, { size: 10, weight: '600', color: C.text, align: 'left' });
          lx += 11 + tw + 9;
        }
        ctx.restore();

        // Treemap header pills
        drawRoundRect(ctx, padX, 50, 148, 20, 5, C.pillBg, 'rgba(247,183,49,0.55)');
        drawText(ctx, '510880 · 上证红利', padX + 74, 60, { size: 10.5, weight: '700', color: C.spot, align: 'center' });
        drawRoundRect(ctx, padX + mapW - 122, 50, 122, 20, 5, C.pillBg, 'rgba(247,183,49,0.40)');
        drawText(ctx, '传统红利 ' + trad880.toFixed(1) + '%', padX + mapW - 61, 60, { size: 10.2, weight: '700', color: C.text, align: 'center', mono: true });

        var rx = padX + mapW + gap;
        drawRoundRect(ctx, rx, 50, 140, 20, 5, C.pillBg, 'rgba(56,189,248,0.55)');
        drawText(ctx, '510050 · 上证50', rx + 70, 60, { size: 10.5, weight: '700', color: C.fut, align: 'center' });
        drawRoundRect(ctx, rx + mapW - 128, 50, 128, 20, 5, C.pillBg, 'rgba(56,189,248,0.40)');
        drawText(ctx, '科技+消费 ' + growth050.toFixed(1) + '%', rx + mapW - 64, 60, { size: 10.2, weight: '700', color: C.text, align: 'center', mono: true });

        // Beat 3 concluding callout pill centered in gap between treemap (y=302) and stacked bar (y=336)
        if (p >= 0.70) {
          var finA = easeOutCubic(seg(p, 0.70, 0.80));
          drawRoundRect(ctx, 250, 308, 280, 22, 6, C.pillBg, 'rgba(251,113,133,0.78)', finA);
          drawText(ctx, '成分差异导致风格切换时出现基差偏离', 390, 319, {
            size: 10.5, weight: '700', color: '#fda4af', align: 'center', alpha: finA
          });
        }

        drawHoverTooltip(ctx, WORLD_W, WORLD_H);

        if (st) st._lastLabelStats = { s880: stat880, s050: stat050 };
        cam.reset(ctx);
      }
    });

    if (state) {
      var customBeats = SUBTITLES.map(function (s, idx) {
        return {
          idx: idx,
          p0: s.p0,
          p1: s.p1,
          t0: s.p0 * DURATION,
          t1: s.p1 * DURATION,
          text: s.text
        };
      });
      state.duration = DURATION;
      state.learningSubCues = customBeats;
      state.learningBeats = customBeats;
      state.subCues = customBeats;
      state.beats = customBeats;
      if (typeof state.setPresentationMode === 'function') {
        state.setPresentationMode(false);
      }
    }

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
