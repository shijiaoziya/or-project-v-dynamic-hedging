"""Run Milestone 5 full real-market backtest, efficient frontiers, sensitivity, and plots."""

from __future__ import annotations

import sys
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from hedging.backtest.engine import prepare_backtest_panel, run_backtest
from hedging.backtest.metrics import compute_backtest_summary
from hedging.backtest.plots import (
    plot_efficient_frontiers,
    plot_equity_and_drawdown,
    plot_sensitivity_and_stress,
    plot_weights_structure,
)
from hedging.config import get_project_root, load_config

_WORKER_CTX: dict[str, Any] = {}


def _init_worker(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scenarios_map: dict[str, np.ndarray],
) -> None:
    _WORKER_CTX["bt_panel"] = bt_panel
    _WORKER_CTX["cfg"] = cfg
    _WORKER_CTX["scenarios_map"] = scenarios_map


def _run_frontier_worker(task: tuple[str, str, str, float]) -> tuple[str, float, dict[str, float]]:
    family, scen_key, objective, alpha = task
    bt_panel = _WORKER_CTX["bt_panel"]
    cfg = _WORKER_CTX["cfg"]
    scen = _WORKER_CTX["scenarios_map"][scen_key]
    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    res = run_backtest(
        bt_panel,
        cfg,
        mode="convex",
        scenarios=scen,
        objective=objective,
        alpha=alpha,
    )
    summary = compute_backtest_summary(res, trading_days_per_year=tdpy)
    return family, alpha, summary


def _summarize_slice(
    df: pd.DataFrame,
    mask: np.ndarray,
    tdpy: int,
) -> dict[str, float]:
    sub = df.loc[mask]
    return compute_backtest_summary(sub, trading_days_per_year=tdpy)


