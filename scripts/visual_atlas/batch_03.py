"""Batch 03 of the Visual Atlas (Ch 1.4 + Ch 1.5): atlas_024 through atlas_032.

Generates 9 crisp single-concept 1x1 PNGs into `docs/figures/`:
  024: Gamma peak at ATM
  025: TradingView/broker-style 5-level Order Book & half-spread slippage
  026: 1 bps tick ruler on 100M CNY notional
  027: 100M CNY order splitting vs ADV (below 10% line, peak 2.86%)
  028: Square-root market impact concave curve vs linear guess
  029: Theta time-value decay & T-5..0 cliff
  030: T-5 forced rollover relay calendar
  031: Rollover effective previous position reset switch
  032: Crash-day 3-leg PnL rescue waterfall
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from matplotlib.patches import FancyBboxPatch

from scripts.visual_atlas.tv_engine import (
    BG,
    BG_3B1B,
    BLUE,
    DOWN,
    GOLD,
    GRID,
    GRID_3B1B,
    MUTED,
    MUTED_3B1B,
    PANEL,
    TEXT,
    TEXT_3B1B,
    UP,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
)


def _fig_024_gamma_peak_atm() -> Path:
    """atlas_024: Gamma bell-shaped peak at ATM."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.0, 5.5),
        title="Gamma 钟形尖峰",
        subtitle="平值 (ATM) 凸性效率最高",
    )
    fig.subplots_adjust(top=0.82, bottom=0.14, left=0.09, right=0.95)

    # Black-Scholes Gamma as a function of moneyness S/K (K=1, sigma=0.18, T=20/252)
    m = np.linspace(0.82, 1.18, 400)
    sigma = 0.18
    sqrt_t = np.sqrt(20.0 / 252.0)
    d1 = (np.log(m) + 0.5 * sigma**2 * (20.0 / 252.0)) / (sigma * sqrt_t)
    gamma = np.exp(-0.5 * d1**2) / (np.sqrt(2.0 * np.pi) * m * sigma * sqrt_t)
    gamma_norm = gamma / gamma.max() * 100.0

    # Highlight ATM band [0.97, 1.03]
    atm_mask = (m >= 0.97) & (m <= 1.03)
    ax.axvspan(0.97, 1.03, color=GOLD, alpha=0.12, zorder=1)
    ax.fill_between(m, 0, gamma_norm, color=BLUE, alpha=0.16, zorder=2)
    ax.fill_between(m[atm_mask], 0, gamma_norm[atm_mask], color=GOLD, alpha=0.28, zorder=3)

    ax.plot(m, gamma_norm, color=BLUE, linewidth=2.6, zorder=4)
    ax.plot(m[atm_mask], gamma_norm[atm_mask], color=GOLD, linewidth=3.2, zorder=5)

    peak_idx = int(np.argmax(gamma_norm))
    peak_x = float(m[peak_idx])
    peak_y = float(gamma_norm[peak_idx])
    ax.axvline(peak_x, color=GOLD, linestyle="--", linewidth=1.2, alpha=0.85, zorder=4)
    ax.scatter([peak_x], [peak_y], color=UP, edgecolor="#ffffff", s=64, linewidth=1.5, zorder=6)

    ax.annotate(
        "ATM 峰值\n最高凸性",
        xy=(peak_x, peak_y),
        xytext=(peak_x + 0.045, peak_y - 10),
        color=GOLD,
        fontsize=10.0,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.4},
        zorder=7,
    )

    ax.set_xlim(0.82, 1.18)
    ax.set_ylim(0, 114)
    ax.set_xticks([0.87, 1.00, 1.13])
    ax.set_xticklabels(["ITM 实值", "ATM 平值", "OTM 虚值"], color=TEXT_3B1B, fontsize=10.0, fontweight="bold")
    ax.set_yticks([0, 25, 50, 75, 100])
    ax.set_yticklabels(["0%", "25%", "50%", "75%", "100%"], color=MUTED_3B1B)
    ax.set_ylabel("Gamma 相对强度", color=TEXT_3B1B)

    return save_fig(fig, "atlas_024_gamma_peak_atm.png")


