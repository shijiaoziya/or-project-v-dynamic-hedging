"""Time-series forecasting and scenario generation."""

from hedging.forecasting.scenarios import generate_paired_fhs_scenarios, generate_saa_scenarios
from hedging.forecasting.volatility import (
    ewma_vol_5d_series,
    forecast_chronos_bolt_5d_vol,
    forecast_gjr_garch_5d_vol,
)

__all__ = [
    "ewma_vol_5d_series",
    "forecast_chronos_bolt_5d_vol",
    "forecast_gjr_garch_5d_vol",
    "generate_paired_fhs_scenarios",
    "generate_saa_scenarios",
]
