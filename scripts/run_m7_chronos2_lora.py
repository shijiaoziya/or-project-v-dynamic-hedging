"""M7: Multivariate Chronos-2 Zero-Shot + 9-Fold Rolling LoRA Ablation (2018-2026)."""

from __future__ import annotations

import argparse
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from hedging.backtest.engine import prepare_backtest_panel, run_backtest
from hedging.backtest.metrics import compute_backtest_summary
from hedging.backtest.overfitting_audit import audit_trial_matrix
from hedging.config import get_project_root, load_config
from hedging.data.option_surface import save_option_surface_features
from hedging.forecasting.chronos2_finetune import (
    build_rolling_year_splits,
    load_chronos2_pipeline,
    run_chronos2_rolling_lora,
    run_chronos2_zeroshot,
)
from hedging.forecasting.evaluation import build_forward_targets, evaluate_all_models
from hedging.forecasting.scenarios import generate_paired_fhs_scenarios
from hedging.forecasting.volatility import ewma_vol_5d_series

_BT_CTX: dict[str, Any] = {}


def _init_bt_worker(bt_panel: pd.DataFrame, cfg: dict[str, Any], scen_map: dict[str, np.ndarray]) -> None:
    _BT_CTX["bt_panel"] = bt_panel
    _BT_CTX["cfg"] = cfg
    _BT_CTX["scen_map"] = scen_map


def _run_bt_worker(task: tuple[str, str, str, float, float]) -> tuple[str, str, pd.DataFrame]:
    model_name, opt_label, obj, alpha, dro_rho = task
    bt_panel = _BT_CTX["bt_panel"]
    cfg = _BT_CTX["cfg"]
    scen = _BT_CTX["scen_map"][model_name]
    df = run_backtest(
        bt_panel,
        cfg,
        mode="convex",
        scenarios=scen,
        objective=obj,
        alpha=alpha,
        dro_rho=dro_rho,
    )
    return model_name, opt_label, df


def _attach_dm_columns(metrics_df: pd.DataFrame, dm_df: pd.DataFrame) -> pd.DataFrame:
    out = metrics_df.copy()
    dm_lookup: dict[tuple[str, str], tuple[float, float, float, float]] = {}
    for _, row in dm_df.iterrows():
        dm_lookup[(row["model_a"], row["model_b"])] = (
            float(row["dm_t_qlike"]),
            float(row["dm_p_qlike"]),
            float(row["dm_t_mse"]),
            float(row["dm_p_mse"]),
        )

    for ref_key, col_suffix in [("SAA", "vs_saa"), ("GJR-GARCH", "vs_gjr"), ("Chronos-Bolt", "vs_bolt")]:
        t_q_list, p_q_list, t_m_list, p_m_list = [], [], [], []
        for _, row in out.iterrows():
            m = row["model"]
            if m == ref_key:
                t_q, p_q, t_m, p_m = 0.0, 1.0, 0.0, 1.0
            elif (m, ref_key) in dm_lookup:
                t_q, p_q, t_m, p_m = dm_lookup[(m, ref_key)]
            elif (ref_key, m) in dm_lookup:
                tq_rev, pq_rev, tm_rev, pm_rev = dm_lookup[(ref_key, m)]
                t_q, p_q, t_m, p_m = -tq_rev, pq_rev, -tm_rev, pm_rev
            else:
                t_q, p_q, t_m, p_m = 0.0, 1.0, 0.0, 1.0
            t_q_list.append(t_q)
            p_q_list.append(p_q)
            t_m_list.append(t_m)
            p_m_list.append(p_m)
        out[f"dm_t_qlike_{col_suffix}"] = t_q_list
        out[f"dm_p_qlike_{col_suffix}"] = p_q_list
        out[f"dm_t_mse_{col_suffix}"] = t_m_list
        out[f"dm_p_mse_{col_suffix}"] = p_m_list
    return out


