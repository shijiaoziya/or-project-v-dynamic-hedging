"""Batch 10 (atlas_100 .. atlas_108): Ch 5.3–5.4 Empirical Backtest & Master Atlas.

Generates 9 crisp single-concept 1x1 PNGs into `docs/figures/` using real empirical
data from `champion_v3_daily.parquet`, `market_panel.parquet`, and `outputs/tables/`.
"""

from __future__ import annotations

from pathlib import Path

import matplotlib.dates as mdates
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.patches import FancyBboxPatch

from scripts.visual_atlas.tv_engine import (
    BG,
    BG_3B1B,
    BLUE,
    DOWN,
    FIG_DIR,
    GOLD,
    GRID,
    GRID_3B1B,
    MUTED,
    MUTED_3B1B,
    OUTPUTS_DIR,
    PANEL,
    PURPLE,
    TEXT,
    TEXT_3B1B,
    UP,
    load_champion_daily,
    load_market_panel,
    load_summary_tables,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
)


def _merge_champion_and_spot() -> pd.DataFrame:
    """Merge `champion_v3_daily` with `market_panel` spot returns and nav."""
    cd = load_champion_daily().copy()
    mp = load_market_panel()[["date", "nav_spot", "simple_ret_1d_spot"]].copy()
    df = cd.merge(mp, on="date", how="left").sort_values("date").reset_index(drop=True)
    return df


def fig_100_full_nav_curves() -> Path:
    """atlas_100: 2018-2026 full-sample cumulative NAV curves + drawdown shading."""
    df = _merge_champion_and_spot()
    tbls = load_summary_tables()
    summary = tbls["summary"]
    champ_row = summary[
        (summary["strategy"] == "Champion_v3_LA_Hyst") & (summary["sample"] == "Full_2018_2026")
    ].iloc[0]
    nh_row = summary[
        (summary["strategy"] == "No_Hedge") & (summary["sample"] == "Full_2018_2026")
    ].iloc[0]

    dates = df["date"]
    nav_c = df["nav"].to_numpy(dtype=float)
    # Normalize nav_spot to 1.0 on 2018-01-02 (including day-0 return consistency)
    nav_u = (1.0 + df["simple_ret_1d_spot"].to_numpy(dtype=float)).cumprod()
    dd_c = nav_c / np.maximum.accumulate(nav_c) - 1.0

    fig, ax = setup_tv_canvas(
        title="2018–2026 累计净值对比",
        subtitle="1,995 交易日 · 实证回测 (红利ETF)",
    )
    fig.subplots_adjust(top=0.82, bottom=0.12, left=0.07, right=0.90)

    # Underwater drawdown shading rising cleanly from the bottom strip
    ax_dd = ax.twinx()
    ax_dd.fill_between(dates, 0.0, np.abs(dd_c) * 100.0, color=DOWN, alpha=0.18, linewidth=0.0)
    ax_dd.set_ylim(0.0, 85.0)
    ax_dd.set_yticks([])
    for sp in ax_dd.spines.values():
        sp.set_visible(False)

    ax.plot(
        dates,
        nav_u,
        color="#8a93a6",
        linewidth=1.5,
        linestyle="--",
        label=f"未对冲  {nh_row['ann_return']*100:+.2f}% / SR {nh_row['sharpe']:.3f}",
        zorder=3,
    )
    ax.plot(
        dates,
        nav_c,
        color=UP,
        linewidth=2.3,
        label=f"本文模型  {champ_row['ann_return']*100:+.2f}% / SR {champ_row['sharpe']:.3f}",
        zorder=4,
    )
    ax.fill_between(
        dates,
        nav_u,
        nav_c,
        where=nav_c >= nav_u,
        color=UP,
        alpha=0.10,
        interpolate=True,
    )

    ax.axhline(1.0, color=GRID, linewidth=0.9, linestyle=":")
    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_ylabel("累计净值", color=TEXT)
    ax.yaxis.tick_right()
    ax.yaxis.set_label_position("left")

    # End-point value tags
    ax.annotate(
        f"{nav_c[-1]:.2f}",
        xy=(dates.iloc[-1], nav_c[-1]),
        xytext=(6, 2),
        textcoords="offset points",
        color=UP,
        fontsize=9.5,
        fontweight="bold",
    )
    ax.annotate(
        f"{nav_u[-1]:.2f}",
        xy=(dates.iloc[-1], nav_u[-1]),
        xytext=(6, -4),
        textcoords="offset points",
        color="#94a3b8",
        fontsize=9.0,
    )

    from matplotlib.patches import Patch

    handles, labels = ax.get_legend_handles_labels()
    handles.append(Patch(facecolor=DOWN, alpha=0.35, edgecolor="none"))
    labels.append("底部阴影: 本文模型动态回撤")
    leg = ax.legend(
        handles,
        labels,
        loc="upper left",
        frameon=True,
        facecolor=BG,
        edgecolor=GRID,
        labelcolor=TEXT,
        fontsize=9.5,
    )
    leg.get_frame().set_alpha(0.92)
    return save_fig(fig, FIG_DIR / "atlas_100_full_nav_curves_2018_2026.png")


