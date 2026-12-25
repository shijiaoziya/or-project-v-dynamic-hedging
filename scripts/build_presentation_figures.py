"""Build 6 publication-grade, minimalist vector figures for the 2SSP-style Beamer presentation.

Outputs in ``presentation/figures/``:
  - fig_p0_crisis_hook.{pdf,png}
  - fig_p1_nav_dd.{pdf,png}
  - fig_p2_frontier_robustness.{pdf,png}
  - fig_p3_calendar.{pdf,png}
  - fig_p4_vss_waterfall.{pdf,png}
  - fig_p5_ev_vs_rp.{pdf,png}
  - crisis_hook_stats.json
  - calendar_year_returns.csv
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import matplotlib as mpl
import matplotlib.dates as mdates
import matplotlib.patheffects as pe
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from hedging.backtest.engine import prepare_backtest_panel, run_backtest  # noqa: E402
from hedging.backtest.metrics import compute_backtest_summary  # noqa: E402
from hedging.config import load_config  # noqa: E402

# ---------------------------------------------------------------------------
# Professor Wang Visual Craft Palette & Global Style
# ---------------------------------------------------------------------------
NAVY = "#1F4E79"
CRIMSON = "#C0392B"
GREEN = "#2E9E5B"
AMBER = "#B45309"
SLATE = "#7F8C8D"
SLATE_LIGHT = "#9AA4AE"
BAR_GRAY = "#CBD5E1"
BAR_GRAY_EDGE = "#94A3B8"

FILL_NAVY = "#EEF4FA"
FILL_CRIMSON = "#FDF2F2"
FILL_AMBER = "#FEF8EC"
FILL_GREEN = "#E8F5EC"
SPINE_COLOR = "#222222"
GRID_COLOR = "#B0B0B0"

HALO_WHITE = [pe.withStroke(linewidth=3.4, foreground="white")]
HALO_THIN = [pe.withStroke(linewidth=2.4, foreground="white")]


def configure_style() -> None:
    """Configure publication-grade minimalist matplotlib defaults."""
    mpl.rcParams.update(
        {
            "pdf.fonttype": 42,
            "ps.fonttype": 42,
            "mathtext.fontset": "cm",
            "font.sans-serif": ["Microsoft YaHei", "SimHei", "DejaVu Sans"],
            "axes.unicode_minus": False,
            "axes.edgecolor": SPINE_COLOR,
            "axes.linewidth": 0.8,
            "axes.labelsize": 8.0,
            "axes.titlesize": 8.5,
            "xtick.labelsize": 7.2,
            "ytick.labelsize": 7.2,
            "xtick.color": SPINE_COLOR,
            "ytick.color": SPINE_COLOR,
            "legend.fontsize": 7.0,
            "figure.facecolor": "white",
            "axes.facecolor": "white",
            "savefig.facecolor": "white",
        }
    )


def style_single_axis(ax: plt.Axes) -> None:
    """Remove top/right spines and add ultra-light dashed grid."""
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(SPINE_COLOR)
    ax.spines["left"].set_linewidth(0.8)
    ax.spines["bottom"].set_color(SPINE_COLOR)
    ax.spines["bottom"].set_linewidth(0.8)
    ax.grid(True, linestyle="--", color=GRID_COLOR, alpha=0.35, linewidth=0.6, zorder=0)
    ax.set_axisbelow(True)


def style_dual_axis(ax_left: plt.Axes, ax_right: plt.Axes, left_color: str, right_color: str) -> None:
    """Style color-matched dual y-axes (ROI p45 style)."""
    ax_left.spines["top"].set_visible(False)
    ax_right.spines["top"].set_visible(False)
    ax_left.spines["right"].set_visible(False)
    ax_right.spines["left"].set_visible(False)

    ax_left.spines["left"].set_color(left_color)
    ax_left.spines["left"].set_linewidth(0.9)
    ax_left.spines["bottom"].set_color(SPINE_COLOR)
    ax_left.spines["bottom"].set_linewidth(0.8)
    ax_right.spines["right"].set_color(right_color)
    ax_right.spines["right"].set_linewidth(0.9)

    ax_left.tick_params(axis="y", colors=left_color)
    ax_left.yaxis.label.set_color(left_color)
    ax_right.tick_params(axis="y", colors=right_color)
    ax_right.yaxis.label.set_color(right_color)

    ax_left.grid(True, linestyle="--", color=GRID_COLOR, alpha=0.35, linewidth=0.6, zorder=0)
    ax_left.set_axisbelow(True)


def save_both(fig: plt.Figure, out_dir: Path, stem: str) -> None:
    """Save figure as vector PDF and 300-DPI PNG."""
    out_dir.mkdir(parents=True, exist_ok=True)
    pdf_path = out_dir / f"{stem}.pdf"
    png_path = out_dir / f"{stem}.png"
    fig.savefig(pdf_path, bbox_inches="tight", pad_inches=0.04)
    fig.savefig(png_path, dpi=300, bbox_inches="tight", pad_inches=0.04)
    plt.close(fig)


def callout_box(
    ax: plt.Axes,
    text: str,
    xy: tuple[Any, float],
    xytext: tuple[Any, float],
    ha: str = "left",
    va: str = "center",
    fontsize: float = 6.6,
    rad: float = 0.15,
) -> None:
    """Draw the signature pale-blue rounded callout box with clean thin arrow."""
    ax.annotate(
        text,
        xy=xy,
        xytext=xytext,
        ha=ha,
        va=va,
        fontsize=fontsize,
        color=NAVY,
        bbox=dict(
            boxstyle=f"round,pad=0.28",
            facecolor=FILL_NAVY,
            edgecolor=NAVY,
            linewidth=0.9,
        ),
        arrowprops=dict(
            arrowstyle="->,head_width=0.2,head_length=0.3",
            color=NAVY,
            linewidth=0.85,
            connectionstyle=f"arc3,rad={rad}",
        ),
        zorder=10,
    )


# ---------------------------------------------------------------------------
# Parity Verification & Data Loading
# ---------------------------------------------------------------------------
def run_mainline_and_verify_parity(
    cfg: dict[str, Any],
    panel: pd.DataFrame,
    options_df: pd.DataFrame,
    scen_lora: np.ndarray,
    tables_dir: Path,
) -> dict[str, pd.DataFrame]:
    """Run BacktestEngine on the 4 mainline strategies and assert exact parity."""
    bt_panel = prepare_backtest_panel(panel, options_df)
    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    alpha = float(cfg["optimization"]["default_alpha"])
    dro_rho = float(cfg["optimization"]["dro_rho_default"])

    curves = {
        "No Hedge": run_backtest(bt_panel, cfg, mode="no_hedge"),
        "Dynamic Beta-Delta": run_backtest(bt_panel, cfg, mode="beta_delta", full_panel=panel),
        "Chronos-2 LoRA + CVaR (rho=0)": run_backtest(
            bt_panel, cfg, mode="convex", scenarios=scen_lora, objective="cvar_lp", alpha=alpha, dro_rho=0.0
        ),
        "Chronos-2 LoRA + DRO-CVaR (rho=0.05)": run_backtest(
            bt_panel, cfg, mode="convex", scenarios=scen_lora, objective="cvar_lp", alpha=alpha, dro_rho=dro_rho
        ),
    }

    m5_df = pd.read_csv(tables_dir / "m5_strategy_summary.csv")
    m7_df = pd.read_csv(tables_dir / "m7_backtest_ablation.csv")

    checks = [
        ("No Hedge", m5_df, "strategy == 'No Hedge' & sample == 'full_sample'", "full"),
        ("No Hedge", m5_df, "strategy == 'No Hedge' & sample == 'strict_oos'", "oos"),
        ("Dynamic Beta-Delta", m5_df, "strategy == 'Dynamic Beta-Delta' & sample == 'full_sample'", "full"),
        ("Dynamic Beta-Delta", m5_df, "strategy == 'Dynamic Beta-Delta' & sample == 'strict_oos'", "oos"),
        (
            "Chronos-2 LoRA + CVaR (rho=0)",
            m7_df,
            "model == 'Chronos-2 LoRA' & optimizer == 'CVaR' & sample == 'common_2018_2026'",
            "full",
        ),
        (
            "Chronos-2 LoRA + CVaR (rho=0)",
            m7_df,
            "model == 'Chronos-2 LoRA' & optimizer == 'CVaR' & sample == 'strict_oos_2024_2026'",
            "oos",
        ),
        (
            "Chronos-2 LoRA + DRO-CVaR (rho=0.05)",
            m7_df,
            "model == 'Chronos-2 LoRA' & optimizer == 'CVaR+DRO(0.05)' & sample == 'common_2018_2026'",
            "full",
        ),
        (
            "Chronos-2 LoRA + DRO-CVaR (rho=0.05)",
            m7_df,
            "model == 'Chronos-2 LoRA' & optimizer == 'CVaR+DRO(0.05)' & sample == 'strict_oos_2024_2026'",
            "oos",
        ),
    ]

    for name, ref_df, query_str, slice_kind in checks:
        df = curves[name]
        sub = df if slice_kind == "full" else df.loc[df["is_strict_oos"].to_numpy(dtype=bool)]
        got = compute_backtest_summary(sub, trading_days_per_year=tdpy)
        ref = ref_df.query(query_str).iloc[0]

        err_ret = abs(got["ann_return"] - float(ref["ann_return"]))
        err_sh = abs(got["sharpe"] - float(ref["sharpe"]))
        err_dd = abs(got["max_drawdown"] - float(ref["max_drawdown"]))
        assert err_ret <= 2e-4, f"AnnRet mismatch for {name} ({slice_kind}): {err_ret:.6f}"
        assert err_sh <= 2e-3, f"Sharpe mismatch for {name} ({slice_kind}): {err_sh:.6f}"
        assert err_dd <= 2e-4, f"MaxDD mismatch for {name} ({slice_kind}): {err_dd:.6f}"
        print(
            f"[PARITY OK] {name:36s} ({slice_kind:4s}) | "
            f"AnnRet={got['ann_return']*100:6.2f}% | Sharpe={got['sharpe']:6.3f} | MaxDD={got['max_drawdown']*100:6.2f}%"
        )

    return curves


def compute_calendar_returns(curves: dict[str, pd.DataFrame], out_csv: Path) -> pd.DataFrame:
    """Compute calendar-year compound returns (2018-2026 YTD) for all 4 mainline strategies."""
    rows: list[dict[str, Any]] = []
    for name, df in curves.items():
        tmp = df[["date", "net_ret"]].copy()
        tmp["year"] = pd.to_datetime(tmp["date"]).dt.year
        for yr, grp in tmp.groupby("year"):
            yr_ret = float(np.prod(1.0 + grp["net_ret"].to_numpy(dtype=float)) - 1.0)
            rows.append({"strategy": name, "year": int(yr), "n_days": len(grp), "return": yr_ret})
    cal_df = pd.DataFrame(rows)
    piv = cal_df.pivot(index="year", columns="strategy", values="return").reset_index()
    piv.to_csv(out_csv, index=False)
    return cal_df


# ---------------------------------------------------------------------------
# Figure 0: fig_p0_crisis_hook (2020 COVID Shock: Spot DD vs IV Spike)
# ---------------------------------------------------------------------------
def build_fig_p0(panel: pd.DataFrame, out_dir: Path) -> None:
    """2020-01-02 to 2020-06-30 simultaneous 510880 drawdown + 50ETF ATM IV spike."""
    p = panel.copy()
    p["date"] = pd.to_datetime(p["date"])
    sub = p[(p["date"] >= "2020-01-02") & (p["date"] <= "2020-06-30")].reset_index(drop=True)

    dates = sub["date"]
    nav = sub["nav_spot"].to_numpy(dtype=float)
    dd_pct = (nav / np.maximum.accumulate(nav) - 1.0) * 100.0
    iv_pct = sub["iv_atm_put"].to_numpy(dtype=float) * 100.0

    idx_dd = int(np.argmin(dd_pct))
    idx_iv = int(np.argmax(iv_pct))

    stats = {
        "regime": "2020_covid_shock",
        "start_date": dates.iloc[0].strftime("%Y-%m-%d"),
        "end_date": dates.iloc[-1].strftime("%Y-%m-%d"),
        "n_days": int(len(sub)),
        "max_drawdown_pct": round(float(dd_pct[idx_dd]), 2),
        "max_drawdown_date": dates.iloc[idx_dd].strftime("%Y-%m-%d"),
        "start_iv_pct": round(float(iv_pct[0]), 2),
        "peak_iv_pct": round(float(iv_pct[idx_iv]), 2),
        "peak_iv_date": dates.iloc[idx_iv].strftime("%Y-%m-%d"),
    }
    with open(out_dir / "crisis_hook_stats.json", "w", encoding="utf-8") as f:
        json.dump(stats, f, indent=2, ensure_ascii=False)

    fig, ax1 = plt.subplots(figsize=(2.75, 2.35))
    ax2 = ax1.twinx()
    style_dual_axis(ax1, ax2, CRIMSON, NAVY)

    l1, = ax1.plot(dates, dd_pct, color=CRIMSON, lw=1.7, label="510880 回撤 (%)", zorder=4)
    ax1.fill_between(dates, dd_pct, 0.0, color=FILL_CRIMSON, alpha=0.85, zorder=2)
    l2, = ax2.plot(
        dates, iv_pct, color=NAVY, lw=1.6, ls="--", path_effects=HALO_THIN, label="50ETF 平值 IV (%)", zorder=5
    )

    ax1.set_ylabel("510880 回撤 (%)", fontsize=7.5)
    ax2.set_ylabel("50ETF 平值 IV (%)", fontsize=7.5)
    ax1.set_ylim(-21.0, 2.0)
    ax2.set_ylim(10.0, 58.0)

    ax1.xaxis.set_major_locator(mdates.MonthLocator(interval=1))
    ax1.xaxis.set_major_formatter(mdates.DateFormatter("%m月"))
    ax1.tick_params(axis="x", labelsize=6.8)

    ax1.legend(
        handles=[l1, l2],
        loc="upper center",
        bbox_to_anchor=(0.5, 1.15),
        ncol=2,
        frameon=False,
        fontsize=6.6,
        handlelength=1.8,
        columnspacing=1.0,
    )

    # Pin simultaneous IV spike + spot trough
    ax2.scatter([dates.iloc[idx_iv]], [iv_pct[idx_iv]], color=NAVY, s=22, zorder=7, edgecolors="white", linewidths=0.7)
    ax1.scatter([dates.iloc[idx_dd]], [dd_pct[idx_dd]], color=CRIMSON, s=22, zorder=7, edgecolors="white", linewidths=0.7)

    callout_box(
        ax2,
        f"波动率飙升至 {iv_pct[idx_iv]:.1f}%\n同期回撤 {dd_pct[idx_dd]:.1f}%",
        xy=(dates.iloc[idx_iv], iv_pct[idx_iv]),
        xytext=(dates.iloc[min(len(dates) - 1, idx_iv + 24)], 47.0),
        ha="left",
        va="center",
        fontsize=6.3,
        rad=-0.15,
    )

    fig.tight_layout(pad=0.35)
    save_both(fig, out_dir, "fig_p0_crisis_hook")


# ---------------------------------------------------------------------------
# Figure 1: fig_p1_nav_dd (2-row shared-x NAV + Underwater Drawdown)
# ---------------------------------------------------------------------------
def build_fig_p1(curves: dict[str, pd.DataFrame], out_dir: Path) -> None:
    """2-row shared-x cumulative NAV and underwater drawdown for 4 mainline strategies."""
    fig, (ax_nav, ax_dd) = plt.subplots(
        2, 1, figsize=(5.35, 2.45), sharex=True, gridspec_kw={"height_ratios": [2.1, 1.0], "hspace": 0.10}
    )
    style_single_axis(ax_nav)
    style_single_axis(ax_dd)

    specs = [
        ("Chronos-2 LoRA + DRO-CVaR (rho=0.05)", "DRO-CVaR ($\\rho=0.05$)", NAVY, "-", 2.1, HALO_WHITE, 6),
        ("No Hedge", "No Hedge (裸持)", SLATE, "--", 1.35, None, 4),
        ("Dynamic Beta-Delta", "Dynamic Beta-Delta", AMBER, "-.", 1.3, None, 3),
        ("Chronos-2 LoRA + CVaR (rho=0)", "CVaR ($\\rho=0$)", CRIMSON, ":", 1.35, None, 3),
    ]

    # Regime shading
    for ax in (ax_nav, ax_dd):
        ax.axvspan(pd.Timestamp("2018-01-02"), pd.Timestamp("2018-12-28"), color=FILL_CRIMSON, alpha=0.55, zorder=1)
        ax.axvspan(pd.Timestamp("2024-01-02"), pd.Timestamp("2026-03-26"), color=FILL_NAVY, alpha=0.65, zorder=1)
        ax.axvline(pd.Timestamp("2024-01-02"), color=NAVY, ls="--", lw=0.75, alpha=0.65, zorder=2)

    handles = []
    for key, label, color, ls, lw, pe_fx, z in specs:
        df = curves[key]
        dates = pd.to_datetime(df["date"])
        nav = df["nav"].to_numpy(dtype=float) / float(df["nav"].iloc[0])
        dd_pct = (nav / np.maximum.accumulate(nav) - 1.0) * 100.0

        ln, = ax_nav.plot(dates, nav, color=color, ls=ls, lw=lw, label=label, path_effects=pe_fx, zorder=z)
        handles.append(ln)

        if key == "No Hedge":
            ax_dd.fill_between(dates, dd_pct, 0.0, color=FILL_CRIMSON, alpha=0.75, zorder=2)
            ax_dd.plot(dates, dd_pct, color=CRIMSON, ls="--", lw=1.0, alpha=0.85, zorder=3)
        elif key == "Chronos-2 LoRA + DRO-CVaR (rho=0.05)":
            ax_dd.plot(dates, dd_pct, color=NAVY, ls="-", lw=1.6, path_effects=HALO_THIN, zorder=5)
        elif key == "Chronos-2 LoRA + CVaR (rho=0)":
            ax_dd.plot(dates, dd_pct, color=SLATE_LIGHT, ls=":", lw=1.0, alpha=0.85, zorder=3)

    ax_nav.set_ylabel("累计净值 (起点=1.0)", fontsize=7.6)
    ax_dd.set_ylabel("回撤 (%)", fontsize=7.6)
    ax_dd.set_ylim(-41.0, 2.0)

    # Labels for shaded regions
    ax_nav.text(pd.Timestamp("2018-07-01"), 1.66, "2018 熊市", ha="center", va="top", fontsize=6.4, color=CRIMSON)
    ax_nav.text(pd.Timestamp("2025-02-01"), 1.66, "严格样本外 OOS", ha="center", va="top", fontsize=6.6, color=NAVY, fontweight="bold")

    ax_nav.set_ylim(0.68, 1.72)
    ax_dd.xaxis.set_major_locator(mdates.YearLocator(1))
    ax_dd.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))

    ax_nav.legend(
        handles=handles,
        loc="upper center",
        bbox_to_anchor=(0.5, 1.15),
        ncol=4,
        frameon=False,
        fontsize=6.6,
        handlelength=1.8,
        columnspacing=0.9,
    )

    # One pale-blue callout on bottom panel
    callout_box(
        ax_dd,
        "MaxDD: -23.6% → -19.4%\n(标准 CVaR: -37.3%)",
        xy=(pd.Timestamp("2018-10-18"), -19.41),
        xytext=(pd.Timestamp("2020-05-01"), -33.5),
        ha="left",
        va="center",
        fontsize=6.4,
        rad=0.15,
    )

    fig.tight_layout(pad=0.35)
    save_both(fig, out_dir, "fig_p1_nav_dd")


# ---------------------------------------------------------------------------
# Figure 2: fig_p2_frontier_robustness (1x2 Frontier + Price of Robustness)
# ---------------------------------------------------------------------------
def build_fig_p2(tables_dir: Path, out_dir: Path) -> None:
    """1x2 panel: (a) Cost-Risk Efficient Frontier; (b) Dual-axis Price of Robustness."""
    dro_df = pd.read_csv(tables_dir / "champion_dro_frontier.csv")
    dro_full = dro_df[dro_df["sample"] == "full_sample"].sort_values("dro_rho")
    dro_oos = dro_df[dro_df["sample"] == "strict_oos"].sort_values("dro_rho")

    m5_front = pd.read_csv(tables_dir / "m5_frontier.csv")
    saa_mv = m5_front[m5_front["family"] == "SAA + MV"].sort_values("ann_vol")

    m5_sum = pd.read_csv(tables_dir / "m5_strategy_summary.csv")
    no_hedge = m5_sum[(m5_sum["strategy"] == "No Hedge") & (m5_sum["sample"] == "full_sample")].iloc[0]
    beta_delta = m5_sum[(m5_sum["strategy"] == "Dynamic Beta-Delta") & (m5_sum["sample"] == "full_sample")].iloc[0]

    fig, (ax_a, ax_b) = plt.subplots(1, 2, figsize=(5.45, 2.35), gridspec_kw={"wspace": 0.30})
    style_single_axis(ax_a)

    # Panel (a): Cost-Risk Efficient Frontier
    ax_a.plot(
        dro_full["ann_vol"] * 100.0,
        dro_full["ann_return"] * 100.0,
        color=NAVY,
        lw=2.0,
        marker="o",
        markersize=3.6,
        path_effects=HALO_WHITE,
        label="DRO-CVaR 前沿",
        zorder=5,
    )
    ax_a.plot(
        saa_mv["ann_vol"] * 100.0,
        saa_mv["ann_return"] * 100.0,
        color=SLATE_LIGHT,
        lw=1.35,
        ls="--",
        label="SAA+MV 前沿",
        zorder=3,
    )

    # Highlight rho=0.05 hero point
    rho05 = dro_full[np.isclose(dro_full["dro_rho"], 0.05)].iloc[0]
    ax_a.scatter(
        [rho05["ann_vol"] * 100.0],
        [rho05["ann_return"] * 100.0],
        color=CRIMSON,
        s=48,
        edgecolors="white",
        linewidths=1.2,
        zorder=7,
    )
    ax_a.text(
        rho05["ann_vol"] * 100.0 - 0.15,
        rho05["ann_return"] * 100.0 + 0.35,
        "$\\rho=0.05$",
        color=CRIMSON,
        fontsize=6.8,
        fontweight="bold",
        ha="right",
        va="bottom",
    )

    # Baseline scatter + pastel pill badges
    rho00 = dro_full[np.isclose(dro_full["dro_rho"], 0.0)].iloc[0]
    baselines = [
        (no_hedge["ann_vol"] * 100.0, no_hedge["ann_return"] * 100.0, "No Hedge", SLATE, "#F1F5F9", (-0.15, -0.55), "right"),
        (beta_delta["ann_vol"] * 100.0, beta_delta["ann_return"] * 100.0, "Beta-Delta", AMBER, FILL_AMBER, (-0.10, 0.52), "left"),
        (rho00["ann_vol"] * 100.0, rho00["ann_return"] * 100.0, "CVaR ($\\rho=0$)", CRIMSON, FILL_CRIMSON, (0.20, -0.25), "left"),
    ]
    for xv, yv, lbl, col, bg, (dx, dy), ha in baselines:
        ax_a.scatter([xv], [yv], color=col, s=26, zorder=6, edgecolors="white", linewidths=0.7)
        ax_a.text(
            xv + dx,
            yv + dy,
            lbl,
            fontsize=6.1,
            color=col,
            ha=ha,
            va="center",
            bbox=dict(boxstyle="round,pad=0.20", facecolor=bg, edgecolor=col, linewidth=0.6),
            zorder=6,
        )

    ax_a.set_xlabel("年化波动率 (%)", fontsize=7.4)
    ax_a.set_ylabel("年化收益率 (%)", fontsize=7.4)
    ax_a.set_xlim(11.6, 17.6)
    ax_a.set_ylim(-0.2, 6.9)
    ax_a.set_title("(a) 成本-风险有效前沿", fontsize=8.0, fontweight="bold", pad=14)
    ax_a.legend(loc="upper center", bbox_to_anchor=(0.5, 1.13), ncol=2, frameon=False, fontsize=6.4, handlelength=1.6)

    # Panel (b): Color-matched dual-axis Price of Robustness
    ax_b2 = ax_b.twinx()
    style_dual_axis(ax_b, ax_b2, CRIMSON, NAVY)

    rhos = dro_full["dro_rho"].to_numpy(dtype=float)
    abs_mdd = np.abs(dro_full["max_drawdown"].to_numpy(dtype=float)) * 100.0
    oos_sr = dro_oos["sharpe"].to_numpy(dtype=float)

    l_mdd, = ax_b.plot(rhos, abs_mdd, color=CRIMSON, lw=1.7, marker="o", markersize=3.2, label="全期 |MaxDD| (%)", zorder=5)
    l_sr, = ax_b2.plot(
        rhos,
        oos_sr,
        color=NAVY,
        lw=1.7,
        ls="--",
        marker="s",
        markersize=3.0,
        path_effects=HALO_THIN,
        label="严格样本外 Sharpe",
        zorder=4,
    )

    ax_b.set_xlabel("Wasserstein 鲁棒半径 $\\rho$", fontsize=7.4)
    ax_b.set_ylabel("全期 |MaxDD| (%)", fontsize=7.4)
    ax_b2.set_ylabel("严格样本外 Sharpe", fontsize=7.4)
    ax_b.set_xlim(-0.004, 0.084)
    ax_b.set_ylim(16.0, 41.0)
    ax_b2.set_ylim(0.0, 1.02)
    ax_b.set_title("(b) 鲁棒半径权衡与内点最优", fontsize=8.0, fontweight="bold", pad=14)

    ax_b.legend(
        handles=[l_mdd, l_sr],
        loc="upper center",
        bbox_to_anchor=(0.5, 1.13),
        ncol=2,
        frameon=False,
        fontsize=6.2,
        handlelength=1.5,
        columnspacing=0.7,
    )

    # Pin rho=0.05 twin optimum
    idx_opt = int(np.argmin(np.abs(rhos - 0.05)))
    ax_b.scatter([0.05], [abs_mdd[idx_opt]], color=CRIMSON, s=36, edgecolors="white", linewidths=0.9, zorder=7)
    ax_b2.scatter([0.05], [oos_sr[idx_opt]], color=NAVY, s=36, edgecolors="white", linewidths=0.9, zorder=7)

    callout_box(
        ax_b2,
        f"$\\rho=0.05$ 双峰最优:\n|MaxDD| {abs_mdd[idx_opt]:.1f}%, OOS SR {oos_sr[idx_opt]:.3f}",
        xy=(0.05, oos_sr[idx_opt]),
        xytext=(0.036, 0.60),
        ha="left",
        va="center",
        fontsize=6.0,
        rad=0.15,
    )

    fig.tight_layout(pad=0.35)
    save_both(fig, out_dir, "fig_p2_frontier_robustness")


# ---------------------------------------------------------------------------
# Figure 3: fig_p3_calendar (2018-2026 YTD Calendar-Year Returns)
# ---------------------------------------------------------------------------
def build_fig_p3(cal_df: pd.DataFrame, out_dir: Path) -> None:
    """Paired bar chart across 2018-2026 YTD: No Hedge vs DRO-CVaR (rho=0.05)."""
    piv = cal_df.pivot(index="year", columns="strategy", values="return")
    years = piv.index.to_numpy(dtype=int)
    nh = piv["No Hedge"].to_numpy(dtype=float) * 100.0
    dro = piv["Chronos-2 LoRA + DRO-CVaR (rho=0.05)"].to_numpy(dtype=float) * 100.0

    fig, ax = plt.subplots(figsize=(5.35, 2.30))
    style_single_axis(ax)

    x = np.arange(len(years))
    w = 0.36

    # Subtle shading: 2018 bear & 2024-2026 OOS
    ax.axvspan(-0.5, 0.5, color=FILL_CRIMSON, alpha=0.65, zorder=1)
    idx_2024 = int(np.where(years == 2024)[0][0])
    ax.axvspan(idx_2024 - 0.5, len(years) - 0.5, color=FILL_NAVY, alpha=0.65, zorder=1)
    ax.axvline(idx_2024 - 0.5, color=NAVY, ls="--", lw=0.8, alpha=0.7, zorder=2)

    ax.axhline(0.0, color=SPINE_COLOR, lw=0.8, zorder=2)

    ax.bar(
        x - w / 2,
        nh,
        width=w,
        color=BAR_GRAY,
        edgecolor=BAR_GRAY_EDGE,
        linewidth=0.7,
        label="No Hedge (裸持)",
        zorder=3,
    )
    bars_dro = ax.bar(
        x + w / 2,
        dro,
        width=w,
        color=NAVY,
        edgecolor=NAVY,
        linewidth=0.7,
        label="DRO-CVaR ($\\rho=0.05$)",
        zorder=4,
    )

    for rect, val in zip(bars_dro, dro):
        offset = 0.9 if val >= 0 else -1.1
        va = "bottom" if val >= 0 else "top"
        ax.text(
            rect.get_x() + rect.get_width() / 2.0,
            val + offset,
            f"{val:+.1f}%",
            ha="center",
            va=va,
            fontsize=6.0,
            color=NAVY,
            fontweight="bold",
            zorder=6,
        )

    x_labels = [f"{y}\nYTD" if y == 2026 else str(y) for y in years]
    ax.set_xticks(x)
    ax.set_xticklabels(x_labels, fontsize=7.0)
    ax.set_ylabel("年度净收益率 (%)", fontsize=7.5)
    ax.set_ylim(-19.5, 34.0)

    ax.text(idx_2024 + 1.0, 30.8, "严格样本外 OOS", ha="center", va="top", fontsize=6.8, color=NAVY, fontweight="bold")

    ax.legend(
        loc="upper center",
        bbox_to_anchor=(0.5, 1.13),
        ncol=2,
        frameon=False,
        fontsize=6.8,
        handlelength=1.8,
        columnspacing=1.2,
    )

    callout_box(
        ax,
        f"2018 熊市: 最差仅 {dro[0]:.1f}%\nvs 裸持 {nh[0]:.1f}%",
        xy=(0 + w / 2, dro[0]),
        xytext=(1.15, -14.2),
        ha="left",
        va="center",
        fontsize=6.4,
        rad=-0.18,
    )

    fig.tight_layout(pad=0.35)
    save_both(fig, out_dir, "fig_p3_calendar")


# ---------------------------------------------------------------------------
# Figure 4: fig_p4_vss_waterfall (5-bar Birge-Louveaux VSS/EVPI Bridge)
# ---------------------------------------------------------------------------
def build_fig_p4(tables_dir: Path, out_dir: Path) -> None:
    """Self-labeled 5-bar waterfall bridge for CVaR (rho=0) 5-day tail risk."""
    vss_df = pd.read_csv(tables_dir / "vss_evpi_summary.csv")
    row = vss_df[
        (vss_df["model"] == "Chronos-2 LoRA")
        & (vss_df["optimizer"] == "CVaR")
        & (np.isclose(vss_df["dro_rho"], 0.0))
        & (vss_df["regime"] == "full_sample")
    ].iloc[0]

    ws = float(row["ws_mean"]) * 100.0
    evpi = float(row["evpi_mean"]) * 100.0
    rp = float(row["rp_mean"]) * 100.0
    vss = float(row["vss_mean"]) * 100.0
    eev = float(row["eev_mean"]) * 100.0

    fig, ax = plt.subplots(figsize=(2.65, 2.05))
    style_single_axis(ax)

    labels = ["WS\n完全信息", "+EVPI", "RP\n随机规划", "+VSS", "EEV\n均值确定"]
    bottoms = [0.0, ws, 0.0, rp, 0.0]
    heights = [ws, evpi, rp, vss, eev]
    colors = [GREEN, FILL_AMBER, NAVY, FILL_CRIMSON, SLATE]
    edges = [GREEN, AMBER, NAVY, CRIMSON, SLATE]
    txt_colors = [GREEN, AMBER, NAVY, CRIMSON, SLATE]
    val_texts = [f"{ws:.2f}%", f"+{evpi:.2f}%", f"{rp:.2f}%", f"+{vss:.2f}%", f"{eev:.2f}%"]

    x = np.arange(len(labels))
    w = 0.56
    for i in range(len(labels)):
        ax.bar(
            x[i],
            heights[i],
            bottom=bottoms[i],
            width=w,
            color=colors[i],
            edgecolor=edges[i],
            linewidth=1.0,
            zorder=4,
        )
        top_y = bottoms[i] + heights[i]
        ax.text(
            x[i],
            top_y + 0.14,
            val_texts[i],
            ha="center",
            va="bottom",
            fontsize=6.6,
            fontweight="bold",
            color=txt_colors[i],
            zorder=6,
        )

    # Connector dashed lines
    connectors = [(0, ws), (1, rp), (2, rp), (3, eev)]
    for i, y_level in connectors:
        ax.plot([x[i] + w / 2, x[i + 1] - w / 2], [y_level, y_level], color=SLATE, ls="--", lw=0.8, zorder=3)

    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=6.3)
    ax.set_ylabel("5日尾部 CVaR 损失 (%)", fontsize=7.2)
    ax.set_ylim(0.0, eev * 1.24)

    fig.tight_layout(pad=0.35)
    save_both(fig, out_dir, "fig_p4_vss_waterfall")


# ---------------------------------------------------------------------------
# Figure 5: fig_p5_ev_vs_rp (OOS Sharpe: EV vs RP)
# ---------------------------------------------------------------------------
def build_fig_p5(tables_dir: Path, out_dir: Path) -> None:
    """Paired bar chart comparing strict OOS Sharpe of EV vs RP for rho=0 and rho=0.05."""
    rt_df = pd.read_csv(tables_dir / "vss_realized_backtest.csv")
    oos = rt_df[rt_df["sample"] == "strict_oos"]

    def _sr(strat: str) -> float:
        return float(oos.loc[oos["strategy"] == strat, "sharpe"].iloc[0])

    ev_vals = [_sr("Chronos-2 LoRA EV (ρ=0.00)"), _sr("Chronos-2 LoRA EV (ρ=0.05)")]
    rp_vals = [_sr("Chronos-2 LoRA RP (ρ=0.00)"), _sr("Chronos-2 LoRA RP (ρ=0.05)")]

    fig, ax = plt.subplots(figsize=(2.65, 2.05))
    style_single_axis(ax)
    ax.axhline(0.0, color=SPINE_COLOR, lw=0.8, zorder=2)

    x = np.arange(2)
    w = 0.34
    b_ev = ax.bar(x - w / 2, ev_vals, width=w, color=CRIMSON, alpha=0.85, label="EV (确定性均值)", zorder=4)
    b_rp = ax.bar(x + w / 2, rp_vals, width=w, color=NAVY, label="RP (随机/鲁棒规划)", zorder=4)

    ev_labels = [f"{ev_vals[0]:+.2f}", f"{ev_vals[1]:.2f}\n(0对冲)"]
    rp_labels = [f"{rp_vals[0]:+.2f}", f"{rp_vals[1]:.2f}"]

    for rect, lbl, val in zip(b_ev, ev_labels, ev_vals):
        y_pos = val - 0.04 if val < 0 else val + 0.03
        va = "top" if val < 0 else "bottom"
        ax.text(
            rect.get_x() + rect.get_width() / 2.0,
            y_pos,
            lbl,
            ha="center",
            va=va,
            fontsize=6.3,
            fontweight="bold",
            color=CRIMSON,
            zorder=6,
        )

    for rect, lbl, val in zip(b_rp, rp_labels, rp_vals):
        ax.text(
            rect.get_x() + rect.get_width() / 2.0,
            val + 0.03,
            lbl,
            ha="center",
            va="bottom",
            fontsize=6.5,
            fontweight="bold",
            color=NAVY,
            zorder=6,
        )

    ax.set_xticks(x)
    ax.set_xticklabels(["$\\rho = 0$ (标准 CVaR)", "$\\rho = 0.05$ (DRO-CVaR)"], fontsize=6.6)
    ax.set_ylabel("严格样本外 Sharpe", fontsize=7.2)
    ax.set_ylim(-0.56, 1.15)

    ax.legend(
        loc="upper center",
        bbox_to_anchor=(0.5, 1.16),
        ncol=2,
        frameon=False,
        fontsize=6.0,
        handlelength=1.4,
        columnspacing=0.6,
    )

    fig.tight_layout(pad=0.35)
    save_both(fig, out_dir, "fig_p5_ev_vs_rp")


# ---------------------------------------------------------------------------
# Main Entrypoint
# ---------------------------------------------------------------------------
def main() -> None:
    configure_style()
    cfg = load_config()
    processed_dir = ROOT / cfg["paths"]["processed_dir"]
    outputs_dir = ROOT / cfg["paths"]["outputs_dir"]
    tables_dir = outputs_dir / "tables"
    out_dir = ROOT / "presentation" / "figures"
    out_dir.mkdir(parents=True, exist_ok=True)

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    scen_lora = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]

    curves = run_mainline_and_verify_parity(cfg, panel, options_df, scen_lora, tables_dir)
    cal_df = compute_calendar_returns(curves, out_dir / "calendar_year_returns.csv")

    build_fig_p0(panel, out_dir)
    build_fig_p1(curves, out_dir)
    build_fig_p2(tables_dir, out_dir)
    build_fig_p3(cal_df, out_dir)
    build_fig_p4(tables_dir, out_dir)
    build_fig_p5(tables_dir, out_dir)

    print(f"All 6 presentation figures + stats saved to {out_dir}")


if __name__ == "__main__":
    main()
