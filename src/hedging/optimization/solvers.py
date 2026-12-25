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


def apply_asymmetric_hysteresis(
    x_raw: np.ndarray,
    x_prev_eff: np.ndarray,
    theta_enter: float = 0.15,
    delta_inc: float = 0.03,
    delta_dec: float = 0.20,
    theta_exit: float = 0.03,
) -> np.ndarray:
    """Apply asymmetric deadzone hysteresis to raw target weights [x_fut, x_put]."""
    x_out = np.asarray(x_prev_eff, dtype=float).copy()
    x_raw_arr = np.asarray(x_raw, dtype=float)
    for j in range(len(x_out)):
        mag_raw = abs(float(x_raw_arr[j]))
        mag_prev = abs(float(x_out[j]))
        if mag_prev < 1e-6:
            x_out[j] = float(x_raw_arr[j]) if mag_raw >= theta_enter else 0.0
        elif mag_raw >= mag_prev:
            if (mag_raw - mag_prev) >= delta_inc:
                x_out[j] = float(x_raw_arr[j])
        else:
            if mag_raw <= theta_exit:
                x_out[j] = 0.0
            elif (mag_prev - mag_raw) >= delta_dec:
                x_out[j] = float(x_raw_arr[j])
    return x_out


class LookAheadHedgingOptimizer:
    """2-Period (10-day) deterministic-recourse look-ahead CVaR+DRO optimizer."""

    def __init__(
        self,
        n_scenarios: int,
        cvar_beta: float = 0.95,
        futures_bounds: tuple[float, float] = (-1.0, 0.0),
        put_bounds: tuple[float, float] = (0.0, 1.0),
        futures_margin_rate: float = 0.12,
        max_margin_usage: float = 0.30,
        dro_rho: float = 0.05,
        w_10d: float = 0.75,
        beta_cost2: float = 0.80,
        beta_roll: float = 1.00,
        solver: str = "CLARABEL",
    ) -> None:
        self.n_scenarios = int(n_scenarios)
        self.cvar_beta = float(cvar_beta)
        self.futures_bounds = futures_bounds
        self.put_bounds = put_bounds
        self.futures_margin_rate = float(futures_margin_rate)
        self.max_margin_usage = float(max_margin_usage)
        self.dro_rho = float(dro_rho)
        self.w_10d = float(w_10d)
        self.beta_cost2 = float(beta_cost2)
        self.beta_roll = float(beta_roll)
        self.solver = solver

    def solve(
        self,
        h1: np.ndarray,
        sig1: np.ndarray,
        h2: np.ndarray,
        sig2: np.ndarray,
        x_prev_eff: np.ndarray,
        costs: np.ndarray,
        alpha: float,
        roll_flags_soon: np.ndarray,
        put_price_ratio: float,
        fixed_x1: np.ndarray | None = None,
    ) -> OptimizationResult:
        """Solve one 2-period look-ahead hedging step."""
        s_cnt = len(h1)
        n_assets = 2
        w_c = np.maximum(float(alpha) * np.asarray(costs, dtype=float), 0.0)
        r_fut = bool(roll_flags_soon[0] > 0.5)
        r_put = bool(roll_flags_soon[1] > 0.5)
        p_ratio = max(float(put_price_ratio), 0.0)

        x1 = cp.Variable(n_assets)
        x2 = cp.Variable(n_assets)
        u1_plus = cp.Variable(n_assets, nonneg=True)
        u1_minus = cp.Variable(n_assets, nonneg=True)
        u2_plus = cp.Variable(n_assets, nonneg=True)
        u2_minus = cp.Variable(n_assets, nonneg=True)
        x1_fp = cp.Variable(nonneg=True)
        x1_fn = cp.Variable(nonneg=True)
        x2_fp = cp.Variable(nonneg=True)
        x2_fn = cp.Variable(nonneg=True)

        w1 = np.asarray(h1, dtype=float) + np.asarray(sig1, dtype=float) @ x1
        w2 = np.asarray(h2, dtype=float) + np.asarray(sig2, dtype=float) @ x2
        w10 = w1 + w2
        x1_after_roll = cp.hstack([0.0 if r_fut else x1[0], 0.0 if r_put else x1[1]])

        constraints: list[cp.Constraint] = [
            x1 == np.asarray(x_prev_eff, dtype=float) + u1_plus - u1_minus,
            x1[0] == x1_fp - x1_fn,
            x1[0] >= self.futures_bounds[0],
            x1[0] <= self.futures_bounds[1],
            x1[1] >= self.put_bounds[0],
            x1[1] <= self.put_bounds[1],
            self.futures_margin_rate * (x1_fp + x1_fn) + p_ratio * x1[1]
            <= self.max_margin_usage,
            x2 == x1_after_roll + u2_plus - u2_minus,
            x2[0] == x2_fp - x2_fn,
            x2[0] >= self.futures_bounds[0],
            x2[0] <= self.futures_bounds[1],
            x2[1] >= self.put_bounds[0],
            x2[1] <= self.put_bounds[1],
            self.futures_margin_rate * (x2_fp + x2_fn) + p_ratio * x2[1]
            <= self.max_margin_usage,
        ]
        if fixed_x1 is not None:
            constraints.append(x1 == np.asarray(fixed_x1, dtype=float))

        eta1 = cp.Variable()
        z1 = cp.Variable(s_cnt, nonneg=True)
        constraints.append(z1 >= -w1 - eta1)
        cvar1 = eta1 + cp.sum(z1) / ((1.0 - self.cvar_beta) * s_cnt)

        eta10 = cp.Variable()
        z10 = cp.Variable(s_cnt, nonneg=True)
        constraints.append(z10 >= -w10 - eta10)
        cvar10 = eta10 + cp.sum(z10) / ((1.0 - self.cvar_beta) * s_cnt)

        risk_expr = (1.0 - self.w_10d) * cvar1 + self.w_10d * cvar10
        tx1 = w_c @ (u1_plus + u1_minus)
        tx2 = self.beta_cost2 * (w_c @ (u2_plus + u2_minus))
        roll_terms = []
        if r_fut:
            roll_terms.append(w_c[0] * (x1_fp + x1_fn))
        if r_put:
            roll_terms.append(w_c[1] * x1[1])
        roll_liq = self.beta_roll * cp.sum(roll_terms) if roll_terms else 0.0
        dro_expr = self.dro_rho * (cp.norm2(x1) + self.beta_cost2 * cp.norm2(x2))

        prob = cp.Problem(
            cp.Minimize(risk_expr + tx1 + tx2 + roll_liq + dro_expr), constraints
        )
        used_solver = self.solver
        try:
            prob.solve(solver=used_solver)
        except cp.SolverError:
            used_solver = cp.CLARABEL
            prob.solve(solver=used_solver)

        if prob.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or x1.value is None:
            used_solver = cp.CLARABEL
            prob.solve(solver=used_solver)

        if prob.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or x1.value is None:
            raise RuntimeError(f"Look-ahead solve failed with status {prob.status}")

        return OptimizationResult(
            x=np.asarray(x1.value, dtype=float).copy(),
            u_plus=np.maximum(np.asarray(u1_plus.value, dtype=float), 0.0),
            u_minus=np.maximum(np.asarray(u1_minus.value, dtype=float), 0.0),
            status=str(prob.status),
            objective_value=float(prob.value),
            solver_used=str(used_solver),
        )
