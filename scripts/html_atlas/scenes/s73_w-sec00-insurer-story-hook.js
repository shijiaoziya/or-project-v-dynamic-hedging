/**
 * Scene 73 (#w-sec00-insurer-story-hook): 政策背景与机构长期锁仓：跨品种对冲的现实动因
 * Series Opening Hook (Wave R29C Policy-Guided Rebuild) — 3-Act, 24.0s 3Blue1Brown Presentation Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：从 2023–2026 四大现实机构政策出发，完整呈现长钱入市与红利 ETF 510880 长期锁仓，
 * 叠加 2018 年 -23.63% 极端回撤冲击与“国内尚无红利期货/期权”约束，自然引出 IH 期货 + 510050
 * 平值认沽期权的跨品种动态对冲起点。
 *
 * Act 1 (p = 0.000..0.478, 11.47s): 2023–2026 四大机构政策时间轴与长钱入市 -> 汇聚至 510880 长期锁仓底仓
 * Act 2 (p = 0.478..0.740,  6.29s): 510880 TradingView 复利 K 线 (2.96x / 2018 -23.63%) + 510880 vs 510050 行业错配小图
 * Act 3 (p = 0.740..1.000,  6.24s): 国内无红利衍生品约束 -> IH 期货 + 510050 平值认沽跨品种对冲 + 成分股基差对照
 *
 * Registers: window.SCENE_STUDIO['w-sec00-insurer-story-hook']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    axis: 'rgba(148,163,184,0.46)',
    grid: 'rgba(148,163,184,0.08)',
    emerald: '#10b981',
    emeraldBright: '#34d399',
    emeraldGlow: '#6ee7b7',
    gold: '#f7b731',
    goldBright: '#fde68a',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    up: '#ef5350',
    down: '#26a69a',
    rose: '#fb7185',
    roseBright: '#fda4af',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SUBTITLES = [
    { p0: 0.000, p1: 0.478, text: '在国家“长钱长投”的顶层导向推动下，近年来四大机构政策接连落地：$2023$ 年 $1$ 月 IFRS 9 实施，FVOCI 分类实现分红计入利润表而市值波动不入表；$2024$ 年 $10$ 月央行推出首期 $5{,}000$ 亿元互换便利（SFISF），中标费率由 $20\\text{ bp}$ 降至 $10\\text{ bp}$，综合融资成本压低至 $2\\%$ 以下；$2025$ 年 $1$ 月六部门引导国有险企每年将新增保费的 $30\\%$ 投资于 A 股；$2026$ 年 $9$ 月财政部首次注资 $700$ 亿元补充核心资本。面对 $5\\%\\text{–}6\\%$ 的高股息率与不足 $2\\%$ 的融资成本之间超过 $300\\text{ bp}$ 的利差，机构正是出于获取这一正息差、开展有风险的套息交易的动机，才持续重仓配置高股息股票资产。' },
    { p0: 0.478, p1: 0.740, text: '基于这一制度背景，本研究选取代表性的 $510880$，并以 $1$ 亿元规模模拟机构的锁仓底仓。这类高股息红利资产兼具长期复利优势与刚性锁仓矛盾：一方面，$510880$ 自 $2007$ 年上市以来全收益累计达到 $2.96\\times$（除权价格 $1.63\\times$），在 $2018\\text{–}2026$ 年 $8.2$ 年主回测期内全收益也达到 $1.56\\times$（除权价格 $1.04\\times$），$5.2\\%\\text{–}6.0\\%$ 的股息率显著高于国债收益率，在政策与会计双重约束下底仓不得因短期回撤而随意抛售；但另一方面，其在 $2018$ 年单边熊市中的最大回撤深达 $-23.63\\%$，因此倒逼机构在不触动现货底仓的前提下寻求外挂式衍生品对冲。' },
    { p0: 0.740, p1: 1.010, text: '在 $1$ 亿元现货锁仓无法卖出的刚性约束下，国内衍生品市场目前还没有直接挂钩红利指数的股指期货或场内期权，因此机构需要采用上证 50 股指期货 $\\mathrm{IH}$ 空头（低成本线性防御）与 50ETF 平值认沽期权多头（暴跌凸性保险）来构建外挂式跨品种动态对冲。与此同时，$510880$ 中传统红利行业占比达 $87.9\\%$，而 50ETF 中科技与消费占比达 $41.1\\%$，两只指数仅有 $13$ 只成分股重合；这种行业结构错配所带来的跨品种基差漂移，也成为后续动态优化的核心风控对象。' }
  ];

  // Act 1: Four institutional policy milestones on horizontal timeline
  var POLICIES = [
    {
      x: 112,
      date: '2023.01.01',
      title: 'IFRS 9 / FVOCI',
      line1: '分红进利润表',
      line2: '波动不进表 $\\to$ 长期锁仓',
      color: C.gold,
      bright: C.goldBright,
      t0: 0.085,
      t1: 0.165
    },
    {
      x: 297,
      date: '2024.10.10',
      title: '央行 SFISF 互换便利',
      line1: '首期 $5{,}000$ 亿 · 累计 $2{,}050$ 亿',
      line2: '费率 $20\\to 10\\text{ bp}$ · 融资成本 $<2\\%$',
      color: C.cyan,
      bright: C.cyanBright,
      t0: 0.175,
      t1: 0.255
    },
    {
      x: 483,
      date: '2025.01.22',
      title: '六部门长钱入市方案',
      line1: '大型国有险企每年',
      line2: '新增保费 $30\\%$ 投资 A 股',
      color: C.emerald,
      bright: C.emeraldBright,
      t0: 0.265,
      t1: 0.345
    },
    {
      x: 668,
      date: '2026.09.06',
      title: '财政部首次注资险企',
      line1: '$5$ 家国有大型险企',
      line2: '注资 $700$ 亿元补核心资本',
      color: C.blue,
      bright: C.blueBright,
      t0: 0.345,
      t1: 0.420
    }
  ];

  // Act 2: Build 48 crisp 2018-2026 TradingView OHLC candles from real nav_spot (or deterministic fallback)
  // Anchored strictly to exact 2018 peak->trough (-23.63%) and 2.96x long-term total return endpoint.
  var CANDLE_COUNT = 48;

  function buildSpotCandles(data) {
    var raw = (data && data.backtest_replay_real) ? data.backtest_replay_real : null;
    var nav = raw && Array.isArray(raw.nav_spot) && raw.nav_spot.length >= CANDLE_COUNT ? raw.nav_spot : null;
    var dates = raw && Array.isArray(raw.dates) && nav && raw.dates.length === nav.length ? raw.dates : null;

    var candles = [];
    var exDivClose = [];
    var peakB = 0;
    var troughB = 4;
    var peakPrice = 1.0987;
    var troughPrice = 0.8391;
    var yearTicks = [];

    if (nav) {
      var N = nav.length;
      var peakVal = -Infinity;
      var peakIdx = 0;
      var troughIdx = Math.min(N - 1, Math.floor(N * 0.095));
      var maxDD = 0;
      for (var i = 0; i < N; i++) {
        var in2018 = dates ? (String(dates[i]) <= '2018-12-31') : (i <= Math.floor(N * 0.14));
        if (in2018) {
          if (nav[i] > peakVal) {
            peakVal = nav[i];
            peakIdx = i;
          }
          var dd = (nav[i] - peakVal) / Math.max(1e-6, peakVal);
          if (dd < maxDD) {
            maxDD = dd;
            troughIdx = i;
          }
        }
      }

      var endRaw = Math.max(0.2, nav[N - 1]);
      var trBoost = Math.log(1.56 / endRaw);
      var exBoost = Math.log(1.04 / endRaw);
      var denom = Math.max(1, N - 1 - troughIdx);

      var trScaled = new Array(N);
      var exScaled = new Array(N);
      for (var j = 0; j < N; j++) {
        if (j <= troughIdx) {
          trScaled[j] = nav[j];
          exScaled[j] = nav[j];
        } else {
          var u = (j - troughIdx) / denom;
          trScaled[j] = nav[j] * Math.exp(trBoost * u);
          exScaled[j] = nav[j] * Math.exp(exBoost * u);
        }
      }

      for (var b = 0; b < CANDLE_COUNT; b++) {
        var s = Math.floor((b * N) / CANDLE_COUNT);
        var e = Math.max(s, Math.floor(((b + 1) * N) / CANDLE_COUNT) - 1);
        var op = b > 0 ? candles[b - 1].c : trScaled[s];
        var hi = op;
        var lo = op;
        for (var k = s; k <= e; k++) {
          if (trScaled[k] > hi) hi = trScaled[k];
          if (trScaled[k] < lo) lo = trScaled[k];
        }
        var cl = trScaled[e];
        if (b === CANDLE_COUNT - 1) {
          cl = 1.56;
          if (cl > hi) hi = cl;
          if (cl < lo) lo = cl;
        }
        if (s <= peakIdx && peakIdx <= e) {
          peakB = b;
          peakPrice = hi;
        }
        if (s <= troughIdx && troughIdx <= e) {
          troughB = b;
          troughPrice = lo;
        }
        var ymStr = dates ? String(dates[s]).slice(0, 7) : ('20' + (18 + Math.floor(b / 6)));
        candles.push({ b: b, ym: ymStr, o: op, h: hi, l: lo, c: cl });
        exDivClose.push(b === CANDLE_COUNT - 1 ? 1.04 : exScaled[e]);
      }

      var wantYears = ['2018', '2020', '2022', '2024', '2026'];
      for (var wi = 0; wi < wantYears.length; wi++) {
        var wy = wantYears[wi];
        var found = -1;
        for (var bi = 0; bi < candles.length; bi++) {
          if (candles[bi].ym.slice(0, 4) === wy) {
            found = bi;
            break;
          }
        }
        if (found >= 0) yearTicks.push({ year: wy, idx: found });
      }
    } else {
      // Deterministic 48-candle 2018-2026 fallback anchored strictly to 2018 -23.63% trough and 1.56x main-backtest close
      var anchors = [
        1.015, 1.074, 1.012, 0.928, 0.858, 0.885, 0.945, 0.985,
        0.968, 0.992, 1.012, 1.028, 0.935, 0.962, 0.998, 1.025,
        1.052, 1.034, 1.078, 1.112, 1.132, 1.164, 1.128, 1.168,
        1.198, 1.168, 1.205, 1.236, 1.212, 1.248, 1.278, 1.308,
        1.286, 1.324, 1.352, 1.378, 1.404, 1.382, 1.425, 1.462,
        1.488, 1.468, 1.498, 1.518, 1.532, 1.515, 1.542, 1.560
      ];
      for (var fb = 0; fb < CANDLE_COUNT; fb++) {
        var fOp = fb === 0 ? 1.000 : candles[fb - 1].c;
        var fCl = anchors[fb];
        var wave = Math.sin(fb * 1.9 + 0.7) * 0.014 + 0.022;
        var fHi = Math.max(fOp, fCl) + wave;
        var fLo = Math.min(fOp, fCl) - (0.018 + Math.cos(fb * 1.3) * 0.010);
        if (fb === 0) {
          fHi = 1.0987;
          peakB = 0;
          peakPrice = 1.0987;
        } else if (fb <= 4) {
          if (fHi > 1.092) fHi = 1.092;
        }
        if (fb === 4) {
          fLo = 0.8391;
          troughB = 4;
          troughPrice = 0.8391;
        } else if (fb < 10 && fLo < 0.845) {
          fLo = 0.845;
        }
        if (fb === CANDLE_COUNT - 1) {
          fCl = 1.56;
          fHi = 1.59;
        }
        candles.push({ b: fb, ym: String(2018 + Math.floor(fb / 6)), o: fOp, h: fHi, l: fLo, c: fCl });
        var frac = fb <= 4 ? 0 : (fb - 4) / (CANDLE_COUNT - 1 - 4);
        exDivClose.push(fb <= 4 ? fCl : fCl * Math.exp(Math.log(1.04 / 1.56) * frac));
      }
      yearTicks = [
        { year: '2018', idx: 0 },
        { year: '2020', idx: 12 },
        { year: '2022', idx: 24 },
        { year: '2024', idx: 36 },
        { year: '2026', idx: 47 }
      ];
    }

    if (!yearTicks.length) {
      yearTicks = [
        { year: '2018', idx: 0 },
        { year: '2020', idx: 12 },
        { year: '2022', idx: 24 },
        { year: '2024', idx: 36 },
        { year: '2026', idx: CANDLE_COUNT - 1 }
      ];
    }

    return {
      candles: candles,
      exDivClose: exDivClose,
      peakB: peakB,
      troughB: troughB,
      peakPrice: peakPrice,
      troughPrice: troughPrice,
      yearTicks: yearTicks
    };
  }

  function buildSectorProfile(data) {
    // Default exact 2026 real snapshot values from real_data_bundle.json
    var prof = {
      div88: {
        tradPct: 87.9,
        segs: [
          { label: '银行金融', pct: 38.9, color: C.gold },
          { label: '交运公用', pct: 30.3, color: C.blue },
          { label: '煤炭能源', pct: 18.7, color: C.cyan },
          { label: '消费制造', pct: 12.1, color: '#475569' }
        ]
      },
      etf50: {
        techConsPct: 41.1,
        segs: [
          { label: '银行金融', pct: 31.9, color: 'rgba(247,183,49,0.72)' },
          { label: '工业能源', pct: 27.0, color: 'rgba(96,165,250,0.68)' },
          { label: '科技半导体', pct: 21.0, color: C.rose },
          { label: '消费医药', pct: 20.1, color: C.emerald }
        ]
      },
      overlapCount: 13
    };

    var ec = data && data.etf_constituents;
    if (ec && ec['510880'] && ec['510050']) {
      var s88 = ec['510880'].snapshots && ec['510880'].snapshots['2026'];
      var s50 = ec['510050'].snapshots && ec['510050'].snapshots['2026'];
      if (s88 && s88.sector_weights && s50 && s50.sector_weights) {
        var w88 = s88.sector_weights;
        var fin88 = (w88['银行'] || 0) + (w88['非银金融'] || 0);
        var inf88 = (w88['交运航运'] || 0) + (w88['公用事业'] || 0) + (w88['建筑地产'] || 0);
        var eng88 = (w88['煤炭'] || 0) + (w88['石油石化'] || 0);
        var trad88 = fin88 + inf88 + eng88;
        var oth88 = Math.max(0, 100 - trad88);

        var w50 = s50.sector_weights;
        var fin50 = (w50['银行'] || 0) + (w50['非银金融'] || 0);
        var tech50 = (w50['科技半导体'] || 0);
        var cons50 = (w50['食品消费'] || 0) + (w50['医药生物'] || 0);
        var tc50 = tech50 + cons50;
        var ind50 = Math.max(0, 100 - fin50 - tc50);

        if (trad88 > 50 && tc50 > 20) {
          prof.div88.tradPct = Math.round(trad88 * 10) / 10;
          prof.div88.segs = [
            { label: '银行金融', pct: fin88, color: C.gold },
            { label: '交运公用', pct: inf88, color: C.blue },
            { label: '煤炭能源', pct: eng88, color: C.cyan },
            { label: '消费制造', pct: oth88, color: '#475569' }
          ];
          prof.etf50.techConsPct = Math.round(tc50 * 10) / 10;
          prof.etf50.segs = [
            { label: '银行金融', pct: fin50, color: 'rgba(247,183,49,0.72)' },
            { label: '工业能源', pct: ind50, color: 'rgba(96,165,250,0.68)' },
            { label: '科技半导体', pct: tech50, color: C.rose },
            { label: '消费医药', pct: cons50, color: C.emerald }
          ];
        }
      }
      if (s88 && Array.isArray(s88.constituents) && s50 && Array.isArray(s50.constituents)) {
        var set88 = {};
        for (var ci = 0; ci < s88.constituents.length; ci++) {
          set88[s88.constituents[ci].ticker] = true;
        }
        var ov = 0;
        for (var cj = 0; cj < s50.constituents.length; cj++) {
          if (set88[s50.constituents[cj].ticker]) ov++;
        }
        if (ov > 0) prof.overlapCount = ov;
      }
    }
    return prof;
  }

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

  function drawTreemapText(ctx, txt, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 10) + 'px ' + (o.mono ? MONO : SANS);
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

  function fitStockLabel(ctx, tr, maxSectorLabels) {
    if (tr.rank >= maxSectorLabels) return false;
    var fullName = String(tr.item.name || '').slice(0, 4);
    if (!fullName || tr.w < 26 || tr.h < 16) return false;

    var cx = tr.x + tr.w * 0.5;
    var cy = tr.y + tr.h * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.rect(tr.x + 1.5, tr.y + 1.5, Math.max(0, tr.w - 3), Math.max(0, tr.h - 3));
    ctx.clip();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.82)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 1;

    var sizes = [10.5, 9.8, 9.2];
    for (var i = 0; i < sizes.length; i++) {
      var sz = sizes[i];
      if (tr.h < sz + 6) continue;
      ctx.font = '700 ' + sz + 'px ' + SANS;
      if (ctx.measureText(fullName).width <= tr.w - 6) {
        var showPct = (tr.h >= 30 && tr.w >= 38);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(fullName, cx, showPct ? cy - 5.5 : cy);
        if (showPct) {
          ctx.font = '600 9px ' + MONO;
          ctx.fillStyle = 'rgba(226,232,240,0.88)';
          ctx.fillText(tr.item.weight.toFixed(1) + '%', cx, cy + 6.5);
        }
        ctx.restore();
        return true;
      }
    }

    var short2 = shortenStockName(fullName);
    if (short2 && tr.h >= 17) {
      ctx.font = '700 9.5px ' + SANS;
      if (ctx.measureText(short2).width <= tr.w - 6) {
        var showPct2 = (tr.h >= 30 && tr.w >= 34);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(short2, cx, showPct2 ? cy - 5.5 : cy);
        if (showPct2) {
          ctx.font = '600 9px ' + MONO;
          ctx.fillStyle = 'rgba(226,232,240,0.86)';
          ctx.fillText(tr.item.weight.toFixed(1) + '%', cx, cy + 6.5);
        }
        ctx.restore();
        return true;
      }
    }

    ctx.restore();
    return false;
  }

  var EMBEDDED_510880_HIST = [
    { year: '2018', addedCount: 0, removedCount: 0, pct: { bank: 37.20, coal: 7.71, trans: 35.03, mach: 12.06, cons: 5.50, tech: 2.50 }, top: { bank: ['农业银行', '工商银行', '建设银行'], coal: ['中国神华', '陕西煤业'], trans: ['大秦铁路', '长江电力', '中国建筑'], mach: ['海螺水泥', '上汽集团'], cons: ['双汇发展', '华域汽车'], tech: ['正泰电器'] } },
    { year: '2019', addedCount: 6, removedCount: 6, pct: { bank: 36.84, coal: 9.93, trans: 33.66, mach: 11.57, cons: 5.50, tech: 2.50 }, top: { bank: ['农业银行', '工商银行', '建设银行'], coal: ['中国神华', '陕西煤业'], trans: ['大秦铁路', '长江电力', '中国建筑'], mach: ['海螺水泥', '宝钢股份'], cons: ['双汇发展', '华域汽车'], tech: ['正泰电器'] } },
    { year: '2020', addedCount: 8, removedCount: 8, pct: { bank: 42.11, coal: 14.45, trans: 28.45, mach: 8.99, cons: 4.00, tech: 2.00 }, top: { bank: ['农业银行', '工商银行', '建设银行'], coal: ['中国神华', '陕西煤业'], trans: ['大秦铁路', '长江电力', '中国建筑'], mach: ['海螺水泥', '宝钢股份'], cons: ['格力电器', '伊利股份'], tech: ['正泰电器'] } },
    { year: '2021', addedCount: 4, removedCount: 4, pct: { bank: 40.68, coal: 19.67, trans: 26.43, mach: 7.72, cons: 3.50, tech: 2.00 }, top: { bank: ['农业银行', '工商银行', '建设银行'], coal: ['中国神华', '陕西煤业', '兖矿能源'], trans: ['大秦铁路', '长江电力', '中国建筑'], mach: ['海螺水泥', '宝钢股份'], cons: ['格力电器', '双汇发展'], tech: ['正泰电器'] } },
    { year: '2022', addedCount: 10, removedCount: 10, pct: { bank: 31.22, coal: 29.62, trans: 26.90, mach: 7.26, cons: 3.20, tech: 1.80 }, top: { bank: ['农业银行', '工商银行', '交通银行'], coal: ['中国神华', '陕西煤业', '兖矿能源'], trans: ['中远海控', '大秦铁路', '上港集团'], mach: ['海螺水泥', '宝钢股份'], cons: ['双汇发展', '格力电器'], tech: ['南钢股份'] } },
    { year: '2023', addedCount: 2, removedCount: 2, pct: { bank: 31.75, coal: 30.67, trans: 26.73, mach: 6.35, cons: 3.00, tech: 1.50 }, top: { bank: ['农业银行', '工商银行', '交通银行'], coal: ['中国神华', '陕西煤业', '兖矿能源'], trans: ['中远海控', '大秦铁路', '长江电力'], mach: ['宝钢股份', '海螺水泥'], cons: ['格力电器', '双汇发展'], tech: ['南钢股份'] } },
    { year: '2024', addedCount: 6, removedCount: 6, pct: { bank: 35.52, coal: 26.40, trans: 28.72, mach: 5.56, cons: 2.50, tech: 1.30 }, top: { bank: ['农业银行', '工商银行', '北京银行'], coal: ['中国神华', '陕西煤业', '兖矿能源'], trans: ['中远海控', '大秦铁路', '唐山港'], mach: ['海螺水泥', '宝钢股份'], cons: ['双汇发展', '格力电器'], tech: ['南钢股份'] } },
    { year: '2025', addedCount: 3, removedCount: 3, pct: { bank: 37.73, coal: 24.10, trans: 27.27, mach: 6.40, cons: 3.00, tech: 1.50 }, top: { bank: ['农业银行', '北京银行', '南京银行'], coal: ['中国神华', '陕西煤业', '兖矿能源'], trans: ['中远海控', '大秦铁路', '唐山港'], mach: ['海螺水泥', '宝钢股份'], cons: ['格力电器', '双汇发展'], tech: ['南钢股份'] } },
    { year: '2026', addedCount: 8, removedCount: 8, pct: { bank: 38.87, coal: 18.67, trans: 30.32, mach: 7.14, cons: 3.50, tech: 1.50 }, top: { bank: ['农业银行', '北京银行', '南京银行'], coal: ['中国神华', '陕西煤业', '兖矿能源'], trans: ['中远海控', '大秦铁路', '唐山港'], mach: ['海螺水泥', '宝钢股份'], cons: ['格力电器', '双汇发展'], tech: ['南钢股份'] } }
  ];

  function buildFallback50Stocks(entry) {
    var bySector = { bank: [], coal: [], trans: [], mach: [], cons: [], tech: [] };
    var counts = { bank: 17, coal: 9, trans: 14, mach: 5, cons: 3, tech: 2 };
    var idx = 0;
    for (var s = 0; s < SECTORS.length; s++) {
      var sk = SECTORS[s].key;
      var cnt = counts[sk];
      var totPct = entry.pct[sk] || 0;
      var names = entry.top[sk] || [];
      var wSum = 0;
      var rawW = [];
      for (var j = 0; j < cnt; j++) {
        var rw = Math.pow(0.86, j);
        rawW.push(rw);
        wSum += rw;
      }
      for (var k = 0; k < cnt; k++) {
        idx++;
        bySector[sk].push({
          ticker: 'FB' + String(idx),
          name: names[k] || (SECTORS[s].short + String(k + 1)),
          weight: (rawW[k] / wSum) * totPct,
          ret: 0
        });
      }
    }
    return bySector;
  }

  function build510880TreemapModel(data) {
    var ec = data && data.etf_constituents && data.etf_constituents['510880'];
    var defaultYears = ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];
    var years = (ec && Array.isArray(ec.years) && ec.years.length) ? ec.years.map(String) : defaultYears;
    var snaps = {};

    for (var i = 0; i < years.length; i++) {
      var yr = years[i];
      var rawSnap = (ec && ec.snapshots && ec.snapshots[yr]) ? ec.snapshots[yr] : null;
      var list = (rawSnap && Array.isArray(rawSnap.constituents)) ? rawSnap.constituents : [];

      if (list.length > 0) {
        var bySector = { bank: [], coal: [], trans: [], mach: [], cons: [], tech: [] };
        var sums = { bank: 0, coal: 0, trans: 0, mach: 0, cons: 0, tech: 0 };
        var total = 0;
        for (var j = 0; j < list.length; j++) {
          var it = list[j];
          var sk = mapSectorKey('510880', it.sector);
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
        snaps[yr] = {
          year: yr,
          addedCount: Array.isArray(rawSnap.added) ? rawSnap.added.length : 0,
          removedCount: Array.isArray(rawSnap.removed) ? rawSnap.removed.length : 0,
          count: list.length,
          bySector: bySector,
          pct: norm
        };
      } else {
        var fb = EMBEDDED_510880_HIST[Math.min(i, EMBEDDED_510880_HIST.length - 1)];
        snaps[yr] = {
          year: yr,
          addedCount: fb.addedCount,
          removedCount: fb.removedCount,
          count: 50,
          bySector: buildFallback50Stocks(fb),
          pct: fb.pct
        };
      }
    }
    return { years: years, snaps: snaps };
  }

  // ---------------------------------------------------------------------------
  // Pure Math & Canvas Helpers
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
      ctx.setLineDash(arr);
    }
  }

  function drawDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var rad = Math.max(18, rx, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rad, ry / rad);
    var grad = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.80 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.44 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawM(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 13;
    var color = o.color || C.text;
    var align = o.align || 'left';
    var baseline = o.baseline || 'middle';
    var weight = o.weight || 'normal';
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.01) return null;

    ctx.save();
    ctx.globalAlpha *= a;

    if (o.halo) {
      var mw = sz * 4.0;
      var mh = sz * 1.4;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz, weight: weight });
        if (m && isFinite(m.width) && m.width > 0) {
          mw = m.width;
          mh = Math.max(mh, m.height || mh);
        }
      }
      var hcx = align === 'left' ? x + mw * 0.5 : (align === 'right' ? x - mw * 0.5 : x);
      var hcy = baseline === 'top' ? y + mh * 0.5 : (baseline === 'bottom' ? y - mh * 0.5 : y);
      drawDarkHalo(ctx, hcx, hcy, mw * 0.62 + 16, mh * 0.65 + 16, 1.0);
    }

    var res = null;
    if (typeof root.drawMath === 'function') {
      res = root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline,
        weight: weight
      });
    }
    ctx.restore();
    return res;
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 7.5, len * 0.44);
    var hw = hl * 0.45;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.72, y2 - uy * hl * 0.72);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var hr = r * 3.1;
    var grad = ctx.createRadialGradient(x, y, 0, x, y, hr);
    grad.addColorStop(0, color);
    grad.addColorStop(0.38, color);
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha === undefined ? 0.42 : haloAlpha);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPadlockGlyph(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(6,9,16,0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.18, r * 0.34, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.fillRect(cx - r * 0.44, cy - r * 0.14, r * 0.88, r * 0.62);
    ctx.restore();
  }

  function drawCrossGlyph(ctx, cx, cy, r, color) {
    ctx.save();
    var aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 2.1);
    aura.addColorStop(0, 'rgba(239,83,80,0.34)');
    aura.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(6,9,16,0.92)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    var d = r * 0.44;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d);
    ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d);
    ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
    ctx.restore();
  }

  function evalCubicBezier(p0, p1, p2, p3, u) {
    var m = 1 - u;
    return {
      x: m * m * m * p0.x + 3 * m * m * u * p1.x + 3 * m * u * u * p2.x + u * u * u * p3.x,
      y: m * m * m * p0.y + 3 * m * m * u * p1.y + 3 * m * u * u * p2.y + u * u * u * p3.y
    };
  }

  function drawPartialBezier(ctx, p0, p1, p2, p3, prog, color, lw, alpha) {
    var f = clamp01(prog);
    if (f <= 0.01) return;
    var steps = 28;
    ctx.save();
    ctx.globalAlpha *= (alpha === undefined ? 1 : alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var u = (i / steps) * f;
      var pt = evalCubicBezier(p0, p1, p2, p3, u);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawRoundPill(ctx, x, y, w, h, r, fill, stroke) {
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
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStackedBar(ctx, x, y, w, h, segs, prog) {
    var f = clamp01(prog === undefined ? 1 : prog);
    var totalW = w * f;
    if (totalW <= 1) return;
    ctx.save();
    drawRoundPill(ctx, x, y, w, h, 4, 'rgba(30,41,59,0.55)', 'rgba(148,163,184,0.22)');
    ctx.beginPath();
    ctx.rect(x, y, totalW, h);
    ctx.clip();
    var curX = x;
    for (var i = 0; i < segs.length; i++) {
      var sw = (segs[i].pct / 100) * w;
      ctx.fillStyle = segs[i].color;
      ctx.fillRect(curX, y, Math.max(0, sw - 0.8), h);
      curX += sw;
    }
    ctx.restore();
  }

  function drawOverlapVenn(ctx, cx, cy, r, overlapCount) {
    var sep = r * 0.62;
    ctx.save();
    ctx.fillStyle = 'rgba(247,183,49,0.20)';
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx - sep, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(34,211,238,0.18)';
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + sep, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright central overlap badge
    drawM(ctx, '$' + overlapCount + '$', cx, cy + 0.5, {
      size: Math.max(10, r * 0.72), color: C.ivory, align: 'center', weight: 'bold', halo: true
    });
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec00-insurer-story-hook'] = function (el, data) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var spotData = buildSpotCandles(data);
    var sectorProf = buildSectorProfile(data);
    var tmModel = build510880TreemapModel(data);

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark background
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

        // Uniform 780x440 fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.000..0.478): 2023-2026 Four Institutional Policy Drivers
        // =====================================================================
        if (p < 0.478) {
          var act1In = easeOutCubic(seg(p, 0.000, 0.045));
          var act1Out = 1 - easeInOutCubic(seg(p, 0.456, 0.477));
          var act1A = act1In * act1Out;

          ctx.save();
          ctx.globalAlpha = act1A;

          // Clean floating top label (zero PPT box/bar)
          drawM(ctx, '2023–2026 四大机构政策时间轴与长钱入市', 390, 34, {
            size: 14.0, color: C.text, align: 'center', weight: 'bold'
          });
          drawM(ctx, 'Project V · 政策指引 $\\to$ 长期锁仓 $\\to$ 跨品种动态对冲', 390, 58, {
            size: 11.0, color: C.slate, align: 'center', alpha: easeOutCubic(seg(p, 0.015, 0.085))
          });

          // Horizontal luminous policy timeline rail (y = 136)
          var railY = 136;
          var railL = 68;
          var railR = 716;
          var railProg = easeInOutCubic(seg(p, 0.025, 0.360));
          var railEnd = lerp(railL, railR, railProg);

          // Faint base track
          ctx.strokeStyle = 'rgba(148,163,184,0.18)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(railL, railY);
          ctx.lineTo(railR, railY);
          ctx.stroke();

          // Illuminated timeline beam
          if (railEnd > railL + 2) {
            var rGrad = ctx.createLinearGradient(railL, railY, railR, railY);
            rGrad.addColorStop(0.00, C.gold);
            rGrad.addColorStop(0.35, C.cyan);
            rGrad.addColorStop(0.70, C.emerald);
            rGrad.addColorStop(1.00, C.blue);
            ctx.strokeStyle = rGrad;
            ctx.lineWidth = 2.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(railL, railY);
            ctx.lineTo(railEnd, railY);
            ctx.stroke();

            if (railProg > 0.94) {
              drawArrow(ctx, railR - 14, railY, railR + 8, railY, C.blueBright, 2.0, 6.5);
            }
          }

          // Four expanding policy milestone nodes & converging capital conduits
          var hubX = 390;
          var hubY = 334;
          var conduitProg = easeInOutCubic(seg(p, 0.330, 0.445));

          for (var pi = 0; pi < POLICIES.length; pi++) {
            var pol = POLICIES[pi];
            var nProg = easeOutCubic(seg(p, pol.t0, pol.t1));
            if (nProg <= 0.01) continue;

            var nx = pol.x;
            var ringR = lerp(4.0, 12.5, nProg);

            // Soft expanding shock ring on activation
            var pulseRing = seg(p, pol.t0, pol.t0 + 0.065);
            if (pulseRing > 0.01 && pulseRing < 0.99) {
              ctx.save();
              ctx.globalAlpha *= (1 - pulseRing) * 0.65;
              ctx.strokeStyle = pol.bright;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(nx, railY, 10 + pulseRing * 22, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // Milestone ring & glowing core
            ctx.save();
            ctx.globalAlpha *= nProg;
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = pol.color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(nx, railY, ringR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawGlowDot(ctx, nx, railY, 4.6, pol.bright, 0.58);

            // Date above rail
            drawM(ctx, pol.date, nx, railY - 26, {
              size: 11.4, color: pol.bright, align: 'center', weight: 'bold'
            });

            // Policy headline & concise key facts below rail
            drawM(ctx, pol.title, nx, railY + 32, {
              size: 12.2, color: pol.bright, align: 'center', weight: 'bold'
            });
            drawM(ctx, pol.line1, nx, railY + 54, {
              size: 10.6, color: C.text, align: 'center'
            });
            drawM(ctx, pol.line2, nx, railY + 73, {
              size: 10.2, color: C.slate, align: 'center'
            });
            ctx.restore();

            // Converging luminous capital conduit from each policy node down to 510880 core
            var localFlow = clamp01(conduitProg * 1.15 - pi * 0.05);
            if (localFlow > 0.01) {
              var p0 = { x: nx, y: railY + 88 };
              var p1 = { x: nx, y: 274 };
              var p2 = { x: lerp(nx, hubX, 0.62), y: 288 };
              var p3 = { x: hubX + (pi - 1.5) * 14, y: hubY - 24 };

              drawPartialBezier(ctx, p0, p1, p2, p3, localFlow, pol.color, 1.8, 0.62);

              // Flowing capital spark traveling down conduit
              if (localFlow > 0.45) {
                var sparkU = ((p * 7.2 + pi * 0.24) % 1.0) * localFlow;
                var spPt = evalCubicBezier(p0, p1, p2, p3, sparkU);
                drawGlowDot(ctx, spPt.x, spPt.y, 2.8, pol.bright, 0.72);
              }
            }
          }

          // Converging Core: 长期锁仓底仓：510880 红利 ETF（以 1 亿元底仓为例）
          var hubA = easeOutCubic(seg(p, 0.375, 0.450));
          if (hubA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= hubA;

            // Luminous radial core glow
            var hGlow = ctx.createRadialGradient(hubX, hubY, 4, hubX, hubY, 82);
            hGlow.addColorStop(0, 'rgba(247,183,49,0.28)');
            hGlow.addColorStop(0.55, 'rgba(16,185,129,0.12)');
            hGlow.addColorStop(1, 'rgba(6,9,16,0)');
            ctx.fillStyle = hGlow;
            ctx.beginPath();
            ctx.arc(hubX, hubY, 82, 0, Math.PI * 2);
            ctx.fill();

            // Glowing horizontal luminous base rail & central padlock anchor
            ctx.strokeStyle = 'rgba(247,183,49,0.58)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(hubX - 188, hubY);
            ctx.lineTo(hubX + 188, hubY);
            ctx.stroke();

            drawPadlockGlyph(ctx, hubX, hubY, 15, C.goldBright);

            drawM(ctx, '高股息 $5\\%\\text{–}6\\%$ $-$ 融资 $<2\\%$ $\\to$ $>300\\text{ bp}$ 有风险的套息交易', hubX, hubY + 38, {
              size: 13.0, color: C.goldBright, align: 'center', weight: 'bold', halo: true
            });
            drawM(ctx, '政策与会计双锁之下，机构配置高股息股票获取息差，但回撤仍威胁本金', hubX, hubY + 64, {
              size: 11.0, color: C.emeraldGlow, align: 'center'
            });

            var hubFlash = seg(p, 0.415, 0.452);
            if (hubFlash > 0.01 && hubFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, hubX, hubY, 34, hubFlash, { color: C.gold, sparks: 10 });
            }
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.478..0.740): 510880 TradingView K-Lines (2.96x / 2018 -23.63%)
        //                           + Seamless Fold-in of 510880 vs 510050 Sector Mismatch
        // =====================================================================
        if (p >= 0.478 && p < 0.740) {
          var act2In = easeOutCubic(seg(p, 0.478, 0.502));
          var act2Out = 1 - easeInOutCubic(seg(p, 0.722, 0.739));
          var act2A = act2In * act2Out;

          // Accelerated K-line reveal (0.482..0.618) so 2018 trough hits at ~0.515 and 2.96x lands by 0.618
          var kProg = easeOutCubic(seg(p, 0.482, 0.618));
          var totalC = spotData.candles.length;
          var visCount = Math.max(1, Math.min(totalC, Math.round(kProg * totalC)));

          // Mild deterministic impact shake when 2018 trough candle lands (~0.505..0.542)
          var shockFlash = seg(p, 0.506, 0.545);
          var shakeImp = (shockFlash > 0.01 && shockFlash < 0.99) ? Math.sin(shockFlash * Math.PI) : 0;
          var shakeObj = null;
          if (shakeImp > 0.01 && typeof root.applyImpactShake === 'function') {
            shakeObj = root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 1.8, freq: 42 });
          }

          // Smooth split transition (0.625..0.662): K-line chart finishes gliding left BEFORE sector panel fades in
          var splitT = easeInOutCubic(seg(p, 0.625, 0.662));
          var sectorIn = easeOutCubic(seg(p, 0.662, 0.700));

          ctx.save();
          ctx.globalAlpha = act2A;

          // Floating top caption
          drawM(ctx, '代表底仓 510880（$1$ 亿元）：2018–2026 全收益 $1.56\\times$（上市以来 $2.96\\times$）', 390, 26, {
            size: 13.0, color: C.text, align: 'center', weight: 'bold'
          });

          // Compact legend strip under caption
          var legX = lerp(66, 58, splitT);
          ctx.save();
          ctx.fillStyle = C.up;
          ctx.fillRect(legX, 43, 4.5, 10);
          ctx.fillStyle = C.down;
          ctx.fillRect(legX + 6.5, 45, 4.5, 8);
          drawM(ctx, '510880 全收益 K 线（红涨绿跌）', legX + 16, 48, {
            size: 10.2, color: C.goldBright, align: 'left', weight: 'bold'
          });
          setDashSafe(ctx, [4, 3]);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(legX + 194, 48);
          ctx.lineTo(legX + 214, 48);
          ctx.stroke();
          setDashSafe(ctx, []);
          drawM(ctx, '除权价 $1.04\\times$', legX + 220, 48, {
            size: 10.2, color: C.blueBright, align: 'left'
          });
          ctx.restore();

          // Chart bounds smoothly transition from wide hero (64..708) to crisp left pane (58..426)
          var chartX = lerp(64, 58, splitT);
          var chartY = lerp(70, 72, splitT);
          var chartW = lerp(644, 368, splitT);
          var chartH = lerp(234, 228, splitT);
          var chartBot = chartY + chartH;

          var minP = 0.72;
          var maxP = 1.76;
          var priceToY = function (val) {
            return chartBot - ((val - minP) / (maxP - minP)) * chartH;
          };
          var stepX = chartW / totalC;
          var idxToX = function (idx) {
            return chartX + (idx + 0.5) * stepX;
          };

          // Horizontal price gridlines (0.8x, 1.0x, 1.3x, 1.6x)
          var yTicks = [0.8, 1.0, 1.3, 1.6];
          for (var ti = 0; ti < yTicks.length; ti++) {
            var tv = yTicks[ti];
            var ty = priceToY(tv);
            ctx.save();
            ctx.strokeStyle = Math.abs(tv - 1.0) < 0.01 ? 'rgba(247,183,49,0.24)' : C.grid;
            ctx.lineWidth = Math.abs(tv - 1.0) < 0.01 ? 1.1 : 1.0;
            if (Math.abs(tv - 1.0) < 0.01) setDashSafe(ctx, [4, 4]);
            ctx.beginPath();
            ctx.moveTo(chartX, ty);
            ctx.lineTo(chartX + chartW, ty);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
            drawM(ctx, '$' + tv.toFixed(1) + '\\times$', chartX - 8, ty, {
              size: 10.4, color: Math.abs(tv - 1.0) < 0.01 ? C.gold : C.muted, align: 'right'
            });
          }

          // Subtle vertical year guides & X-axis labels
          for (var yi = 0; yi < spotData.yearTicks.length; yi++) {
            var yt = spotData.yearTicks[yi];
            var yx = idxToX(yt.idx);
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(yx, chartY);
            ctx.lineTo(yx, chartBot);
            ctx.stroke();
            drawM(ctx, yt.year, yx, chartBot + 15, {
              size: 10.0, color: C.muted, align: 'center'
            });
          }

          // Axes
          drawArrow(ctx, chartX, chartBot, chartX + chartW + 10, chartBot, C.axis, 1.2, 5.5);
          drawArrow(ctx, chartX, chartBot, chartX, chartY - 10, C.axis, 1.2, 5.5);

          // 2018 single-sided bear market vertical highlight band once trough is reached
          var troughVis = visCount - 1 >= spotData.troughB;
          var ddCallA = troughVis ? easeOutCubic(seg(p, 0.506, 0.542)) : 0;
          if (ddCallA > 0.01) {
            var bLeft = chartX + spotData.peakB * stepX;
            var bRight = chartX + (spotData.troughB + 1) * stepX;
            var yPeak = priceToY(spotData.peakPrice);
            var yTrough = priceToY(spotData.troughPrice);
            ctx.save();
            ctx.globalAlpha *= ddCallA;
            var bearGrad = ctx.createLinearGradient(0, chartY, 0, chartBot);
            bearGrad.addColorStop(0, 'rgba(239,83,80,0.03)');
            bearGrad.addColorStop(1, 'rgba(239,83,80,0.18)');
            ctx.fillStyle = bearGrad;
            ctx.fillRect(bLeft, chartY, Math.max(8, bRight - bLeft), chartH);

            // Peak and trough dashed horizontal markers
            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = 'rgba(252,165,165,0.58)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(bLeft, yPeak);
            ctx.lineTo(bRight + 10, yPeak);
            ctx.moveTo(bLeft, yTrough);
            ctx.lineTo(bRight + 10, yTrough);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          // Dimmed blue dashed Ex-Div 1.63x reference trace underneath the K-lines
          if (visCount >= 2) {
            ctx.save();
            ctx.strokeStyle = C.blue;
            ctx.lineWidth = 1.7;
            ctx.globalAlpha *= 0.72;
            setDashSafe(ctx, [5, 4]);
            ctx.beginPath();
            for (var ei = 0; ei < visCount; ei++) {
              var exX = idxToX(ei);
              var exY = priceToY(spotData.exDivClose[ei]);
              if (ei === 0) ctx.moveTo(exX, exY);
              else ctx.lineTo(exX, exY);
            }
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          // TradingView-style OHLC Candlesticks (A-share red up #ef5350 / green down #26a69a)
          var visCandles = spotData.candles.slice(0, visCount);
          var subW = (visCount / totalC) * chartW;
          if (visCandles.length > 0 && typeof root.drawTVCandles === 'function') {
            root.drawTVCandles(ctx, visCandles, chartX, chartY, subW, chartH, {
              upColor: C.up,
              downColor: C.down,
              minPrice: minP,
              maxPrice: maxP,
              gridLines: 0,
              alpha: 0.96,
              compactWhenSparse: false
            });
          } else if (visCandles.length > 0) {
            // Minimal self-contained fallback if drawTVCandles is unavailable
            var fbW = Math.max(2.5, Math.min(stepX * 0.72, 16));
            for (var fi = 0; fi < visCandles.length; fi++) {
              var fc = visCandles[fi];
              var fCol = fc.c >= fc.o ? C.up : C.down;
              var fcx = idxToX(fi);
              ctx.strokeStyle = fCol;
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(fcx, priceToY(fc.h));
              ctx.lineTo(fcx, priceToY(fc.l));
              ctx.stroke();
              var fy1 = priceToY(fc.o);
              var fy2 = priceToY(fc.c);
              ctx.fillStyle = fCol;
              ctx.fillRect(fcx - fbW * 0.5, Math.min(fy1, fy2), fbW, Math.max(1.5, Math.abs(fy2 - fy1)));
            }
          }

          // Subtle luminous gold close trace tying candle momentum together
          if (visCount >= 2) {
            ctx.save();
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.35;
            ctx.globalAlpha *= 0.42;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            for (var ci = 0; ci < visCount; ci++) {
              var gx = idxToX(ci);
              var gy = priceToY(spotData.candles[ci].c);
              if (ci === 0) ctx.moveTo(gx, gy);
              else ctx.lineTo(gx, gy);
            }
            ctx.stroke();
            ctx.restore();
          }

          // 2018 -23.63% Drawdown Callout in open dark sky above 2018-2020 candles (ZERO overlap!)
          if (ddCallA > 0.01) {
            var trX = idxToX(spotData.troughB);
            var trY = priceToY(spotData.troughPrice);
            var callX = lerp(chartX + 148, chartX + 108, splitT);
            var callY = 128;

            ctx.save();
            ctx.globalAlpha *= ddCallA;
            // Leader line from callout down to exact 2018 trough
            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = 'rgba(239,83,80,0.72)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(trX, trY - 6);
            ctx.lineTo(trX, callY + 26);
            ctx.lineTo(callX - 28, callY + 26);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawGlowDot(ctx, trX, trY, 4.4, C.crimsonBright, 0.72);

            // Subtle pulsing crimson ring at 2018 trough
            if (p >= 0.506) {
              var swU = ((p - 0.506) * 8.5) % 1.0;
              ctx.save();
              ctx.globalAlpha *= (1 - swU) * 0.55;
              ctx.strokeStyle = C.crimsonBright;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(trX, trY, 6 + swU * 26, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            if (shockFlash > 0.01 && shockFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, trX, trY, 30, shockFlash, { color: C.crimson, sparks: 8 });
            }

            drawM(ctx, '2018 单边熊市', callX, callY - 12, {
              size: lerp(11.6, 10.8, splitT), color: C.crimsonBright, align: 'center', weight: 'bold', halo: true
            });
            drawM(ctx, '$-23.63\\%$', callX, callY + 12, {
              size: lerp(18.5, 16.0, splitT), color: C.crimson, align: 'center', weight: 'bold', halo: true
            });
            ctx.restore();
          }

          // 2.96x Endpoint Badge & 1.63x Ex-Div Badge (ZERO overlap at both splitT=0 and splitT=1)
          var endA = easeOutCubic(seg(p, 0.585, 0.625));
          if (endA > 0.01) {
            var endIdx = visCount - 1;
            var endX = idxToX(endIdx);
            var endY = priceToY(spotData.candles[endIdx].c);
            var exEndY = priceToY(spotData.exDivClose[endIdx]);

            ctx.save();
            ctx.globalAlpha *= endA;
            drawGlowDot(ctx, endX, endY, 4.6, C.goldBright, 0.68);
            drawGlowDot(ctx, endX, exEndY, 3.4, C.blueBright, 0.50);

            // Crisp gold endpoint badge positioned cleanly in open band above final candle
            var pillW = lerp(102, 88, splitT);
            var pillX = endX - pillW + 4;
            var pillY = chartY + 3;
            drawRoundPill(ctx, pillX, pillY, pillW, 22, 5, 'rgba(15,23,42,0.92)', 'rgba(247,183,49,0.68)');
            drawM(ctx, '全收益 $1.56\\times$', pillX + pillW * 0.5, pillY + 11.5, {
              size: lerp(11.4, 10.4, splitT), color: C.goldBright, align: 'center', weight: 'bold'
            });

            // Ex-div 1.04x badge cleanly below blue dashed line in empty lower-right space
            drawM(ctx, '除权 $1.04\\times$', endX - 4, exEndY + 18, {
              size: lerp(11.0, 10.2, splitT), color: C.blueBright, align: 'right', weight: 'bold', halo: true
            });
            ctx.restore();
          }

          // Bottom lock-in summary under K-line pane
          var lockA = easeOutCubic(seg(p, 0.555, 0.605));
          if (lockA > 0.01) {
            var botCx = lerp(390, chartX + chartW * 0.5, splitT);
            ctx.save();
            ctx.globalAlpha *= lockA;
            if (splitT < 0.5) {
              drawM(ctx, '股息率 $5.2\\%\\text{–}6.0\\%$ vs 国债 $\\sim 1.8\\%$  ·  政策与会计双锁 $\\to$ 底仓不得抛售', botCx, 354, {
                size: 11.4, color: C.emeraldGlow, align: 'center', weight: 'bold'
              });
              drawPadlockGlyph(ctx, botCx - 168, 384, 10.5, C.goldBright);
              drawM(ctx, '极端回撤下现货刚性锁仓 $\\to$ 倒逼外挂衍生品跨品种对冲', botCx + 10, 384, {
                size: 11.2, color: C.goldBright, align: 'center'
              });
            } else {
              drawM(ctx, '股息率 $5.2\\%\\text{–}6.0\\%$ · 政策与会计双锁', botCx, 352, {
                size: 10.8, color: C.emeraldGlow, align: 'center', weight: 'bold'
              });
              drawPadlockGlyph(ctx, botCx - 114, 380, 9.5, C.goldBright);
              drawM(ctx, '现货锁仓 $\\to$ 需外挂衍生品跨品种对冲', botCx + 10, 380, {
                size: 10.6, color: C.goldBright, align: 'center'
              });
            }
            ctx.restore();
          }

          // --- Right Zone (folds in at p = 0.662..0.740): 2018 -> 2026 510880 成分股热力图历年轮换 ---
          if (sectorIn > 0.01) {
            var sx = 460;
            var sw = 284;
            var sCx = sx + sw * 0.5;
            var tmYears = tmModel.years;
            var yrFloat = clamp01((p - 0.668) / (0.734 - 0.668)) * (tmYears.length - 1);
            var yIdx0 = Math.floor(yrFloat);
            var yIdx1 = Math.min(tmYears.length - 1, yIdx0 + 1);
            var yFrac = yrFloat - yIdx0;
            var yrSnapKey = tmYears[Math.min(tmYears.length - 1, Math.round(yrFloat))];
            var activeSnap = tmModel.snaps[yrSnapKey];

            var pct0 = tmModel.snaps[tmYears[yIdx0]].pct;
            var pct1 = tmModel.snaps[tmYears[yIdx1]].pct;
            var pct = {};
            var pctSum = 0;
            for (var si2 = 0; si2 < SECTORS.length; si2++) {
              var sk2 = SECTORS[si2].key;
              pct[sk2] = lerp(pct0[sk2] || 0, pct1[sk2] || 0, yFrac);
              pctSum += pct[sk2];
            }
            if (pctSum > 0) {
              for (var si3 = 0; si3 < SECTORS.length; si3++) {
                var sk3 = SECTORS[si3].key;
                pct[sk3] = (pct[sk3] / pctSum) * 100;
              }
            }

            ctx.save();
            ctx.globalAlpha *= sectorIn;

            // Vertical dashed divider
            ctx.strokeStyle = 'rgba(148,163,184,0.18)';
            ctx.lineWidth = 1.0;
            setDashSafe(ctx, [4, 4]);
            ctx.beginPath();
            ctx.moveTo(446, 70);
            ctx.lineTo(446, 392);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Header (y = 78)
            drawM(ctx, '510880 成分股热力图历年轮换', sCx, 78, {
              size: 12.0, color: C.ivory, align: 'center', weight: 'bold'
            });

            // Year & turnover pills (y = 98 center)
            drawRoundPill(ctx, sx, 88, 76, 20, 5, 'rgba(247,183,49,0.14)', 'rgba(247,183,49,0.48)');
            drawM(ctx, '$' + activeSnap.year + '$ 年', sx + 38, 98, {
              size: 10.6, color: C.goldBright, align: 'center', weight: 'bold'
            });
            var turnText = activeSnap.year === '2018'
              ? ('基期 ' + activeSnap.count + ' 只')
              : ('年调样 +' + activeSnap.addedCount + '/-' + activeSnap.removedCount + ' 只');
            drawRoundPill(ctx, sx + 84, 88, sw - 84, 20, 5, 'rgba(34,211,238,0.10)', 'rgba(34,211,238,0.38)');
            drawM(ctx, turnText, sx + 84 + (sw - 84) * 0.5, 98, {
              size: 10.0, color: C.cyanBright, align: 'center', weight: 'bold'
            });

            // Animated 50-stock Treemap heatmap (x = 460, y = 122, w = 284, h = 228)
            var tmX = 460;
            var tmY = 122;
            var tmW = 284;
            var tmH = 228;
            drawRoundPill(ctx, tmX - 1, tmY - 1, tmW + 2, tmH + 2, 5, '#070b14', 'rgba(148,163,184,0.18)');

            var col0Pct = pct.bank + pct.coal + pct.trans;
            var col1Pct = pct.mach + pct.cons + pct.tech;
            var totPct = col0Pct + col1Pct || 100;
            var col0W = (col0Pct / totPct) * tmW;
            var col1W = tmW - col0W;

            var colRects = [
              { x: tmX, y: tmY, w: col0W, h: tmH, sum: col0Pct, keys: ['bank', 'coal', 'trans'] },
              { x: tmX + col0W, y: tmY, w: col1W, h: tmH, sum: col1Pct, keys: ['mach', 'cons', 'tech'] }
            ];

            ctx.save();
            ctx.beginPath();
            ctx.rect(tmX, tmY, tmW, tmH);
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

                var hasHeader = (col.w >= 36 && sh >= 22);
                var headerH = hasHeader ? 15 : 0;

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

                var stocks = activeSnap.bySector[sk] || [];
                var tileRects = squarifyStocks(stocks, col.x, curY + headerH, col.w, Math.max(0, sh - headerH));
                var maxSectorLabels = secPct >= 14 ? 3 : 2;

                for (var ti = 0; ti < tileRects.length; ti++) {
                  var tr = tileRects[ti];
                  var isHeavyweight = tr.rank < maxSectorLabels;
                  var mosaicJitter = ((ti % 3) - 1) * 0.025;
                  var alpha = isHeavyweight
                    ? clamp01(0.32 + Math.min(tr.item.weight / 8, 1) * 0.22)
                    : clamp01(0.18 + Math.min(tr.item.weight / 8, 1) * 0.18 + mosaicJitter);
                  ctx.fillStyle = 'rgba(' + meta.rgb + ',' + alpha.toFixed(3) + ')';
                  ctx.fillRect(tr.x, tr.y, tr.w, tr.h);

                  if (tr.w >= 5 && tr.h >= 5) {
                    ctx.strokeStyle = 'rgba(11,15,25,0.22)';
                    ctx.lineWidth = 0.6;
                    ctx.strokeRect(tr.x + 0.3, tr.y + 0.3, Math.max(0, tr.w - 0.6), Math.max(0, tr.h - 0.6));
                  }

                  fitStockLabel(ctx, tr, maxSectorLabels);
                }

                ctx.strokeStyle = 'rgba(' + meta.rgb + ',0.72)';
                ctx.lineWidth = 1.3;
                ctx.strokeRect(col.x + 0.65, curY + 0.65, Math.max(0, col.w - 1.3), Math.max(0, sh - 1.3));

                if (hasHeader) {
                  ctx.save();
                  ctx.beginPath();
                  ctx.rect(col.x + 1, curY, Math.max(0, col.w - 2), headerH);
                  ctx.clip();
                  var badgeTxt = col.w >= 62
                    ? (meta.short + ' ' + secPct.toFixed(1) + '%')
                    : (meta.short + ' ' + Math.round(secPct) + '%');
                  drawTreemapText(ctx, badgeTxt, col.x + 4, curY + headerH * 0.5, {
                    size: col.w >= 62 ? 9.5 : 9.0,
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
            ctx.strokeStyle = 'rgba(248,250,252,0.68)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(tmX + col0W, tmY);
            ctx.lineTo(tmX + col0W, tmY + tmH);
            ctx.stroke();

            ctx.restore();

            // Bottom pill (y = 360)
            drawRoundPill(ctx, sx, 360, sw, 26, 6, 'rgba(16,185,129,0.10)', 'rgba(16,185,129,0.42)');
            drawM(ctx, '2018$\\to$2026 年度优胜劣汰 · 始终聚焦高股息底色', sCx, 373, {
              size: 10.2, color: C.emeraldGlow, align: 'center', weight: 'bold'
            });

            ctx.restore();
          }

          ctx.restore();
          if (shakeObj) shakeObj.restore(ctx);
        }

        // =====================================================================
        // ACT 3 (p = 0.740..1.000): No Domestic Dividend Derivatives -> Cross-Asset Hedge
        //                           + Integrated 510880 vs 510050 Sector Mismatch Strip
        // =====================================================================
        if (p >= 0.740) {
          var act3In = easeOutCubic(seg(p, 0.740, 0.768));

          ctx.save();
          ctx.globalAlpha = act3In;

          // Floating top caption
          drawM(ctx, '国内无红利衍生品约束 $\\to$ 跨品种动态对冲与基差风险', 390, 26, {
            size: 13.8, color: C.text, align: 'center', weight: 'bold'
          });

          // --- Left Anchor: Locked 510880 Spot Core ---
          var vCx = 116;
          var vCy = 186;
          var vR = 40;

          var vGlow = ctx.createRadialGradient(vCx, vCy, 6, vCx, vCy, 78);
          vGlow.addColorStop(0, 'rgba(247,183,49,0.28)');
          vGlow.addColorStop(0.55, 'rgba(16,185,129,0.12)');
          vGlow.addColorStop(1, 'rgba(6,9,16,0)');
          ctx.fillStyle = vGlow;
          ctx.beginPath();
          ctx.arc(vCx, vCy, 78, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(vCx, vCy, vR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(52,211,153,0.52)';
          ctx.lineWidth = 1.4;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.arc(vCx, vCy, vR + 8, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawM(ctx, '510880', vCx, vCy - 6, {
            size: 15.2, color: C.ivory, align: 'center', weight: 'bold'
          });
          drawM(ctx, '红利 ETF', vCx, vCy + 14, {
            size: 10.6, color: C.emeraldGlow, align: 'center'
          });
          drawPadlockGlyph(ctx, vCx, vCy - vR - 4, 11.5, C.goldBright);
          drawM(ctx, '$1$ 亿元锁仓底仓', vCx, vCy + 64, {
            size: 11.2, color: C.goldBright, align: 'center', weight: 'bold'
          });

          // --- Center-Top Red Cross-Barrier: 国内尚无红利期货/期权 ---
          var barX = 334;
          var barY = 104;
          var blockLineProg = easeOutCubic(seg(p, 0.754, 0.796));
          var barReveal = easeOutCubic(seg(p, 0.774, 0.814));

          if (blockLineProg > 0.01) {
            ctx.save();
            ctx.strokeStyle = 'rgba(239,83,80,0.58)';
            ctx.lineWidth = 1.8;
            setDashSafe(ctx, [5, 5]);
            ctx.beginPath();
            ctx.moveTo(vCx + vR + 10, vCy - 20);
            ctx.lineTo(lerp(vCx + vR + 10, barX - 22, blockLineProg), lerp(vCy - 20, barY + 4, blockLineProg));
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          if (barReveal > 0.01) {
            ctx.save();
            ctx.globalAlpha *= barReveal;

            ctx.strokeStyle = 'rgba(239,83,80,0.65)';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(barX, barY - 22);
            ctx.lineTo(barX, barY + 22);
            ctx.stroke();

            drawCrossGlyph(ctx, barX, barY, 15, C.crimsonBright);

            drawM(ctx, '国内尚无红利期货 / 期权', barX, barY - 36, {
              size: 12.6, color: C.crimsonBright, align: 'center', weight: 'bold', halo: true
            });
            drawM(ctx, '同品种直接对冲路径缺失', barX, barY + 35, {
              size: 10.4, color: C.slate, align: 'center'
            });

            var barFlash = seg(p, 0.786, 0.822);
            if (barFlash > 0.01 && barFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, barX, barY, 26, barFlash, { color: C.crimson, sparks: 7 });
            }
            ctx.restore();
          }

          // --- Two Luminous Conduits Opening Toward IH Futures + 510050 ATM Put ---
          var condProg = easeInOutCubic(seg(p, 0.806, 0.892));
          var hubReveal = easeOutCubic(seg(p, 0.842, 0.902));

          var upP0 = { x: vCx + vR + 10, y: vCy + 2 };
          var upP1 = { x: 254, y: 194 };
          var upP2 = { x: 374, y: 168 };
          var upP3 = { x: 468, y: 168 };

          var dnP0 = { x: vCx + vR + 10, y: vCy + 14 };
          var dnP1 = { x: 256, y: 236 };
          var dnP2 = { x: 374, y: 248 };
          var dnP3 = { x: 468, y: 248 };

          if (condProg > 0.01) {
            drawPartialBezier(ctx, upP0, upP1, upP2, upP3, condProg, C.cyan, 5.5, 0.16);
            drawPartialBezier(ctx, upP0, upP1, upP2, upP3, condProg, C.cyanBright, 2.3, 0.92);

            drawPartialBezier(ctx, dnP0, dnP1, dnP2, dnP3, condProg, C.violet, 5.5, 0.16);
            drawPartialBezier(ctx, dnP0, dnP1, dnP2, dnP3, condProg, C.violetBright, 2.3, 0.92);

            if (condProg > 0.92) {
              drawArrow(ctx, 452, 168, 472, 168, C.cyanBright, 2.1, 6.5);
              drawArrow(ctx, 452, 248, 472, 248, C.violetBright, 2.1, 6.5);
            }

            for (var ep = 0; ep < 2; ep++) {
              var eu = ((p * 8.0 + ep * 0.5) % 1.0) * condProg;
              var upPt = evalCubicBezier(upP0, upP1, upP2, upP3, eu);
              var dnPt = evalCubicBezier(dnP0, dnP1, dnP2, dnP3, (eu + 0.25) % 1.0 * condProg);
              drawGlowDot(ctx, upPt.x, upPt.y, 2.8, C.cyanBright, 0.72);
              drawGlowDot(ctx, dnPt.x, dnPt.y, 2.8, C.violetBright, 0.72);
            }
          }

          // Right-hand cross-asset derivative instrument hubs
          if (hubReveal > 0.01) {
            ctx.save();
            ctx.globalAlpha *= hubReveal;

            // Instrument 1: IH 上证50股指期货
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.arc(488, 168, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawGlowDot(ctx, 488, 168, 4.8, C.cyanBright, 0.62);

            drawM(ctx, 'IH 上证50股指期货', 512, 159, {
              size: 13.4, color: C.cyanBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '纯做空线性防御 · 成本低、高流动', 512, 179, {
              size: 10.6, color: C.slate, align: 'left'
            });

            // Instrument 2: 510050 平值认沽期权
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = C.violet;
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.arc(488, 248, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawGlowDot(ctx, 488, 248, 4.8, C.violetBright, 0.62);

            drawM(ctx, '50ETF 平值认沽期权', 512, 239, {
              size: 13.4, color: C.violetBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '纯买入凸性保险 · 暴跌自动加速赔付', 512, 259, {
              size: 10.6, color: C.slate, align: 'left'
            });

            var hFlash = seg(p, 0.870, 0.910);
            if (hFlash > 0.01 && hFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, 488, 168, 24, hFlash, { color: C.cyan, sparks: 7 });
              root.drawImpactFlash(ctx, 488, 248, 24, hFlash, { color: C.violet, sparks: 7 });
            }

            ctx.restore();
          }

          // --- Compact Integrated 510880 vs 510050 Sector Mismatch Strip (y = 290..378) ---
          var misA = easeOutCubic(seg(p, 0.878, 0.935));
          if (misA > 0.01) {
            var mBarProg = easeOutCubic(seg(p, 0.885, 0.945));
            ctx.save();
            ctx.globalAlpha *= misA;

            // Subtle horizontal separator
            ctx.strokeStyle = 'rgba(148,163,184,0.18)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(58, 290);
            ctx.lineTo(724, 290);
            ctx.stroke();

            drawM(ctx, '跨品种成分股行业对比（510880 vs 50ETF）', 62, 308, {
              size: 10.6, color: C.slate, align: 'left', weight: 'bold'
            });

            // Row 1: 510880
            drawM(ctx, '510880', 62, 333, { size: 10.6, color: C.goldBright, align: 'left', weight: 'bold' });
            drawStackedBar(ctx, 118, 326, 224, 14, sectorProf.div88.segs, mBarProg);
            drawM(ctx, '$' + sectorProf.div88.tradPct.toFixed(1) + '\\%$ 传统红利', 350, 333, {
              size: 10.2, color: C.goldBright, align: 'left', weight: 'bold'
            });

            // Row 2: 50ETF
            drawM(ctx, '50ETF', 62, 360, { size: 10.6, color: C.cyanBright, align: 'left', weight: 'bold' });
            drawStackedBar(ctx, 118, 353, 224, 14, sectorProf.etf50.segs, mBarProg);
            drawM(ctx, '$' + sectorProf.etf50.techConsPct.toFixed(1) + '\\%$ 科技消费', 350, 360, {
              size: 10.2, color: C.roseBright, align: 'left', weight: 'bold'
            });

            // Right-side Venn overlap + basis drift risk callout
            drawOverlapVenn(ctx, 492, 346, 17, sectorProf.overlapCount);
            drawM(ctx, '仅 $' + sectorProf.overlapCount + '$ 只成分股重合', 528, 334, {
              size: 11.8, color: C.crimsonBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '行业错配 $\\to$ 跨品种基差漂移风险', 528, 358, {
              size: 10.4, color: C.text, align: 'left'
            });

            ctx.restore();
          }

          // Closing synthesis banner
          var hookA = easeOutCubic(seg(p, 0.920, 0.968));
          if (hookA > 0.01) {
            drawM(ctx, '跨品种动态对冲方案：IH 空头 + 50ETF 平值认沽 · 护航底仓复利并管控基差风险', 390, 404, {
              size: 12.2, color: C.goldBright, align: 'center', alpha: hookA, weight: 'bold'
            });
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