def _fig_025_orderbook_bid_ask_spread() -> Path:
    """atlas_025: 5-level Order Book with highlighted half-spread slippage."""
    fig, ax = setup_tv_canvas(
        figsize=(10.0, 5.8),
        title="五档盘口与价差",
        subtitle="买一 / 卖一间半价差滑点",
    )
    fig.subplots_adjust(top=0.82, bottom=0.11, left=0.17, right=0.93)

    # Ask-5 down to Ask-1 (top), Bid-1 down to Bid-5 (bottom)
    ask_labels = ["卖五 2.855", "卖四 2.854", "卖三 2.853", "卖二 2.852", "卖一 2.851"]
    ask_vols = [3120, 2480, 1860, 1540, 920]
    ask_y = np.array([10.5, 9.5, 8.5, 7.5, 6.5])

    bid_labels = ["买一 2.849", "买二 2.848", "买三 2.847", "买四 2.846", "买五 2.845"]
    bid_vols = [980, 1620, 2150, 2740, 3380]
    bid_y = np.array([4.5, 3.5, 2.5, 1.5, 0.5])

    # Highlighted spread gap between Bid-1 (4.5) and Ask-1 (6.5)
    ax.axhspan(4.95, 6.05, color=GOLD, alpha=0.14, zorder=1)
    ax.axhline(5.5, color=GOLD, linestyle="--", linewidth=1.2, alpha=0.9, zorder=2)

    # Horizontal depth bars: Red Ask above, Green Bid below
    ax.barh(ask_y, ask_vols, height=0.66, color=UP, alpha=0.85, edgecolor="none", zorder=3)
    ax.barh(bid_y, bid_vols, height=0.66, color=DOWN, alpha=0.85, edgecolor="none", zorder=3)

    for y, v in zip(ask_y, ask_vols):
        ax.text(v + 60, y, f"{v:,}", va="center", ha="left", color=UP, fontsize=8.8, fontweight="bold")
    for y, v in zip(bid_y, bid_vols):
        ax.text(v + 60, y, f"{v:,}", va="center", ha="left", color=DOWN, fontsize=8.8, fontweight="bold")

    # Half-spread callout arrow from Mid (5.5) to Ask-1 (6.05) and full spread bracket
    ax.annotate(
        "",
        xy=(2250, 6.05),
        xytext=(2250, 5.5),
        arrowprops={"arrowstyle": "<->", "color": GOLD, "lw": 1.8},
        zorder=5,
    )
    ax.text(
        2330,
        5.5,
        "半价差滑点 (s/2)",
        va="center",
        ha="left",
        color=GOLD,
        fontsize=10.0,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": BG, "edgecolor": GOLD, "lw": 1.0},
        zorder=6,
    )
    ax.text(
        90,
        5.5,
        "Mid 2.850",
        va="center",
        ha="left",
        color=GOLD,
        fontsize=8.8,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.15", "facecolor": PANEL, "edgecolor": "none"},
        zorder=4,
    )

    all_y = np.concatenate([ask_y, bid_y])
    all_labels = ask_labels + bid_labels
    ax.set_yticks(all_y)
    ax.set_yticklabels(all_labels, color=TEXT, fontsize=9.0, fontweight="bold")
    ax.set_xlim(0, 3950)
    ax.set_ylim(-0.2, 11.2)
    ax.set_xlabel("挂单深度 (手 / 张)", color=TEXT)
    ax.grid(True, axis="x", color=GRID, linestyle="--", linewidth=0.6, alpha=0.8)
    ax.grid(False, axis="y")

    return save_fig(fig, "atlas_025_orderbook_bid_ask_spread.png")


