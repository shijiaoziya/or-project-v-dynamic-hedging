"""Vectorized Black-Scholes pricing, Greeks, and scenario payoff mapping."""

from typing import Any

import numpy as np
from scipy.special import ndtr

ArrayLike = float | np.ndarray


def _norm_pdf(x: np.ndarray) -> np.ndarray:
    return np.exp(-0.5 * x * x) / np.sqrt(2.0 * np.pi)


def bs_put_price(
    s: ArrayLike,
    k: ArrayLike,
    tau: ArrayLike,
    r: ArrayLike,
    sigma: ArrayLike,
) -> np.ndarray:
    """Vectorized European put option price under Black-Scholes."""
    s_arr, k_arr, tau_arr, r_arr, sig_arr = np.broadcast_arrays(
        np.asarray(s, dtype=float),
        np.asarray(k, dtype=float),
        np.asarray(tau, dtype=float),
        np.asarray(r, dtype=float),
        np.asarray(sigma, dtype=float),
    )
    out = np.empty_like(s_arr, dtype=float)
    expired = tau_arr <= 0.0
    zero_vol = (~expired) & (sig_arr <= 0.0)
    active = (~expired) & (~zero_vol)

    if np.any(expired):
        out[expired] = np.maximum(k_arr[expired] - s_arr[expired], 0.0)
    if np.any(zero_vol):
        disc = np.exp(-r_arr[zero_vol] * tau_arr[zero_vol])
        out[zero_vol] = np.maximum(k_arr[zero_vol] * disc - s_arr[zero_vol], 0.0)
    if np.any(active):
        s_a = s_arr[active]
        k_a = k_arr[active]
        tau_a = tau_arr[active]
        r_a = r_arr[active]
        sig_a = sig_arr[active]
        vol_sqrt_t = sig_a * np.sqrt(tau_a)
        d1 = (np.log(s_a / k_a) + (r_a + 0.5 * sig_a * sig_a) * tau_a) / vol_sqrt_t
        d2 = d1 - vol_sqrt_t
        out[active] = k_a * np.exp(-r_a * tau_a) * ndtr(-d2) - s_a * ndtr(-d1)
    return out


def bs_call_price(
    s: ArrayLike,
    k: ArrayLike,
    tau: ArrayLike,
    r: ArrayLike,
    sigma: ArrayLike,
) -> np.ndarray:
    """Vectorized European call option price under Black-Scholes."""
    s_arr, k_arr, tau_arr, r_arr, sig_arr = np.broadcast_arrays(
        np.asarray(s, dtype=float),
        np.asarray(k, dtype=float),
        np.asarray(tau, dtype=float),
        np.asarray(r, dtype=float),
        np.asarray(sigma, dtype=float),
    )
    out = np.empty_like(s_arr, dtype=float)
    expired = tau_arr <= 0.0
    zero_vol = (~expired) & (sig_arr <= 0.0)
    active = (~expired) & (~zero_vol)

    if np.any(expired):
        out[expired] = np.maximum(s_arr[expired] - k_arr[expired], 0.0)
    if np.any(zero_vol):
        disc = np.exp(-r_arr[zero_vol] * tau_arr[zero_vol])
        out[zero_vol] = np.maximum(s_arr[zero_vol] - k_arr[zero_vol] * disc, 0.0)
    if np.any(active):
        s_a = s_arr[active]
        k_a = k_arr[active]
        tau_a = tau_arr[active]
        r_a = r_arr[active]
        sig_a = sig_arr[active]
        vol_sqrt_t = sig_a * np.sqrt(tau_a)
        d1 = (np.log(s_a / k_a) + (r_a + 0.5 * sig_a * sig_a) * tau_a) / vol_sqrt_t
        d2 = d1 - vol_sqrt_t
        out[active] = s_a * ndtr(d1) - k_a * np.exp(-r_a * tau_a) * ndtr(d2)
    return out


