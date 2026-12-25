"""Real-market daily mark-to-market backtest engine with ML4T transaction costs."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd

from hedging.optimization.solvers import (
    ConvexHedgingOptimizer,
    LookAheadHedgingOptimizer,
    apply_asymmetric_hysteresis,
    compute_dynamic_beta_delta_hedge,
)
from hedging.pricing.black_scholes import (
    bs_put_price,
    map_scenarios_to_payoffs,
)


def compute_contract_scenario_iv(
    opt_iv_t: float,
    sigma_50_scen: np.ndarray,
    iv_atm_put_t: float,
    vol_floor: float = 0.05,
    iv_max: float = 2.0,
) -> np.ndarray:
    """Extrapolate scenario IV multiplicatively from the locked contract's own IV."""
    anchor = max(float(iv_atm_put_t), vol_floor)
    return np.clip(
        float(opt_iv_t) * (np.asarray(sigma_50_scen, dtype=float) / anchor),
        vol_floor,
        iv_max,
    )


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
    dro_rho: float = 0.0,
    return_lambda: float = 0.0,
    futures_bounds: tuple[float, float] | None = None,
    futures_universe: str = "ih",
    if_scenarios: np.ndarray | None = None,
    ev_deterministic: bool = False,
) -> pd.DataFrame:
    """Run daily MTM backtest with exact fund conservation and ML4T cost model."""
    if mode not in ("no_hedge", "beta_delta", "convex"):
        raise ValueError(f"Unsupported backtest mode: {mode}")
    if futures_universe not in ("ih", "if", "ih_if"):
        raise ValueError(f"Unsupported futures_universe: {futures_universe}")
    if mode == "beta_delta" and futures_universe != "ih":
        raise ValueError(
            f"mode='beta_delta' only supports futures_universe='ih', got {futures_universe!r}."
        )
    if zero_basis_mode and futures_universe != "ih":
        raise ValueError(
            f"zero_basis_mode=True only supports futures_universe='ih', got {futures_universe!r}."
        )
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
    if futures_universe in ("if", "ih_if") and mode == "convex" and if_scenarios is None:
        raise ValueError("if_scenarios must be provided when futures_universe includes 'if'.")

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

    has_if = "if_ret_1d" in bt_panel.columns
    if futures_universe in ("if", "ih_if") and not has_if:
        raise ValueError("bt_panel missing IF columns (if_ret_1d, if_roll_flag, etc.).")
    if_ret = bt_panel["if_ret_1d"].to_numpy(dtype=float) if has_if else np.zeros(n_rows, dtype=float)
    if_roll = (
        bt_panel["if_roll_flag"].to_numpy(dtype=bool)
        if has_if
        else np.zeros(n_rows, dtype=bool)
    )
    if_close_raw = (
        bt_panel["if_close_raw"].to_numpy(dtype=float)
        if has_if
        else np.ones(n_rows, dtype=float)
    )
    if_adv = (
        bt_panel["if_adv_contracts_20d"].to_numpy(dtype=float)
        if has_if
        else np.ones(n_rows, dtype=float)
    )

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

    vol_floor = float(cfg.get("scenarios", {}).get("vol_floor", 0.05))
    iv_max = float(cfg.get("real_data", {}).get("iv_max", 2.0))
    if "iv_atm_put" in bt_panel.columns:
        iv_atm_put = (
            bt_panel["iv_atm_put"]
            .fillna(bt_panel["rv_20d_50_ann"])
            .to_numpy(dtype=float)
        )
    else:
        iv_atm_put = opt_iv.copy()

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

    fut_bounds = (
        (float(opt_cfg["futures_bounds"][0]), float(opt_cfg["futures_bounds"][1]))
        if futures_bounds is None
        else (float(futures_bounds[0]), float(futures_bounds[1]))
    )
    put_bounds = (float(opt_cfg["put_bounds"][0]), float(opt_cfg["put_bounds"][1]))
    fut_margin_rate = float(opt_cfg["futures_margin_rate"])
    max_margin = float(opt_cfg["max_margin_usage"])

    n_fut_assets = 2 if futures_universe == "ih_if" else 1

    optimizer: ConvexHedgingOptimizer | None = None
    if mode == "convex":
        opt_n_scen = 1 if ev_deterministic else int(scenarios.shape[1])
        optimizer = ConvexHedgingOptimizer(
            n_scenarios=opt_n_scen,
            objective=objective,
            cvar_beta=float(opt_cfg["cvar_beta"]),
            semivariance_target=float(opt_cfg["semivariance_target"]),
            futures_bounds=fut_bounds,
            put_bounds=put_bounds,
            futures_margin_rate=fut_margin_rate,
            max_margin_usage=max_margin,
            dro_rho=float(dro_rho),
            return_lambda=float(return_lambda),
            n_futures=n_fut_assets,
        )

    gross_ret = np.zeros(n_rows, dtype=float)
    net_ret = np.zeros(n_rows, dtype=float)
    cost_arr = np.zeros(n_rows, dtype=float)
    x_fut_arr = np.zeros(n_rows, dtype=float)
    x_ih_arr = np.zeros(n_rows, dtype=float)
    x_if_arr = np.zeros(n_rows, dtype=float)
    x_put_arr = np.zeros(n_rows, dtype=float)
    turnover_arr = np.zeros(n_rows, dtype=float)
    part_fut_arr = np.zeros(n_rows, dtype=float)
    part_put_arr = np.zeros(n_rows, dtype=float)
    margin_arr = np.zeros(n_rows, dtype=float)

    x_ih_prev = 0.0
    x_if_prev = 0.0
    x_put_prev = 0.0
    n_put_prev = 0.0

    fut_roll_active = if_roll if futures_universe == "if" else ih_roll
    fut_close_active = if_close_raw if futures_universe == "if" else ih_close_raw
    fut_adv_active = if_adv if futures_universe == "if" else ih_adv

    for t in range(n_rows):
        # 1. Daily Mark-to-Market P&L from t-1 to t
        if t == 0:
            gross_ret[t] = simple_ret_spot[t]
        else:
            if futures_universe == "ih_if":
                r_ih_t = simple_ret_50[t] if zero_basis_mode else ih_ret[t]
                r_if_t = simple_ret_50[t] if zero_basis_mode else if_ret[t]
                pnl_fut = x_ih_prev * r_ih_t + x_if_prev * r_if_t
            elif futures_universe == "if":
                r_fut_t = simple_ret_50[t] if zero_basis_mode else if_ret[t]
                pnl_fut = x_if_prev * r_fut_t
            else:
                r_fut_t = simple_ret_50[t] if zero_basis_mode else ih_ret[t]
                pnl_fut = x_ih_prev * r_fut_t

            if n_put_prev == 0.0:
                pnl_put = 0.0
            else:
                p_curr = opt_prev_close_today[t] if opt_roll[t] else opt_close[t]
                pnl_put = n_put_prev * (p_curr - opt_close[t - 1])
            gross_ret[t] = simple_ret_spot[t] + pnl_fut + pnl_put

        # 2. Effective weights before trading at t close (roll closes old contract)
        if futures_universe == "ih_if":
            if t > 0 and ih_roll[t]:
                close_ih = abs(x_ih_prev)
                x_eff_ih = 0.0
            else:
                close_ih = 0.0
                x_eff_ih = x_ih_prev

            if t > 0 and if_roll[t]:
                close_if = abs(x_if_prev)
                x_eff_if = 0.0
            else:
                close_if = 0.0
                x_eff_if = x_if_prev
            close_fut = close_ih + close_if
            x_eff_fut = x_eff_ih + x_eff_if
        else:
            x_fut_prev_single = x_if_prev if futures_universe == "if" else x_ih_prev
            if t > 0 and fut_roll_active[t]:
                close_fut = abs(x_fut_prev_single)
                x_eff_fut = 0.0
            else:
                close_fut = 0.0
                x_eff_fut = x_fut_prev_single
            close_ih = close_fut if futures_universe == "ih" else 0.0
            close_if = close_fut if futures_universe == "if" else 0.0
            x_eff_ih = x_eff_fut if futures_universe == "ih" else 0.0
            x_eff_if = x_eff_fut if futures_universe == "if" else 0.0

        x_put_mtm = n_put_prev * close_50[t]
        if t > 0 and opt_roll[t]:
            close_put = abs(x_put_mtm)
            x_eff_put = 0.0
        else:
            close_put = 0.0
            x_eff_put = x_put_mtm

        if futures_universe == "ih_if":
            x_prev_eff = np.array([x_eff_ih, x_eff_if, x_eff_put], dtype=float)
        else:
            x_prev_eff = np.array([x_eff_fut, x_eff_put], dtype=float)

        # 3. Target weights x_t at t close
        c_put = (opt_fee_cny / opt_unit[t] + opt_slip_px) / close_50[t]
        is_rebal = (t % rebalance_every) == 0

        if mode == "no_hedge":
            x_t = np.zeros(n_fut_assets + 1, dtype=float)
        elif mode == "beta_delta":
            if is_rebal or (t > 0 and fut_roll_active[t]):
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
                # 2026-12-06 HIGH-3 定案：按锁定合约自身 opt_iv[t] 乘性外推情景波动率，避免深度实值期权产生虚构 IV Crush。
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
                if futures_universe in ("if", "ih_if"):
                    assert if_scenarios is not None
                    # 2026-12-06 MEDIUM-2 定案：if_scenarios 已是真实 IF 期货 5 日对数收益，内含真实基差与展期贴水，直接 expm1 转为简单收益。
                    if_payoff = np.expm1(if_scenarios[t, :])
                    if futures_universe == "if":
                        sigma_mat = np.column_stack([if_payoff, sigma_mat[:, 1]])
                    else:
                        sigma_mat = np.column_stack([sigma_mat[:, 0], if_payoff, sigma_mat[:, 1]])

                costs_vec = (
                    np.array([c_fut, c_fut, c_put], dtype=float)
                    if futures_universe == "ih_if"
                    else np.array([c_fut, c_put], dtype=float)
                )
                assert optimizer is not None
                if ev_deterministic:
                    h_opt = np.array([float(np.mean(h_t))], dtype=float)
                    sigma_opt = np.mean(sigma_mat, axis=0, keepdims=True)
                else:
                    h_opt = h_t
                    sigma_opt = sigma_mat
                res = optimizer.solve(
                    h_t=h_opt,
                    sigma_mat=sigma_opt,
                    x_prev_eff=x_prev_eff,
                    costs=costs_vec,
                    alpha=alpha,
                    put_price_ratio=opt_close[t] / close_50[t],
                )
                x_t = res.x
            else:
                if futures_universe == "ih_if":
                    x_t = np.array(
                        [
                            x_ih_prev if (t > 0 and ih_roll[t]) else x_eff_ih,
                            x_if_prev if (t > 0 and if_roll[t]) else x_eff_if,
                            x_put_prev if (t > 0 and opt_roll[t]) else x_eff_put,
                        ],
                        dtype=float,
                    )
                else:
                    x_fut_prev_single = x_if_prev if futures_universe == "if" else x_ih_prev
                    x_t = np.array(
                        [
                            x_fut_prev_single if (t > 0 and fut_roll_active[t]) else x_eff_fut,
                            x_put_prev if (t > 0 and opt_roll[t]) else x_eff_put,
                        ],
                        dtype=float,
                    )

        # 4. Turnover, ADV Participation & ML4T Cost Model
        daily_vol = rv_20d_ann[t] / np.sqrt(float(tdpy))
        if futures_universe == "ih_if":
            x_ih_cur, x_if_cur, x_put_cur = float(x_t[0]), float(x_t[1]), float(x_t[2])
            traded_ih = close_ih + abs(x_ih_cur - x_eff_ih)
            traded_if = close_if + abs(x_if_cur - x_eff_if)
            traded_fut = traded_ih + traded_if
            traded_put = close_put + abs(x_put_cur - x_eff_put)

            part_ih = (traded_ih * notional_cny) / (
                ih_close_raw[t] * ih_mult * max(ih_adv[t], 1e-6)
            )
            part_if = (traded_if * notional_cny) / (
                if_close_raw[t] * ih_mult * max(if_adv[t], 1e-6)
            )
            part_fut = max(part_ih, part_if)
            impact_fut = (
                eta * daily_vol * np.sqrt(max(part_ih, 0.0)) * traded_ih
                + eta * daily_vol * np.sqrt(max(part_if, 0.0)) * traded_if
            )
            x_fut_total = x_ih_cur + x_if_cur
            margin_fut = fut_margin_rate * (abs(x_ih_cur) + abs(x_if_cur))
        else:
            x_fut_cur, x_put_cur = float(x_t[0]), float(x_t[1])
            x_ih_cur = x_fut_cur if futures_universe == "ih" else 0.0
            x_if_cur = x_fut_cur if futures_universe == "if" else 0.0
            traded_fut = close_fut + abs(x_fut_cur - x_eff_fut)
            traded_put = close_put + abs(x_put_cur - x_eff_put)
            fut_contract_val = fut_close_active[t] * ih_mult
            part_fut = (traded_fut * notional_cny) / (
                fut_contract_val * max(fut_adv_active[t], 1e-6)
            )
            impact_fut = eta * daily_vol * np.sqrt(max(part_fut, 0.0)) * traded_fut
            x_fut_total = x_fut_cur
            margin_fut = fut_margin_rate * abs(x_fut_cur)

        turnover_arr[t] = traded_fut + traded_put
        put_contract_val = close_50[t] * opt_unit[t]
        part_put = (traded_put * notional_cny) / (put_contract_val * max(opt_adv[t], 1e-6))

        linear_cost = c_fut * traded_fut + c_put * traded_put
        impact_put = eta * daily_vol * np.sqrt(max(part_put, 0.0)) * traded_put
        cost_arr[t] = float(cost_multiplier) * (linear_cost + impact_fut + impact_put)

        net_ret[t] = gross_ret[t] - cost_arr[t]
        x_fut_arr[t] = x_fut_total
        x_ih_arr[t] = x_ih_cur
        x_if_arr[t] = x_if_cur
        x_put_arr[t] = x_put_cur
        part_fut_arr[t] = part_fut
        part_put_arr[t] = part_put
        margin_arr[t] = margin_fut + (opt_close[t] / close_50[t]) * x_put_cur

        x_ih_prev = x_ih_cur
        x_if_prev = x_if_cur
        x_put_prev = x_put_cur
        n_put_prev = float(x_put_cur / close_50[t])

    out_dict: dict[str, Any] = {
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
    if futures_universe == "ih_if":
        out_dict["x_ih"] = x_ih_arr
        out_dict["x_if"] = x_if_arr
    out = pd.DataFrame(out_dict)
    out["nav"] = np.cumprod(1.0 + net_ret)
    return out


def build_lookahead_step_inputs(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scenarios: np.ndarray,
    t: int,
    perm_idx: np.ndarray,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build causal 2-period (t, t+5) payoff inputs for day t."""
    horizon_days = int(cfg["horizon"]["forecast_horizon_days"])
    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    vol_floor = float(cfg["scenarios"]["vol_floor"])
    iv_max = float(cfg["real_data"]["iv_max"])

    row = bt_panel.iloc[t]
    close_50_t = float(row["close_50"])
    opt_strike_t = float(row["opt_strike"])
    opt_tte_t = float(row["opt_tte_days"])
    ih_tte_t = float(row["ih_tte_days"])
    opt_rf_t = float(row["opt_rf"])
    opt_iv_t = float(row["opt_iv"])
    iv_atm_put_t = (
        float(row["iv_atm_put"])
        if ("iv_atm_put" in bt_panel.columns and np.isfinite(row["iv_atm_put"]))
        else float(row["rv_20d_50_ann"])
    )

    tau_t = max(opt_tte_t / float(tdpy), 1.0 / float(tdpy))
    sig_c1 = compute_contract_scenario_iv(
        opt_iv_t=opt_iv_t,
        sigma_50_scen=scenarios[t, :, 2],
        iv_atm_put_t=iv_atm_put_t,
        vol_floor=vol_floor,
        iv_max=iv_max,
    )
    h1, sig1 = map_scenarios_to_payoffs(
        s_t=close_50_t,
        k=opt_strike_t,
        tau_t=tau_t,
        r_t=opt_rf_t,
        sigma_t=opt_iv_t,
        r_spot_scen=scenarios[t, :, 0],
        r_50_scen=scenarios[t, :, 1],
        sigma_50_scen=sig_c1,
        horizon_days=horizon_days,
        trading_days_per_year=tdpy,
    )

    roll_ih_soon = 1.0 if ih_tte_t <= 10.0 else 0.0
    roll_opt_soon = 1.0 if opt_tte_t <= 10.0 else 0.0
    tau2 = (
        22.0 / float(tdpy)
        if roll_opt_soon > 0.5
        else max(tau_t - 5.0 / float(tdpy), 1.0 / float(tdpy))
    )
    k2 = close_50_t if roll_opt_soon > 0.5 else opt_strike_t
    sc2 = scenarios[t, perm_idx, :]
    sig_c2 = compute_contract_scenario_iv(
        opt_iv_t=opt_iv_t,
        sigma_50_scen=sc2[:, 2],
        iv_atm_put_t=iv_atm_put_t,
        vol_floor=vol_floor,
        iv_max=iv_max,
    )
    h2, sig2 = map_scenarios_to_payoffs(
        s_t=close_50_t,
        k=k2,
        tau_t=tau2,
        r_t=opt_rf_t,
        sigma_t=opt_iv_t,
        r_spot_scen=sc2[:, 0],
        r_50_scen=sc2[:, 1],
        sigma_50_scen=sig_c2,
        horizon_days=horizon_days,
        trading_days_per_year=tdpy,
    )
    roll_soon = np.array([roll_ih_soon, roll_opt_soon], dtype=float)
    return h1, sig1, h2, sig2, roll_soon


def run_lookahead_backtest(
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scenarios: np.ndarray,
    alpha: float | None = None,
    dro_rho: float | None = None,
    w_10d: float | None = None,
    beta_cost2: float | None = None,
    beta_roll: float | None = None,
    hysteresis_cfg: dict[str, float] | None = None,
    use_hysteresis: bool = True,
    perm_seed: int | None = None,
    solver: str = "CLARABEL",
    cost_multiplier: float = 1.0,
    ev_deterministic: bool = False,
) -> pd.DataFrame:
    """Run daily MTM backtest for 2-period look-ahead CVaR+DRO with asymmetric hysteresis."""
    n_rows = len(bt_panel)
    if scenarios.shape[0] != n_rows:
        raise ValueError(
            f"Scenario length {scenarios.shape[0]} != backtest rows {n_rows}."
        )

    opt_cfg = cfg["optimization"]
    costs_cfg = cfg["costs"]
    rd_cfg = cfg["real_data"]
    hor_cfg = cfg["horizon"]
    la_cfg = cfg.get("lookahead", {})
    hyst_default = cfg.get("hysteresis", {})

    alpha_val = float(opt_cfg["default_alpha"] if alpha is None else alpha)
    dro_val = float(opt_cfg["dro_rho_default"] if dro_rho is None else dro_rho)
    w_10d_val = float(la_cfg.get("w_10d", 0.75) if w_10d is None else w_10d)
    beta_c2_val = float(la_cfg.get("beta_cost2", 0.80) if beta_cost2 is None else beta_cost2)
    beta_roll_val = float(la_cfg.get("beta_roll", 1.00) if beta_roll is None else beta_roll)
    seed_val = int(cfg["project"]["seed"] if perm_seed is None else perm_seed)

    h_cfg = dict(hyst_default)
    if hysteresis_cfg is not None:
        h_cfg.update(hysteresis_cfg)
    th_enter = float(h_cfg.get("theta_enter", 0.15))
    d_inc = float(h_cfg.get("delta_inc", 0.03))
    d_dec = float(h_cfg.get("delta_dec", 0.20))
    th_exit = float(h_cfg.get("theta_exit", 0.03))

    n_scen = int(scenarios.shape[1])
    rng = np.random.default_rng(seed_val)
    perm_idx = rng.permutation(n_scen)

    optimizer = LookAheadHedgingOptimizer(
        n_scenarios=1 if ev_deterministic else n_scen,
        cvar_beta=float(opt_cfg["cvar_beta"]),
        futures_bounds=(float(opt_cfg["futures_bounds"][0]), float(opt_cfg["futures_bounds"][1])),
        put_bounds=(float(opt_cfg["put_bounds"][0]), float(opt_cfg["put_bounds"][1])),
        futures_margin_rate=float(opt_cfg["futures_margin_rate"]),
        max_margin_usage=float(opt_cfg["max_margin_usage"]),
        dro_rho=dro_val,
        w_10d=w_10d_val,
        beta_cost2=beta_c2_val,
        beta_roll=beta_roll_val,
        solver=solver,
    )

    simple_ret_spot = (
        bt_panel["simple_ret_1d_spot"].to_numpy(dtype=float)
        if "simple_ret_1d_spot" in bt_panel.columns
        else np.expm1(bt_panel["ret_1d_spot"].to_numpy(dtype=float))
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
    opt_roll = bt_panel["opt_roll_flag"].to_numpy(dtype=bool)
    opt_adv = bt_panel["atm_put_adv_20d"].to_numpy(dtype=float)

    c_fut = (float(costs_cfg["futures_fee_bps"]) + float(costs_cfg["futures_slippage_bps"])) / 10_000.0
    opt_fee_cny = float(costs_cfg["option_fee_per_contract_cny"])
    opt_slip_px = float(costs_cfg["option_slippage_ticks"]) * float(costs_cfg["option_tick_size"])
    ih_mult = float(rd_cfg["ih_multiplier"])
    eta = float(rd_cfg["impact_eta"])
    notional_cny = float(rd_cfg["portfolio_notional_cny"])
    tdpy = int(hor_cfg["trading_days_per_year"])
    fut_margin_rate = float(opt_cfg["futures_margin_rate"])

    gross_ret = np.zeros(n_rows, dtype=float)
    net_ret = np.zeros(n_rows, dtype=float)
    cost_arr = np.zeros(n_rows, dtype=float)
    x_fut_arr = np.zeros(n_rows, dtype=float)
    x_put_arr = np.zeros(n_rows, dtype=float)
    turnover_arr = np.zeros(n_rows, dtype=float)
    part_fut_arr = np.zeros(n_rows, dtype=float)
    part_put_arr = np.zeros(n_rows, dtype=float)
    margin_arr = np.zeros(n_rows, dtype=float)

    x_ih_prev = 0.0
    n_put_prev = 0.0

    for t in range(n_rows):
        if t == 0:
            gross_ret[t] = simple_ret_spot[t]
        else:
            pnl_fut = x_ih_prev * ih_ret[t]
            if n_put_prev == 0.0:
                pnl_put = 0.0
            else:
                p_curr = opt_prev_close_today[t] if opt_roll[t] else opt_close[t]
                pnl_put = n_put_prev * (p_curr - opt_close[t - 1])
            gross_ret[t] = simple_ret_spot[t] + pnl_fut + pnl_put

        if t > 0 and ih_roll[t]:
            close_fut = abs(x_ih_prev)
            x_eff_fut = 0.0
        else:
            close_fut = 0.0
            x_eff_fut = x_ih_prev

        x_put_mtm = n_put_prev * close_50[t]
        if t > 0 and opt_roll[t]:
            close_put = abs(x_put_mtm)
            x_eff_put = 0.0
        else:
            close_put = 0.0
            x_eff_put = x_put_mtm

        x_prev_eff = np.array([x_eff_fut, x_eff_put], dtype=float)
        c_put = (opt_fee_cny / opt_unit[t] + opt_slip_px) / close_50[t]
        h1, sig1, h2, sig2, roll_soon = build_lookahead_step_inputs(
            bt_panel=bt_panel,
            cfg=cfg,
            scenarios=scenarios,
            t=t,
            perm_idx=perm_idx,
        )
        if ev_deterministic:
            h1_opt = np.array([float(np.mean(h1))], dtype=float)
            sig1_opt = np.mean(sig1, axis=0, keepdims=True)
            h2_opt = np.array([float(np.mean(h2))], dtype=float)
            sig2_opt = np.mean(sig2, axis=0, keepdims=True)
        else:
            h1_opt, sig1_opt, h2_opt, sig2_opt = h1, sig1, h2, sig2

        res = optimizer.solve(
            h1=h1_opt,
            sig1=sig1_opt,
            h2=h2_opt,
            sig2=sig2_opt,
            x_prev_eff=x_prev_eff,
            costs=np.array([c_fut, c_put], dtype=float),
            alpha=alpha_val,
            roll_flags_soon=roll_soon,
            put_price_ratio=opt_close[t] / close_50[t],
        )
        if use_hysteresis:
            x_t = apply_asymmetric_hysteresis(
                x_raw=res.x,
                x_prev_eff=x_prev_eff,
                theta_enter=th_enter,
                delta_inc=d_inc,
                delta_dec=d_dec,
                theta_exit=th_exit,
            )
        else:
            x_t = res.x

        x_fut_cur, x_put_cur = float(x_t[0]), float(x_t[1])
        traded_fut = close_fut + abs(x_fut_cur - x_eff_fut)
        traded_put = close_put + abs(x_put_cur - x_eff_put)

        daily_vol = rv_20d_ann[t] / np.sqrt(float(tdpy))
        fut_contract_val = ih_close_raw[t] * ih_mult
        part_fut = (traded_fut * notional_cny) / (fut_contract_val * max(ih_adv[t], 1e-6))
        impact_fut = eta * daily_vol * np.sqrt(max(part_fut, 0.0)) * traded_fut

        put_contract_val = close_50[t] * opt_unit[t]
        part_put = (traded_put * notional_cny) / (put_contract_val * max(opt_adv[t], 1e-6))
        impact_put = eta * daily_vol * np.sqrt(max(part_put, 0.0)) * traded_put

        linear_cost = c_fut * traded_fut + c_put * traded_put
        cost_arr[t] = float(cost_multiplier) * (linear_cost + impact_fut + impact_put)
        net_ret[t] = gross_ret[t] - cost_arr[t]

        turnover_arr[t] = traded_fut + traded_put
        x_fut_arr[t] = x_fut_cur
        x_put_arr[t] = x_put_cur
        part_fut_arr[t] = part_fut
        part_put_arr[t] = part_put
        margin_arr[t] = fut_margin_rate * abs(x_fut_cur) + (opt_close[t] / close_50[t]) * x_put_cur

        x_ih_prev = x_fut_cur
        n_put_prev = float(x_put_cur / close_50[t])

    return pd.DataFrame(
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
            "nav": np.cumprod(1.0 + net_ret),
        }
    )
