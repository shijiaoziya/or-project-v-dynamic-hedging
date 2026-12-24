"""Unit and anti-leakage tests for Milestone 3 (scenario forecasting engines)."""

import numpy as np
import pandas as pd
import pytest

from hedging.config import get_project_root, load_config
from hedging.data import compute_market_features
from hedging.forecasting import (
    ewma_vol_5d_series,
    forecast_gjr_garch_5d_vol,
    generate_paired_fhs_scenarios,
    generate_saa_scenarios,
)


def _make_panel(n_days: int = 320, seed: int = 7) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    dates = pd.bdate_range("2018-01-01", periods=n_days)
    r_spot = rng.normal(0.0002, 0.011, size=n_days)
    r_50 = 0.82 * r_spot + rng.normal(0.0, 0.006, size=n_days)
    raw = pd.DataFrame(
        {
            "date": dates,
            "close_50": 3.0 * np.exp(np.cumsum(r_50)),
            "volume_50": rng.uniform(1e7, 5e7, size=n_days),
            "nav_spot": 2.5 * np.exp(np.cumsum(r_spot)),
            "nav_50": 3.2 * np.exp(np.cumsum(r_50)),
            "rf": np.full(n_days, 0.02),
        }
    )
    return compute_market_features(raw, load_config())


def test_saa_and_paired_fhs_shapes_and_no_nan() -> None:
    """Verify SAA and Paired FHS outputs have exact shape (N_bt, S, 3) and no NaNs."""
    panel = _make_panel(320)
    bt_idx = np.arange(260, 275)
    r1_spot = panel["ret_1d_spot"].to_numpy(dtype=float)
    r1_50 = panel["ret_1d_50"].to_numpy(dtype=float)
    ewma_s = ewma_vol_5d_series(r1_spot)
    ewma_50 = ewma_vol_5d_series(r1_50)

    saa = generate_saa_scenarios(panel, bt_idx, n_scenarios=300, residual_window=200, seed=42)
    assert saa.shape == (len(bt_idx), 300, 3)
    assert np.isfinite(saa).all()
    assert (saa[:, :, 2] >= 0.05).all()

    garch_s = forecast_gjr_garch_5d_vol(
        r1_spot, bt_idx, context_window=200, refit_every=5, ewma_fallback=ewma_s
    )
    garch_50 = forecast_gjr_garch_5d_vol(
        r1_50, bt_idx, context_window=200, refit_every=5, ewma_fallback=ewma_50
    )
    fhs = generate_paired_fhs_scenarios(
        panel,
        bt_idx,
        vol_spot_pred=garch_s,
        vol_50_pred=garch_50,
        ex_ante_vol_spot=ewma_s,
        ex_ante_vol_50=ewma_50,
        n_scenarios=300,
        residual_window=200,
        seed=42,
    )
    assert fhs.shape == (len(bt_idx), 300, 3)
    assert np.isfinite(fhs).all()
    assert (fhs[:, :, 2] >= 0.05).all()


def test_forecasting_strictly_no_lookahead() -> None:
    """Perturbing future prices must leave earlier SAA and GJR-GARCH scenarios identical."""
    panel_orig = _make_panel(300)
    panel_pert = panel_orig.copy()
    panel_pert.loc[280:, "nav_spot"] *= 3.0
    panel_pert.loc[280:, "nav_50"] *= 0.3
    panel_pert = compute_market_features(
        panel_pert[["date", "close_50", "volume_50", "nav_spot", "nav_50", "rf"]],
        load_config(),
    )

    bt_idx = np.array([260, 265, 270, 274])
    saa_1 = generate_saa_scenarios(panel_orig, bt_idx, n_scenarios=50, residual_window=200, seed=1)
    saa_2 = generate_saa_scenarios(panel_pert, bt_idx, n_scenarios=50, residual_window=200, seed=1)
    np.testing.assert_array_equal(saa_1, saa_2)

    r1_orig = panel_orig["ret_1d_50"].to_numpy(dtype=float)
    r1_pert = panel_pert["ret_1d_50"].to_numpy(dtype=float)
    g1 = forecast_gjr_garch_5d_vol(r1_orig, bt_idx, context_window=200, refit_every=5)
    g2 = forecast_gjr_garch_5d_vol(r1_pert, bt_idx, context_window=200, refit_every=5)
    np.testing.assert_allclose(g1, g2, atol=1e-12)


