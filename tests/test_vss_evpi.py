"""Hard invariant tests for Birge-Louveaux VSS/EVPI decomposition and EV backtest."""

from __future__ import annotations

import numpy as np
import pandas as pd

from hedging.backtest.engine import compute_contract_scenario_iv, prepare_backtest_panel
from hedging.config import get_project_root, load_config
from hedging.optimization.solvers import ConvexHedgingOptimizer
from hedging.optimization.stochastic_value import (
    compute_daily_vss_evpi,
    run_ev_deterministic_backtest,
    solve_ws_scenarios_fast,
)
from hedging.pricing.black_scholes import map_scenarios_to_payoffs


def test_birge_louveaux_sandwich_inequality() -> None:
    """Verify WS_t <= RP_t <= EEV_t with 0 violations on 1,995d and fast WS parity vs CVXPY."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)
    scen = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]
    alpha = float(cfg["optimization"]["default_alpha"])

    for rho in (0.0, 0.05):
        df = compute_daily_vss_evpi(
            bt_panel=bt_panel,
            cfg=cfg,
            scenarios=scen,
            alpha=alpha,
            dro_rho=rho,
        )
        assert not df.isna().any().any()
        assert int(df["violation_ws_rp"].sum()) == 0
        assert int(df["violation_rp_eev"].sum()) == 0
        assert float(df["vss"].mean()) > 0.0
        assert float(df["evpi"].mean()) > 0.0

    # Cross-check fast vectorized WS solver against raw CVXPY on sample days
    opt_cfg = cfg["optimization"]
    costs_cfg = cfg["costs"]
    hor_cfg = cfg["horizon"]
    c_fut = (float(costs_cfg["futures_fee_bps"]) + float(costs_cfg["futures_slippage_bps"])) / 10_000.0
    opt_fee_cny = float(costs_cfg["option_fee_per_contract_cny"])
    opt_slip_px = float(costs_cfg["option_slippage_ticks"]) * float(costs_cfg["option_tick_size"])
    tdpy = int(hor_cfg["trading_days_per_year"])
    horizon_days = int(hor_cfg["forecast_horizon_days"])
    vol_floor = float(cfg["scenarios"]["vol_floor"])
    iv_max = float(cfg["real_data"]["iv_max"])

    for rho in (0.0, 0.05):
        cvx_1s = ConvexHedgingOptimizer(
            n_scenarios=1,
            objective="cvar_lp",
            cvar_beta=float(opt_cfg["cvar_beta"]),
            futures_bounds=tuple(opt_cfg["futures_bounds"]),
            put_bounds=tuple(opt_cfg["put_bounds"]),
            futures_margin_rate=float(opt_cfg["futures_margin_rate"]),
            max_margin_usage=float(opt_cfg["max_margin_usage"]),
            dro_rho=rho,
        )
        for t in (0, 250, 1000):
            row = bt_panel.iloc[t]
            c_put = (opt_fee_cny / float(row["opt_unit"]) + opt_slip_px) / float(row["close_50"])
            costs_vec = np.array([c_fut, c_put], dtype=float)
            put_ratio = float(row["opt_close"]) / float(row["close_50"])
            x_prev_eff = np.array([-0.25, 0.15], dtype=float)

            iv_atm = float(row["iv_atm_put"]) if np.isfinite(row["iv_atm_put"]) else float(row["rv_20d_50_ann"])
            sig_c = compute_contract_scenario_iv(
                float(row["opt_iv"]), scen[t, :, 2], iv_atm, vol_floor=vol_floor, iv_max=iv_max
            )
            h_t, sigma_mat = map_scenarios_to_payoffs(
                s_t=float(row["close_50"]),
                k=float(row["opt_strike"]),
                tau_t=max(float(row["opt_tte_days"]) / float(tdpy), 1.0 / float(tdpy)),
                r_t=float(row["opt_rf"]),
                sigma_t=float(row["opt_iv"]),
                r_spot_scen=scen[t, :, 0],
                r_50_scen=scen[t, :, 1],
                sigma_50_scen=sig_c,
                horizon_days=horizon_days,
                trading_days_per_year=tdpy,
            )
            l_fast = solve_ws_scenarios_fast(
                h_t=h_t,
                sigma_mat=sigma_mat,
                x_prev_eff=x_prev_eff,
                costs=costs_vec,
                alpha=alpha,
                put_price_ratio=put_ratio,
                dro_rho=rho,
            )
            l_cvx = np.array(
                [
                    cvx_1s.solve(
                        h_t=np.array([h_t[s]]),
                        sigma_mat=sigma_mat[s : s + 1],
                        x_prev_eff=x_prev_eff,
                        costs=costs_vec,
                        alpha=alpha,
                        put_price_ratio=put_ratio,
                    ).objective_value
                    for s in range(0, 300, 15)
                ]
            )
            max_err = float(np.max(np.abs(l_fast[::15] - l_cvx)))
            assert max_err < 1e-5, f"WS parity mismatch at t={t}, rho={rho}: {max_err}"


def test_vss_strictly_positive_under_uncertainty() -> None:
    """Verify VSS > 0 on a representative 100-day volatile slice."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df).iloc[:100].reset_index(drop=True)
    scen = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"][:100]

    df = compute_daily_vss_evpi(
        bt_panel=bt_panel,
        cfg=cfg,
        scenarios=scen,
        alpha=float(cfg["optimization"]["default_alpha"]),
        dro_rho=0.0,
    )
    assert float(df["vss"].mean()) > 0.0


def test_ev_backtest_fund_conservation_and_causality() -> None:
    """Verify EV deterministic backtest fund conservation <1e-10 and causal truncation invariance."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)
    scen = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]
    alpha = float(cfg["optimization"]["default_alpha"])

    res_120 = run_ev_deterministic_backtest(
        bt_panel=bt_panel.iloc[:120].reset_index(drop=True),
        cfg=cfg,
        scenarios=scen[:120],
        alpha=alpha,
        dro_rho=0.05,
    )
    res_60 = run_ev_deterministic_backtest(
        bt_panel=bt_panel.iloc[:60].reset_index(drop=True),
        cfg=cfg,
        scenarios=scen[:60],
        alpha=alpha,
        dro_rho=0.05,
    )

    assert not res_120.isna().any().any()
    np.testing.assert_allclose(res_120["net_ret"], res_120["gross_ret"] - res_120["cost"], atol=1e-10)
    assert (res_120["margin_usage"] <= float(cfg["optimization"]["max_margin_usage"]) + 1e-6).all()

    for col in ("net_ret", "gross_ret", "cost", "x_fut", "x_put", "nav"):
        max_diff = float(np.max(np.abs(res_120[col].iloc[:60].to_numpy() - res_60[col].to_numpy())))
        assert max_diff == 0.0, f"Causal truncation mismatch in {col}: {max_diff}"
