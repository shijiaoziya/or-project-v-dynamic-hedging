"""Run Birge-Louveaux VSS/EVPI analysis, EV vs RP backtests, and Champion DRO frontier."""

from __future__ import annotations

import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from hedging.backtest.engine import prepare_backtest_panel, run_backtest
from hedging.backtest.metrics import compute_backtest_summary
from hedging.backtest.plots import plot_efficient_frontiers, plot_vss_evpi_analysis
from hedging.config import get_project_root, load_config
from hedging.optimization.stochastic_value import (
    compute_daily_vss_evpi,
    run_ev_deterministic_backtest,
)

_WORKER_CTX: dict[str, Any] = {}


def _init_worker(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scen_lora: np.ndarray,
) -> None:
    _WORKER_CTX["bt_panel"] = bt_panel
    _WORKER_CTX["cfg"] = cfg
    _WORKER_CTX["scen_lora"] = scen_lora


def _run_champion_rho_worker(task: tuple[float, float]) -> tuple[float, pd.DataFrame]:
    alpha, dro_rho = task
    bt_panel = _WORKER_CTX["bt_panel"]
    cfg = _WORKER_CTX["cfg"]
    scen_lora = _WORKER_CTX["scen_lora"]
    df = run_backtest(
        bt_panel,
        cfg,
        mode="convex",
        scenarios=scen_lora,
        objective="cvar_lp",
        alpha=alpha,
        dro_rho=dro_rho,
    )
    return dro_rho, df


def _summarize_vss_slice(
    df: pd.DataFrame,
    mask: np.ndarray,
    model_name: str,
    opt_label: str,
    dro_rho: float,
    regime_label: str,
) -> dict[str, Any]:
    sub = df.loc[mask]
    n_viol = int(sub["violation_ws_rp"].sum() + sub["violation_rp_eev"].sum())
    row: dict[str, Any] = {
        "model": model_name,
        "optimizer": opt_label,
        "dro_rho": float(dro_rho),
        "regime": regime_label,
        "n_days": len(sub),
        "n_violations": n_viol,
    }
    for col in ("ws", "rp", "eev", "vss", "evpi", "vss_pct_eev"):
        vals = sub[col].to_numpy(dtype=float)
        row[f"{col}_mean"] = float(np.mean(vals))
        row[f"{col}_median"] = float(np.median(vals))
        row[f"{col}_p90"] = float(np.percentile(vals, 90))
    return row


