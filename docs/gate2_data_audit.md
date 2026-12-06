# Gate 2: Real Derivatives Data Cleaning & Audit Report

## 1. IH Futures (`CCFX/IH`)
- Contracts cleaned: 140 (11084 rows)
- Continuous series rows: 2660 (`2015-04-16` to `2026-03-26`)
- Rollover events (`TTE <= 5`): 131
- Max `|ih_ret_1d|`: 0.111828 (threshold `< 0.12`)
- Mean term carry `(F_front - F_back)/F_front`: 0.003027
- Mean 20d ADV (contracts): 32934.7

## 1b. IF Futures (`CCFX/IF`)
- Contracts cleaned: 200 (15928 rows)
- Continuous series rows: 3453 (`2012-01-04` to `2026-03-26`)
- Rollover events (`TTE <= 5`): 171
- Max `|if_ret_1d|`: 0.102269 (threshold `< 0.12`)
- Mean term carry `(F_front - F_back)/F_front`: 0.003178
- Mean 20d ADV (contracts): 211460.0

## 2. 50ETF Options & IV (`收盘价口径` + `结算价口径`)
- Total option rows: 306480 (2701 dates, `2015-02-10` to `2026-03-26`)
- IV outlier rows flagged: 172 (0.056%)
- Daily ATM IV rows: 2701 (nulls: 0)

## 3. Monthly-Locked ATM Put Schedule
- Schedule rows: 2701 (roll events: 143)
- Price sources: close=2701, settle=0, bs_fallback=0 (0.0000%, threshold `< 1.0%`; note: `0.00%` on `atm_put_schedule` vs `0.42%` [11/2,649 days, 11/140 roll exits] when closing old ITM contracts on vendor missing-quote days)
- Adjusted (`M`/`A`) contract days tracked: 230 (note: vendor option Excel metadata backfills post-ex-dividend `contract_unit` onto pre-ex-dividend history, introducing a ~`0.004%/yr` micro-impact; `opt_unit` is used for `c_put` fee normalization and `part_put` ADV capacity calculation).
- ADV Capacity & Participation Note (100M CNY notional): `IH` futures max ADV participation `<= 9.6%` (0 violations full-sample), and Strict OOS (`2024–2026`) max ADV participation across ALL instruments `<= 5.3%` at representative `alpha=10.0` and `<= 8.8%` across the entire frontier `alpha in [0, 200]` (always `< 10%`, 0 violations). In the 2015–2017 early 50ETF option market (`atm_put_adv_20d` ~1,143–3,467 contracts), 100M CNY notional exceeds 10% ADV (realistic early-market capacity ~10M CNY).

## 4. Cross-Validation vs `上证50etf期权日线.xlsx`
- Validation source rows: 340172
- Duplicate `(trade_date, security_id)` rows in validation source: 98
- Zero/non-positive IV rows in validation source: 23434
- Missing dates in validation source: 2 ['2025-09-19', '2025-12-04']
- Overlap matched rows: 299731
- Close price exact match rate (`<= 1e-4`): 1.000000
- Close price mean abs diff: 0.000000e+00