def _plot_m7_ablation(
    forecast_df: pd.DataFrame,
    backtest_df: pd.DataFrame,
    curves_oos: dict[str, pd.DataFrame],
    fig_path: Path,
) -> None:
    """Create 3-panel 300 DPI M7 ablation figure with zero label overlap."""
    plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False

    models = ["SAA", "GJR-GARCH", "Chronos-Bolt", "Chronos-2 Zero-Shot", "Chronos-2 LoRA"]
    short_labels = ["SAA", "GJR-GARCH", "Bolt", "C2-ZS", "C2-LoRA"]
    palette = {
        "SAA": "#7f7f7f",
        "GJR-GARCH": "#1f77b4",
        "Chronos-Bolt": "#ff7f0e",
        "Chronos-2 Zero-Shot": "#2ca02c",
        "Chronos-2 LoRA": "#d62728",
    }

    fig, axes = plt.subplots(1, 3, figsize=(17.0, 5.2), dpi=300)

    # Panel (a): QLIKE (spot_510880) on 2018-2026 vs Strict OOS 2024-2026
    ax0 = axes[0]
    f_spot = forecast_df[forecast_df["asset"] == "spot_510880"]
    x = np.arange(len(models))
    w = 0.35
    q_all = [float(f_spot.loc[(f_spot["sample"] == "common_2018_2026") & (f_spot["model"] == m), "qlike"].iloc[0]) for m in models]
    q_oos = [float(f_spot.loc[(f_spot["sample"] == "strict_oos_2024_2026") & (f_spot["model"] == m), "qlike"].iloc[0]) for m in models]
    ax0.bar(x - w / 2, q_all, width=w, color="#4c72b0", label="2018–2026 全样本", alpha=0.9)
    ax0.bar(x + w / 2, q_oos, width=w, color="#dd8452", label="2024–2026 严格OOS", alpha=0.9)
    ax0.set_xticks(x)
    ax0.set_xticklabels(short_labels, rotation=18, ha="right", fontsize=8.5)
    ax0.set_ylim(0.0, max(max(q_all), max(q_oos)) * 1.25)
    ax0.set_ylabel("QLIKE 损失 (越低越好)")
    ax0.set_title("(a) 510880 5日方差预测 QLIKE 对比", fontsize=10.5, fontweight="bold")
    ax0.grid(True, axis="y", linestyle="--", alpha=0.35)
    ax0.legend(fontsize=8, loc="upper right", frameon=True)

    # Panel (b): 95% VaR exceedance rate (%) vs 5.0% target
    ax1 = axes[1]
    v_all = [float(f_spot.loc[(f_spot["sample"] == "common_2018_2026") & (f_spot["model"] == m), "var95_exceed_pct"].iloc[0]) for m in models]
    v_oos = [float(f_spot.loc[(f_spot["sample"] == "strict_oos_2024_2026") & (f_spot["model"] == m), "var95_exceed_pct"].iloc[0]) for m in models]
    ax1.bar(x - w / 2, v_all, width=w, color="#4c72b0", label="2018–2026 全样本", alpha=0.9)
    ax1.bar(x + w / 2, v_oos, width=w, color="#dd8452", label="2024–2026 严格OOS", alpha=0.9)
    ax1.axhline(5.0, color="#111111", linestyle="--", lw=1.2, label="名义水平 5.0%")
    ax1.set_xticks(x)
    ax1.set_xticklabels(short_labels, rotation=18, ha="right", fontsize=8.5)
    ax1.set_ylim(0.0, max(max(v_all), max(v_oos)) * 1.28)
    ax1.set_ylabel("95% VaR 违约率 (%)")
    ax1.set_title("(b) 510880 95% VaR 违约率校准 (目标 5.0%)", fontsize=10.5, fontweight="bold")
    ax1.grid(True, axis="y", linestyle="--", alpha=0.35)
    ax1.legend(fontsize=8, loc="upper right", frameon=True)

    # Panel (c): Strict OOS 2024-2026 CVaR+DRO (rho=0.05) NAV curves
    ax2 = axes[2]
    for m in models:
        df_c = curves_oos[m]
        dates_c = pd.to_datetime(df_c["date"])
        nav_c = df_c["nav"].to_numpy(dtype=float) / float(df_c["nav"].iloc[0])
        sh = float(
            backtest_df.loc[
                (backtest_df["sample"] == "strict_oos_2024_2026")
                & (backtest_df["model"] == m)
                & (backtest_df["optimizer"] == "CVaR+DRO(0.05)"),
                "sharpe",
            ].iloc[0]
        )
        short = dict(zip(models, short_labels))[m]
        ax2.plot(dates_c, nav_c, color=palette[m], lw=1.5, label=f"{short} (SR={sh:.2f})")
    ax2.set_title("(c) 严格样本外 (2024–26) CVaR+DRO 净值曲线", fontsize=10.5, fontweight="bold")
    ax2.set_ylabel("归一化净值 (起点=1.0)")
    ax2.tick_params(axis="x", rotation=20)
    ax2.grid(True, linestyle="--", alpha=0.35)
    ax2.legend(fontsize=7.5, loc="upper left", frameon=True)

    plt.tight_layout()
    fig_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(fig_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run M7 Chronos-2 Zero-Shot + Rolling LoRA ablation.")
    parser.add_argument("--dry-run", action="store_true", help="Fast 1-fold 2-step smoke test.")
    parser.add_argument("--num-steps", type=int, default=60, help="LoRA steps per fold.")
    parser.add_argument("--batch-size", type=int, default=32, help="LoRA training batch size.")
    parser.add_argument("--lr", type=float, default=1e-4, help="LoRA learning rate.")
    parser.add_argument("--num-threads", type=int, default=16, help="CPU threads for PyTorch.")
    parser.add_argument("--force-retrain", action="store_true", help="Ignore cached fold predictions.")
    parser.add_argument("--reuse-scenarios", action="store_true", help="Reuse cached 2018-2026 Chronos-2 scenarios if valid.")
    args = parser.parse_args()

    t_start = time.time()
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    outputs_dir = root / cfg["paths"]["outputs_dir"]
    tables_dir = outputs_dir / "tables"
    figures_dir = outputs_dir / "figures"
    fold_cache_dir = processed_dir / "m7_chronos2_folds"
    tables_dir.mkdir(parents=True, exist_ok=True)
    figures_dir.mkdir(parents=True, exist_ok=True)
    fold_cache_dir.mkdir(parents=True, exist_ok=True)

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    panel["date"] = pd.to_datetime(panel["date"])
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    iv_min = float(cfg["real_data"]["iv_min"])
    iv_max = float(cfg["real_data"]["iv_max"])

    feat_path = processed_dir / "option_surface_features.parquet"
    if feat_path.exists():
        feat_df = pd.read_parquet(feat_path)
        feat_df["date"] = pd.to_datetime(feat_df["date"])
    else:
        feat_df = save_option_surface_features(processed_dir, iv_min=iv_min, iv_max=iv_max)

    sc_cfg = cfg["scenarios"]
    n_scen = int(sc_cfg["n_scenarios"])
    res_win = int(sc_cfg["residual_window"])
    ctx_win = int(sc_cfg["vol_context_window"])
    lam = float(sc_cfg["ewma_lambda"])
    vol_floor = float(sc_cfg["vol_floor"])
    seed = int(cfg["project"]["seed"])
    horizon = int(cfg["horizon"]["forecast_horizon_days"])
    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    rep_alpha = float(cfg["optimization"]["default_alpha"])

    splits = build_rolling_year_splits(feat_df["date"], years=tuple(range(2018, 2027)))

    if args.dry_run:
        print("[DRY-RUN] Running 1-fold 2-step Chronos-2 smoke test...", flush=True)
        sp0 = splits[-1]
        pipe = load_chronos2_pipeline(num_threads=args.num_threads)
        test_sub = np.arange(sp0.test_start, min(sp0.test_end + 1, sp0.test_start + 10), dtype=int)
        zs_spot, zs_50 = run_chronos2_zeroshot(
            feat_df, test_sub, context_length=ctx_win, horizon=horizon, batch_size=16, pipeline=pipe
        )
        _, lora_spot, lora_50 = run_chronos2_rolling_lora(
            feat_df,
            [sp0],
            fold_cache_dir=fold_cache_dir / "dry_run",
            context_length=ctx_win,
            horizon=horizon,
            num_steps=2,
            batch_size=8,
            learning_rate=args.lr,
            predict_batch_size=16,
            num_threads=args.num_threads,
            seed=seed,
            force_retrain=True,
        )
        assert np.isfinite(zs_spot).all() and np.isfinite(zs_50).all()
        assert np.isfinite(lora_spot).all() and np.isfinite(lora_50).all()
        print(f"[DRY-RUN] Passed in {time.time() - t_start:.1f}s (ZS={zs_spot[:2]}, LoRA={lora_spot[:2]}).")
        return

    # 1-3. Obtain Chronos-2 Zero-Shot & LoRA 2018-2026 scenarios
    test_indices_feat = np.arange(splits[0].test_start, splits[-1].test_end + 1, dtype=int)
    common_dates = pd.to_datetime(feat_df.iloc[test_indices_feat]["date"]).to_numpy()
    panel_dates = pd.to_datetime(panel["date"]).to_numpy()
    zs_scen_path = processed_dir / "scenarios_chronos2_zeroshot.npz"
    lora_scen_path = processed_dir / "scenarios_chronos2_lora.npz"

    if args.reuse_scenarios and zs_scen_path.exists() and lora_scen_path.exists():
        scen_c2_zs = np.load(zs_scen_path)["scenarios"]
        scen_c2_lora = np.load(lora_scen_path)["scenarios"]
        expected_shape = (len(common_dates), n_scen, 3)
        assert scen_c2_zs.shape == expected_shape, f"ZS shape {scen_c2_zs.shape} != {expected_shape}"
        assert scen_c2_lora.shape == expected_shape, f"LoRA shape {scen_c2_lora.shape} != {expected_shape}"
        assert np.isfinite(scen_c2_zs).all() and np.isfinite(scen_c2_lora).all()
        print(f"[Reuse] Loaded cached Chronos-2 scenarios {expected_shape} (0 NaNs).", flush=True)
    else:
        zs_cache = fold_cache_dir / "zeroshot_2018_2026.npz"
        pipe = None
        if zs_cache.exists() and not args.force_retrain:
            z_npz = np.load(zs_cache)
            zs_spot, zs_50 = z_npz["vol_spot"], z_npz["vol_50"]
            print(f"[Zero-Shot] Loaded cached predictions ({len(zs_spot)} days).", flush=True)
        else:
            print(f"[Zero-Shot] Running Chronos-2 Zero-Shot on {len(test_indices_feat)} days...", flush=True)
            pipe = load_chronos2_pipeline(num_threads=args.num_threads)
            zs_spot, zs_50 = run_chronos2_zeroshot(
                feat_df,
                test_indices_feat,
                context_length=ctx_win,
                horizon=horizon,
                batch_size=64,
                num_threads=args.num_threads,
                pipeline=pipe,
            )
            np.savez_compressed(zs_cache, indices=test_indices_feat, vol_spot=zs_spot, vol_50=zs_50)

        # 2. Chronos-2 9-Fold Rolling LoRA on 2018..2026
        print(f"[LoRA] Running 9-fold rolling LoRA (steps={args.num_steps}, bs={args.batch_size})...", flush=True)
        lora_idx, lora_spot, lora_50 = run_chronos2_rolling_lora(
            feat_df,
            splits=splits,
            fold_cache_dir=fold_cache_dir,
            context_length=ctx_win,
            horizon=horizon,
            num_steps=args.num_steps,
            batch_size=args.batch_size,
            learning_rate=args.lr,
            predict_batch_size=64,
            num_threads=args.num_threads,
            seed=seed,
            force_retrain=args.force_retrain,
        )
        assert np.array_equal(lora_idx, test_indices_feat), "Fold indices mismatch."

        # 3. Map 2018-2026 dates onto market_panel indices and generate Paired FHS scenarios
        mp_2018_idx = np.searchsorted(panel_dates, common_dates)
        assert np.array_equal(panel_dates[mp_2018_idx], common_dates), "Calendar alignment mismatch."

        ex_vol_spot = ewma_vol_5d_series(panel["ret_1d_spot"].to_numpy(dtype=float), lam=lam)
        ex_vol_50 = ewma_vol_5d_series(panel["ret_1d_50"].to_numpy(dtype=float), lam=lam)

        scen_c2_zs = generate_paired_fhs_scenarios(
            panel,
            mp_2018_idx,
            vol_spot_pred=zs_spot,
            vol_50_pred=zs_50,
            ex_ante_vol_spot=ex_vol_spot,
            ex_ante_vol_50=ex_vol_50,
            n_scenarios=n_scen,
            residual_window=res_win,
            seed=seed,
            vol_floor=vol_floor,
        )
        scen_c2_lora = generate_paired_fhs_scenarios(
            panel,
            mp_2018_idx,
            vol_spot_pred=lora_spot,
            vol_50_pred=lora_50,
            ex_ante_vol_spot=ex_vol_spot,
            ex_ante_vol_50=ex_vol_50,
            n_scenarios=n_scen,
            residual_window=res_win,
            seed=seed,
            vol_floor=vol_floor,
        )
        np.savez_compressed(zs_scen_path, scenarios=scen_c2_zs)
        np.savez_compressed(lora_scen_path, scenarios=scen_c2_lora)

    # Align unified 2018-2026 baseline scenarios to common_dates
    bt_all_dates = pd.to_datetime(panel.loc[panel["is_backtest"].to_numpy(dtype=bool), "date"]).to_numpy()
    slice_mask_2018 = np.isin(bt_all_dates, common_dates)
    assert int(slice_mask_2018.sum()) == len(common_dates)

    scenarios_2018 = {
        "SAA": np.load(processed_dir / "scenarios_saa.npz")["scenarios"][slice_mask_2018],
        "GJR-GARCH": np.load(processed_dir / "scenarios_gjr_garch.npz")["scenarios"][slice_mask_2018],
        "Chronos-Bolt": np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"][slice_mask_2018],
        "Chronos-2 Zero-Shot": scen_c2_zs,
        "Chronos-2 LoRA": scen_c2_lora,
    }

    # 4. Forecast Evaluation on common_2018_2026 & strict_oos_2024_2026
    panel_2018 = panel.copy()
    panel_2018["is_backtest"] = np.isin(panel_dates, common_dates)
    targets = build_forward_targets(panel_2018, horizon=horizon, corr_window=20)
    full_mask = np.ones(len(targets.dates), dtype=bool)
    oos_mask = targets.is_strict_oos.astype(bool)

    eval_frames: list[pd.DataFrame] = []
    for sample_name, mask in [("common_2018_2026", full_mask), ("strict_oos_2024_2026", oos_mask)]:
        for asset_key, asset_label in [("spot", "spot_510880"), ("50", "etf_510050")]:
            m_df, dm_df = evaluate_all_models(
                scenarios_by_model=scenarios_2018,
                targets=targets,
                mask=mask,
                sample_name=sample_name,
                asset=asset_key,
                hac_lags=horizon,
                block_step=horizon,
            )
            m_df["asset"] = asset_label
            m_df = _attach_dm_columns(m_df, dm_df)
            eval_frames.append(m_df)

    forecast_ablation = pd.concat(eval_frames, ignore_index=True)
    forecast_ablation.to_csv(tables_dir / "m7_forecast_ablation.csv", index=False)

    # 5. Backtest Ablation (MV, CVaR, CVaR+DRO rho=0.05) on 2018-2026 & Strict OOS
    bt_panel_all = prepare_backtest_panel(panel, options_df)
    bt_panel_2018 = bt_panel_all.loc[slice_mask_2018].copy().reset_index(drop=True)

    # Verify fund conservation on No Hedge
    no_hedge_df = run_backtest(bt_panel_2018, cfg, mode="no_hedge")
    eq_ratio = float(no_hedge_df["nav"].iloc[-1] / no_hedge_df["nav"].iloc[0])
    nav_ratio = float(bt_panel_2018["nav_spot"].iloc[-1] / bt_panel_2018["nav_spot"].iloc[0])
    fund_err = abs(eq_ratio - nav_ratio)
    assert fund_err < 1e-10, f"Fund conservation error {fund_err} >= 1e-10"
    print(f"[Verify] Fund conservation error on 2018-2026 No Hedge: {fund_err:.2e}", flush=True)

    opt_specs = [
        ("MV", "mv_socp", rep_alpha, 0.0),
        ("CVaR", "cvar_lp", rep_alpha, 0.0),
        ("CVaR+DRO(0.05)", "cvar_lp", rep_alpha, 0.05),
    ]
    tasks = [
        (m_name, opt_label, obj, alpha, dro_rho)
        for m_name in scenarios_2018
        for (opt_label, obj, alpha, dro_rho) in opt_specs
    ]

    bt_results: dict[tuple[str, str], pd.DataFrame] = {}
    with ProcessPoolExecutor(
        max_workers=min(8, len(tasks)),
        initializer=_init_bt_worker,
        initargs=(bt_panel_2018, cfg, scenarios_2018),
    ) as pool:
        futs = [pool.submit(_run_bt_worker, t) for t in tasks]
        for fut in as_completed(futs):
            m_name, opt_label, df_res = fut.result()
            assert not df_res["net_ret"].isna().any(), f"NaN in net_ret for {m_name} {opt_label}"
            bt_results[(m_name, opt_label)] = df_res

    bt_oos_mask = bt_panel_2018["is_strict_oos"].to_numpy(dtype=bool)
    bt_all_mask = np.ones(len(bt_panel_2018), dtype=bool)
    bt_rows: list[dict[str, Any]] = []
    for m_name in scenarios_2018:
        for opt_label, _, _, _ in opt_specs:
            df_res = bt_results[(m_name, opt_label)]
            for s_name, s_mask in [("common_2018_2026", bt_all_mask), ("strict_oos_2024_2026", bt_oos_mask)]:
                summary = compute_backtest_summary(df_res.loc[s_mask], trading_days_per_year=tdpy)
                summary["model"] = m_name
                summary["optimizer"] = opt_label
                summary["sample"] = s_name
                bt_rows.append(summary)

    bt_ablation = pd.DataFrame(bt_rows)
    bt_ablation.to_csv(tables_dir / "m7_backtest_ablation.csv", index=False)

    # 6. Gate 5 Audit including M7 trials (common 2018-2026 window)
    trial_returns = {
        f"M7_{m_name}_{opt_label}": df_res["net_ret"].to_numpy(dtype=float)
        for (m_name, opt_label), df_res in bt_results.items()
    }
    trial_returns["Baseline_No_Hedge"] = no_hedge_df["net_ret"].to_numpy(dtype=float)
    beta_delta_df = run_backtest(bt_panel_2018, cfg, mode="beta_delta", full_panel=panel)
    trial_returns["Baseline_Beta_Delta"] = beta_delta_df["net_ret"].to_numpy(dtype=float)

    trial_names = list(trial_returns.keys())
    ret_mat = np.column_stack([trial_returns[k] for k in trial_names])
    trial_rows, audit_summary = audit_trial_matrix(
        trial_names, ret_mat, n_groups=8, n_test_groups=4, embargo=5, fdr_alpha=0.05
    )
    pd.DataFrame(trial_rows).to_csv(tables_dir / "m7_gate5_trials.csv", index=False)
    pd.DataFrame([audit_summary]).to_csv(tables_dir / "m7_gate5_audit.csv", index=False)

    # 7. Publication figure fig7
    curves_oos = {
        m_name: bt_results[(m_name, "CVaR+DRO(0.05)")].loc[bt_oos_mask].copy()
        for m_name in scenarios_2018
    }
    _plot_m7_ablation(
        forecast_ablation,
        bt_ablation,
        curves_oos,
        figures_dir / "fig7_chronos2_lora_ablation.png",
    )

    print(f"[M7] Completed all evaluations in {time.time() - t_start:.1f}s.", flush=True)


if __name__ == "__main__":
    main()
