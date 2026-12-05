"""Unit and cross-validation tests for Milestone 2 (BS pricing and rollover)."""

import numpy as np
import pandas as pd
import pytest
import QuantLib as ql

from hedging.config import get_project_root, load_config
from hedging.pricing import (
    bs_call_price,
    bs_put_greeks,
    bs_put_price,
    build_monthly_contract_schedule,
    compute_unit_transaction_costs,
    fourth_wednesday,
    map_scenarios_to_payoffs,
)


def _quantlib_european_option(
    option_type: int,
    spot: float,
    strike: float,
    tau_days: int,
    rate: float,
    vol: float,
    trading_days_per_year: int = 252,
) -> dict[str, float]:
    """Price European option with QuantLib using exact year fraction tau = tau_days / 252."""
    calendar = ql.NullCalendar()
    day_count = ql.ActualActual(ql.ActualActual.ISDA)
    eval_date = ql.Date(15, 6, 2020)
    ql.Settings.instance().evaluationDate = eval_date

    day_count = ql.Actual365Fixed()
    maturity_date = eval_date + round(tau_days * 365 / trading_days_per_year)
    tau_ql = day_count.yearFraction(eval_date, maturity_date)

    payoff = ql.PlainVanillaPayoff(option_type, strike)
    exercise = ql.EuropeanExercise(maturity_date)
    option = ql.VanillaOption(payoff, exercise)

    spot_handle = ql.QuoteHandle(ql.SimpleQuote(spot))
    rf_handle = ql.YieldTermStructureHandle(ql.FlatForward(eval_date, rate, day_count))
    div_handle = ql.YieldTermStructureHandle(ql.FlatForward(eval_date, 0.0, day_count))
    vol_handle = ql.BlackVolTermStructureHandle(ql.BlackConstantVol(eval_date, calendar, vol, day_count))

    process = ql.BlackScholesMertonProcess(spot_handle, div_handle, rf_handle, vol_handle)
    option.setPricingEngine(ql.AnalyticEuropeanEngine(process))

    return {
        "tau_ql": tau_ql,
        "price": option.NPV(),
        "delta": option.delta(),
        "gamma": option.gamma(),
        "vega": option.vega(),
    }


@pytest.mark.parametrize(
    ("spot", "strike", "tau_days", "rate", "vol"),
    [
        (3.0, 3.0, 21, 0.02, 0.20),
        (3.2, 3.0, 15, 0.025, 0.30),
        (2.8, 3.0, 42, 0.015, 0.15),
        (2.95, 2.95, 5, 0.018, 0.25),
    ],
)
def test_bs_matches_quantlib(
    spot: float, strike: float, tau_days: int, rate: float, vol: float
) -> None:
    """Verify bs_put_price, bs_call_price, and Greeks match QuantLib within 1e-6."""
    ql_put = _quantlib_european_option(ql.Option.Put, spot, strike, tau_days, rate, vol)
    ql_call = _quantlib_european_option(ql.Option.Call, spot, strike, tau_days, rate, vol)
    tau = ql_put["tau_ql"]

    put_p = float(bs_put_price(spot, strike, tau, rate, vol))
    call_p = float(bs_call_price(spot, strike, tau, rate, vol))
    greeks = bs_put_greeks(spot, strike, tau, rate, vol)

    assert np.isclose(put_p, ql_put["price"], atol=1e-6)
    assert np.isclose(call_p, ql_call["price"], atol=1e-6)
    assert np.isclose(float(greeks["delta"]), ql_put["delta"], atol=1e-6)
    assert np.isclose(float(greeks["gamma"]), ql_put["gamma"], atol=1e-6)
    assert np.isclose(float(greeks["vega"]), ql_put["vega"], atol=1e-6)


