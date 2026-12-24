"""Gate 2 validation tests for real IH futures, 50ETF options/IV, and market_panel."""

import numpy as np
import pandas as pd
import pytest

from hedging.config import get_project_root, get_real_data_config, load_config
from hedging.data.real_derivatives import (
    build_if_continuous,
    build_ih_continuous,
    build_iv_50etf_daily,
    stream_xlsx_sheet,
)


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
    assert len(bt) == 1995
    assert len(oos) == 538
    assert str(bt["date"].iloc[0].date()) == "2018-01-02"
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

    if_path = processed / "if_contracts_clean.parquet"
    if if_path.exists():
        if_contracts = pd.read_parquet(if_path)
        if_full = build_if_continuous(if_contracts, cal)
        if_trunc = build_if_continuous(if_contracts[if_contracts["timestamp"] <= cutoff], cal_trunc)
        if_full_sub = if_full[if_full["date"] <= cutoff].reset_index(drop=True)
        np.testing.assert_allclose(
            if_full_sub["if_ret_1d"].to_numpy(),
            if_trunc["if_ret_1d"].to_numpy(),
            atol=0.0,
        )
        np.testing.assert_allclose(
            if_full_sub["if_adv_contracts_20d"].to_numpy(),
            if_trunc["if_adv_contracts_20d"].to_numpy(),
            atol=0.0,
        )


def test_gate2_cross_source_non_dividend_parity() -> None:
    """Invariant 1: Non-ex-dividend nav_50 vs close_50 daily returns & vol parity."""
    processed = get_project_root() / "data" / "processed"
    mp_path = processed / "market_panel.parquet"
    if not mp_path.exists():
        pytest.skip("market_panel.parquet not yet built")

    mp = pd.read_parquet(mp_path)
    bt = mp[mp["is_backtest"]].copy()
    r_nav50 = bt["nav_50"].pct_change().dropna().to_numpy(dtype=float)
    r_cls50 = bt["close_50"].pct_change().dropna().to_numpy(dtype=float)

    median_abs_diff = float(np.median(np.abs(r_nav50 - r_cls50)))
    vol_nav50 = float(np.std(r_nav50, ddof=1) * np.sqrt(252.0))
    vol_cls50 = float(np.std(r_cls50, ddof=1) * np.sqrt(252.0))
    vol_ratio = vol_nav50 / vol_cls50

    assert median_abs_diff < 1e-3, f"median_abs_diff={median_abs_diff:.6f} >= 1e-3"
    assert 0.97 <= vol_ratio <= 1.03, f"vol_ratio={vol_ratio:.4f} outside [0.97, 1.03]"


def test_gate2_zero_roll_jump_reconciliation() -> None:
    """Invariant 3: IH and IF roll-day ret_1d matches raw contracts old_close_t/old_close_{t-1}-1."""
    processed = get_project_root() / "data" / "processed"
    for prefix in ("ih", "if"):
        cont_path = processed / f"{prefix}_continuous_clean.parquet"
        raw_path = processed / f"{prefix}_contracts_clean.parquet"
        if not (cont_path.exists() and raw_path.exists()):
            pytest.skip(f"{prefix} parquets not yet built")

        cont = pd.read_parquet(cont_path)
        cont["date"] = pd.to_datetime(cont["date"])
        raw = pd.read_parquet(raw_path, columns=["timestamp", "symbol", "close"])
        raw["timestamp"] = pd.to_datetime(raw["timestamp"])
        lookup = {
            (r.timestamp, r.symbol): float(r.close) for r in raw.itertuples(index=False)
        }

        roll_indices = np.flatnonzero(cont[f"{prefix}_roll_flag"].to_numpy(dtype=bool))
        roll_indices = roll_indices[roll_indices > 0]
        assert len(roll_indices) > 0

        for idx in roll_indices:
            ts_curr = cont["date"].iloc[idx]
            ts_prev = cont["date"].iloc[idx - 1]
            held_sym = str(cont["held_symbol"].iloc[idx])
            expected = lookup[(ts_curr, held_sym)] / lookup[(ts_prev, held_sym)] - 1.0
            actual = float(cont[f"{prefix}_ret_1d"].iloc[idx])
            assert abs(actual - expected) < 1e-12, (
                f"{prefix.upper()} roll jump mismatch at {ts_curr.date()} ({held_sym}): "
                f"{actual} vs {expected}"
            )


