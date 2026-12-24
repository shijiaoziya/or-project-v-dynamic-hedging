"""Birge-Louveaux stochastic value metrics (WS, RP, EEV, VSS, EVPI) and EV backtest."""

from __future__ import annotations

import itertools
from typing import Any

import numpy as np
import pandas as pd

from hedging.backtest.engine import compute_contract_scenario_iv, run_backtest
from hedging.optimization.solvers import ConvexHedgingOptimizer
from hedging.pricing.black_scholes import map_scenarios_to_payoffs


def evaluate_cvar(losses: np.ndarray, cvar_beta: float = 0.95) -> float:
    """Compute exact finite-sample Rockafellar-Uryasev CVaR at level cvar_beta."""
    arr = np.asarray(losses, dtype=float)
    n_scen = len(arr)
    if n_scen == 0:
        raise ValueError("losses must be non-empty.")
    tail_mass = (1.0 - float(cvar_beta)) * float(n_scen)
    if tail_mass <= 0.0:
        return float(np.max(arr))
    if tail_mass >= float(n_scen):
        return float(np.mean(arr))

    losses_desc = np.sort(arr)[::-1]
    k_int = int(np.floor(tail_mass))
    frac = tail_mass - float(k_int)
    if abs(frac) < 1e-11:
        return float(np.mean(losses_desc[:k_int]))
    if abs(1.0 - frac) < 1e-11:
        return float(np.mean(losses_desc[: k_int + 1]))
    total = float(np.sum(losses_desc[:k_int])) + frac * float(losses_desc[k_int])
    return total / tail_mass


def evaluate_hedging_objective(
    x: np.ndarray,
    h_t: np.ndarray,
    sigma_mat: np.ndarray,
    x_prev_eff: np.ndarray,
    costs: np.ndarray,
    alpha: float,
    dro_rho: float = 0.0,
    cvar_beta: float = 0.95,
) -> float:
    """Evaluate exact S-scenario CVaR + turnover cost + Wasserstein DRO penalty."""
    x_arr = np.asarray(x, dtype=float)
    losses = -(np.asarray(h_t, dtype=float) + np.asarray(sigma_mat, dtype=float) @ x_arr)
    cvar_val = evaluate_cvar(losses, cvar_beta=cvar_beta)
    tx_val = float(alpha) * float(np.dot(np.asarray(costs, dtype=float), np.abs(x_arr - x_prev_eff)))
    dro_val = float(dro_rho) * float(np.linalg.norm(x_arr, ord=2))
    return cvar_val + tx_val + dro_val


def _feasible_vertices(
    x_prev_eff: np.ndarray,
    put_price_ratio: float,
    futures_bounds: tuple[float, float],
    put_bounds: tuple[float, float],
    futures_margin_rate: float,
    max_margin_usage: float,
) -> np.ndarray:
    """Enumerate all feasible vertices of X_t subdivided by x_prev_eff kinks."""
    l1, u1 = float(futures_bounds[0]), float(futures_bounds[1])
    l2, u2 = float(put_bounds[0]), float(put_bounds[1])
    p1, p2 = float(x_prev_eff[0]), float(x_prev_eff[1])
    m1 = float(futures_margin_rate)
    m2 = max(float(put_price_ratio), 0.0)
    cap = float(max_margin_usage)

    x1_cands = [l1, u1]
    if l1 + 1e-12 < p1 < u1 - 1e-12:
        x1_cands.append(p1)
    x2_cands = [l2, u2]
    if l2 + 1e-12 < p2 < u2 - 1e-12:
        x2_cands.append(p2)

    pts: list[tuple[float, float]] = []
    for x1 in x1_cands:
        for x2 in x2_cands:
            pts.append((x1, x2))

    # Intersections with margin line: -m1 * x1 + m2 * x2 = cap (since x1 <= 0)
    if m2 > 1e-12:
        for x1 in x1_cands:
            pts.append((x1, (cap + m1 * x1) / m2))
    if m1 > 1e-12:
        for x2 in x2_cands:
            pts.append(((m2 * x2 - cap) / m1, x2))

    tol = 1e-11
    valid: list[tuple[float, float]] = []
    for x1, x2 in pts:
        if (
            l1 - tol <= x1 <= u1 + tol
            and l2 - tol <= x2 <= u2 + tol
            and (-m1 * x1 + m2 * x2) <= cap + tol
        ):
            x1_c = float(np.clip(x1, l1, u1))
            x2_c = float(np.clip(x2, l2, u2))
            valid.append((x1_c, x2_c))

    if not valid:
        return np.array([[0.0, 0.0]], dtype=float)
    arr = np.unique(np.round(np.asarray(valid, dtype=float), 14), axis=0)
    return arr


