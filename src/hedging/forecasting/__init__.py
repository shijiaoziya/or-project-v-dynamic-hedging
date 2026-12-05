"""Time-series forecasting and scenario generation."""

from hedging.forecasting.evaluation import (
    EvaluationTargets,
    build_forward_targets,
    christoffersen_independence_test,
    compute_empirical_crps,
    compute_qlike,
    compute_var_cvar_calibration,
    diebold_mariano_hac,
    evaluate_all_models,
    kupiec_pof_test,
)
from hedging.forecasting.scenarios import generate_paired_fhs_scenarios, generate_saa_scenarios
from hedging.forecasting.volatility import (
    ewma_vol_5d_series,
    forecast_chronos_bolt_5d_vol,
    forecast_gjr_garch_5d_vol,
)

__all__ = [
    "EvaluationTargets",
    "build_forward_targets",
    "christoffersen_independence_test",
    "compute_empirical_crps",
    "compute_qlike",
    "compute_var_cvar_calibration",
    "diebold_mariano_hac",
    "evaluate_all_models",
    "ewma_vol_5d_series",
    "forecast_chronos_bolt_5d_vol",
    "forecast_gjr_garch_5d_vol",
    "generate_paired_fhs_scenarios",
    "generate_saa_scenarios",
    "kupiec_pof_test",
]