def _fig_026_bps_tick_ruler() -> Path:
    """atlas_026: 1 bps = 0.01% = 10,000 CNY per 100M CNY ruler."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.0, 5.2),
        title="基点 (bps) 金额标尺",
        subtitle="1 bps = 0.01% = 1万元 / 1亿",
    )
    fig.subplots_adjust(top=0.80, bottom=0.16, left=0.08, right=0.95)

    # Precision ruler along y = 0.65
    ruler_y = 0.62
    ax.plot([0, 5.25], [ruler_y, ruler_y], color=TEXT_3B1B, linewidth=2.2, zorder=3)
    for b in range(6):
        h = 0.14 if b in (0, 1, 2, 5) else 0.08
        ax.plot([b, b], [ruler_y - h, ruler_y + h], color=TEXT_3B1B, linewidth=1.8, zorder=3)
        if b in (0, 1, 2, 5):
            ax.text(b, ruler_y - 0.24, f"{b} 万元", ha="center", va="top", color=GOLD, fontsize=9.5, fontweight="bold")
            ax.text(b, ruler_y + 0.20, f"{b} bps", ha="center", va="bottom", color=TEXT_3B1B, fontsize=9.5, fontweight="bold")

    # Three comparison bars above the ruler with generous clearance
    bars = [
        (1, 2.15, BLUE, "1 bps · 0.01% → 1 万元"),
        (2, 1.70, GOLD, "2 bps · 0.02% → 2 万元"),
        (5, 1.25, UP, "5 bps · 0.05% → 5 万元"),
    ]
    for val, y_pos, col, label in bars:
        ax.barh(y_pos, val, height=0.28, color=col, alpha=0.88, edgecolor="none", zorder=4)
        ax.text(val + 0.10, y_pos, label, va="center", ha="left", color=col, fontsize=9.8, fontweight="bold")

    ax.text(
        5.25,
        2.48,
        "交易额: 1 亿元",
        ha="right",
        va="top",
        color=MUTED_3B1B,
        fontsize=9.2,
        bbox={"boxstyle": "round,pad=0.25", "facecolor": BG_3B1B, "edgecolor": GRID_3B1B, "lw": 1.0},
    )

    ax.set_xlim(-0.25, 6.45)
    ax.set_ylim(0.10, 2.65)
    ax.set_yticks([])
    ax.set_xticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)
    ax.grid(False)

    return save_fig(fig, "atlas_026_bps_tick_ruler.png")


def _fig_027_100m_order_splitting() -> Path:
    """atlas_027: 100M CNY order splitting vs 10% ADV limit."""
    fig, ax = setup_tv_canvas(
        figsize=(10.0, 5.4),
        title="1 亿元大单拆单占比",
        subtitle="占日均成交量 (ADV) 远低于 10% 红线",
    )
    fig.subplots_adjust(top=0.81, bottom=0.14, left=0.10, right=0.95)

    categories = ["IH 期货\n(~40 手)", "50ETF 期权\n(~500 张)", "实测峰值\n(组合冲击)"]
    adv_pct = [0.15, 0.65, 2.86]
    colors = [DOWN, BLUE, GOLD]

    x = np.arange(len(categories))
    bars = ax.bar(x, adv_pct, width=0.46, color=colors, alpha=0.9, edgecolor="none", zorder=4)

    for bar, val, col in zip(bars, adv_pct, colors):
        ax.text(
            bar.get_x() + bar.get_width() / 2.0,
            val + 0.25,
            f"{val:.2f}%",
            ha="center",
            va="bottom",
            color=col,
            fontsize=11.0,
            fontweight="bold",
        )

    # 10% red danger line
    ax.axhline(10.0, color=UP, linestyle="--", linewidth=2.0, zorder=5)
    ax.axhspan(10.0, 12.0, color=UP, alpha=0.10, zorder=1)
    ax.text(
        2.42,
        10.25,
        "10% 流动性红线",
        ha="right",
        va="bottom",
        color=UP,
        fontsize=10.0,
        fontweight="bold",
    )

    ax.set_xticks(x)
    ax.set_xticklabels(categories, color=TEXT, fontsize=10.0, fontweight="bold")
    ax.set_ylim(0, 11.8)
    ax.set_xlim(-0.55, 2.55)
    ax.set_ylabel("占 ADV 比例 (%)", color=TEXT)
    ax.set_yticks([0, 2, 4, 6, 8, 10])
    ax.set_yticklabels(["0%", "2%", "4%", "6%", "8%", "10%"], color=MUTED)

    return save_fig(fig, "atlas_027_100m_order_splitting.png")


def _fig_028_sqrt_impact_concave() -> Path:
    """atlas_028: Concave square-root market impact vs linear guess."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.0, 5.5),
        title="平方根市场冲击",
        subtitle="ησ√ADV% 凹曲线 vs 线性猜测",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.10, right=0.95)

    adv = np.linspace(0.0, 10.0, 300)
    # Match at 1% ADV = 6 bps so divergence for large orders is unmistakable
    impact_sqrt = 6.0 * np.sqrt(adv)
    impact_lin = 6.0 * adv

    ax.plot(adv, impact_lin, color=MUTED_3B1B, linestyle="--", linewidth=2.0, label="线性猜测", zorder=3)
    ax.plot(adv, impact_sqrt, color=GOLD, linewidth=3.0, label="平方根法则 ησ√ADV%", zorder=4)
    ax.fill_between(adv, impact_sqrt, impact_lin, where=(adv >= 1.0), color=BLUE, alpha=0.14, zorder=2)

    ax.scatter([1.0, 9.0], [6.0, 18.0], color=GOLD, edgecolor="#ffffff", s=55, zorder=5)
    ax.annotate(
        "大单增速递减\n(9% → 18 bps)",
        xy=(9.0, 18.0),
        xytext=(5.8, 28.0),
        color=GOLD,
        fontsize=9.8,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.4},
        zorder=6,
    )
    ax.text(7.2, 47.0, "线性高估", color=MUTED_3B1B, fontsize=9.5, fontweight="bold", rotation=33)

    ax.set_xlim(0, 10.2)
    ax.set_ylim(0, 64)
    ax.set_xlabel("占日均成交量 ADV (%)", color=TEXT_3B1B)
    ax.set_ylabel("冲击成本 (bps)", color=TEXT_3B1B)
    ax.set_xticks([0, 2, 4, 6, 8, 10])
    ax.set_xticklabels(["0%", "2%", "4%", "6%", "8%", "10%"], color=MUTED_3B1B)
    ax.legend(loc="upper left", frameon=True, facecolor=BG_3B1B, edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)

    return save_fig(fig, "atlas_028_sqrt_impact_concave.png")


