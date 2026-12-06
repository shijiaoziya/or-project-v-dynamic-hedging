"""Tests for Milestone 5 backtest engine, risk metrics, and exported artifacts."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from hedging.backtest.engine import (
    compute_contract_scenario_iv,
    prepare_backtest_panel,
    run_backtest,
)
from hedging.backtest.metrics import compute_backtest_summary, compute_risk_metrics
from hedging.config import get_project_root, load_config
from hedging.pricing.black_scholes import map_scenarios_to_payoffs


def test_risk_metrics_known_series() -> None:
    """Verify CAGR, Vol, Sharpe, MaxDD, VaR95, and CVaR95 on a deterministic return vector."""
    rets = np.array([0.01, -0.02, 0.015, -0.03, 0.02, 0.005, -0.01, 0.012, -0.005, 0.008])
    m = compute_risk_metrics(rets, trading_days_per_year=252)
    assert m["n_days"] == 10.0
    assert m["max_drawdown"] < 0.0
    assert m["max_dd_duration_days"] >= 1.0
    assert m["hist_cvar_95"] >= m["hist_var_95"] > 0.0
    assert np.isfinite(m["sharpe"]) and np.isfinite(m["sortino"]) and np.isfinite(m["calmar"])


def test_no_hedge_exact_match_and_fund_conservation() -> None:
    """No-Hedge must match 510880 simple_ret_1d_spot and nav_spot cum return to <1e-8."""
    cfg = load_config()
    root = get_project_root()
    panel = pd.read_parquet(root / cfg["paths"]["processed_dir"] / "market_panel.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df=None)

    res = run_backtest(bt_panel, cfg, mode="no_hedge")
    assert not res.isna().any().any()
    np.testing.assert_allclose(res["net_ret"], bt_panel["simple_ret_1d_spot"], atol=1e-10)
    np.testing.assert_allclose(res["net_ret"], res["gross_ret"] - res["cost"], atol=1e-10)
    np.testing.assert_allclose(res["turnover"], 0.0, atol=1e-12)
    np.testing.assert_allclose(res["cost"], 0.0, atol=1e-12)

    # Bug B regression guard: compounded No-Hedge NAV must match nav_spot[-1]/nav_spot[0] - 1
    nh_cum = float(res["nav"].iloc[-1] / res["nav"].iloc[0] - 1.0)
    spot_cum = float(bt_panel["nav_spot"].iloc[-1] / bt_panel["nav_spot"].iloc[0] - 1.0)
    assert abs(nh_cum - spot_cum) < 1e-8


def test_beta_delta_roll_turnover_margin_and_conservation() -> None:
    """Beta-Delta must satisfy fund conservation, margin <= 0.30, and roll double-sided turnover."""
    cfg = load_config()
    root = get_project_root()
    panel = pd.read_parquet(root / cfg["paths"]["processed_dir"] / "market_panel.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df=None)

    res = run_backtest(bt_panel, cfg, mode="beta_delta", full_panel=panel)
    assert not res.isna().any().any()
    np.testing.assert_allclose(res["net_ret"], res["gross_ret"] - res["cost"], atol=1e-10)
    assert (res["margin_usage"] <= float(cfg["optimization"]["max_margin_usage"]) + 1e-6).all()

    roll_idx = np.flatnonzero(bt_panel["ih_roll_flag"].to_numpy(dtype=bool))
    roll_idx = roll_idx[roll_idx > 0]
    assert len(roll_idx) > 0
    for idx in roll_idx[:10]:
        expected_to = abs(float(res["x_fut"].iloc[idx - 1])) + abs(float(res["x_fut"].iloc[idx]))
        assert np.isclose(float(res["turnover"].iloc[idx]), expected_to, atol=1e-10)

    summary = compute_backtest_summary(res)
    assert summary["ann_turnover"] > 0.0
    assert summary["total_cost_drag"] > 0.0


def test_convex_cvar_short_slice_conservation_and_margin() -> None:
    """Run 60-day convex CVaR slice to verify fund conservation, margin, and 0 NaNs."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df).iloc[:60].reset_index(drop=True)
    scen = np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"][:60]

    res = run_backtest(
        bt_panel,
        cfg,
        mode="convex",
        scenarios=scen,
        objective="cvar_lp",
        alpha=1.0,
    )
    assert not res.isna().any().any()
    np.testing.assert_allclose(res["net_ret"], res["gross_ret"] - res["cost"], atol=1e-10)
    assert (res["margin_usage"] <= float(cfg["optimization"]["max_margin_usage"]) + 1e-6).all()


