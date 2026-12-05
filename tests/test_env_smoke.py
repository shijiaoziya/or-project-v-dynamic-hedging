"""Environment and CVXPY convex QP hedging smoke tests."""

import importlib

import cvxpy as cp
import numpy as np
import pytest


def test_core_imports() -> None:
    """Verify that core project and scientific packages can be imported."""
    modules = [
        "hedging",
        "numpy",
        "pandas",
        "scipy",
        "cvxpy",
        "statsmodels",
        "arch",
        "sklearn",
        "akshare",
        "pyarrow",
        "quantstats",
        "matplotlib",
        "seaborn",
    ]
    for mod in modules:
        assert importlib.import_module(mod) is not None


def test_cvxpy_qp_hedging_smoke() -> None:
    """Verify 1D minimum-variance + L1 transaction cost QP against analytical solution.

    Problem: min_x 0.5 * (x - 1)^2 + c * |x - x_0| with x_0 = 0, c = 0.2.
    Using state transition x = x_0 + u_plus - u_minus (u_plus, u_minus >= 0),
    the analytical optimum is x* = 1 - c = 0.8.
    """
    x_prev = 0.0
    cost = 0.2

    u_plus = cp.Variable(nonneg=True)
    u_minus = cp.Variable(nonneg=True)
    x = x_prev + u_plus - u_minus

    objective = cp.Minimize(0.5 * cp.square(x - 1.0) + cost * (u_plus + u_minus))
    prob = cp.Problem(objective)
    prob.solve(solver=cp.CLARABEL)

    assert prob.status in ("optimal", "optimal_inaccurate")
    assert np.isclose(x.value, 0.8, atol=1e-5)


def test_cvxpy_copt_solver_smoke() -> None:
    """Verify CVXPY can solve the 1D QP hedging problem via COPT when installed."""
    if cp.COPT not in cp.installed_solvers():
        pytest.skip("coptpy not installed")

    x_prev = 0.0
    cost = 0.2

    u_plus = cp.Variable(nonneg=True)
    u_minus = cp.Variable(nonneg=True)
    x = x_prev + u_plus - u_minus

    objective = cp.Minimize(0.5 * cp.square(x - 1.0) + cost * (u_plus + u_minus))
    prob = cp.Problem(objective)
    prob.solve(solver=cp.COPT)

    assert prob.status in ("optimal", "optimal_inaccurate")
    assert np.isclose(x.value, 0.8, atol=1e-5)
