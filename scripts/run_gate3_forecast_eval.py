"""Gate 3: Run independent forecast validation for SAA, GJR-GARCH, and Chronos-Bolt."""

import sys
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from hedging.config import get_project_root, load_config
from hedging.forecasting.evaluation import build_forward_targets, evaluate_all_models

MODEL_FILES = {
    "SAA": "scenarios_saa.npz",
    "GJR-GARCH": "scenarios_gjr_garch.npz",
    "Chronos-Bolt": "scenarios_chronos_bolt.npz",
}

ASSET_LABELS = {
    "spot": "spot_510880",
    "50": "etf_510050",
}

REGIME_LABELS_ZH = {
    "crash_2015": "2015股灾",
    "bear_2018": "2018熊市",
    "covid_divergence_2020": "2020疫情分化",
    "dividend_alpha_2022_2023": "2022-23红利牛",
    "rally_and_oos_2024_2026": "2024-26 OOS",
}


def _attach_dm_columns(metrics_df: pd.DataFrame, dm_df: pd.DataFrame) -> pd.DataFrame:
    """Attach Diebold-Mariano t-stats and p-values vs SAA and GJR-GARCH onto metrics_df."""
    out = metrics_df.copy()
    dm_lookup: dict[tuple[str, str], tuple[float, float, float, float]] = {}
    for _, row in dm_df.iterrows():
        dm_lookup[(row["model_a"], row["model_b"])] = (
            float(row["dm_t_qlike"]),
            float(row["dm_p_qlike"]),
            float(row["dm_t_mse"]),
            float(row["dm_p_mse"]),
        )

    for ref_key, col_suffix in [("SAA", "vs_saa"), ("GJR-GARCH", "vs_gjr")]:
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


