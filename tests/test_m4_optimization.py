"""Unit and cross-validation tests for Milestone 4 (COPT convex optimizers)."""

import cvxpy as cp
import numpy as np
import pytest
from skfolio import RiskMeasure
from skfolio.optimization import MeanRisk

from hedging.optimization import (
    ConvexHedgingOptimizer,
    compute_dynamic_beta_delta_hedge,
    select_solver,
)


@pytest.mark.parametrize(
    "objective",
    ["mv_qp", "mv_socp", "semivar_qp", "semivar_socp", "cvar_lp"],
)
def test_all_objectives_dpp_and_copt_optimal(objective: str) -> None:
    """All 5 convex objectives must be DPP-compliant and solve cleanly."""
    rng = np.random.default_rng(123)
    s_cnt = 100
    r_50 = rng.normal(0.0, 0.025, size=s_cnt)
    h_t = 0.8 * r_50 + rng.normal(0.0, 0.008, size=s_cnt)
    put_payoff = np.maximum(-r_50, 0.0) - 0.01
    sigma_mat = np.column_stack([r_50, put_payoff])

    opt = ConvexHedgingOptimizer(n_scenarios=s_cnt, objective=objective)
    assert opt.problem.is_dpp()
    res = opt.solve(
        h_t=h_t,
        sigma_mat=sigma_mat,
        x_prev_eff=np.zeros(2),
        costs=np.array([1.15e-4, 1.2e-4]),
        alpha=1.0,
        put_price_ratio=0.015,
    )
    assert res.status in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE)
    assert -1.0 - 1e-6 <= res.x[0] <= 1e-6
    assert -1e-6 <= res.x[1] <= 1.0 + 1e-6
    assert 0.12 * abs(res.x[0]) + 0.015 * res.x[1] <= 0.30 + 1e-6


@pytest.mark.parametrize(
    ("our_obj", "sk_measure"),
    [
        ("mv_socp", RiskMeasure.STANDARD_DEVIATION),
        ("semivar_socp", RiskMeasure.SEMI_DEVIATION),
        ("cvar_lp", RiskMeasure.CVAR),
    ],
)
def test_cross_validate_against_skfolio(our_obj: str, sk_measure: RiskMeasure) -> None:
    """Cross-validate zero-cost hedged portfolio solution against skfolio MeanRisk."""
    rng = np.random.default_rng(7)
    s_cnt = 120
    r_50 = rng.normal(-0.002, 0.03, size=s_cnt)
    h_t = 0.8 * r_50 + rng.normal(0.0, 0.007, size=s_cnt)
    put_payoff = np.maximum(-r_50, 0.0) - 0.012
    sigma_mat = np.column_stack([r_50, put_payoff])

    # Solve with our optimizer (spot fixed at 1.0 -> embed spot return as asset 0 with w[0]==1).
    opt = ConvexHedgingOptimizer(
        n_scenarios=s_cnt,
        objective=our_obj,
        cvar_beta=0.95,
        semivariance_target=0.0,
        futures_bounds=(-1.0, 0.0),
        put_bounds=(0.0, 1.0),
        max_margin_usage=10.0,
    )
    our_res = opt.solve(
        h_t=h_t,
        sigma_mat=sigma_mat,
        x_prev_eff=np.zeros(2),
        costs=np.zeros(2),
        alpha=0.0,
        put_price_ratio=0.012,
    )

    x_mat = np.column_stack([h_t, sigma_mat])
    sk_model = MeanRisk(
        risk_measure=sk_measure,
        cvar_beta=0.95,
        min_acceptable_return=0.0,
        budget=None,
        min_weights=[1.0, -1.0, 0.0],
        max_weights=[1.0, 0.0, 1.0],
        solver=select_solver(),
    )
    sk_model.fit(x_mat)
    sk_x = sk_model.weights_[1:]

    np.testing.assert_allclose(our_res.x, sk_x, atol=1e-4)


def test_alpha_reduces_turnover_and_cvar_activates_puts() -> None:
    """Higher alpha reduces turnover; crash tail activates larger Put weight under CVaR."""
    rng = np.random.default_rng(99)
    s_cnt = 200
    r_50 = rng.normal(0.0, 0.02, size=s_cnt)
    r_50[:15] = -0.08  # asymmetric left crash tail
    r_50[15:35] = 0.08  # upside rally tail (MV penalizes upside asymmetry; SemiVar/CVaR do not)
    h_t = 0.8 * r_50 + rng.normal(0.0, 0.004, size=s_cnt)
    h_t[:15] -= 0.04  # nonlinear downside jump beyond linear futures beta
    put_payoff = 2.0 * np.maximum(-r_50 - 0.03, 0.0) - 0.005
    sigma_mat = np.column_stack([r_50, put_payoff])
    costs = np.array([1.15e-4, 1.5e-4])

    mv_opt = ConvexHedgingOptimizer(n_scenarios=s_cnt, objective="mv_qp")
    cvar_opt = ConvexHedgingOptimizer(n_scenarios=s_cnt, objective="cvar_lp", cvar_beta=0.95)
    semi_opt = ConvexHedgingOptimizer(n_scenarios=s_cnt, objective="semivar_qp")

    res_mv = mv_opt.solve(h_t, sigma_mat, np.zeros(2), costs, alpha=0.0, put_price_ratio=0.01)
    res_semi = semi_opt.solve(h_t, sigma_mat, np.zeros(2), costs, alpha=0.0, put_price_ratio=0.01)
    res_cvar = cvar_opt.solve(h_t, sigma_mat, np.zeros(2), costs, alpha=0.0, put_price_ratio=0.01)

    assert res_cvar.x[1] > res_mv.x[1]
    assert res_semi.x[1] > res_mv.x[1]

    # Turnover monotonicity with alpha
    x_prev = np.array([-0.5, 0.2])
    r_low = cvar_opt.solve(h_t, sigma_mat, x_prev, costs, alpha=0.0, put_price_ratio=0.01)
    r_high = cvar_opt.solve(h_t, sigma_mat, x_prev, costs, alpha=50.0, put_price_ratio=0.01)
    to_low = float(np.sum(np.abs(r_low.x - x_prev)))
    to_high = float(np.sum(np.abs(r_high.x - x_prev)))
    assert to_high <= to_low + 1e-6


def test_beta_delta_hedge_bounds() -> None:
    """Verify dynamic OLS beta-delta hedge stays within bounds."""
    r50 = np.linspace(-0.03, 0.03, 60)
    r_spot = 0.85 * r50
    x = compute_dynamic_beta_delta_hedge(r_spot, r50, futures_bounds=(-1.0, 0.0))
    assert np.isclose(x[0], -0.85, atol=1e-6)
    assert x[1] == 0.0
