"""Build and cache 300-scenario matrices for SAA, GJR-GARCH, and Chronos-Bolt."""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from hedging.config import get_project_root, load_config
from hedging.forecasting import (
    ewma_vol_5d_series,
    forecast_chronos_bolt_5d_vol,
    forecast_gjr_garch_5d_vol,
    generate_paired_fhs_scenarios,
    generate_saa_scenarios,
)


def _summarize_scenarios(name: str, scen: np.ndarray) -> dict[str, float]:
    r_spot = scen[:, :, 0].ravel()
    r_50 = scen[:, :, 1].ravel()
    sig_50 = scen[:, :, 2].ravel()
    return {
        "model": name,
        "mean_r_spot": float(np.mean(r_spot)),
        "std_r_spot": float(np.std(r_spot)),
        "mean_r_50": float(np.mean(r_50)),
        "std_r_50": float(np.std(r_50)),
        "corr_spot_50": float(np.corrcoef(r_spot, r_50)[0, 1]),
        "corr_50_vol": float(np.corrcoef(r_50, sig_50)[0, 1]),
    }


def main() -> None:
    """Generate and save compressed .npz scenario caches for all three forecasters."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    panel["date"] = pd.to_datetime(panel["date"])

    if "is_backtest" in panel.columns:
        bt_indices = np.flatnonzero(panel["is_backtest"].to_numpy(dtype=bool))
    else:
        bt_start = pd.Timestamp(cfg["dates"]["backtest_start"])
        bt_end = pd.Timestamp(cfg["dates"]["backtest_end"])
        bt_indices = np.flatnonzero(
            (panel["date"].to_numpy() >= bt_start.to_datetime64())
            & (panel["date"].to_numpy() <= bt_end.to_datetime64())
        )

    sc_cfg = cfg["scenarios"]
    n_scen = int(sc_cfg["n_scenarios"])
    res_win = int(sc_cfg["residual_window"])
    ctx_win = int(sc_cfg["vol_context_window"])
    lam = float(sc_cfg["ewma_lambda"])
    vol_floor = float(sc_cfg["vol_floor"])
    seed = int(cfg["project"]["seed"])

    ret_1d_spot = panel["ret_1d_spot"].to_numpy(dtype=float)
    ret_1d_50 = panel["ret_1d_50"].to_numpy(dtype=float)
    ex_vol_spot = ewma_vol_5d_series(ret_1d_spot, lam=lam)
    ex_vol_50 = ewma_vol_5d_series(ret_1d_50, lam=lam)

    # 1. Historical SAA
    scen_saa = generate_saa_scenarios(
        panel, bt_indices, n_scenarios=n_scen, residual_window=res_win, seed=seed, vol_floor=vol_floor
    )
    np.savez_compressed(processed_dir / "scenarios_saa.npz", scenarios=scen_saa)

    # 2. GJR-GARCH(1,1)-t + Paired FHS
    garch_vol_spot = forecast_gjr_garch_5d_vol(
        ret_1d_spot, bt_indices, context_window=res_win, refit_every=5, ewma_fallback=ex_vol_spot
    )
    garch_vol_50 = forecast_gjr_garch_5d_vol(
        ret_1d_50, bt_indices, context_window=res_win, refit_every=5, ewma_fallback=ex_vol_50
    )
    scen_garch = generate_paired_fhs_scenarios(
        panel,
        bt_indices,
        vol_spot_pred=garch_vol_spot,
        vol_50_pred=garch_vol_50,
        ex_ante_vol_spot=ex_vol_spot,
        ex_ante_vol_50=ex_vol_50,
        n_scenarios=n_scen,
        residual_window=res_win,
        seed=seed,
        vol_floor=vol_floor,
    )
    np.savez_compressed(processed_dir / "scenarios_gjr_garch.npz", scenarios=scen_garch)

    # 3. Chronos-Bolt + Paired FHS
    chronos_vol_spot = forecast_chronos_bolt_5d_vol(
        panel["log_rv_5d_spot"].to_numpy(dtype=np.float32),
        bt_indices,
        context_window=ctx_win,
        model_id="amazon/chronos-bolt-tiny",
    )
    chronos_vol_50 = forecast_chronos_bolt_5d_vol(
        panel["log_rv_5d_50"].to_numpy(dtype=np.float32),
        bt_indices,
        context_window=ctx_win,
        model_id="amazon/chronos-bolt-tiny",
    )
    scen_chronos = generate_paired_fhs_scenarios(
        panel,
        bt_indices,
        vol_spot_pred=chronos_vol_spot,
        vol_50_pred=chronos_vol_50,
        ex_ante_vol_spot=ex_vol_spot,
        ex_ante_vol_50=ex_vol_50,
        n_scenarios=n_scen,
        residual_window=res_win,
        seed=seed,
        vol_floor=vol_floor,
    )
    np.savez_compressed(processed_dir / "scenarios_chronos_bolt.npz", scenarios=scen_chronos)

    summary = [
        _summarize_scenarios("SAA", scen_saa),
        _summarize_scenarios("GJR-GARCH", scen_garch),
        _summarize_scenarios("Chronos-Bolt", scen_chronos),
    ]
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
