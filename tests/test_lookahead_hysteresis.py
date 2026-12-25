"""Invariant, parity, causality, and unit tests for Look-Ahead + Asymmetric Hysteresis."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from hedging.backtest.engine import (
    build_lookahead_step_inputs,
    prepare_backtest_panel,
    run_lookahead_backtest,
)
from hedging.config import get_project_root, load_config
from hedging.optimization.solvers import (
    LookAheadHedgingOptimizer,
    apply_asymmetric_hysteresis,
)

REF_PARQUET = Path(
    r"C:\Users\Lenovo\.gemini\antigravity\brain\f816e7b7-bb31-4c3e-a87b-77e312a750d7"
    r"\scratch\champion_sprint\track1_multihorizon\02_LA_w75_Hyst_15_03_20_03.parquet"
)


def test_asymmetric_hysteresis_deadzone_unit_cases() -> None:
    """Verify entry, deadzone hold, asymmetric increase/decrease, and exit thresholds."""
    th_enter, d_inc, d_dec, th_exit = 0.15, 0.03, 0.20, 0.03

    # 1. Entry from zero: below theta_enter stays 0; at/above theta_enter enters
    x_prev = np.array([0.0, 0.0])
    out_below = apply_asymmetric_hysteresis(
        np.array([-0.14, 0.14]), x_prev, th_enter, d_inc, d_dec, th_exit
    )
    np.testing.assert_allclose(out_below, [0.0, 0.0], atol=1e-12)

    out_enter = apply_asymmetric_hysteresis(
        np.array([-0.15, 0.20]), x_prev, th_enter, d_inc, d_dec, th_exit
    )
    np.testing.assert_allclose(out_enter, [-0.15, 0.20], atol=1e-12)

    # 2. Increase from non-zero: < delta_inc holds; >= delta_inc updates
    x_prev = np.array([-0.30, 0.20])
    out_inc_hold = apply_asymmetric_hysteresis(
        np.array([-0.32, 0.22]), x_prev, th_enter, d_inc, d_dec, th_exit
    )
    np.testing.assert_allclose(out_inc_hold, [-0.30, 0.20], atol=1e-12)

    out_inc_go = apply_asymmetric_hysteresis(
        np.array([-0.34, 0.23]), x_prev, th_enter, d_inc, d_dec, th_exit
    )
    np.testing.assert_allclose(out_inc_go, [-0.34, 0.23], atol=1e-12)

    # 3. Decrease from non-zero: < delta_dec holds; >= delta_dec updates; <= theta_exit exits
    x_prev = np.array([-0.50, 0.40])
    out_dec_hold = apply_asymmetric_hysteresis(
        np.array([-0.35, 0.25]), x_prev, th_enter, d_inc, d_dec, th_exit
    )
    np.testing.assert_allclose(out_dec_hold, [-0.50, 0.40], atol=1e-12)

    out_dec_go = apply_asymmetric_hysteresis(
        np.array([-0.29, 0.19]), x_prev, th_enter, d_inc, d_dec, th_exit
    )
    np.testing.assert_allclose(out_dec_go, [-0.29, 0.19], atol=1e-12)

    out_exit = apply_asymmetric_hysteresis(
        np.array([-0.03, 0.02]), x_prev, th_enter, d_inc, d_dec, th_exit
    )
    np.testing.assert_allclose(out_exit, [0.0, 0.0], atol=1e-12)


def test_lookahead_backtest_parity_causality_and_invariants() -> None:
    """Verify exact parity vs reference, 2023-12-29 causal truncation invariance, conservation, margin & ADV."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)
    scen = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]

    df_full = run_lookahead_backtest(bt_panel=bt_panel, cfg=cfg, scenarios=scen)
    assert not df_full.isna().any().any()

    # 1. Fund conservation: gross - cost == net
    np.testing.assert_allclose(
        df_full["net_ret"].to_numpy(),
        df_full["gross_ret"].to_numpy() - df_full["cost"].to_numpy(),
        atol=1e-10,
    )

    # 2. Margin <= 30% and ADV <= 10%
    max_margin = float(cfg["optimization"]["max_margin_usage"])
    max_adv = float(cfg["real_data"]["max_adv_participation"])
    assert (df_full["margin_usage"] <= max_margin + 1e-6).all()
    assert float(df_full["part_fut"].max()) <= max_adv + 1e-6
    assert float(df_full["part_put"].max()) <= max_adv + 1e-6

    # 3. Exact parity <= 1e-6 vs reference parquet
    if REF_PARQUET.exists():
        ref_df = pd.read_parquet(REF_PARQUET)
        for col in (
            "gross_ret",
            "cost",
            "net_ret",
            "x_fut",
            "x_put",
            "turnover",
            "part_fut",
            "part_put",
            "margin_usage",
            "nav",
        ):
            max_diff = float(np.max(np.abs(df_full[col].to_numpy() - ref_df[col].to_numpy())))
            assert max_diff <= 1e-6, f"Parity mismatch in {col}: {max_diff}"

    # 4. Causal truncation invariance at 2023-12-29 (0.0)
    cutoff = pd.Timestamp("2023-12-29")
    trunc_mask = pd.to_datetime(bt_panel["date"]) <= cutoff
    n_trunc = int(trunc_mask.sum())
    assert n_trunc > 0 and n_trunc < len(bt_panel)
    df_trunc = run_lookahead_backtest(
        bt_panel=bt_panel.iloc[:n_trunc].reset_index(drop=True),
        cfg=cfg,
        scenarios=scen[:n_trunc],
    )
    for col in ("gross_ret", "cost", "net_ret", "x_fut", "x_put", "turnover", "margin_usage", "nav"):
        max_diff = float(
            np.max(np.abs(df_full[col].iloc[:n_trunc].to_numpy() - df_trunc[col].to_numpy()))
        )
        assert max_diff == 0.0, f"Causal truncation mismatch at 2023-12-29 in {col}: {max_diff}"


