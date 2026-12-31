#!/usr/bin/env python3
"""
Build 300 DPI Chronos-2 LoRA Predicted vs Realized 5-Day Volatility Comparison Figure
and inject compact real series into scripts/html_atlas/real_data_bundle.json.

Outputs:
  - docs/figures/atlas_052b_chronos2_pred_vs_real_vol.png
  - outputs/figures/fig7b_chronos2_pred_vs_real.png
  - scripts/html_atlas/real_data_bundle.json (adds/updates "chronos2_pred_vs_real")
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib.dates as mdates
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
PROCESSED_DIR = ROOT / "data" / "processed"
FOLDS_DIR = PROCESSED_DIR / "m7_chronos2_folds"
TABLES_DIR = ROOT / "outputs" / "tables"
DOC_FIG = ROOT / "docs" / "figures" / "atlas_052b_chronos2_pred_vs_real_vol.png"
OUT_FIG = ROOT / "outputs" / "figures" / "fig7b_chronos2_pred_vs_real.png"
BUNDLE_PATH = ROOT / "scripts" / "html_atlas" / "real_data_bundle.json"


def _load_aligned_series() -> dict[str, object]:
    panel = pd.read_parquet(PROCESSED_DIR / "market_panel.parquet")
    panel["date"] = pd.to_datetime(panel["date"])
    feat = pd.read_parquet(PROCESSED_DIR / "option_surface_features.parquet")
    feat["date"] = pd.to_datetime(feat["date"])

    idxs, v_spot, v_50 = [], [], []
    for yr in range(2018, 2027):
        f = np.load(FOLDS_DIR / f"fold_{yr}.npz")
        idxs.append(f["indices"])
        v_spot.append(f["vol_spot"])
        v_50.append(f["vol_50"])
    idxs_all = np.concatenate(idxs)
    p_spot_all = np.concatenate(v_spot)
    p_50_all = np.concatenate(v_50)

    dates_f = feat["date"].iloc[idxs_all].to_numpy()
    panel_idx = pd.Index(panel["date"]).get_indexer(dates_f)
    if (panel_idx < 0).any():
        raise ValueError("Some fold dates could not be mapped to market_panel.parquet")

    valid = panel_idx + 5 < len(panel)
    pi = panel_idx[valid]
    dates_v = pd.to_datetime(dates_f[valid])

    rv_spot_raw = panel["rv_5d_spot"].to_numpy(dtype=float)[pi + 5]
    rv_50_raw = panel["rv_5d_50"].to_numpy(dtype=float)[pi + 5]
    pred_spot_raw = p_spot_all[valid].astype(float)
    pred_50_raw = p_50_all[valid].astype(float)

    ann = np.sqrt(252.0 / 5.0) * 100.0  # annualized vol in %
    real_spot_ann = real_spot = rv_spot_raw * ann
    pred_spot_ann = pred_spot_raw * ann
    real_50_ann = rv_50_raw * ann
    pred_50_ann = pred_50_raw * ann

    s_real_spot = pd.Series(real_spot_ann, index=dates_v).rolling(20, min_periods=1).mean()
    s_pred_spot = pd.Series(pred_spot_ann, index=dates_v).rolling(20, min_periods=1).mean()
    s_real_50 = pd.Series(real_50_ann, index=dates_v).rolling(20, min_periods=1).mean()
    s_pred_50 = pd.Series(pred_50_ann, index=dates_v).rolling(20, min_periods=1).mean()

    corr_spot_20d = float(s_pred_spot.corr(s_real_spot))
    corr_50_20d = float(s_pred_50.corr(s_real_50))
    corr_spot_1d = float(np.corrcoef(pred_spot_ann, real_spot_ann)[0, 1])
    corr_50_1d = float(np.corrcoef(pred_50_ann, real_50_ann)[0, 1])

    ab_df = pd.read_csv(TABLES_DIR / "m7_forecast_ablation.csv")
    qlike_lora = float(
        ab_df.loc[
            (ab_df["sample"] == "common_2018_2026")
            & (ab_df["asset"] == "spot_510880")
            & (ab_df["model"] == "Chronos-2 LoRA"),
            "qlike",
        ].iloc[0]
    )
    qlike_bolt = float(
        ab_df.loc[
            (ab_df["sample"] == "common_2018_2026")
            & (ab_df["asset"] == "spot_510880")
            & (ab_df["model"] == "Chronos-Bolt"),
            "qlike",
        ].iloc[0]
    )
    qlike_oos = float(
        ab_df.loc[
            (ab_df["sample"] == "strict_oos_2024_2026")
            & (ab_df["asset"] == "spot_510880")
            & (ab_df["model"] == "Chronos-2 LoRA"),
            "qlike",
        ].iloc[0]
    )
    dm_p = float(
        ab_df.loc[
            (ab_df["sample"] == "common_2018_2026")
            & (ab_df["asset"] == "spot_510880")
            & (ab_df["model"] == "Chronos-2 LoRA"),
            "dm_p_qlike_vs_bolt",
        ].iloc[0]
    )

    return {
        "dates": dates_v,
        "real_spot_1d": real_spot_ann,
        "pred_spot_1d": pred_spot_ann,
        "real_50_1d": real_50_ann,
        "pred_50_1d": pred_50_ann,
        "real_spot_20d": s_real_spot.to_numpy(dtype=float),
        "pred_spot_20d": s_pred_spot.to_numpy(dtype=float),
        "real_50_20d": s_real_50.to_numpy(dtype=float),
        "pred_50_20d": s_pred_50.to_numpy(dtype=float),
        "corr_spot_20d": corr_spot_20d,
        "corr_50_20d": corr_50_20d,
        "corr_spot_1d": corr_spot_1d,
        "corr_50_1d": corr_50_1d,
        "qlike_lora": qlike_lora,
        "qlike_bolt": qlike_bolt,
        "qlike_oos": qlike_oos,
        "dm_p": dm_p,
    }


def _plot_figure(d: dict[str, object]) -> None:
    plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False

    dates: pd.DatetimeIndex = d["dates"]  # type: ignore[assignment]
    oos_start = pd.Timestamp("2024-01-02")

    fig, axes = plt.subplots(2, 2, figsize=(15.5, 9.6), dpi=300)
    plt.subplots_adjust(hspace=0.33, wspace=0.22)

    c_real = "#1e293b"
    c_pred = "#e11d48"
    c_pred_50 = "#d97706"
    c_oos = "#fef3c7"

    # (a) 510880 2018-2026 20d smoothed
    ax = axes[0, 0]
    ax.axvspan(oos_start, dates[-1], color=c_oos, alpha=0.65, label="严格样本外 (2024–2026)")
    ax.plot(dates, d["real_spot_20d"], color=c_real, lw=1.6, label="真实未来 5 日 RV5", alpha=0.92)
    ax.plot(dates, d["pred_spot_20d"], color=c_pred, lw=1.5, label="Chronos-2 LoRA 预测中位数", alpha=0.92)
    ax.set_title(
        f"(a) 510880（红利底仓）年化 5 日波动率预测 vs 实际（20 日平滑 · r = {d['corr_spot_20d']:.3f}）",
        fontsize=10.5,
        fontweight="bold",
        pad=8,
    )
    ax.set_ylabel("年化波动率 (%)", fontsize=9.5)
    ax.set_ylim(4, 42)
    ax.grid(True, linestyle="--", alpha=0.32)
    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))

    # Peak callouts in (a)
    m20 = (dates >= "2020-01-01") & (dates <= "2020-05-01")
    i20 = int(np.argmax(d["real_spot_20d"][m20]))
    dt20 = dates[m20][i20]
    y20 = float(d["real_spot_20d"][m20][i20])
    ax.annotate(
        "2020 疫情冲击",
        xy=(dt20, y20),
        xytext=(pd.Timestamp("2020-09-01"), min(39, y20 + 2.5)),
        arrowprops=dict(arrowstyle="->", color="#475569", lw=1.0),
        fontsize=8.5,
        fontweight="bold",
        color="#334155",
    )

    m24 = (dates >= "2024-09-01") & (dates <= "2024-12-31")
    i24 = int(np.argmax(d["real_spot_20d"][m24]))
    dt24 = dates[m24][i24]
    y24 = float(d["real_spot_20d"][m24][i24])
    ax.annotate(
        "2024.09 OOS 脉冲",
        xy=(dt24, y24),
        xytext=(pd.Timestamp("2022-09-01"), min(39, y24 + 3.0)),
        arrowprops=dict(arrowstyle="->", color="#b45309", lw=1.0),
        fontsize=8.5,
        fontweight="bold",
        color="#b45309",
    )
    ax.legend(fontsize=8.2, loc="upper left", frameon=True, facecolor="white", framealpha=0.92)

    # (b) 510050 2018-2026 20d smoothed
    ax = axes[0, 1]
    ax.axvspan(oos_start, dates[-1], color=c_oos, alpha=0.65, label="严格样本外 (2024–2026)")
    ax.plot(dates, d["real_50_20d"], color=c_real, lw=1.6, label="真实未来 5 日 RV5", alpha=0.92)
    ax.plot(dates, d["pred_50_20d"], color=c_pred_50, lw=1.5, label="Chronos-2 LoRA 预测中位数", alpha=0.92)
    ax.set_title(
        f"(b) 510050（上证 50 标的）年化 5 日波动率预测 vs 实际（20 日平滑 · r = {d['corr_50_20d']:.3f}）",
        fontsize=10.5,
        fontweight="bold",
        pad=8,
    )
    ax.set_ylabel("年化波动率 (%)", fontsize=9.5)
    ax.set_ylim(4, 48)
    ax.grid(True, linestyle="--", alpha=0.32)
    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))

    ax.annotate(
        "2022–2023 风格分化\n(50 高波 vs 红利低波)",
        xy=(pd.Timestamp("2022-11-15"), 23.0),
        xytext=(pd.Timestamp("2021-01-01"), 36.5),
        arrowprops=dict(arrowstyle="->", color="#475569", lw=1.0),
        fontsize=8.2,
        color="#334155",
        bbox=dict(boxstyle="round,pad=0.25", fc="white", ec="#cbd5e1", alpha=0.9),
    )
    ax.legend(fontsize=8.2, loc="upper left", frameon=True, facecolor="white", framealpha=0.92)

    # (c) Daily unsmoothed zoom: 2020 pandemic vs 2024.09 strict OOS pulse (broken x-axis style via index)
    ax = axes[1, 0]
    w1 = (dates >= "2020-01-15") & (dates <= "2020-04-30")
    w2 = (dates >= "2024-09-02") & (dates <= "2024-12-15")
    n1 = int(w1.sum())
    n2 = int(w2.sum())
    gap = 16
    x1 = np.arange(n1)
    x2 = np.arange(n1 + gap, n1 + gap + n2)

    ax.axvspan(n1 + gap - 1, n1 + gap + n2, color=c_oos, alpha=0.55)
    ax.plot(x1, d["real_spot_1d"][w1], color=c_real, lw=1.35, label="真实日度未平滑 RV5")
    ax.plot(x1, d["pred_spot_1d"][w1], color=c_pred, lw=1.35, linestyle="-", label="Chronos-2 LoRA 每日直出预测")
    ax.plot(x2, d["real_spot_1d"][w2], color=c_real, lw=1.35)
    ax.plot(x2, d["pred_spot_1d"][w2], color=c_pred, lw=1.35, linestyle="-")
    ax.axvline(n1 + gap * 0.5 - 0.5, color="#94a3b8", linestyle=":", lw=1.2)

    ax.text(n1 * 0.45, 55.0, "2020 年疫情冲击窗口", ha="center", fontsize=9.0, fontweight="bold", color="#334155")
    ax.text(n1 + gap + n2 * 0.5, 55.0, "2024.09 样本外政策脉冲", ha="center", fontsize=9.0, fontweight="bold", color="#b45309")

    tick_pos = [0, n1 // 2, n1 - 1, n1 + gap, n1 + gap + n2 // 2, n1 + gap + n2 - 1]
    dt1 = dates[w1]
    dt2 = dates[w2]
    tick_lbl = [
        dt1[0].strftime("%y-%m-%d"),
        dt1[n1 // 2].strftime("%y-%m-%d"),
        dt1[-1].strftime("%y-%m-%d"),
        dt2[0].strftime("%y-%m-%d"),
        dt2[n2 // 2].strftime("%y-%m-%d"),
        dt2[-1].strftime("%y-%m-%d"),
    ]
    ax.set_xticks(tick_pos)
    ax.set_xticklabels(tick_lbl, fontsize=7.8, rotation=18)
    ax.set_ylim(4, 60)
    ax.set_ylabel("年化波动率 (%)", fontsize=9.5)
    ax.set_title("(c) 危机窗口日度未平滑逐日跟踪（510880：快速跟随、无滞后漏报）", fontsize=10.5, fontweight="bold", pad=8)
    ax.grid(True, linestyle="--", alpha=0.32)
    ax.legend(fontsize=8.2, loc="upper left", bbox_to_anchor=(0.01, 0.88), frameon=True, facecolor="white", framealpha=0.92)

    # (d) 45-degree calibration scatter + decile binned means
    ax = axes[1, 1]
    p_all = np.concatenate([d["pred_spot_1d"], d["pred_50_1d"]])
    r_all = np.concatenate([d["real_spot_1d"], d["real_50_1d"]])
    ax.scatter(d["pred_spot_1d"], d["real_spot_1d"], s=7, alpha=0.14, color=c_pred, edgecolors="none", label="510880 日度样本")
    ax.scatter(d["pred_50_1d"], d["real_50_1d"], s=7, alpha=0.14, color="#0284c7", edgecolors="none", label="510050 日度样本")

    qs = np.quantile(p_all, np.linspace(0.0, 1.0, 11))
    bx, by = [], []
    for k in range(10):
        lo, hi = qs[k], qs[k + 1]
        m = (p_all >= lo) & (p_all <= hi if k == 9 else p_all < hi)
        if m.sum() > 0:
            bx.append(float(np.mean(p_all[m])))
            by.append(float(np.mean(r_all[m])))
    ax.plot(bx, by, "o-", color="#0f172a", lw=2.0, ms=5.0, label="十分位分组均值")
    ax.plot([4, 42], [4, 42], "--", color="#64748b", lw=1.3, label="45° 理想校准线")

    ax.set_xlim(4, 42)
    ax.set_ylim(4, 45)
    ax.set_xlabel("Chronos-2 LoRA 预测年化波动率 (%)", fontsize=9.5)
    ax.set_ylabel("真实未来 5 日年化 RV5 (%)", fontsize=9.5)
    ax.set_title("(d) 预测 vs 实际 45° 校准曲线与统一口径 QLIKE 对比", fontsize=10.5, fontweight="bold", pad=8)
    ax.grid(True, linestyle="--", alpha=0.32)
    ax.legend(fontsize=8.0, loc="upper left", frameon=True, facecolor="white", framealpha=0.92)

    ql_drop = (d["qlike_bolt"] - d["qlike_lora"]) / d["qlike_bolt"] * 100.0
    box_txt = (
        f"统一 FHS 情景 QLIKE（越低越好）\n"
        f"• Chronos-2 LoRA: {d['qlike_lora']:.3f}（全样本）\n"
        f"• 单变量 Chronos-Bolt: {d['qlike_bolt']:.3f}\n"
        f"• 损失降幅: -{ql_drop:.1f}% (DM p = {d['dm_p']:.3f})\n"
        f"• 严格 OOS (2024–26): {d['qlike_oos']:.3f}"
    )
    ax.text(
        0.97,
        0.04,
        box_txt,
        transform=ax.transAxes,
        ha="right",
        va="bottom",
        fontsize=8.2,
        color="#1e293b",
        bbox=dict(boxstyle="round,pad=0.4", fc="#f8fafc", ec="#94a3b8", lw=1.0, alpha=0.95),
    )

    for out_path in (DOC_FIG, OUT_FIG):
        out_path.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(out_path, dpi=300, bbox_inches="tight")
        print(f"Saved {out_path}", flush=True)
    plt.close(fig)


def _update_bundle(d: dict[str, object]) -> None:
    dates: pd.DatetimeIndex = d["dates"]  # type: ignore[assignment]
    n = len(dates)

    # Sample ~120 points evenly across 2018-2026 while preserving exact local peaks in 2020-02/03 and 2024-09/10
    base_idx = set(np.linspace(0, n - 1, 118, dtype=int).tolist())
    m20 = (dates >= "2020-01-15") & (dates <= "2020-04-30")
    i20 = int(np.where(m20)[0][np.argmax(d["real_spot_20d"][m20])])
    m24 = (dates >= "2024-09-01") & (dates <= "2024-12-15")
    i24 = int(np.where(m24)[0][np.argmax(d["real_spot_20d"][m24])])
    oos_idx_raw = int(np.searchsorted(dates, pd.Timestamp("2024-01-02")))
    base_idx.update([i20, i24, oos_idx_raw])
    sel = sorted(base_idx)

    oos_pos = sel.index(oos_idx_raw)
    peak_2020_pos = sel.index(i20)
    peak_2024_pos = sel.index(i24)

    payload = {
        "dates": [dates[i].strftime("%Y-%m-%d") for i in sel],
        "pred_spot": [round(float(d["pred_spot_20d"][i]), 2) for i in sel],
        "real_spot": [round(float(d["real_spot_20d"][i]), 2) for i in sel],
        "pred_50": [round(float(d["pred_50_20d"][i]), 2) for i in sel],
        "real_50": [round(float(d["real_50_20d"][i]), 2) for i in sel],
        "oos_start_idx": oos_pos,
        "peak_2020_idx": peak_2020_pos,
        "peak_2024_idx": peak_2024_pos,
        "corr_spot_20d": round(float(d["corr_spot_20d"]), 3),
        "corr_50_20d": round(float(d["corr_50_20d"]), 3),
        "qlike_lora": round(float(d["qlike_lora"]), 3),
        "qlike_bolt": round(float(d["qlike_bolt"]), 3),
        "qlike_oos": round(float(d["qlike_oos"]), 3),
    }

    bundle = json.loads(BUNDLE_PATH.read_text(encoding="utf-8"))
    bundle["chronos2_pred_vs_real"] = payload
    BUNDLE_PATH.write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Updated {BUNDLE_PATH} with chronos2_pred_vs_real ({len(sel)} points)", flush=True)


def main() -> int:
    d = _load_aligned_series()
    print(
        f"Aligned n={len(d['dates'])}: "
        f"510880 20d_corr={d['corr_spot_20d']:.3f} (1d={d['corr_spot_1d']:.3f}) | "
        f"510050 20d_corr={d['corr_50_20d']:.3f} (1d={d['corr_50_1d']:.3f}) | "
        f"QLIKE LoRA={d['qlike_lora']:.3f} vs Bolt={d['qlike_bolt']:.3f} (p={d['dm_p']:.3f}), OOS={d['qlike_oos']:.3f}",
        flush=True,
    )
    _plot_figure(d)
    _update_bundle(d)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