def _solve_1d_segment_dro(
    gamma: np.ndarray,
    d_perp: float,
    t_a: float,
    t_b: float,
    dro_rho: float,
) -> np.ndarray:
    """Minimize gamma * t + dro_rho * sqrt(t^2 + d_perp^2) over t in [t_a, t_b] vectorized."""
    if d_perp <= 1e-14 or dro_rho <= 0.0:
        # Linear on [t_a, t_b] when d_perp == 0 and t does not cross 0
        return np.where(gamma >= 0.0, t_a, t_b)

    rho_sq = dro_rho * dro_rho
    interior_mask = np.abs(gamma) < dro_rho - 1e-14
    t_star = np.where(gamma >= 0.0, t_a, t_b)
    if np.any(interior_mask):
        g_in = gamma[interior_mask]
        t_in = -g_in * d_perp / np.sqrt(np.maximum(rho_sq - g_in * g_in, 1e-24))
        t_star[interior_mask] = np.clip(t_in, t_a, t_b)
    return t_star


def solve_ws_scenarios_fast(
    h_t: np.ndarray,
    sigma_mat: np.ndarray,
    x_prev_eff: np.ndarray,
    costs: np.ndarray,
    alpha: float,
    put_price_ratio: float,
    dro_rho: float = 0.0,
    futures_bounds: tuple[float, float] = (-1.0, 0.0),
    put_bounds: tuple[float, float] = (0.0, 1.0),
    futures_margin_rate: float = 0.12,
    max_margin_usage: float = 0.30,
) -> np.ndarray:
    """Solve deterministic 1-scenario Wait-and-See problem for all S scenarios in vectorized NumPy."""
    h_arr = np.asarray(h_t, dtype=float)
    sig_arr = np.asarray(sigma_mat, dtype=float)
    p_arr = np.asarray(x_prev_eff, dtype=float)
    w = np.maximum(float(alpha) * np.asarray(costs, dtype=float), 0.0)
    w1, w2 = float(w[0]), float(w[1])
    p1, p2 = float(p_arr[0]), float(p_arr[1])

    l1, u1 = float(futures_bounds[0]), float(futures_bounds[1])
    l2, u2 = float(put_bounds[0]), float(put_bounds[1])
    m1 = float(futures_margin_rate)
    m2 = max(float(put_price_ratio), 0.0)
    cap = float(max_margin_usage)
    rho = float(dro_rho)

    verts = _feasible_vertices(
        x_prev_eff=p_arr,
        put_price_ratio=m2,
        futures_bounds=futures_bounds,
        put_bounds=put_bounds,
        futures_margin_rate=m1,
        max_margin_usage=cap,
    )

    # Evaluate objective at all feasible vertices for all S scenarios simultaneously.
    tx_verts = np.abs(verts - p_arr[None, :]) @ w  # (V,)
    dro_verts = rho * np.linalg.norm(verts, axis=1) if rho > 0.0 else np.zeros(len(verts))
    obj_verts = -(h_arr[:, None] + sig_arr @ verts.T) + tx_verts[None, :] + dro_verts[None, :]
    best_obj = np.min(obj_verts, axis=1)  # (S,)

    if rho <= 0.0:
        return best_obj

    # For dro_rho > 0, minimum on any compact convex polygon lies either at a vertex (incl. 0)
    # or on a 1D boundary/kink segment. Evaluate exact closed-form 1D optima on all 7 lines.
    s1_all = -sig_arr[:, 0]
    s2_all = -sig_arr[:, 1]

    def _update_best(x1_cand: np.ndarray, x2_cand: np.ndarray) -> None:
        nonlocal best_obj
        val = (
            -(h_arr + sig_arr[:, 0] * x1_cand + sig_arr[:, 1] * x2_cand)
            + w1 * np.abs(x1_cand - p1)
            + w2 * np.abs(x2_cand - p2)
            + rho * np.hypot(x1_cand, x2_cand)
        )
        best_obj = np.minimum(best_obj, val)

    # 1. Vertical lines x1 = c for c in {l1, u1, p1}
    x1_lines = [l1, u1]
    if l1 + 1e-12 < p1 < u1 - 1e-12:
        x1_lines.append(p1)
    for c in x1_lines:
        if m1 * (-c) > cap + 1e-11:
            continue
        x2_hi = min(u2, (cap + m1 * c) / m2) if m2 > 1e-12 else u2
        if x2_hi <= l2 + 1e-12:
            continue
        breaks = [l2, x2_hi]
        if l2 + 1e-12 < p2 < x2_hi - 1e-12:
            breaks = [l2, p2, x2_hi]
        d_perp = abs(c)
        if d_perp <= 1e-14:
            continue
        for a, b in itertools.pairwise(breaks):
            mid = 0.5 * (a + b)
            sgn2 = 1.0 if mid > p2 else -1.0
            gamma = s2_all + w2 * sgn2
            x2_opt = _solve_1d_segment_dro(gamma, d_perp, a, b, rho)
            _update_best(np.full_like(x2_opt, c), x2_opt)

    # 2. Horizontal lines x2 = c for c in {l2, u2, p2}
    x2_lines = [l2, u2]
    if l2 + 1e-12 < p2 < u2 - 1e-12:
        x2_lines.append(p2)
    for c in x2_lines:
        if m2 * c > cap + m1 * (-l1) + 1e-11:
            continue
        x1_lo = max(l1, (m2 * c - cap) / m1) if m1 > 1e-12 else l1
        if x1_lo >= u1 - 1e-12:
            continue
        breaks = [x1_lo, u1]
        if x1_lo + 1e-12 < p1 < u1 - 1e-12:
            breaks = [x1_lo, p1, u1]
        d_perp = abs(c)
        if d_perp <= 1e-14:
            continue
        for a, b in itertools.pairwise(breaks):
            mid = 0.5 * (a + b)
            sgn1 = 1.0 if mid > p1 else -1.0
            gamma = s1_all + w1 * sgn1
            x1_opt = _solve_1d_segment_dro(gamma, d_perp, a, b, rho)
            _update_best(x1_opt, np.full_like(x1_opt, c))

    # 3. Slanted margin line: -m1 * x1 + m2 * x2 = cap
    norm_m = float(np.hypot(m1, m2))
    if m1 > 1e-12 and m2 > 1e-12 and norm_m > 1e-12:
        v1, v2 = m2 / norm_m, m1 / norm_m
        d_perp = cap / norm_m
        u0_1 = -m1 * cap / (norm_m * norm_m)
        u0_2 = m2 * cap / (norm_m * norm_m)
        t_lo = max((l1 - u0_1) / v1, (l2 - u0_2) / v2)
        t_hi = min((u1 - u0_1) / v1, (u2 - u0_2) / v2)
        if t_lo < t_hi - 1e-12:
            t_breaks = [t_lo, t_hi]
            for tk in ((p1 - u0_1) / v1, (p2 - u0_2) / v2):
                if t_lo + 1e-12 < tk < t_hi - 1e-12:
                    t_breaks.append(float(tk))
            t_breaks = sorted(t_breaks)
            for a, b in itertools.pairwise(t_breaks):
                if b - a <= 1e-12:
                    continue
                mid = 0.5 * (a + b)
                sgn1 = 1.0 if (u0_1 + mid * v1) > p1 else -1.0
                sgn2 = 1.0 if (u0_2 + mid * v2) > p2 else -1.0
                gamma = (s1_all + w1 * sgn1) * v1 + (s2_all + w2 * sgn2) * v2
                t_opt = _solve_1d_segment_dro(gamma, d_perp, a, b, rho)
                _update_best(u0_1 + t_opt * v1, u0_2 + t_opt * v2)

    return best_obj


