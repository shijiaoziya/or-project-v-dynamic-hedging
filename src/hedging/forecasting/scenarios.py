"""Scenario generators: Historical SAA and Paired Filtered Historical Simulation."""

import numpy as np
import pandas as pd

from hedging.forecasting.volatility import (
    ewma_vol_5d_series,
    forecast_chronos_bolt_5d_vol,
)


def _extract_sigma_and_dlog(panel: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    """Use causal ATM Put IV anchor when available, else fallback to rv_20d_50_ann."""
    if "iv_atm_put" in panel.columns:
        iv_s = panel["iv_atm_put"].astype(float)
        dlog_s = np.log(iv_s / iv_s.shift(5))
        return iv_s.to_numpy(dtype=float), dlog_s.to_numpy(dtype=float)
    return (
        panel["rv_20d_50_ann"].to_numpy(dtype=float),
        panel["dlog_vol_50"].to_numpy(dtype=float),
    )


def _validate_scenario_vol_pool(
    sig_50: np.ndarray,
    dlog_vol: np.ndarray,
    bt_idx: np.ndarray,
    residual_window: int,
) -> None:
    """Enforce zero NaN / zero seam fallback across every 500-day backtest pool."""
    for t in bt_idx:
        t_int = int(t)
        start = max(25, t_int - residual_window + 1)
        if not np.isfinite(sig_50[t_int]):
            raise ValueError(f"Non-finite sig_50 at backtest index {t_int} (zero IV fallback enforced).")
        if not np.isfinite(dlog_vol[start : t_int + 1]).all():
            raise ValueError(
                f"Non-finite dlog_vol in pool [{start}, {t_int}] (zero IV seam fallback enforced)."
            )


def generate_saa_scenarios(
    panel: pd.DataFrame,
    backtest_indices: np.ndarray,
    n_scenarios: int = 300,
    residual_window: int = 500,
    seed: int = 42,
    vol_floor: float = 0.05,
) -> np.ndarray:
    """Generate (N_bt, S, 3) scenarios by direct empirical sampling [r_spot, r_50, sigma_50_next]."""
    r_spot = panel["ret_5d_spot"].to_numpy(dtype=float)
    r_50 = panel["ret_5d_50"].to_numpy(dtype=float)
    sig_50, dlog_vol = _extract_sigma_and_dlog(panel)

    bt_idx = np.asarray(backtest_indices, dtype=int)
    _validate_scenario_vol_pool(sig_50, dlog_vol, bt_idx, residual_window)
    rng = np.random.default_rng(seed)
    out = np.empty((len(bt_idx), n_scenarios, 3), dtype=np.float32)

    for pos, t in enumerate(bt_idx):
        start = max(25, t - residual_window + 1)
        pool_idx = np.arange(start, t + 1)
        sampled = rng.choice(pool_idx, size=n_scenarios, replace=True)
        out[pos, :, 0] = r_spot[sampled]
        out[pos, :, 1] = r_50[sampled]
        out[pos, :, 2] = np.clip(sig_50[t] * np.exp(dlog_vol[sampled]), vol_floor, 1.5)

    return out


def generate_paired_fhs_scenarios(
    panel: pd.DataFrame,
    backtest_indices: np.ndarray,
    vol_spot_pred: np.ndarray,
    vol_50_pred: np.ndarray,
    ex_ante_vol_spot: np.ndarray,
    ex_ante_vol_50: np.ndarray,
    n_scenarios: int = 300,
    residual_window: int = 500,
    seed: int = 42,
    vol_floor: float = 0.05,
) -> np.ndarray:
    """Generate (N_bt, S, 3) joint scenarios via paired ex-ante standardized residuals."""
    r_spot = panel["ret_5d_spot"].to_numpy(dtype=float)
    r_50 = panel["ret_5d_50"].to_numpy(dtype=float)
    sig_50, dlog_vol = _extract_sigma_and_dlog(panel)

    ex_spot = np.asarray(ex_ante_vol_spot, dtype=float)
    ex_50 = np.asarray(ex_ante_vol_50, dtype=float)
    n_total = len(r_spot)

    # Strictly ex-ante standardization: tau's 5-day return divided by (tau - 5)'s volatility.
    z_spot = np.full(n_total, np.nan, dtype=float)
    z_50 = np.full(n_total, np.nan, dtype=float)
    z_spot[5:] = np.clip(r_spot[5:] / np.maximum(ex_spot[:-5], 1e-4), -8.0, 8.0)
    z_50[5:] = np.clip(r_50[5:] / np.maximum(ex_50[:-5], 1e-4), -8.0, 8.0)

    bt_idx = np.asarray(backtest_indices, dtype=int)
    _validate_scenario_vol_pool(sig_50, dlog_vol, bt_idx, residual_window)
    rng = np.random.default_rng(seed)
    out = np.empty((len(bt_idx), n_scenarios, 3), dtype=np.float32)

    for pos, t in enumerate(bt_idx):
        start = max(25, t - residual_window + 1)
        pool_idx = np.arange(start, t + 1)
        sampled = rng.choice(pool_idx, size=n_scenarios, replace=True)

        out[pos, :, 0] = z_spot[sampled] * float(vol_spot_pred[pos])
        out[pos, :, 1] = z_50[sampled] * float(vol_50_pred[pos])
        out[pos, :, 2] = np.clip(sig_50[t] * np.exp(dlog_vol[sampled]), vol_floor, 1.5)

    return out


def build_causal_if_scenarios(
    full_panel: pd.DataFrame,
    bt_panel: pd.DataFrame,
    scenarios_50: np.ndarray,
    seed: int = 42,
    resid_window: int = 500,
    ewma_lambda: float = 0.94,
    context_window: int = 252,
    model_id: str = "amazon/chronos-bolt-tiny",
) -> np.ndarray:
    """Build strictly causal 5-day IF log-return scenarios via 3-asset Paired FHS.

    2026-12-06 MEDIUM-2 定案：与 IH/510880/510050 完全统一，采用 Chronos-Bolt-Tiny
    对 IF 5 日已实现波动率 log_rv_5d_if 进行严格因果预测，结合 EWMA 事前标准化残差
    与完全相同的随机种子和历史残差索引池成对抽样，确保 (r_spot, r_50, r_if)
    跨资产相关性与严格因果截断不变性。
    """
    fp = full_panel.sort_values("date").reset_index(drop=True)
    fp_dates = pd.to_datetime(fp["date"]).to_numpy()
    bt_dates = pd.to_datetime(bt_panel["date"]).to_numpy()
    bt_indices = np.searchsorted(fp_dates, bt_dates)

    r5_if_log = np.log1p(np.maximum(fp["if_ret_5d"].to_numpy(dtype=float), -0.99))
    r1_if_log = np.log1p(np.maximum(fp["if_ret_1d"].to_numpy(dtype=float), -0.99))
    ex_vol_if = ewma_vol_5d_series(r1_if_log, lam=ewma_lambda)

    rv_5d_if = pd.Series(r1_if_log).pow(2).rolling(5).sum().pow(0.5).clip(lower=1e-4)
    log_rv_5d_if = np.log(rv_5d_if).to_numpy(dtype=np.float32)
    chronos_vol_if = forecast_chronos_bolt_5d_vol(
        log_rv_5d_if,
        bt_indices,
        context_window=context_window,
        model_id=model_id,
    )

    z_if = np.full(len(fp), np.nan, dtype=float)
    z_if[5:] = np.clip(r5_if_log[5:] / np.maximum(ex_vol_if[:-5], 1e-4), -8.0, 8.0)

    n_bt, n_scen, _ = scenarios_50.shape
    if_scen = np.empty((n_bt, n_scen), dtype=float)
    rng = np.random.default_rng(seed)

    for pos, t in enumerate(bt_indices):
        start = max(25, int(t) - resid_window + 1)
        pool_idx = np.arange(start, int(t) + 1)
        sampled = rng.choice(pool_idx, size=n_scen, replace=True)
        z_sampled = np.nan_to_num(z_if[sampled], nan=0.0)
        if_scen[pos, :] = z_sampled * float(chronos_vol_if[pos])

    return if_scen
