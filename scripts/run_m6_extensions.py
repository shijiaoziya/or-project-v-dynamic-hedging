"""Run Milestone 6 extensions: M6a DRO, M6b MPC (H=3), M6c Bull Long, M6d IH vs IF."""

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
    plot_bull_long_comparison,
    plot_dro_robustness,
    plot_ih_vs_if_comparison,
    plot_mpc_frontier,
)
from hedging.config import get_project_root, load_config

_WORKER_CTX: dict[str, Any] = {}


def _init_worker(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scenarios: np.ndarray,
) -> None:
    _WORKER_CTX["bt_panel"] = bt_panel
    _WORKER_CTX["cfg"] = cfg
    _WORKER_CTX["scenarios"] = scenarios


def _run_m6b_worker(task: tuple[str, str, float]) -> tuple[str, float, pd.DataFrame]:
    policy_label, mode, alpha = task
    bt_panel = _WORKER_CTX["bt_panel"]
    cfg = _WORKER_CTX["cfg"]
    scen = _WORKER_CTX["scenarios"]
    res = run_backtest(
        bt_panel,
        cfg,
        mode=mode,
        scenarios=scen,
        objective="cvar_lp",
        alpha=alpha,
    )
    return policy_label, alpha, res


def _summarize_with_norm(df: pd.DataFrame, mask: np.ndarray, tdpy: int) -> dict[str, float]:
    sub = df.loc[mask]
    s = compute_backtest_summary(sub, trading_days_per_year=tdpy)
    l2_norm = np.sqrt(sub["x_fut"].to_numpy(dtype=float) ** 2 + sub["x_put"].to_numpy(dtype=float) ** 2)
    s["avg_weight_l2_norm"] = float(np.mean(l2_norm))
    return s


def build_causal_if_scenarios(
    full_panel: pd.DataFrame,
    bt_panel: pd.DataFrame,
    scenarios_50: np.ndarray,
    seed: int = 42,
    beta_window: int = 252,
    resid_window: int = 500,
) -> np.ndarray:
    """Build strictly causal 5-day IF log-return scenarios from trailing IF/50ETF history.

    At each backtest date t (using only tau <= t), estimates rolling OLS
    beta_if_50 on trailing 5-day returns (or 1-day returns fallback) and pairs
    beta * r_50_scen[t] with resampled causal historical basis/idiosyncratic residuals.
    """
    fp = full_panel.sort_values("date").reset_index(drop=True)
    fp_dates = pd.to_datetime(fp["date"]).to_numpy()
    bt_dates = pd.to_datetime(bt_panel["date"]).to_numpy()

    r5_50 = fp["ret_5d_50"].to_numpy(dtype=float)
    r5_if = fp["if_ret_5d"].to_numpy(dtype=float)
    r1_50 = (
        fp["simple_ret_1d_50"].to_numpy(dtype=float)
        if "simple_ret_1d_50" in fp.columns
        else np.expm1(fp["ret_1d_50"].to_numpy(dtype=float))
    )
    r1_if = fp["if_ret_1d"].to_numpy(dtype=float)

    n_bt, n_scen, _ = scenarios_50.shape
    if_scen = np.zeros((n_bt, n_scen), dtype=float)
    rng = np.random.default_rng(seed + 1007)

    for t in range(n_bt):
        pos = int(np.searchsorted(fp_dates, bt_dates[t]))
        lo_b = max(0, pos - beta_window + 1)
        x_b = r1_50[lo_b : pos + 1]
        y_b = r1_if[lo_b : pos + 1]
        mask_b = np.isfinite(x_b) & np.isfinite(y_b)
        if np.sum(mask_b) >= 30 and np.var(x_b[mask_b]) > 1e-12:
            cov = float(np.cov(x_b[mask_b], y_b[mask_b], ddof=0)[0, 1])
            beta = float(np.clip(cov / float(np.var(x_b[mask_b])), 0.2, 2.0))
        else:
            beta = 0.9

        lo_r = max(0, pos - resid_window + 1)
        x_r = r5_50[lo_r : pos + 1]
        y_r = r5_if[lo_r : pos + 1]
        mask_r = np.isfinite(x_r) & np.isfinite(y_r)
        if np.sum(mask_r) >= 30:
            resids = y_r[mask_r] - beta * x_r[mask_r]
            resids = resids - float(np.mean(resids))
            eps = rng.choice(resids, size=n_scen, replace=True)
        else:
            eps = np.zeros(n_scen, dtype=float)

        if_scen[t, :] = beta * scenarios_50[t, :, 1] + eps

    return if_scen


