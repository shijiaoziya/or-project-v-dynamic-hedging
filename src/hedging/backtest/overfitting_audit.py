"""Gate 5 statistical overfitting audit: DSR, CSCV-PBO, and Benjamini-Hochberg FDR."""

from __future__ import annotations

from itertools import combinations
from typing import Any

import numpy as np
from scipy import stats


def compute_per_period_sr_stats(returns: np.ndarray) -> dict[str, float]:
    """Compute per-period Sharpe ratio, skewness, raw kurtosis, and non-normal SR SE."""
    r = np.asarray(returns, dtype=float)
    r = r[np.isfinite(r)]
    n_obs = len(r)
    if n_obs < 3:
        return {
            "n_obs": float(n_obs),
            "sr_period": 0.0,
            "sr_ann": 0.0,
            "skew": 0.0,
            "kurtosis_raw": 3.0,
            "kurtosis_excess": 0.0,
            "sr_se": 1.0,
        }

    std = float(np.std(r, ddof=1))
    if std <= 1e-12:
        return {
            "n_obs": float(n_obs),
            "sr_period": 0.0,
            "sr_ann": 0.0,
            "skew": 0.0,
            "kurtosis_raw": 3.0,
            "kurtosis_excess": 0.0,
            "sr_se": 1.0,
        }

    sr_period = float(np.mean(r) / std)
    sr_ann = float(sr_period * np.sqrt(252.0))
    skew = float(stats.skew(r, bias=False))
    kurt_raw = float(stats.kurtosis(r, fisher=False, bias=False))
    kurt_excess = kurt_raw - 3.0

    # Bailey & Lopez de Prado (2014) non-normal per-period Sharpe SE
    var_sr = (1.0 - skew * sr_period + ((kurt_raw - 1.0) / 4.0) * (sr_period ** 2)) / float(
        n_obs - 1
    )
    sr_se = float(np.sqrt(max(var_sr, 1e-16)))

    return {
        "n_obs": float(n_obs),
        "sr_period": sr_period,
        "sr_ann": sr_ann,
        "skew": skew,
        "kurtosis_raw": kurt_raw,
        "kurtosis_excess": kurt_excess,
        "sr_se": sr_se,
    }


def expected_max_sharpe(n_trials: int, sr_std: float) -> float:
    """Compute E[max SR] under the null using Euler-Mascheroni approximation."""
    if n_trials <= 1 or sr_std <= 0.0:
        return 0.0
    euler_gamma = float(np.euler_gamma)
    z1 = float(stats.norm.ppf(1.0 - 1.0 / float(n_trials)))
    z2 = float(stats.norm.ppf(1.0 - 1.0 / (float(n_trials) * np.e)))
    return float(sr_std * ((1.0 - euler_gamma) * z1 + euler_gamma * z2))


def deflated_sharpe_ratio(
    observed_sr: float,
    n_trials: int,
    sr_std: float,
    n_obs: int,
    skew: float = 0.0,
    kurtosis_raw: float = 3.0,
) -> dict[str, float]:
    """Compute Deflated Sharpe Ratio (DSR) and E[max SR] haircut on per-period SR."""
    e_max_sr = expected_max_sharpe(n_trials=n_trials, sr_std=sr_std)
    var_sr = (
        1.0 - skew * observed_sr + ((kurtosis_raw - 1.0) / 4.0) * (observed_sr ** 2)
    ) / float(max(n_obs - 1, 1))
    sr_se = float(np.sqrt(max(var_sr, 1e-16)))

    haircut_sr = float(observed_sr - e_max_sr)
    z_dsr = float(haircut_sr / sr_se)
    dsr = float(stats.norm.cdf(z_dsr))
    psr = float(stats.norm.cdf(observed_sr / sr_se))
    p_value = float(1.0 - psr)

    return {
        "observed_sr_period": float(observed_sr),
        "e_max_sr_period": e_max_sr,
        "haircut_sr_period": haircut_sr,
        "sr_se": sr_se,
        "z_dsr": z_dsr,
        "dsr": dsr,
        "psr": psr,
        "p_value": p_value,
    }


def compute_cscv_pbo(
    return_matrix: np.ndarray,
    n_groups: int = 8,
    n_test_groups: int = 4,
    embargo: int = 5,
) -> dict[str, float]:
    """Compute Combinatorially Symmetric Cross-Validation (CSCV) PBO with embargo."""
    mat = np.asarray(return_matrix, dtype=float)
    if mat.ndim != 2:
        raise ValueError("return_matrix must be 2D of shape (n_days, n_trials)")
    n_days, n_trials = mat.shape
    if n_trials < 2:
        raise ValueError("Need at least 2 trials to compute PBO")

    groups = np.array_split(np.arange(n_days), n_groups)
    rel_ranks: list[float] = []
    best_oos_srs: list[float] = []

    for test_g in combinations(range(n_groups), n_test_groups):
        test_set = set(test_g)
        test_idx = np.concatenate([groups[g] for g in test_g])

        # Apply embargo around every test block boundary in the training set.
        excluded = np.zeros(n_days, dtype=bool)
        for g in test_g:
            g_start = int(groups[g][0])
            g_end = int(groups[g][-1])
            lo = max(0, g_start - embargo)
            hi = min(n_days, g_end + 1 + embargo)
            excluded[lo:hi] = True

        train_parts = [groups[g] for g in range(n_groups) if g not in test_set]
        raw_train_idx = np.concatenate(train_parts)
        train_idx = raw_train_idx[~excluded[raw_train_idx]]
        if len(train_idx) < 20 or len(test_idx) < 20:
            continue

        is_slice = mat[train_idx, :]
        oos_slice = mat[test_idx, :]

        is_std = np.std(is_slice, axis=0, ddof=1)
        oos_std = np.std(oos_slice, axis=0, ddof=1)
        is_sr = np.where(is_std > 1e-12, np.mean(is_slice, axis=0) / np.maximum(is_std, 1e-12), 0.0)
        oos_sr = np.where(
            oos_std > 1e-12, np.mean(oos_slice, axis=0) / np.maximum(oos_std, 1e-12), 0.0
        )

        best_is = int(np.argmax(is_sr))
        order_desc = np.argsort(oos_sr)[::-1].tolist()
        rank = order_desc.index(best_is)  # 0 = best OOS, N-1 = worst OOS
        rel_ranks.append(float(rank) / float(n_trials - 1))
        best_oos_srs.append(float(oos_sr[best_is]))

    rel_arr = np.asarray(rel_ranks, dtype=float)
    return {
        "pbo": float(np.mean(rel_arr > 0.5)) if len(rel_arr) > 0 else 1.0,
        "n_splits": float(len(rel_arr)),
        "mean_rel_rank": float(np.mean(rel_arr)) if len(rel_arr) > 0 else 1.0,
        "median_oos_sr_period_of_is_best": (
            float(np.median(best_oos_srs)) if len(best_oos_srs) > 0 else 0.0
        ),
    }


