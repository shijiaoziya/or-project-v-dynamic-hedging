"""Market data alignment, no-lookahead feature computation, and validation gates."""

from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from hedging.config import get_project_root
from hedging.data.loader import fetch_etf_cum_nav, fetch_etf_ohlcv_sina, fetch_risk_free_rate


def align_raw_series(
    nav_spot_df: pd.DataFrame,
    nav_50_df: pd.DataFrame,
    ohlcv_50_df: pd.DataFrame,
    rf_df: pd.DataFrame,
    fetch_start: str,
) -> pd.DataFrame:
    """Align raw market series onto the 510050 exchange trading calendar."""
    start_ts = pd.Timestamp(fetch_start)
    cal = ohlcv_50_df.loc[ohlcv_50_df["date"] >= start_ts, ["date", "close", "volume"]].copy()
    cal = cal.rename(columns={"close": "close_50", "volume": "volume_50"})
    cal = cal.drop_duplicates(subset=["date"]).sort_values("date").reset_index(drop=True)

    spot = nav_spot_df[["date", "nav"]].rename(columns={"nav": "nav_spot"})
    nav50 = nav_50_df[["date", "nav"]].rename(columns={"nav": "nav_50"})
    rf_sub = rf_df[["date", "rf"]].sort_values("date")

    panel = cal.merge(spot, on="date", how="left").merge(nav50, on="date", how="left")
    panel = pd.merge_asof(panel, rf_sub, on="date", direction="backward")

    # Forward-fill occasional single-day NAV reporting differences; never backfill across backtest.
    panel["nav_spot"] = panel["nav_spot"].ffill()
    panel["nav_50"] = panel["nav_50"].ffill()
    if panel["rf"].isna().any():
        first_valid_rf = rf_sub["rf"].dropna().iloc[0]
        pre_mask = panel["date"] < rf_sub["date"].min()
        panel.loc[pre_mask, "rf"] = panel.loc[pre_mask, "rf"].fillna(first_valid_rf)
        panel["rf"] = panel["rf"].ffill()

    return panel


def compute_market_features(raw_panel: pd.DataFrame, cfg: dict[str, Any]) -> pd.DataFrame:
    """Compute strictly backward-looking returns and realized volatility features."""
    df = raw_panel.copy().sort_values("date").reset_index(drop=True)
    sc_cfg = cfg["scenarios"]
    h_days = int(cfg["horizon"]["forecast_horizon_days"])
    ann_factor = np.sqrt(float(cfg["horizon"]["trading_days_per_year"]))
    rv_short = int(sc_cfg["rv_short_window"])
    rv_pricing = int(sc_cfg["rv_pricing_window"])
    vol_floor = float(sc_cfg["vol_floor"])

    df["ret_1d_spot"] = np.log(df["nav_spot"] / df["nav_spot"].shift(1))
    df["ret_1d_50"] = np.log(df["nav_50"] / df["nav_50"].shift(1))
    df["ret_5d_spot"] = np.log(df["nav_spot"] / df["nav_spot"].shift(h_days))
    df["ret_5d_50"] = np.log(df["nav_50"] / df["nav_50"].shift(h_days))

    df["rv_5d_spot"] = np.sqrt((df["ret_1d_spot"] ** 2).rolling(rv_short).sum())
    df["rv_5d_50"] = np.sqrt((df["ret_1d_50"] ** 2).rolling(rv_short).sum())
    df["rv_20d_50_ann"] = (df["ret_1d_50"].rolling(rv_pricing).std() * ann_factor).clip(
        lower=vol_floor
    )

    df["dlog_vol_50"] = np.log(df["rv_20d_50_ann"] / df["rv_20d_50_ann"].shift(h_days))
    df["log_rv_5d_spot"] = np.log(df["rv_5d_spot"].clip(lower=1e-4))
    df["log_rv_5d_50"] = np.log(df["rv_5d_50"].clip(lower=1e-4))
    return df


