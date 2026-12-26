"""Batch 07 (atlas_066 - atlas_076): Ch 3.1 + Ch 3.2 Convex CVaR & Two-Period Hedging."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from matplotlib.axes import Axes
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Polygon

from scripts.visual_atlas.tv_engine import (
    BG_3B1B,
    BLUE,
    DOWN,
    FIG_DIR,
    GOLD,
    GRID_3B1B,
    MUTED_3B1B,
    PURPLE,
    TEXT_3B1B,
    UP,
    save_fig,
    setup_3b1b_canvas,
)


def _clean_3b1b_axes(ax: Axes, show_grid: bool = True) -> None:
    """Apply clean minimal 3B1B styling to a single axes."""
    ax.set_facecolor(BG_3B1B)
    if show_grid:
        ax.grid(True, color=GRID_3B1B, linestyle="-", linewidth=0.6, alpha=0.55)
    else:
        ax.grid(False)
    for sp in ("top", "right"):
        ax.spines[sp].set_visible(False)
    for sp in ("left", "bottom"):
        ax.spines[sp].set_color(GRID_3B1B)
        ax.spines[sp].set_linewidth(0.9)


def _glow_line(ax: Axes, x: np.ndarray, y: np.ndarray, color: str, lw: float = 2.6, zorder: int = 3) -> None:
    """Draw a vector curve with subtle 3Blue1Brown outer glow."""
    ax.plot(x, y, color=color, linewidth=lw * 3.2, alpha=0.14, zorder=zorder - 1)
    ax.plot(x, y, color=color, linewidth=lw * 1.8, alpha=0.28, zorder=zorder - 1)
    ax.plot(x, y, color=color, linewidth=lw, alpha=1.0, zorder=zorder)


def build_atlas_066() -> Path:
    """atlas_066: 凸函数光滑大碗 vs 非凸山脉."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="凸函数大碗 vs 非凸山脉",
        subtitle="唯一全局最优 vs 局部极小陷阱",
    )
    fig.subplots_adjust(top=0.83, bottom=0.10, left=0.05, right=0.95)
    _clean_3b1b_axes(ax, show_grid=False)
    ax.set_xlim(-5.2, 5.2)
    ax.set_ylim(-0.6, 4.6)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)

    # Divider
    ax.axvline(0.0, color=GRID_3B1B, linestyle="--", linewidth=1.2, alpha=0.9)

    # Left: Smooth convex bowl
    x_l = np.linspace(-4.6, -0.5, 300)
    y_l = 0.72 * (x_l + 2.55) ** 2 + 0.35
    _glow_line(ax, x_l, y_l, DOWN, lw=2.8)
    ax.fill_between(x_l, -0.2, y_l, color=DOWN, alpha=0.08)

    # Ball rolling to global minimum
    bx_l, by_l = -2.55, 0.35
    ax.scatter([bx_l], [by_l + 0.14], s=260, color=GOLD, zorder=6, edgecolors="#ffffff", linewidth=1.4)
    arr_l = FancyArrowPatch(
        (-4.05, 0.72 * (-4.05 + 2.55) ** 2 + 0.75),
        (-2.82, 0.62),
        connectionstyle="arc3,rad=0.28",
        arrowstyle="-|>,head_length=7,head_width=4",
        color=GOLD,
        lw=2.0,
        zorder=5,
    )
    ax.add_patch(arr_l)
    ax.text(-2.55, 4.05, "凸函数", ha="center", va="center", fontsize=13, fontweight="bold", color=DOWN)
    ax.text(bx_l, -0.18, "唯一全局最低", ha="center", va="center", fontsize=10.5, fontweight="bold", color=GOLD)

    # Right: Non-convex mountain range with a genuine shallow local minimum and a deeper global minimum
    x_r = np.linspace(0.5, 4.6, 400)
    # Two-well potential: shallow local pit near x=1.55, hill barrier near x=2.45, deep global pit near x=3.65
    y_r = (
        2.35
        - 1.15 * np.exp(-((x_r - 1.55) / 0.55) ** 2)
        + 0.70 * np.exp(-((x_r - 2.45) / 0.45) ** 2)
        - 1.95 * np.exp(-((x_r - 3.65) / 0.62) ** 2)
    )
    y_r = y_r - np.min(y_r) + 0.30
    _glow_line(ax, x_r, y_r, UP, lw=2.8)
    ax.fill_between(x_r, -0.2, y_r, color=UP, alpha=0.08)

    # Local minimum (ball stuck in shallow pit)
    local_mask = (x_r > 1.1) & (x_r < 2.1)
    idx_loc = np.argmin(y_r[local_mask])
    lx = x_r[local_mask][idx_loc]
    ly = y_r[local_mask][idx_loc]
    ax.scatter([lx], [ly + 0.14], s=260, color=UP, zorder=6, edgecolors="#ffffff", linewidth=1.4)
    ax.text(lx, ly + 0.65, "局部假坑", ha="center", va="center", fontsize=10.5, fontweight="bold", color=UP)

    # True global minimum
    global_mask = x_r > 3.0
    idx_glob = np.argmin(y_r[global_mask])
    gx, gy = x_r[global_mask][idx_glob], y_r[global_mask][idx_glob]
    ax.scatter([gx], [gy + 0.10], s=160, color=GOLD, marker="*", zorder=6)
    ax.text(gx, gy - 0.38, "真最低点", ha="center", va="center", fontsize=10.5, fontweight="bold", color=GOLD)
    ax.text(2.55, 4.05, "非凸山脉", ha="center", va="center", fontsize=13, fontweight="bold", color=UP)

    return save_fig(fig, FIG_DIR / "atlas_066_convex_bowl_vs_nonconvex.png")