def test_bs_put_call_parity_and_boundaries() -> None:
    """Verify put-call parity and zero/negative tau or sigma edge cases."""
    s = np.array([2.5, 3.0, 3.5])
    k = 3.0
    tau = 20 / 252
    r = 0.02
    sigma = 0.22

    c = bs_call_price(s, k, tau, r, sigma)
    p = bs_put_price(s, k, tau, r, sigma)
    np.testing.assert_allclose(c - p, s - k * np.exp(-r * tau), atol=1e-12)

    p_exp = bs_put_price(s, k, 0.0, r, sigma)
    np.testing.assert_allclose(p_exp, np.maximum(k - s, 0.0), atol=1e-12)
    p_neg = bs_put_price(s, k, -0.01, r, sigma)
    np.testing.assert_allclose(p_neg, np.maximum(k - s, 0.0), atol=1e-12)
    p_zvol = bs_put_price(s, k, tau, r, 0.0)
    np.testing.assert_allclose(p_zvol, np.maximum(k * np.exp(-r * tau) - s, 0.0), atol=1e-12)


def test_map_scenarios_to_payoffs() -> None:
    """Verify scenario payoff matrix shape and crash downside protection."""
    r_spot = np.array([-0.08, 0.0, 0.08])
    r_50 = np.array([-0.10, 0.0, 0.10])
    sig_50 = np.array([0.35, 0.20, 0.18])

    h_t, sigma_mat = map_scenarios_to_payoffs(
        s_t=3.0,
        k=3.0,
        tau_t=20 / 252,
        r_t=0.02,
        sigma_t=0.20,
        r_spot_scen=r_spot,
        r_50_scen=r_50,
        sigma_50_scen=sig_50,
        horizon_days=5,
        vrp_spread=0.0,
    )
    assert h_t.shape == (3,)
    assert sigma_mat.shape == (3, 2)
    assert sigma_mat[0, 0] < 0.0  # futures lose on crash
    assert sigma_mat[0, 1] > 0.0  # long put profits on crash
    assert sigma_mat[2, 1] < 0.0  # long put loses premium on rally


def test_unit_transaction_costs_scale() -> None:
    """Verify dimensionless notional cost scale is ~1-2 bps."""
    cfg = load_config()
    costs = compute_unit_transaction_costs(spot_50_price=3.0, cfg=cfg)
    assert costs.shape == (2,)
    assert np.isclose(costs[0], 1.15 / 10_000.0, atol=1e-8)
    assert 5e-5 < costs[1] < 5e-4


def test_monthly_rollover_schedule_invariants() -> None:
    """Verify SSE 4th-Wednesday rollover invariants on real 2015-2026 trading calendar."""
    assert fourth_wednesday(2024, 12) == pd.Timestamp("2024-12-25")

    panel_path = get_project_root() / "data" / "processed" / "market_panel.parquet"
    if not panel_path.exists():
        pytest.skip("Cached market_panel.parquet not yet built")

    cfg = load_config()
    df = pd.read_parquet(panel_path)
    df["date"] = pd.to_datetime(df["date"])
    bt_df = df.loc[df["date"] >= pd.Timestamp(cfg["dates"]["backtest_start"])].reset_index(
        drop=True
    )

    roll_days = int(cfg["horizon"]["roll_days_before_expiry"])
    sched = build_monthly_contract_schedule(
        dates=bt_df["date"],
        price_series=bt_df["close_50"],
        roll_days_before_expiry=roll_days,
        moneyness=float(cfg["horizon"]["option_moneyness"]),
        trading_days_per_year=int(cfg["horizon"]["trading_days_per_year"]),
    )

    assert len(sched) == len(bt_df)
    assert (sched["tau_days"] > roll_days).all()

    for i in range(1, len(sched)):
        if bool(sched.loc[i, "is_roll_day"]):
            assert sched.loc[i, "old_contract_id"] == sched.loc[i - 1, "contract_id"]
            assert np.isclose(sched.loc[i, "old_strike"], sched.loc[i - 1, "strike"])
            assert int(sched.loc[i, "old_tau_days"]) <= roll_days
        else:
            assert sched.loc[i, "contract_id"] == sched.loc[i - 1, "contract_id"]
            assert np.isclose(sched.loc[i, "strike"], sched.loc[i - 1, "strike"])
            assert sched.loc[i, "expiry_date"] == sched.loc[i - 1, "expiry_date"]
            assert int(sched.loc[i, "tau_days"]) == int(sched.loc[i - 1, "tau_days"]) - 1

    n_rolls = int(sched["is_roll_day"].sum())
    assert 130 <= n_rolls <= 145
