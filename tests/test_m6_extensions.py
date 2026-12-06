"""Tests for Milestone 6 extensions (DRO, MPC, Bull-Long, IH/IF) and Gate 5 audit."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest
from scipy import stats

from hedging.backtest.engine import prepare_backtest_panel, run_backtest
from hedging.backtest.overfitting_audit import (
    benjamini_hochberg_fdr,
    compute_cscv_pbo,
    deflated_sharpe_ratio,
    expected_max_sharpe,
)
from hedging.config import get_project_root, load_config
from hedging.optimization.mpc import MultiStepLookaheadOptimizer
from hedging.optimization.solvers import ConvexHedgingOptimizer


def _synthetic_payoffs(seed: int = 123, n_scen: int = 100) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    r_spot = rng.normal(0.001, 0.025, size=n_scen)
    r_50 = 0.85 * r_spot + rng.normal(0.0, 0.008, size=n_scen)
    put_payoff = np.maximum(-r_50, 0.0) - 0.008
    sigma_mat = np.column_stack([r_50, put_payoff])
    return r_spot, sigma_mat


def test_m6a_dro_weight_norm_shrinkage_monotonic() -> None:
    """Increasing Wasserstein DRO radius rho must monotonically shrink ||x_t||_2."""
    h_t, sigma_mat = _synthetic_payoffs()
    x_prev = np.zeros(2, dtype=float)
    costs = np.array([1.15e-4, 1.5e-3], dtype=float)
    norms: list[float] = []
    for rho in [0.0, 0.005, 0.01, 0.02, 0.05]:
        opt = ConvexHedgingOptimizer(
            n_scenarios=len(h_t),
            objective="cvar_lp",
            dro_rho=rho,
        )
        res = opt.solve(
            h_t=h_t,
            sigma_mat=sigma_mat,
            x_prev_eff=x_prev,
            costs=costs,
            alpha=1.0,
            put_price_ratio=0.02,
        )
        norms.append(float(np.linalg.norm(res.x, ord=2)))

    for i in range(len(norms) - 1):
        assert norms[i + 1] <= norms[i] + 1e-6


def test_m6b_mpc_rollover_state_breaking_no_free_rollover() -> None:
    """MPC must charge double-sided turnover |x_{k-1}| + |x_k| on contract rollovers."""
    h_t, sigma_mat = _synthetic_payoffs()
    mpc = MultiStepLookaheadOptimizer(n_scenarios=len(h_t), horizon=3, objective="cvar_lp")
    x_prev = np.array([-0.5, 0.2], dtype=float)
    costs = np.array([1.15e-4, 1.5e-3], dtype=float)

    roll_k0 = np.array([[True, True], [False, False], [False, False]], dtype=bool)
    res_roll = mpc.solve(
        h_t=h_t,
        sigma_mat=sigma_mat,
        x_prev_eff=x_prev,
        costs=costs,
        alpha=10.0,
        put_price_ratio=0.02,
        roll_flags=roll_k0,
    )
    # Force-closed previous position: v_plus - v_minus == x_prev
    np.testing.assert_allclose(res_roll.v_plus - res_roll.v_minus, x_prev, atol=1e-6)
    # New position opened from zero: u_plus - u_minus == x_0
    np.testing.assert_allclose(res_roll.u_plus - res_roll.u_minus, res_roll.x, atol=1e-6)
    total_to = float(np.sum(res_roll.v_plus + res_roll.v_minus + res_roll.u_plus + res_roll.u_minus))
    expected_to = float(np.sum(np.abs(x_prev)) + np.sum(np.abs(res_roll.x)))
    assert np.isclose(total_to, expected_to, atol=1e-5)

    # Upcoming k=1 rollover should discourage opening a huge new position at k=0 from 0
    roll_k1 = np.array([[False, False], [True, True], [False, False]], dtype=bool)
    res_no_roll = mpc.solve(
        h_t=h_t,
        sigma_mat=sigma_mat,
        x_prev_eff=np.zeros(2),
        costs=costs,
        alpha=50.0,
        put_price_ratio=0.02,
        roll_flags=None,
    )
    res_pre_roll = mpc.solve(
        h_t=h_t,
        sigma_mat=sigma_mat,
        x_prev_eff=np.zeros(2),
        costs=costs,
        alpha=50.0,
        put_price_ratio=0.02,
        roll_flags=roll_k1,
    )
    assert np.linalg.norm(res_pre_roll.x) <= np.linalg.norm(res_no_roll.x) + 1e-5


def test_m6c_bull_long_bounds_and_margin_constraint() -> None:
    """Bull-long optimizer must respect futures_bounds=[-1.0, 0.3] and margin <= 0.30."""
    rng = np.random.default_rng(7)
    h_t = rng.normal(0.015, 0.02, size=100)
    r_50 = rng.normal(0.020, 0.02, size=100)
    put_payoff = np.maximum(-r_50, 0.0) - 0.005
    sigma_mat = np.column_stack([r_50, put_payoff])

    opt = ConvexHedgingOptimizer(
        n_scenarios=100,
        objective="cvar_lp",
        futures_bounds=(-1.0, 0.3),
        return_lambda=0.2,
    )
    res = opt.solve(
        h_t=h_t,
        sigma_mat=sigma_mat,
        x_prev_eff=np.zeros(2),
        costs=np.array([1.15e-4, 1.5e-3]),
        alpha=1.0,
        put_price_ratio=0.02,
    )
    assert -1.0 - 1e-6 <= res.x[0] <= 0.3 + 1e-6
    assert 0.0 - 1e-6 <= res.x[1] <= 1.0 + 1e-6
    margin = 0.12 * abs(res.x[0]) + 0.02 * res.x[1]
    assert margin <= 0.30 + 1e-6


def test_m6d_ih_if_ih_if_fund_conservation_and_no_nans() -> None:
    """Run 40-day slices for IH, IF, and IH+IF to verify fund conservation and 0 NaNs."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df).iloc[:40].reset_index(drop=True)
    scen = np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"][:40]
    if_scen = scen[:, :, 1].copy()

    for univ in ("ih", "if", "ih_if"):
        res = run_backtest(
            bt_panel,
            cfg,
            mode="convex",
            scenarios=scen,
            objective="cvar_lp",
            alpha=10.0,
            futures_universe=univ,
            if_scenarios=None if univ == "ih" else if_scen,
        )
        assert not res.isna().any().any(), f"NaNs in {univ}"
        np.testing.assert_allclose(res["net_ret"], res["gross_ret"] - res["cost"], atol=1e-10)
        assert (res["margin_usage"] <= float(cfg["optimization"]["max_margin_usage"]) + 1e-6).all()