def build_atlas_067() -> Path:
    """atlas_067: 方差 vs VaR vs CVaR 分布对比."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="方差 vs VaR vs CVaR",
        subtitle="误杀右侧盈利 vs 尾部盲区 vs 直击均值",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.07, right=0.96)
    _clean_3b1b_axes(ax, show_grid=True)

    x = np.linspace(-18.0, 14.0, 600)
    # Asymmetric crash-tail distribution
    pdf = 0.80 * np.exp(-0.5 * ((x - 1.2) / 3.2) ** 2) + 0.24 * np.exp(-0.5 * ((x + 9.2) / 3.3) ** 2)
    pdf = pdf / np.trapezoid(pdf, x)

    _glow_line(ax, x, pdf, TEXT_3B1B, lw=2.4)

    var_x = -7.0
    cvar_x = -11.8

    # Left tail (worst 5%)
    tail_mask = x <= var_x
    ax.fill_between(x[tail_mask], 0, pdf[tail_mask], color=UP, alpha=0.38, zorder=2)

    # Upside profit region penalized by symmetric variance
    up_mask = x >= 5.5
    ax.fill_between(x[up_mask], 0, pdf[up_mask], color=BLUE, alpha=0.25, zorder=2)

    # VaR line
    ax.axvline(var_x, color=GOLD, linestyle="--", linewidth=2.0, zorder=4)
    ax.text(var_x + 0.35, 0.082, "VaR = -7%", color=GOLD, fontsize=10.5, fontweight="bold", ha="left")
    ax.text(var_x - 0.35, 0.068, "左侧盲区", color=MUTED_3B1B, fontsize=9.5, ha="right")

    # CVaR marker
    ax.axvline(cvar_x, color=UP, linestyle="-", linewidth=2.2, zorder=5)
    ax.scatter([cvar_x], [0.015], s=110, color=UP, zorder=6, edgecolors="#ffffff", linewidth=1.0)
    ax.annotate(
        "CVaR = -12%\n最惨5%均值",
        xy=(cvar_x, 0.025),
        xytext=(-14.5, 0.056),
        ha="center",
        fontsize=10.0,
        fontweight="bold",
        color=UP,
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.6},
    )

    # Variance symmetric penalty annotation
    ax.annotate(
        "方差误杀大涨",
        xy=(7.5, 0.022),
        xytext=(9.2, 0.060),
        ha="center",
        fontsize=10.0,
        fontweight="bold",
        color=BLUE,
        arrowprops={"arrowstyle": "->", "color": BLUE, "lw": 1.6},
    )

    ax.set_xlim(-18.0, 14.0)
    ax.set_ylim(0.0, 0.098)
    ax.set_xlabel("收益率 (%)", fontsize=10.5, color=TEXT_3B1B)
    ax.set_yticks([])

    return save_fig(fig, FIG_DIR / "atlas_067_variance_var_cvar_compare.png")


def build_atlas_068() -> Path:
    """atlas_068: 20个情景按亏损排序 (cvar_20_toy, VaR=9%, CVaR=12%)."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="20 情景亏损排序 · 最惨 5%",
        subtitle="19 根温和情景 (-4%..9%) + 最右 1 根红柱 (VaR = 9%, CVaR = 12%)",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.08, right=0.96)
    _clean_3b1b_axes(ax, show_grid=True)

    s_idx = np.arange(1, 21)
    losses = np.array(
        [-4.0, -3.0, -2.0, -2.0, -1.0, -1.0, 0.0, 0.0, 1.0, 1.0, 2.0, 2.0, 3.0, 3.0, 4.0, 5.0, 6.0, 7.0, 9.0, 12.0]
    )

    colors = [DOWN if v < 0 else (BLUE if i < 19 else UP) for i, v in enumerate(losses)]
    alphas = [0.72 if i < 19 else 0.95 for i in range(20)]

    ax.axhline(0.0, color=MUTED_3B1B, linewidth=1.0, zorder=2)
    for x_val, y_val, col, alp in zip(s_idx, losses, colors, alphas):
        ax.bar(x_val, y_val, width=0.68, color=col, alpha=alp, edgecolor="none", zorder=3)

    # Highlight VaR = 9% and CVaR = 12%
    ax.axhline(9.0, color=GOLD, linestyle=":", linewidth=1.4, alpha=0.85, zorder=4)
    ax.text(16.0, 9.3, "VaR(95%) = 9%", ha="center", va="bottom", fontsize=9.8, fontweight="bold", color=GOLD)

    ax.axhline(12.0, color=UP, linestyle="--", linewidth=1.6, alpha=0.85, zorder=4)
    ax.text(20.0, 12.45, "12%", ha="center", va="bottom", fontsize=11.5, fontweight="bold", color=UP)
    ax.text(12.5, 12.45, "CVaR(95%) = 12% (最惨5%)", ha="center", va="bottom", fontsize=10.5, fontweight="bold", color=UP)
    ax.text(8.5, 5.2, "19 根温和情景 (-4%..9%)", ha="center", va="center", fontsize=10.2, fontweight="bold", color=MUTED_3B1B)

    ax.set_xlim(0.2, 20.8)
    ax.set_ylim(-5.2, 14.2)
    ax.set_xticks([1, 5, 10, 15, 19, 20])
    ax.set_xlabel("情景序号 (按亏损从小到大)", fontsize=10.0, color=TEXT_3B1B)
    ax.set_ylabel("亏损 (%)", fontsize=10.0, color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_068_20_scenarios_worst5_bars.png")


def build_atlas_069() -> Path:
    """atlas_069: Rockafellar-Uryasev 辅助函数 F(η) 分段线性碗底."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="Rockafellar–Uryasev 辅助函数 F(η)",
        subtitle="分段线性凸碗 · 平底 [9%, 12%] 锁死 VaR = 9% 与 CVaR = 12%",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.08, right=0.96)
    _clean_3b1b_axes(ax, show_grid=True)

    # Exact RU function for cvar_20_toy (alpha=0.95 -> scale=1/(0.05*20)=1)
    losses = np.array(
        [-4.0, -3.0, -2.0, -2.0, -1.0, -1.0, 0.0, 0.0, 1.0, 1.0, 2.0, 2.0, 3.0, 3.0, 4.0, 5.0, 6.0, 7.0, 9.0, 12.0]
    )
    eta = np.linspace(5.0, 15.5, 500)
    f_eta = np.array([e + np.sum(np.maximum(losses - e, 0.0)) for e in eta])

    _glow_line(ax, eta, f_eta, BLUE, lw=2.8)

    # Highlight flat optimal bottom [9, 12]
    flat_mask = (eta >= 9.0) & (eta <= 12.0)
    ax.plot(eta[flat_mask], f_eta[flat_mask], color=GOLD, linewidth=4.2, zorder=5)
    ax.scatter([6.0, 7.0], [16.0, 14.0], s=50, color=DOWN, zorder=6)
    ax.scatter([9.0, 12.0], [12.0, 12.0], s=70, color=GOLD, zorder=6)

    ax.axvspan(9.0, 12.0, color=GOLD, alpha=0.12, zorder=1)
    ax.text(10.5, 12.55, "斜率 = 0\nCVaR* = 12%", ha="center", va="bottom", fontsize=10.5, fontweight="bold", color=GOLD)
    ax.text(10.5, 10.6, "平底 [9%, 12%] (VaR = 9%)", ha="center", va="center", fontsize=10.0, fontweight="bold", color=GOLD)

    # Exact piecewise slope annotations
    ax.text(6.35, 16.0, "斜率 = -2", ha="center", fontsize=9.5, fontweight="bold", color=DOWN, rotation=-50)
    ax.text(7.9, 13.8, "斜率 = -1", ha="center", fontsize=9.5, fontweight="bold", color=DOWN, rotation=-32)
    ax.text(13.8, 14.3, "斜率 = +1", ha="center", fontsize=10.0, fontweight="bold", color=UP, rotation=30)

    ax.set_xlim(5.0, 15.5)
    ax.set_ylim(9.8, 19.5)
    ax.set_xlabel("阈值 η (%)", fontsize=10.0, color=TEXT_3B1B)
    ax.set_ylabel("F(η) (%)", fontsize=10.0, color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_069_ru_piecewise_slope.png")


def build_atlas_070() -> Path:
    """atlas_070: 300 根排序情景柱状图上的 95% 激光切线 η."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="300 情景 95% 激光切线 η",
        subtitle="仅最右 15 根穿透激光线产生非零松弛 z_s > 0",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.08, right=0.96)
    _clean_3b1b_axes(ax, show_grid=True)

    n = 300
    x = np.arange(1, n + 1)
    # Smoothly rising sorted losses with fat tail at top 15
    base = np.linspace(-2.5, 7.5, 285)
    tail = 7.5 + np.linspace(0.3, 9.5, 15) ** 1.05
    losses = np.concatenate([base, tail])
    eta_cut = 7.5

    # Below-cut bars (285)
    ax.bar(x[:285], losses[:285], width=1.0, color=BLUE, alpha=0.55, edgecolor="none", zorder=2)

    # Top 15 bars: base up to eta_cut + excess z_s > 0 in bright RED
    ax.bar(x[285:], np.full(15, eta_cut), width=1.0, color=BLUE, alpha=0.40, edgecolor="none", zorder=2)
    ax.bar(
        x[285:],
        losses[285:] - eta_cut,
        bottom=eta_cut,
        width=1.0,
        color=UP,
        alpha=0.95,
        edgecolor="none",
        zorder=4,
    )

    # Laser cut line
    ax.axhline(eta_cut, color=GOLD, linestyle="-", linewidth=2.2, zorder=5)
    ax.axhline(eta_cut, color=GOLD, linestyle="-", linewidth=6.5, alpha=0.16, zorder=4)

    ax.text(90, eta_cut + 0.65, "95% 激光线 η = 7.5%", color=GOLD, fontsize=10.5, fontweight="bold")
    ax.text(140, 2.0, "z_s = 0 (285 根)", color=MUTED_3B1B, fontsize=10.5, fontweight="bold", ha="center")
    ax.annotate(
        "z_s > 0 (15 根)",
        xy=(293, 12.5),
        xytext=(235, 14.5),
        ha="center",
        fontsize=10.5,
        fontweight="bold",
        color=UP,
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.8},
    )

    ax.set_xlim(0, 305)
    ax.set_ylim(-3.5, 19.0)
    ax.set_xlabel("排序情景 (1 → 300)", fontsize=10.0, color=TEXT_3B1B)
    ax.set_ylabel("亏损 (%)", fontsize=10.0, color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_070_300_cvar_laser_cut.png")


def build_atlas_071() -> Path:
    """atlas_071: 1亿元30%保证金硬上限下的二维可行域多边形."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="30% 保证金硬上限 · 二维可行域",
        subtitle="1 亿元资金池 · 平静期宽敞 vs 危机期斜切收窄",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.08, right=0.96)
    _clean_3b1b_axes(ax, show_grid=True)

    # Calm period: 0.16*|x_fut| + 0.14*x_put <= 0.30, |x_fut|<=1.0, x_put<=1.0
    calm_pts = np.array([[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.875, 1.0], [0.0, 1.0]])
    # Actually 0.16*1 + 0.14*1 = 0.30 -> corner at (1, 1) fits; let's make calm diagonal visible:
    # 0.22*|x_fut| + 0.18*x_put <= 0.30 -> x_put(1.0)=0.44, x_fut(1.0)=0.545
    calm_pts = np.array([[0.0, 0.0], [1.0, 0.0], [1.0, 0.44], [0.55, 1.0], [0.0, 1.0]])
    # Crisis period: 0.35*|x_fut| + 0.38*x_put <= 0.30 -> intercepts 0.857 and 0.789
    crisis_pts = np.array([[0.0, 0.0], [0.86, 0.0], [0.0, 0.79]])

    poly_calm = Polygon(calm_pts, closed=True, facecolor=BLUE, edgecolor=BLUE, alpha=0.22, lw=2.2, zorder=2)
    poly_calm_edge = Polygon(calm_pts, closed=True, facecolor="none", edgecolor=BLUE, lw=2.2, zorder=3)
    poly_crisis = Polygon(crisis_pts, closed=True, facecolor=UP, edgecolor=UP, alpha=0.32, lw=2.4, zorder=4)
    poly_crisis_edge = Polygon(crisis_pts, closed=True, facecolor="none", edgecolor=UP, lw=2.4, zorder=5)

    ax.add_patch(poly_calm)
    ax.add_patch(poly_calm_edge)
    ax.add_patch(poly_crisis)
    ax.add_patch(poly_crisis_edge)

    ax.text(0.68, 0.58, "平静期可行域", color=BLUE, fontsize=11.0, fontweight="bold", ha="center")
    ax.text(0.32, 0.25, "危机期\n斜切收窄", color=UP, fontsize=11.0, fontweight="bold", ha="center")
    ax.text(0.76, 0.90, "30% 硬上限", color=GOLD, fontsize=10.0, fontweight="bold")

    ax.set_xlim(-0.04, 1.15)
    ax.set_ylim(-0.04, 1.15)
    ax.set_xlabel("空头期货 |x_fut|", fontsize=10.5, color=TEXT_3B1B)
    ax.set_ylabel("看跌期权 x_put", fontsize=10.5, color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_071_margin_feasible_polygon.png")


def build_atlas_072() -> Path:
    """atlas_072: 仓位从 -0.20 -> -0.35 的最优单向分解 vs 对倒浪费."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="L1 换手分解 · 拒绝双倍对倒",
        subtitle="-0.20 → -0.35 · 最优单向 vs 自买自卖",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.06, right=0.96)
    _clean_3b1b_axes(ax, show_grid=False)

    ax.set_xlim(-0.42, -0.04)
    ax.set_ylim(0.0, 3.2)
    ax.set_yticks([])
    for sp in ("left", "right", "top"):
        ax.spines[sp].set_visible(False)

    for xv, lbl in [(-0.35, "-0.35\n目标"), (-0.20, "-0.20\n起点"), (-0.10, "-0.10")]:
        ax.axvline(xv, color=GRID_3B1B, linestyle="--", linewidth=1.1, zorder=1)

    # Top track: Optimal one-way split u+=0, u-=0.15
    y_top = 2.25
    ax.scatter([-0.20, -0.35], [y_top, y_top], s=110, color=DOWN, zorder=5)
    ax.add_patch(
        FancyArrowPatch(
            (-0.20, y_top),
            (-0.35, y_top),
            arrowstyle="-|>,head_length=8,head_width=5",
            color=DOWN,
            lw=3.2,
            zorder=4,
        )
    )
    ax.text(-0.275, y_top + 0.25, "$u^+ = 0,\\; u^- = 0.15$ (最优单向)", ha="center", fontsize=11.0, fontweight="bold", color=DOWN)

    # Bottom track: Wasteful wash trade u+=0.10, u-=0.25
    y_bot = 1.05
    ax.scatter([-0.20, -0.10, -0.35], [y_bot, y_bot, y_bot], s=95, color=UP, zorder=5)
    ax.add_patch(
        FancyArrowPatch(
            (-0.20, y_bot + 0.08),
            (-0.10, y_bot + 0.08),
            arrowstyle="-|>,head_length=7,head_width=4",
            color=GOLD,
            lw=2.6,
            zorder=4,
        )
    )
    ax.add_patch(
        FancyArrowPatch(
            (-0.10, y_bot - 0.10),
            (-0.35, y_bot - 0.10),
            arrowstyle="-|>,head_length=8,head_width=5",
            color=UP,
            lw=2.8,
            zorder=4,
        )
    )
    ax.text(-0.15, y_bot + 0.28, "$u^+ = +0.10$", ha="center", fontsize=10.0, fontweight="bold", color=GOLD)
    ax.text(-0.225, y_bot - 0.36, "$u^- = 0.25$ (对倒多付手续费)", ha="center", fontsize=10.5, fontweight="bold", color=UP)

    ax.set_xticks([-0.35, -0.20, -0.10])
    ax.set_xticklabels(["-0.35 (目标)", "-0.20 (起点)", "-0.10"], fontsize=10.0, color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_072_l1_turnover_split.png")


def build_atlas_073() -> Path:
    """atlas_073: 短视5日盲区 vs 两期前瞻双探照灯视野."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="短视 5 日盲区 vs 两期前瞻视野",
        subtitle=r"$0.25\,\mathrm{CVaR}_5 + 0.75\,\mathrm{CVaR}_{10}$ 双探照灯",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.06, right=0.96)
    _clean_3b1b_axes(ax, show_grid=False)

    ax.set_xlim(-0.5, 11.2)
    ax.set_ylim(0.0, 4.2)
    ax.set_yticks([])
    for sp in ("left", "right", "top"):
        ax.spines[sp].set_visible(False)

    # Top lane: Myopic 5d
    y_m = 2.95
    ax.add_patch(FancyBboxPatch((0.0, y_m - 0.45), 5.0, 0.90, boxstyle="round,pad=0.05", facecolor=BLUE, edgecolor=BLUE, alpha=0.30, lw=2.0))
    ax.add_patch(FancyBboxPatch((5.0, y_m - 0.45), 5.0, 0.90, boxstyle="round,pad=0.05", facecolor=GRID_3B1B, edgecolor=MUTED_3B1B, linestyle="--", alpha=0.45, lw=1.4))
    ax.text(2.5, y_m, r"$\mathrm{CVaR}_5$ (短视)", ha="center", va="center", fontsize=11.0, fontweight="bold", color=BLUE)
    ax.text(7.5, y_m, "5日盲区", ha="center", va="center", fontsize=11.0, fontweight="bold", color=MUTED_3B1B)
    ax.scatter([8.2], [y_m + 0.55], s=140, color=UP, marker="v", zorder=6)
    ax.text(8.2, y_m + 0.75, "第8日暴跌", ha="center", fontsize=9.5, fontweight="bold", color=UP)

    # Bottom lane: Two-period dual spotlight
    y_t = 1.25
    ax.add_patch(FancyBboxPatch((0.0, y_t - 0.45), 5.0, 0.90, boxstyle="round,pad=0.05", facecolor=DOWN, edgecolor=DOWN, alpha=0.28, lw=2.0))
    ax.add_patch(FancyBboxPatch((0.0, y_t - 0.62), 10.0, 1.24, boxstyle="round,pad=0.05", facecolor=GOLD, edgecolor=GOLD, alpha=0.14, lw=2.2))
    ax.text(2.5, y_t, r"$0.25\,\mathrm{CVaR}_5$", ha="center", va="center", fontsize=10.5, fontweight="bold", color=DOWN)
    ax.text(7.5, y_t, r"$0.75\,\mathrm{CVaR}_{10}$ (前瞻照亮)", ha="center", va="center", fontsize=11.0, fontweight="bold", color=GOLD)

    ax.set_xticks([0, 5, 10])
    ax.set_xticklabels(["t (当前)", "t+5 (第一期)", "t+10 (第二期)"], fontsize=10.0, color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_073_myopic_5d_vs_two_period_10d.png")


def build_atlas_074() -> Path:
    """atlas_074: T-6 短视盲目开旧仓 vs 两期前瞻冷静忍耐 1 天."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="T-6 日展期前夕 · 短视浪费 vs 冷静忍耐",
        subtitle="短视连亏双边手续费 vs 前瞻一步到位",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.06, right=0.96)
    _clean_3b1b_axes(ax, show_grid=False)

    ax.set_xlim(-0.6, 3.6)
    ax.set_ylim(0.0, 3.6)
    ax.set_yticks([])
    for sp in ("left", "right", "top"):
        ax.spines[sp].set_visible(False)

    # Vertical roll line at x=2 (T-5)
    ax.axvline(2.0, color=GOLD, linestyle="--", linewidth=1.8, alpha=0.85, zorder=2)
    ax.text(2.06, 3.30, "T-5 移仓日", ha="left", fontsize=10.5, fontweight="bold", color=GOLD)

    # Top path: Myopic
    ym = 2.45
    ax.scatter([0, 1, 2, 3], [ym, ym, ym, ym], s=100, color=UP, zorder=5)
    ax.plot([0, 3], [ym, ym], color=UP, lw=2.4, alpha=0.75, zorder=3)
    ax.text(1.0, ym + 0.25, "T-6 开旧仓", ha="center", fontsize=10.0, fontweight="bold", color=UP)
    ax.text(
        2.0,
        ym - 0.34,
        "平旧 + 开新\n白亏双边费",
        ha="center",
        va="top",
        fontsize=9.8,
        fontweight="bold",
        color=UP,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": BG_3B1B, "edgecolor": "none", "alpha": 0.92},
        zorder=6,
    )

    # Bottom path: Two-period
    yt = 1.00
    ax.scatter([0, 1, 2, 3], [yt, yt, yt, yt], s=100, color=DOWN, zorder=5)
    ax.plot([0, 3], [yt, yt], color=DOWN, lw=2.4, alpha=0.75, zorder=3)
    ax.text(1.0, yt + 0.25, "忍耐 1 天", ha="center", fontsize=10.0, fontweight="bold", color=DOWN)
    ax.text(2.5, yt + 0.25, "直接开新仓 (省费)", ha="center", fontsize=10.0, fontweight="bold", color=DOWN)

    ax.set_xticks([0, 1, 2, 3])
    ax.set_xticklabels(["T-7", "T-6", "T-5", "T-4"], fontsize=10.5, color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_074_t6_myopic_fee_waste.png")


def build_atlas_075() -> Path:
    """atlas_075: 两期展期耦合公式 x_after_roll = (1 - r_j) x_t."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="两期展期耦合联动",
        subtitle="x_t^(after_roll) = (1 - r_j) · x_t",
    )
    fig.subplots_adjust(top=0.83, bottom=0.10, left=0.05, right=0.95)
    _clean_3b1b_axes(ax, show_grid=False)

    ax.set_xlim(0.0, 10.0)
    ax.set_ylim(0.0, 5.0)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)

    # Box 1: Period 1 position x_t
    b1 = FancyBboxPatch((0.6, 1.8), 2.3, 1.5, boxstyle="round,pad=0.12", facecolor=BLUE, edgecolor=BLUE, alpha=0.25, lw=2.2)
    ax.add_patch(b1)
    ax.text(1.75, 2.75, "一期仓位", ha="center", va="center", fontsize=11.5, fontweight="bold", color=TEXT_3B1B)
    ax.text(1.75, 2.20, "x_t", ha="center", va="center", fontsize=13.0, fontweight="bold", color=BLUE)

    # Gate: Roll decay (1 - r_j)
    b2 = FancyBboxPatch((3.85, 2.0), 2.3, 1.1, boxstyle="round,pad=0.12", facecolor=GOLD, edgecolor=GOLD, alpha=0.22, lw=2.2)
    ax.add_patch(b2)
    ax.text(5.0, 2.55, "展期衰减\n× (1 - r_j)", ha="center", va="center", fontsize=11.0, fontweight="bold", color=GOLD)

    # Box 3: Period 2 start
    b3 = FancyBboxPatch((7.1, 1.8), 2.4, 1.5, boxstyle="round,pad=0.12", facecolor=DOWN, edgecolor=DOWN, alpha=0.25, lw=2.2)
    ax.add_patch(b3)
    ax.text(8.3, 2.75, "二期起点", ha="center", va="center", fontsize=11.5, fontweight="bold", color=TEXT_3B1B)
    ax.text(8.3, 2.20, "(1 - r_j) x_t", ha="center", va="center", fontsize=12.0, fontweight="bold", color=DOWN)

    # Arrows
    ax.add_patch(FancyArrowPatch((3.02, 2.55), (3.73, 2.55), arrowstyle="-|>,head_length=8,head_width=5", color=TEXT_3B1B, lw=2.2))
    ax.add_patch(FancyArrowPatch((6.27, 2.55), (6.98, 2.55), arrowstyle="-|>,head_length=8,head_width=5", color=TEXT_3B1B, lw=2.2))

    # Formula badge below
    ax.text(5.0, 0.85, r"$x_t^{\mathrm{after\_roll}} = (1 - r_j)\,x_t$", ha="center", va="center", fontsize=13.5, fontweight="bold", color=GOLD)

    return save_fig(fig, FIG_DIR / "atlas_075_roll_coupled_reset_map.png")


def build_atlas_076() -> Path:
    """atlas_076: 六项联合目标函数物理天平."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="六项联合目标函数 · 物理天平",
        subtitle="尾部风险 + 鲁棒惩罚  vs  预期收益 + 三重成本",
    )
    fig.subplots_adjust(top=0.83, bottom=0.08, left=0.05, right=0.95)
    _clean_3b1b_axes(ax, show_grid=False)

    ax.set_xlim(0.0, 10.0)
    ax.set_ylim(0.0, 5.2)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)

    # Fulcrum triangle & vertical pillar
    fulcrum = Polygon([[4.45, 0.35], [5.55, 0.35], [5.0, 1.35]], closed=True, facecolor=MUTED_3B1B, edgecolor=TEXT_3B1B, alpha=0.55, lw=1.6)
    ax.add_patch(fulcrum)
    ax.plot([5.0, 5.0], [1.35, 4.45], color=TEXT_3B1B, lw=3.0)

    # Balance beam high above blocks
    ax.plot([1.8, 8.2], [4.45, 4.45], color=GOLD, lw=4.0, solid_capstyle="round")
    ax.scatter([5.0], [4.45], s=130, color=GOLD, zorder=6)

    # Left pan suspension & tray (wires go outside the stacked blocks)
    ax.plot([2.2, 1.15], [4.45, 1.95], color=MUTED_3B1B, lw=1.5, zorder=1)
    ax.plot([2.2, 3.25], [4.45, 1.95], color=MUTED_3B1B, lw=1.5, zorder=1)
    ax.plot([1.10, 3.30], [1.95, 1.95], color=TEXT_3B1B, lw=3.0, zorder=2)

    # Right pan suspension & tray
    ax.plot([7.8, 6.75], [4.45, 1.95], color=MUTED_3B1B, lw=1.5, zorder=1)
    ax.plot([7.8, 8.85], [4.45, 1.95], color=MUTED_3B1B, lw=1.5, zorder=1)
    ax.plot([6.70, 8.90], [1.95, 1.95], color=TEXT_3B1B, lw=3.0, zorder=2)

    # Left pan blocks (3 items, cleanly stacked inside tray without wire overlap)
    left_items = [
        (r"$0.25\,\mathrm{CVaR}_5$", UP),
        (r"$0.75\,\mathrm{CVaR}_{10}$", UP),
        ("鲁棒惩罚", PURPLE),
    ]
    for idx, (lbl, col) in enumerate(left_items):
        yb = 2.04 + idx * 0.56
        box = FancyBboxPatch((1.35, yb), 1.70, 0.46, boxstyle="round,pad=0.04", facecolor=col, edgecolor="#ffffff", alpha=0.92, lw=0.8, zorder=4)
        ax.add_patch(box)
        ax.text(2.20, yb + 0.23, lbl, ha="center", va="center", fontsize=9.8, fontweight="bold", color="#ffffff", zorder=5)

    # Right pan blocks (3 items representing return + triple costs)
    right_items = [
        ("预期收益", DOWN),
        ("换手成本 (一期/二期)", BLUE),
        ("展期成本", GOLD),
    ]
    for idx, (lbl, col) in enumerate(right_items):
        yb = 2.04 + idx * 0.56
        box = FancyBboxPatch((6.95, yb), 1.70, 0.46, boxstyle="round,pad=0.04", facecolor=col, edgecolor="#ffffff", alpha=0.92, lw=0.8, zorder=4)
        ax.add_patch(box)
        ax.text(7.80, yb + 0.23, lbl, ha="center", va="center", fontsize=9.2, fontweight="bold", color="#ffffff", zorder=5)

    ax.text(2.20, 1.52, "风险与鲁棒项", ha="center", fontsize=10.5, fontweight="bold", color=UP)
    ax.text(7.80, 1.52, "收益与三重成本", ha="center", fontsize=10.5, fontweight="bold", color=DOWN)

    return save_fig(fig, FIG_DIR / "atlas_076_six_term_balance_scale.png")


def build_all() -> list[Path]:
    """Generate all 11 figures in Batch 07 (atlas_066 to atlas_076)."""
    builders = [
        build_atlas_066,
        build_atlas_067,
        build_atlas_068,
        build_atlas_069,
        build_atlas_070,
        build_atlas_071,
        build_atlas_072,
        build_atlas_073,
        build_atlas_074,
        build_atlas_075,
        build_atlas_076,
    ]
    return [fn() for fn in builders]