def fig_101_oos_nav_and_sleep() -> Path:
    """atlas_101: 2024-2026 strict OOS NAV curves with 98.0% silent sleep highlight."""
    df = _merge_champion_and_spot()
    oos = df[df["is_strict_oos"] == True].copy().reset_index(drop=True)

    dates = oos["date"]
    nav_c = (1.0 + oos["net_ret"].to_numpy(dtype=float)).cumprod()
    nav_u = (1.0 + oos["simple_ret_1d_spot"].to_numpy(dtype=float)).cumprod()
    is_sleep = (oos["x_fut"].abs() < 1e-6) & (oos["x_put"].abs() < 1e-6)
    sleep_pct = float(is_sleep.mean() * 100.0)

    tbls = load_summary_tables()
    summary = tbls["summary"]
    champ_oos = summary[
        (summary["strategy"] == "Champion_v3_LA_Hyst") & (summary["sample"] == "OOS_2024_2026")
    ].iloc[0]
    nh_oos = summary[
        (summary["strategy"] == "No_Hedge") & (summary["sample"] == "OOS_2024_2026")
    ].iloc[0]

    fig, ax = setup_tv_canvas(
        title="2024–2026 样本外净值与静默休眠",
        subtitle=f"严格样本外 (538日) · 静默休眠 {sleep_pct:.1f}%",
    )
    fig.subplots_adjust(top=0.82, bottom=0.12, left=0.07, right=0.90)

    # Highlight sleep regions vs rare active hedge windows
    ax.axvspan(dates.iloc[0], dates.iloc[-1], color=GOLD, alpha=0.05, zorder=0)
    active_dates = dates[~is_sleep]
    for d in active_dates:
        ax.axvline(d, color=BLUE, alpha=0.22, linewidth=1.2, zorder=1)

    ax.plot(
        dates,
        nav_u,
        color="#8a93a6",
        linewidth=1.6,
        linestyle="--",
        label=f"未对冲  {nh_oos['ann_return']*100:+.2f}% / SR {nh_oos['sharpe']:.3f}",
        zorder=3,
    )
    ax.plot(
        dates,
        nav_c,
        color=UP,
        linewidth=2.4,
        label=f"本文模型  {champ_oos['ann_return']*100:+.2f}% / SR {champ_oos['sharpe']:.3f}",
        zorder=4,
    )

    ax.axhline(1.0, color=GRID, linewidth=0.9, linestyle=":")
    ax.xaxis.set_major_locator(mdates.MonthLocator(interval=3))
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y-%m"))
    ax.set_ylabel("样本外净值", color=TEXT)
    ax.yaxis.tick_right()
    ax.yaxis.set_label_position("left")

    ax.annotate(
        f"{nav_c[-1]:.2f}",
        xy=(dates.iloc[-1], nav_c[-1]),
        xytext=(6, 2),
        textcoords="offset points",
        color=UP,
        fontsize=9.5,
        fontweight="bold",
    )
    ax.annotate(
        f"{nav_u[-1]:.2f}",
        xy=(dates.iloc[-1], nav_u[-1]),
        xytext=(6, -5),
        textcoords="offset points",
        color="#94a3b8",
        fontsize=9.0,
    )

    # Sleep badge
    ax.text(
        0.50,
        0.10,
        f"静默休眠区 {sleep_pct:.1f}%  |  仅 {100.0 - sleep_pct:.1f}% 日期触发对冲",
        transform=ax.transAxes,
        ha="center",
        va="center",
        fontsize=9.5,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.35", "facecolor": BG, "edgecolor": GOLD, "alpha": 0.9},
    )

    leg = ax.legend(
        loc="upper left",
        frameon=True,
        facecolor=BG,
        edgecolor=GRID,
        labelcolor=TEXT,
        fontsize=9.5,
    )
    leg.get_frame().set_alpha(0.92)
    return save_fig(fig, FIG_DIR / "atlas_101_oos_nav_and_sleep_2024_2026.png")


