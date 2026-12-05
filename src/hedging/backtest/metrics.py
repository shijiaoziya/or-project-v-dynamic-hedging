"""Portfolio risk, drawdown, and backtest performance metrics (ML4T-aligned)."""

from __future__ import annotations

import numpy as np
import pandas as pd


def compute_risk_metrics(
    returns: np.ndarray | pd.Series,
    trading_days_per_year: int = 252,
) -> dict[str, float]:
    """Compute annualized return, volatility, Sharpe, Sortino, drawdown, VaR, and CVaR."""
    r = np.asarray(returns, dtype=float)
    r = r[np.isfinite(r)]
    n_days = len(r)
    if n_days == 0:
        return {
            "n_days": 0.0,
            "ann_return": 0.0,
            "ann_return_arith": 0.0,
            "ann_vol": 0.0,
            "sharpe": 0.0,
            "sortino": 0.0,
            "calmar": 0.0,
            "max_drawdown": 0.0,
            "max_dd_duration_days": 0.0,
            "hist_var_95": 0.0,
            "hist_cvar_95": 0.0,
        }

    total_growth = float(np.prod(1.0 + r))
    if total_growth <= 0.0:
        ann_return = -1.0
    else:
        ann_return = float(total_growth ** (float(trading_days_per_year) / float(n_days)) - 1.0)

    ann_return_arith = float(np.mean(r) * float(trading_days_per_year))
    ann_vol = (
        float(np.std(r, ddof=1) * np.sqrt(float(trading_days_per_year)))
        if n_days > 1
        else 0.0
    )
    sharpe = float(ann_return_arith / ann_vol) if ann_vol > 1e-12 else 0.0

    downside_sq = np.minimum(r, 0.0) ** 2
    downside_dev = float(np.sqrt(np.mean(downside_sq)) * np.sqrt(float(trading_days_per_year)))
    sortino = float(ann_return_arith / downside_dev) if downside_dev > 1e-12 else 0.0

    nav = np.concatenate(([1.0], np.cumprod(1.0 + r)))
    running_peak = np.maximum.accumulate(nav)
    drawdowns = nav / running_peak - 1.0
    max_drawdown = float(np.min(drawdowns))
    calmar = float(ann_return / abs(max_drawdown)) if abs(max_drawdown) > 1e-12 else 0.0

    # Longest consecutive underwater spell in trading days.
    underwater = nav[1:] < running_peak[1:]
    max_dur = 0
    cur_dur = 0
    for flag in underwater:
        if flag:
            cur_dur += 1
            max_dur = max(max_dur, cur_dur)
        else:
            cur_dur = 0

    losses = -r
    hist_var_95 = float(np.percentile(losses, 95))
    tail_losses = losses[losses >= hist_var_95]
    hist_cvar_95 = float(np.mean(tail_losses)) if len(tail_losses) > 0 else hist_var_95

    return {
        "n_days": float(n_days),
        "ann_return": ann_return,
        "ann_return_arith": ann_return_arith,
        "ann_vol": ann_vol,
        "sharpe": sharpe,
        "sortino": sortino,
        "calmar": calmar,
        "max_drawdown": max_drawdown,
        "max_dd_duration_days": float(max_dur),
        "hist_var_95": hist_var_95,
        "hist_cvar_95": hist_cvar_95,
    }


def compute_backtest_summary(
    bt_df: pd.DataFrame,
    trading_days_per_year: int = 252,
) -> dict[str, float]:
    """Summarize net/gross performance, turnover, costs, weights, and participation."""
    net_metrics = compute_risk_metrics(bt_df["net_ret"], trading_days_per_year)
    gross_metrics = compute_risk_metrics(bt_df["gross_ret"], trading_days_per_year)

    summary = dict(net_metrics)
    summary["gross_ann_return"] = gross_metrics["ann_return"]
    summary["gross_ann_vol"] = gross_metrics["ann_vol"]
    summary["gross_sharpe"] = gross_metrics["sharpe"]
    summary["ann_turnover"] = float(bt_df["turnover"].mean() * float(trading_days_per_year))
    summary["total_cost_drag"] = float(bt_df["cost"].sum())
    summary["ann_cost_drag"] = float(bt_df["cost"].mean() * float(trading_days_per_year))
    summary["avg_fut_weight"] = float(bt_df["x_fut"].mean())
    summary["avg_put_weight"] = float(bt_df["x_put"].mean())
    summary["max_adv_participation"] = float(
        max(bt_df["part_fut"].max(), bt_df["part_put"].max())
    )
    summary["max_margin_usage"] = float(bt_df["margin_usage"].max())
    return summary
