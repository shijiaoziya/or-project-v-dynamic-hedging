#!/usr/bin/env python3
"""
Export verified multi-model 5-day annualized volatility trajectories into
scripts/html_atlas/real_data_bundle.json under key "multi_model_vol_compare".

Models compared against Realized 5-day RV5 (2018-01-02 .. 2026-03-19, N=1990):
  - SAA (Historical Unconditional Empirical)
  - GJR-GARCH (Parametric Asymmetric Volatility)
  - Chronos-Bolt (Zero-Shot Univariate Foundation Model)
  - Chronos-2 LoRA (Covariate-Injected LoRA Foundation Model)
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
PROCESSED_DIR = ROOT / "data" / "processed"
FOLDS_DIR = PROCESSED_DIR / "m7_chronos2_folds"
TABLES_DIR = ROOT / "outputs" / "tables"
BUNDLE_PATH = ROOT / "scripts" / "html_atlas" / "real_data_bundle.json"

MODEL_SPECS = [
    ("saa", "scenarios_saa.npz", "SAA"),
    ("gjr", "scenarios_gjr_garch.npz", "GJR-GARCH"),
    ("bolt", "scenarios_chronos_bolt.npz", "Chronos-Bolt"),
    ("lora", "scenarios_chronos2_lora.npz", "Chronos-2 LoRA"),
]


def _sample_indices_preserving_peaks(
    n_total: int,
    target_count: int,
    must_keep: list[int],
) -> list[int]:
    """Sample ~target_count indices evenly in [0, n_total-1] while preserving must_keep."""
    if n_total <= target_count:
        return list(range(n_total))
    base = set(np.linspace(0, n_total - 1, target_count, dtype=int).tolist())
    for idx in must_keep:
        if 0 <= idx < n_total:
            base.add(int(idx))
    return sorted(base)


def _extract_qlike_map(ab_df: pd.DataFrame, asset_key: str, sample_name: str) -> dict[str, float]:
    out: dict[str, float] = {}
    for short_key, _, csv_model in MODEL_SPECS:
        row = ab_df.loc[
            (ab_df["sample"] == sample_name)
            & (ab_df["asset"] == asset_key)
            & (ab_df["model"] == csv_model),
            "qlike",
        ]
        if row.empty:
            raise ValueError(f"Missing QLIKE row for sample={sample_name}, asset={asset_key}, model={csv_model}")
        out[short_key] = round(float(row.iloc[0]), 3)
    return out


def _build_asset_payload(
    dates_v: pd.DatetimeIndex,
    real_1d: np.ndarray,
    model_1d: dict[str, np.ndarray],
    ab_df: pd.DataFrame,
    asset_key: str,
) -> dict[str, object]:
    n = len(dates_v)

    # 20-day rolling mean for full 2018-2026 trajectory
    s_real_20d = pd.Series(real_1d, index=dates_v).rolling(20, min_periods=1).mean()
    real_20d = s_real_20d.to_numpy(dtype=float)

    model_20d: dict[str, np.ndarray] = {}
    corr20d: dict[str, float] = {}
    for key, arr_1d in model_1d.items():
        s_m = pd.Series(arr_1d, index=dates_v).rolling(20, min_periods=1).mean()
        model_20d[key] = s_m.to_numpy(dtype=float)
        corr20d[key] = round(float(s_m.corr(s_real_20d)), 3)

    # Preserve exact local peaks in 2020-02/03, 2024-09/10, and OOS boundary (2024-01-02)
    m20_full = (dates_v >= "2020-01-15") & (dates_v <= "2020-04-30")
    i20_full = int(np.where(m20_full)[0][np.argmax(real_20d[m20_full])])

    m24_full = (dates_v >= "2024-09-01") & (dates_v <= "2024-12-15")
    i24_full = int(np.where(m24_full)[0][np.argmax(real_20d[m24_full])])

    oos_idx_raw = int(np.searchsorted(dates_v, pd.Timestamp("2024-01-02")))

    sel_full = _sample_indices_preserving_peaks(n, 138, [i20_full, i24_full, oos_idx_raw])

    full_payload: dict[str, object] = {
        "dates": [dates_v[i].strftime("%Y-%m") for i in sel_full],
        "real": [round(float(real_20d[i]), 2) for i in sel_full],
        "saa": [round(float(model_20d["saa"][i]), 2) for i in sel_full],
        "gjr": [round(float(model_20d["gjr"][i]), 2) for i in sel_full],
        "bolt": [round(float(model_20d["bolt"][i]), 2) for i in sel_full],
        "lora": [round(float(model_20d["lora"][i]), 2) for i in sel_full],
        "oos_idx": sel_full.index(oos_idx_raw),
        "peak_2020_idx": sel_full.index(i20_full),
        "peak_2024_idx": sel_full.index(i24_full),
        "corr20d": corr20d,
        "qlike": {
            "full": _extract_qlike_map(ab_df, asset_key, "common_2018_2026"),
            "oos": _extract_qlike_map(ab_df, asset_key, "strict_oos_2024_2026"),
        },
    }

    def _build_zoom(start_dt: str, end_dt: str) -> dict[str, object]:
        mask = (dates_v >= start_dt) & (dates_v <= end_dt)
        win_idx = np.where(mask)[0]
        if len(win_idx) == 0:
            raise ValueError(f"Empty zoom window {start_dt}..{end_dt}")
        peak_local = int(np.argmax(real_1d[win_idx]))
        sel_local = _sample_indices_preserving_peaks(len(win_idx), 44, [peak_local])
        sel_abs = [int(win_idx[j]) for j in sel_local]
        return {
            "dates": [dates_v[i].strftime("%m-%d") for i in sel_abs],
            "real": [round(float(real_1d[i]), 2) for i in sel_abs],
            "saa": [round(float(model_1d["saa"][i]), 2) for i in sel_abs],
            "gjr": [round(float(model_1d["gjr"][i]), 2) for i in sel_abs],
            "bolt": [round(float(model_1d["bolt"][i]), 2) for i in sel_abs],
            "lora": [round(float(model_1d["lora"][i]), 2) for i in sel_abs],
        }

    return {
        "full": full_payload,
        "zoom_2020": _build_zoom("2020-01-20", "2020-04-15"),
        "zoom_2024": _build_zoom("2024-09-02", "2024-11-15"),
    }


def main() -> int:
    panel = pd.read_parquet(PROCESSED_DIR / "market_panel.parquet")
    panel["date"] = pd.to_datetime(panel["date"])
    feat = pd.read_parquet(PROCESSED_DIR / "option_surface_features.parquet")
    feat["date"] = pd.to_datetime(feat["date"])

    idxs, fold_spot, fold_50 = [], [], []
    for yr in range(2018, 2027):
        f = np.load(FOLDS_DIR / f"fold_{yr}.npz")
        idxs.append(f["indices"])
        fold_spot.append(f["vol_spot"])
        fold_50.append(f["vol_50"])
    idxs_all = np.concatenate(idxs)
    fold_spot_all = np.concatenate(fold_spot)
    fold_50_all = np.concatenate(fold_50)

    dates_f = feat["date"].iloc[idxs_all].to_numpy()
    panel_idx = pd.Index(panel["date"]).get_indexer(dates_f)
    if (panel_idx < 0).any():
        raise ValueError("Some fold dates could not be mapped to market_panel.parquet")

    valid = panel_idx + 5 < len(panel)
    pi = panel_idx[valid]
    n_valid = int(valid.sum())
    if n_valid != 1990:
        raise ValueError(f"Expected 1990 aligned valid days, got {n_valid}")

    dates_v = pd.to_datetime(dates_f[valid])
    ann = float(np.sqrt(252.0 / 5.0) * 100.0)

    real_by_col = {
        0: panel["rv_5d_spot"].to_numpy(dtype=float)[pi + 5] * ann,
        1: panel["rv_5d_50"].to_numpy(dtype=float)[pi + 5] * ann,
    }

    models_by_col: dict[int, dict[str, np.ndarray]] = {0: {}, 1: {}}
    for short_key, fname, _ in MODEL_SPECS:
        sc = np.load(PROCESSED_DIR / fname)["scenarios"][:n_valid]
        models_by_col[0][short_key] = sc[:, :, 0].std(axis=1) * ann
        models_by_col[1][short_key] = sc[:, :, 1].std(axis=1) * ann

    # Verify Chronos-2 LoRA scenario std scale & correlation vs fold median & real RV5
    fold_spot_ann = fold_spot_all[valid].astype(float) * ann
    fold_50_ann = fold_50_all[valid].astype(float) * ann
    for col, asset_lbl, f_ann in [(0, "spot_510880", fold_spot_ann), (1, "etf_510050", fold_50_ann)]:
        lora_arr = models_by_col[col]["lora"]
        real_arr = real_by_col[col]
        r_1d = float(np.corrcoef(lora_arr, real_arr)[0, 1])
        r_fold = float(np.corrcoef(lora_arr, f_ann)[0, 1])
        print(
            f"[Verify {asset_lbl}] N={n_valid} ({dates_v[0].strftime('%Y-%m-%d')}..{dates_v[-1].strftime('%Y-%m-%d')}) | "
            f"mean(real)={real_arr.mean():.2f}% mean(lora)={lora_arr.mean():.2f}% mean(fold)={f_ann.mean():.2f}% | "
            f"r(lora,real)_1d={r_1d:.3f} r(lora,fold)_1d={r_fold:.3f}",
            flush=True,
        )

    ab_df = pd.read_csv(TABLES_DIR / "m7_forecast_ablation.csv")

    payload = {
        "spot_510880": _build_asset_payload(dates_v, real_by_col[0], models_by_col[0], ab_df, "spot_510880"),
        "etf_510050": _build_asset_payload(dates_v, real_by_col[1], models_by_col[1], ab_df, "etf_510050"),
    }

    bundle = json.loads(BUNDLE_PATH.read_text(encoding="utf-8"))
    bundle["multi_model_vol_compare"] = payload
    BUNDLE_PATH.write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    for ak in ("spot_510880", "etf_510050"):
        fp = payload[ak]["full"]
        print(
            f"Exported {ak}: full={len(fp['dates'])} pts (oos_idx={fp['oos_idx']}, "
            f"pk20={fp['peak_2020_idx']}, pk24={fp['peak_2024_idx']}), "
            f"corr20d={fp['corr20d']}, qlike_full={fp['qlike']['full']}, qlike_oos={fp['qlike']['oos']}, "
            f"zoom20={len(payload[ak]['zoom_2020']['dates'])}, zoom24={len(payload[ak]['zoom_2024']['dates'])}",
            flush=True,
        )
    print(f"Updated {BUNDLE_PATH}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
