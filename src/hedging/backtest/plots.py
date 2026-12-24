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
    "Chronos-Bolt + DRO-CVaR": "#17becf",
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

    ax1.set_title("图1：核心策略累计净值与动态回撤对比 (2018–2026 真实衍生品日频对冲)", fontsize=13, fontweight="bold")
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
    champion_frontier_df: pd.DataFrame | None = None,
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

    if champion_frontier_df is not None and not champion_frontier_df.empty:
        champ = champion_frontier_df.copy()
        if "sample" in champ.columns:
            champ = champ[champ["sample"] == "full_sample"]
        champ = champ.sort_values("dro_rho")
        champ_label = "Chronos-2 LoRA + DRO-CVaR (ρ∈[0,0.08])"
        star_row = champ.loc[(champ["dro_rho"] - 0.05).abs().idxmin()]
        champ_color = "#111111"

        panel_specs = [
            (axes[0, 0], "ann_vol", "ann_cost_drag"),
            (axes[0, 1], "ann_vol", "ann_return"),
            (axes[1, 0], "hist_cvar_95", "ann_cost_drag"),
            (axes[1, 1], "hist_cvar_95", "ann_return"),
        ]
        for ax, x_col, y_col in panel_specs:
            ax.plot(
                champ[x_col] * 100.0,
                champ[y_col] * 100.0,
                marker="D",
                markersize=4.5,
                color=champ_color,
                linewidth=2.5,
                label=champ_label,
                zorder=6,
            )
            ax.scatter(
                float(star_row[x_col]) * 100.0,
                float(star_row[y_col]) * 100.0,
                marker="*",
                s=220,
                color="#ffd700",
                edgecolors="#b2182b",
                linewidths=1.2,
                label="Champion ρ=0.05",
                zorder=7,
            )
            ax.legend(fontsize=8.0, loc="best")
    else:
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

    short_labels_map = {
        "bear_2018": "2018熊市",
        "covid_divergence_2020": "2020分化",
        "dividend_alpha_2022_2023": "22-23红利",
        "rally_and_oos_2024_2026": "24-26OOS",
    }
    short_labels = [short_labels_map.get(r, r) for r in regime_names]
    axes[1, 0].set_title("四大行情区间的期货均仓 x_F", fontsize=11, fontweight="bold")
    axes[1, 0].set_xticks(x_idx)
    axes[1, 0].set_xticklabels(short_labels, fontsize=9)
    axes[1, 0].set_ylabel("平均权重 x_F")
    axes[1, 0].grid(True, axis="y", alpha=0.3)

    axes[1, 1].set_title("四大行情区间的认沽期权均仓 x_P", fontsize=11, fontweight="bold")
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

    # Right: 4-Regime MaxDD comparison for key strategies
    key_strats = [
        "No Hedge",
        "Dynamic Beta-Delta",
        "Chronos-Bolt + MV",
        "Chronos-Bolt + CVaR",
        "Chronos-Bolt + DRO-CVaR",
    ]
    regimes = ["bear_2018", "covid_divergence_2020", "dividend_alpha_2022_2023", "rally_and_oos_2024_2026"]
    short_regimes = ["2018熊市", "2020分化", "22-23红利", "24-26OOS"]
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
    ax2.set_title("四大压力区间各策略最大回撤对比", fontsize=11, fontweight="bold")
    ax2.grid(True, axis="y", alpha=0.3)
    ax2.legend(loc="upper right", fontsize=8, framealpha=0.92)

    fig.suptitle("图4：交易摩擦敏感性分析与四大压力区间表现", fontsize=13, fontweight="bold", y=1.02)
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

    fig.suptitle("图6：M6d 股指期货标的对比实验 (IH vs IF vs IH+IF + 50ETF Put)", fontsize=13, fontweight="bold", y=1.02)
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def plot_vss_evpi_analysis(
    daily_cvar_df: pd.DataFrame,
    daily_dro_df: pd.DataFrame,
    vss_summary_df: pd.DataFrame,
    realized_bt_df: pd.DataFrame,
    out_path: Path,
    model_name: str = "Chronos-2 LoRA",
) -> None:
    """Plot 3-panel 300-DPI Birge-Louveaux VSS/EVPI and EV vs RP realized comparison."""
    _configure_matplotlib()
    fig, axes = plt.subplots(1, 3, figsize=(18.0, 5.4), dpi=300)

    # Panel (a): Daily VSS_t (% 5d CVaR reduction) across 2018-2026
    ax0 = axes[0]
    dates = pd.to_datetime(daily_cvar_df["date"])
    vss_cvar = daily_cvar_df["vss"].to_numpy(dtype=float) * 100.0
    vss_dro = daily_dro_df["vss"].to_numpy(dtype=float) * 100.0
    ax0.plot(dates, vss_cvar, color="#d62728", linewidth=0.9, alpha=0.85, label="CVaR (ρ=0.00)")
    ax0.plot(dates, vss_dro, color="#1f77b4", linewidth=0.9, alpha=0.80, label="DRO-CVaR (ρ=0.05)")
    ax0.axhline(0.0, color="#333333", linewidth=0.7, linestyle="--")

    # Highlight crisis spikes (top peaks)
    peak_idx = int(np.argmax(vss_cvar))
    ax0.scatter(dates.iloc[peak_idx], vss_cvar[peak_idx], color="#b2182b", s=35, zorder=5)
    ax0.annotate(
        f"峰值 {vss_cvar[peak_idx]:.2f}%\n({dates.iloc[peak_idx].strftime('%Y-%m-%d')})",
        xy=(dates.iloc[peak_idx], vss_cvar[peak_idx]),
        xytext=(12, -18),
        textcoords="offset points",
        fontsize=7.5,
        color="#b2182b",
        arrowprops={"arrowstyle": "->", "color": "#b2182b", "lw": 0.8},
    )
    ax0.set_title(f"(a) {model_name} 逐日随机解价值 VSS_t", fontsize=10.5, fontweight="bold")
    ax0.set_ylabel("VSS_t = EEV_t - RP_t (% 5日CVaR)")
    ax0.set_xlabel("交易日期")
    ax0.grid(True, alpha=0.3)
    ax0.legend(fontsize=8.5, loc="upper right", frameon=True)

    # Panel (b): Birge-Louveaux Sandwich (WS <= RP <= EEV) across Full & 4 Regimes
    ax1 = axes[1]
    regimes = [
        ("full_sample", "全样本"),
        ("bear_2018", "2018熊市"),
        ("covid_divergence_2020", "2020分化"),
        ("dividend_alpha_2022_2023", "22-23红利"),
        ("rally_and_oos_2024_2026", "24-26OOS"),
    ]
    sub_b = vss_summary_df[
        (vss_summary_df["model"] == model_name) & (vss_summary_df["dro_rho"] == 0.0)
    ].set_index("regime")
    x_idx = np.arange(len(regimes))
    w = 0.25
    ws_vals = [float(sub_b.loc[r, "ws_mean"]) * 100.0 for r, _ in regimes]
    rp_vals = [float(sub_b.loc[r, "rp_mean"]) * 100.0 for r, _ in regimes]
    eev_vals = [float(sub_b.loc[r, "eev_mean"]) * 100.0 for r, _ in regimes]

    ax1.bar(x_idx - w, ws_vals, width=w, color="#2ca02c", label="WS (完全信息)")
    ax1.bar(x_idx, rp_vals, width=w, color="#1f77b4", label="RP (300情景随机解)")
    ax1.bar(x_idx + w, eev_vals, width=w, color="#ff7f0e", label="EEV (均值解评估)")
    for i, (ws_v, rp_v, eev_v) in enumerate(zip(ws_vals, rp_vals, eev_vals, strict=True)):
        vss_v = eev_v - rp_v
        evpi_v = rp_v - ws_v
        ax1.text(
            i,
            max(ws_v, rp_v, eev_v) + 0.08,
            f"VSS={vss_v:.2f}%\nEVPI={evpi_v:.2f}%",
            ha="center",
            va="bottom",
            fontsize=6.8,
        )
    ax1.set_xticks(x_idx)
    ax1.set_xticklabels([lbl for _, lbl in regimes], fontsize=8.5, rotation=15, ha="right")
    ax1.set_ylim(0.0, max(eev_vals) * 1.25)
    ax1.set_ylabel("5日目标函数值 (% CVaR+摩擦)")
    ax1.set_title("(b) Birge-Louveaux 三明治不等式 (WS ≤ RP ≤ EEV)", fontsize=10.5, fontweight="bold")
    ax1.grid(True, axis="y", alpha=0.3)
    ax1.legend(fontsize=8.0, loc="upper left", frameon=True)

    # Panel (c): Realized 2018-2026 & Strict OOS Sharpe / MaxDD (EV vs RP vs No Hedge)
    ax2 = axes[2]
    comp_rows = [
        ("No Hedge", "No Hedge"),
        (f"{model_name} EV (ρ=0.05)", "EV (ρ=0.05)"),
        (f"{model_name} RP (ρ=0.05)", "RP (ρ=0.05)"),
        (f"{model_name} EV (ρ=0.00)", "EV (ρ=0.00)"),
        (f"{model_name} RP (ρ=0.00)", "RP (ρ=0.00)"),
    ]
    full_r = realized_bt_df[realized_bt_df["sample"] == "full_sample"].set_index("strategy")
    oos_r = realized_bt_df[realized_bt_df["sample"] == "strict_oos"].set_index("strategy")

    labels_c = [lbl for _, lbl in comp_rows]
    xc = np.arange(len(labels_c))
    wc = 0.34
    sh_full = [float(full_r.loc[k, "sharpe"]) for k, _ in comp_rows]
    sh_oos = [float(oos_r.loc[k, "sharpe"]) for k, _ in comp_rows]
    dd_full = [abs(float(full_r.loc[k, "max_drawdown"])) * 100.0 for k, _ in comp_rows]

    b1 = ax2.bar(xc - wc / 2, sh_full, width=wc, color="#4c72b0", label="2018–2026 Sharpe")
    ax2.bar(xc + wc / 2, sh_oos, width=wc, color="#dd8452", label="严格OOS Sharpe")
    ax2.axhline(0.0, color="#333333", linewidth=0.8)
    for bar, dd_v in zip(b1, dd_full, strict=True):
        ax2.text(
            bar.get_x() + bar.get_width() / 2,
            max(bar.get_height(), 0.0) + 0.02,
            f"DD:{dd_v:.1f}%",
            ha="center",
            va="bottom",
            fontsize=6.8,
            color="#333333",
        )
    ax2.set_xticks(xc)
    ax2.set_xticklabels(labels_c, fontsize=8.0, rotation=18, ha="right")
    ax2.set_ylim(min(0.0, min(sh_full + sh_oos)) - 0.08, max(sh_full + sh_oos) * 1.22)
    ax2.set_ylabel("年化 Sharpe 比率")
    ax2.set_title("(c) 确定性均值解 (EV) vs 随机解 (RP) 实盘表现", fontsize=10.5, fontweight="bold")
    ax2.grid(True, axis="y", alpha=0.3)
    ax2.legend(fontsize=8.0, loc="upper left", frameon=True)

    fig.suptitle(
        f"图8：随机规划价值 (VSS / EVPI) 与确定性均值解实盘对比 ({model_name})",
        fontsize=13,
        fontweight="bold",
        y=1.02,
    )
    fig.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_path, dpi=300, bbox_inches="tight")
    plt.close(fig)