def test_gate5_dsr_pbo_bh_fdr_analytical_cases() -> None:
    """Verify Gate 5 DSR, CSCV-PBO, and BH-FDR against analytical edge cases."""
    e10 = expected_max_sharpe(n_trials=10, sr_std=0.05)
    e100 = expected_max_sharpe(n_trials=100, sr_std=0.05)
    assert e100 > e10 > 0.0

    # Analytical normal-return DSR check
    sr_obs = 0.08
    n_obs = 1000
    dsr_res = deflated_sharpe_ratio(
        observed_sr=sr_obs,
        n_trials=20,
        sr_std=0.02,
        n_obs=n_obs,
        skew=0.0,
        kurtosis_raw=3.0,
    )
    expected_se = np.sqrt((1.0 + 0.5 * (sr_obs ** 2)) / (n_obs - 1))
    assert np.isclose(dsr_res["sr_se"], expected_se, atol=1e-12)
    expected_z = (sr_obs - dsr_res["e_max_sr_period"]) / expected_se
    assert np.isclose(dsr_res["dsr"], float(stats.norm.cdf(expected_z)), atol=1e-12)

    # Dominant strategy in CSCV should yield PBO == 0.0
    rng = np.random.default_rng(99)
    noise = rng.normal(0.0, 0.01, size=(800, 5))
    noise[:, 0] = rng.normal(0.01, 0.002, size=800)  # strictly dominant in every block
    pbo_res = compute_cscv_pbo(noise, n_groups=8, n_test_groups=4, embargo=5)
    assert pbo_res["pbo"] == 0.0
    assert pbo_res["n_splits"] == 70.0

    # Benjamini-Hochberg known case: [0.001, 0.01, 0.03, 0.20, 0.50] at alpha=0.05
    # Thresholds: [0.01, 0.02, 0.03, 0.04, 0.05] -> first 3 rejected!
    pvals = np.array([0.03, 0.50, 0.001, 0.20, 0.01])
    rej, qvals = benjamini_hochberg_fdr(pvals, alpha=0.05)
    assert rej.tolist() == [True, False, True, False, True]
    assert np.all((qvals >= 0.0) & (qvals <= 1.0))


