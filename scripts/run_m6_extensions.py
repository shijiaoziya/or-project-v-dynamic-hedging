"""Run Milestone 6 extensions: M6a Wasserstein DRO and M6d IH vs IF comparison."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from hedging.backtest.engine import prepare_backtest_panel, run_backtest
from hedging.backtest.metrics import compute_backtest_summary
from hedging.backtest.plots import (
    plot_dro_robustness,
    plot_ih_vs_if_comparison,
)
from hedging.config import get_project_root, load_config
from hedging.forecasting.scenarios import build_causal_if_scenarios


def _summarize_with_norm(df: pd.DataFrame, mask: np.ndarray, tdpy: int) -> dict[str, float]:
    sub = df.loc[mask]
    s = compute_backtest_summary(sub, trading_days_per_year=tdpy)
    l2_norm = np.sqrt(sub["x_fut"].to_numpy(dtype=float) ** 2 + sub["x_put"].to_numpy(dtype=float) ** 2)
    s["avg_weight_l2_norm"] = float(np.mean(l2_norm))
    return s


def main() -> None:
    """Execute Milestone 6 extension experiments (M6a DRO & M6d IH vs IF) and export tables/figures."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    outputs_dir = root / cfg["paths"]["outputs_dir"]
    tables_dir = outputs_dir / "tables"
    figures_dir = outputs_dir / "figures"
    tables_dir.mkdir(parents=True, exist_ok=True)
    figures_dir.mkdir(parents=True, exist_ok=True)

    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    rep_alpha = float(cfg["optimization"]["default_alpha"])
    dro_rho_grid = [float(r) for r in cfg["optimization"]["dro_rho_grid"]]
    seed = int(cfg["project"]["seed"])

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)
    scen_chronos = np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"]

    full_mask = np.ones(len(bt_panel), dtype=bool)
    oos_mask = bt_panel["is_strict_oos"].to_numpy(dtype=bool)

    # 1. M6a: Wasserstein DRO Sweep
    print("1/2 Running M6a Wasserstein DRO sweep...", flush=True)
    dro_rows: list[dict[str, Any]] = []
    for rho in dro_rho_grid:
        df_dro = run_backtest(
            bt_panel,
            cfg,
            mode="convex",
            scenarios=scen_chronos,
            objective="cvar_lp",
            alpha=rep_alpha,
            dro_rho=rho,
        )
        for sample_label, mask in [("full_sample", full_mask), ("strict_oos", oos_mask)]:
            s = _summarize_with_norm(df_dro, mask, tdpy)
            s["dro_rho"] = rho
            s["sample"] = sample_label
            dro_rows.append(s)
        print(f"  Completed rho={rho:.3f}", flush=True)
    dro_df = pd.DataFrame(dro_rows)
    dro_df.to_csv(tables_dir / "m6a_dro_results.csv", index=False)
    plot_dro_robustness(dro_df, figures_dir / "fig5_dro_robustness.png")

    # 2. M6d: IH vs IF vs IH+IF + 50ETF Put Comparison
    print("2/2 Running M6d IH vs IF vs IH+IF comparison...", flush=True)
    if_scen = build_causal_if_scenarios(panel, bt_panel, scen_chronos, seed=seed)
    ih_if_curves: dict[str, pd.DataFrame] = {
        "IH + Put": run_backtest(
            bt_panel,
            cfg,
            mode="convex",
            scenarios=scen_chronos,
            objective="cvar_lp",
            alpha=rep_alpha,
            futures_universe="ih",
        ),
        "IF + Put": run_backtest(
            bt_panel,
            cfg,
            mode="convex",
            scenarios=scen_chronos,
            objective="cvar_lp",
            alpha=rep_alpha,
            futures_universe="if",
            if_scenarios=if_scen,
        ),
        "IH + IF + Put": run_backtest(
            bt_panel,
            cfg,
            mode="convex",
            scenarios=scen_chronos,
            objective="cvar_lp",
            alpha=rep_alpha,
            futures_universe="ih_if",
            if_scenarios=if_scen,
        ),
    }

    ih_if_rows: list[dict[str, Any]] = []
    for name, df_u in ih_if_curves.items():
        for sample_label, mask in [("full_sample", full_mask), ("strict_oos", oos_mask)]:
            s = _summarize_with_norm(df_u, mask, tdpy)
            s["strategy"] = name
            s["sample"] = sample_label
            if "x_ih" in df_u.columns:
                s["avg_ih_weight"] = float(df_u.loc[mask, "x_ih"].mean())
                s["avg_if_weight"] = float(df_u.loc[mask, "x_if"].mean())
            else:
                s["avg_ih_weight"] = float(df_u.loc[mask, "x_fut"].mean()) if "IH" in name else 0.0
                s["avg_if_weight"] = float(df_u.loc[mask, "x_fut"].mean()) if name.startswith("IF") else 0.0
            ih_if_rows.append(s)

    ih_if_df = pd.DataFrame(ih_if_rows)
    ih_if_df.to_csv(tables_dir / "m6d_ih_vs_if_comparison.csv", index=False)
    plot_ih_vs_if_comparison(ih_if_df, ih_if_curves, figures_dir / "fig6_ih_vs_if_comparison.png")

    print("Milestone 6 extensions suite complete.", flush=True)


if __name__ == "__main__":
    main()