def test_gate2_option_ex_div_and_raw_reconciliation() -> None:
    """Invariant 4: M/A option unit continuity and 50-row raw xlsx reconciliation."""
    cfg = load_config()
    rd = get_real_data_config(cfg)
    processed = get_project_root() / "data" / "processed"
    mp_path = processed / "market_panel.parquet"
    opt_path = processed / "options_50etf_clean.parquet"
    if not (mp_path.exists() and opt_path.exists()):
        pytest.skip("Options/market_panel parquets not yet built")

    mp = pd.read_parquet(mp_path)
    bt = mp[mp["is_backtest"]].reset_index(drop=True)
    same_code = bt["opt_code"].astype(str) == bt["opt_code"].astype(str).shift(1)
    assert (bt.loc[same_code, "opt_unit"].to_numpy() == bt["opt_unit"].shift(1).loc[same_code].to_numpy()).all()
    assert ((bt["opt_close"] * bt["opt_unit"]) > 0.0).all()

    if not rd.option_close_iv_xlsx.exists():
        pytest.skip("Raw option_close_iv_xlsx not available")

    opt_clean = pd.read_parquet(
        opt_path, columns=["date", "code", "contract_unit", "option_close_price"]
    )
    opt_clean["date"] = pd.to_datetime(opt_clean["date"])
    rng = np.random.default_rng(42)
    sample_idx = rng.choice(len(opt_clean), size=50, replace=False)
    sample = opt_clean.iloc[sample_idx].copy()

    raw_xlsx = stream_xlsx_sheet(
        rd.option_close_iv_xlsx,
        "IV数据",
        selected_cols=["date", "code", "contract_unit", "option_close_price"],
    )
    raw_xlsx["date"] = pd.to_datetime(raw_xlsx["date"])
    raw_xlsx["contract_unit"] = pd.to_numeric(raw_xlsx["contract_unit"], errors="coerce")
    raw_xlsx["option_close_price"] = pd.to_numeric(
        raw_xlsx["option_close_price"], errors="coerce"
    )

    joined = sample.merge(
        raw_xlsx, on=["date", "code"], how="left", suffixes=("_clean", "_raw")
    )
    assert len(joined) == 50
    err_unit = int((joined["contract_unit_clean"] != joined["contract_unit_raw"]).sum())
    err_px = float((joined["option_close_price_clean"] - joined["option_close_price_raw"]).abs().max())
    assert err_unit == 0, f"contract_unit mismatch count={err_unit}"
    assert err_px == 0.0, f"option_close_price max abs diff={err_px}"


def test_gate2_ml4t_ohlc_dups_and_stale_prices() -> None:
    """Invariant 5: OHLC validity, 0 duplicates, and <5-day consecutive stale-price checks."""
    processed = get_project_root() / "data" / "processed"
    mp_path = processed / "market_panel.parquet"
    if not mp_path.exists():
        pytest.skip("market_panel.parquet not yet built")

    for prefix in ("ih", "if"):
        c_path = processed / f"{prefix}_contracts_clean.parquet"
        if not c_path.exists():
            pytest.skip(f"{prefix}_contracts_clean.parquet not yet built")
        cdf = pd.read_parquet(c_path)
        dups = int(cdf.duplicated(subset=["timestamp", "symbol"]).sum())
        assert dups == 0, f"{prefix} has {dups} duplicate (timestamp, symbol) rows"
        hi_ok = (
            cdf["high"] >= np.maximum.reduce([cdf["open"], cdf["close"], cdf["low"]])
        ).all()
        lo_ok = (
            cdf["low"] <= np.minimum.reduce([cdf["open"], cdf["close"], cdf["high"]])
        ).all()
        assert hi_ok and lo_ok, f"{prefix} OHLC bounds violated"

    mp = pd.read_parquet(mp_path)
    bt = mp[mp["is_backtest"]].reset_index(drop=True)
    for col in ("nav_spot", "nav_50", "close_50"):
        vals = bt[col].to_numpy(dtype=float)
        same_as_prev = np.diff(vals) == 0.0
        max_streak = 0
        cur_streak = 0
        for flag in same_as_prev:
            if flag:
                cur_streak += 1
                max_streak = max(max_streak, cur_streak)
            else:
                cur_streak = 0
        assert max_streak < 5, f"{col} has {max_streak} consecutive stale-price days (>= 5)"
