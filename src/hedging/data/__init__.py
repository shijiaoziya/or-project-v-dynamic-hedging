"""Market data acquisition and preprocessing."""

from hedging.data.loader import fetch_etf_cum_nav, fetch_etf_ohlcv_sina, fetch_risk_free_rate
from hedging.data.processor import (
    align_raw_series,
    build_market_panel,
    compute_market_features,
    validate_market_panel,
)

__all__ = [
    "align_raw_series",
    "build_market_panel",
    "compute_market_features",
    "fetch_etf_cum_nav",
    "fetch_etf_ohlcv_sina",
    "fetch_risk_free_rate",
    "validate_market_panel",
]
