"""Gate 3: Independent Forecast Validation & Calibration Metrics."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd
from scipy import stats


@dataclass(frozen=True)
class EvaluationTargets:
    """Strictly causal forward 5-day evaluation targets aligned to backtest rows."""

    dates: np.ndarray
    is_strict_oos: np.ndarray
    ret_5d_spot: np.ndarray
    ret_5d_50: np.ndarray
    rv2_5d_spot: np.ndarray
    rv2_5d_50: np.ndarray
    corr_fwd_20d: np.ndarray
    valid_indices: np.ndarray


def build_forward_targets(
    panel: pd.DataFrame,
    horizon: int = 5,
    corr_window: int = 20,
) -> EvaluationTargets:
    """Construct forward 5-day return, variance, and 20-day correlation targets.

    Drops the trailing ``horizon`` rows of the backtest window where ``t + horizon``
    is unavailable, enforcing strict ``label_horizon = 5`` target alignment.
    """
    df = panel.sort_values("date").reset_index(drop=True)
    if "is_backtest" in df.columns:
        bt_idx = np.flatnonzero(df["is_backtest"].to_numpy(dtype=bool))
    else:
        bt_idx = np.arange(len(df), dtype=int)

    n_total = len(df)
    valid_mask = (bt_idx + horizon) < n_total
    valid_pos = np.flatnonzero(valid_mask)
    eval_bt_idx = bt_idx[valid_pos]

    nav_spot = df["nav_spot"].to_numpy(dtype=float)
    nav_50 = df["nav_50"].to_numpy(dtype=float)
    r1_spot = df["ret_1d_spot"].to_numpy(dtype=float)
    r1_50 = df["ret_1d_50"].to_numpy(dtype=float)

    ret_5d_spot = np.log(nav_spot[eval_bt_idx + horizon] / nav_spot[eval_bt_idx])
    ret_5d_50 = np.log(nav_50[eval_bt_idx + horizon] / nav_50[eval_bt_idx])

    rv2_5d_spot = np.zeros(len(eval_bt_idx), dtype=float)
    rv2_5d_50 = np.zeros(len(eval_bt_idx), dtype=float)
    for j in range(1, horizon + 1):
        rv2_5d_spot += r1_spot[eval_bt_idx + j] ** 2
        rv2_5d_50 += r1_50[eval_bt_idx + j] ** 2

    corr_fwd_20d = np.full(len(eval_bt_idx), np.nan, dtype=float)
    for k, t in enumerate(eval_bt_idx):
        if t + corr_window < n_total:
            s1 = r1_spot[t + 1 : t + corr_window + 1]
            s2 = r1_50[t + 1 : t + corr_window + 1]
            if np.std(s1) > 1e-12 and np.std(s2) > 1e-12:
                corr_fwd_20d[k] = float(np.corrcoef(s1, s2)[0, 1])

    is_oos = (
        df["is_strict_oos"].to_numpy(dtype=bool)[eval_bt_idx]
        if "is_strict_oos" in df.columns
        else np.zeros(len(eval_bt_idx), dtype=bool)
    )
    dates = pd.to_datetime(df["date"]).to_numpy()[eval_bt_idx]

    return EvaluationTargets(
        dates=dates,
        is_strict_oos=is_oos,
        ret_5d_spot=ret_5d_spot,
        ret_5d_50=ret_5d_50,
        rv2_5d_spot=rv2_5d_spot,
        rv2_5d_50=rv2_5d_50,
        corr_fwd_20d=corr_fwd_20d,
        valid_indices=valid_pos,
    )


def compute_qlike(var_real: np.ndarray, var_pred: np.ndarray, eps: float = 1e-12) -> np.ndarray:
    """Compute element-wise QLIKE loss: r/p - ln(r/p) - 1 (minimized at r == p)."""
    r = np.maximum(np.asarray(var_real, dtype=float), eps)
    p = np.maximum(np.asarray(var_pred, dtype=float), eps)
    ratio = r / p
    return ratio - np.log(ratio) - 1.0


def diebold_mariano_hac(
    loss_a: np.ndarray,
    loss_b: np.ndarray,
    lags: int = 5,
) -> tuple[float, float]:
    """Two-sided Diebold-Mariano test with Newey-West HAC variance (Bartlett kernel).

    Negative ``t_stat`` indicates ``loss_a < loss_b`` (model A outperforms model B).
    """
    d = np.asarray(loss_a, dtype=float) - np.asarray(loss_b, dtype=float)
    d = d[np.isfinite(d)]
    n = len(d)
    if n < 5:
        return float("nan"), float("nan")

    d_bar = float(np.mean(d))
    dc = d - d_bar
    gamma0 = float(np.dot(dc, dc) / n)
    omega_sq = gamma0
    max_lag = min(lags, n - 1)
    for k in range(1, max_lag + 1):
        weight = 1.0 - k / (max_lag + 1.0)
        gamma_k = float(np.dot(dc[k:], dc[:-k]) / n)
        omega_sq += 2.0 * weight * gamma_k

    if omega_sq <= 1e-30:
        if abs(d_bar) <= 1e-15:
            return 0.0, 1.0
        return (-1e9 if d_bar < 0.0 else 1e9), 0.0

    se = float(np.sqrt(omega_sq / n))
    t_stat = d_bar / se
    p_val = float(2.0 * stats.t.sf(abs(t_stat), df=n - 1))
    return float(t_stat), p_val


def kupiec_pof_test(exceedances: np.ndarray, alpha: float = 0.05) -> tuple[float, float]:
    """Kupiec Proportion of Failures (POF) likelihood-ratio test for VaR calibration."""
    exc = np.asarray(exceedances, dtype=bool)
    n = len(exc)
    if n == 0:
        return float("nan"), float("nan")
    x = int(np.sum(exc))
    p_hat = x / n

    def _log_lik(p: float, successes: int, total: int) -> float:
        ll = 0.0
        if successes > 0:
            ll += successes * np.log(max(p, 1e-15))
        if total - successes > 0:
            ll += (total - successes) * np.log(max(1.0 - p, 1e-15))
        return float(ll)

    ll_null = _log_lik(alpha, x, n)
    ll_alt = _log_lik(p_hat, x, n)
    lr_pof = max(0.0, -2.0 * (ll_null - ll_alt))
    p_val = float(stats.chi2.sf(lr_pof, df=1))
    return float(lr_pof), p_val


def christoffersen_independence_test(exceedances: np.ndarray) -> tuple[float, float]:
    """Christoffersen first-order Markov independence test for VaR exceedances."""
    exc = np.asarray(exceedances, dtype=int)
    if len(exc) < 4:
        return float("nan"), float("nan")

    prev = exc[:-1]
    curr = exc[1:]
    n00 = int(np.sum((prev == 0) & (curr == 0)))
    n01 = int(np.sum((prev == 0) & (curr == 1)))
    n10 = int(np.sum((prev == 1) & (curr == 0)))
    n11 = int(np.sum((prev == 1) & (curr == 1)))

    total = n00 + n01 + n10 + n11
    if total == 0 or (n01 + n11) == 0 or (n00 + n10) == 0:
        return 0.0, 1.0

    pi = (n01 + n11) / total
    pi0 = n01 / (n00 + n01) if (n00 + n01) > 0 else 0.0
    pi1 = n11 / (n10 + n11) if (n10 + n11) > 0 else 0.0

    def _term(cnt: int, prob: float) -> float:
        return float(cnt * np.log(max(prob, 1e-15))) if cnt > 0 else 0.0

    ll_ind = _term(n00 + n10, 1.0 - pi) + _term(n01 + n11, pi)
    ll_markov = (
        _term(n00, 1.0 - pi0)
        + _term(n01, pi0)
        + _term(n10, 1.0 - pi1)
        + _term(n11, pi1)
    )
    lr_ind = max(0.0, -2.0 * (ll_ind - ll_markov))
    p_val = float(stats.chi2.sf(lr_ind, df=1))
    return float(lr_ind), p_val


def compute_empirical_crps(scenarios: np.ndarray, observations: np.ndarray) -> np.ndarray:
    """Compute exact empirical CRPS for each row of ``(N, S)`` scenarios vs ``(N,)`` obs."""
    x = np.sort(np.asarray(scenarios, dtype=float), axis=1)
    y = np.asarray(observations, dtype=float)[:, None]
    n_scen = x.shape[1]

    term1 = np.mean(np.abs(x - y), axis=1)
    weights = (2.0 * np.arange(1, n_scen + 1) - n_scen - 1.0) / (n_scen * n_scen)
    term2 = np.sum(x * weights[None, :], axis=1)
    return np.maximum(term1 - term2, 0.0)


def compute_var_cvar_calibration(
    scenarios: np.ndarray,
    realized_returns: np.ndarray,
    alpha: float = 0.05,
    block_step: int = 5,
) -> dict[str, float]:
    """Compute 95% VaR exceedance, Kupiec POF, Christoffersen IND, and CVaR ratio."""
    scen = np.asarray(scenarios, dtype=float)
    real = np.asarray(realized_returns, dtype=float)

    var_q = np.quantile(scen, alpha, axis=1)
    exceed = real < var_q

    cvar_pred = np.empty(len(real), dtype=float)
    for i in range(len(real)):
        tail = scen[i][scen[i] <= var_q[i]]
        cvar_pred[i] = -float(np.mean(tail)) if len(tail) > 0 else -float(var_q[i])

    lr_pof, p_pof = kupiec_pof_test(exceed, alpha=alpha)
    lr_ind, p_ind = christoffersen_independence_test(exceed)

    # Non-overlapping block series respecting label_horizon=5
    exceed_blk = exceed[::block_step]
    _blk_lr_pof, blk_p_pof = kupiec_pof_test(exceed_blk, alpha=alpha)
    blk_lr_ind, blk_p_ind = christoffersen_independence_test(exceed_blk)

    if np.any(exceed):
        real_shortfall = -float(np.mean(real[exceed]))
        pred_cvar_on_exc = float(np.mean(cvar_pred[exceed]))
        cvar_ratio = real_shortfall / max(pred_cvar_on_exc, 1e-12)
    else:
        cvar_ratio = 0.0

    return {
        "var95_exceed_pct": float(np.mean(exceed) * 100.0),
        "kupiec_pof_lr": lr_pof,
        "kupiec_pof_p": p_pof,
        "christoffersen_ind_lr": lr_ind,
        "christoffersen_ind_p": p_ind,
        "block5d_var95_exceed_pct": float(np.mean(exceed_blk) * 100.0),
        "block5d_kupiec_pof_p": blk_p_pof,
        "block5d_christoffersen_ind_lr": blk_lr_ind,
        "block5d_christoffersen_ind_p": blk_p_ind,
        "cvar95_ratio": float(cvar_ratio),
    }


def evaluate_model_slice(
    scen_slice: np.ndarray,
    ret_spot: np.ndarray,
    ret_50: np.ndarray,
    rv2_spot: np.ndarray,
    rv2_50: np.ndarray,
    corr_fwd_20d: np.ndarray,
    asset: str = "spot",
    block_step: int = 5,
) -> dict[str, Any]:
    """Evaluate a single model's scenarios on a given sample slice."""
    col = 0 if asset == "spot" else 1
    scen_r = np.asarray(scen_slice[:, :, col], dtype=float)
    real_r = np.asarray(ret_spot if asset == "spot" else ret_50, dtype=float)
    real_var = np.asarray(rv2_spot if asset == "spot" else rv2_50, dtype=float)

    pred_var = np.maximum(np.var(scen_r, axis=1, ddof=1), 1e-12)
    mse = float(np.mean((pred_var - real_var) ** 2))
    mae = float(np.mean(np.abs(pred_var - real_var)))
    qlike_vec = compute_qlike(real_var, pred_var)
    qlike = float(np.mean(qlike_vec))

    crps = float(np.mean(compute_empirical_crps(scen_r, real_r)))
    calib = compute_var_cvar_calibration(scen_r, real_r, alpha=0.05, block_step=block_step)

    # Cross-asset correlation error
    s0 = scen_slice[:, :, 0].astype(float)
    s1 = scen_slice[:, :, 1].astype(float)
    pred_corr = np.array(
        [
            np.corrcoef(s0[i], s1[i])[0, 1]
            if (np.std(s0[i]) > 1e-12 and np.std(s1[i]) > 1e-12)
            else 0.0
            for i in range(len(s0))
        ],
        dtype=float,
    )
    corr_mask = np.isfinite(corr_fwd_20d) & np.isfinite(pred_corr)
    if np.any(corr_mask):
        corr_diff = pred_corr[corr_mask] - corr_fwd_20d[corr_mask]
        corr_mae = float(np.mean(np.abs(corr_diff)))
        corr_rmse = float(np.sqrt(np.mean(corr_diff**2)))
    else:
        corr_mae = float("nan")
        corr_rmse = float("nan")

    return {
        "n_obs": len(real_r),
        "mse": mse,
        "mae": mae,
        "qlike": qlike,
        "crps": crps,
        "corr_mae": corr_mae,
        "corr_rmse": corr_rmse,
        **calib,
        "_qlike_series": qlike_vec,
        "_mse_series": (pred_var - real_var) ** 2,
    }


