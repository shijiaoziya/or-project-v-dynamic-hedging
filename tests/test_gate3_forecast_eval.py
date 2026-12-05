"""Tests for Gate 3: Independent Forecast Validation & Calibration."""

import numpy as np
import pandas as pd

from hedging.config import get_project_root
from hedging.forecasting.evaluation import (
    christoffersen_independence_test,
    compute_empirical_crps,
    compute_qlike,
    diebold_mariano_hac,
    kupiec_pof_test,
)


def test_qlike_unique_minimum_at_true_variance() -> None:
    """QLIKE equals 0 when forecast equals realized variance and is strictly positive otherwise."""
    real_var = np.array([0.0002, 0.0005, 0.0012, 0.0030])
    assert np.allclose(compute_qlike(real_var, real_var), 0.0, atol=1e-12)
    assert np.all(compute_qlike(real_var, real_var * 0.5) > 0.0)
    assert np.all(compute_qlike(real_var, real_var * 1.8) > 0.0)


def test_diebold_mariano_hac_detects_superior_forecast() -> None:
    """Diebold-Mariano HAC test yields negative t-stat and p < 0.05 when model A beats B."""
    rng = np.random.default_rng(42)
    n = 600
    # Construct autocorrelated loss series where model A is consistently better
    eps_a = rng.normal(0.0, 0.03, size=n)
    eps_b = rng.normal(0.0, 0.05, size=n)
    ar_a = np.convolve(eps_a, [0.5, 0.3, 0.2], mode="same")
    ar_b = np.convolve(eps_b, [0.5, 0.3, 0.2], mode="same")
    loss_a = 0.20 + np.abs(ar_a)
    loss_b = 0.35 + np.abs(ar_b)

    t_stat, p_val = diebold_mariano_hac(loss_a, loss_b, lags=5)
    assert t_stat < -5.0
    assert p_val < 1e-4

    t_eq, p_eq = diebold_mariano_hac(loss_a, loss_a, lags=5)
    assert t_eq == 0.0
    assert p_eq == 1.0


def test_kupiec_pof_calibrated_vs_miscalibrated() -> None:
    """Kupiec POF accepts exact 5% exceedance rate and rejects 15% exceedance rate."""
    n = 1000
    cal_exc = np.zeros(n, dtype=bool)
    cal_exc[:50] = True
    lr_ok, p_ok = kupiec_pof_test(cal_exc, alpha=0.05)
    assert lr_ok < 1e-9
    assert p_ok > 0.99

    bad_exc = np.zeros(n, dtype=bool)
    bad_exc[:150] = True
    lr_bad, p_bad = kupiec_pof_test(bad_exc, alpha=0.05)
    assert lr_bad > 50.0
    assert p_bad < 1e-10


def test_christoffersen_independence_clustered_vs_iid() -> None:
    """Christoffersen test rejects strongly clustered exceedances."""
    clustered = np.zeros(400, dtype=bool)
    clustered[50:70] = True
    clustered[200:220] = True
    lr_c, p_c = christoffersen_independence_test(clustered)
    assert lr_c > 20.0
    assert p_c < 1e-5


def test_crps_non_negative_and_calibrated() -> None:
    """Empirical CRPS is non-negative and rewards sharper calibrated distributions."""
    rng = np.random.default_rng(7)
    n, s = 200, 300
    y = rng.normal(0.0, 0.02, size=n)
    scen_good = y[:, None] + rng.normal(0.0, 0.01, size=(n, s))
    scen_bad = y[:, None] + 0.05 + rng.normal(0.0, 0.04, size=(n, s))

    crps_good = compute_empirical_crps(scen_good, y)
    crps_bad = compute_empirical_crps(scen_bad, y)
    assert np.all(crps_good >= 0.0)
    assert np.all(crps_bad >= 0.0)
    assert float(np.mean(crps_good)) < float(np.mean(crps_bad))


def test_gate3_outputs_exist_and_no_nans() -> None:
    """End-to-end check that Gate 3 tables and figure exist, are non-empty, and have 0 NaNs."""
    root = get_project_root()
    eval_csv = root / "outputs" / "tables" / "gate3_forecast_eval.csv"
    regime_csv = root / "outputs" / "tables" / "gate3_forecast_by_regime.csv"
    fig_path = root / "outputs" / "figures" / "fig0_forecast_validation.png"

    assert eval_csv.exists() and eval_csv.stat().st_size > 0
    assert regime_csv.exists() and regime_csv.stat().st_size > 0
    assert fig_path.exists() and fig_path.stat().st_size > 10_000

    eval_df = pd.read_csv(eval_csv)
    regime_df = pd.read_csv(regime_csv)

    assert len(eval_df) == 12  # 2 samples x 2 assets x 3 models
    assert len(regime_df) == 30  # 5 regimes x 2 assets x 3 models

    key_cols = [
        "n_obs",
        "mse",
        "mae",
        "qlike",
        "crps",
        "corr_mae",
        "corr_rmse",
        "var95_exceed_pct",
        "kupiec_pof_p",
        "cvar95_ratio",
        "dm_p_qlike_vs_saa",
        "dm_p_qlike_vs_gjr",
    ]
    assert int(eval_df[key_cols].isna().sum().sum()) == 0
    assert int(regime_df[key_cols].isna().sum().sum()) == 0
