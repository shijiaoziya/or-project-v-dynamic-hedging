"""Scenario generators: Historical SAA and Paired Filtered Historical Simulation."""

import numpy as np
import pandas as pd


def _extract_sigma_and_dlog(panel: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    """Use causal ATM Put IV anchor when available, else fallback to rv_20d_50_ann."""
    if "iv_atm_put" in panel.columns and panel["iv_atm_put"].notna().any():
        sig_s = panel["iv_atm_put"].fillna(panel["rv_20d_50_ann"]).astype(float)
        dlog_s = np.log(sig_s / sig_s.shift(5))
        dlog_s = dlog_s.fillna(panel["dlog_vol_50"].astype(float))
        return sig_s.to_numpy(dtype=float), dlog_s.to_numpy(dtype=float)
    return (
        panel["rv_20d_50_ann"].to_numpy(dtype=float),
        panel["dlog_vol_50"].to_numpy(dtype=float),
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