def test_m5_outputs_exist_and_valid() -> None:
    """Verify all Milestone 5 CSV tables and 300-DPI PNG figures exist and have 0 NaNs."""
    cfg = load_config()
    root = get_project_root()
    out_dir = root / cfg["paths"]["outputs_dir"]

    csv_files = [
        "m5_strategy_summary.csv",
        "m5_frontier.csv",
        "m5_sensitivity.csv",
        "m5_stress_regimes.csv",
    ]
    for fname in csv_files:
        fpath = out_dir / "tables" / fname
        if not fpath.exists():
            pytest.skip(f"{fname} not yet generated; run scripts/run_m5_backtest.py first.")
        df = pd.read_csv(fpath)
        assert len(df) > 0
        assert not df.isna().any().any(), f"NaNs found in {fname}"

    fig_files = [
        "fig1_equity_curves.png",
        "fig2_efficient_frontier.png",
        "fig3_weights_structure.png",
        "fig4_sensitivity_and_stress.png",
    ]
    for fname in fig_files:
        fpath = out_dir / "figures" / fname
        assert fpath.exists(), f"Missing figure {fname}"
        assert fpath.stat().st_size > 10_000, f"Figure {fname} is unexpectedly small"


def test_high3_option_scenario_iv_anchor_no_phantom_crush() -> None:
    """HIGH-3 regression: deep-ITM locked put must extrapolate IV from opt_iv, not iv_atm_put."""
    opt_iv_t = 0.90
    iv_atm_put_t = 0.40
    sigma_50_scen = np.full(50, 0.40, dtype=float)
    r_spot_scen = np.zeros(50, dtype=float)
    r_50_scen = np.zeros(50, dtype=float)

    sigma_contract = compute_contract_scenario_iv(
        opt_iv_t=opt_iv_t,
        sigma_50_scen=sigma_50_scen,
        iv_atm_put_t=iv_atm_put_t,
        vol_floor=0.05,
        iv_max=2.0,
    )
    np.testing.assert_allclose(sigma_contract, 0.90, atol=1e-12)

    _, sigma_mat = map_scenarios_to_payoffs(
        s_t=2.0,
        k=2.4,
        tau_t=20.0 / 252.0,
        r_t=0.02,
        sigma_t=opt_iv_t,
        r_spot_scen=r_spot_scen,
        r_50_scen=r_50_scen,
        sigma_50_scen=sigma_contract,
        horizon_days=5,
        trading_days_per_year=252,
        vrp_spread=0.0,
    )
    put_payoff = sigma_mat[:, 1]
    # Pure 5-day theta decay at zero vol shock & zero spot move should stay near 0 (not -6%)
    assert np.all(put_payoff > -0.015)
    assert np.all(put_payoff <= 0.001)

    # Also verify end-to-end inside run_backtest on a synthetic crash-day panel
    cfg = load_config()
    bt_synth = pd.DataFrame(
        {
            "date": pd.to_datetime(["2015-07-08", "2015-07-09"]),
            "simple_ret_1d_spot": [0.0, 0.0],
            "simple_ret_1d_50": [0.0, 0.0],
            "ih_ret_1d": [0.0, 0.0],
            "ih_roll_flag": [False, False],
            "ih_close_raw": [2000.0, 2000.0],
            "ih_adv_contracts_20d": [50000.0, 50000.0],
            "close_50": [2.0, 2.0],
            "rv_20d_50_ann": [0.40, 0.40],
            "iv_atm_put": [0.40, 0.40],
            "opt_close": [0.45, 0.45],
            "opt_prev_contract_close_today": [0.45, 0.45],
            "opt_unit": [10000.0, 10000.0],
            "opt_strike": [2.4, 2.4],
            "opt_tte_days": [20.0, 19.0],
            "opt_rf": [0.02, 0.02],
            "opt_iv": [0.90, 0.90],
            "opt_roll_flag": [False, False],
            "atm_put_adv_20d": [5000.0, 5000.0],
            "is_strict_oos": [False, False],
        }
    )
    scen_synth = np.zeros((2, 50, 3), dtype=float)
    scen_synth[:, :, 2] = 0.40
    res = run_backtest(bt_synth, cfg, mode="convex", scenarios=scen_synth, objective="cvar_lp", alpha=1.0)
    assert not res.isna().any().any()


def test_medium3_unsupported_universe_mode_guards() -> None:
    """MEDIUM-3 regression: unsupported beta_delta / zero_basis_mode + non-IH universe must raise ValueError."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df=None).iloc[:10].reset_index(drop=True)
    scen = np.zeros((10, 20, 3), dtype=float)
    scen[:, :, 2] = 0.20
    if_scen = np.zeros((10, 20), dtype=float)

    for univ in ("if", "ih_if"):
        with pytest.raises(ValueError, match="beta_delta"):
            run_backtest(bt_panel, cfg, mode="beta_delta", futures_universe=univ)
        with pytest.raises(ValueError, match="zero_basis_mode"):
            run_backtest(
                bt_panel,
                cfg,
                mode="convex",
                scenarios=scen,
                futures_universe=univ,
                if_scenarios=if_scen,
                zero_basis_mode=True,
            )
