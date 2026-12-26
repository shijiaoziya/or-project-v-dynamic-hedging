"""Batch 09 (atlas_089 - atlas_099): Ch 4 Execution & Ch 5.1-5.2 Performance/Risk Visuals."""

from __future__ import annotations

from pathlib import Path

import matplotlib.dates as mdates
import numpy as np
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch, Wedge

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
    PANEL,
    TEXT,
    TEXT_3B1B,
    UP,
    load_champion_daily,
    load_market_panel,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
)


def fig_089() -> Path:
    """每日 15:00 收盘 MTM 严密三步时钟."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        title="每日 15:00 收盘 MTM 三步时钟",
        subtitle="先结算 · 再决策 · 后调仓（零前视偏差）",
    )
    fig.subplots_adjust(top=0.80, bottom=0.06, left=0.03, right=0.97)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 56)
    ax.axis("off")

    # Left: 15:00 Clock Face
    cx, cy, r = 11.0, 29.0, 8.8
    outer = Circle((cx, cy), r, facecolor="#162032", edgecolor=GOLD, linewidth=2.6)
    ax.add_patch(outer)
    for ang in np.linspace(0, 2 * np.pi, 12, endpoint=False):
        x1, y1 = cx + 0.80 * r * np.cos(ang), cy + 0.80 * r * np.sin(ang)
        x2, y2 = cx + 0.92 * r * np.cos(ang), cy + 0.92 * r * np.sin(ang)
        ax.plot([x1, x2], [y1, y2], color=MUTED_3B1B, lw=1.3)
    # 15:00 hands: hour at 3 o'clock (0 rad), minute at 12 o'clock (pi/2 rad)
    ax.plot([cx, cx + 0.52 * r], [cy, cy], color=GOLD, lw=3.0, solid_capstyle="round")
    ax.plot([cx, cx], [cy, cy + 0.72 * r], color=TEXT_3B1B, lw=2.2, solid_capstyle="round")
    ax.add_patch(Circle((cx, cy), 0.7, facecolor=GOLD, edgecolor="none", zorder=5))
    ax.text(cx, cy - r - 3.6, "15:00 收盘", ha="center", va="center", fontsize=11.5, fontweight="bold", color=GOLD)

    # Three sequential step cards
    steps = [
        ("Step 1", "旧仓结算", "MTM 盯市", BLUE, 33.0),
        ("Step 2", "因果优化", "t 日信号", GOLD, 57.5),
        ("Step 3", "扣费建仓", "新仓位", UP, 82.0),
    ]

    # Arrow from clock to Step 1
    ax.add_patch(
        FancyArrowPatch(
            (cx + r + 1.0, cy),
            (33.0 - 9.4, cy),
            arrowstyle="-|>,head_length=6,head_width=4",
            color=GOLD,
            lw=2.0,
        )
    )

    for idx, (tag, main_lbl, sub_lbl, col, x_center) in enumerate(steps):
        w_box, h_box = 17.5, 22.0
        box = FancyBboxPatch(
            (x_center - w_box / 2, cy - h_box / 2),
            w_box,
            h_box,
            boxstyle="round,pad=0.6,rounding_size=2.0",
            facecolor="#162032",
            edgecolor=col,
            linewidth=2.2,
        )
        ax.add_patch(box)
        # Top pill
        pill = FancyBboxPatch(
            (x_center - 5.2, cy + h_box / 2 - 4.2),
            10.4,
            3.4,
            boxstyle="round,pad=0.2,rounding_size=1.2",
            facecolor=col,
            edgecolor="none",
        )
        ax.add_patch(pill)
        ax.text(x_center, cy + h_box / 2 - 2.5, tag, ha="center", va="center", fontsize=9.5, fontweight="bold", color="#0f141e")
        ax.text(x_center, cy + 1.2, main_lbl, ha="center", va="center", fontsize=13.0, fontweight="bold", color=TEXT_3B1B)
        ax.text(x_center, cy - 5.2, sub_lbl, ha="center", va="center", fontsize=10.0, color=MUTED_3B1B)

        if idx < 2:
            next_x = steps[idx + 1][4]
            ax.add_patch(
                FancyArrowPatch(
                    (x_center + w_box / 2 + 1.0, cy),
                    (next_x - w_box / 2 - 1.0, cy),
                    arrowstyle="-|>,head_length=6,head_width=4",
                    color=TEXT_3B1B,
                    lw=2.0,
                )
            )

    # Bottom causal bar
    ax.plot([31.0 - 8.5, 81.0 + 8.5], [10.0, 10.0], color=GRID_3B1B, lw=2.0)
    ax.text(56.0, 6.2, "t 日收盘价决定 t→t+1 仓位 · 严禁未来函数", ha="center", va="center", fontsize=10.0, color=MUTED_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_089_daily_1500_mtm_clock.png")


def fig_090() -> Path:
    """1 亿元账户连续 3 天净值台阶."""
    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.4),
        title="1 亿元账户连续 3 日净值台阶",
        subtitle="逐日盯市（MTM）真实账本演进（单位：亿元）",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.09, right=0.95)

    days = np.array([0, 1, 2, 3])
    labels = ["Day 0\n初始", "Day 1\n常态", "Day 2\n加仓", "Day 3\n展期"]
    navs = np.array([1.0000, 1.0035, 0.9828931275, 0.9867042956])
    deltas = [None, +0.0035, 0.9828931275 - 1.0035, 0.9867042956 - 0.9828931275]
    delta_txt = ["", "+35.00万 (+0.35%)", "-206.07万 (-2.05%)", "+38.11万 (+0.39%)"]
    exact_labels = ["100,000,000.00", "100,350,000.00", "98,289,312.75", "98,670,429.56"]

    # Step curve
    ax.step(days, navs, where="post", color=GOLD, lw=2.6, zorder=4)
    ax.plot(days, navs, "o", color=GOLD, markersize=8.5, markeredgecolor=BG, markeredgewidth=1.5, zorder=5)

    # Delta bars between steps
    for i in range(1, len(days)):
        prev_v = navs[i - 1]
        curr_v = navs[i]
        d = deltas[i]
        col = UP if d >= 0 else DOWN
        bottom = min(prev_v, curr_v)
        height = abs(d)
        ax.bar(days[i], height, bottom=bottom, width=0.42, color=col, alpha=0.85, edgecolor=col, lw=1.2, zorder=3)
        y_txt = max(prev_v, curr_v) + 0.0022
        ax.text(days[i], y_txt, delta_txt[i], ha="center", va="bottom", fontsize=9.5, fontweight="bold", color=col)

    # Base Day 0 bar
    ax.bar(0, 0.004, bottom=navs[0] - 0.002, width=0.42, color=BLUE, alpha=0.85, zorder=3)

    # Value callouts on each point
    offsets = [0.0025, -0.0042, -0.0042, -0.0042]
    for x, y, off, lbl in zip(days, navs, offsets, exact_labels):
        va = "bottom" if off > 0 else "top"
        ax.text(
            x,
            y + off,
            f"{lbl}元",
            ha="center",
            va=va,
            fontsize=9.6,
            fontweight="bold",
            color=TEXT,
            bbox={"boxstyle": "round,pad=0.25", "facecolor": PANEL, "edgecolor": GRID, "lw": 0.9},
        )

    ax.axhline(1.0000, color=MUTED, ls=":", lw=1.1, alpha=0.7)
    ax.set_xticks(days)
    ax.set_xticklabels(labels, color=TEXT, fontsize=9.5)
    ax.set_ylim(0.973, 1.013)
    ax.set_xlim(-0.55, 3.55)
    ax.set_ylabel("账户净值（亿元）", fontsize=10.5)

    return save_fig(fig, FIG_DIR / "atlas_090_100m_3day_ledger_flow.png")


def fig_091() -> Path:
    """毛收益到净收益三层摩擦扣除瀑布图."""
    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.4),
        title="毛收益到净收益三层摩擦扣除瀑布图",
        subtitle="年化摩擦合计 0.2808%（线性滑点 0.1655% + 平方根冲击 0.1153%）",
    )
    fig.subplots_adjust(top=0.81, bottom=0.14, left=0.09, right=0.95)

    # Exact annualized figures from champion_v3_summary + prompt friction breakdown
    gross = 9.0355
    slip = 0.1655
    impact = 0.1153
    net = gross - slip - impact  # 8.7547% (arithmetic friction deduction from 9.0355%)

    x = np.arange(4)
    cats = ["毛收益", "线性滑点", "平方根冲击", "净收益"]
    bottoms = [0.0, gross - slip, net, 0.0]
    heights = [gross, slip, impact, net]
    colors = [UP, DOWN, DOWN, GOLD]

    ax.bar(x, heights, bottom=bottoms, width=0.48, color=colors, edgecolor="none", alpha=0.92, zorder=3)

    # Connector dashed lines
    ax.plot([0.24, 0.76], [gross, gross], color=MUTED, ls="--", lw=1.1)
    ax.plot([1.24, 1.76], [gross - slip, gross - slip], color=MUTED, ls="--", lw=1.1)
    ax.plot([2.24, 2.76], [net, net], color=MUTED, ls="--", lw=1.1)

    labels = [f"+{gross:.2f}%", f"-{slip:.4f}%", f"-{impact:.4f}%", f"+{net:.2f}%"]
    for i, (b, h, lbl, col) in enumerate(zip(bottoms, heights, labels, colors)):
        y_pos = b + h + 0.18 if i in (0, 3) else b + h + 0.16
        ax.text(i, y_pos, lbl, ha="center", va="bottom", fontsize=11.0, fontweight="bold", color=col)

    # Bracket annotation for total friction 0.2808%
    ax.annotate(
        "年化总摩擦 -0.2808%",
        xy=(1.5, gross - slip),
        xytext=(1.5, 6.2),
        ha="center",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color=DOWN,
        bbox={"boxstyle": "round,pad=0.35", "facecolor": PANEL, "edgecolor": DOWN, "lw": 1.2},
        arrowprops={"arrowstyle": "->", "color": DOWN, "lw": 1.5},
    )

    ax.set_xticks(x)
    ax.set_xticklabels(cats, color=TEXT, fontsize=10.5, fontweight="bold")
    ax.set_ylim(0, 10.6)
    ax.set_ylabel("年化收益率 (%)", fontsize=10.5)

    return save_fig(fig, FIG_DIR / "atlas_091_gross_to_net_waterfall.png")


def fig_092() -> Path:
    """同合约结算无跳空."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        title="同合约结算无跳空机制",
        subtitle="旧合约平仓与新合约开仓独立核算 · 杜绝拼接假跳空",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.08, right=0.95)

    t1 = np.linspace(0, 5, 40)
    t2 = np.linspace(5, 10, 40)
    rng = np.random.default_rng(12)
    p1 = 100.0 + np.cumsum(rng.normal(0.02, 0.28, size=len(t1)))
    p2 = (p1[-1] + 3.6) + np.cumsum(rng.normal(0.04, 0.28, size=len(t2)))

    y_min = min(p1.min(), p2.min()) - 1.5
    y_max = max(p1.max(), p2.max()) + 1.8

    # Old contract
    ax.plot(t1, p1, color=BLUE, lw=2.6, label="旧合约 A")
    ax.plot(t1[-1], p1[-1], "o", color=BLUE, markersize=9, markeredgecolor=BG_3B1B, markeredgewidth=1.5, zorder=5)
    ax.text(t1[-1] - 0.20, p1[-1] - 0.65, "平旧合约", ha="right", va="top", fontsize=10.0, fontweight="bold", color=BLUE)

    # New contract
    ax.plot(t2, p2, color=GOLD, lw=2.6, label="新合约 B")
    ax.plot(t2[0], p2[0], "o", color=GOLD, markersize=9, markeredgecolor=BG_3B1B, markeredgewidth=1.5, zorder=5)
    ax.text(t2[0] + 0.20, p2[0] + 1.15, "开新合约", ha="left", va="bottom", fontsize=10.0, fontweight="bold", color=GOLD)

    # Roll vertical line
    ax.axvline(5.0, color=MUTED_3B1B, ls="--", lw=1.4)
    ax.text(5.0, y_min + 0.3, "换月结算日 t", ha="center", va="bottom", fontsize=10.0, color=TEXT_3B1B)

    # Crossed-out fake jump arrow
    ax.annotate(
        "",
        xy=(5.0, p2[0] - 0.15),
        xytext=(5.0, p1[-1] + 0.15),
        arrowprops={"arrowstyle": "<->", "color": UP, "lw": 2.0, "ls": ":"},
    )
    ax.text(5.0, 0.5 * (p1[-1] + p2[0]), "× 禁拼接假跳空", ha="center", va="center", fontsize=10.5, fontweight="bold",
            color=UP, bbox={"boxstyle": "round,pad=0.3", "facecolor": BG_3B1B, "edgecolor": UP, "lw": 1.2})

    # Formula badge
    ax.text(
        7.6,
        y_min + 1.4,
        "真实 PnL = ΔA + ΔB",
        ha="center",
        va="center",
        fontsize=11.0,
        fontweight="bold",
        color=DOWN,
        bbox={"boxstyle": "round,pad=0.35", "facecolor": "#162032", "edgecolor": DOWN, "lw": 1.4},
    )

    ax.set_xlim(-0.3, 10.3)
    ax.set_ylim(y_min, y_max)
    ax.set_xticks([0, 5, 10])
    ax.set_xticklabels(["t - 5", "换月日 t", "t + 5"], color=TEXT_3B1B)
    ax.set_ylabel("合约价格（点）", fontsize=10.5)
    ax.legend(loc="upper left", frameon=True, facecolor="#162032", edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_092_same_contract_no_jump.png")


def fig_093() -> Path:
    """回撤修复不对称峭壁曲线."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        title="回撤修复不对称峭壁曲线",
        subtitle="跌 -20% 需涨 +25% · 跌 -50% 需翻倍 +100%",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.09, right=0.95)

    dd = np.linspace(0.0, 0.72, 400)
    rec = 1.0 / (1.0 - dd) - 1.0

    ax.plot(dd * 100, dd * 100, color=MUTED_3B1B, ls="--", lw=1.3, label="1:1 对称线")
    ax.plot(dd * 100, rec * 100, color=UP, lw=2.8, label="所需回本涨幅")
    ax.fill_between(dd * 100, dd * 100, rec * 100, color=UP, alpha=0.12)

    pts = [(20.0, 25.0, "-20% → +25%", (22, 48)), (50.0, 100.0, "-50% → +100%", (36, 138)), (65.0, 185.7, "-65% → +186%", (47, 215))]
    for x, y, lbl, xy_txt in pts:
        ax.plot([x, x], [0, y], color=DOWN, ls=":", lw=1.1, alpha=0.8)
        ax.plot([0, x], [y, y], color=UP, ls=":", lw=1.1, alpha=0.8)
        ax.plot(x, y, "o", color=GOLD, markersize=8.5, markeredgecolor=BG_3B1B, markeredgewidth=1.4, zorder=5)
        ax.annotate(
            lbl,
            xy=(x, y),
            xytext=xy_txt,
            fontsize=10.5,
            fontweight="bold",
            color=GOLD,
            arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.3},
            bbox={"boxstyle": "round,pad=0.25", "facecolor": "#162032", "edgecolor": GOLD, "lw": 1.0},
        )

    ax.set_xlim(0, 74)
    ax.set_ylim(0, 265)
    ax.set_xlabel("净值回撤幅度 (%)", fontsize=10.5)
    ax.set_ylabel("回本所需涨幅 (%)", fontsize=10.5)
    ax.legend(loc="upper left", frameon=True, facecolor="#162032", edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_093_drawdown_recovery_asymmetry.png")


def fig_094() -> Path:
    """真实 510880 净值曲线上的 HWM 台阶与最大回撤 (-23.63%) 垂直标尺."""
    mp = load_market_panel()
    bt = mp[mp["is_backtest"] == True].copy().reset_index(drop=True)
    dates = bt["date"]
    nav = bt["nav_spot"].to_numpy()
    nav = nav / nav[0]
    hwm = np.maximum.accumulate(nav)
    dd = nav / hwm - 1.0
    mdd_idx = int(np.argmin(dd))
    mdd_val = float(dd[mdd_idx]) * 100.0
    mdd_date = dates.iloc[mdd_idx]

    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.4),
        title="510880 真实高水位线（HWM）与最大回撤标尺",
        subtitle=f"2018-2026 真实净值 · 最大回撤 {mdd_val:.2f}%（{mdd_date.strftime('%Y-%m-%d')}）",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.08, right=0.95)

    ax.plot(dates, nav, color=BLUE, lw=1.7, label="510880 净值")
    ax.step(dates, hwm, where="post", color=GOLD, lw=1.5, ls="--", label="高水位线 HWM")
    ax.fill_between(dates, nav, hwm, color=DOWN, alpha=0.22, label="回撤水下区")

    # Vertical depth caliper at max drawdown date
    y_top = float(hwm[mdd_idx])
    y_bot = float(nav[mdd_idx])
    ax.annotate(
        "",
        xy=(mdd_date, y_bot),
        xytext=(mdd_date, y_top),
        arrowprops={"arrowstyle": "<->", "color": UP, "lw": 2.2},
    )
    ax.plot([mdd_date], [y_bot], "o", color=UP, markersize=7.5, zorder=5)
    ax.text(
        mdd_date + np.timedelta64(90, "D"),
        0.5 * (y_top + y_bot),
        f"最大回撤\n{mdd_val:.2f}%",
        ha="left",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color=UP,
        bbox={"boxstyle": "round,pad=0.3", "facecolor": PANEL, "edgecolor": UP, "lw": 1.2},
    )

    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_ylabel("归一化净值", fontsize=10.5)
    ax.legend(loc="upper left", frameon=True, facecolor=PANEL, edgecolor=GRID, labelcolor=TEXT)

    return save_fig(fig, FIG_DIR / "atlas_094_hwm_maxdd_real_510880.png")


def fig_095() -> Path:
    """收益按 252 倍线性放大 vs 随机游走波动率按 √252 ≈ 15.87 倍放大."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        title="年化尺度律：252× 收益 vs √252 波动",
        subtitle="随机游走方差随时间线性累积 · 标准差仅按 √T ≈ 15.87× 放大",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.09, right=0.95)

    t = np.linspace(1, 252, 300)
    ret_scale = t
    vol_scale = np.sqrt(t)

    ax.plot(t, ret_scale, color=UP, lw=2.8, label="收益倍数: T (252×)")
    ax.plot(t, vol_scale, color=BLUE, lw=2.8, label="波动倍数: √T (15.87×)")
    ax.fill_between(t, vol_scale, ret_scale, color=GOLD, alpha=0.08)

    # Highlight T=252
    ax.plot(252, 252, "o", color=UP, markersize=9, zorder=5)
    ax.plot(252, np.sqrt(252), "o", color=BLUE, markersize=9, zorder=5)
    ax.axvline(252, color=MUTED_3B1B, ls=":", lw=1.2)

    ax.text(242, 256, "252×", ha="right", va="bottom", fontsize=12.0, fontweight="bold", color=UP)
    ax.text(245, 24, "√252 ≈ 15.87×", ha="right", va="bottom", fontsize=12.0, fontweight="bold", color=BLUE)

    ax.annotate(
        "信噪比 ×15.87",
        xy=(252, 95),
        xytext=(155, 115),
        ha="center",
        fontsize=11.0,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.35", "facecolor": "#162032", "edgecolor": GOLD, "lw": 1.3},
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.5},
    )

    ax.set_xlim(0, 265)
    ax.set_ylim(0, 275)
    ax.set_xlabel("持有交易日数 T", fontsize=10.5)
    ax.set_ylabel("相对日频放大倍数", fontsize=10.5)
    ax.legend(loc="upper left", frameon=True, facecolor="#162032", edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_095_annualization_252_vs_sqrt252.png")


def fig_096() -> Path:
    """夏普比率仪表盘对比（未对冲 0.412 vs 本文模型 0.614 vs OOS 0.887）."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.2),
        title="夏普比率仪表盘对比",
        subtitle="每承受 1% 波动颠簸换回的超额收益",
    )
    fig.subplots_adjust(top=0.80, bottom=0.05, left=0.02, right=0.98)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 44)
    ax.set_aspect("equal")
    ax.axis("off")

    gauges = [
        ("未对冲基准", 0.412, MUTED_3B1B, 17.0),
        ("本文模型", 0.614, BLUE, 50.0),
        ("样本外 OOS", 0.887, UP, 83.0),
    ]
    vmax = 1.2
    rad = 12.5
    cy = 22.0

    for label, val, col, cx in gauges:
        # Background semicircle segments
        ax.add_patch(Wedge((cx, cy), rad, 0, 180, width=3.2, facecolor="#1e293b", edgecolor="none"))
        # Colored active arc from 180 deg clockwise
        angle_deg = 180.0 * (1.0 - min(val / vmax, 1.0))
        ax.add_patch(Wedge((cx, cy), rad, angle_deg, 180, width=3.2, facecolor=col, edgecolor="none", alpha=0.9))

        # Needle
        theta = np.deg2rad(angle_deg)
        nx, ny = cx + 0.78 * rad * np.cos(theta), cy + 0.78 * rad * np.sin(theta)
        ax.plot([cx, nx], [cy, ny], color=GOLD, lw=2.8, solid_capstyle="round", zorder=5)
        ax.add_patch(Circle((cx, cy), 1.1, facecolor=GOLD, edgecolor=BG_3B1B, lw=1.2, zorder=6))

        # Scale ticks 0 and 1.2
        ax.text(cx - rad + 0.5, cy - 2.6, "0.0", ha="center", va="top", fontsize=8.5, color=MUTED_3B1B)
        ax.text(cx + rad - 0.5, cy - 2.6, "1.2", ha="center", va="top", fontsize=8.5, color=MUTED_3B1B)

        # Value & label
        ax.text(cx, cy - 6.2, f"{val:.3f}", ha="center", va="center", fontsize=17.0, fontweight="bold", color=col)
        ax.text(cx, cy - 11.2, label, ha="center", va="center", fontsize=11.5, fontweight="bold", color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_096_sharpe_ratio_gauge.png")


def fig_097() -> Path:
    """真实 1,995 个交易日日收益率直方图与左侧 5% 尾部 CVaR 阴影面积."""
    cd = load_champion_daily()
    r_pct = cd["net_ret"].to_numpy() * 100.0
    var95 = float(np.quantile(r_pct, 0.05))
    cvar95 = float(r_pct[r_pct <= var95].mean())

    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.4),
        title="1,995 个交易日日收益率分布与 5% 尾部 CVaR",
        subtitle=f"VaR 95% = {var95:.2f}% · CVaR 95% = {cvar95:.2f}%",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.08, right=0.95)

    bins = np.linspace(r_pct.min() - 0.2, r_pct.max() + 0.2, 85)
    counts, edges = np.histogram(r_pct, bins=bins)
    centers = 0.5 * (edges[:-1] + edges[1:])
    widths = np.diff(edges)

    tail_mask = centers <= var95
    ax.bar(centers[~tail_mask], counts[~tail_mask], width=widths[~tail_mask], color=BLUE, alpha=0.78, edgecolor=BG, lw=0.4)
    ax.bar(centers[tail_mask], counts[tail_mask], width=widths[tail_mask], color=DOWN, alpha=0.92, edgecolor=BG, lw=0.4, label="左侧 5% 尾部")

    ax.axvline(var95, color=GOLD, ls="--", lw=2.0, label=f"VaR 95%: {var95:.2f}%")
    ax.axvline(cvar95, color=UP, ls="-", lw=2.2, label=f"CVaR 95%: {cvar95:.2f}%")

    ax.annotate(
        f"5% 尾部均值\n{cvar95:.2f}%",
        xy=(cvar95, counts.max() * 0.18),
        xytext=(cvar95 - 2.3, counts.max() * 0.45),
        ha="center",
        fontsize=10.5,
        fontweight="bold",
        color=UP,
        bbox={"boxstyle": "round,pad=0.3", "facecolor": PANEL, "edgecolor": UP, "lw": 1.2},
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.5},
    )

    ax.set_xlabel("日净收益率 (%)", fontsize=10.5)
    ax.set_ylabel("交易日频数（共 1,995 天）", fontsize=10.5)
    ax.legend(loc="upper right", frameon=True, facecolor=PANEL, edgecolor=GRID, labelcolor=TEXT)

    return save_fig(fig, FIG_DIR / "atlas_097_daily_cvar95_tail_hist.png")


def fig_098() -> Path:
    """QLIKE 损失函数非对称悬崖（高估轻罚 r=0.6667 → 0.0721 vs 低估暴罚 r=4.0000 → 1.6137）."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        title="QLIKE 损失函数非对称悬崖",
        subtitle="宁可略微高估（r=0.6667 → 0.0721）· 绝不漏报危机（r=4.0000 → 1.6137）",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.09, right=0.95)

    # Exact Ch 5.2 definition: r = RV^2 / sigma_hat^2; QLIKE = r - ln(r) - 1
    r = np.geomspace(0.32, 4.40, 400)
    qlike = r - np.log(r) - 1.0

    ax.plot(r, qlike, color=UP, lw=2.8)
    ax.fill_between(r, 0, qlike, where=(r <= 1.0), color=DOWN, alpha=0.16)
    ax.fill_between(r, 0, qlike, where=(r >= 1.0), color=UP, alpha=0.14)
    ax.axvline(1.0, color=MUTED_3B1B, ls="--", lw=1.3)

    # Exact points: r = 0.6667 (1.5x overestimate -> 0.0721), r = 4.0000 (4x underestimate -> 1.6137)
    r_over, y_over = 2.0 / 3.0, (2.0 / 3.0) - np.log(2.0 / 3.0) - 1.0
    r_under, y_under = 4.0, 4.0 - np.log(4.0) - 1.0

    ax.plot(r_under, y_under, "o", color=UP, markersize=9.5, zorder=5)
    ax.plot(r_over, y_over, "o", color=DOWN, markersize=9.5, zorder=5)
    ax.plot(1.0, 0.0, "o", color=GOLD, markersize=8.0, zorder=5)

    ax.annotate(
        f"r = 4.0000 (低估 75%)\n暴罚 {y_under:.4f}",
        xy=(r_under, y_under),
        xytext=(3.15, 1.55),
        ha="center",
        fontsize=10.5,
        fontweight="bold",
        color=UP,
        bbox={"boxstyle": "round,pad=0.35", "facecolor": "#162032", "edgecolor": UP, "lw": 1.3},
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.5},
    )

    ax.annotate(
        f"r = 0.6667 (高估 50%)\n轻罚 {y_over:.4f}",
        xy=(r_over, y_over),
        xytext=(0.82, 0.58),
        ha="center",
        fontsize=10.5,
        fontweight="bold",
        color=DOWN,
        bbox={"boxstyle": "round,pad=0.35", "facecolor": "#162032", "edgecolor": DOWN, "lw": 1.3},
        arrowprops={"arrowstyle": "->", "color": DOWN, "lw": 1.5},
    )

    ax.text(1.0, 0.14, "最优 r=1 (0)", ha="center", va="bottom", fontsize=9.5, fontweight="bold", color=GOLD)
    ax.set_xlim(0.25, 4.45)
    ax.set_ylim(-0.08, 1.95)
    ax.set_xlabel(r"方差比值 $r = \mathrm{RV}^2 / \hat{\sigma}^2$", fontsize=10.5)
    ax.set_ylabel("QLIKE 损失值", fontsize=10.5)

    return save_fig(fig, FIG_DIR / "atlas_098_qlike_asymmetric_cliff.png")