def main() -> None:
    """Execute all Milestone 6 extension experiments and export tables and figures."""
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
    alpha_grid = [float(a) for a in cfg["optimization"]["alpha_grid"]]
    ext_cfg = cfg["optimization"]["extensions"]
    dro_rho_grid = [float(r) for r in ext_cfg["dro_rho_grid"]]
    bull_upper = float(ext_cfg["bull_futures_upper"])
    bull_lambda_grid = [float(lam) for lam in ext_cfg["bull_return_lambda_grid"]]
    seed = int(cfg["project"]["seed"])

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)
    scen_chronos = np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"]

    full_mask = np.ones(len(bt_panel), dtype=bool)
    oos_mask = bt_panel["is_strict_oos"].to_numpy(dtype=bool)

    # 1. M6a: Wasserstein DRO Sweep
    print("1/4 Running M6a Wasserstein DRO sweep...", flush=True)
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

    # 2. M6b: Multi-Step MPC (H=3) vs Single-Step Frontier
    print("2/4 Running M6b Multi-Step MPC (H=3) vs Single-Step frontier...", flush=True)
    mpc_tasks: list[tuple[str, str, float]] = []
    for a in alpha_grid:
        mpc_tasks.append(("Single-Step (H=1)", "convex", a))
        mpc_tasks.append(("MPC Look-Ahead (H=3)", "mpc", a))

    mpc_rows: list[dict[str, Any]] = []
    with ProcessPoolExecutor(
        max_workers=4,
        initializer=_init_worker,
        initargs=(bt_panel, cfg, scen_chronos),
    ) as pool:
        futs = [pool.submit(_run_m6b_worker, t) for t in mpc_tasks]
        for idx, fut in enumerate(as_completed(futs), start=1):
            policy_label, alpha_val, df_res = fut.result()
            for sample_label, mask in [("full_sample", full_mask), ("strict_oos", oos_mask)]:
                s = _summarize_with_norm(df_res, mask, tdpy)
                s["policy"] = policy_label
                s["alpha"] = alpha_val
                s["sample"] = sample_label
                mpc_rows.append(s)
            if idx % 4 == 0 or idx == len(futs):
                print(f"  M6b progress: {idx}/{len(futs)}", flush=True)

    mpc_df = (
        pd.DataFrame(mpc_rows)
        .sort_values(["sample", "policy", "alpha"])
        .reset_index(drop=True)
    )
    mpc_df.to_csv(tables_dir / "m6b_mpc_frontier.csv", index=False)
    plot_mpc_frontier(mpc_df, figures_dir / "fig6_mpc_frontier.png")

    # 3. M6c: Bull-Market Long Futures Control
    print("3/4 Running M6c Bull-Market Long Futures control...", flush=True)
    bull_specs: list[tuple[str, tuple[float, float], float]] = [
        ("Defensive [-1, 0], λ=0", (-1.0, 0.0), 0.0),
    ]
    for lam in bull_lambda_grid:
        bull_specs.append((f"Bull [-1, {bull_upper}], λ={lam}", (-1.0, bull_upper), lam))

    bull_rows: list[dict[str, Any]] = []
    for label, f_bounds, lam in bull_specs:
        df_b = run_backtest(
            bt_panel,
            cfg,
            mode="convex",
            scenarios=scen_chronos,
            objective="cvar_lp",
            alpha=rep_alpha,
            futures_bounds=f_bounds,
            return_lambda=lam,
        )
        for sample_label, mask in [("full_sample", full_mask), ("strict_oos", oos_mask)]:
            s = _summarize_with_norm(df_b, mask, tdpy)
            s["config_label"] = label
            s["futures_upper"] = f_bounds[1]
            s["return_lambda"] = lam
            s["sample"] = sample_label
            bull_rows.append(s)
        print(f"  Completed {label}", flush=True)

    bull_df = pd.DataFrame(bull_rows)
    bull_df.to_csv(tables_dir / "m6c_bull_long_comparison.csv", index=False)
    plot_bull_long_comparison(bull_df, figures_dir / "fig7_bull_long_comparison.png")

    # 4. M6d: IH vs IF vs IH+IF + 50ETF Put Comparison
    print("4/4 Running M6d IH vs IF vs IH+IF comparison...", flush=True)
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
    plot_ih_vs_if_comparison(ih_if_df, ih_if_curves, figures_dir / "fig8_ih_vs_if_comparison.png")

    print("Milestone 6 extensions suite complete.", flush=True)


if __name__ == "__main__":
    main()
