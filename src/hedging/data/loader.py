"""Market data loaders backed by AkShare with local Parquet caching."""

from pathlib import Path

import akshare as ak
import pandas as pd

from hedging.config import get_project_root


def _resolve_cache_dir(cache_dir: Path | None) -> Path:
    path = get_project_root() / "data" / "raw" if cache_dir is None else Path(cache_dir)
    path.mkdir(parents=True, exist_ok=True)
    return path


def fetch_etf_cum_nav(
    symbol: str,
    cache_dir: Path | None = None,
    force_refresh: bool = False,
) -> pd.DataFrame:
    """Fetch dividend-reinvested cumulative NAV for an A-share ETF."""
    cache_path = _resolve_cache_dir(cache_dir) / f"nav_{symbol}.parquet"
    if cache_path.exists() and not force_refresh:
        df = pd.read_parquet(cache_path)
        df["date"] = pd.to_datetime(df["date"])
        return df

    raw = ak.fund_open_fund_info_em(symbol=symbol, indicator="累计净值走势")
    df = pd.DataFrame(
        {
            "date": pd.to_datetime(raw["净值日期"]),
            "nav": pd.to_numeric(raw["累计净值"], errors="coerce"),
        }
    )
    df = df.dropna(subset=["date", "nav"]).drop_duplicates(subset=["date"]).sort_values("date")
    df = df.reset_index(drop=True)
    df.to_parquet(cache_path, index=False)
    return df


def fetch_etf_ohlcv_sina(
    sina_symbol: str,
    cache_dir: Path | None = None,
    force_refresh: bool = False,
) -> pd.DataFrame:
    """Fetch daily ETF price and volume series from Sina via AkShare."""
    cache_path = _resolve_cache_dir(cache_dir) / f"ohlcv_{sina_symbol}.parquet"
    if cache_path.exists() and not force_refresh:
        df = pd.read_parquet(cache_path)
        df["date"] = pd.to_datetime(df["date"])
        return df

    raw = ak.fund_etf_hist_sina(symbol=sina_symbol)
    df = pd.DataFrame(
        {
            "date": pd.to_datetime(raw["date"]),
            "close": pd.to_numeric(raw["close"], errors="coerce"),
            "volume": pd.to_numeric(raw["volume"], errors="coerce"),
        }
    )
    df = df.dropna(subset=["date", "close"]).drop_duplicates(subset=["date"]).sort_values("date")
    df = df.reset_index(drop=True)
    df.to_parquet(cache_path, index=False)
    return df


def fetch_risk_free_rate(
    start_date: str = "2012-01-01",
    cache_dir: Path | None = None,
    force_refresh: bool = False,
) -> pd.DataFrame:
    """Fetch annualized risk-free rate (1Y SHIBOR primary, 2Y ChinaBond fallback)."""
    cache_path = _resolve_cache_dir(cache_dir) / "risk_free_rate.parquet"
    if cache_path.exists() and not force_refresh:
        df = pd.read_parquet(cache_path)
        df["date"] = pd.to_datetime(df["date"])
        return df

    shibor_raw = ak.interest_rate_interbank_em(
        market="上海银行同业拆借市场",
        symbol="Shibor人民币",
        indicator="1年",
    )
    shibor_df = pd.DataFrame(
        {
            "date": pd.to_datetime(shibor_raw["报告日"]),
            "shibor_1y": pd.to_numeric(shibor_raw["利率"], errors="coerce") / 100.0,
        }
    ).dropna(subset=["date"])

    bond_start = pd.Timestamp(start_date).strftime("%Y%m%d")
    bond_raw = ak.bond_zh_us_yield_em(start_date=bond_start)
    bond_df = pd.DataFrame(
        {
            "date": pd.to_datetime(bond_raw["日期"]),
            "bond_2y": pd.to_numeric(bond_raw["中国国债收益率2年"], errors="coerce") / 100.0,
        }
    ).dropna(subset=["date"])

    merged = pd.merge(shibor_df, bond_df, on="date", how="outer").sort_values("date")
    merged["rf"] = merged["shibor_1y"].combine_first(merged["bond_2y"])
    merged = merged[["date", "rf", "shibor_1y", "bond_2y"]].dropna(subset=["rf"])
    merged = merged.drop_duplicates(subset=["date"]).reset_index(drop=True)
    merged.to_parquet(cache_path, index=False)
    return merged