def test_m6_and_gate5_outputs_valid_if_present() -> None:
    """Validate exported M6 & Gate 5 CSVs and PNGs have 0 NaNs when generated."""
    cfg = load_config()
    root = get_project_root()
    out_dir = root / cfg["paths"]["outputs_dir"]

    csv_names = [
        "m6a_dro_results.csv",
        "m6b_mpc_frontier.csv",
        "m6c_bull_long_comparison.csv",
        "m6d_ih_vs_if_comparison.csv",
        "gate5_statistical_audit.csv",
    ]
    for fname in csv_names:
        fpath = out_dir / "tables" / fname
        if not fpath.exists():
            pytest.skip(f"{fname} not yet generated.")
        df = pd.read_csv(fpath)
        assert len(df) > 0
        assert not df.isna().any().any(), f"NaNs found in {fname}"

    fig_names = [
        "fig5_dro_robustness.png",
        "fig6_mpc_frontier.png",
        "fig7_bull_long_comparison.png",
        "fig8_ih_vs_if_comparison.png",
    ]
    for fname in fig_names:
        fpath = out_dir / "figures" / fname
        if not fpath.exists():
            pytest.skip(f"{fname} not yet generated.")
        assert fpath.stat().st_size > 10_000


def test_high2_causal_if_scenarios_correlation_and_truncation() -> None:
    """HIGH-2 regression: 3-asset Paired FHS IF scenarios preserve corr(spot, IF) > 0.74 and 0 leakage."""
    from hedging.forecasting.scenarios import build_causal_if_scenarios

    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)
    scen = np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"]
    seed = int(cfg["project"]["seed"])
    res_win = int(cfg["scenarios"]["residual_window"])
    ewma_lam = float(cfg["scenarios"]["ewma_lambda"])

    if_scen_full = build_causal_if_scenarios(
        panel, bt_panel, scen, seed=seed, resid_window=res_win, ewma_lambda=ewma_lam
    )
    corr_spot_if = float(np.corrcoef(scen[:, :, 0].ravel(), if_scen_full.ravel())[0, 1])
    assert corr_spot_if > 0.74, f"Expected corr_scen(spot, IF) > 0.74, got {corr_spot_if:.4f}"

    # Strict causal truncation test: 1,000-day panel vs full panel
    panel_trunc = panel.iloc[:1000].copy()
    cutoff_date = pd.to_datetime(panel_trunc["date"]).max()
    bt_trunc = bt_panel[bt_panel["date"] <= cutoff_date].copy().reset_index(drop=True)
    n_bt_trunc = len(bt_trunc)
    assert n_bt_trunc > 50
    if_scen_trunc = build_causal_if_scenarios(
        panel_trunc,
        bt_trunc,
        scen[:n_bt_trunc],
        seed=seed,
        resid_window=res_win,
        ewma_lambda=ewma_lam,
    )
    max_err = float(np.max(np.abs(if_scen_full[:n_bt_trunc] - if_scen_trunc)))
    assert max_err == 0.0, f"Causal truncation leakage detected: max_err={max_err}"


def test_high1_mpc_strict_causality_mutated_future_roll_flags() -> None:
    """HIGH-1 regression: mutating future opt_roll_flag / ih_roll_flag at t+1, t+2 must not affect MPC <= t."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df).iloc[:35].copy().reset_index(drop=True)
    scen = np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"][:35]

    res_orig = run_backtest(
        bt_panel,
        cfg,
        mode="mpc",
        scenarios=scen,
        objective="cvar_lp",
        alpha=10.0,
    )

    # Mutate future roll flags on t+1 and t+2 (e.g. t=15 -> mutate rows 16, 17)
    t_cutoff = 15
    bt_mut = bt_panel.copy()
    for row_idx in (t_cutoff + 1, t_cutoff + 2):
        bt_mut.loc[row_idx, "opt_roll_flag"] = not bool(bt_mut.loc[row_idx, "opt_roll_flag"])
        bt_mut.loc[row_idx, "ih_roll_flag"] = not bool(bt_mut.loc[row_idx, "ih_roll_flag"])

    res_mut = run_backtest(
        bt_mut,
        cfg,
        mode="mpc",
        scenarios=scen,
        objective="cvar_lp",
        alpha=10.0,
    )

    for col in ("x_fut", "x_put", "net_ret"):
        diff = float(np.max(np.abs(res_orig[col].iloc[: t_cutoff + 1] - res_mut[col].iloc[: t_cutoff + 1])))
        assert diff == 0.0, f"Future roll flag leakage in MPC column {col}: max_diff={diff}"