def fig_102_ablation_sharpe_ladder() -> Path:
    """atlas_102: Progressive module ablation Sharpe ratio ladder."""
    tbls = load_summary_tables()
    s = tbls["summary"]

    sr_unhedged = float(
        s[(s["strategy"] == "No_Hedge") & (s["sample"] == "Full_2018_2026")]["sharpe"].iloc[0]
    )
    sr_base = float(
        s[(s["strategy"] == "v2_Chronos2_LoRA_DRO_CVaR") & (s["sample"] == "Full_2018_2026")][
            "sharpe"
        ].iloc[0]
    )
    sr_champ = float(
        s[(s["strategy"] == "Champion_v3_LA_Hyst") & (s["sample"] == "Full_2018_2026")][
            "sharpe"
        ].iloc[0]
    )
    sr_oos = float(
        s[(s["strategy"] == "Champion_v3_LA_Hyst") & (s["sample"] == "OOS_2024_2026")][
            "sharpe"
        ].iloc[0]
    )

    labels = ["未对冲", "基础对冲", "本文模型", "严格样本外"]
    vals = [sr_unhedged, sr_base, sr_champ, sr_oos]
    colors = ["#64748b", BLUE, UP, GOLD]

    fig, ax = setup_3b1b_canvas(
        title="渐进式模块消融夏普阶梯",
        subtitle="全样本 (2018–2026) → 严格样本外 (2024–2026)",
    )
    fig.subplots_adjust(top=0.82, bottom=0.14, left=0.09, right=0.95)

    x = np.arange(len(labels))
    bars = ax.bar(x, vals, width=0.52, color=colors, edgecolor="none", zorder=3)

    for i, (bar, v) in enumerate(zip(bars, vals)):
        ax.text(
            bar.get_x() + bar.get_width() / 2.0,
            v + 0.025,
            f"{v:.3f}",
            ha="center",
            va="bottom",
            fontsize=11.5,
            fontweight="bold",
            color=colors[i] if i >= 2 else TEXT_3B1B,
        )
        if i > 0:
            diff = vals[i] - vals[i - 1]
            mid_x = (x[i - 1] + x[i]) / 2.0
            top_y = max(vals[i - 1], vals[i]) + 0.10
            ax.annotate(
                "",
                xy=(x[i] - 0.12, vals[i] + 0.06),
                xytext=(x[i - 1] + 0.12, vals[i - 1] + 0.06),
                arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.4, "ls": "--"},
            )
            ax.text(
                mid_x,
                top_y - 0.01,
                f"+{diff:.3f}",
                ha="center",
                va="bottom",
                fontsize=9.0,
                fontweight="bold",
                color=GOLD,
            )

    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=10.5, fontweight="bold", color=TEXT_3B1B)
    ax.set_ylim(0.0, 1.08)
    ax.set_ylabel("年化夏普比率 (SR)", color=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_102_ablation_sharpe_ladder.png")


def fig_103_four_regimes_comparison() -> Path:
    """atlas_103: Four historical market regimes annual return & max drawdown comparison."""
    df = _merge_champion_and_spot()
    regimes = [
        ("2018熊市", "2018-01-01", "2018-12-31"),
        ("2020疫情", "2020-01-01", "2020-12-31"),
        ("2022-23震荡", "2022-01-01", "2023-12-31"),
        ("2024-26样本外", "2024-01-01", "2026-12-31"),
    ]

    names, c_cagr, u_cagr, c_mdd, u_mdd = [], [], [], [], []
    for name, d0, d1 in regimes:
        sub = df[(df["date"] >= d0) & (df["date"] <= d1)]
        n = len(sub)
        nc = (1.0 + sub["net_ret"].to_numpy(dtype=float)).cumprod()
        nu = (1.0 + sub["simple_ret_1d_spot"].to_numpy(dtype=float)).cumprod()
        names.append(name)
        c_cagr.append((nc[-1] ** (252.0 / n) - 1.0) * 100.0)
        u_cagr.append((nu[-1] ** (252.0 / n) - 1.0) * 100.0)
        c_mdd.append((nc / np.maximum.accumulate(nc) - 1.0).min() * 100.0)
        u_mdd.append((nu / np.maximum.accumulate(nu) - 1.0).min() * 100.0)

    fig, ax = setup_tv_canvas(
        title="四大历史周期收益与回撤对比",
        subtitle="本文模型 vs 未对冲 · 上方=年化收益(%) · 下方=最大回撤(%)",
    )
    fig.subplots_adjust(top=0.82, bottom=0.14, left=0.08, right=0.96)

    x = np.arange(len(names))
    w = 0.34

    # Annual return bars
    b1 = ax.bar(x - w / 2, c_cagr, width=w, color=UP, label="本文模型 年化收益", zorder=3)
    b2 = ax.bar(x + w / 2, u_cagr, width=w, color="#64748b", label="未对冲 年化收益", zorder=3)

    # Max drawdown bars (plotted downward with translucent/hatched style)
    b3 = ax.bar(
        x - w / 2,
        c_mdd,
        width=w,
        color=DOWN,
        alpha=0.55,
        edgecolor=DOWN,
        linewidth=1.2,
        label="本文模型 最大回撤",
        zorder=2,
    )
    b4 = ax.bar(
        x + w / 2,
        u_mdd,
        width=w,
        color="#475569",
        alpha=0.45,
        edgecolor="#94a3b8",
        linewidth=1.0,
        hatch="//",
        label="未对冲 最大回撤",
        zorder=2,
    )

    for bar, v in list(zip(b1, c_cagr)) + list(zip(b2, u_cagr)):
        offset = 0.8 if v >= 0 else -2.2
        ax.text(
            bar.get_x() + bar.get_width() / 2.0,
            v + offset,
            f"{v:+.1f}%",
            ha="center",
            va="bottom" if v >= 0 else "top",
            fontsize=8.2,
            fontweight="bold",
            color=TEXT,
        )

    for bar, v in list(zip(b3, c_mdd)) + list(zip(b4, u_mdd)):
        # Avoid overlapping with negative 2018 CAGR text
        y_pos = v - 0.8
        ax.text(
            bar.get_x() + bar.get_width() / 2.0,
            y_pos,
            f"{v:.1f}%",
            ha="center",
            va="top",
            fontsize=8.0,
            color=MUTED if bar in b4 else DOWN,
        )

    ax.axhline(0.0, color=TEXT, linewidth=0.9, alpha=0.6)
    ax.set_xticks(x)
    ax.set_xticklabels(names, fontsize=10.0, fontweight="bold", color=TEXT)
    ax.set_ylim(-29.0, 25.0)
    ax.set_ylabel("百分比 (%)", color=TEXT)
    ax.legend(
        loc="upper left",
        ncol=2,
        frameon=True,
        facecolor=BG,
        edgecolor=GRID,
        labelcolor=TEXT,
        fontsize=8.5,
    )
    return save_fig(fig, FIG_DIR / "atlas_103_four_regimes_bar_comparison.png")


def fig_104_vss_1995d_validation() -> Path:
    """atlas_104: Birge-Louveaux theoretical validation (0/1,995 violations) & 2020 VSS spike."""
    tbls = load_summary_tables()
    vss = tbls["vss_summary"]

    full = vss[vss["slice"] == "full_sample"].iloc[0]
    reg_order = [
        ("2018熊市", "bear_2018"),
        ("2020疫情", "covid_divergence_2020"),
        ("2022-23震荡", "dividend_alpha_2022_2023"),
        ("2024-26样本外", "rally_and_oos_2024_2026"),
    ]
    reg_labels = [lbl for lbl, _ in reg_order]
    reg_vss = [float(vss[vss["slice"] == key]["vss_mean"].iloc[0]) * 100.0 for _, key in reg_order]

    fig, ax = setup_3b1b_canvas(
        title="Birge–Louveaux 随机规划理论验证",
        subtitle="1,995 交易日 · 严格满足 WS ≤ RP ≤ EEV · 0 / 1,995 违约",
    )
    fig.subplots_adjust(top=0.82, bottom=0.14, left=0.09, right=0.95)

    x = np.arange(len(reg_labels))
    bar_colors = [BLUE, UP, "#64748b", "#64748b"]
    bars = ax.bar(x, reg_vss, width=0.48, color=bar_colors, zorder=3)
    ax.plot(x, reg_vss, color=GOLD, marker="o", linewidth=1.8, markersize=7, zorder=4)

    for i, (bar, v) in enumerate(zip(bars, reg_vss)):
        bx = bar.get_x() + bar.get_width() / 2.0
        if i == 2:
            ax.text(
                bx + 0.08,
                v + 0.03,
                f"{v:.2f}%",
                ha="left",
                va="bottom",
                fontsize=10.5,
                fontweight="bold",
                color=TEXT_3B1B,
                bbox={"boxstyle": "round,pad=0.18", "facecolor": BG_3B1B, "edgecolor": "none", "alpha": 0.85},
                zorder=5,
            )
        else:
            ax.text(
                bx,
                v + 0.025,
                f"{v:.2f}%",
                ha="center",
                va="bottom",
                fontsize=10.5,
                fontweight="bold",
                color=UP if i == 1 else TEXT_3B1B,
            )

    # Highlight 2020 crisis VSS spike
    ax.annotate(
        "2020 危机脉冲\nVSS = 0.63%",
        xy=(1, reg_vss[1]),
        xytext=(1.60, 0.44),
        color=UP,
        fontsize=9.5,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.6},
    )

    # Full-sample Birge-Louveaux inequality summary pill
    ws_pct = float(full["ws_mean"]) * 100.0
    rp_pct = float(full["rp_mean"]) * 100.0
    eev_pct = float(full["eev_mean"]) * 100.0
    vss_pct = float(full["vss_mean"]) * 100.0
    n_viol = int(full["n_violations_ws_rp"]) + int(full["n_violations_rp_eev"])

    summary_txt = (
        f"全样本均值:  WS = {ws_pct:.2f}%  ≤  RP = {rp_pct:.2f}%  ≤  EEV = {eev_pct:.2f}%\n"
        f"VSS = {vss_pct:.2f}%   |   违约次数: {n_viol} / 1,995"
    )
    ax.text(
        0.97,
        0.86,
        summary_txt,
        transform=ax.transAxes,
        ha="right",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.45", "facecolor": BG, "edgecolor": GOLD, "alpha": 0.92},
    )

    ax.set_xticks(x)
    ax.set_xticklabels(reg_labels, fontsize=10.0, fontweight="bold", color=TEXT_3B1B)
    ax.set_ylim(0.0, 0.86)
    ax.set_ylabel("随机规划价值 VSS (%)", color=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_104_vss_1995d_0violations.png")


def fig_105_margin_and_adv_capacity() -> Path:
    """atlas_105: 100M account 8-year real margin usage trajectory + ADV/capacity callout."""
    df = load_champion_daily()
    tbls = load_summary_tables()
    mstats = tbls["margin_stats"]

    dates = df["date"]
    margin_pct = df["margin_usage"].to_numpy(dtype=float) * 100.0
    mean_pct = float(mstats["mean_margin_usage"]) * 100.0
    max_pct = float(mstats["max_margin_usage"]) * 100.0
    limit_pct = float(mstats["margin_limit"]) * 100.0
    adv_max_pct = float(mstats["max_adv_participation"]) * 100.0

    fig, ax = setup_tv_canvas(
        title="1亿元账户 8年保证金占用率轨迹",
        subtitle=f"均值 {mean_pct:.2f}% · 峰值 {max_pct:.2f}% · 0 次触及 30% 红线",
    )
    fig.subplots_adjust(top=0.82, bottom=0.12, left=0.07, right=0.95)

    ax.fill_between(dates, 0.0, margin_pct, color=BLUE, alpha=0.30, zorder=2)
    ax.plot(dates, margin_pct, color=BLUE, linewidth=1.2, label="保证金占用率", zorder=3)

    ax.axhline(
        limit_pct,
        color=UP,
        linestyle="--",
        linewidth=1.8,
        label=f"{limit_pct:.0f}% 风控红线",
        zorder=4,
    )
    ax.axhline(
        mean_pct,
        color=GOLD,
        linestyle=":",
        linewidth=1.5,
        label=f"8年均值 {mean_pct:.2f}%",
        zorder=4,
    )

    peak_idx = int(np.argmax(margin_pct))
    ax.scatter([dates.iloc[peak_idx]], [margin_pct[peak_idx]], color=UP, s=45, zorder=5)
    ax.annotate(
        f"峰值 {max_pct:.2f}%",
        xy=(dates.iloc[peak_idx], margin_pct[peak_idx]),
        xytext=(18, 10),
        textcoords="offset points",
        color=UP,
        fontsize=9.5,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.2},
    )

    ax.text(
        0.98,
        0.84,
        f"ADV峰值 {adv_max_pct:.2f}% << 10%\n容量 3.50亿~9.59亿",
        transform=ax.transAxes,
        ha="right",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.4", "facecolor": BG, "edgecolor": GOLD, "alpha": 0.92},
    )

    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_ylim(0.0, 34.0)
    ax.set_ylabel("保证金占用率 (%)", color=TEXT)
    ax.legend(
        loc="upper left",
        frameon=True,
        facecolor=BG,
        edgecolor=GRID,
        labelcolor=TEXT,
        fontsize=9.0,
    )
    return save_fig(fig, FIG_DIR / "atlas_105_margin_and_adv_capacity.png")