def validate_market_panel(df: pd.DataFrame, cfg: dict[str, Any]) -> dict[str, Any]:
    """Validate data integrity, warmup length, and absence of missing values."""
    if df.empty:
        raise ValueError("Market panel is empty.")
    if not df["date"].is_monotonic_increasing or df["date"].duplicated().any():
        raise ValueError("Dates must be strictly increasing without duplicates.")

    price_cols = ["nav_spot", "nav_50", "close_50"]
    for col in price_cols:
        if (df[col] <= 0).any() or df[col].isna().any():
            raise ValueError(f"Column {col} contains non-positive or missing values.")

    bt_start = pd.Timestamp(cfg["dates"]["backtest_start"])
    warmup_df = df.loc[df["date"] < bt_start]
    min_warmup = int(cfg["scenarios"]["residual_window"]) + int(
        cfg["horizon"]["forecast_horizon_days"]
    )
    if len(warmup_df) < min_warmup:
        raise ValueError(
            f"Insufficient warmup history before {bt_start.date()}: "
            f"{len(warmup_df)} < {min_warmup}."
        )

    bt_df = df.loc[df["date"] >= bt_start]
    if bt_df.empty:
        raise ValueError(f"No rows found on or after backtest_start={bt_start.date()}.")

    core_cols = [
        "nav_spot",
        "nav_50",
        "close_50",
        "rf",
        "ret_1d_spot",
        "ret_1d_50",
        "ret_5d_spot",
        "ret_5d_50",
        "rv_5d_spot",
        "rv_5d_50",
        "rv_20d_50_ann",
        "dlog_vol_50",
        "log_rv_5d_spot",
        "log_rv_5d_50",
    ]
    na_counts = bt_df[core_cols].isna().sum()
    bad_cols = na_counts[na_counts > 0]
    if not bad_cols.empty:
        raise ValueError(f"Backtest window contains NaNs in columns: {bad_cols.to_dict()}")

    max_gap_days = int(df["date"].diff().dt.days.max())
    corr_1d = float(bt_df["ret_1d_spot"].corr(bt_df["ret_1d_50"]))
    return {
        "total_rows": len(df),
        "start_date": str(df["date"].iloc[0].date()),
        "end_date": str(df["date"].iloc[-1].date()),
        "warmup_rows": len(warmup_df),
        "backtest_rows": len(bt_df),
        "backtest_start": str(bt_df["date"].iloc[0].date()),
        "max_calendar_gap_days": max_gap_days,
        "rf_min": float(bt_df["rf"].min()),
        "rf_max": float(bt_df["rf"].max()),
        "corr_1d_spot_50": corr_1d,
    }


def build_market_panel(cfg: dict[str, Any], force_refresh: bool = False) -> pd.DataFrame:
    """Fetch, align, compute features, validate, and cache the market panel."""
    root = get_project_root()
    raw_dir = root / cfg["paths"]["raw_dir"]
    processed_dir = root / cfg["paths"]["processed_dir"]
    processed_dir.mkdir(parents=True, exist_ok=True)

    nav_spot_df = fetch_etf_cum_nav(
        cfg["assets"]["spot_symbol"], cache_dir=raw_dir, force_refresh=force_refresh
    )
    nav_50_df = fetch_etf_cum_nav(
        cfg["assets"]["hedge_symbol"], cache_dir=raw_dir, force_refresh=force_refresh
    )
    ohlcv_50_df = fetch_etf_ohlcv_sina(
        cfg["assets"]["hedge_sina_symbol"], cache_dir=raw_dir, force_refresh=force_refresh
    )
    rf_df = fetch_risk_free_rate(
        start_date=cfg["dates"]["fetch_start"], cache_dir=raw_dir, force_refresh=force_refresh
    )

    aligned = align_raw_series(
        nav_spot_df=nav_spot_df,
        nav_50_df=nav_50_df,
        ohlcv_50_df=ohlcv_50_df,
        rf_df=rf_df,
        fetch_start=cfg["dates"]["fetch_start"],
    )
    panel = compute_market_features(aligned, cfg)
    validate_market_panel(panel, cfg)

    out_path: Path = processed_dir / "market_panel.parquet"
    panel.to_parquet(out_path, index=False)
    return panel
