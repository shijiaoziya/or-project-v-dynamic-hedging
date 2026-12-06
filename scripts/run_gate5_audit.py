"""Run Gate 5 statistical overfitting audit (DSR, CSCV-PBO, BH-FDR) across all M5+M6 trials."""

from __future__ import annotations

import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from run_m6_extensions import build_causal_if_scenarios

from hedging.backtest.engine import prepare_backtest_panel, run_backtest
from hedging.backtest.overfitting_audit import audit_trial_matrix
from hedging.config import get_project_root, load_config

_WORKER_CTX: dict[str, Any] = {}


def _init_worker(
    panel: pd.DataFrame,
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scenarios_map: dict[str, np.ndarray],
    if_scen: np.ndarray,
) -> None:
    _WORKER_CTX["panel"] = panel
    _WORKER_CTX["bt_panel"] = bt_panel
    _WORKER_CTX["cfg"] = cfg
    _WORKER_CTX["scenarios_map"] = scenarios_map
    _WORKER_CTX["if_scen"] = if_scen


def _run_trial_worker(spec: dict[str, Any]) -> tuple[str, dict[str, Any], np.ndarray]:
    name = str(spec["name"])
    kwargs = dict(spec["kwargs"])
    bt_panel = _WORKER_CTX["bt_panel"]
    cfg = _WORKER_CTX["cfg"]

    scen_key = kwargs.pop("scen_key", None)
    if scen_key is not None:
        kwargs["scenarios"] = _WORKER_CTX["scenarios_map"][scen_key]
    if kwargs.pop("use_full_panel", False):
        kwargs["full_panel"] = _WORKER_CTX["panel"]
    if kwargs.pop("use_if_scen", False):
        kwargs["if_scenarios"] = _WORKER_CTX["if_scen"]

    df = run_backtest(bt_panel, cfg, **kwargs)
    return name, spec["meta"], df["net_ret"].to_numpy(dtype=float)


