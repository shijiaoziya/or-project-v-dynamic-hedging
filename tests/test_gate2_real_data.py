"""Gate 2 validation tests for real IH futures, 50ETF options/IV, and market_panel."""

import numpy as np
import pandas as pd
import pytest

from hedging.config import get_project_root, get_real_data_config, load_config
from hedging.data.real_derivatives import build_ih_continuous, build_iv_50etf_daily


def test_real_data_config_typed_fields() -> None:
    """Verify RealDataConfig exposes expected typed fields from configs/setup.yaml."""
    cfg = load_config()
    rd = get_real_data_config(cfg)
    assert cfg["dates"]["backtest_end"] == "2026-03-26"
    assert rd.ih_multiplier == 300
    assert rd.ih_roll_days_before_expiry == 5
    assert rd.iv_min == 0.05
    assert rd.iv_max == 2.0
    assert rd.impact_eta == 0.10
    assert rd.max_adv_participation == 0.10
    assert rd.portfolio_notional_cny == 100000000.0


def test_gate2_market_panel_real_derivatives() -> None:
    """Verify Gate 2 criteria on market_panel.parquet and cleaned derivatives artifacts."""
    root = get_project_root()
    processed = root / "data" / "processed"
    mp_path = processed / "market_panel.parquet"
    if not mp_path.exists():
        pytest.skip("market_panel.parquet not yet built")

    mp = pd.read_parquet(mp_path)
    mp["date"] = pd.to_datetime(mp["date"])
    assert mp["date"].is_monotonic_increasing
    assert not mp["date"].duplicated().any()

    bt = mp[mp["is_backtest"]]
    oos = mp[mp["is_strict_oos"]]
    assert len(bt) == 2649
    assert len(oos) == 538
    assert str(bt["date"].iloc[0].date()) == "2015-05-04"
    assert str(bt["date"].iloc[-1].date()) == "2026-03-26"
    assert str(oos["date"].iloc[0].date()) == "2024-01-02"
    assert str(oos["date"].iloc[-1].date()) == "2026-03-26"

    # Zero NaNs across all backtest columns
    assert int(bt.isna().sum().sum()) == 0

    # IH & IF continuous returns free of rollover price jumps
    assert (bt["ih_ret_1d"].abs() < 0.12).all()
    assert (bt["ih_adv_contracts_20d"] > 0).all()
    assert int(bt["if_ret_1d"].isna().sum()) == 0
    assert (bt["if_ret_1d"].abs() < 0.12).all()
    assert (bt["if_adv_contracts_20d"] > 0).all()

    # Bug A regression guard: dividend-reinvested 510880 TR NAV cumulative return > +35%
    spot_cum_ret = float(bt["nav_spot"].iloc[-1] / bt["nav_spot"].iloc[0] - 1.0)
    assert spot_cum_ret > 0.35, f"510880 TR NAV cumulative return too low: {spot_cum_ret:.4f}"

    # Check exact zero-jump ratio_close consistency on roll days
    ih_cont = pd.read_parquet(processed / "ih_continuous_clean.parquet")
    ratio = ih_cont["ih_ratio_close"].to_numpy(dtype=float)
    ret_from_ratio = ratio[1:] / ratio[:-1] - 1.0
    np.testing.assert_allclose(ret_from_ratio, ih_cont["ih_ret_1d"].to_numpy()[1:], atol=1e-12)

    if_cont = pd.read_parquet(processed / "if_continuous_clean.parquet")
    if_ratio = if_cont["if_ratio_close"].to_numpy(dtype=float)
    if_ret_from_ratio = if_ratio[1:] / if_ratio[:-1] - 1.0
    np.testing.assert_allclose(if_ret_from_ratio, if_cont["if_ret_1d"].to_numpy()[1:], atol=1e-12)

    # Option BS fallback < 1% and M/A adjusted contract continuity
    bs_rate = float((bt["opt_price_source"] == "bs_fallback").mean())
    assert bs_rate < 0.01
    assert (bt["opt_unit"] >= 10000.0).all()
    assert (bt["opt_close"] > 0.0).all()
    assert (bt["iv_atm_put"].between(0.05, 2.0)).all()


def test_gate2_causal_no_lookahead_ih_and_iv() -> None:
    """Truncating future contracts/options must not alter earlier continuous IH or ATM IV."""
    root = get_project_root()
    processed = root / "data" / "processed"
    ih_path = processed / "ih_contracts_clean.parquet"
    opt_path = processed / "options_50etf_clean.parquet"
    mp_path = processed / "market_panel.parquet"
    if not (ih_path.exists() and opt_path.exists() and mp_path.exists()):
        pytest.skip("Cleaned derivatives parquets not yet built")

    mp = pd.read_parquet(mp_path, columns=["date"])
    cal = pd.DatetimeIndex(pd.to_datetime(mp["date"]).sort_values().unique())
    cutoff = pd.Timestamp("2020-06-30")
    cal_trunc = cal[cal <= cutoff]

    ih_contracts = pd.read_parquet(ih_path)
    ih_full = build_ih_continuous(ih_contracts, cal)
    ih_trunc = build_ih_continuous(ih_contracts[ih_contracts["timestamp"] <= cutoff], cal_trunc)
    ih_full_sub = ih_full[ih_full["date"] <= cutoff].reset_index(drop=True)
    np.testing.assert_allclose(
        ih_full_sub["ih_ret_1d"].to_numpy(),
        ih_trunc["ih_ret_1d"].to_numpy(),
        atol=1e-12,
    )
    np.testing.assert_allclose(
        ih_full_sub["ih_adv_contracts_20d"].to_numpy(),
        ih_trunc["ih_adv_contracts_20d"].to_numpy(),
        atol=1e-12,
    )

    opt_clean = pd.read_parquet(opt_path)
    iv_full = build_iv_50etf_daily(opt_clean, cal)
    iv_trunc = build_iv_50etf_daily(opt_clean[opt_clean["date"] <= cutoff], cal_trunc)
    iv_full_sub = iv_full[iv_full["date"] <= cutoff].reset_index(drop=True)
    np.testing.assert_allclose(
        iv_full_sub["iv_atm_put"].to_numpy(),
        iv_trunc["iv_atm_put"].to_numpy(),
        atol=1e-12,
    )
