"""Strictly causal full option-surface feature engineering for Chronos-2 (M7)."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

TARGET_COLS: tuple[str, ...] = ("log_rv_5d_spot", "log_rv_5d_50")

OPTION_SURFACE_COLS: tuple[str, ...] = (
    "iv_atm_put",
    "iv_put_call_spread",
    "iv_otm_put_skew",
    "iv_term_slope",
    "log_pcr_vol",
    "log_pcr_oi",
)

MACRO_FUTURES_COLS: tuple[str, ...] = (
    "ih_term_carry",
    "if_term_carry",
    "rf",
    "log_vol_50",
    "rv_20d_50_ann",
)

COVARIATE_COLS: tuple[str, ...] = OPTION_SURFACE_COLS + MACRO_FUTURES_COLS
ALL_FEATURE_COLS: tuple[str, ...] = TARGET_COLS + COVARIATE_COLS


def build_option_surface_features(
    market_panel: pd.DataFrame,
    options_df: pd.DataFrame,
    iv_min: float = 0.05,
    iv_max: float = 2.0,
) -> pd.DataFrame:
    """Build strictly causal 13-feature panel aligned to the backtest calendar.

    All operations are strictly row-wise or backward-only (``.ffill()``) so that
    truncating future rows produces bit-identical features on the remaining prefix.
    """
    mp = market_panel.copy()
    mp["date"] = pd.to_datetime(mp["date"])
    mp = mp.sort_values("date").reset_index(drop=True)

    if "is_backtest" in mp.columns:
        bt = mp.loc[mp["is_backtest"].to_numpy(dtype=bool)].copy().reset_index(drop=True)
    else:
        bt = mp.copy()

    bt_dates = bt["date"]
    min_date = bt_dates.min()
    max_date = bt_dates.max()

    op = options_df.copy()
    op["date"] = pd.to_datetime(op["date"])
    op = op[(op["date"] >= min_date) & (op["date"] <= max_date)].copy()

    # 1. Option sentiment: daily Put/Call volume and open-interest ratios
    vol_by_cp = (
        op.groupby(["date", "cp_group"], as_index=False)[["volume", "position"]]
        .sum()
        .pivot(index="date", columns="cp_group", values=["volume", "position"])
    )
    daily_opt = pd.DataFrame({"date": bt_dates})
    put_vol = (
        daily_opt["date"]
        .map(vol_by_cp[("volume", "Put")] if ("volume", "Put") in vol_by_cp.columns else {})
        .fillna(0.0)
        .to_numpy(dtype=float)
    )
    call_vol = (
        daily_opt["date"]
        .map(vol_by_cp[("volume", "Call")] if ("volume", "Call") in vol_by_cp.columns else {})
        .fillna(0.0)
        .to_numpy(dtype=float)
    )
    put_oi = (
        daily_opt["date"]
        .map(vol_by_cp[("position", "Put")] if ("position", "Put") in vol_by_cp.columns else {})
        .fillna(0.0)
        .to_numpy(dtype=float)
    )
    call_oi = (
        daily_opt["date"]
        .map(vol_by_cp[("position", "Call")] if ("position", "Call") in vol_by_cp.columns else {})
        .fillna(0.0)
        .to_numpy(dtype=float)
    )
    daily_opt["log_pcr_vol"] = np.log((np.maximum(put_vol, 0.0) + 1.0) / (np.maximum(call_vol, 0.0) + 1.0))
    daily_opt["log_pcr_oi"] = np.log((np.maximum(put_oi, 0.0) + 1.0) / (np.maximum(call_oi, 0.0) + 1.0))

    # 2. Valid Put quotes for OTM skew & far-month term slope
    valid_puts = op[
        (op["cp_group"] == "Put")
        & (op["is_adjust"] == 0)
        & (op["volume"] > 0)
        & (~op["is_iv_outlier"].astype(bool))
        & (op["implied_volatility"] >= iv_min)
        & (op["implied_volatility"] <= iv_max)
    ].copy()

    # Near-month OTM Put: days_to_expire > 7, K/S <= 0.97, closest to 0.95 moneyness
    otm_puts = valid_puts[
        (valid_puts["days_to_expire"] > 7)
        & (valid_puts["exercise_price"] <= 0.97 * valid_puts["etf_close"])
    ].copy()
    otm_puts["moneyness_dist"] = (otm_puts["exercise_price"] / otm_puts["etf_close"] - 0.95).abs()
    otm_puts = otm_puts.sort_values(
        ["date", "moneyness_dist", "days_to_expire", "volume"],
        ascending=[True, True, True, False],
    ).drop_duplicates(subset=["date"], keep="first")
    otm_map = otm_puts.set_index("date")["implied_volatility"]

    # Far-month ATM Put: 45 <= days_to_expire <= 180, closest |K - S|
    far_puts = valid_puts[
        (valid_puts["days_to_expire"] >= 45) & (valid_puts["days_to_expire"] <= 180)
    ].copy()
    far_puts["strike_dist"] = (far_puts["exercise_price"] - far_puts["etf_close"]).abs()
    far_puts = far_puts.sort_values(
        ["date", "strike_dist", "days_to_expire", "volume"],
        ascending=[True, True, True, False],
    ).drop_duplicates(subset=["date"], keep="first")
    far_map = far_puts.set_index("date")["implied_volatility"]

    # Strictly backward-only .ffill() on missing days
    iv_atm_put = bt["iv_atm_put"].astype(float).ffill()
    iv_atm_call = bt["iv_atm_call"].astype(float).ffill()
    iv_otm_put = daily_opt["date"].map(otm_map).astype(float).ffill()
    iv_far_put = daily_opt["date"].map(far_map).astype(float).ffill()

    # Fallback to iv_atm_put only if the very first day(s) lack an OTM/far quote
    iv_otm_put = iv_otm_put.fillna(iv_atm_put)
    iv_far_put = iv_far_put.fillna(iv_atm_put)

    out = pd.DataFrame(
        {
            "date": bt["date"],
            "log_rv_5d_spot": bt["log_rv_5d_spot"].astype(float),
            "log_rv_5d_50": bt["log_rv_5d_50"].astype(float),
            "iv_atm_put": iv_atm_put,
            "iv_put_call_spread": iv_atm_put - iv_atm_call,
            "iv_otm_put_skew": iv_otm_put - iv_atm_put,
            "iv_term_slope": iv_atm_put - iv_far_put,
            "log_pcr_vol": daily_opt["log_pcr_vol"].astype(float),
            "log_pcr_oi": daily_opt["log_pcr_oi"].astype(float),
            "ih_term_carry": bt["ih_term_carry"].astype(float),
            "if_term_carry": bt["if_term_carry"].astype(float),
            "rf": bt["rf"].astype(float),
            "log_vol_50": np.log(np.maximum(bt["volume_50"].astype(float), 0.0) + 1.0),
            "rv_20d_50_ann": bt["rv_20d_50_ann"].astype(float),
        }
    )

    if out[list(ALL_FEATURE_COLS)].isna().any().any():
        na_counts = out[list(ALL_FEATURE_COLS)].isna().sum()
        raise ValueError(f"NaNs found in option_surface_features: {na_counts[na_counts > 0].to_dict()}")

    return out


def save_option_surface_features(
    processed_dir: Path,
    iv_min: float = 0.05,
    iv_max: float = 2.0,
) -> pd.DataFrame:
    """Build and save ``option_surface_features.parquet`` into ``processed_dir``."""
    mp = pd.read_parquet(processed_dir / "market_panel.parquet")
    op = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    feat = build_option_surface_features(mp, op, iv_min=iv_min, iv_max=iv_max)
    feat.to_parquet(processed_dir / "option_surface_features.parquet", index=False)
    return feat