def fig_106_plateau_sensitivity_heatmap() -> Path:
    """atlas_106: ±20% parameter plateau sensitivity heatmap (0.576–0.614, zero cliff)."""
    tbls = load_summary_tables()
    p = tbls["plateau"]
    full = p[p["sample"] == "Full_2018_2026"].set_index("label")

    # Build clean 2D plateau matrix from real measured rows in champion_v3_plateau.csv
    # Axis 1 (rows): Loss-aversion weight w_10d; Axis 2 (cols): Hysteresis band scale
    # Measured cross-hair around Champion_v3 (w=0.75, band=基准 0.15/0.20)
    col_labels = ["-33%\n(0.10/0.15)", "-20%\n(0.12/0.16)", "基准\n(0.15/0.20)", "+20%\n(0.18/0.24)", "无滞回"]
    row_labels = ["w = 0.50", "w = 0.60", "w = 0.75 (基准)", "w = 0.90"]

    grid = np.full((4, 5), np.nan)
    grid[0, 2] = float(full.loc["LA_w50_ChampHyst", "sharpe"])
    grid[1, 2] = float(full.loc["LA_w60_ChampHyst", "sharpe"])
    grid[2, 0] = float(full.loc["LA_w75_Hyst_10_02_15_03", "sharpe"])
    grid[2, 1] = float(full.loc["LA_w75_Hyst_12_024_16_024", "sharpe"])
    grid[2, 2] = float(full.loc["Champion_v3_w75_Hyst_15_03_20_03", "sharpe"])
    grid[2, 3] = float(full.loc["LA_w75_Hyst_18_036_24_036", "sharpe"])
    grid[2, 4] = float(full.loc["LA_w75_NoHyst", "sharpe"])
    grid[3, 2] = float(full.loc["LA_w90_ChampHyst", "sharpe"])

    fig, ax = setup_tv_canvas(
        title="±20% 参数网格平稳高原热力图",
        subtitle="全样本夏普比率 · 全部实测单元稳定于 0.576–0.614 (零悬崖)",
    )
    fig.subplots_adjust(top=0.80, bottom=0.16, left=0.16, right=0.90)

    cmap = plt.get_cmap("YlOrRd").copy()
    cmap.set_bad(color=PANEL)
    im = ax.imshow(np.ma.masked_invalid(grid), cmap=cmap, vmin=0.55, vmax=0.625, aspect="auto")

    for r in range(grid.shape[0]):
        for c in range(grid.shape[1]):
            val = grid[r, c]
            if np.isnan(val):
                ax.text(c, r, "—", ha="center", va="center", color=GRID, fontsize=11.0)
                continue
            is_center = r == 2 and c == 2
            ax.text(
                c,
                r,
                f"{val:.3f}" + ("\n★ 基准" if is_center else ""),
                ha="center",
                va="center",
                color="#0f172a",
                fontsize=10.5 if is_center else 10.0,
                fontweight="bold",
            )
            if is_center:
                rect = plt.Rectangle(
                    (c - 0.5, r - 0.5), 1, 1, fill=False, edgecolor=GOLD, linewidth=2.6
                )
                ax.add_patch(rect)

    cbar = fig.colorbar(im, ax=ax, fraction=0.035, pad=0.03)
    cbar.ax.tick_params(colors=MUTED, labelsize=8.5)
    cbar.set_label("年化夏普比率 (SR)", color=TEXT, fontsize=9.5)

    ax.set_xticks(np.arange(len(col_labels)))
    ax.set_xticklabels(col_labels, fontsize=9.5, color=TEXT, fontweight="bold")
    ax.set_yticks(np.arange(len(row_labels)))
    ax.set_yticklabels(row_labels, fontsize=9.5, color=TEXT, fontweight="bold")
    ax.grid(False)
    return save_fig(fig, FIG_DIR / "atlas_106_plateau_sensitivity_heatmap.png")