def bs_put_greeks(
    s: ArrayLike,
    k: ArrayLike,
    tau: ArrayLike,
    r: ArrayLike,
    sigma: ArrayLike,
) -> dict[str, np.ndarray]:
    """Analytical European put Greeks (vega per 1.0 vol, annualized theta)."""
    s_arr, k_arr, tau_arr, r_arr, sig_arr = np.broadcast_arrays(
        np.asarray(s, dtype=float),
        np.asarray(k, dtype=float),
        np.asarray(tau, dtype=float),
        np.asarray(r, dtype=float),
        np.asarray(sigma, dtype=float),
    )
    delta = np.zeros_like(s_arr, dtype=float)
    gamma = np.zeros_like(s_arr, dtype=float)
    vega = np.zeros_like(s_arr, dtype=float)
    theta = np.zeros_like(s_arr, dtype=float)

    active = (tau_arr > 0.0) & (sig_arr > 0.0)
    if np.any(active):
        s_a = s_arr[active]
        k_a = k_arr[active]
        tau_a = tau_arr[active]
        r_a = r_arr[active]
        sig_a = sig_arr[active]
        sqrt_t = np.sqrt(tau_a)
        vol_sqrt_t = sig_a * sqrt_t
        d1 = (np.log(s_a / k_a) + (r_a + 0.5 * sig_a * sig_a) * tau_a) / vol_sqrt_t
        d2 = d1 - vol_sqrt_t
        pdf_d1 = _norm_pdf(d1)
        disc = np.exp(-r_a * tau_a)

        delta[active] = ndtr(d1) - 1.0
        gamma[active] = pdf_d1 / (s_a * vol_sqrt_t)
        vega[active] = s_a * pdf_d1 * sqrt_t
        theta[active] = (
            -(s_a * pdf_d1 * sig_a) / (2.0 * sqrt_t)
            + r_a * k_a * disc * ndtr(-d2)
        )

    expired = tau_arr <= 0.0
    if np.any(expired):
        delta[expired] = np.where(s_arr[expired] < k_arr[expired], -1.0, 0.0)

    return {"delta": delta, "gamma": gamma, "vega": vega, "theta": theta}


def futures_theoretical_price(s: ArrayLike, tau: ArrayLike, r: ArrayLike) -> np.ndarray:
    """Cost-of-carry theoretical futures price F = S * exp(r * tau)."""
    return np.asarray(s, dtype=float) * np.exp(
        np.asarray(r, dtype=float) * np.asarray(tau, dtype=float)
    )


def compute_unit_transaction_costs(spot_50_price: float, cfg: dict[str, Any]) -> np.ndarray:
    """Compute dimensionless transaction cost per 1 unit notional [c_fut, c_put]."""
    if spot_50_price <= 0.0:
        raise ValueError("spot_50_price must be positive.")
    costs = cfg["costs"]
    c_fut = (float(costs["futures_fee_bps"]) + float(costs["futures_slippage_bps"])) / 10_000.0
    opt_fee_per_unit = float(costs["option_fee_per_contract_cny"]) / float(
        costs["option_contract_multiplier"]
    )
    opt_slippage = float(costs["option_slippage_ticks"]) * float(costs["option_tick_size"])
    c_put = (opt_fee_per_unit + opt_slippage) / float(spot_50_price)
    return np.array([c_fut, c_put], dtype=float)


def map_scenarios_to_payoffs(
    s_t: float,
    k: float,
    tau_t: float,
    r_t: float,
    sigma_t: float,
    r_spot_scen: np.ndarray,
    r_50_scen: np.ndarray,
    sigma_50_scen: np.ndarray,
    horizon_days: int,
    trading_days_per_year: int = 252,
    vrp_spread: float = 0.0,
) -> tuple[np.ndarray, np.ndarray]:
    """Map joint return/vol scenarios into notional-normalized (h_t, Sigma_t)."""
    r_spot_arr = np.asarray(r_spot_scen, dtype=float)
    r_50_arr = np.asarray(r_50_scen, dtype=float)
    sig_50_arr = np.asarray(sigma_50_scen, dtype=float)

    h_t = np.exp(r_spot_arr) - 1.0

    tau_next = max(float(tau_t) - float(horizon_days) / float(trading_days_per_year), 0.0)
    s_next = float(s_t) * np.exp(r_50_arr)

    f_now = float(futures_theoretical_price(s_t, tau_t, r_t))
    f_next = futures_theoretical_price(s_next, tau_next, r_t)
    fut_payoff = (f_next - f_now) / float(s_t)

    iv_now = max(float(sigma_t) + float(vrp_spread), 1e-4)
    iv_next = np.maximum(sig_50_arr + float(vrp_spread), 1e-4)
    p_now = float(bs_put_price(s_t, k, tau_t, r_t, iv_now))
    p_next = bs_put_price(s_next, k, tau_next, r_t, iv_next)
    put_payoff = (p_next - p_now) / float(s_t)

    sigma_mat = np.column_stack([fut_payoff, put_payoff])
    return h_t, sigma_mat