def _fig_029_theta_last5days_cliff() -> Path:
    """atlas_029: Theta time-value decay with T-5..0 red cliff."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.0, 5.5),
        title="Theta 时间价值衰减",
        subtitle="最后 5 天 (T-5..0) 断崖加速",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.10, right=0.95)

    # Days to expiry from 30 down to 0
    t_rem = np.linspace(30.0, 0.0, 400)
    time_val = 100.0 * np.sqrt(t_rem / 30.0)

    cliff_mask = t_rem <= 5.0
    safe_mask = t_rem >= 5.0

    ax.axvspan(5.0, 0.0, color=UP, alpha=0.15, zorder=1)
    ax.fill_between(t_rem[cliff_mask], 0, time_val[cliff_mask], color=UP, alpha=0.24, zorder=2)

    ax.plot(t_rem[safe_mask], time_val[safe_mask], color=BLUE, linewidth=2.8, zorder=4)
    ax.plot(t_rem[cliff_mask], time_val[cliff_mask], color=UP, linewidth=3.4, zorder=5)

    t5_val = float(100.0 * np.sqrt(5.0 / 30.0))
    ax.axvline(5.0, color=UP, linestyle="--", linewidth=1.4, zorder=4)
    ax.scatter([5.0], [t5_val], color=GOLD, edgecolor="#ffffff", s=60, zorder=6)

    ax.annotate(
        f"T-5 剩余 {t5_val:.1f}%\n末日断崖区",
        xy=(5.0, t5_val),
        xytext=(10.2, 82.0),
        color=UP,
        fontsize=9.8,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.5},
        zorder=7,
    )

    ax.set_xlim(30.5, -0.5)  # countdown: T-30 -> 0
    ax.set_ylim(0, 108)
    ax.set_xticks([30, 20, 10, 5, 0])
    ax.set_xticklabels(["T-30", "T-20", "T-10", "T-5", "0 (到期)"], color=TEXT_3B1B, fontweight="bold")
    ax.set_yticks([0, 25, 50, 75, 100])
    ax.set_yticklabels(["0%", "25%", "50%", "75%", "100%"], color=MUTED_3B1B)
    ax.set_xlabel("距到期日天数", color=TEXT_3B1B)
    ax.set_ylabel("剩余时间价值", color=TEXT_3B1B)

    return save_fig(fig, "atlas_029_theta_last5days_cliff.png")


def _fig_030_t5_rollover_calendar() -> Path:
    """atlas_030: T-5 forced rollover relay calendar."""
    fig, ax = setup_tv_canvas(
        figsize=(10.0, 5.2),
        title="T-5 强制展期接力",
        subtitle="当月交棒次月，绕开末日悬崖",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.14, right=0.95)

    # Timeline x in [-30, +20] where 0 is front-month expiry and -5 is T-5 rollover
    # Track 1 (y=2): Front month
    ax.barh(2.0, 25.0, left=-30.0, height=0.45, color=BLUE, alpha=0.9, zorder=3)
    ax.barh(2.0, 5.0, left=-5.0, height=0.45, color=UP, alpha=0.22, edgecolor=UP, linestyle="--", linewidth=1.4, zorder=3)
    ax.text(-17.5, 2.0, "持仓当月合约", va="center", ha="center", color="#ffffff", fontsize=10.0, fontweight="bold", zorder=4)
    ax.text(-4.5, 2.40, "末日悬崖 (绕开)", va="bottom", ha="left", color=UP, fontsize=8.8, fontweight="bold")

    # Track 2 (y=0.9): Next month
    ax.plot([-30.0, -5.0], [0.9, 0.9], color=MUTED, linestyle=":", linewidth=1.4, zorder=2)
    ax.barh(0.9, 25.0, left=-5.0, height=0.45, color=DOWN, alpha=0.9, zorder=3)
    ax.text(7.5, 0.9, "接棒次月合约", va="center", ha="center", color="#ffffff", fontsize=10.0, fontweight="bold", zorder=4)

    # Vertical handoff line & relay arrow at T-5
    ax.axvline(-5.0, color=GOLD, linestyle="--", linewidth=1.8, zorder=5)
    ax.annotate(
        "",
        xy=(-5.0, 1.15),
        xytext=(-5.0, 1.75),
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 2.6},
        zorder=6,
    )
    ax.text(
        -4.4,
        1.45,
        "T-5 展期",
        va="center",
        ha="left",
        color=GOLD,
        fontsize=10.0,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.2", "facecolor": BG, "edgecolor": GOLD, "lw": 1.0},
        zorder=6,
    )

    ax.set_xlim(-31.5, 21.5)
    ax.set_ylim(0.2, 2.85)
    ax.set_yticks([0.9, 2.0])
    ax.set_yticklabels(["次月合约", "当月合约"], color=TEXT, fontsize=10.0, fontweight="bold")
    ax.set_xticks([-30, -20, -10, -5, 0, 10, 20])
    ax.set_xticklabels(["T-30", "T-20", "T-10", "T-5", "0 (到期)", "+10", "+20"], color=MUTED, fontweight="bold")
    ax.grid(True, axis="x", color=GRID, linestyle="--", linewidth=0.6, alpha=0.8)
    ax.grid(False, axis="y")

    return save_fig(fig, "atlas_030_t5_rollover_calendar.png")


def _fig_031_effective_prev_pos_reset() -> Path:
    """atlas_031: Rollover effective previous position reset switch (gate + bar-drop geometry)."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.0, 5.4),
        title="展期日仓位归零开关",
        subtitle="正常日门开延续 vs 展期日门关清零",
    )
    fig.subplots_adjust(top=0.81, bottom=0.06, left=0.04, right=0.96)

    ax.set_xlim(0, 10)
    ax.set_ylim(0, 6)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)
    ax.grid(False)

    # Top formula pill
    formula_box = FancyBboxPatch(
        (2.5, 4.85), 5.0, 0.78,
        boxstyle="round,pad=0.10,rounding_size=0.18",
        facecolor="#162032", edgecolor=GOLD, linewidth=1.6, zorder=3,
    )
    ax.add_patch(formula_box)
    ax.text(
        5.0, 5.24,
        r"$x_{t-1}^{\mathrm{eff}} = (1 - r_j)\,x_{t-1}$",
        ha="center", va="center", color=GOLD, fontsize=14.5, fontweight="bold", zorder=4,
    )

    # --- Upper Track: Normal Day (r = 0, Gate OPEN -> 100% continues) ---
    y0 = 3.05
    h_full = 0.85
    # Left 100% bar
    ax.barh(y0 + h_full / 2, 2.7, left=0.8, height=h_full, color=BLUE, alpha=0.88, zorder=3)
    ax.text(2.15, y0 + h_full / 2, "旧仓位 100%", ha="center", va="center", color="#ffffff", fontsize=10.0, fontweight="bold", zorder=4)

    # Open Gate at x = 4.6..5.4
    ax.plot([4.6, 5.4], [y0 + h_full + 0.25, y0 + h_full + 0.25], color=DOWN, lw=3.0, zorder=5)
    ax.plot([4.6, 5.4], [y0 - 0.15, y0 - 0.15], color=DOWN, lw=3.0, zorder=5)
    ax.text(5.0, y0 + h_full + 0.42, "正常日 r = 0 (通行)", ha="center", va="bottom", color=DOWN, fontsize=9.8, fontweight="bold")
    ax.annotate("", xy=(5.85, y0 + h_full / 2), xytext=(3.65, y0 + h_full / 2),
                arrowprops={"arrowstyle": "->", "color": DOWN, "lw": 2.6}, zorder=5)

    # Right 100% bar (continues)
    ax.barh(y0 + h_full / 2, 2.8, left=6.1, height=h_full, color=DOWN, alpha=0.90, zorder=3)
    ax.text(7.5, y0 + h_full / 2, r"$x_{t-1}^{\mathrm{eff}} = 100\%$", ha="center", va="center", color="#ffffff", fontsize=10.5, fontweight="bold", zorder=4)

    # --- Lower Track: Rollover Day (r = 1, Gate CLOSED -> drops to 0% dashed outline) ---
    y1 = 0.85
    # Left 100% bar
    ax.barh(y1 + h_full / 2, 2.7, left=0.8, height=h_full, color=BLUE, alpha=0.88, zorder=3)
    ax.text(2.15, y1 + h_full / 2, "旧仓位 100%", ha="center", va="center", color="#ffffff", fontsize=10.0, fontweight="bold", zorder=4)

    # Closed Red Barrier Gate at x = 5.0
    ax.plot([5.0, 5.0], [y1 - 0.15, y1 + h_full + 0.25], color=UP, lw=4.5, zorder=5)
    ax.text(5.0, y1 + h_full + 0.42, "展期日 r = 1 (归零锁)", ha="center", va="bottom", color=UP, fontsize=9.8, fontweight="bold")

    # Step-drop arrow from 100% down to 0% baseline
    ax.annotate("", xy=(6.05, y1 + 0.06), xytext=(5.12, y1 + h_full * 0.75),
                arrowprops={"arrowstyle": "->", "color": UP, "lw": 2.6, "connectionstyle": "angle,angleA=0,angleB=90,rad=6"}, zorder=5)

    # Right 0% dashed empty outline + flat 0% floor bar
    empty_rect = FancyBboxPatch(
        (6.1, y1), 2.8, h_full,
        boxstyle="round,pad=0.0,rounding_size=0.04",
        facecolor="none", edgecolor=UP, linestyle="--", linewidth=1.8, alpha=0.8, zorder=3,
    )
    ax.add_patch(empty_rect)
    ax.plot([6.1, 8.9], [y1, y1], color=UP, lw=3.5, zorder=4)
    ax.text(7.5, y1 + h_full / 2, r"$x_{t-1}^{\mathrm{eff}} = 0\%$", ha="center", va="center", color=UP, fontsize=10.8, fontweight="bold", zorder=4)

    return save_fig(fig, "atlas_031_effective_prev_pos_reset.png")


