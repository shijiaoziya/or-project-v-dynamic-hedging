"""Unit and data-gate tests for Milestone 1 (config and market data pipeline)."""

import numpy as np
import pandas as pd
import pytest

from hedging.config import get_project_root, load_config
from hedging.data import compute_market_features, validate_market_panel


def _make_synthetic_panel(n_days: int = 100) -> pd.DataFrame:
    rng = np.random.default_rng(42)
    dates = pd.bdate_range("2020-01-01", periods=n_days)
    r_spot = rng.normal(0.0002, 0.01, size=n_days)
    r_50 = 0.85 * r_spot + rng.normal(0.0, 0.005, size=n_days)
    return pd.DataFrame(
        {
            "date": dates,
            "close_50": 3.0 * np.exp(np.cumsum(r_50)),
            "volume_50": rng.uniform(1e7, 5e7, size=n_days),
            "nav_spot": 2.5 * np.exp(np.cumsum(r_spot)),
            "nav_50": 3.2 * np.exp(np.cumsum(r_50)),
            "rf": np.full(n_days, 0.02),
        }
    )


def test_load_config_keys() -> None:
    """Verify configs/setup.yaml loads cleanly with expected core parameters."""
    cfg = load_config()
    assert cfg["assets"]["spot_symbol"] == "510880"
    assert cfg["assets"]["hedge_symbol"] == "510050"
    assert cfg["scenarios"]["n_scenarios"] == 300
    assert cfg["horizon"]["roll_days_before_expiry"] == 5
    assert cfg["optimization"]["preferred_solver"] == "COPT"


def test_compute_market_features_no_lookahead() -> None:
    """Truncating future rows must not alter any past computed feature."""
    cfg = load_config()
    full_raw = _make_synthetic_panel(100)
    trunc_raw = full_raw.iloc[:80].copy()

    full_feat = compute_market_features(full_raw, cfg).iloc[:80].reset_index(drop=True)
    trunc_feat = compute_market_features(trunc_raw, cfg).reset_index(drop=True)

    feature_cols = [
        "ret_1d_spot",
        "ret_1d_50",
        "ret_5d_spot",
        "ret_5d_50",
        "rv_5d_spot",
        "rv_5d_50",
        "rv_20d_50_ann",
        "dlog_vol_50",
        "log_rv_5d_spot",
        "log_rv_5d_50",
    ]
    for col in feature_cols:
        np.testing.assert_allclose(
            full_feat[col].to_numpy(),
            trunc_feat[col].to_numpy(),
            rtol=1e-12,
            atol=1e-12,
            equal_nan=True,
        )


def test_validate_market_panel_rejects_bad_data() -> None:
    """Validation gate must reject non-monotonic dates, non-positive prices, and short warmup."""
    cfg = load_config()
    raw = _make_synthetic_panel(100)
    feat = compute_market_features(raw, cfg)

    # Short warmup before backtest_start (2015-05-04)
    with pytest.raises(ValueError, match="Insufficient warmup"):
        validate_market_panel(feat, cfg)

    # Non-positive price
    bad_price = feat.copy()
    bad_price.loc[10, "nav_spot"] = 0.0
    with pytest.raises(ValueError, match="non-positive"):
        validate_market_panel(bad_price, cfg)

    # Non-monotonic dates
    bad_dates = feat.copy()
    bad_dates.loc[10, "date"] = bad_dates.loc[5, "date"]
    with pytest.raises(ValueError, match="strictly increasing"):
        validate_market_panel(bad_dates, cfg)


def test_real_cached_market_panel_gate() -> None:
    """Verify cached real A-share market panel passes all quality gates."""
    panel_path = get_project_root() / "data" / "processed" / "market_panel.parquet"
    if not panel_path.exists():
        pytest.skip("Cached market_panel.parquet not yet built")

    cfg = load_config()
    df = pd.read_parquet(panel_path)
    df["date"] = pd.to_datetime(df["date"])
    summary = validate_market_panel(df, cfg)

    assert summary["backtest_start"] == "2018-01-02"
    assert summary["end_date"] == cfg["dates"]["backtest_end"]
    assert summary["backtest_rows"] == 1995
    assert 0.0 < summary["rf_min"] <= summary["rf_max"] < 0.15
    assert 0.65 < summary["corr_1d_spot_50"] < 0.98