def compute_daily_vss_evpi(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scenarios: np.ndarray,
    alpha: float = 10.0,
    dro_rho: float = 0.0,
    vrp_spread: float = 0.0,
    cvar_beta: float | None = None,
) -> pd.DataFrame:
    """Compute daily Birge-Louveaux WS, RP, EEV, VSS, and EVPI along the RP trajectory."""
    n_rows = len(bt_panel)
    if scenarios.shape[0] != n_rows:
        raise ValueError(f"Scenario length {scenarios.shape[0]} != backtest rows {n_rows}.")
    n_scen = int(scenarios.shape[1])

    costs_cfg = cfg["costs"]
    opt_cfg = cfg["optimization"]
    hor_cfg = cfg["horizon"]
    beta = float(opt_cfg["cvar_beta"]) if cvar_beta is None else float(cvar_beta)

    c_fut = (float(costs_cfg["futures_fee_bps"]) + float(costs_cfg["futures_slippage_bps"])) / 10_000.0
    opt_fee_cny = float(costs_cfg["option_fee_per_contract_cny"])
    opt_slip_px = float(costs_cfg["option_slippage_ticks"]) * float(costs_cfg["option_tick_size"])

    horizon_days = int(hor_cfg["forecast_horizon_days"])
    tdpy = int(hor_cfg["trading_days_per_year"])
    vol_floor = float(cfg.get("scenarios", {}).get("vol_floor", 0.05))
    iv_max = float(cfg.get("real_data", {}).get("iv_max", 2.0))

    fut_bounds = (float(opt_cfg["futures_bounds"][0]), float(opt_cfg["futures_bounds"][1]))
    put_bounds = (float(opt_cfg["put_bounds"][0]), float(opt_cfg["put_bounds"][1]))
    fut_margin_rate = float(opt_cfg["futures_margin_rate"])
    max_margin = float(opt_cfg["max_margin_usage"])

    rp_opt = ConvexHedgingOptimizer(
        n_scenarios=n_scen,
        objective="cvar_lp",
        cvar_beta=beta,
        futures_bounds=fut_bounds,
        put_bounds=put_bounds,
        futures_margin_rate=fut_margin_rate,
        max_margin_usage=max_margin,
        dro_rho=float(dro_rho),
        n_futures=1,
    )
    ev_opt = ConvexHedgingOptimizer(
        n_scenarios=1,
        objective="cvar_lp",
        cvar_beta=beta,
        futures_bounds=fut_bounds,
        put_bounds=put_bounds,
        futures_margin_rate=fut_margin_rate,
        max_margin_usage=max_margin,
        dro_rho=float(dro_rho),
        n_futures=1,
    )

    ih_roll = bt_panel["ih_roll_flag"].to_numpy(dtype=bool)
    opt_roll = bt_panel["opt_roll_flag"].to_numpy(dtype=bool)
    close_50 = bt_panel["close_50"].to_numpy(dtype=float)
    opt_close = bt_panel["opt_close"].to_numpy(dtype=float)
    opt_unit = bt_panel["opt_unit"].to_numpy(dtype=float)
    opt_strike = bt_panel["opt_strike"].to_numpy(dtype=float)
    opt_tte_days = bt_panel["opt_tte_days"].to_numpy(dtype=float)
    opt_rf = bt_panel["opt_rf"].to_numpy(dtype=float)
    opt_iv = bt_panel["opt_iv"].to_numpy(dtype=float)
    if "iv_atm_put" in bt_panel.columns:
        iv_atm_put = bt_panel["iv_atm_put"].fillna(bt_panel["rv_20d_50_ann"]).to_numpy(dtype=float)
    else:
        iv_atm_put = opt_iv.copy()

    ws_arr = np.zeros(n_rows, dtype=float)
    rp_arr = np.zeros(n_rows, dtype=float)
    eev_arr = np.zeros(n_rows, dtype=float)
    vss_arr = np.zeros(n_rows, dtype=float)
    evpi_arr = np.zeros(n_rows, dtype=float)
    x_rp_fut = np.zeros(n_rows, dtype=float)
    x_rp_put = np.zeros(n_rows, dtype=float)
    x_ev_fut = np.zeros(n_rows, dtype=float)
    x_ev_put = np.zeros(n_rows, dtype=float)

    x_ih_prev = 0.0
    n_put_prev = 0.0

    for t in range(n_rows):
        x_eff_fut = 0.0 if (t > 0 and ih_roll[t]) else x_ih_prev
        x_eff_put = 0.0 if (t > 0 and opt_roll[t]) else (n_put_prev * close_50[t])
        x_prev_eff = np.array([x_eff_fut, x_eff_put], dtype=float)

        c_put = (opt_fee_cny / opt_unit[t] + opt_slip_px) / close_50[t]
        costs_vec = np.array([c_fut, c_put], dtype=float)
        put_ratio = float(opt_close[t] / close_50[t])

        tau_t = max(opt_tte_days[t] / float(tdpy), 1.0 / float(tdpy))
        sigma_scen_contract = compute_contract_scenario_iv(
            opt_iv_t=opt_iv[t],
            sigma_50_scen=scenarios[t, :, 2],
            iv_atm_put_t=iv_atm_put[t],
            vol_floor=vol_floor,
            iv_max=iv_max,
        )
        h_t, sigma_mat = map_scenarios_to_payoffs(
            s_t=close_50[t],
            k=opt_strike[t],
            tau_t=tau_t,
            r_t=opt_rf[t],
            sigma_t=opt_iv[t],
            r_spot_scen=scenarios[t, :, 0],
            r_50_scen=scenarios[t, :, 1],
            sigma_50_scen=sigma_scen_contract,
            horizon_days=horizon_days,
            trading_days_per_year=tdpy,
            vrp_spread=vrp_spread,
        )

        # 1. RP: exact S-scenario stochastic solution
        rp_res = rp_opt.solve(
            h_t=h_t,
            sigma_mat=sigma_mat,
            x_prev_eff=x_prev_eff,
            costs=costs_vec,
            alpha=alpha,
            put_price_ratio=put_ratio,
        )
        x_rp = rp_res.x
        rp_val = evaluate_hedging_objective(
            x=x_rp,
            h_t=h_t,
            sigma_mat=sigma_mat,
            x_prev_eff=x_prev_eff,
            costs=costs_vec,
            alpha=alpha,
            dro_rho=dro_rho,
            cvar_beta=beta,
        )

        # 2. EV: 1-scenario expectation solution
        h_bar = np.array([float(np.mean(h_t))], dtype=float)
        sigma_bar = np.mean(sigma_mat, axis=0, keepdims=True)
        ev_res = ev_opt.solve(
            h_t=h_bar,
            sigma_mat=sigma_bar,
            x_prev_eff=x_prev_eff,
            costs=costs_vec,
            alpha=alpha,
            put_price_ratio=put_ratio,
        )
        x_ev = ev_res.x

        # 3. EEV: evaluate x_ev in exact S-scenario objective with same x_prev_eff
        eev_val = evaluate_hedging_objective(
            x=x_ev,
            h_t=h_t,
            sigma_mat=sigma_mat,
            x_prev_eff=x_prev_eff,
            costs=costs_vec,
            alpha=alpha,
            dro_rho=dro_rho,
            cvar_beta=beta,
        )

        # 4. WS: exact S-scenario Wait-and-See optimal losses -> CVaR
        l_star = solve_ws_scenarios_fast(
            h_t=h_t,
            sigma_mat=sigma_mat,
            x_prev_eff=x_prev_eff,
            costs=costs_vec,
            alpha=alpha,
            put_price_ratio=put_ratio,
            dro_rho=dro_rho,
            futures_bounds=fut_bounds,
            put_bounds=put_bounds,
            futures_margin_rate=fut_margin_rate,
            max_margin_usage=max_margin,
        )
        ws_val = evaluate_cvar(l_star, cvar_beta=beta)

        ws_arr[t] = ws_val
        rp_arr[t] = rp_val
        eev_arr[t] = eev_val
        vss_arr[t] = eev_val - rp_val
        evpi_arr[t] = rp_val - ws_val
        x_rp_fut[t] = float(x_rp[0])
        x_rp_put[t] = float(x_rp[1])
        x_ev_fut[t] = float(x_ev[0])
        x_ev_put[t] = float(x_ev[1])

        x_ih_prev = float(x_rp[0])
        n_put_prev = float(x_rp[1] / close_50[t])

    with np.errstate(divide="ignore", invalid="ignore"):
        vss_pct_eev = np.where(np.abs(eev_arr) > 1e-12, (vss_arr / eev_arr) * 100.0, 0.0)

    return pd.DataFrame(
        {
            "date": bt_panel["date"].to_numpy(),
            "is_strict_oos": bt_panel["is_strict_oos"].to_numpy(dtype=bool),
            "ws": ws_arr,
            "rp": rp_arr,
            "eev": eev_arr,
            "vss": vss_arr,
            "evpi": evpi_arr,
            "vss_pct_eev": vss_pct_eev,
            "x_rp_fut": x_rp_fut,
            "x_rp_put": x_rp_put,
            "x_ev_fut": x_ev_fut,
            "x_ev_put": x_ev_put,
            "violation_ws_rp": ws_arr > rp_arr + 1e-6,
            "violation_rp_eev": rp_arr > eev_arr + 1e-6,
        }
    )


def run_ev_deterministic_backtest(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scenarios: np.ndarray,
    objective: str = "cvar_lp",
    alpha: float = 10.0,
    dro_rho: float = 0.0,
    rebalance_every: int = 1,
    cost_multiplier: float = 1.0,
    zero_basis_mode: bool = False,
    vrp_spread: float = 0.0,
) -> pd.DataFrame:
    """Run standalone MTM backtest for the Expected-Value (1-scenario mean) policy."""
    return run_backtest(
        bt_panel=bt_panel,
        cfg=cfg,
        mode="convex",
        scenarios=scenarios,
        objective=objective,
        alpha=alpha,
        rebalance_every=rebalance_every,
        cost_multiplier=cost_multiplier,
        zero_basis_mode=zero_basis_mode,
        vrp_spread=vrp_spread,
        dro_rho=dro_rho,
        ev_deterministic=True,
    )
