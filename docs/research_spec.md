# Project V Research Specification & Stage-Gate Criteria

Pre-registered per `ml4t-strategy-workflow` (Stage 1) and `ml4t-case-study-pipeline`.

## 1. Core Hypothesis & Economic Mechanism
- **Spot Base**: Huatai-PineBridge SSE Dividend ETF (`510880`, dividend-reinvested cumulative NAV), 100% notional spot exposure + 30% max derivative margin buffer.
- **Hedging Instruments**:
  1. CFFEX SSE 50 Index Futures (`IH`), pure defensive bounds `[-1.0, 0.0]`, 12% initial margin rate, 300 RMB/point multiplier.
  2. SSE 50ETF Near-Month ATM Put Option (`510050`), long-only bounds `[0.0, 1.0]`, monthly locked contract `(K, T)` with forced rollover at `trading_days_to_expiry <= 5`.
- **Mechanism**: Daily-rebalanced 5-trading-day forward risk horizon (`forecast_horizon_days = 5`). Volatility forecasts (`SAA`, `GJR-GARCH(1,1)-t`, `Chronos-Bolt-Tiny`) drive 300 paired Filtered Historical Simulation (FHS) scenarios anchored to real ATM implied volatility. Rolling convex optimization (`Min-Variance`, `Lower Semi-Variance`, `95% CVaR`) trades off ex-ante portfolio risk against explicit $L_1$ transaction & market-impact costs to improve risk-adjusted returns and compress left-tail drawdowns.
- **Mainline & Extensions**:
  - **Mainline DRO-CVaR**: Wasserstein Distributionally Robust Optimization ($\rho \|x_t\|_2$, default $\rho = 0.05$) promoted to core mainline alongside `No Hedge`, `Dynamic Beta-Delta`, `SAA + MV`, `GJR-GARCH + MV`, `Chronos-Bolt + MV`, `Chronos-Bolt + SemiVar`, and `Chronos-Bolt + CVaR`.
  - **M6a**: Wasserstein DRO sensitivity sweep ($\rho \in \{0.0, 0.005, 0.01, 0.02, 0.05\}$).
  - **M6d**: Futures underlying comparison (`IH + Put` vs `IF + Put` vs `IH + IF + Put`) using real `IF` returns, rollovers, and ADV liquidity constraints with strictly causal `Chronos-Bolt + Paired FHS` IF scenario construction (identical methodology to `IH`).
  - **M7**: Multivariate `Chronos-2` Zero-Shot and 9-fold rolling LoRA ablation (`2018-01-02` – `2026-03-26`).

## 2. Canonical Sample Windows (100% Real 4-Source Overlap, 0% IV Seam Fallback)
- **Warmup Window**: `2012-01-04` to `2017-12-29` (spot/50ETF volatility, residual warmup, and 500-day real IV pool warmup; real ATM Put IV starts `2015-02-10`).
- **Full Real Backtest Window**: `2018-01-02` to `2026-03-26` (**1,995 trading days**; 100% overlap across spot, IH/IF futures, and 50ETF option/IV data with **0% IV seam fallback** across every 500-day residual pool).
- **Strict Single-Use Holdout OOS**: `2024-01-02` to `2026-03-26` (**538 trading days**).
- **Regime / Stress Subperiods**:
  - `bear_2018`: `2018-01-02` – `2018-12-28`
  - `covid_divergence_2020`: `2020-01-02` – `2020-12-31`
  - `dividend_alpha_2022_2023`: `2022-01-04` – `2023-12-29`
  - `rally_and_oos_2024_2026`: `2024-01-02` – `2026-03-26`

## 3. Quantitative Stage-Gate Acceptance Criteria

### Gate 2: Real Derivatives Data Cleaning & Alignment (`ml4t-canonical-schema`, `ml4t-continuous-futures`, `ml4t-data-leakage`)
- `1,995` backtest days (`2018-01-02` – `2026-03-26`) with **0 missing days**, **0 NaNs**, **0% IV seam fallback**, and no calendar gaps > 2 trading days.
- Continuous IH futures return `ih_ret_1d` free of rollover price-jump artifacts (`|ih_ret_1d| < 0.12`, computed on same-contract close on roll days).
- 50ETF option `M`/`A` ex-dividend adjusted contracts tracked via `option_close_price * contract_unit`; `opt_unit` (vendor-backfilled ex-dividend multiplier, ~`0.004%/yr` micro-impact) is used for `c_put` fee normalization and `part_put` ADV capacity calculation. BS fallback rate `< 1%`: `0.00%` (`0/2,701`) on `atm_put_schedule` and `0.42%` (`11/2,649` days, `11/140` roll exits) when closing old ITM contracts on vendor missing-quote days.
- Strict causal backward-only rolling features/ADV (zero look-ahead leakage).

### Gate 3: Independent Forecast Validation (`ml4t-walk-forward-cv`, `ml4t-purging-embargo`)
- Evaluated at 5-day horizon (`purge = 5`, `embargo = 1`, Newey-West HAC `lags = 5` / non-overlapping blocks).
- Report MSE, MAE, QLIKE + Diebold-Mariano test vs `SAA` & `GJR-GARCH` against realized 5-day variance $\text{RV}_{5,t+5}^2$.
- Report 95% VaR exceedance rate + Kupiec POF & Christoffersen independence tests, 95% CVaR calibration ratio, CRPS, and cross-asset correlation error across full sample, 5 regimes, and strict 2024–2026 OOS.

### Gate 4: Backtest, Cost Model & Extensions (`ml4t-cost-model`, `ml4t-risk-metrics`)
- Full transaction + half-spread + square-root market impact ($\eta \sigma_t \sqrt{\max(\text{participation}, 0)}$), plus zero-cost, 2x-cost, and VRP (`vrp_spread in {0.02, 0.04}`) sensitivity runs. Under 100M CNY notional, `IH` futures max ADV participation is `<= 9.6%` (0 violations full-sample), and Strict OOS (`2024–2026`) max ADV participation across ALL instruments is `<= 5.3%` at representative `alpha=10.0` and `<= 8.8%` across the entire frontier `alpha in [0, 200]` (always `< 10%`, 0 violations); in the 2015–2017 early 50ETF option market (`atm_put_adv_20d` ~1,143–3,467 contracts), 100M CNY notional exceeds 10% ADV (realistic early-market capacity ~10M CNY).
- Fund conservation error `< 1e-10`; No-Hedge exact match with `510880` `< 1e-10`; 0 solver failures or NaNs across all 8 mainline strategies, efficient frontier, M6a/M6d extensions, and M7 ablation.
- Report Sharpe, Sortino, Calmar, Max DD & duration, historical VaR(95%), CVaR(95%), turnover, and cost drag.

### Gate 5: Overfitting & Statistical Audit (`ml4t-backtest-overfitting`, `ml4t-deflated-sharpe`, `ml4t-data-leakage`)
- Log all trials `N` across M5 + M6; compute per-period **Deflated Sharpe Ratio (DSR)** and $E[\max\text{SR}]$ Haircut, CSCV **Probability of Backtest Overfitting (PBO)** (`n_groups = 8, n_test_groups = 4, embargo = 5`, target `PBO < 0.50`), and Benjamini-Hochberg FDR (`alpha = 0.05`).
- Red-flag investigation triggered if any daily strategy exhibits annualized Sharpe > 2.0 or IS/OOS performance gap < 5%.
