"""Build 4 spacious, full-slide vector figures + margin stats for the v3 Champion Beamer presentation.

Outputs in ``presentation/figures/``:
  - fig_v3_nav_dd.{pdf,png}
  - fig_v3_robustness_plateau.{pdf,png}
  - fig_v3_vss_combined.{pdf,png}
  - fig_v3_510880_history.{pdf,png} (preserved)
  - champion_margin_stats.json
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

from hedging.backtest.engine import prepare_backtest_panel, run_backtest
from hedging.backtest.metrics import compute_backtest_summary
from hedging.config import load_config

# ---------------------------------------------------------------------------
# Palette & Visual Hygiene
# ---------------------------------------------------------------------------
NAVY = "#1F4E79"
CRIMSON = "#C0392B"
GREEN = "#2E9E5B"
AMBER = "#B45309"
SLATE = "#7F8C8D"
BAR_GRAY = "#CBD5E1"
BAR_GRAY_EDGE = "#94A3B8"

FILL_NAVY = "#EEF4FA"
FILL_CRIMSON = "#FDF2F2"
FILL_AMBER = "#FEF8EC"
SPINE_COLOR = "#222222"
GRID_COLOR = "#B0B0B0"

HALO_WHITE = [pe.withStroke(linewidth=3.6, foreground="white")]
HALO_THIN = [pe.withStroke(linewidth=2.6, foreground="white")]


def configure_style() -> None:
    """Configure vector-clean matplotlib defaults with TrueType CJK embedding."""
    mpl.rcParams.update(
        {
            "pdf.fonttype": 42,
            "ps.fonttype": 42,
            "mathtext.fontset": "cm",
            "font.sans-serif": ["SimHei", "STSong", "Microsoft YaHei", "DejaVu Sans"],
            "axes.unicode_minus": False,
            "axes.edgecolor": SPINE_COLOR,
            "axes.linewidth": 0.85,
            "axes.labelsize": 11.5,
            "axes.titlesize": 11.5,
            "xtick.labelsize": 10.5,
            "ytick.labelsize": 10.5,
            "xtick.color": SPINE_COLOR,
            "ytick.color": SPINE_COLOR,
            "legend.fontsize": 10.5,
            "figure.facecolor": "white",
            "axes.facecolor": "white",
            "savefig.facecolor": "white",
        }
    )


def style_single_axis(ax: plt.Axes) -> None:
    """Remove top/right spines and add subtle dashed grid."""
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(SPINE_COLOR)
    ax.spines["left"].set_linewidth(0.8)
    ax.spines["bottom"].set_color(SPINE_COLOR)
    ax.spines["bottom"].set_linewidth(0.8)
    ax.grid(True, linestyle="--", color=GRID_COLOR, alpha=0.35, linewidth=0.6, zorder=0)
    ax.set_axisbelow(True)


def style_dual_axis(ax_left: plt.Axes, ax_right: plt.Axes, left_color: str, right_color: str) -> None:
    """Style color-matched dual y-axes (ROI p45 homage)."""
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

    ax_left.tick_params(axis="y", colors=left_color, labelsize=10.0)
    ax_left.yaxis.label.set_color(left_color)
    ax_right.tick_params(axis="y", colors=right_color, labelsize=10.0)
    ax_right.yaxis.label.set_color(right_color)

    ax_left.grid(True, linestyle="--", color=GRID_COLOR, alpha=0.35, linewidth=0.6, zorder=0)
    ax_left.set_axisbelow(True)


def save_both(fig: plt.Figure, out_dir: Path, stem: str) -> None:
    """Save figure as vector PDF (fonttype 42) and 300-DPI PNG."""
    out_dir.mkdir(parents=True, exist_ok=True)
    fig.savefig(out_dir / f"{stem}.pdf", bbox_inches="tight", pad_inches=0.05)
    fig.savefig(out_dir / f"{stem}.png", dpi=300, bbox_inches="tight", pad_inches=0.05)
    plt.close(fig)


def callout_box(
    ax: plt.Axes,
    text: str,
    xy: tuple[Any, float],
    xytext: tuple[Any, float],
    ha: str = "left",
    va: str = "center",
    fontsize: float = 9.5,
    rad: float = 0.15,
) -> None:
    """Draw a clean pale-blue rounded callout box with thin arrow."""
    ax.annotate(
        text,
        xy=xy,
        xytext=xytext,
        ha=ha,
        va=va,
        fontsize=fontsize,
        color=NAVY,
        bbox={
            "boxstyle": "round,pad=0.32",
            "facecolor": FILL_NAVY,
            "edgecolor": NAVY,
            "linewidth": 0.95,
        },
        arrowprops={
            "arrowstyle": "->,head_width=0.22,head_length=0.32",
            "color": NAVY,
            "linewidth": 0.95,
            "connectionstyle": f"arc3,rad={rad}",
        },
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
# Figure 1: fig_v3_nav_dd (Full-Slide Cumulative NAV + Underwater Drawdown)
# ---------------------------------------------------------------------------
def build_fig_v3_nav_dd(
    champ_v3: pd.DataFrame,
    curves: dict[str, pd.DataFrame],
    out_dir: Path,
) -> None:
    """2-row shared-x cumulative NAV and underwater drawdown for Champion v3 vs baselines."""
    fig, (ax_nav, ax_dd) = plt.subplots(
        2,
        1,
        figsize=(6.0, 3.45),
        sharex=True,
        gridspec_kw={"height_ratios": [1.85, 1.0], "hspace": 0.10},
    )
    style_single_axis(ax_nav)
    style_single_axis(ax_dd)

    for ax in (ax_nav, ax_dd):
        ax.axvspan(pd.Timestamp("2018-01-02"), pd.Timestamp("2018-12-28"), color=FILL_CRIMSON, alpha=0.45, zorder=1)
        ax.axvspan(pd.Timestamp("2024-01-02"), pd.Timestamp("2026-03-26"), color=FILL_NAVY, alpha=0.55, zorder=1)
        ax.axvline(pd.Timestamp("2024-01-02"), color=NAVY, ls="--", lw=0.8, alpha=0.65, zorder=2)

    specs = [
        (champ_v3, "两期前瞻 DRO-CVaR + 滞回带 (v3)", NAVY, "-", 2.3, HALO_WHITE, 6),
        (curves["Chronos-2 LoRA + DRO-CVaR (rho=0.05)"], "单步 DRO-CVaR (ρ=0.05)", AMBER, "-", 1.1, None, 5),
        (curves["No Hedge"], "No Hedge (100% 510880)", SLATE, "--", 1.45, None, 4),
    ]

    handles = []
    for df, label, color, ls, lw, pe_fx, z in specs:
        dates = pd.to_datetime(df["date"])
        nav = df["nav"].to_numpy(dtype=float) / float(df["nav"].iloc[0])
        dd_pct = (nav / np.maximum.accumulate(nav) - 1.0) * 100.0
        alpha_val = 0.75 if color == AMBER else 1.0

        ln, = ax_nav.plot(
            dates, nav, color=color, ls=ls, lw=lw, alpha=alpha_val, label=label, path_effects=pe_fx, zorder=z
        )
        handles.append(ln)

        if label.startswith("No Hedge"):
            ax_dd.fill_between(dates, dd_pct, 0.0, color=FILL_CRIMSON, alpha=0.85, zorder=2)
            ax_dd.plot(dates, dd_pct, color=CRIMSON, ls="--", lw=1.1, alpha=0.75, zorder=3)
        elif color == NAVY:
            ax_dd.plot(dates, dd_pct, color=NAVY, ls="-", lw=1.9, path_effects=HALO_THIN, zorder=5)

    ax_nav.set_ylabel("累计净值 (起点=1.0)", fontsize=11.0)
    ax_dd.set_ylabel("回撤 (%)", fontsize=11.0)
    ax_nav.set_ylim(0.72, 2.15)
    ax_dd.set_ylim(-27.5, 2.0)

    ax_nav.text(
        pd.Timestamp("2025-02-01"),
        2.07,
        "严格样本外 OOS",
        ha="center",
        va="top",
        fontsize=10.0,
        color=NAVY,
        fontweight="bold",
    )

    ax_dd.xaxis.set_major_locator(mdates.YearLocator(1))
    ax_dd.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax_nav.tick_params(axis="y", labelsize=10.0)
    ax_dd.tick_params(axis="both", labelsize=10.0)

    ax_nav.legend(
        handles=handles,
        loc="upper center",
        bbox_to_anchor=(0.5, 1.18),
        ncol=3,
        frameon=False,
        fontsize=8.6,
        handlelength=1.6,
        columnspacing=0.9,
    )

    callout_box(
        ax_nav,
        "年化 5.74% → 8.73%\n夏普 0.412 → 0.614 | 年磨耗 0.28%",
        xy=(pd.Timestamp("2020-08-18"), 1.24),
        xytext=(pd.Timestamp("2020-07-01"), 1.85),
        ha="center",
        va="center",
        fontsize=9.2,
        rad=0.14,
    )

    fig.tight_layout(pad=0.4)
    save_both(fig, out_dir, "fig_v3_nav_dd")


# ---------------------------------------------------------------------------
# Figure 2: fig_v3_robustness_plateau (±20% Parameter Plateau Stability)
# ---------------------------------------------------------------------------
def build_fig_v3_robustness_plateau(tables_dir: Path, out_dir: Path) -> None:
    """1x2 panel proving ±20% parameter plateau stability for Champion v3."""
    plat = pd.read_csv(tables_dir / "champion_v3_plateau.csv")

    def _get(label: str, sample: str) -> float:
        return float(plat.loc[(plat["label"] == label) & (plat["sample"] == sample), "sharpe"].iloc[0])

    # Panel (a): w_10d look-ahead weight sweep (at Champion Hysteresis)
    w_labels = ["LA_w50_ChampHyst", "LA_w60_ChampHyst", "Champion_v3_w75_Hyst_15_03_20_03", "LA_w90_ChampHyst"]
    w_vals = np.array([0.50, 0.60, 0.75, 0.90])
    w_full = [_get(lbl, "Full_2018_2026") for lbl in w_labels]
    w_oos = [_get(lbl, "OOS_2024_2026") for lbl in w_labels]

    # Panel (b): Hysteresis band ±20% sweep (at w_10d = 0.75)
    h_labels = [
        "LA_w75_NoHyst",
        "LA_w75_Hyst_10_02_15_03",
        "LA_w75_Hyst_12_024_16_024",
        "Champion_v3_w75_Hyst_15_03_20_03",
        "LA_w75_Hyst_18_036_24_036",
    ]
    h_ticks = ["无滞回", "-33%\n(10/15)", "-20%\n(12/16)", "冠军\n(15/20)", "+20%\n(18/24)"]
    h_full = [_get(lbl, "Full_2018_2026") for lbl in h_labels]
    h_oos = [_get(lbl, "OOS_2024_2026") for lbl in h_labels]

    fig, (ax_a, ax_b) = plt.subplots(1, 2, figsize=(6.0, 3.15), gridspec_kw={"wspace": 0.14})

    # Panel (a) dual axis (show left y-axis only; hide inner right y-axis)
    ax_a2 = ax_a.twinx()
    style_dual_axis(ax_a, ax_a2, NAVY, CRIMSON)
    ax_a2.spines["right"].set_visible(False)
    ax_a2.tick_params(axis="y", right=False, labelright=False)
    ax_a.axvspan(0.60, 0.90, color=FILL_NAVY, alpha=0.75, zorder=1)
    l1, = ax_a.plot(w_vals, w_full, color=NAVY, lw=2.2, marker="o", ms=5.5, label="全样本夏普 (左轴)", zorder=5)
    l2, = ax_a2.plot(
        w_vals, w_oos, color=CRIMSON, lw=2.0, ls="--", marker="s", ms=5.0, path_effects=HALO_THIN,
        label="严格样本外夏普 (右轴)", zorder=4,
    )
    ax_a.axvline(0.75, color=NAVY, ls=":", lw=0.9, alpha=0.65, zorder=2)
    ax_a.set_xticks(w_vals)
    ax_a.set_xticklabels(["0.50", "0.60", "0.75", "0.90"], fontsize=9.5)
    ax_a.set_xlabel("两期前瞻权重 $w_{10d}$", fontsize=10.5)
    ax_a.set_ylabel("全样本夏普比率", fontsize=10.5)
    ax_a.set_ylim(0.50, 0.66)
    ax_a2.set_ylim(0.78, 0.94)
    ax_a.set_title("(a) 前瞻权重 $w_{10d}$ ±20% 高原", fontsize=10.2, fontweight="bold", pad=10)

    # Panel (b) dual axis (show right y-axis only; hide inner left y-axis)
    ax_b2 = ax_b.twinx()
    style_dual_axis(ax_b, ax_b2, NAVY, CRIMSON)
    ax_b.spines["left"].set_visible(False)
    ax_b.tick_params(axis="y", left=False, labelleft=False)
    xb = np.arange(len(h_ticks))
    ax_b.axvspan(1.6, 4.3, color=FILL_NAVY, alpha=0.75, zorder=1)
    ax_b.plot(xb, h_full, color=NAVY, lw=2.2, marker="o", ms=5.5, zorder=5)
    ax_b2.plot(xb, h_oos, color=CRIMSON, lw=2.0, ls="--", marker="s", ms=5.0, path_effects=HALO_THIN, zorder=4)
    ax_b.axvline(3, color=NAVY, ls=":", lw=0.9, alpha=0.65, zorder=2)
    ax_b.set_xticks(xb)
    ax_b.set_xticklabels(h_ticks, fontsize=8.4)
    ax_b.set_xlabel("非对称滞回带阈值尺度", fontsize=10.5)
    ax_b2.set_ylabel("严格样本外夏普 (OOS)", fontsize=10.5)
    ax_b.set_ylim(0.50, 0.66)
    ax_b2.set_ylim(0.78, 0.94)
    ax_b.set_title("(b) 滞回带阈值 ±20% 高原", fontsize=10.2, fontweight="bold", pad=10)

    fig.legend(
        handles=[l1, l2],
        loc="upper center",
        bbox_to_anchor=(0.5, 0.99),
        ncol=2,
        frameon=False,
        fontsize=10.0,
        handlelength=1.8,
        columnspacing=1.2,
    )

    fig.subplots_adjust(left=0.11, right=0.89, bottom=0.22, top=0.79, wspace=0.14)
    save_both(fig, out_dir, "fig_v3_robustness_plateau")


# ---------------------------------------------------------------------------
# Figure 3: fig_v3_vss_combined (1x2 Birge-Louveaux Waterfall + EV vs RP)
# ---------------------------------------------------------------------------
def build_fig_v3_vss_combined(tables_dir: Path, out_dir: Path) -> None:
    """1x2 panel: (a) 2-period Birge-Louveaux VSS/EVPI bridge; (b) EV vs RP Sharpe."""
    vss_df = pd.read_csv(tables_dir / "champion_v3_vss_summary.csv")
    row_full = vss_df[vss_df["slice"] == "full_sample"].iloc[0]
    row_oos = vss_df[vss_df["slice"] == "strict_oos"].iloc[0]

    ws = float(row_full["ws_mean"]) * 100.0
    evpi = float(row_full["evpi_mean"]) * 100.0
    rp = float(row_full["rp_mean"]) * 100.0
    vss = float(row_full["vss_mean"]) * 100.0
    eev = float(row_full["eev_mean"]) * 100.0

    ev_vals = [float(row_full["realized_ev_sharpe"]), float(row_oos["realized_ev_sharpe"])]
    rp_vals = [float(row_full["realized_rp_sharpe"]), float(row_oos["realized_rp_sharpe"])]

    fig, (ax_a, ax_b) = plt.subplots(
        1,
        2,
        figsize=(6.0, 3.10),
        gridspec_kw={"wspace": 0.34, "width_ratios": [1.22, 1.0]},
    )
    style_single_axis(ax_a)
    style_single_axis(ax_b)
    ax_a.axhline(0.0, color=SPINE_COLOR, lw=0.8, zorder=2)

    # Panel (a): 5-bar waterfall bridge for 2-period look-ahead objective
    labels_a = ["WS\n完全信息", "+EVPI", "RP\n随机规划", "+VSS", "EEV\n均值确定"]
    bottoms = [0.0, ws, 0.0, rp, 0.0]
    heights = [ws, evpi, rp, vss, eev]
    colors = [GREEN, FILL_AMBER, NAVY, FILL_CRIMSON, SLATE]
    edges = [GREEN, AMBER, NAVY, CRIMSON, SLATE]
    txt_colors = [GREEN, AMBER, NAVY, CRIMSON, SLATE]
    val_texts = [f"{ws:.2f}%", f"+{evpi:.2f}%", f"{rp:.2f}%", f"+{vss:.2f}%", f"{eev:.2f}%"]

    xa = np.arange(len(labels_a))
    wa = 0.52
    for i in range(len(labels_a)):
        ax_a.bar(
            xa[i],
            heights[i],
            bottom=bottoms[i],
            width=wa,
            color=colors[i],
            edgecolor=edges[i],
            linewidth=1.1,
            zorder=4,
        )
        if heights[i] >= 0:
            y_pos = bottoms[i] + heights[i] + 0.16
            va = "bottom"
        else:
            y_pos = bottoms[i] + heights[i] - 0.18
            va = "top"
        ax_a.text(
            xa[i],
            y_pos,
            val_texts[i],
            ha="center",
            va=va,
            fontsize=8.6,
            fontweight="bold",
            color=txt_colors[i],
            zorder=6,
        )

    for i, y_level in [(0, ws), (1, rp), (2, rp), (3, eev)]:
        ax_a.plot([xa[i] + wa / 2, xa[i + 1] - wa / 2], [y_level, y_level], color=SLATE, ls="--", lw=0.85, zorder=3)

    ax_a.set_xticks(xa)
    ax_a.set_xticklabels(labels_a, fontsize=8.6)
    ax_a.set_ylabel("两期联合目标损失 (%)", fontsize=10.5)
    ax_a.set_ylim(-1.6, eev * 1.28)
    ax_a.tick_params(axis="y", labelsize=9.5)
    ax_a.set_title("(a) 两期信息价值桥 (0/1,995 违约)", fontsize=10.0, fontweight="bold", pad=22)

    # Panel (b): Paired bar chart of Full-Sample & Strict OOS Sharpe for EV vs RP
    xb = np.arange(2)
    wb = 0.34
    b_ev = ax_b.bar(
        xb - wb / 2,
        ev_vals,
        width=wb,
        color=BAR_GRAY,
        edgecolor=BAR_GRAY_EDGE,
        linewidth=0.85,
        label="EV (均值=0对冲)",
        zorder=4,
    )
    b_rp = ax_b.bar(xb + wb / 2, rp_vals, width=wb, color=NAVY, label="RP (v3 冠军)", zorder=4)

    for rect, val in zip(b_ev, ev_vals):
        ax_b.text(
            rect.get_x() + rect.get_width() / 2.0,
            val + 0.025,
            f"{val:.3f}",
            ha="center",
            va="bottom",
            fontsize=9.2,
            fontweight="bold",
            color=SLATE,
            zorder=6,
        )

    for rect, val in zip(b_rp, rp_vals):
        ax_b.text(
            rect.get_x() + rect.get_width() / 2.0,
            val + 0.025,
            f"{val:.3f}",
            ha="center",
            va="bottom",
            fontsize=9.2,
            fontweight="bold",
            color=NAVY,
            zorder=6,
        )

    ax_b.set_xticks(xb)
    ax_b.set_xticklabels(["全样本\n(2018–2026)", "严格样本外\n(2024–2026)"], fontsize=9.5)
    ax_b.set_ylabel("实盘夏普比率 (Sharpe)", fontsize=10.5)
    ax_b.set_ylim(0.0, 1.08)
    ax_b.tick_params(axis="y", labelsize=9.5)
    ax_b.set_title("(b) 实盘夏普对比 (EV vs RP)", fontsize=10.0, fontweight="bold", pad=22)

    ax_b.legend(
        loc="upper center",
        bbox_to_anchor=(0.5, 1.13),
        ncol=2,
        frameon=False,
        fontsize=9.0,
        handlelength=1.4,
        columnspacing=0.8,
    )

    fig.tight_layout(pad=0.4)
    save_both(fig, out_dir, "fig_v3_vss_combined")


# ---------------------------------------------------------------------------
# Figure 4: fig_v2_calendar (Backup B1: 2018-2026 YTD Calendar Returns)
# ---------------------------------------------------------------------------
def build_fig_v2_calendar(cal_df: pd.DataFrame, out_dir: Path) -> None:
    """Paired bar chart across 2018-2026 YTD: No Hedge vs DRO-CVaR (rho=0.05)."""
    piv = cal_df.pivot(index="year", columns="strategy", values="return")
    years = piv.index.to_numpy(dtype=int)
    nh = piv["No Hedge"].to_numpy(dtype=float) * 100.0
    dro = piv["Chronos-2 LoRA + DRO-CVaR (rho=0.05)"].to_numpy(dtype=float) * 100.0

    fig, ax = plt.subplots(figsize=(6.0, 3.10))
    style_single_axis(ax)

    x = np.arange(len(years))
    w = 0.36

    ax.axvspan(-0.5, 0.5, color=FILL_CRIMSON, alpha=0.55, zorder=1)
    idx_2024 = int(np.where(years == 2024)[0][0])
    ax.axvspan(idx_2024 - 0.5, len(years) - 0.5, color=FILL_NAVY, alpha=0.55, zorder=1)
    ax.axvline(idx_2024 - 0.5, color=NAVY, ls="--", lw=0.8, alpha=0.7, zorder=2)
    ax.axhline(0.0, color=SPINE_COLOR, lw=0.8, zorder=2)

    ax.bar(
        x - w / 2,
        nh,
        width=w,
        color=BAR_GRAY,
        edgecolor=BAR_GRAY_EDGE,
        linewidth=0.75,
        label="No Hedge (裸持)",
        zorder=3,
    )
    bars_dro = ax.bar(
        x + w / 2,
        dro,
        width=w,
        color=NAVY,
        edgecolor=NAVY,
        linewidth=0.75,
        label="DRO-CVaR (ρ=0.05)",
        zorder=4,
    )

    for rect, val in zip(bars_dro, dro):
        offset = 0.85 if val >= 0 else -0.95
        va = "bottom" if val >= 0 else "top"
        ax.text(
            rect.get_x() + rect.get_width() / 2.0,
            val + offset,
            f"{val:+.1f}%",
            ha="center",
            va=va,
            fontsize=9.2,
            color=NAVY,
            fontweight="bold",
            zorder=6,
        )

    x_labels = [f"{y}\nYTD" if y == 2026 else str(y) for y in years]
    ax.set_xticks(x)
    ax.set_xticklabels(x_labels, fontsize=9.8)
    ax.set_ylabel("年度净收益率 (%)", fontsize=11.0)
    ax.set_ylim(-18.5, 32.5)
    ax.tick_params(axis="y", labelsize=10.0)

    ax.text(
        idx_2024 + 1.0,
        30.5,
        "严格样本外 OOS",
        ha="center",
        va="top",
        fontsize=9.5,
        color=NAVY,
        fontweight="bold",
    )

    ax.legend(
        loc="upper center",
        bbox_to_anchor=(0.5, 1.15),
        ncol=2,
        frameon=False,
        fontsize=10.0,
        handlelength=1.8,
        columnspacing=1.2,
    )

    # Callout high above 2018-2019 (y > 12%) pointing to bottom-right edge of 2018 bar without crossing -6.8% label or 2019 bar
    callout_box(
        ax,
        f"2018 熊市: {dro[0]:.1f}% vs 裸持 {nh[0]:.1f}%",
        xy=(0 + w * 0.95, dro[0]),
        xytext=(-0.35, 24.5),
        ha="left",
        va="center",
        fontsize=9.5,
        rad=0.16,
    )

    fig.tight_layout(pad=0.4)
    save_both(fig, out_dir, "fig_v2_calendar")


# ---------------------------------------------------------------------------
# Figure 4: fig_v3_510880_history (2007-2026 Full History: Total Return vs Ex-Div)
# ---------------------------------------------------------------------------
def build_fig_v3_510880_history(raw_dir: Path, panel: pd.DataFrame, out_dir: Path) -> None:
    """Plot 510880 total-return vs ex-dividend NAV (2007-01-18..2026-03-26) with window shading."""
    raw = pd.read_parquet(raw_dir / "nav_510880.parquet").copy()
    raw["date"] = pd.to_datetime(raw["date"])
    p_sub = panel[["date", "nav_spot"]].copy()
    p_sub["date"] = pd.to_datetime(p_sub["date"])

    merged = pd.merge(raw, p_sub, on="date", how="inner")
    corr = float(merged["nav"].corr(merged["nav_spot"]))
    assert corr > 0.999, f"510880 raw nav vs panel nav_spot corr too low: {corr:.6f}"
    print(f"[510880 HISTORY OK] Overlap rows={len(merged)}, corr(nav, nav_spot)={corr:.6f}")

    sub = raw[(raw["date"] >= "2007-01-18") & (raw["date"] <= "2026-03-26")].sort_values("date").reset_index(drop=True)
    dates = sub["date"]
    tr = sub["nav"].to_numpy(dtype=float) / float(sub["nav"].iloc[0])
    ex = sub["unit_nav"].to_numpy(dtype=float) / float(sub["unit_nav"].iloc[0])

    fig, ax = plt.subplots(figsize=(6.0, 3.15))
    style_single_axis(ax)

    # Window shading: Research Backtest (2018-2026) and Strict OOS (2024-2026)
    d_bt = pd.Timestamp("2018-01-02")
    d_oos = pd.Timestamp("2024-01-02")
    d_end = pd.Timestamp("2026-03-26")
    ax.axvspan(d_bt, d_oos, color="#EEF4FA", alpha=0.80, zorder=1)
    ax.axvspan(d_oos, d_end, color="#DCE8F5", alpha=0.85, zorder=1)
    ax.axvline(d_bt, color=NAVY, ls="--", lw=0.85, alpha=0.65, zorder=2)
    ax.axvline(d_oos, color=NAVY, ls=":", lw=0.95, alpha=0.80, zorder=2)

    l_tr, = ax.plot(
        dates,
        tr,
        color=NAVY,
        lw=2.0,
        path_effects=HALO_THIN,
        label="510880 全收益累计净值 (含红利再投)",
        zorder=5,
    )
    l_ex, = ax.plot(
        dates,
        ex,
        color=SLATE,
        ls="--",
        lw=1.35,
        label="510880 除权单位净值 (不含分红)",
        zorder=4,
    )

    ax.set_ylabel("累计净值 (2007-01-18 = 1.0)", fontsize=11.0)
    ax.set_xlim(pd.Timestamp("2006-11-01"), pd.Timestamp("2026-06-30"))
    ax.set_ylim(0.35, 3.45)
    ax.xaxis.set_major_locator(mdates.YearLocator(2))
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.tick_params(axis="both", labelsize=10.0)

    # Region labels at top
    ax.text(pd.Timestamp("2021-01-01"), 3.33, "研究回测区间\n(2018–2026, 1,995日)", ha="center", va="top", fontsize=8.8, color=NAVY, fontweight="bold")
    ax.text(pd.Timestamp("2025-02-01"), 3.33, "严格样本外\n(538日)", ha="center", va="top", fontsize=8.8, color=NAVY, fontweight="bold")

    # Clean drawdown annotations in open whitespace (zero overlap)
    ax.annotate("2008 熊市\n(-74%)", xy=(pd.Timestamp("2008-11-04"), 0.68), xytext=(pd.Timestamp("2009-09-01"), 0.52),
                ha="left", va="center", fontsize=8.4, color=CRIMSON, fontweight="bold",
                arrowprops={"arrowstyle": "->,head_width=0.18", "color": CRIMSON, "lw": 0.85})
    ax.annotate("2015 股灾", xy=(pd.Timestamp("2015-08-26"), 1.56), xytext=(pd.Timestamp("2013-02-01"), 2.45),
                ha="center", va="center", fontsize=8.4, color=CRIMSON, fontweight="bold",
                arrowprops={"arrowstyle": "->,head_width=0.18", "color": CRIMSON, "lw": 0.85})
    ax.annotate("2018 熊市", xy=(pd.Timestamp("2018-10-18"), 1.60), xytext=(pd.Timestamp("2017-03-01"), 1.05),
                ha="center", va="center", fontsize=8.4, color=CRIMSON, fontweight="bold",
                arrowprops={"arrowstyle": "->,head_width=0.18", "color": CRIMSON, "lw": 0.85})
    ax.annotate("2020 疫情", xy=(pd.Timestamp("2020-03-23"), 1.61), xytext=(pd.Timestamp("2020-10-01"), 1.02),
                ha="center", va="center", fontsize=8.4, color=CRIMSON, fontweight="bold",
                arrowprops={"arrowstyle": "->,head_width=0.18", "color": CRIMSON, "lw": 0.85})

    ax.legend(
        handles=[l_tr, l_ex],
        loc="upper center",
        bbox_to_anchor=(0.5, 1.15),
        ncol=2,
        frameon=False,
        fontsize=9.8,
        handlelength=1.8,
        columnspacing=1.2,
    )

    fig.tight_layout(pad=0.4)
    save_both(fig, out_dir, "fig_v3_510880_history")


def export_champion_margin_stats(df_champ: pd.DataFrame, out_json: Path) -> dict[str, float]:
    """Export real daily margin & weight statistics for Champion DRO-CVaR (rho=0.05)."""
    oos_mask = df_champ["is_strict_oos"].to_numpy(dtype=bool)
    df_oos = df_champ.loc[oos_mask]

    def _pct_zero(sub: pd.DataFrame) -> float:
        z = (sub["x_fut"].abs() < 1e-6) & (sub["x_put"].abs() < 1e-6)
        return float(z.mean())

    stats = {
        "full_mean_margin": float(df_champ["margin_usage"].mean()),
        "full_median_margin": float(df_champ["margin_usage"].median()),
        "full_p95_margin": float(df_champ["margin_usage"].quantile(0.95)),
        "full_max_margin": float(df_champ["margin_usage"].max()),
        "full_pct_zero_hedge": _pct_zero(df_champ),
        "oos_mean_margin": float(df_oos["margin_usage"].mean()),
        "oos_max_margin": float(df_oos["margin_usage"].max()),
        "oos_pct_zero_hedge": _pct_zero(df_oos),
        "full_mean_abs_fut": float(df_champ["x_fut"].abs().mean()),
        "full_mean_put": float(df_champ["x_put"].mean()),
        "oos_mean_abs_fut": float(df_oos["x_fut"].abs().mean()),
        "oos_mean_put": float(df_oos["x_put"].mean()),
    }
    out_json.write_text(json.dumps(stats, indent=2), encoding="utf-8")
    print(f"[MARGIN STATS OK] Saved to {out_json}: {stats}")
    return stats


# ---------------------------------------------------------------------------
# Main Entrypoint
# ---------------------------------------------------------------------------
def main() -> None:
    configure_style()
    cfg = load_config()
    raw_dir = ROOT / cfg["paths"]["raw_dir"]
    processed_dir = ROOT / cfg["paths"]["processed_dir"]
    outputs_dir = ROOT / cfg["paths"]["outputs_dir"]
    tables_dir = outputs_dir / "tables"
    out_dir = ROOT / "presentation" / "figures"
    out_dir.mkdir(parents=True, exist_ok=True)

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    scen_lora = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]

    curves = run_mainline_and_verify_parity(cfg, panel, options_df, scen_lora, tables_dir)
    champ_v3 = pd.read_parquet(processed_dir / "champion_v3_daily.parquet")
    export_champion_margin_stats(
        champ_v3,
        out_dir / "champion_margin_stats.json",
    )

    build_fig_v3_nav_dd(champ_v3, curves, out_dir)
    build_fig_v3_robustness_plateau(tables_dir, out_dir)
    build_fig_v3_vss_combined(tables_dir, out_dir)
    build_fig_v3_510880_history(raw_dir, panel, out_dir)

    print(f"All 4 v3 presentation figures + champion_margin_stats.json saved to {out_dir}")


if __name__ == "__main__":
    main()
