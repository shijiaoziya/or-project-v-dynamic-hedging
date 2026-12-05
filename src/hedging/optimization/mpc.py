"""Multi-step look-ahead Model Predictive Control (MPC) optimizer with rollover state-breaking."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import cvxpy as cp
import numpy as np

from hedging.optimization.solvers import select_solver


@dataclass(frozen=True)
class MPCOptimizationResult:
    """Output of a multi-step MPC hedging solve."""

    x: np.ndarray
    x_trajectory: np.ndarray
    u_plus: np.ndarray
    u_minus: np.ndarray
    v_plus: np.ndarray
    v_minus: np.ndarray
    status: str
    objective_value: float
    solver_used: str


class MultiStepLookaheadOptimizer:
    """DPP-compiled H-step MPC optimizer with strict rollover state-breaking.

    Contract expiry / rollover dates are deterministic exchange calendar metadata
    known at contract listing (no future price leakage). When ``roll_flags[k, j]``
    is True at look-ahead step ``k``, asset ``j`` is force-closed from ``x_{k-1, j}``
    via ``v_k^+ - v_k^- = x_{k-1, j}`` and opened from zero via
    ``x_{k, j} = u_k^+ - u_k^-``, charging double-sided turnover with zero free rollover.
    """

    VALID_OBJECTIVES = ("mv_qp", "mv_socp", "semivar_qp", "semivar_socp", "cvar_lp")

    def __init__(
        self,
        n_scenarios: int,
        horizon: int = 3,
        objective: str = "cvar_lp",
        cvar_beta: float = 0.95,
        semivariance_target: float = 0.0,
        futures_bounds: tuple[float, float] = (-1.0, 0.0),
        put_bounds: tuple[float, float] = (0.0, 1.0),
        futures_margin_rate: float = 0.12,
        max_margin_usage: float = 0.30,
        dro_rho: float = 0.0,
        return_lambda: float = 0.0,
        solver: str | None = None,
    ) -> None:
        if objective not in self.VALID_OBJECTIVES:
            raise ValueError(f"Unsupported objective: {objective}")
        if horizon < 1:
            raise ValueError("MPC horizon must be >= 1")
        self.n_scenarios = int(n_scenarios)
        self.horizon = int(horizon)
        self.objective = objective
        self.cvar_beta = float(cvar_beta)
        self.semivariance_target = float(semivariance_target)
        self.futures_bounds = futures_bounds
        self.put_bounds = put_bounds
        self.futures_margin_rate = float(futures_margin_rate)
        self.max_margin_usage = float(max_margin_usage)
        self.dro_rho = float(dro_rho)
        self.return_lambda = float(return_lambda)
        self.solver = select_solver() if solver is None else solver

        self._h_param = cp.Parameter(self.n_scenarios)
        self._sigma_param = cp.Parameter((self.n_scenarios, 2))
        self._x_prev_param = cp.Parameter(2)
        self._weighted_cost_param = cp.Parameter(2, nonneg=True)
        self._put_ratio_param = cp.Parameter(nonneg=True)

        self._problem_cache: dict[
            tuple[tuple[bool, bool], ...], tuple[cp.Problem, dict[str, Any]]
        ] = {}

    def _normalize_roll_pattern(
        self, roll_flags: np.ndarray | list[Any] | None
    ) -> tuple[tuple[bool, bool], ...]:
        if roll_flags is None:
            return tuple((False, False) for _ in range(self.horizon))
        arr = np.asarray(roll_flags, dtype=bool)
        if arr.ndim == 1:
            if arr.shape[0] != self.horizon:
                raise ValueError(f"Expected 1D roll_flags of length {self.horizon}, got {arr.shape}")
            return tuple((bool(arr[k]), bool(arr[k])) for k in range(self.horizon))
        if arr.shape != (self.horizon, 2):
            raise ValueError(f"Expected roll_flags shape ({self.horizon}, 2), got {arr.shape}")
        return tuple((bool(arr[k, 0]), bool(arr[k, 1])) for k in range(self.horizon))

    def _get_or_build_problem(
        self, roll_pattern: tuple[tuple[bool, bool], ...]
    ) -> tuple[cp.Problem, dict[str, Any]]:
        if roll_pattern in self._problem_cache:
            return self._problem_cache[roll_pattern]

        s_cnt = self.n_scenarios
        h_steps = self.horizon
        inv_h = 1.0 / float(h_steps)

        x_list: list[cp.Variable] = []
        u_plus_list: list[cp.Variable] = []
        u_minus_list: list[cp.Variable] = []
        v_plus_list: list[cp.Variable] = []
        v_minus_list: list[cp.Variable] = []
        constraints: list[cp.Constraint] = []
        total_obj_terms: list[cp.Expression] = []

        for k in range(h_steps):
            x_k = cp.Variable(2)
            u_plus_k = cp.Variable(2, nonneg=True)
            u_minus_k = cp.Variable(2, nonneg=True)
            v_plus_k = cp.Variable(2, nonneg=True)
            v_minus_k = cp.Variable(2, nonneg=True)
            x_fut_pos_k = cp.Variable(nonneg=True)
            x_fut_neg_k = cp.Variable(nonneg=True)

            prev_x = self._x_prev_param if k == 0 else x_list[k - 1]
            for j in range(2):
                if roll_pattern[k][j]:
                    # Strict rollover state-breaking: force-close prev_x[j] and open x_k[j] from 0.
                    constraints.append(v_plus_k[j] - v_minus_k[j] == prev_x[j])
                    constraints.append(x_k[j] == u_plus_k[j] - u_minus_k[j])
                else:
                    constraints.append(v_plus_k[j] == 0.0)
                    constraints.append(v_minus_k[j] == 0.0)
                    constraints.append(x_k[j] - prev_x[j] == u_plus_k[j] - u_minus_k[j])

            constraints.extend(
                [
                    x_k[0] == x_fut_pos_k - x_fut_neg_k,
                    x_k[0] >= self.futures_bounds[0],
                    x_k[0] <= self.futures_bounds[1],
                    x_k[1] >= self.put_bounds[0],
                    x_k[1] <= self.put_bounds[1],
                    self.futures_margin_rate * (x_fut_pos_k + x_fut_neg_k)
                    + self._put_ratio_param * x_k[1]
                    <= self.max_margin_usage,
                ]
            )

            w_k = self._h_param + self._sigma_param @ x_k
            if self.objective == "mv_qp":
                w_mean = cp.sum(w_k) / s_cnt
                risk_k = cp.sum_squares(w_k - w_mean) / s_cnt
            elif self.objective == "mv_socp":
                w_mean = cp.sum(w_k) / s_cnt
                risk_k = cp.norm2(w_k - w_mean) / np.sqrt(s_cnt)
            elif self.objective == "semivar_qp":
                d_k = cp.Variable(s_cnt, nonneg=True)
                constraints.append(d_k >= self.semivariance_target - w_k)
                risk_k = cp.sum_squares(d_k) / s_cnt
            elif self.objective == "semivar_socp":
                d_k = cp.Variable(s_cnt, nonneg=True)
                constraints.append(d_k >= self.semivariance_target - w_k)
                risk_k = cp.norm2(d_k) / np.sqrt(s_cnt)
            else:  # cvar_lp
                eta_k = cp.Variable()
                z_k = cp.Variable(s_cnt, nonneg=True)
                constraints.append(z_k >= -w_k - eta_k)
                risk_k = eta_k + cp.sum(z_k) / ((1.0 - self.cvar_beta) * s_cnt)

            tx_cost_k = self._weighted_cost_param @ (u_plus_k + u_minus_k + v_plus_k + v_minus_k)
            step_obj = inv_h * risk_k + tx_cost_k
            if self.dro_rho > 0.0:
                step_obj = step_obj + inv_h * self.dro_rho * cp.norm2(x_k)
            if self.return_lambda > 0.0:
                step_obj = step_obj - inv_h * self.return_lambda * (cp.sum(w_k) / s_cnt)
            total_obj_terms.append(step_obj)

            x_list.append(x_k)
            u_plus_list.append(u_plus_k)
            u_minus_list.append(u_minus_k)
            v_plus_list.append(v_plus_k)
            v_minus_list.append(v_minus_k)

        problem = cp.Problem(cp.Minimize(cp.sum(total_obj_terms)), constraints)
        handles = {
            "x": x_list,
            "u_plus": u_plus_list,
            "u_minus": u_minus_list,
            "v_plus": v_plus_list,
            "v_minus": v_minus_list,
        }
        self._problem_cache[roll_pattern] = (problem, handles)
        return problem, handles

    def solve(
        self,
        h_t: np.ndarray,
        sigma_mat: np.ndarray,
        x_prev_eff: np.ndarray,
        costs: np.ndarray,
        alpha: float,
        put_price_ratio: float,
        roll_flags: np.ndarray | list[Any] | None = None,
    ) -> MPCOptimizationResult:
        """Solve one H-step MPC hedging problem using DPP parameters."""
        roll_pattern = self._normalize_roll_pattern(roll_flags)
        problem, handles = self._get_or_build_problem(roll_pattern)

        self._h_param.value = np.asarray(h_t, dtype=float)
        self._sigma_param.value = np.asarray(sigma_mat, dtype=float)
        self._x_prev_param.value = np.asarray(x_prev_eff, dtype=float)
        self._weighted_cost_param.value = np.maximum(
            float(alpha) * np.asarray(costs, dtype=float), 0.0
        )
        self._put_ratio_param.value = max(float(put_price_ratio), 0.0)

        used_solver = self.solver
        try:
            problem.solve(solver=used_solver, warm_start=True)
        except cp.SolverError:
            used_solver = cp.CLARABEL
            problem.solve(solver=used_solver)

        if problem.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or handles["x"][0].value is None:
            used_solver = cp.CLARABEL
            problem.solve(solver=used_solver)

        if problem.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or handles["x"][0].value is None:
            raise RuntimeError(f"MPC optimization failed with status {problem.status}")

        x_traj = np.vstack([np.asarray(v.value, dtype=float) for v in handles["x"]])
        return MPCOptimizationResult(
            x=x_traj[0].copy(),
            x_trajectory=x_traj,
            u_plus=np.maximum(np.asarray(handles["u_plus"][0].value, dtype=float), 0.0),
            u_minus=np.maximum(np.asarray(handles["u_minus"][0].value, dtype=float), 0.0),
            v_plus=np.maximum(np.asarray(handles["v_plus"][0].value, dtype=float), 0.0),
            v_minus=np.maximum(np.asarray(handles["v_minus"][0].value, dtype=float), 0.0),
            status=str(problem.status),
            objective_value=float(problem.value),
            solver_used=used_solver,
        )