def test_lookahead_birge_louveaux_ws_rp_eev_invariant() -> None:
    """Verify WS <= RP <= EEV with 0 violations on representative days (incl. roll days) and exported summary."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)
    scen = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]

    opt_cfg = cfg["optimization"]
    costs_cfg = cfg["costs"]
    la_cfg = cfg["lookahead"]
    alpha = float(opt_cfg["default_alpha"])
    dro_rho = float(opt_cfg["dro_rho_default"])
    c_fut = (float(costs_cfg["futures_fee_bps"]) + float(costs_cfg["futures_slippage_bps"])) / 10_000.0
    opt_fee_cny = float(costs_cfg["option_fee_per_contract_cny"])
    opt_slip_px = float(costs_cfg["option_slippage_ticks"]) * float(costs_cfg["option_tick_size"])

    n_scen = int(scen.shape[1])
    perm_idx = np.random.default_rng(int(cfg["project"]["seed"])).permutation(n_scen)

    la_rp = LookAheadHedgingOptimizer(
        n_scenarios=n_scen,
        cvar_beta=float(opt_cfg["cvar_beta"]),
        futures_bounds=tuple(opt_cfg["futures_bounds"]),
        put_bounds=tuple(opt_cfg["put_bounds"]),
        futures_margin_rate=float(opt_cfg["futures_margin_rate"]),
        max_margin_usage=float(opt_cfg["max_margin_usage"]),
        dro_rho=dro_rho,
        w_10d=float(la_cfg["w_10d"]),
        beta_cost2=float(la_cfg["beta_cost2"]),
        beta_roll=float(la_cfg["beta_roll"]),
        solver="CLARABEL",
    )
    la_1s = LookAheadHedgingOptimizer(
        n_scenarios=1,
        cvar_beta=float(opt_cfg["cvar_beta"]),
        futures_bounds=tuple(opt_cfg["futures_bounds"]),
        put_bounds=tuple(opt_cfg["put_bounds"]),
        futures_margin_rate=float(opt_cfg["futures_margin_rate"]),
        max_margin_usage=float(opt_cfg["max_margin_usage"]),
        dro_rho=dro_rho,
        w_10d=float(la_cfg["w_10d"]),
        beta_cost2=float(la_cfg["beta_cost2"]),
        beta_roll=float(la_cfg["beta_roll"]),
        solver="CLARABEL",
    )

    # Test RP <= EEV on 5 representative days, and exact full-300-scenario WS <= RP on t=0
    sample_days = [0, 250, 1000, 1453, 1800]
    x_pe = np.array([-0.25, 0.15], dtype=float)
    for t in sample_days:
        row = bt_panel.iloc[t]
        c_put = (opt_fee_cny / float(row["opt_unit"]) + opt_slip_px) / float(row["close_50"])
        costs_vec = np.array([c_fut, c_put], dtype=float)
        put_ratio = float(row["opt_close"]) / float(row["close_50"])
        h1, sig1, h2, sig2, roll_soon = build_lookahead_step_inputs(
            bt_panel=bt_panel, cfg=cfg, scenarios=scen, t=t, perm_idx=perm_idx
        )
        rp_val = la_rp.solve(h1, sig1, h2, sig2, x_pe, costs_vec, alpha, roll_soon, put_ratio).objective_value

        h1_m = np.array([float(np.mean(h1))], dtype=float)
        sig1_m = np.mean(sig1, axis=0, keepdims=True)
        h2_m = np.array([float(np.mean(h2))], dtype=float)
        sig2_m = np.mean(sig2, axis=0, keepdims=True)
        x1_ev = la_1s.solve(h1_m, sig1_m, h2_m, sig2_m, x_pe, costs_vec, alpha, roll_soon, put_ratio).x
        eev_val = la_rp.solve(
            h1, sig1, h2, sig2, x_pe, costs_vec, alpha, roll_soon, put_ratio, fixed_x1=x1_ev
        ).objective_value
        assert rp_val <= eev_val + 1e-6

        if t == 0:
            ws_vals = [
                la_1s.solve(
                    h1[s : s + 1],
                    sig1[s : s + 1],
                    h2[s : s + 1],
                    sig2[s : s + 1],
                    x_pe,
                    costs_vec,
                    alpha,
                    roll_soon,
                    put_ratio,
                ).objective_value
                for s in range(n_scen)
            ]
            ws_val = float(np.mean(ws_vals))
            assert ws_val <= rp_val + 1e-6

    # Verify full-sample 1,995-day exported VSS summary if already generated
    vss_path = root / cfg["paths"]["outputs_dir"] / "tables" / "champion_v3_vss_summary.csv"
    if vss_path.exists():
        vss_df = pd.read_csv(vss_path)
        assert int(vss_df["n_violations_ws_rp"].sum()) == 0
        assert int(vss_df["n_violations_rp_eev"].sum()) == 0
        full_row = vss_df.loc[vss_df["slice"] == "full_sample"].iloc[0]
        assert int(full_row["n_days"]) == len(bt_panel)
        assert float(full_row["ws_mean"]) <= float(full_row["rp_mean"]) <= float(full_row["eev_mean"])
    else:
        pytest.skip("champion_v3_vss_summary.csv not yet generated; run scripts/run_v3_champion.py first.")
