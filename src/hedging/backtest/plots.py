"""Publication-quality 300-DPI visualizations for Milestone 5 backtest & frontiers."""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd


def _configure_matplotlib() -> None:
    plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False
    plt.rcParams["figure.dpi"] = 150
    plt.rcParams["savefig.dpi"] = 300


STRATEGY_COLORS = {
    "No Hedge": "#4d4d4d",
    "Dynamic Beta-Delta": "#8c564b",
    "SAA + MV": "#1f77b4",
    "GJR-GARCH + MV": "#ff7f0e",
    "Chronos-Bolt + MV": "#2ca02c",
    "Chronos-Bolt + SemiVar": "#9467bd",
    "Chronos-Bolt + CVaR": "#d62728",
}


def plot_equity_and_drawdown(
    curves: dict[str, pd.DataFrame],
    out_path: Path,
) -> None:
    """Plot cumulative NAV and drawdown curves for all 7 strategies with OOS shading."""
    _configure_matplotlib()
    fig, (ax1, ax2) = plt.subplots(
        2, 1, figsize=(12, 8), sharex=True, gridspec_kw={"height_ratios": [2.0, 1.2]}
    )

    oos_start = None
    oos_end = None
    for name, df in curves.items():
        dates = pd.to_datetime(df["date"])
        nav = df["nav"].to_numpy(dtype=float)
        peak = np.maximum.accumulate(np.concatenate(([1.0], nav)))[1:]
        dd = (nav / peak - 1.0) * 100.0
        color = STRATEGY_COLORS.get(name, None)
        lw = 2.0 if "Chronos" in name or name == "No Hedge" else 1.4
        ls = "--" if name in ("No Hedge", "Dynamic Beta-Delta") else "-"

        ax1.plot(dates, nav, label=name, color=color, linewidth=lw, linestyle=ls)
        ax2.plot(dates, dd, label=name, color=color, linewidth=lw, linestyle=ls)

        if oos_start is None and "is_strict_oos" in df.columns:
            oos_mask = df["is_strict_oos"].to_numpy(dtype=bool)
            if np.any(oos_mask):
                oos_start = dates[oos_mask].iloc[0]
                oos_end = dates[oos_mask].iloc[-1]

    if oos_start is not None and oos_end is not None:
        ax1.axvspan(oos_start, oos_end, color="#e6f2ff", alpha=0.6, label="2024–2026 严格样本外 (OOS)")
        ax2.axvspan(oos_start, oos_end, color="#e6f2ff", alpha=0.6)

    ax1.set_title("图1：七大策略累计净值与动态回撤对比 (2015–2026 真实衍生品日频对冲)", fontsize=13, fontweight="bold")
    ax1.set_ylabel("累计净值 (NAV)", fontsize=11)
    ax1.grid(True, alpha=0.3)
    ax1.legend(loc="upper left", ncol=2, fontsize=9, frameon=True)

    ax2.set_ylabel("回撤 (%)", fontsize=11)
    ax2.set_xlabel("交易日期", fontsize=11)
    ax2.grid(True, alpha=0.3)

    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def plot_efficient_frontiers(
    frontier_df: pd.DataFrame,
    summary_df: pd.DataFrame,
    out_path: Path,
) -> None:
    """Plot 2x2 efficient frontier panels: Forecast Models (top) & Risk Measures (bottom)."""
    _configure_matplotlib()
    fig, axes = plt.subplots(2, 2, figsize=(13, 9.5))

    forecast_families = ["SAA + MV", "GJR-GARCH + MV", "Chronos-Bolt + MV"]
    risk_families = ["Chronos-Bolt + MV", "Chronos-Bolt + SemiVar", "Chronos-Bolt + CVaR"]

    full_sum = summary_df[summary_df["sample"] == "full_sample"].set_index("strategy")

    # Panel A & B: Forecast-Model Frontiers
    for fam in forecast_families:
        sub = frontier_df[frontier_df["family"] == fam].sort_values("alpha")
        c = STRATEGY_COLORS.get(fam)
        axes[0, 0].plot(
            sub["ann_vol"] * 100.0,
            sub["ann_cost_drag"] * 100.0,
            marker="o",
            markersize=4,
            label=fam,
            color=c,
            linewidth=1.8,
        )
        axes[0, 1].plot(
            sub["ann_vol"] * 100.0,
            sub["ann_return"] * 100.0,
            marker="o",
            markersize=4,
            label=fam,
            color=c,
            linewidth=1.8,
        )

    for base in ("No Hedge", "Dynamic Beta-Delta"):
        if base in full_sum.index:
            row = full_sum.loc[base]
            marker = "X" if base == "No Hedge" else "D"
            c = STRATEGY_COLORS.get(base)
            axes[0, 0].scatter(
                row["ann_vol"] * 100.0,
                row["ann_cost_drag"] * 100.0,
                marker=marker,
                s=80,
                color=c,
                label=base,
                zorder=5,
            )
            axes[0, 1].scatter(
                row["ann_vol"] * 100.0,
                row["ann_return"] * 100.0,
                marker=marker,
                s=80,
                color=c,
                label=base,
                zorder=5,
            )

    axes[0, 0].set_title("Panel A1: 预测模型前沿 (年化波动率 vs 年化成本拖累)", fontsize=11, fontweight="bold")
    axes[0, 0].set_xlabel("年化波动率 (%)")
    axes[0, 0].set_ylabel("年化交易成本拖累 (%)")
    axes[0, 0].grid(True, alpha=0.3)
    axes[0, 0].legend(fontsize=8.5)

    axes[0, 1].set_title("Panel A2: 预测模型前沿 (年化波动率 vs 年化净收益)", fontsize=11, fontweight="bold")
    axes[0, 1].set_xlabel("年化波动率 (%)")
    axes[0, 1].set_ylabel("年化净收益 (%)")
    axes[0, 1].grid(True, alpha=0.3)
    axes[0, 1].legend(fontsize=8.5)

    # Panel C & D: Risk-Measure Frontiers
    for fam in risk_families:
        sub = frontier_df[frontier_df["family"] == fam].sort_values("alpha")
        c = STRATEGY_COLORS.get(fam)
        axes[1, 0].plot(
            sub["hist_cvar_95"] * 100.0,
            sub["ann_cost_drag"] * 100.0,
            marker="s",
            markersize=4,
            label=fam,
            color=c,
            linewidth=1.8,
        )
        axes[1, 1].plot(
            sub["hist_cvar_95"] * 100.0,
            sub["ann_return"] * 100.0,
            marker="s",
            markersize=4,
            label=fam,
            color=c,
            linewidth=1.8,
        )

    axes[1, 0].set_title("Panel B1: 风险度量前沿 (95% 历史CVaR vs 年化成本拖累)", fontsize=11, fontweight="bold")
    axes[1, 0].set_xlabel("日度 95% CVaR 损失 (%)")
    axes[1, 0].set_ylabel("年化交易成本拖累 (%)")
    axes[1, 0].grid(True, alpha=0.3)
    axes[1, 0].legend(fontsize=8.5)

    axes[1, 1].set_title("Panel B2: 风险度量前沿 (95% 历史CVaR vs 年化净收益)", fontsize=11, fontweight="bold")
    axes[1, 1].set_xlabel("日度 95% CVaR 损失 (%)")
    axes[1, 1].set_ylabel("年化净收益 (%)")
    axes[1, 1].grid(True, alpha=0.3)
    axes[1, 1].legend(loc="lower right", fontsize=8.5)

    alpha_max = round(float(frontier_df["alpha"].max()))
    fig.suptitle(
        f"图2：不同波动率预测模型与风险度量的有效前沿 (α ∈ [0, {alpha_max}])",
        fontsize=13,
        fontweight="bold",
        y=1.01,
    )
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def plot_weights_structure(
    curves: dict[str, pd.DataFrame],
    stress_periods: dict[str, list[str]],
    out_path: Path,
) -> None:
    """Plot 20D-smoothed futures/put weights over time and regime averages."""
    _configure_matplotlib()
    targets = ["Chronos-Bolt + MV", "Chronos-Bolt + SemiVar", "Chronos-Bolt + CVaR"]
    fig, axes = plt.subplots(2, 2, figsize=(13, 8.5))

    for name in targets:
        df = curves[name]
        dates = pd.to_datetime(df["date"])
        c = STRATEGY_COLORS.get(name)
        xf_smooth = df["x_fut"].rolling(20, min_periods=1).mean()
        xp_smooth = df["x_put"].rolling(20, min_periods=1).mean()
        axes[0, 0].plot(dates, xf_smooth, label=name, color=c, linewidth=1.6)
        axes[0, 1].plot(dates, xp_smooth, label=name, color=c, linewidth=1.6)

    axes[0, 0].set_title("IH 股指期货对冲仓位 x_F (20日均线)", fontsize=11, fontweight="bold")
    axes[0, 0].set_ylabel("仓位权重 x_F")
    axes[0, 0].grid(True, alpha=0.3)
    axes[0, 0].legend(fontsize=8.5)

    axes[0, 1].set_title("50ETF 平值认沽期权仓位 x_P (20日均线)", fontsize=11, fontweight="bold")
    axes[0, 1].set_ylabel("仓位权重 x_P")
    axes[0, 1].set_ylim(-0.02, 1.22)
    axes[0, 1].grid(True, alpha=0.3)
    axes[0, 1].legend(loc="upper center", ncol=3, fontsize=8.0)

    # Regime averages
    regime_names = list(stress_periods.keys())
    x_idx = np.arange(len(regime_names))
    width = 0.25

    for i, name in enumerate(targets):
        df = curves[name]
        dates = pd.to_datetime(df["date"])
        fut_means = []
        put_means = []
        for rname in regime_names:
            s_dt, e_dt = pd.Timestamp(stress_periods[rname][0]), pd.Timestamp(stress_periods[rname][1])
            mask = (dates >= s_dt) & (dates <= e_dt)
            fut_means.append(float(df.loc[mask, "x_fut"].mean()))
            put_means.append(float(df.loc[mask, "x_put"].mean()))
        c = STRATEGY_COLORS.get(name)
        axes[1, 0].bar(x_idx + (i - 1) * width, fut_means, width=width, label=name, color=c)
        axes[1, 1].bar(x_idx + (i - 1) * width, put_means, width=width, label=name, color=c)

    short_labels = ["2015股灾", "2018熊市", "2020分化", "22-23红利", "24-26OOS"]
    axes[1, 0].set_title("五大行情区间的期货均仓 x_F", fontsize=11, fontweight="bold")
    axes[1, 0].set_xticks(x_idx)
    axes[1, 0].set_xticklabels(short_labels, fontsize=9)
    axes[1, 0].set_ylabel("平均权重 x_F")
    axes[1, 0].grid(True, axis="y", alpha=0.3)

    axes[1, 1].set_title("五大行情区间的认沽期权均仓 x_P", fontsize=11, fontweight="bold")
    axes[1, 1].set_xticks(x_idx)
    axes[1, 1].set_xticklabels(short_labels, fontsize=9)
    axes[1, 1].set_ylabel("平均权重 x_P")
    axes[1, 1].grid(True, axis="y", alpha=0.3)

    fig.suptitle("图3：MV、半方差与 CVaR 下的期货/期权动态仓位结构对比", fontsize=13, fontweight="bold", y=1.01)
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def plot_sensitivity_and_stress(
    sensitivity_df: pd.DataFrame,
    stress_df: pd.DataFrame,
    out_path: Path,
) -> None:
    """Plot sensitivity scenarios (left) and 5-regime MaxDD comparison (right)."""
    _configure_matplotlib()
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14.5, 5.8))

    # Left: Sensitivity on Chronos-Bolt + CVaR (or all sensitivity rows)
    sens = sensitivity_df.copy()
    labels = sens["scenario"].tolist()
    y_pos = np.arange(len(labels))
    ax1.barh(y_pos - 0.18, sens["ann_return"] * 100.0, height=0.34, label="年化净收益 (%)", color="#1f77b4")
    ax1.barh(y_pos + 0.18, sens["ann_cost_drag"] * 100.0, height=0.34, label="年化成本拖累 (%)", color="#ff7f0e")
    ax1.set_yticks(y_pos)
    ax1.set_yticklabels(labels, fontsize=8.5)
    ax1.axvline(0.0, color="black", linewidth=0.8)
    ax1.set_title("敏感性分析：调仓频率 / 成本倍数 / VRP / 真实基差", fontsize=11, fontweight="bold")
    ax1.set_xlabel("百分比 (%)")
    ax1.margins(y=0.14)
    ax1.grid(True, axis="x", alpha=0.3)
    ax1.legend(loc="upper right", fontsize=8.5, framealpha=0.92)

    # Right: 5-Regime MaxDD comparison for key strategies
    key_strats = ["No Hedge", "Dynamic Beta-Delta", "Chronos-Bolt + MV", "Chronos-Bolt + SemiVar", "Chronos-Bolt + CVaR"]
    regimes = ["crash_2015", "bear_2018", "covid_divergence_2020", "dividend_alpha_2022_2023", "rally_and_oos_2024_2026"]
    short_regimes = ["2015股灾", "2018熊市", "2020分化", "22-23红利", "24-26OOS"]
    x_idx = np.arange(len(regimes))
    width = 0.15

    max_dd_val = 0.0
    for i, strat in enumerate(key_strats):
        sub = stress_df[stress_df["strategy"] == strat].set_index("regime")
        vals = [abs(float(sub.loc[r, "max_drawdown"])) * 100.0 for r in regimes]
        max_dd_val = max(max_dd_val, max(vals))
        ax2.bar(
            x_idx + (i - 2) * width,
            vals,
            width=width,
            label=strat,
            color=STRATEGY_COLORS.get(strat),
        )

    ax2.set_xticks(x_idx)
    ax2.set_xticklabels(short_regimes, fontsize=9)
    ax2.set_ylabel("最大回撤幅度 |MaxDD| (%)")
    ax2.set_ylim(0.0, max_dd_val * 1.24)
    ax2.set_title("五大压力区间各策略最大回撤对比", fontsize=11, fontweight="bold")
    ax2.grid(True, axis="y", alpha=0.3)
    ax2.legend(loc="upper right", fontsize=8, framealpha=0.92)

    fig.suptitle("图4：交易摩擦敏感性分析与五大压力区间表现", fontsize=13, fontweight="bold", y=1.02)
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def plot_dro_robustness(dro_df: pd.DataFrame, out_path: Path) -> None:
    """Plot M6a Wasserstein DRO weight shrinkage and OOS Sharpe/CVaR vs rho."""
    _configure_matplotlib()
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12.5, 5.2))

    full_sub = dro_df[dro_df["sample"] == "full_sample"].sort_values("dro_rho")
    oos_sub = dro_df[dro_df["sample"] == "strict_oos"].sort_values("dro_rho")

    rhos = full_sub["dro_rho"].to_numpy(dtype=float)
    ax1.plot(
        rhos,
        full_sub["avg_weight_l2_norm"],
        marker="o",
        color="#1f77b4",
        linewidth=2.0,
        label="全样本平均持仓范数 E[||x_t||_2]",
    )
    ax1.plot(
        oos_sub["dro_rho"],
        oos_sub["avg_weight_l2_norm"],
        marker="s",
        linestyle="--",
        color="#ff7f0e",
        linewidth=1.8,
        label="2024–2026 严格OOS E[||x_t||_2]",
    )
    ax1.set_title("Wasserstein DRO 半径 ρ 对持仓范数的压缩效应", fontsize=11, fontweight="bold")
    ax1.set_xlabel("Wasserstein 模糊半径 ρ")
    ax1.set_ylabel("平均持仓 L2 范数 ||x_t||_2")
    ax1.grid(True, alpha=0.3)
    ax1.legend(fontsize=9)

    ax2_twin = ax2.twinx()
    l1 = ax2.plot(
        oos_sub["dro_rho"],
        oos_sub["sharpe"],
        marker="o",
        color="#2ca02c",
        linewidth=2.0,
        label="严格OOS Sharpe比率 (左轴)",
    )
    l2 = ax2_twin.plot(
        oos_sub["dro_rho"],
        oos_sub["hist_cvar_95"] * 100.0,
        marker="^",
        linestyle="--",
        color="#d62728",
        linewidth=1.8,
        label="严格OOS 日95% CVaR损失 % (右轴)",
    )
    ax2.set_title("严格OOS风险收益表现 vs Wasserstein 半径 ρ", fontsize=11, fontweight="bold")
    ax2.set_xlabel("Wasserstein 模糊半径 ρ")
    ax2.set_ylabel("年化 Sharpe 比率", color="#2ca02c")
    ax2_twin.set_ylabel("日度 95% CVaR 损失 (%)", color="#d62728")
    ax2.grid(True, alpha=0.3)
    lines = l1 + l2
    labels = [ln.get_label() for ln in lines]
    ax2.legend(lines, labels, loc="best", fontsize=8.5)

    fig.suptitle("图5：M6a Wasserstein 分布鲁棒优化 (Chronos-Bolt + CVaR)", fontsize=13, fontweight="bold", y=1.02)
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def plot_mpc_frontier(mpc_df: pd.DataFrame, out_path: Path) -> None:
    """Plot M6b Single-Step vs Multi-Step MPC (H=3) efficient frontier."""
    _configure_matplotlib()
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12.5, 5.2))

    full_df = mpc_df[mpc_df["sample"] == "full_sample"]
    styles = {
        "Single-Step (H=1)": ("#1f77b4", "o", "-"),
        "MPC Look-Ahead (H=3)": ("#d62728", "s", "-"),
    }

    for mode_label, (color, marker, ls) in styles.items():
        sub = full_df[full_df["policy"] == mode_label].sort_values("alpha")
        ax1.plot(
            sub["ann_vol"] * 100.0,
            sub["ann_cost_drag"] * 100.0,
            marker=marker,
            color=color,
            linestyle=ls,
            linewidth=2.0,
            label=mode_label,
        )
        ax2.plot(
            sub["hist_cvar_95"] * 100.0,
            sub["ann_return"] * 100.0,
            marker=marker,
            color=color,
            linestyle=ls,
            linewidth=2.0,
            label=mode_label,
        )

    ax1.set_title("年化波动率 vs 年化交易成本拖累", fontsize=11, fontweight="bold")
    ax1.set_xlabel("年化波动率 (%)")
    ax1.set_ylabel("年化交易成本拖累 (%)")
    ax1.grid(True, alpha=0.3)
    ax1.legend(fontsize=9)

    ax2.set_title("日95% CVaR 损失 vs 年化净收益", fontsize=11, fontweight="bold")
    ax2.set_xlabel("日度 95% CVaR 损失 (%)")
    ax2.set_ylabel("年化净收益 (%)")
    ax2.grid(True, alpha=0.3)
    ax2.legend(fontsize=9)

    fig.suptitle("图6：M6b 多步前瞻 MPC (H=3, 严格展期断链) vs 单步有效前沿", fontsize=13, fontweight="bold", y=1.02)
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def plot_bull_long_comparison(bull_df: pd.DataFrame, out_path: Path) -> None:
    """Plot M6c defensive [-1.0, 0.0] vs bull-long [-1.0, 0.3] comparison."""
    _configure_matplotlib()
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 5.2))

    full_sub = bull_df[bull_df["sample"] == "full_sample"].reset_index(drop=True)
    oos_sub = bull_df[bull_df["sample"] == "strict_oos"].reset_index(drop=True)
    labels = full_sub["config_label"].tolist()
    x_idx = np.arange(len(labels))
    width = 0.36

    ax1.bar(
        x_idx - width / 2,
        full_sub["ann_return"] * 100.0,
        width=width,
        color="#1f77b4",
        label="全样本 (2015–2026)",
    )
    ax1.bar(
        x_idx + width / 2,
        oos_sub["ann_return"] * 100.0,
        width=width,
        color="#ff7f0e",
        label="严格OOS (2024–2026)",
    )
    ax1.axhline(0.0, color="black", linewidth=0.8)
    ax1.set_xticks(x_idx)
    ax1.set_xticklabels(labels, rotation=18, ha="right", fontsize=8.5)
    ax1.set_ylabel("年化净收益率 (%)")
    ax1.set_title("年化净收益对比：纯防守 vs 允许期货做多", fontsize=11, fontweight="bold")
    ax1.grid(True, axis="y", alpha=0.3)
    y1_lo, y1_hi = ax1.get_ylim()
    if y1_hi > 0:
        ax1.set_ylim(y1_lo, y1_hi * 1.28)
    ax1.legend(loc="upper center", ncol=2, fontsize=8.5)

    ax2.bar(
        x_idx - width / 2,
        full_sub["sharpe"],
        width=width,
        color="#2ca02c",
        label="全样本 Sharpe",
    )
    ax2.bar(
        x_idx + width / 2,
        oos_sub["sharpe"],
        width=width,
        color="#9467bd",
        label="严格OOS Sharpe",
    )
    ax2.axhline(0.0, color="black", linewidth=0.8)
    ax2.set_xticks(x_idx)
    ax2.set_xticklabels(labels, rotation=18, ha="right", fontsize=8.5)
    ax2.set_ylabel("年化 Sharpe 比率")
    ax2.set_title("风险调整收益对比：期望收益项 λ 的样本外表现", fontsize=11, fontweight="bold")
    ax2.grid(True, axis="y", alpha=0.3)
    y2_lo, y2_hi = ax2.get_ylim()
    if y2_hi > 0:
        ax2.set_ylim(y2_lo, y2_hi * 1.28)
    ax2.legend(loc="upper center", ncol=2, fontsize=8.5)

    fig.suptitle("图7：M6c 牛市允许适度期货多头对照实验 ([-1, 0] vs [-1, 0.3])", fontsize=13, fontweight="bold", y=1.02)
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def plot_ih_vs_if_comparison(
    ih_if_df: pd.DataFrame,
    curves: dict[str, pd.DataFrame],
    out_path: Path,
) -> None:
    """Plot M6d IH vs IF vs IH+IF + 50ETF Put NAV and risk-return summary."""
    _configure_matplotlib()
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 5.2))

    colors = {
        "IH + Put": "#1f77b4",
        "IF + Put": "#ff7f0e",
        "IH + IF + Put": "#d62728",
    }
    oos_start, oos_end = None, None
    for name, df in curves.items():
        dates = pd.to_datetime(df["date"])
        ax1.plot(dates, df["nav"], label=name, color=colors.get(name), linewidth=1.8)
        if oos_start is None and "is_strict_oos" in df.columns:
            mask = df["is_strict_oos"].to_numpy(dtype=bool)
            if np.any(mask):
                oos_start = dates[mask].iloc[0]
                oos_end = dates[mask].iloc[-1]

    if oos_start is not None and oos_end is not None:
        ax1.axvspan(oos_start, oos_end, color="#e6f2ff", alpha=0.6, label="2024–2026 严格OOS")

    ax1.set_title("累计净值对比 (IH vs IF vs IH+IF)", fontsize=11, fontweight="bold")
    ax1.set_ylabel("累计净值 (NAV)")
    ax1.set_xlabel("交易日期")
    ax1.grid(True, alpha=0.3)
    ax1.legend(fontsize=9)

    full_sub = ih_if_df[ih_if_df["sample"] == "full_sample"].set_index("strategy")
    oos_sub = ih_if_df[ih_if_df["sample"] == "strict_oos"].set_index("strategy")
    strats = ["IH + Put", "IF + Put", "IH + IF + Put"]
    x_idx = np.arange(len(strats))
    width = 0.35

    ax2.bar(
        x_idx - width / 2,
        [float(full_sub.loc[s, "sharpe"]) for s in strats],
        width=width,
        color="#2ca02c",
        label="全样本 Sharpe",
    )
    ax2.bar(
        x_idx + width / 2,
        [float(oos_sub.loc[s, "sharpe"]) for s in strats],
        width=width,
        color="#9467bd",
        label="严格OOS Sharpe",
    )
    ax2.axhline(0.0, color="black", linewidth=0.8)
    ax2.set_xticks(x_idx)
    ax2.set_xticklabels(strats, fontsize=9.5)
    ax2.set_ylabel("年化 Sharpe 比率")
    ax2.set_title("跨品种对冲风险调整收益对比", fontsize=11, fontweight="bold")
    ax2.grid(True, axis="y", alpha=0.3)
    ax2.legend(fontsize=9)

    fig.suptitle("图8：M6d 股指期货标的对比实验 (IH vs IF vs IH+IF + 50ETF Put)", fontsize=13, fontweight="bold", y=1.02)
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