def fig_107_pbo_logit_and_dsr() -> Path:
    """atlas_107: 12,870 CSCV-PBO & DSR anti-overfitting statistical audit."""
    g5 = pd.read_csv(OUTPUTS_DIR / "tables" / "champion_v3_gate5_audit.csv")
    champ = g5[g5["trial"] == "v3_Champion_v3_w75_Hyst_15_03_20_03"].iloc[0]

    pbo_val = 0.3571
    dsr_val = float(champ["dsr"])
    psr_val = float(champ["psr"])
    sr_val = float(champ["sr_ann"])

    fig, ax = setup_3b1b_canvas(
        title="统计防过拟合审计 (CSCV-PBO & DSR)",
        subtitle=f"12,870 次组合交叉验证 · PBO = {pbo_val:.4f} < 0.50 · DSR = {dsr_val:.4f}",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.20, right=0.92)

    metrics = [
        ("CSCV-PBO (越低越好)", pbo_val, 0.50, DOWN, f"{pbo_val:.4f}  (< 0.50 红线)"),
        ("DSR 紧缩夏普概率", dsr_val, 0.50, UP, f"{dsr_val:.4f}  (> 0.50 稳健)"),
        ("PSR 概率夏普比率", psr_val, 0.95, GOLD, f"{psr_val:.4f}  (p={float(champ['p_value']):.3f})"),
        ("本文模型年化 SR", sr_val, 0.50, BLUE, f"{sr_val:.3f}"),
    ]

    y = np.arange(len(metrics))[::-1]
    ax.barh(y, [1.0] * len(metrics), height=0.45, color=GRID_3B1B, alpha=0.55, zorder=1)
    for yi, (_, val, thresh, col, txt) in zip(y, metrics):
        ax.barh(yi, val, height=0.45, color=col, alpha=0.88, zorder=2)
        ax.plot([thresh, thresh], [yi - 0.30, yi + 0.30], color="#ffffff", ls="--", lw=1.5, zorder=3)
        if val < 0.50:
            tx, ha = max(val, thresh) + 0.025, "left"
        elif val < 0.72:
            tx, ha = val + 0.025, "left"
        else:
            tx, ha = min(val, thresh) - 0.055, "right"
        ax.text(
            tx,
            yi,
            txt,
            va="center",
            ha=ha,
            fontsize=10.0,
            fontweight="bold",
            color="#ffffff",
            zorder=4,
        )

    ax.set_yticks(y)
    ax.set_yticklabels([m[0] for m in metrics], fontsize=10.0, fontweight="bold", color=TEXT_3B1B)
    ax.set_xlim(0.0, 1.05)
    ax.set_xlabel("统计指标数值 / 概率", color=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_107_pbo_logit_and_dsr.png")


def fig_108_master_five_stage_atlas() -> Path:
    """atlas_108: Master 5-stage visual closure diagram (1 标的 -> 2 预测 -> 3 优化 -> 4 核算 -> 5 实证)."""
    fig, ax = setup_3b1b_canvas(
        title="全书五阶段实证闭环总览",
        subtitle="1 标的 → 2 预测 → 3 优化 → 4 核算 → 5 实证",
    )
    fig.subplots_adjust(top=0.82, bottom=0.08, left=0.03, right=0.97)
    ax.set_xlim(0.0, 100.0)
    ax.set_ylim(0.0, 60.0)
    ax.set_xticks([])
    ax.set_yticks([])
    ax.grid(False)
    for sp in ax.spines.values():
        sp.set_visible(False)

    stages = [
        ("1 标的", "510880 + 期权", "1,995 交易日", BLUE),
        ("2 预测", "Chronos-2 LoRA", "10日条件分布", PURPLE),
        ("3 优化", "两期DRO + 滞回", "98.0% 休眠", GOLD),
        ("4 核算", "真实保证金与费率", "0 / 1,995 违约", DOWN),
        ("5 实证", "SR 0.614 → 0.887", "DSR 0.6959", UP),
    ]

    xs = [10.0, 30.0, 50.0, 70.0, 90.0]
    box_w, box_h = 16.5, 32.0
    cy = 31.0

    for i, ((title_s, line1, line2, col), cx) in enumerate(zip(stages, xs)):
        box = FancyBboxPatch(
            (cx - box_w / 2, cy - box_h / 2),
            box_w,
            box_h,
            boxstyle="round,pad=0.6,rounding_size=2.2",
            facecolor=PANEL,
            edgecolor=col,
            linewidth=2.2,
            zorder=3,
        )
        ax.add_patch(box)

        # Stage badge header
        ax.text(
            cx,
            cy + 9.5,
            title_s,
            ha="center",
            va="center",
            fontsize=12.5,
            fontweight="bold",
            color=col,
            zorder=4,
        )
        ax.plot([cx - 6.0, cx + 6.0], [cy + 4.5, cy + 4.5], color=GRID_3B1B, lw=1.2, zorder=4)
        ax.text(
            cx,
            cy - 1.5,
            line1,
            ha="center",
            va="center",
            fontsize=9.5,
            fontweight="bold",
            color=TEXT_3B1B,
            zorder=4,
        )
        ax.text(
            cx,
            cy - 9.0,
            line2,
            ha="center",
            va="center",
            fontsize=9.5,
            fontweight="bold",
            color=GOLD if i == 2 else col,
            zorder=4,
        )

        if i < len(stages) - 1:
            ax.annotate(
                "",
                xy=(xs[i + 1] - box_w / 2 - 0.8, cy),
                xytext=(cx + box_w / 2 + 0.8, cy),
                arrowprops={"arrowstyle": "-|>,head_width=0.45,head_length=0.6", "color": MUTED_3B1B, "lw": 2.0},
                zorder=2,
            )

    ax.text(
        50.0,
        7.5,
        "全样本年化 +8.73% (SR 0.614)  |  样本外年化 +13.61% (SR 0.887)  |  PBO 0.3571 < 0.50",
        ha="center",
        va="center",
        fontsize=10.0,
        fontweight="bold",
        color=TEXT_3B1B,
        bbox={"boxstyle": "round,pad=0.45", "facecolor": BG, "edgecolor": GRID_3B1B},
    )
    return save_fig(fig, FIG_DIR / "atlas_108_master_five_stage_atlas.png")


def build_all() -> list[Path]:
    """Generate all 9 Batch-10 empirical atlas figures and return their paths."""
    return [
        fig_100_full_nav_curves(),
        fig_101_oos_nav_and_sleep(),
        fig_102_ablation_sharpe_ladder(),
        fig_103_four_regimes_comparison(),
        fig_104_vss_1995d_validation(),
        fig_105_margin_and_adv_capacity(),
        fig_106_plateau_sensitivity_heatmap(),
        fig_107_pbo_logit_and_dsr(),
        fig_108_master_five_stage_atlas(),
    ]