def _fig_032_two_asset_portfolio_rescue() -> Path:
    """atlas_032: Crash-day 3-leg PnL rescue waterfall chart."""
    fig, ax = setup_tv_canvas(
        figsize=(10.0, 5.5),
        title="暴跌日三项损益瀑布图",
        subtitle="现货 -4.50% + 期货 +2.00% + 期权 +0.70% → 组合 -1.80%",
    )
    fig.subplots_adjust(top=0.81, bottom=0.13, left=0.10, right=0.95)

    labels = ["现货持仓", "期货空头", "看跌期权", "组合净损益"]
    bottoms = [0.0, -4.50, -2.50, 0.0]
    heights = [-4.50, 2.00, 0.70, -1.80]
    colors = [DOWN, UP, UP, GOLD]
    val_texts = ["-4.50%", "+2.00%", "+0.70%", "-1.80%"]

    x = np.arange(len(labels))
    ax.axhline(0.0, color=MUTED, linewidth=1.2, zorder=2)

    for xi, b, h, col, txt in zip(x, bottoms, heights, colors, val_texts):
        ax.bar(xi, h, bottom=b, width=0.50, color=col, alpha=0.90, edgecolor="none", zorder=4)
        if h < 0:
            y_txt = b + h - 0.30
            va = "top"
        else:
            y_txt = b + h + 0.22
            va = "bottom"
        ax.text(xi, y_txt, txt, ha="center", va=va, color=col, fontsize=11.0, fontweight="bold", zorder=5)

    # Dashed waterfall step connectors
    steps = [(-4.50, 0, 1), (-2.50, 1, 2), (-1.80, 2, 3)]
    for lvl, x0, x1 in steps:
        ax.plot([x0 + 0.25, x1 - 0.25], [lvl, lvl], color=MUTED, linestyle="--", linewidth=1.1, zorder=3)

    ax.annotate(
        "平稳着陆 (减损 60%)",
        xy=(2.82, -1.82),
        xytext=(2.55, -3.45),
        ha="center",
        color=GOLD,
        fontsize=10.0,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.5},
        zorder=6,
    )

    ax.set_xticks(x)
    ax.set_xticklabels(labels, color=TEXT, fontsize=10.2, fontweight="bold")
    ax.set_ylim(-5.8, 1.0)
    ax.set_xlim(-0.55, 3.55)
    ax.set_ylabel("当日收益率 (%)", color=TEXT)
    ax.set_yticks([-5, -4, -3, -2, -1, 0, 1])
    ax.set_yticklabels(["-5%", "-4%", "-3%", "-2%", "-1%", "0%", "+1%"], color=MUTED)

    return save_fig(fig, "atlas_032_two_asset_portfolio_rescue.png")


def build_all() -> list[Path]:
    """Generate all 9 figures in Batch 03 (atlas_024 .. atlas_032)."""
    builders = [
        _fig_024_gamma_peak_atm,
        _fig_025_orderbook_bid_ask_spread,
        _fig_026_bps_tick_ruler,
        _fig_027_100m_order_splitting,
        _fig_028_sqrt_impact_concave,
        _fig_029_theta_last5days_cliff,
        _fig_030_t5_rollover_calendar,
        _fig_031_effective_prev_pos_reset,
        _fig_032_two_asset_portfolio_rescue,
    ]
    paths: list[Path] = []
    for fn in builders:
        out = fn()
        print(f"  [batch_03] saved {out.name}")
        paths.append(out)
    return paths