def main() -> None:
    """Execute VSS/EVPI decomposition, EV vs RP backtests, and Champion DRO frontier."""
    t0 = time.perf_counter()
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    outputs_dir = root / cfg["paths"]["outputs_dir"]
    tables_dir = outputs_dir / "tables"
    figures_dir = outputs_dir / "figures"
    tables_dir.mkdir(parents=True, exist_ok=True)
    figures_dir.mkdir(parents=True, exist_ok=True)

    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    alpha = float(cfg["optimization"]["default_alpha"])
    stress_periods: dict[str, list[str]] = cfg["stress_periods"]

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)

    scen_lora = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]
    scen_bolt = np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"]
    scen_map = {
        "Chronos-2 LoRA": scen_lora,
        "Chronos-Bolt": scen_bolt,
    }

    # 1/4 Daily Birge-Louveaux VSS & EVPI
    print("1/4 Computing daily VSS/EVPI (4 model x rho configs, 1,995 days each)...", flush=True)
    vss_configs = [
        ("Chronos-2 LoRA", "CVaR", 0.0),
        ("Chronos-2 LoRA", "DRO-CVaR", 0.05),
        ("Chronos-Bolt", "CVaR", 0.0),
        ("Chronos-Bolt", "DRO-CVaR", 0.05),
    ]
    daily_vss_map: dict[tuple[str, float], pd.DataFrame] = {}
    summary_rows: list[dict[str, Any]] = []

    for model_name, opt_label, rho in vss_configs:
        t_cfg = time.perf_counter()
        daily_df = compute_daily_vss_evpi(
            bt_panel=bt_panel,
            cfg=cfg,
            scenarios=scen_map[model_name],
            alpha=alpha,
            dro_rho=rho,
        )
        daily_vss_map[(model_name, rho)] = daily_df

        dates = pd.to_datetime(daily_df["date"])
        full_mask = np.ones(len(daily_df), dtype=bool)
        oos_mask = daily_df["is_strict_oos"].to_numpy(dtype=bool)

        slices: list[tuple[str, np.ndarray]] = [("full_sample", full_mask)]
        for rname, (s_str, e_str) in stress_periods.items():
            rmask = ((dates >= pd.Timestamp(s_str)) & (dates <= pd.Timestamp(e_str))).to_numpy()
            slices.append((rname, rmask))
        slices.append(("strict_oos", oos_mask))

        for rlabel, mask in slices:
            if np.any(mask):
                summary_rows.append(
                    _summarize_vss_slice(daily_df, mask, model_name, opt_label, rho, rlabel)
                )

        n_viol = int(daily_df["violation_ws_rp"].sum() + daily_df["violation_rp_eev"].sum())
        print(
            f"  {model_name} + {opt_label} (rho={rho:.2f}): "
            f"VSS_mean={daily_df['vss'].mean() * 100:.4f}%, "
            f"EVPI_mean={daily_df['evpi'].mean() * 100:.4f}%, "
            f"violations={n_viol} ({time.perf_counter() - t_cfg:.1f}s)",
            flush=True,
        )

    vss_summary_df = pd.DataFrame(summary_rows)
    vss_summary_df.to_csv(tables_dir / "vss_evpi_summary.csv", index=False)

    # 2/4 Realized MTM Backtests: EV vs RP vs No Hedge
    print("2/4 Running EV vs RP vs No Hedge realized MTM backtests...", flush=True)
    realized_curves: dict[str, pd.DataFrame] = {
        "No Hedge": run_backtest(bt_panel, cfg, mode="no_hedge"),
    }
    for model_name in ("Chronos-2 LoRA", "Chronos-Bolt"):
        scen = scen_map[model_name]
        for rho in (0.0, 0.05):
            realized_curves[f"{model_name} EV (ρ={rho:.2f})"] = run_ev_deterministic_backtest(
                bt_panel=bt_panel,
                cfg=cfg,
                scenarios=scen,
                objective="cvar_lp",
                alpha=alpha,
                dro_rho=rho,
            )
            realized_curves[f"{model_name} RP (ρ={rho:.2f})"] = run_backtest(
                bt_panel=bt_panel,
                cfg=cfg,
                mode="convex",
                scenarios=scen,
                objective="cvar_lp",
                alpha=alpha,
                dro_rho=rho,
            )

    realized_rows: list[dict[str, Any]] = []
    for strat_name, df in realized_curves.items():
        full_mask = np.ones(len(df), dtype=bool)
        oos_mask = df["is_strict_oos"].to_numpy(dtype=bool)
        for sample_label, mask in [("full_sample", full_mask), ("strict_oos", oos_mask)]:
            s = compute_backtest_summary(df.loc[mask], trading_days_per_year=tdpy)
            s["strategy"] = strat_name
            s["sample"] = sample_label
            realized_rows.append(s)

    realized_bt_df = pd.DataFrame(realized_rows)
    realized_bt_df.to_csv(tables_dir / "vss_realized_backtest.csv", index=False)

    # 3/4 Champion Chronos-2 LoRA + DRO-CVaR Frontier (rho in [0, 0.08])
    print("3/4 Running Champion Chronos-2 LoRA + DRO-CVaR frontier sweep...", flush=True)
    rho_grid = [0.0, 0.005, 0.01, 0.02, 0.03, 0.04, 0.05, 0.08]
    frontier_rows: list[dict[str, Any]] = []
    rho_tasks: list[tuple[float, float]] = []
    reused_curves: dict[float, pd.DataFrame] = {
        0.0: realized_curves["Chronos-2 LoRA RP (ρ=0.00)"],
        0.05: realized_curves["Chronos-2 LoRA RP (ρ=0.05)"],
    }
    for r in rho_grid:
        if r not in reused_curves:
            rho_tasks.append((alpha, r))

    with ProcessPoolExecutor(
        max_workers=4,
        initializer=_init_worker,
        initargs=(bt_panel, cfg, scen_lora),
    ) as pool:
        futs = [pool.submit(_run_champion_rho_worker, t) for t in rho_tasks]
        for fut in as_completed(futs):
            r, df = fut.result()
            reused_curves[r] = df

    for r in sorted(reused_curves.keys()):
        df = reused_curves[r]
        full_mask = np.ones(len(df), dtype=bool)
        oos_mask = df["is_strict_oos"].to_numpy(dtype=bool)
        for sample_label, mask in [("full_sample", full_mask), ("strict_oos", oos_mask)]:
            s = compute_backtest_summary(df.loc[mask], trading_days_per_year=tdpy)
            s["family"] = "Chronos-2 LoRA + DRO-CVaR"
            s["alpha"] = alpha
            s["dro_rho"] = float(r)
            s["avg_weight_l2_norm"] = float(
                np.hypot(df.loc[mask, "x_fut"], df.loc[mask, "x_put"]).mean()
            )
            s["sample"] = sample_label
            frontier_rows.append(s)

    champion_frontier_df = (
        pd.DataFrame(frontier_rows)
        .sort_values(["sample", "dro_rho"])
        .reset_index(drop=True)
    )
    champion_frontier_df.to_csv(tables_dir / "champion_dro_frontier.csv", index=False)

    # 4/4 Generate / Update Figures
    print("4/4 Updating fig2_efficient_frontier.png and generating fig8_vss_evpi_analysis.png...", flush=True)
    m5_frontier = pd.read_csv(tables_dir / "m5_frontier.csv")
    m5_summary = pd.read_csv(tables_dir / "m5_strategy_summary.csv")
    plot_efficient_frontiers(
        frontier_df=m5_frontier,
        summary_df=m5_summary,
        out_path=figures_dir / "fig2_efficient_frontier.png",
        champion_frontier_df=champion_frontier_df,
    )
    plot_vss_evpi_analysis(
        daily_cvar_df=daily_vss_map[("Chronos-2 LoRA", 0.0)],
        daily_dro_df=daily_vss_map[("Chronos-2 LoRA", 0.05)],
        vss_summary_df=vss_summary_df,
        realized_bt_df=realized_bt_df,
        out_path=figures_dir / "fig8_vss_evpi_analysis.png",
        model_name="Chronos-2 LoRA",
    )

    print(f"Done in {time.perf_counter() - t0:.1f}s.", flush=True)


if __name__ == "__main__":
    main()