def _plot_validation_figure(
    targets_dates: np.ndarray,
    is_oos: np.ndarray,
    rv2_spot: np.ndarray,
    scenarios_by_model: dict[str, np.ndarray],
    valid_indices: np.ndarray,
    eval_df: pd.DataFrame,
    regime_df: pd.DataFrame,
    fig_path: Path,
    trading_days_per_year: int = 252,
    horizon: int = 5,
) -> None:
    """Create 3-panel 300 DPI forecast validation figure."""
    plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False

    fig, axes = plt.subplots(1, 3, figsize=(16.5, 4.8), dpi=300)
    ann_scale = float(trading_days_per_year) / float(horizon)
    dates_pd = pd.to_datetime(targets_dates)

    # Panel A: Rolling 20-day smoothed annualized volatility forecast vs realized vol (510880 Spot)
    ax0 = axes[0]
    real_vol_ann = pd.Series(np.sqrt(rv2_spot * ann_scale), index=dates_pd).rolling(20, min_periods=1).mean()
    ax0.plot(dates_pd, real_vol_ann, color="#222222", lw=1.3, label="已实现波动率 (RV5)", alpha=0.85)

    palette = {"SAA": "#8c8c8c", "GJR-GARCH": "#1f77b4", "Chronos-Bolt": "#d62728"}
    for m_name, scen in scenarios_by_model.items():
        pred_var = np.var(scen[valid_indices, :, 0].astype(float), axis=1, ddof=1)
        pred_vol_ann = pd.Series(np.sqrt(pred_var * ann_scale), index=dates_pd).rolling(20, min_periods=1).mean()
        ax0.plot(dates_pd, pred_vol_ann, color=palette[m_name], lw=1.1, label=m_name, alpha=0.9)

    oos_dates = dates_pd[is_oos]
    if len(oos_dates) > 0:
        ax0.axvspan(oos_dates[0], oos_dates[-1], color="#ffefd5", alpha=0.45, label="严格样本外 (2024-26)")
    ax0.set_title("(a) 510880 5日年化波动率预测 vs 已实现 (20日平滑)", fontsize=10.5, fontweight="bold")
    ax0.set_ylabel("年化波动率")
    ax0.grid(True, linestyle="--", alpha=0.35)
    ax0.legend(fontsize=7.5, loc="upper right", frameon=True)

    # Panel B: Regime-by-regime QLIKE bar chart (spot_510880)
    ax1 = axes[1]
    reg_spot = regime_df[regime_df["asset"] == "spot_510880"].copy()
    reg_keys = list(REGIME_LABELS_ZH.keys())
    x = np.arange(len(reg_keys))
    width = 0.25
    for idx_m, m_name in enumerate(["SAA", "GJR-GARCH", "Chronos-Bolt"]):
        vals = [
            float(reg_spot.loc[(reg_spot["sample"] == rk) & (reg_spot["model"] == m_name), "qlike"].iloc[0])
            for rk in reg_keys
        ]
        ax1.bar(x + (idx_m - 1) * width, vals, width=width, color=palette[m_name], label=m_name, alpha=0.9)
    ax1.set_xticks(x)
    ax1.set_xticklabels([REGIME_LABELS_ZH[k] for k in reg_keys], rotation=20, ha="right", fontsize=8)
    ax1.set_title("(b) 分市场状态 5日方差预测 QLIKE 损失 (越低越好)", fontsize=10.5, fontweight="bold")
    ax1.set_ylabel("QLIKE")
    ax1.grid(True, axis="y", linestyle="--", alpha=0.35)
    ax1.legend(fontsize=8, loc="upper right")

    # Panel C: 95% VaR exceedance rate calibration vs 5% nominal line
    ax2 = axes[2]
    eval_spot = eval_df[eval_df["asset"] == "spot_510880"]
    cats = ["full_sample", "strict_oos_2024_2026"] + reg_keys
    cat_labels = ["全样本", "严格OOS"] + [REGIME_LABELS_ZH[k] for k in reg_keys]
    combined_spot = pd.concat([eval_spot, reg_spot], ignore_index=True)
    x2 = np.arange(len(cats))
    for idx_m, m_name in enumerate(["SAA", "GJR-GARCH", "Chronos-Bolt"]):
        vals = [
            float(
                combined_spot.loc[
                    (combined_spot["sample"] == c) & (combined_spot["model"] == m_name),
                    "var95_exceed_pct",
                ].iloc[0]
            )
            for c in cats
        ]
        ax2.bar(x2 + (idx_m - 1) * width, vals, width=width, color=palette[m_name], label=m_name, alpha=0.9)
    ax2.axhline(5.0, color="#111111", linestyle="--", lw=1.2, label="名义水平 5.0%")
    ax2.set_xticks(x2)
    ax2.set_xticklabels(cat_labels, rotation=22, ha="right", fontsize=8)
    ax2.set_title("(c) 95% VaR 违约率校准 (目标 5.0%)", fontsize=10.5, fontweight="bold")
    ax2.set_ylabel("违约率 (%)")
    ax2.grid(True, axis="y", linestyle="--", alpha=0.35)
    ax2.legend(fontsize=7.5, loc="upper right")

    plt.tight_layout()
    fig_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(fig_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    """Run Gate 3 forecast validation and save tables + publication figure."""
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    outputs_dir = root / cfg["paths"]["outputs_dir"]
    tables_dir = outputs_dir / "tables"
    figures_dir = outputs_dir / "figures"
    tables_dir.mkdir(parents=True, exist_ok=True)
    figures_dir.mkdir(parents=True, exist_ok=True)

    horizon = int(cfg["horizon"]["forecast_horizon_days"])
    ann_days = int(cfg["horizon"]["trading_days_per_year"])

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    panel["date"] = pd.to_datetime(panel["date"])
    targets = build_forward_targets(panel, horizon=horizon, corr_window=20)

    scenarios_by_model = {
        name: np.load(processed_dir / fname)["scenarios"]
        for name, fname in MODEL_FILES.items()
    }

    full_mask = np.ones(len(targets.dates), dtype=bool)
    oos_mask = targets.is_strict_oos.astype(bool)

    eval_frames: list[pd.DataFrame] = []
    for sample_name, mask in [("full_sample", full_mask), ("strict_oos_2024_2026", oos_mask)]:
        for asset_key, asset_label in ASSET_LABELS.items():
            m_df, dm_df = evaluate_all_models(
                scenarios_by_model=scenarios_by_model,
                targets=targets,
                mask=mask,
                sample_name=sample_name,
                asset=asset_key,
                hac_lags=horizon,
                block_step=horizon,
            )
            m_df["asset"] = asset_label
            eval_frames.append(_attach_dm_columns(m_df, dm_df))

    eval_df = pd.concat(eval_frames, ignore_index=True)
    eval_csv = tables_dir / "gate3_forecast_eval.csv"
    eval_df.to_csv(eval_csv, index=False, float_format="%.6g")

    regime_frames: list[pd.DataFrame] = []
    dates_ts = pd.to_datetime(targets.dates)
    for reg_name, (start_s, end_s) in cfg["stress_periods"].items():
        reg_mask = (dates_ts >= pd.Timestamp(start_s)) & (dates_ts <= pd.Timestamp(end_s))
        for asset_key, asset_label in ASSET_LABELS.items():
            m_df, dm_df = evaluate_all_models(
                scenarios_by_model=scenarios_by_model,
                targets=targets,
                mask=reg_mask.to_numpy(dtype=bool) if hasattr(reg_mask, "to_numpy") else np.asarray(reg_mask, dtype=bool),
                sample_name=reg_name,
                asset=asset_key,
                hac_lags=horizon,
                block_step=horizon,
            )
            m_df["asset"] = asset_label
            regime_frames.append(_attach_dm_columns(m_df, dm_df))

    regime_df = pd.concat(regime_frames, ignore_index=True)
    regime_csv = tables_dir / "gate3_forecast_by_regime.csv"
    regime_df.to_csv(regime_csv, index=False, float_format="%.6g")

    fig_path = figures_dir / "fig0_forecast_validation.png"
    _plot_validation_figure(
        targets_dates=targets.dates,
        is_oos=targets.is_strict_oos,
        rv2_spot=targets.rv2_5d_spot,
        scenarios_by_model=scenarios_by_model,
        valid_indices=targets.valid_indices,
        eval_df=eval_df,
        regime_df=regime_df,
        fig_path=fig_path,
        trading_days_per_year=ann_days,
        horizon=horizon,
    )

    print("Saved:", eval_csv)
    print("Saved:", regime_csv)
    print("Saved:", fig_path)
    spot_summary = eval_df[eval_df["asset"] == "spot_510880"][
        [
            "sample",
            "model",
            "n_obs",
            "mse",
            "qlike",
            "dm_p_qlike_vs_saa",
            "dm_p_qlike_vs_gjr",
            "var95_exceed_pct",
            "kupiec_pof_p",
            "cvar95_ratio",
            "crps",
        ]
    ]
    print("\n=== Gate 3 Summary (510880 Spot) ===")
    print(spot_summary.to_string(index=False))


if __name__ == "__main__":
    main()