def evaluate_all_models(
    scenarios_by_model: dict[str, np.ndarray],
    targets: EvaluationTargets,
    mask: np.ndarray,
    sample_name: str,
    asset: str = "spot",
    hac_lags: int = 5,
    block_step: int = 5,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Evaluate SAA, GJR-GARCH, and Chronos-Bolt on ``mask`` and run DM tests."""
    idx = np.flatnonzero(mask)
    rows: list[dict[str, Any]] = []
    loss_store: dict[str, tuple[np.ndarray, np.ndarray]] = {}

    for model_name, full_scen in scenarios_by_model.items():
        scen_eval = full_scen[targets.valid_indices][idx]
        res = evaluate_model_slice(
            scen_slice=scen_eval,
            ret_spot=targets.ret_5d_spot[idx],
            ret_50=targets.ret_5d_50[idx],
            rv2_spot=targets.rv2_5d_spot[idx],
            rv2_50=targets.rv2_5d_50[idx],
            corr_fwd_20d=targets.corr_fwd_20d[idx],
            asset=asset,
            block_step=block_step,
        )
        loss_store[model_name] = (res.pop("_qlike_series"), res.pop("_mse_series"))
        rows.append({"sample": sample_name, "asset": asset, "model": model_name, **res})

    dm_pairs = [
        ("Chronos-Bolt", "SAA"),
        ("Chronos-Bolt", "GJR-GARCH"),
        ("GJR-GARCH", "SAA"),
    ]
    dm_rows: list[dict[str, Any]] = []
    for m_a, m_b in dm_pairs:
        if m_a in loss_store and m_b in loss_store:
            q_a, m_loss_a = loss_store[m_a]
            q_b, m_loss_b = loss_store[m_b]
            t_q, p_q = diebold_mariano_hac(q_a, q_b, lags=hac_lags)
            t_m, p_m = diebold_mariano_hac(m_loss_a, m_loss_b, lags=hac_lags)
            dm_rows.append(
                {
                    "sample": sample_name,
                    "asset": asset,
                    "model_a": m_a,
                    "model_b": m_b,
                    "dm_t_qlike": t_q,
                    "dm_p_qlike": p_q,
                    "dm_t_mse": t_m,
                    "dm_p_mse": p_m,
                }
            )

    return pd.DataFrame(rows), pd.DataFrame(dm_rows)