def test_real_cached_scenarios_gate() -> None:
    """Verify cached real scenario files match backtest length and cross-asset correlation."""
    root = get_project_root()
    processed = root / "data" / "processed"
    files = [
        processed / "scenarios_saa.npz",
        processed / "scenarios_gjr_garch.npz",
        processed / "scenarios_chronos_bolt.npz",
    ]
    if not all(f.exists() for f in files):
        pytest.skip("Scenario caches not yet built")

    panel = pd.read_parquet(processed / "market_panel.parquet")
    expected_bt = int(panel["is_backtest"].sum())
    assert expected_bt == 1995
    for f in files:
        arr = np.load(f)["scenarios"]
        assert arr.shape == (expected_bt, 300, 3)
        assert np.isfinite(arr).all()
        corr = float(np.corrcoef(arr[:, :, 0].ravel(), arr[:, :, 1].ravel())[0, 1])
        assert 0.55 < corr < 0.95


def test_zero_iv_seam_fallback_on_2018_2026() -> None:
    """Hard invariant: 0 IV seam fallback days across all 1,995 backtest 500-day pools."""
    root = get_project_root()
    mp_path = root / "data" / "processed" / "market_panel.parquet"
    if not mp_path.exists():
        pytest.skip("market_panel.parquet not yet built")

    cfg = load_config()
    res_win = int(cfg["scenarios"]["residual_window"])
    panel = pd.read_parquet(mp_path)
    panel["date"] = pd.to_datetime(panel["date"])
    bt_idx = np.flatnonzero(panel["is_backtest"].to_numpy(dtype=bool))
    assert len(bt_idx) == 1995
    assert str(panel.iloc[bt_idx[0]]["date"].date()) == "2018-01-02"
    assert str(panel.iloc[bt_idx[-1]]["date"].date()) == "2026-03-26"

    iv_s = panel["iv_atm_put"].astype(float)
    dlog_iv = np.log(iv_s / iv_s.shift(5)).to_numpy(dtype=float)
    iv_arr = iv_s.to_numpy(dtype=float)

    for t in bt_idx:
        start = max(25, int(t) - res_win + 1)
        assert np.isfinite(iv_arr[int(t)]), f"Missing iv_atm_put at t={t}"
        assert np.isfinite(iv_arr[start : int(t) + 1]).all(), f"Missing iv_atm_put in pool [{start}, {t}]"
        assert np.isfinite(dlog_iv[start : int(t) + 1]).all(), f"Missing dlog_iv in pool [{start}, {t}]"

    # Inject a NaN into the 500-day pool and verify ValueError is raised (no silent fallback)
    bad_panel = panel.copy()
    bad_panel.loc[int(bt_idx[0]) - 10, "iv_atm_put"] = np.nan
    with pytest.raises(ValueError, match="zero IV"):
        generate_saa_scenarios(bad_panel, bt_idx[:5], n_scenarios=10, residual_window=res_win, seed=42)

    ewma_s = ewma_vol_5d_series(bad_panel["ret_1d_spot"].to_numpy(dtype=float))
    ewma_50 = ewma_vol_5d_series(bad_panel["ret_1d_50"].to_numpy(dtype=float))
    with pytest.raises(ValueError, match="zero IV"):
        generate_paired_fhs_scenarios(
            bad_panel,
            bt_idx[:5],
            vol_spot_pred=np.full(5, 0.02),
            vol_50_pred=np.full(5, 0.02),
            ex_ante_vol_spot=ewma_s,
            ex_ante_vol_50=ewma_50,
            n_scenarios=10,
            residual_window=res_win,
            seed=42,
        )