def main() -> None:
    """Execute Milestone 5 backtest suite and export tables and figures."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    outputs_dir = root / cfg["paths"]["outputs_dir"]
    tables_dir = outputs_dir / "tables"
    figures_dir = outputs_dir / "figures"
    tables_dir.mkdir(parents=True, exist_ok=True)
    figures_dir.mkdir(parents=True, exist_ok=True)

    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    alpha_grid = [float(a) for a in cfg["optimization"]["alpha_grid"]]
    rep_alpha = float(cfg["optimization"]["default_alpha"])
    dro_rho_default = float(cfg["optimization"]["dro_rho_default"])
    stress_periods: dict[str, list[str]] = cfg["stress_periods"]

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)

    scenarios_map = {
        "saa": np.load(processed_dir / "scenarios_saa.npz")["scenarios"],
        "gjr_garch": np.load(processed_dir / "scenarios_gjr_garch.npz")["scenarios"],
        "chronos_bolt": np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"],
    }

    print(f"1/4 Running 8 core mainline strategies (alpha={rep_alpha}, dro_rho={dro_rho_default})...", flush=True)
    curves: dict[str, pd.DataFrame] = {}
    curves["No Hedge"] = run_backtest(bt_panel, cfg, mode="no_hedge")
    curves["Dynamic Beta-Delta"] = run_backtest(
        bt_panel, cfg, mode="beta_delta", full_panel=panel
    )

    core_convex_specs = [
        ("SAA + MV", "saa", "mv_socp"),
        ("GJR-GARCH + MV", "gjr_garch", "mv_socp"),
        ("Chronos-Bolt + MV", "chronos_bolt", "mv_socp"),
        ("Chronos-Bolt + SemiVar", "chronos_bolt", "semivar_socp"),
        ("Chronos-Bolt + CVaR", "chronos_bolt", "cvar_lp"),
    ]
    for name, skey, obj in core_convex_specs:
        curves[name] = run_backtest(
            bt_panel,
            cfg,
            mode="convex",
            scenarios=scenarios_map[skey],
            objective=obj,
            alpha=rep_alpha,
        )
        print(f"  Completed {name}", flush=True)

    curves["Chronos-Bolt + DRO-CVaR"] = run_backtest(
        bt_panel,
        cfg,
        mode="convex",
        scenarios=scenarios_map["chronos_bolt"],
        objective="cvar_lp",
        alpha=rep_alpha,
        dro_rho=dro_rho_default,
    )
    print("  Completed Chronos-Bolt + DRO-CVaR", flush=True)

    # Sanity check: mv_qp vs mv_socp on Chronos-Bolt at rep_alpha
    mv_qp_df = run_backtest(
        bt_panel,
        cfg,
        mode="convex",
        scenarios=scenarios_map["chronos_bolt"],
        objective="mv_qp",
        alpha=rep_alpha,
    )
    mv_qp_sum = compute_backtest_summary(mv_qp_df, trading_days_per_year=tdpy)
    print(
        f"  Sanity check Chronos+MV_QP: AnnRet={mv_qp_sum['ann_return']:.4f}, "
        f"Sharpe={mv_qp_sum['sharpe']:.3f}",
        flush=True,
    )

    # Build m5_strategy_summary.csv (full_sample + strict_oos)
    summary_rows: list[dict[str, Any]] = []
    for name, df in curves.items():
        full_mask = np.ones(len(df), dtype=bool)
        oos_mask = df["is_strict_oos"].to_numpy(dtype=bool)
        for sample_label, mask in [("full_sample", full_mask), ("strict_oos", oos_mask)]:
            s = _summarize_slice(df, mask, tdpy)
            s["strategy"] = name
            s["sample"] = sample_label
            summary_rows.append(s)

    summary_df = pd.DataFrame(summary_rows)
    summary_df.to_csv(tables_dir / "m5_strategy_summary.csv", index=False)

    # Build m5_stress_regimes.csv
    stress_rows: list[dict[str, Any]] = []
    for name, df in curves.items():
        dates = pd.to_datetime(df["date"])
        for regime, (s_str, e_str) in stress_periods.items():
            mask = ((dates >= pd.Timestamp(s_str)) & (dates <= pd.Timestamp(e_str))).to_numpy()
            if not np.any(mask):
                continue
            s = _summarize_slice(df, mask, tdpy)
            s["strategy"] = name
            s["regime"] = regime
            stress_rows.append(s)
    stress_df = pd.DataFrame(stress_rows)
    stress_df.to_csv(tables_dir / "m5_stress_regimes.csv", index=False)

    # 2/4 Efficient frontier sweep across 5 families x 10 alpha values
    print("2/4 Running efficient frontier sweep (5 families x 10 alphas)...", flush=True)
    frontier_rows: list[dict[str, Any]] = []
    tasks: list[tuple[str, str, str, float]] = []
    for name, skey, obj in core_convex_specs:
        for a in alpha_grid:
            if abs(a - rep_alpha) < 1e-12:
                s = compute_backtest_summary(curves[name], trading_days_per_year=tdpy)
                s["family"] = name
                s["alpha"] = a
                frontier_rows.append(s)
            else:
                tasks.append((name, skey, obj, a))

    with ProcessPoolExecutor(
        max_workers=4,
        initializer=_init_worker,
        initargs=(bt_panel, cfg, scenarios_map),
    ) as pool:
        futs = [pool.submit(_run_frontier_worker, t) for t in tasks]
        for idx, fut in enumerate(as_completed(futs), start=1):
            fam, a, s = fut.result()
            s["family"] = fam
            s["alpha"] = a
            frontier_rows.append(s)
            if idx % 5 == 0 or idx == len(futs):
                print(f"  Frontier progress: {idx}/{len(futs)}", flush=True)

    frontier_df = pd.DataFrame(frontier_rows).sort_values(["family", "alpha"]).reset_index(drop=True)
    frontier_df.to_csv(tables_dir / "m5_frontier.csv", index=False)

    # 3/4 Sensitivity analysis on Chronos-Bolt + CVaR
    print("3/4 Running sensitivity scenarios...", flush=True)
    vrp_grid = [float(v) for v in cfg["costs"]["vrp_grid"] if float(v) > 0.0]
    sens_specs = [
        (
            "Baseline (Daily, 1x Cost, Real IH)",
            {"alpha": rep_alpha, "rebalance_every": 1, "cost_multiplier": 1.0, "zero_basis_mode": False},
        ),
        (
            "Weekly Rebalance (5D)",
            {"alpha": rep_alpha, "rebalance_every": 5, "cost_multiplier": 1.0, "zero_basis_mode": False},
        ),
        (
            "Zero-Cost (0x Cost, alpha=0)",
            {"alpha": 0.0, "rebalance_every": 1, "cost_multiplier": 0.0, "zero_basis_mode": False},
        ),
        (
            "2x Stress Cost",
            {"alpha": rep_alpha, "rebalance_every": 1, "cost_multiplier": 2.0, "zero_basis_mode": False},
        ),
        *(
            (
                f"VRP Spread (+{v * 100:.0f}% IV)",
                {
                    "alpha": rep_alpha,
                    "rebalance_every": 1,
                    "cost_multiplier": 1.0,
                    "zero_basis_mode": False,
                    "vrp_spread": v,
                },
            )
            for v in vrp_grid
        ),
        (
            "Zero-Basis Theoretical Futures",
            {"alpha": rep_alpha, "rebalance_every": 1, "cost_multiplier": 1.0, "zero_basis_mode": True},
        ),
    ]
    sens_rows: list[dict[str, Any]] = []
    for label, kw in sens_specs:
        if label.startswith("Baseline"):
            df_s = curves["Chronos-Bolt + CVaR"]
        else:
            df_s = run_backtest(
                bt_panel,
                cfg,
                mode="convex",
                scenarios=scenarios_map["chronos_bolt"],
                objective="cvar_lp",
                **kw,
            )
        s = compute_backtest_summary(df_s, trading_days_per_year=tdpy)
        s["scenario"] = label
        sens_rows.append(s)

    sensitivity_df = pd.DataFrame(sens_rows)
    sensitivity_df.to_csv(tables_dir / "m5_sensitivity.csv", index=False)

    # 4/4 Generate 4 publication-grade 300-DPI figures
    print("4/4 Generating 4 figures in outputs/figures/...", flush=True)
    plot_equity_and_drawdown(curves, figures_dir / "fig1_equity_curves.png")
    plot_efficient_frontiers(frontier_df, summary_df, figures_dir / "fig2_efficient_frontier.png")
    plot_weights_structure(curves, stress_periods, figures_dir / "fig3_weights_structure.png")
    plot_sensitivity_and_stress(sensitivity_df, stress_df, figures_dir / "fig4_sensitivity_and_stress.png")

    print("Milestone 5 backtest & frontier suite complete.", flush=True)


if __name__ == "__main__":
    main()
