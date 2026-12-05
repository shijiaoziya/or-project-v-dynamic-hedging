"""Real-market daily mark-to-market backtest engine with ML4T transaction costs."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd

from hedging.optimization.solvers import (
    ConvexHedgingOptimizer,
    compute_dynamic_beta_delta_hedge,
)
from hedging.pricing.black_scholes import bs_put_price, map_scenarios_to_payoffs


def prepare_backtest_panel(
    panel: pd.DataFrame,
    options_df: pd.DataFrame | None = None,
) -> pd.DataFrame:
    """Slice backtest rows and precompute rolled old-option closing prices."""
    bt = panel[panel["is_backtest"]].copy().reset_index(drop=True)
    bt["date"] = pd.to_datetime(bt["date"])

    n_rows = len(bt)
    old_opt_close = bt["opt_close"].to_numpy(dtype=float).copy()

    if options_df is not None and n_rows > 1:
        opt_idx = options_df.copy()
        opt_idx["date"] = pd.to_datetime(opt_idx["date"])
        lookup = opt_idx.set_index(["date", "code"])[
            ["option_close_price", "option_settle_price"]
        ].to_dict("index")

        dates = bt["date"].to_numpy()
        codes = bt["opt_code"].astype(str).to_numpy()
        roll_flags = bt["opt_roll_flag"].to_numpy(dtype=bool)
        close_50 = bt["close_50"].to_numpy(dtype=float)
        strikes = bt["opt_strike"].to_numpy(dtype=float)
        ttes = bt["opt_tte_days"].to_numpy(dtype=float)
        rfs = bt["opt_rf"].to_numpy(dtype=float)
        ivs = bt["opt_iv"].to_numpy(dtype=float)

        for t in range(1, n_rows):
            if not roll_flags[t]:
                continue
            key = (pd.Timestamp(dates[t]), str(codes[t - 1]))
            rec = lookup.get(key)
            px = np.nan
            if rec is not None:
                c_px = float(rec["option_close_price"])
                s_px = float(rec["option_settle_price"])
                if np.isfinite(c_px) and c_px > 0.0:
                    px = c_px
                elif np.isfinite(s_px) and s_px > 0.0:
                    px = s_px
            if not np.isfinite(px) or px <= 0.0:
                tau_rem = max((ttes[t - 1] - 1.0) / 252.0, 0.0)
                px = float(
                    bs_put_price(
                        float(close_50[t]),
                        float(strikes[t - 1]),
                        tau_rem,
                        float(rfs[t]),
                        max(float(ivs[t - 1]), 0.05),
                    )
                )
            old_opt_close[t] = px

    bt["opt_prev_contract_close_today"] = old_opt_close
    return bt


def run_backtest(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    mode: str,
    scenarios: np.ndarray | None = None,
    objective: str = "mv_socp",
    alpha: float = 1.0,
    rebalance_every: int = 1,
    cost_multiplier: float = 1.0,
    zero_basis_mode: bool = False,
    vrp_spread: float = 0.0,
    full_panel: pd.DataFrame | None = None,
) -> pd.DataFrame:
    """Run daily MTM backtest with exact fund conservation and ML4T cost model."""
    if mode not in ("no_hedge", "beta_delta", "convex"):
        raise ValueError(f"Unsupported backtest mode: {mode}")
    if rebalance_every < 1:
        raise ValueError("rebalance_every must be >= 1")

    n_rows = len(bt_panel)
    if mode == "convex":
        if scenarios is None:
            raise ValueError("scenarios must be provided when mode == 'convex'.")
        if scenarios.shape[0] != n_rows:
            raise ValueError(
                f"Scenario length {scenarios.shape[0]} != backtest rows {n_rows}."
            )

    dates = pd.to_datetime(bt_panel["date"]).to_numpy()
    # 2026-12-05 定案：回测净值复利必须使用简单收益率 simple_ret_1d_spot/50，禁止使用对数收益率直接复利。
    simple_ret_spot = (
        bt_panel["simple_ret_1d_spot"].to_numpy(dtype=float)
        if "simple_ret_1d_spot" in bt_panel.columns
        else np.expm1(bt_panel["ret_1d_spot"].to_numpy(dtype=float))
    )
    simple_ret_50 = (
        bt_panel["simple_ret_1d_50"].to_numpy(dtype=float)
        if "simple_ret_1d_50" in bt_panel.columns
        else np.expm1(bt_panel["ret_1d_50"].to_numpy(dtype=float))
    )
    ih_ret = bt_panel["ih_ret_1d"].to_numpy(dtype=float)
    ih_roll = bt_panel["ih_roll_flag"].to_numpy(dtype=bool)
    ih_close_raw = bt_panel["ih_close_raw"].to_numpy(dtype=float)
    ih_adv = bt_panel["ih_adv_contracts_20d"].to_numpy(dtype=float)

    close_50 = bt_panel["close_50"].to_numpy(dtype=float)
    rv_20d_ann = bt_panel["rv_20d_50_ann"].to_numpy(dtype=float)
    opt_close = bt_panel["opt_close"].to_numpy(dtype=float)
    opt_prev_close_today = bt_panel["opt_prev_contract_close_today"].to_numpy(dtype=float)
    opt_unit = bt_panel["opt_unit"].to_numpy(dtype=float)
    opt_strike = bt_panel["opt_strike"].to_numpy(dtype=float)
    opt_tte_days = bt_panel["opt_tte_days"].to_numpy(dtype=float)
    opt_rf = bt_panel["opt_rf"].to_numpy(dtype=float)
    opt_iv = bt_panel["opt_iv"].to_numpy(dtype=float)
    opt_roll = bt_panel["opt_roll_flag"].to_numpy(dtype=bool)
    opt_adv = bt_panel["atm_put_adv_20d"].to_numpy(dtype=float)

    # Pre-backtest history for causal OLS beta-delta window.
    if mode == "beta_delta":
        if full_panel is not None:
            fp = full_panel.sort_values("date").reset_index(drop=True)
            fp_dates = pd.to_datetime(fp["date"]).to_numpy()
            fp_rs = (
                fp["simple_ret_1d_spot"].to_numpy(dtype=float)
                if "simple_ret_1d_spot" in fp.columns
                else np.expm1(fp["ret_1d_spot"].to_numpy(dtype=float))
            )
            fp_r50 = (
                fp["simple_ret_1d_50"].to_numpy(dtype=float)
                if "simple_ret_1d_50" in fp.columns
                else np.expm1(fp["ret_1d_50"].to_numpy(dtype=float))
            )
            start_pos = int(np.searchsorted(fp_dates, dates[0]))
        else:
            fp_rs = simple_ret_spot
            fp_r50 = simple_ret_50
            start_pos = 0

    costs_cfg = cfg["costs"]
    opt_cfg = cfg["optimization"]
    rd_cfg = cfg["real_data"]
    hor_cfg = cfg["horizon"]

    fut_fee_bps = float(costs_cfg["futures_fee_bps"])
    fut_slip_bps = float(costs_cfg["futures_slippage_bps"])
    c_fut = (fut_fee_bps + fut_slip_bps) / 10_000.0
    opt_fee_cny = float(costs_cfg["option_fee_per_contract_cny"])
    opt_slip_px = float(costs_cfg["option_slippage_ticks"]) * float(costs_cfg["option_tick_size"])

    ih_mult = float(rd_cfg["ih_multiplier"])
    eta = float(rd_cfg["impact_eta"])
    notional_cny = float(rd_cfg["portfolio_notional_cny"])
    horizon_days = int(hor_cfg["forecast_horizon_days"])
    tdpy = int(hor_cfg["trading_days_per_year"])

    fut_bounds = (float(opt_cfg["futures_bounds"][0]), float(opt_cfg["futures_bounds"][1]))
    put_bounds = (float(opt_cfg["put_bounds"][0]), float(opt_cfg["put_bounds"][1]))
    fut_margin_rate = float(opt_cfg["futures_margin_rate"])
    max_margin = float(opt_cfg["max_margin_usage"])

    optimizer: ConvexHedgingOptimizer | None = None
    if mode == "convex":
        optimizer = ConvexHedgingOptimizer(
            n_scenarios=int(scenarios.shape[1]),
            objective=objective,
            cvar_beta=float(opt_cfg["cvar_beta"]),
            semivariance_target=float(opt_cfg["semivariance_target"]),
            futures_bounds=fut_bounds,
            put_bounds=put_bounds,
            futures_margin_rate=fut_margin_rate,
            max_margin_usage=max_margin,
        )

    gross_ret = np.zeros(n_rows, dtype=float)
    net_ret = np.zeros(n_rows, dtype=float)
    cost_arr = np.zeros(n_rows, dtype=float)
    x_fut_arr = np.zeros(n_rows, dtype=float)
    x_put_arr = np.zeros(n_rows, dtype=float)
    turnover_arr = np.zeros(n_rows, dtype=float)
    part_fut_arr = np.zeros(n_rows, dtype=float)
    part_put_arr = np.zeros(n_rows, dtype=float)
    margin_arr = np.zeros(n_rows, dtype=float)

    x_fut_prev = 0.0
    x_put_prev = 0.0
    n_put_prev = 0.0

    for t in range(n_rows):
        # 1. Daily Mark-to-Market P&L from t-1 to t
        if t == 0:
            gross_ret[t] = simple_ret_spot[t]
        else:
            r_fut_t = simple_ret_50[t] if zero_basis_mode else ih_ret[t]
            pnl_fut = x_fut_prev * r_fut_t
            if n_put_prev == 0.0:
                pnl_put = 0.0
            else:
                p_curr = opt_prev_close_today[t] if opt_roll[t] else opt_close[t]
                pnl_put = n_put_prev * (p_curr - opt_close[t - 1])
            gross_ret[t] = simple_ret_spot[t] + pnl_fut + pnl_put

        # 2. Effective weights before trading at t close (roll closes old contract)
        if t > 0 and ih_roll[t]:
            close_fut = abs(x_fut_prev)
            x_eff_fut = 0.0
        else:
            close_fut = 0.0
            x_eff_fut = x_fut_prev

        x_put_mtm = n_put_prev * close_50[t]
        if t > 0 and opt_roll[t]:
            close_put = abs(x_put_mtm)
            x_eff_put = 0.0
        else:
            close_put = 0.0
            x_eff_put = x_put_mtm

        x_prev_eff = np.array([x_eff_fut, x_eff_put], dtype=float)

        # 3. Target weights x_t at t close
        c_put = (opt_fee_cny / opt_unit[t] + opt_slip_px) / close_50[t]
        is_rebal = (t % rebalance_every) == 0

        if mode == "no_hedge":
            x_t = np.zeros(2, dtype=float)
        elif mode == "beta_delta":
            if is_rebal or (t > 0 and ih_roll[t]):
                end_pos = start_pos + t + 1
                win_start = max(0, end_pos - 252)
                x_t = compute_dynamic_beta_delta_hedge(
                    fp_rs[win_start:end_pos],
                    fp_r50[win_start:end_pos],
                    futures_bounds=fut_bounds,
                )
                max_fut_mag = max_margin / fut_margin_rate
                if abs(x_t[0]) > max_fut_mag:
                    x_t[0] = np.sign(x_t[0]) * max_fut_mag
            else:
                x_t = x_prev_eff.copy()
        else:  # convex
            if is_rebal:
                tau_t = max(opt_tte_days[t] / float(tdpy), 1.0 / float(tdpy))
                h_t, sigma_mat = map_scenarios_to_payoffs(
                    s_t=close_50[t],
                    k=opt_strike[t],
                    tau_t=tau_t,
                    r_t=opt_rf[t],
                    sigma_t=opt_iv[t],
                    r_spot_scen=scenarios[t, :, 0],
                    r_50_scen=scenarios[t, :, 1],
                    sigma_50_scen=scenarios[t, :, 2],
                    horizon_days=horizon_days,
                    trading_days_per_year=tdpy,
                    vrp_spread=vrp_spread,
                )
                res = optimizer.solve(
                    h_t=h_t,
                    sigma_mat=sigma_mat,
                    x_prev_eff=x_prev_eff,
                    costs=np.array([c_fut, c_put], dtype=float),
                    alpha=alpha,
                    put_price_ratio=opt_close[t] / close_50[t],
                )
                x_t = res.x
            else:
                x_t = np.array(
                    [
                        x_fut_prev if (t > 0 and ih_roll[t]) else x_eff_fut,
                        x_put_prev if (t > 0 and opt_roll[t]) else x_eff_put,
                    ],
                    dtype=float,
                )

        # 4. Turnover, ADV Participation & ML4T Cost Model
        traded_fut = close_fut + abs(x_t[0] - x_eff_fut)
        traded_put = close_put + abs(x_t[1] - x_eff_put)
        turnover_arr[t] = traded_fut + traded_put

        daily_vol = rv_20d_ann[t] / np.sqrt(float(tdpy))
        fut_contract_val = ih_close_raw[t] * ih_mult
        part_fut = (traded_fut * notional_cny) / (fut_contract_val * max(ih_adv[t], 1e-6))
        put_contract_val = close_50[t] * opt_unit[t]
        part_put = (traded_put * notional_cny) / (put_contract_val * max(opt_adv[t], 1e-6))

        linear_cost = c_fut * traded_fut + c_put * traded_put
        impact_fut = eta * daily_vol * np.sqrt(max(part_fut, 0.0)) * traded_fut
        impact_put = eta * daily_vol * np.sqrt(max(part_put, 0.0)) * traded_put
        cost_arr[t] = float(cost_multiplier) * (linear_cost + impact_fut + impact_put)

        net_ret[t] = gross_ret[t] - cost_arr[t]
        x_fut_arr[t] = x_t[0]
        x_put_arr[t] = x_t[1]
        part_fut_arr[t] = part_fut
        part_put_arr[t] = part_put
        margin_arr[t] = fut_margin_rate * abs(x_t[0]) + (opt_close[t] / close_50[t]) * x_t[1]

        x_fut_prev = float(x_t[0])
        x_put_prev = float(x_t[1])
        n_put_prev = float(x_t[1] / close_50[t])

    out = pd.DataFrame(
        {
            "date": bt_panel["date"].to_numpy(),
            "is_strict_oos": bt_panel["is_strict_oos"].to_numpy(dtype=bool),
            "gross_ret": gross_ret,
            "cost": cost_arr,
            "net_ret": net_ret,
            "x_fut": x_fut_arr,
            "x_put": x_put_arr,
            "turnover": turnover_arr,
            "part_fut": part_fut_arr,
            "part_put": part_put_arr,
            "margin_usage": margin_arr,
        }
    )
    out["nav"] = np.cumprod(1.0 + net_ret)
    return out