def benjamini_hochberg_fdr(
    p_values: np.ndarray,
    alpha: float = 0.05,
) -> tuple[np.ndarray, np.ndarray]:
    """Apply Benjamini-Hochberg FDR control; returns (rejected_mask, q_values)."""
    p = np.asarray(p_values, dtype=float)
    n = len(p)
    if n == 0:
        return np.zeros(0, dtype=bool), np.zeros(0, dtype=float)

    order = np.argsort(p)
    p_sorted = p[order]
    ranks = np.arange(1, n + 1, dtype=float)
    thresholds = (ranks / float(n)) * float(alpha)

    passing = np.flatnonzero(p_sorted <= thresholds)
    rejected = np.zeros(n, dtype=bool)
    if len(passing) > 0:
        k_max = int(passing[-1])
        rejected[order[: k_max + 1]] = True

    # Monotone step-up q-values
    q_sorted = np.minimum.accumulate((p_sorted * float(n) / ranks)[::-1])[::-1]
    q_sorted = np.clip(q_sorted, 0.0, 1.0)
    q_values = np.empty(n, dtype=float)
    q_values[order] = q_sorted
    return rejected, q_values


def audit_trial_matrix(
    trial_names: list[str],
    return_matrix: np.ndarray,
    n_groups: int = 8,
    n_test_groups: int = 4,
    embargo: int = 5,
    fdr_alpha: float = 0.05,
) -> tuple[list[dict[str, Any]], dict[str, float]]:
    """Run full Gate 5 audit (DSR, E[max SR] haircut, CSCV PBO, BH-FDR) on all trials."""
    mat = np.asarray(return_matrix, dtype=float)
    n_days, n_trials = mat.shape
    if len(trial_names) != n_trials:
        raise ValueError("trial_names length must match return_matrix columns")

    per_trial_stats = [compute_per_period_sr_stats(mat[:, i]) for i in range(n_trials)]
    sr_periods = np.array([s["sr_period"] for s in per_trial_stats], dtype=float)
    sr_std = float(np.std(sr_periods, ddof=1)) if n_trials > 1 else 0.0

    rows: list[dict[str, Any]] = []
    p_values = np.zeros(n_trials, dtype=float)
    for i, name in enumerate(trial_names):
        st = per_trial_stats[i]
        dsr_res = deflated_sharpe_ratio(
            observed_sr=st["sr_period"],
            n_trials=n_trials,
            sr_std=sr_std,
            n_obs=int(st["n_obs"]),
            skew=st["skew"],
            kurtosis_raw=st["kurtosis_raw"],
        )
        p_values[i] = dsr_res["p_value"]
        rows.append(
            {
                "trial": name,
                "n_obs": int(st["n_obs"]),
                "sr_period": st["sr_period"],
                "sr_ann": st["sr_ann"],
                "skew": st["skew"],
                "kurtosis_raw": st["kurtosis_raw"],
                "sr_se": dsr_res["sr_se"],
                "e_max_sr_period": dsr_res["e_max_sr_period"],
                "haircut_sr_period": dsr_res["haircut_sr_period"],
                "haircut_sr_ann": dsr_res["haircut_sr_period"] * np.sqrt(252.0),
                "dsr": dsr_res["dsr"],
                "psr": dsr_res["psr"],
                "p_value": dsr_res["p_value"],
            }
        )

    rejected, q_values = benjamini_hochberg_fdr(p_values, alpha=fdr_alpha)
    for i, row in enumerate(rows):
        row["bh_q_value"] = float(q_values[i])
        row["bh_rejected"] = bool(rejected[i])

    pbo_res = compute_cscv_pbo(
        mat, n_groups=n_groups, n_test_groups=n_test_groups, embargo=embargo
    )
    summary = {
        "n_days": float(n_days),
        "n_trials": float(n_trials),
        "sr_period_std": sr_std,
        "max_sr_ann": float(np.max([r["sr_ann"] for r in rows])),
        "max_dsr": float(np.max([r["dsr"] for r in rows])),
        "n_bh_rejected": float(np.sum(rejected)),
        "pbo": pbo_res["pbo"],
        "pbo_n_splits": pbo_res["n_splits"],
        "pbo_mean_rel_rank": pbo_res["mean_rel_rank"],
    }
    return rows, summary