def main() -> None:
    """Collect all M5 + M6 trial return series and run Gate 5 statistical audit."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    tables_dir = root / cfg["paths"]["outputs_dir"] / "tables"
    tables_dir.mkdir(parents=True, exist_ok=True)

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)

    scenarios_map = {
        "saa": np.load(processed_dir / "scenarios_saa.npz")["scenarios"],
        "gjr_garch": np.load(processed_dir / "scenarios_gjr_garch.npz")["scenarios"],
        "chronos_bolt": np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"],
    }
    seed = int(cfg["project"]["seed"])
    if_scen = build_causal_if_scenarios(
        panel, bt_panel, scenarios_map["chronos_bolt"], seed=seed
    )

    rep_alpha = float(cfg["optimization"]["default_alpha"])
    alpha_grid = [float(a) for a in cfg["optimization"]["alpha_grid"]]
    ext_cfg = cfg["optimization"]["extensions"]
    dro_rho_grid = [float(r) for r in ext_cfg["dro_rho_grid"]]
    bull_upper = float(ext_cfg["bull_futures_upper"])
    bull_lambda_grid = [float(lam) for lam in ext_cfg["bull_return_lambda_grid"]]

    specs: list[dict[str, Any]] = [
        {
            "name": "M5_Baseline_No_Hedge",
            "meta": {"stage": "M5", "group": "baseline"},
            "kwargs": {"mode": "no_hedge"},
        },
        {
            "name": "M5_Baseline_Beta_Delta",
            "meta": {"stage": "M5", "group": "baseline"},
            "kwargs": {"mode": "beta_delta", "use_full_panel": True},
        },
    ]

    # 50 M5 frontier trials (5 families x 10 alphas)
    core_specs = [
        ("SAA_MV", "saa", "mv_socp"),
        ("GJR_GARCH_MV", "gjr_garch", "mv_socp"),
        ("Chronos_MV", "chronos_bolt", "mv_socp"),
        ("Chronos_SemiVar", "chronos_bolt", "semivar_socp"),
        ("Chronos_CVaR", "chronos_bolt", "cvar_lp"),
    ]
    for fam, skey, obj in core_specs:
        for a in alpha_grid:
            specs.append(
                {
                    "name": f"M5_Frontier_{fam}_alpha_{a:g}",
                    "meta": {"stage": "M5", "group": "frontier", "family": fam, "alpha": a},
                    "kwargs": {
                        "mode": "convex",
                        "scen_key": skey,
                        "objective": obj,
                        "alpha": a,
                    },
                }
            )

    # M5 sensitivity trials (including VRP spread grid from setup.yaml)
    vrp_grid = [float(v) for v in cfg["costs"]["vrp_grid"] if float(v) > 0.0]
    sens_list = [
        ("M5_Sens_Weekly_5D", {"rebalance_every": 5, "alpha": rep_alpha}),
        ("M5_Sens_Zero_Cost", {"cost_multiplier": 0.0, "alpha": 0.0}),
        ("M5_Sens_2x_Cost", {"cost_multiplier": 2.0, "alpha": rep_alpha}),
        *((f"M5_Sens_VRP_{v:g}", {"vrp_spread": v, "alpha": rep_alpha}) for v in vrp_grid),
        ("M5_Sens_Zero_Basis", {"zero_basis_mode": True, "alpha": rep_alpha}),
    ]
    for sname, skw in sens_list:
        specs.append(
            {
                "name": sname,
                "meta": {"stage": "M5", "group": "sensitivity"},
                "kwargs": {
                    "mode": "convex",
                    "scen_key": "chronos_bolt",
                    "objective": "cvar_lp",
                    **skw,
                },
            }
        )

    # M6a DRO trials (rho > 0; rho=0 is already in M5_Frontier_Chronos_CVaR_alpha_10)
    for rho in dro_rho_grid:
        if rho <= 0.0:
            continue
        specs.append(
            {
                "name": f"M6a_DRO_rho_{rho:g}",
                "meta": {"stage": "M6a", "group": "dro", "dro_rho": rho},
                "kwargs": {
                    "mode": "convex",
                    "scen_key": "chronos_bolt",
                    "objective": "cvar_lp",
                    "alpha": rep_alpha,
                    "dro_rho": rho,
                },
            }
        )

    # M6b MPC trials (H=3 across alpha_grid; skip alpha=0.0, which is identical to M5_Frontier_Chronos_CVaR_alpha_0)
    for a in alpha_grid:
        if a == 0.0:
            continue
        specs.append(
            {
                "name": f"M6b_MPC_H3_alpha_{a:g}",
                "meta": {"stage": "M6b", "group": "mpc", "alpha": a},
                "kwargs": {
                    "mode": "mpc",
                    "scen_key": "chronos_bolt",
                    "objective": "cvar_lp",
                    "alpha": a,
                },
            }
        )

    # M6c Bull-Long trials
    for lam in bull_lambda_grid:
        specs.append(
            {
                "name": f"M6c_Bull_Upper_{bull_upper:g}_lambda_{lam:g}",
                "meta": {"stage": "M6c", "group": "bull_long", "lambda": lam},
                "kwargs": {
                    "mode": "convex",
                    "scen_key": "chronos_bolt",
                    "objective": "cvar_lp",
                    "alpha": rep_alpha,
                    "futures_bounds": (-1.0, bull_upper),
                    "return_lambda": lam,
                },
            }
        )

    # M6d IF & IH+IF trials
    specs.append(
        {
            "name": "M6d_IF_Put",
            "meta": {"stage": "M6d", "group": "futures_universe"},
            "kwargs": {
                "mode": "convex",
                "scen_key": "chronos_bolt",
                "objective": "cvar_lp",
                "alpha": rep_alpha,
                "futures_universe": "if",
                "use_if_scen": True,
            },
        }
    )
    specs.append(
        {
            "name": "M6d_IH_IF_Put",
            "meta": {"stage": "M6d", "group": "futures_universe"},
            "kwargs": {
                "mode": "convex",
                "scen_key": "chronos_bolt",
                "objective": "cvar_lp",
                "alpha": rep_alpha,
                "futures_universe": "ih_if",
                "use_if_scen": True,
            },
        }
    )

    n_workers = min(8, os.cpu_count() or 4)
    print(f"Running Gate 5 statistical audit over N={len(specs)} M5+M6 trials (workers={n_workers})...", flush=True)
    results_map: dict[str, tuple[dict[str, Any], np.ndarray]] = {}
    with ProcessPoolExecutor(
        max_workers=n_workers,
        initializer=_init_worker,
        initargs=(panel, bt_panel, cfg, scenarios_map, if_scen),
    ) as pool:
        futs = [pool.submit(_run_trial_worker, sp) for sp in specs]
        for idx, fut in enumerate(as_completed(futs), start=1):
            name, meta, rets = fut.result()
            results_map[name] = (meta, rets)
            if idx % 10 == 0 or idx == len(futs):
                print(f"  Trial collection progress: {idx}/{len(futs)}", flush=True)

    ordered_names = [sp["name"] for sp in specs]
    ret_matrix = np.column_stack([results_map[nm][1] for nm in ordered_names])

    audit_rows, audit_summary = audit_trial_matrix(
        trial_names=ordered_names,
        return_matrix=ret_matrix,
        n_groups=8,
        n_test_groups=4,
        embargo=5,
        fdr_alpha=0.05,
    )

    audit_df = pd.DataFrame(audit_rows)
    audit_df.to_csv(tables_dir / "gate5_statistical_audit.csv", index=False)

    # Pure Real-Tradable Hedging Pool (exclude No Hedge, Zero-Cost, Zero-Basis)
    non_tradable = {"M5_Baseline_No_Hedge", "M5_Sens_Zero_Cost", "M5_Sens_Zero_Basis"}
    tradable_names = [nm for nm in ordered_names if nm not in non_tradable]
    tradable_mat = np.column_stack([results_map[nm][1] for nm in tradable_names])
    tradable_rows, tradable_summary = audit_trial_matrix(
        trial_names=tradable_names,
        return_matrix=tradable_mat,
        n_groups=8,
        n_test_groups=4,
        embargo=5,
        fdr_alpha=0.05,
    )

    pool_summary_df = pd.DataFrame(
        [
            {
                "pool": "Full Pool",
                "n_trials": int(audit_summary["n_trials"]),
                "n_days": int(audit_summary["n_days"]),
                "e_max_sr_ann": float(audit_rows[0]["e_max_sr_period"] * np.sqrt(252.0)),
                "max_sr_ann": float(audit_summary["max_sr_ann"]),
                "max_dsr": float(audit_summary["max_dsr"]),
                "pbo": float(audit_summary["pbo"]),
                "n_bh_rejected": int(audit_summary["n_bh_rejected"]),
            },
            {
                "pool": "Pure Real-Tradable Hedging Pool",
                "n_trials": int(tradable_summary["n_trials"]),
                "n_days": int(tradable_summary["n_days"]),
                "e_max_sr_ann": float(tradable_rows[0]["e_max_sr_period"] * np.sqrt(252.0)),
                "max_sr_ann": float(tradable_summary["max_sr_ann"]),
                "max_dsr": float(tradable_summary["max_dsr"]),
                "pbo": float(tradable_summary["pbo"]),
                "n_bh_rejected": int(tradable_summary["n_bh_rejected"]),
            },
        ]
    )
    pool_summary_df.to_csv(tables_dir / "gate5_pool_summary.csv", index=False)

    registry = {
        "n_trials": len(ordered_names),
        "n_days": int(ret_matrix.shape[0]),
        "summary": audit_summary,
        "pure_tradable_summary": tradable_summary,
        "trials": [
            {
                "name": nm,
                **results_map[nm][0],
            }
            for nm in ordered_names
        ],
    }
    (tables_dir / "gate5_trial_registry.json").write_text(
        json.dumps(registry, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    print("Gate 5 Audit Summary (Full Pool):", json.dumps(audit_summary, indent=2), flush=True)
    print("Gate 5 Audit Summary (Pure Real-Tradable):", json.dumps(tradable_summary, indent=2), flush=True)


if __name__ == "__main__":
    main()
