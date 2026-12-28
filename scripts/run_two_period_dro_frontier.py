"""Compute the real Two-Period DRO + Hysteresis efficient frontier across rho."""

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

from hedging.backtest.engine import prepare_backtest_panel, run_lookahead_backtest
from hedging.backtest.metrics import compute_backtest_summary
from hedging.config import get_project_root, load_config

_WORKER_CTX: dict[str, Any] = {}


def _init_worker(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scen_lora: np.ndarray,
) -> None:
    _WORKER_CTX["bt_panel"] = bt_panel
    _WORKER_CTX["cfg"] = cfg
    _WORKER_CTX["scen_lora"] = scen_lora


def _run_two_period_rho_worker(dro_rho: float) -> tuple[float, pd.DataFrame]:
    bt_panel = _WORKER_CTX["bt_panel"]
    cfg = _WORKER_CTX["cfg"]
    scen_lora = _WORKER_CTX["scen_lora"]
    df = run_lookahead_backtest(
        bt_panel=bt_panel,
        cfg=cfg,
        scenarios=scen_lora,
        dro_rho=float(dro_rho),
        w_10d=0.75,
        beta_cost2=0.80,
        beta_roll=1.00,
        use_hysteresis=True,
        solver="CLARABEL",
    )
    return float(dro_rho), df


def main() -> None:
    """Sweep dro_rho for Two-Period DRO + Hysteresis and export frontier CSV."""
    t0 = time.perf_counter()
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    tables_dir = root / cfg["paths"]["outputs_dir"] / "tables"
    tables_dir.mkdir(parents=True, exist_ok=True)

    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    alpha = float(cfg["optimization"]["default_alpha"])

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)
    scen_lora = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]

    rho_grid = [0.0, 0.005, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08]
    curves: dict[float, pd.DataFrame] = {}

    print(
        f"Running Two-Period DRO + Hysteresis frontier sweep across {len(rho_grid)} rho values...",
        flush=True,
    )
    with ProcessPoolExecutor(
        max_workers=4,
        initializer=_init_worker,
        initargs=(bt_panel, cfg, scen_lora),
    ) as pool:
        futs = [pool.submit(_run_two_period_rho_worker, r) for r in rho_grid]
        for fut in as_completed(futs):
            r, df = fut.result()
            curves[r] = df
            print(f"  done rho={r:.3f}", flush=True)

    rows: list[dict[str, Any]] = []
    for r in sorted(curves.keys()):
        df = curves[r]
        full_mask = np.ones(len(df), dtype=bool)
        oos_mask = df["is_strict_oos"].to_numpy(dtype=bool)
        for sample_label, mask in [("full_sample", full_mask), ("strict_oos", oos_mask)]:
            s = compute_backtest_summary(df.loc[mask], trading_days_per_year=tdpy)
            s["family"] = "两期 DRO + 滞回"
            s["alpha"] = alpha
            s["dro_rho"] = float(r)
            s["avg_weight_l2_norm"] = float(
                np.hypot(df.loc[mask, "x_fut"], df.loc[mask, "x_put"]).mean()
            )
            s["sample"] = sample_label
            rows.append(s)

    frontier_df = (
        pd.DataFrame(rows)
        .sort_values(["sample", "dro_rho"])
        .reset_index(drop=True)
    )
    out_path = tables_dir / "two_period_dro_frontier.csv"
    frontier_df.to_csv(out_path, index=False)

    # Hard verification gate at rho == 0.05
    r05_full = frontier_df[
        (frontier_df["sample"] == "full_sample") & (np.isclose(frontier_df["dro_rho"], 0.05))
    ].iloc[0]
    r05_oos = frontier_df[
        (frontier_df["sample"] == "strict_oos") & (np.isclose(frontier_df["dro_rho"], 0.05))
    ].iloc[0]

    assert abs(float(r05_full["ann_return"]) - 0.0873) < 0.001, f"full ann_return mismatch: {r05_full['ann_return']}"
    assert abs(float(r05_full["ann_vol"]) - 0.1563) < 0.001, f"full ann_vol mismatch: {r05_full['ann_vol']}"
    assert abs(float(r05_full["sharpe"]) - 0.614) < 0.002, f"full sharpe mismatch: {r05_full['sharpe']}"
    assert abs(float(r05_oos["sharpe"]) - 0.887) < 0.002, f"oos sharpe mismatch: {r05_oos['sharpe']}"

    print(f"\nSaved {out_path} in {time.perf_counter() - t0:.1f}s")
    for sample_label in ("full_sample", "strict_oos"):
        print(f"\n=== {sample_label} ===")
        sub = frontier_df[frontier_df["sample"] == sample_label]
        for _, row in sub.iterrows():
            print(
                f"rho={row['dro_rho']:5.3f} | vol={row['ann_vol']*100:6.2f}% | "
                f"ret={row['ann_return']*100:+6.2f}% | SR={row['sharpe']:5.3f} | "
                f"MaxDD={row['max_drawdown']*100:6.2f}% | turn={row['ann_turnover']:5.2f}x"
            )


if __name__ == "__main__":
    main()
