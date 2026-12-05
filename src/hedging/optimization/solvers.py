"""Rolling-horizon convex hedging optimizers backed by CVXPY (DPP) and COPT."""

from dataclasses import dataclass
from typing import Any

import cvxpy as cp
import numpy as np


def select_solver(cfg: dict[str, Any] | None = None) -> str:
    """Select COPT if installed, otherwise fall back to CLARABEL."""
    installed = set(cp.installed_solvers())
    preferred = "COPT" if cfg is None else str(cfg["optimization"]["preferred_solver"])
    fallback = "CLARABEL" if cfg is None else str(cfg["optimization"]["fallback_solver"])
    if preferred in installed:
        return preferred
    if fallback in installed:
        return fallback
    return cp.CLARABEL


@dataclass(frozen=True)
class OptimizationResult:
    """Output of a single-step convex hedging solve."""

    x: np.ndarray
    u_plus: np.ndarray
    u_minus: np.ndarray
    status: str
    objective_value: float
    solver_used: str


class ConvexHedgingOptimizer:
    """DPP-compiled CVXPY optimizer for MV, Semi-Variance, and CVaR hedging."""

    VALID_OBJECTIVES = ("mv_qp", "mv_socp", "semivar_qp", "semivar_socp", "cvar_lp")

    def __init__(
        self,
        n_scenarios: int,
        objective: str = "mv_socp",
        cvar_beta: float = 0.95,
        semivariance_target: float = 0.0,
        futures_bounds: tuple[float, float] = (-1.0, 0.0),
        put_bounds: tuple[float, float] = (0.0, 1.0),
        futures_margin_rate: float = 0.12,
        max_margin_usage: float = 0.30,
        dro_rho: float = 0.0,
        return_lambda: float = 0.0,
        n_futures: int = 1,
        solver: str | None = None,
    ) -> None:
        if objective not in self.VALID_OBJECTIVES:
            raise ValueError(f"Unsupported objective: {objective}")
        if n_futures < 1:
            raise ValueError("n_futures must be >= 1")
        self.n_scenarios = int(n_scenarios)
        self.objective = objective
        self.cvar_beta = float(cvar_beta)
        self.semivariance_target = float(semivariance_target)
        self.futures_bounds = futures_bounds
        self.put_bounds = put_bounds
        self.futures_margin_rate = float(futures_margin_rate)
        self.max_margin_usage = float(max_margin_usage)
        self.dro_rho = float(dro_rho)
        self.return_lambda = float(return_lambda)
        self.n_futures = int(n_futures)
        self.n_assets = self.n_futures + 1
        self.solver = select_solver() if solver is None else solver

        self._build_problem()

    def _build_problem(self) -> None:
        s_cnt = self.n_scenarios
        n_fut = self.n_futures
        n_assets = self.n_assets
        self._h_param = cp.Parameter(s_cnt)
        self._sigma_param = cp.Parameter((s_cnt, n_assets))
        self._x_prev_param = cp.Parameter(n_assets)
        self._weighted_cost_param = cp.Parameter(n_assets, nonneg=True)
        self._put_ratio_param = cp.Parameter(nonneg=True)

        self._x = cp.Variable(n_assets)
        self._u_plus = cp.Variable(n_assets, nonneg=True)
        self._u_minus = cp.Variable(n_assets, nonneg=True)
        x_fut_pos = cp.Variable(n_fut, nonneg=True)
        x_fut_neg = cp.Variable(n_fut, nonneg=True)

        w = self._h_param + self._sigma_param @ self._x

        constraints: list[cp.Constraint] = [
            self._x == self._x_prev_param + self._u_plus - self._u_minus,
            self._x[:n_fut] == x_fut_pos - x_fut_neg,
            self._x[-1] >= self.put_bounds[0],
            self._x[-1] <= self.put_bounds[1],
            self.futures_margin_rate * cp.sum(x_fut_pos + x_fut_neg)
            + self._put_ratio_param * self._x[-1]
            <= self.max_margin_usage,
        ]
        for j in range(n_fut):
            constraints.append(self._x[j] >= self.futures_bounds[0])
            constraints.append(self._x[j] <= self.futures_bounds[1])
        if n_fut > 1:
            constraints.append(cp.sum(self._x[:n_fut]) >= self.futures_bounds[0])
            constraints.append(cp.sum(self._x[:n_fut]) <= self.futures_bounds[1])

        if self.objective == "mv_qp":
            w_mean = cp.sum(w) / s_cnt
            risk_expr = cp.sum_squares(w - w_mean) / s_cnt
        elif self.objective == "mv_socp":
            w_mean = cp.sum(w) / s_cnt
            risk_expr = cp.norm2(w - w_mean) / np.sqrt(s_cnt)
        elif self.objective == "semivar_qp":
            d = cp.Variable(s_cnt, nonneg=True)
            constraints.append(d >= self.semivariance_target - w)
            risk_expr = cp.sum_squares(d) / s_cnt
        elif self.objective == "semivar_socp":
            d = cp.Variable(s_cnt, nonneg=True)
            constraints.append(d >= self.semivariance_target - w)
            risk_expr = cp.norm2(d) / np.sqrt(s_cnt)
        else:  # cvar_lp
            eta = cp.Variable()
            z = cp.Variable(s_cnt, nonneg=True)
            constraints.append(z >= -w - eta)
            risk_expr = eta + cp.sum(z) / ((1.0 - self.cvar_beta) * s_cnt)

        tx_cost = self._weighted_cost_param @ (self._u_plus + self._u_minus)
        total_obj = risk_expr + tx_cost
        if self.dro_rho > 0.0:
            total_obj = total_obj + self.dro_rho * cp.norm2(self._x)
        if self.return_lambda > 0.0:
            total_obj = total_obj - self.return_lambda * (cp.sum(w) / s_cnt)

        self.problem = cp.Problem(cp.Minimize(total_obj), constraints)

    def solve(
        self,
        h_t: np.ndarray,
        sigma_mat: np.ndarray,
        x_prev_eff: np.ndarray,
        costs: np.ndarray,
        alpha: float,
        put_price_ratio: float,
    ) -> OptimizationResult:
        """Solve one hedging step using updated CVXPY parameters."""
        self._h_param.value = np.asarray(h_t, dtype=float)
        self._sigma_param.value = np.asarray(sigma_mat, dtype=float)
        self._x_prev_param.value = np.asarray(x_prev_eff, dtype=float)
        self._weighted_cost_param.value = np.maximum(
            float(alpha) * np.asarray(costs, dtype=float), 0.0
        )
        self._put_ratio_param.value = max(float(put_price_ratio), 0.0)

        used_solver = self.solver
        try:
            self.problem.solve(solver=used_solver, warm_start=True)
        except cp.SolverError:
            used_solver = cp.CLARABEL
            self.problem.solve(solver=used_solver)

        if self.problem.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or self._x.value is None:
            used_solver = cp.CLARABEL
            self.problem.solve(solver=used_solver)

        if self.problem.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or self._x.value is None:
            raise RuntimeError(f"Optimization failed with status {self.problem.status}")

        return OptimizationResult(
            x=np.asarray(self._x.value, dtype=float).copy(),
            u_plus=np.maximum(np.asarray(self._u_plus.value, dtype=float), 0.0),
            u_minus=np.maximum(np.asarray(self._u_minus.value, dtype=float), 0.0),
            status=str(self.problem.status),
            objective_value=float(self.problem.value),
            solver_used=used_solver,
        )


def compute_dynamic_beta_delta_hedge(
    ret_spot_win: np.ndarray,
    ret_50_win: np.ndarray,
    futures_bounds: tuple[float, float] = (-1.0, 0.0),
) -> np.ndarray:
    """Compute pure-futures dynamic OLS Beta hedge position [x_fut, 0.0]."""
    rs = np.asarray(ret_spot_win, dtype=float)
    r50 = np.asarray(ret_50_win, dtype=float)
    mask = np.isfinite(rs) & np.isfinite(r50)
    if np.sum(mask) < 20:
        beta = 0.8
    else:
        var_50 = float(np.var(r50[mask]))
        if var_50 <= 1e-12:
            beta = 0.0
        else:
            cov = float(np.cov(rs[mask], r50[mask], ddof=0)[0, 1])
            beta = cov / var_50
    x_fut = float(np.clip(-beta, futures_bounds[0], futures_bounds[1]))
    return np.array([x_fut, 0.0], dtype=float)