def fig_099() -> Path:
    """16 块历史切片 C(16,8) = 12,870 种对称对切防过拟合验证原理图."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        title="CSCV / PBO 16 块对称对切防过拟合验证",
        subtitle="16 段历史切片任取 8 段训练 + 8 段测试 · 共 C(16,8) = 12,870 组",
    )
    fig.subplots_adjust(top=0.80, bottom=0.06, left=0.03, right=0.97)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 56)
    ax.axis("off")

    n_blocks = 16
    x0, w_total = 6.0, 88.0
    gap = 0.6
    bw = (w_total - (n_blocks - 1) * gap) / n_blocks

    # Top row: 16 chronological blocks
    ax.text(50.0, 50.5, "全样本 16 段时序切片", ha="center", va="center", fontsize=11.0, fontweight="bold", color=TEXT_3B1B)
    for k in range(n_blocks):
        bx = x0 + k * (bw + gap)
        rect = FancyBboxPatch(
            (bx, 41.5),
            bw,
            6.0,
            boxstyle="round,pad=0.1,rounding_size=0.6",
            facecolor="#1e293b",
            edgecolor=MUTED_3B1B,
            lw=1.1,
        )
        ax.add_patch(rect)
        ax.text(bx + bw / 2, 44.5, f"B{k+1}", ha="center", va="center", fontsize=8.5, fontweight="bold", color=TEXT_3B1B)

    # 4 representative symmetric 8+8 splits
    splits = [
        ("切分 #1", [0, 1, 2, 3, 4, 5, 6, 7]),
        ("切分 #2", [0, 2, 4, 6, 8, 10, 12, 14]),
        ("切分 #3", [0, 1, 4, 5, 8, 9, 12, 13]),
        ("切分 #12,870", [8, 9, 10, 11, 12, 13, 14, 15]),
    ]

    y_rows = [32.0, 24.5, 17.0, 9.5]
    for (row_lbl, is_set), yr in zip(splits, y_rows):
        ax.text(5.2, yr + 2.4, row_lbl, ha="right", va="center", fontsize=8.5, fontweight="bold", color=MUTED_3B1B)
        is_lookup = set(is_set)
        for k in range(n_blocks):
            bx = x0 + k * (bw + gap)
            is_train = k in is_lookup
            col = BLUE if is_train else GOLD
            tag = "IS" if is_train else "OOS"
            rect = FancyBboxPatch(
                (bx, yr),
                bw,
                4.8,
                boxstyle="round,pad=0.08,rounding_size=0.5",
                facecolor=col,
                edgecolor="none",
                alpha=0.88,
            )
            ax.add_patch(rect)
            ax.text(bx + bw / 2, yr + 2.4, tag, ha="center", va="center", fontsize=7.5, fontweight="bold", color="#0f141e")

    # Bottom summary legend
    ax.add_patch(FancyBboxPatch((22, 2.0), 3.0, 2.8, boxstyle="round,pad=0.05", facecolor=BLUE, edgecolor="none"))
    ax.text(26.2, 3.4, "样本内 IS (8块)", ha="left", va="center", fontsize=9.5, color=TEXT_3B1B)
    ax.add_patch(FancyBboxPatch((44, 2.0), 3.0, 2.8, boxstyle="round,pad=0.05", facecolor=GOLD, edgecolor="none"))
    ax.text(48.2, 3.4, "样本外 OOS (8块)", ha="left", va="center", fontsize=9.5, color=TEXT_3B1B)
    ax.text(72.0, 3.4, "C(16,8) = 12,870", ha="center", va="center", fontsize=10.5, fontweight="bold", color=UP)

    return save_fig(fig, FIG_DIR / "atlas_099_cscv_pbo_16blocks.png")


def build_all() -> list[Path]:
    """Generate all 11 figures in Batch 09 (atlas_089 - atlas_099)."""
    builders = [
        fig_089,
        fig_090,
        fig_091,
        fig_092,
        fig_093,
        fig_094,
        fig_095,
        fig_096,
        fig_097,
        fig_098,
        fig_099,
    ]
    paths: list[Path] = []
    for fn in builders:
        p = fn()
        print(f"[batch_09] Saved {p.name}")
        paths.append(p)
    return paths
