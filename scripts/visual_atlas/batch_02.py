"""Batch 02 of the Visual Atlas: Ch 1.2 + Ch 1.3 (atlas_012 through atlas_023).

12 crisp single-concept 1x1 figures covering compounding, futures MTM, cash-and-carry,
A-share backwardation, put option payoffs, real 50ETF strike ruler, BS engine, Greeks, and IV.
"""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from matplotlib.patches import FancyBboxPatch, Polygon, Rectangle

from scripts.visual_atlas.tv_engine import (
    BG,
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
    draw_tv_kline,
    load_market_panel,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
    synthesize_ohlcv_from_closes,
)


def _norm_cdf(x: float | np.ndarray) -> float | np.ndarray:
    """Standard normal CDF via math.erf (zero external dependency)."""
    if isinstance(x, np.ndarray):
        return np.vectorize(lambda v: 0.5 * (1.0 + math.erf(float(v) / math.sqrt(2.0))))(x)
    return 0.5 * (1.0 + math.erf(float(x) / math.sqrt(2.0)))


def _bs_put_price(s: float | np.ndarray, k: float, t: float, r: float, sigma: float | np.ndarray) -> float | np.ndarray:
    """Black-Scholes European put price."""
    sqrt_t = math.sqrt(max(t, 1e-8))
    d1 = (np.log(np.asarray(s) / k) + (r + 0.5 * np.asarray(sigma) ** 2) * t) / (np.asarray(sigma) * sqrt_t)
    d2 = d1 - np.asarray(sigma) * sqrt_t
    return k * math.exp(-r * t) * _norm_cdf(-d2) - np.asarray(s) * _norm_cdf(-d1)


def _bs_put_delta(s: float | np.ndarray, k: float, t: float, r: float, sigma: float) -> float | np.ndarray:
    """Black-Scholes European put Delta."""
    sqrt_t = math.sqrt(max(t, 1e-8))
    d1 = (np.log(np.asarray(s) / k) + (r + 0.5 * sigma ** 2) * t) / (sigma * sqrt_t)
    return _norm_cdf(d1) - 1.0


# ---------------------------------------------------------------------------
# 1. atlas_012: Continuous Compounding Curve
# ---------------------------------------------------------------------------
def build_012() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="复利频率逼近连续极限 e^(rT)",
        subtitle="r = 10%, T = 10年 · 阶梯加密收敛至光滑指数曲线",
    )
    fig.subplots_adjust(top=0.83, bottom=0.12, left=0.09, right=0.82)

    r = 0.10
    T = 10.0
    t_dense = np.linspace(0.0, T, 1000)

    # Discrete step compounding curves
    t_step1 = np.linspace(0.0, T, 1000)
    y_1 = (1.0 + r / 1.0) ** np.floor(t_step1 * 1.0)

    y_12 = (1.0 + r / 12.0) ** np.floor(t_dense * 12.0)
    y_252 = (1.0 + r / 252.0) ** np.floor(t_dense * 252.0)
    y_cont = np.exp(r * t_dense)

    ax.step(t_step1, y_1, where="post", color=BLUE, lw=2.0, alpha=0.9, label="年复利 (1次)")
    ax.step(t_dense, y_12, where="post", color=DOWN, lw=2.0, alpha=0.9, label="月复利 (12次)")
    ax.plot(t_dense, y_252, color=GOLD, lw=2.0, ls="--", alpha=0.95, label="日复利 (252次)")
    ax.plot(t_dense, y_cont, color=UP, lw=2.8, label="连续复利 e^(rT)")

    # Endpoint markers & direct labels
    endpoints = [
        (y_1[-1], "年(1次) 2.59", BLUE, -0.02),
        (y_12[-1], "月(12次) 2.71", DOWN, -0.06),
        (y_252[-1], "日(252次) 2.72", GOLD, 0.02),
        (y_cont[-1], "连续 e^(rT) 2.72", UP, 0.11),
    ]
    for y_val, lbl, col, dy in endpoints:
        ax.scatter([T], [y_val], color=col, s=42, zorder=6)
        ax.text(T + 0.22, y_val + dy, lbl, color=col, fontsize=9.0, fontweight="bold", va="center")

    ax.set_xlim(0.0, 10.2)
    ax.set_ylim(0.95, 2.92)
    ax.set_xlabel("时间 T (年)")
    ax.set_ylabel("终值倍数")
    ax.legend(loc="upper left", frameon=True, facecolor=BG_3B1B, edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_012_continuous_compounding_curve.png")


# ---------------------------------------------------------------------------
# 2. atlas_013: MTM Margin Water Tank
# ---------------------------------------------------------------------------
def build_013() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="逐日盯市 (MTM) 保证金水位缸",
        subtitle="每日盈亏实时划转 · 跌破维持保证金即触发强平",
    )
    fig.subplots_adjust(top=0.83, bottom=0.10, left=0.06, right=0.94)
    ax.set_xlim(-0.6, 9.8)
    ax.set_ylim(0, 9.2)
    ax.axis("off")

    # Tank geometry: 3 tanks at x = 1.6, 4.35, 7.1 (width=1.7, max_h=7.2 -> 800万)
    tank_w = 1.7
    tank_bottom = 1.0
    scale = 7.2 / 800.0  # 800万 -> 7.2 units

    # Maintenance margin line at 500万
    maint_y = tank_bottom + 500.0 * scale
    ax.plot([1.2, 9.5], [maint_y, maint_y], color=UP, ls="--", lw=1.8, zorder=5)
    ax.text(
        1.05,
        maint_y,
        "维持保证金\n强平线\n(500万)",
        color=UP,
        fontsize=8.8,
        fontweight="bold",
        ha="right",
        va="center",
        zorder=6,
    )

    tanks = [
        (1.4, 600.0, "Day 1", "初始 600万", BLUE, None, ""),
        (4.15, 700.0, "Day 2", "700万", BLUE, (600.0, 700.0, UP), "跌赚 +100万"),
        (6.9, 550.0, "Day 3", "550万", BLUE, (550.0, 700.0, DOWN), "涨亏 -150万"),
    ]

    for x0, val, day_lbl, val_lbl, base_col, delta_info, delta_lbl in tanks:
        # Base water fill
        base_val = min(val, delta_info[0]) if delta_info else val
        h_base = base_val * scale
        ax.add_patch(
            Rectangle((x0, tank_bottom), tank_w, h_base, facecolor=base_col, alpha=0.45, edgecolor="none", zorder=2)
        )

        # Delta highlight band
        if delta_info is not None:
            d_lo, d_hi, d_col = delta_info
            y_lo = tank_bottom + d_lo * scale
            y_hi = tank_bottom + d_hi * scale
            if d_col == UP:
                ax.add_patch(
                    Rectangle((x0, y_lo), tank_w, y_hi - y_lo, facecolor=UP, alpha=0.72, edgecolor="none", zorder=3)
                )
                ax.annotate(
                    "",
                    xy=(x0 + tank_w + 0.25, y_hi),
                    xytext=(x0 + tank_w + 0.25, y_lo),
                    arrowprops={"arrowstyle": "->", "color": UP, "lw": 2.0},
                )
                ax.text(x0 + 0.5 * tank_w, 0.5 * (y_lo + y_hi), delta_lbl, color="#ffffff", fontsize=8.5, fontweight="bold", ha="center", va="center", zorder=6)
            else:
                # Ghost previous level + downward drain arrow
                ax.add_patch(
                    Rectangle((x0, y_lo), tank_w, y_hi - y_lo, facecolor=DOWN, alpha=0.22, edgecolor=DOWN, ls=":", lw=1.3, zorder=3)
                )
                ax.annotate(
                    "",
                    xy=(x0 + 0.5 * tank_w, y_lo + 0.05),
                    xytext=(x0 + 0.5 * tank_w, y_hi - 0.05),
                    arrowprops={"arrowstyle": "->", "color": DOWN, "lw": 2.2},
                    zorder=6,
                )
                ax.text(x0 + 0.5 * tank_w, y_hi + 0.22, delta_lbl, color=DOWN, fontsize=8.8, fontweight="bold", ha="center", va="bottom")

        # Glass tank outline
        ax.add_patch(
            FancyBboxPatch(
                (x0, tank_bottom),
                tank_w,
                7.2,
                boxstyle="round,pad=0.02,rounding_size=0.08",
                facecolor="none",
                edgecolor=TEXT_3B1B,
                linewidth=1.8,
                zorder=4,
            )
        )
        # Water surface line
        surf_y = tank_bottom + val * scale
        ax.plot([x0, x0 + tank_w], [surf_y, surf_y], color="#93c5fd", lw=2.0, zorder=4)
        if delta_info is not None and delta_info[2] == UP:
            ax.text(x0 + 0.5 * tank_w, surf_y + 0.18, val_lbl, color="#ffffff", fontsize=9.5, fontweight="bold", ha="center", va="bottom", zorder=6)
        elif delta_info is not None and delta_info[2] == DOWN:
            ax.text(x0 + 0.5 * tank_w, maint_y - 0.35, val_lbl, color="#ffffff", fontsize=9.5, fontweight="bold", ha="center", va="top", zorder=6)
        else:
            ax.text(x0 + 0.5 * tank_w, surf_y - 0.25, val_lbl, color="#ffffff", fontsize=9.5, fontweight="bold", ha="center", va="top", zorder=6)
        ax.text(x0 + 0.5 * tank_w, tank_bottom - 0.45, day_lbl, color=TEXT_3B1B, fontsize=10.5, fontweight="bold", ha="center", va="center")

    return save_fig(fig, FIG_DIR / "atlas_013_mtm_margin_water_tank.png")


# ---------------------------------------------------------------------------
# 3. atlas_014: Cash-and-Carry Seesaw
# ---------------------------------------------------------------------------
def build_014() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="持有成本跷跷板 F = S·e^((r-q)T)",
        subtitle="资金利息 r 抬升期货 · 股息分红 q 压低期货",
    )
    fig.subplots_adjust(top=0.83, bottom=0.06, left=0.05, right=0.95)
    ax.set_xlim(-5, 5)
    ax.set_ylim(-2.5, 3.8)
    ax.axis("off")

    # Fulcrum triangle
    fulcrum = Polygon([[-0.55, -1.2], [0.55, -1.2], [0.0, -0.1]], closed=True, facecolor=BLUE, edgecolor=TEXT_3B1B, lw=1.6, alpha=0.85, zorder=3)
    ax.add_patch(fulcrum)
    ax.text(0.0, -1.65, "现货基准 S", color=TEXT_3B1B, fontsize=10.5, fontweight="bold", ha="center")

    # Tilted beam (left lower = r pushes up F; or tilted slightly to show dynamic balance)
    x_l, y_l = -3.4, 0.55
    x_r, y_r = 3.4, -0.75
    ax.plot([x_l, x_r], [y_l, y_r], color=TEXT_3B1B, lw=4.5, solid_capstyle="round", zorder=4)
    ax.scatter([0.0], [-0.1], color=GOLD, s=90, zorder=5)

    # Left weight: Interest rate r (lifts F upward)
    ax.add_patch(FancyBboxPatch((x_l - 0.85, y_l + 0.25), 1.7, 1.05, boxstyle="round,pad=0.08", facecolor=UP, alpha=0.85, edgecolor=TEXT_3B1B, lw=1.4, zorder=5))
    ax.text(x_l, y_l + 0.78, "资金利息 r\n(+抬升 F)", color="#ffffff", fontsize=9.5, fontweight="bold", ha="center", va="center", zorder=6)
    ax.annotate("", xy=(x_l, y_l + 2.15), xytext=(x_l, y_l + 1.40), arrowprops={"arrowstyle": "->", "color": UP, "lw": 2.8})

    # Right weight: Dividend yield q (pulls F downward)
    ax.add_patch(FancyBboxPatch((x_r - 0.85, y_r + 0.25), 1.7, 1.05, boxstyle="round,pad=0.08", facecolor=DOWN, alpha=0.85, edgecolor=TEXT_3B1B, lw=1.4, zorder=5))
    ax.text(x_r, y_r + 0.78, "股息分红 q\n(-压低 F)", color="#ffffff", fontsize=9.5, fontweight="bold", ha="center", va="center", zorder=6)
    ax.annotate("", xy=(x_r, y_r - 0.95), xytext=(x_r, y_r - 0.15), arrowprops={"arrowstyle": "->", "color": DOWN, "lw": 2.8})

    # Top outcome summary pills
    ax.text(-2.3, 3.1, "r > q  →  升水 (F > S)", color=UP, fontsize=10.5, fontweight="bold", ha="center",
            bbox={"boxstyle": "round,pad=0.35", "facecolor": "#1e293b", "edgecolor": UP, "lw": 1.3})
    ax.text(2.3, 3.1, "r < q  →  贴水 (F < S)", color=DOWN, fontsize=10.5, fontweight="bold", ha="center",
            bbox={"boxstyle": "round,pad=0.35", "facecolor": "#1e293b", "edgecolor": DOWN, "lw": 1.3})

    return save_fig(fig, FIG_DIR / "atlas_014_cash_and_carry_seesaw.png")


# ---------------------------------------------------------------------------
# 4. atlas_015: A-share Backwardation Barrier
# ---------------------------------------------------------------------------
def build_015() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="A股期指长期贴水的“单向闸门”",
        subtitle="多头平仓顺畅 vs 融券反向套利受阻 → 期货折价 F < S",
    )
    fig.subplots_adjust(top=0.83, bottom=0.08, left=0.04, right=0.96)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 6)
    ax.axis("off")

    # Upper open lane
    ax.add_patch(FancyBboxPatch((0.5, 3.7), 2.3, 1.1, boxstyle="round,pad=0.08", facecolor="#1e293b", edgecolor=DOWN, lw=1.8))
    ax.text(1.65, 4.25, "多头平仓/空头套保\n(卖期货)", color=TEXT_3B1B, fontsize=9.5, fontweight="bold", ha="center", va="center")
    ax.annotate("", xy=(6.5, 4.25), xytext=(2.95, 4.25), arrowprops={"arrowstyle": "->", "color": DOWN, "lw": 3.2})
    ax.text(4.7, 4.55, "单向顺畅", color=DOWN, fontsize=9.5, fontweight="bold", ha="center")

    # Lower blocked lane
    ax.add_patch(FancyBboxPatch((0.5, 1.2), 2.3, 1.1, boxstyle="round,pad=0.08", facecolor="#1e293b", edgecolor=UP, lw=1.8))
    ax.text(1.65, 1.75, "反向套利\n(买期货+融券卖现货)", color=TEXT_3B1B, fontsize=9.2, fontweight="bold", ha="center", va="center")
    ax.annotate("", xy=(4.45, 1.75), xytext=(2.95, 1.75), arrowprops={"arrowstyle": "->", "color": UP, "lw": 2.6})

    # Red gate / wall
    ax.add_patch(Rectangle((4.55, 0.9), 0.32, 1.7, facecolor=UP, edgecolor="#ffffff", lw=1.2, zorder=5))
    ax.text(4.71, 2.85, "融券受限闸门", color=UP, fontsize=9.5, fontweight="bold", ha="center")
    ax.text(4.71, 1.75, "×", color="#ffffff", fontsize=16, fontweight="bold", ha="center", va="center", zorder=6)

    ax.annotate("", xy=(6.5, 1.75), xytext=(5.0, 1.75), arrowprops={"arrowstyle": "->", "color": MUTED_3B1B, "lw": 1.8, "ls": ":"})
    ax.text(5.75, 1.35, "套利受阻", color=MUTED_3B1B, fontsize=8.8, ha="center")

    # Right outcome box
    ax.add_patch(FancyBboxPatch((6.7, 1.4), 2.8, 3.2, boxstyle="round,pad=0.1", facecolor="#172554", edgecolor=GOLD, lw=2.0))
    ax.text(8.1, 3.35, "期货折价", color=GOLD, fontsize=12.0, fontweight="bold", ha="center")
    ax.text(8.1, 2.55, "F < S", color="#ffffff", fontsize=15.0, fontweight="bold", ha="center")
    ax.text(8.1, 1.85, "长期贴水常态", color=MUTED_3B1B, fontsize=9.0, ha="center")

    return save_fig(fig, FIG_DIR / "atlas_015_ashare_backwardation_barrier.png")


# ---------------------------------------------------------------------------
# 5. atlas_016: Backwardation Bleed Flat
# ---------------------------------------------------------------------------
def build_016() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="横盘贴水损耗：空期货必亏 1%",
        subtitle="现货不动 (3.00→3.00) · 空贴水期货向现货收敛 (2.97→3.00)",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.10, right=0.86)

    t = np.linspace(0, 20, 100)
    spot = np.full_like(t, 3.00)
    fut = 2.97 + 0.03 * (t / 20.0)

    ax.plot(t, spot, color=BLUE, lw=2.8, label="现货 S (3.00 → 3.00)")
    ax.plot(t, fut, color=GOLD, lw=2.8, ls="--", label="贴水期货 F (2.97 → 3.00)")
    ax.fill_between(t, fut, spot, color=DOWN, alpha=0.18)

    ax.scatter([0, 20], [2.97, 3.00], color=GOLD, s=50, zorder=6)
    ax.scatter([0, 20], [3.00, 3.00], color=BLUE, s=50, zorder=6)

    # Annotations
    ax.annotate("", xy=(0.4, 2.97), xytext=(0.4, 3.00), arrowprops={"arrowstyle": "<->", "color": UP, "lw": 1.8})
    ax.text(0.75, 2.985, "贴水 1.0%", color=UP, fontsize=9.5, fontweight="bold", va="center")
    ax.text(20.3, 3.00, "到期收敛\n空头必亏 -1.0%", color=DOWN, fontsize=9.5, fontweight="bold", va="center")

    ax.set_xlim(-0.8, 20.8)
    ax.set_ylim(2.96, 3.015)
    ax.set_xlabel("持有天数 (t → T)")
    ax.set_ylabel("价格")
    ax.legend(loc="lower right", frameon=True, facecolor=BG_3B1B, edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_016_backwardation_bleed_flat.png")


# ---------------------------------------------------------------------------
# 6. atlas_017: Put Option Insurance Payoff
# ---------------------------------------------------------------------------
def build_017() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="欧式看跌期权：到期损益“买保险”",
        subtitle="行权价 K = 3.00 · 权利金 c = 0.08 · 跌破 K 后全额兜底",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.10, right=0.95)

    K = 3.00
    c = 0.08
    s_t = np.linspace(2.50, 3.50, 400)
    payoff = np.maximum(K - s_t, 0.0) - c

    ax.axhline(0.0, color=MUTED_3B1B, ls="--", lw=1.0)
    ax.axvline(K, color=GOLD, ls=":", lw=1.3)

    # Split colors: profit side (S_T < K - c) vs loss side
    mask_itm = s_t <= K
    ax.plot(s_t[mask_itm], payoff[mask_itm], color=UP, lw=3.0)
    ax.plot(s_t[~mask_itm], payoff[~mask_itm], color=DOWN, lw=3.0)
    ax.fill_between(s_t, 0.0, payoff, where=(payoff >= 0), color=UP, alpha=0.18)
    ax.fill_between(s_t, 0.0, payoff, where=(payoff < 0), color=DOWN, alpha=0.15)

    ax.scatter([K], [-c], color=GOLD, s=55, zorder=6)
    ax.scatter([K - c], [0.0], color=TEXT_3B1B, s=45, zorder=6)

    ax.text(K + 0.02, -c + 0.03, "拐点 K=3.00", color=GOLD, fontsize=9.5, fontweight="bold")
    ax.annotate(
        "盈亏平衡 2.92",
        xy=(K - c, 0.008),
        xytext=(2.88, 0.145),
        color=TEXT_3B1B,
        fontsize=8.8,
        fontweight="bold",
        ha="center",
        arrowprops={"arrowstyle": "->", "color": TEXT_3B1B, "lw": 1.2},
    )
    ax.text(2.68, 0.31, "暴跌无限兜底", color=UP, fontsize=10.0, fontweight="bold")
    ax.text(3.26, -0.045, "最大亏损 -c (-0.08)", color=DOWN, fontsize=9.5, fontweight="bold", ha="center")

    ax.set_xlim(2.50, 3.50)
    ax.set_ylim(-0.16, 0.48)
    ax.set_xlabel("到期标的价格 S_T")
    ax.set_ylabel("净盈亏")
    return save_fig(fig, FIG_DIR / "atlas_017_put_option_insurance_payoff.png")


# ---------------------------------------------------------------------------
# 7. atlas_018: ITM / ATM / OTM on Real 50ETF TradingView K-line
# ---------------------------------------------------------------------------
def build_018() -> Path:
    df = load_market_panel().dropna(subset=["close_50"]).tail(45).reset_index(drop=True)
    closes = df["close_50"].to_numpy()
    dates = df["date"].tolist()
    o, h, l, c, _ = synthesize_ohlcv_from_closes(closes, seed=108, vol_base=1.5e8)
    v = df["volume_50"].to_numpy()

    fig, ax = setup_tv_canvas(
        title="实值 / 平值 / 虚值：50ETF 行权价标尺",
        subtitle="近45交易日真实K线 · 看跌期权行权价对比",
    )
    fig.subplots_adjust(top=0.82, bottom=0.12, left=0.05, right=0.89)
    draw_tv_kline(ax, o, h, l, c, v=v, dates=dates, show_last_price=True)

    # Adjust y-limits slightly so all 3 strike lines have clean room above volume
    ax.set_ylim(2.70, 3.25)

    strikes = [
        (3.10, "K=3.10  实值 ITM", UP),
        (2.90, "K=2.90  平值 ATM", GOLD),
        (2.75, "K=2.75  虚值 OTM", DOWN),
    ]
    for k_val, lbl, col in strikes:
        ax.axhline(k_val, color=col, ls="--", lw=1.6, alpha=0.92, zorder=5)
        ax.text(
            0.015,
            k_val + 0.008,
            lbl,
            transform=ax.get_yaxis_transform(),
            color=col,
            fontsize=9.2,
            fontweight="bold",
            va="bottom",
            ha="left",
            bbox={"boxstyle": "round,pad=0.18", "facecolor": BG, "edgecolor": col, "lw": 0.8, "alpha": 0.88},
            zorder=7,
        )

    return save_fig(fig, FIG_DIR / "atlas_018_itm_atm_otm_tv_ruler.png")


# ---------------------------------------------------------------------------
# 8. atlas_019: Intrinsic Value vs Time Value
# ---------------------------------------------------------------------------
def build_019() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="期权价值拆解：内在价值 + 时间价值",
        subtitle="时间价值如金色冰块随 T → 0 加速融化归零",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.10, right=0.94)

    stages = ["T = 30天", "T = 15天", "T = 5天", "T = 0天 (到期)"]
    x = np.arange(len(stages))
    intrinsic = np.array([0.10, 0.10, 0.10, 0.10])
    time_val = np.array([0.085, 0.060, 0.035, 0.000])
    width = 0.50

    ax.bar(x, intrinsic, width=width, color=BLUE, edgecolor=TEXT_3B1B, lw=1.0, label="内在价值 max(K-S, 0)")
    ax.bar(x, time_val, bottom=intrinsic, width=width, color=GOLD, alpha=0.78, edgecolor="#fef08a", lw=1.2, label="时间价值 (随 T→0 融化)")

    for xi, iv, tv in zip(x, intrinsic, time_val):
        ax.text(xi, iv * 0.5, f"{iv:.2f}", color="#ffffff", fontsize=9.5, fontweight="bold", ha="center", va="center")
        if tv > 0:
            ax.text(xi, iv + tv * 0.5, f"+{tv:.3f}", color="#0f172a", fontsize=9.0, fontweight="bold", ha="center", va="center")
        else:
            ax.text(xi, iv + 0.012, "时间价值 = 0", color=GOLD, fontsize=9.0, fontweight="bold", ha="center")

    ax.annotate("", xy=(3.0, 0.125), xytext=(0.3, 0.195), arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 2.0, "ls": "--", "connectionstyle": "arc3,rad=-0.18"})
    ax.text(1.85, 0.206, "T → 0 融化", color=GOLD, fontsize=9.5, fontweight="bold")

    ax.set_xticks(x)
    ax.set_xticklabels(stages, color=TEXT_3B1B, fontsize=9.5)
    ax.set_ylim(0.0, 0.23)
    ax.set_ylabel("期权价格")
    ax.legend(loc="upper right", frameon=True, facecolor=BG_3B1B, edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_019_intrinsic_vs_time_value.png")


# ---------------------------------------------------------------------------
# 9. atlas_020: Asymmetric Convexity (±5%)
# ---------------------------------------------------------------------------
def build_020() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="±5% 对称涨跌下的期权凸性保护",
        subtitle="暴跌赔付 +3.08% vs 大涨仅亏 -1.69%",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.10, right=0.95)

    x_pos = np.array([0.0, 0.9, 2.5, 3.4])
    vals = np.array([-5.00, 3.08, 5.00, -1.69])
    cols = [DOWN, UP, UP, DOWN]
    labels = ["标的暴跌\n-5.00%", "看跌期权\n+3.08%", "标的大涨\n+5.00%", "看跌期权\n-1.69%"]

    ax.axhline(0.0, color=TEXT_3B1B, lw=1.0)
    bars = ax.bar(x_pos, vals, width=0.68, color=cols, alpha=0.88, edgecolor=TEXT_3B1B, lw=1.0)

    for b, v, lbl in zip(bars, vals, labels):
        y_txt = v + 0.35 if v >= 0 else v - 0.35
        va = "bottom" if v >= 0 else "top"
        ax.text(b.get_x() + b.get_width() / 2.0, y_txt, lbl, color=TEXT_3B1B, fontsize=9.2, fontweight="bold", ha="center", va=va)

    ax.axvline(1.7, color=GRID_3B1B, ls="--", lw=1.2)
    ax.text(0.45, 6.25, "下跌情景 (-5%)", color=DOWN, fontsize=10.0, fontweight="bold", ha="center")
    ax.text(2.95, 6.25, "上涨情景 (+5%)", color=UP, fontsize=10.0, fontweight="bold", ha="center")

    ax.set_xticks([])
    ax.set_xlim(-0.7, 4.1)
    ax.set_ylim(-6.6, 6.85)
    ax.set_ylabel("收益 / 赔付 (%)")
    return save_fig(fig, FIG_DIR / "atlas_020_asymmetric_convexity_pm5.png")


# ---------------------------------------------------------------------------
# 10. atlas_021: Black-Scholes Pricing Engine I/O
# ---------------------------------------------------------------------------
def build_021() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="Black–Scholes 期权定价引擎",
        subtitle="五大输入参数 → 定价核心 → 理论价格 P 与 Greeks",
    )
    fig.subplots_adjust(top=0.83, bottom=0.06, left=0.04, right=0.96)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 6)
    ax.axis("off")

    inputs = [
        (4.85, "S  标的价格", BLUE),
        (3.95, "K  行权价", BLUE),
        (3.05, "T  剩余期限", BLUE),
        (2.15, "r  无风险利率", BLUE),
        (1.25, "σ  波动率", GOLD),
    ]
    for y, lbl, col in inputs:
        ax.add_patch(FancyBboxPatch((0.45, y - 0.30), 2.35, 0.60, boxstyle="round,pad=0.06", facecolor="#1e293b", edgecolor=col, lw=1.6))
        ax.text(1.62, y, lbl, color=TEXT_3B1B, fontsize=9.5, fontweight="bold", ha="center", va="center")
        ax.annotate("", xy=(3.85, 3.05), xytext=(2.88, y), arrowprops={"arrowstyle": "->", "color": col, "lw": 1.5, "alpha": 0.85})

    # Central gear/engine box
    ax.add_patch(FancyBboxPatch((3.95, 1.95), 2.2, 2.2, boxstyle="round,pad=0.12", facecolor="#172554", edgecolor=GOLD, lw=2.2))
    ax.text(5.05, 3.25, "BS", color=GOLD, fontsize=18.0, fontweight="bold", ha="center", va="center")
    ax.text(5.05, 2.55, "定价引擎", color=TEXT_3B1B, fontsize=10.5, fontweight="bold", ha="center", va="center")

    # Outputs
    outputs = [
        (3.85, "P  理论价格", UP),
        (2.25, "Δ / Γ / ν / Θ\nGreeks 敏感度", PURPLE),
    ]
    for y, lbl, col in outputs:
        ax.annotate("", xy=(7.10, y), xytext=(6.25, 3.05), arrowprops={"arrowstyle": "->", "color": col, "lw": 2.2})
        ax.add_patch(FancyBboxPatch((7.18, y - 0.55), 2.35, 1.10, boxstyle="round,pad=0.08", facecolor="#1e293b", edgecolor=col, lw=1.8))
        ax.text(8.35, y, lbl, color=TEXT_3B1B, fontsize=9.8, fontweight="bold", ha="center", va="center")

    return save_fig(fig, FIG_DIR / "atlas_021_bs_pricing_engine_io.png")


# ---------------------------------------------------------------------------
# 11. atlas_022: Greeks Delta & Gamma Curve
# ---------------------------------------------------------------------------
def build_022() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="Delta 切线斜率与 Gamma 凸性加速",
        subtitle="看跌期权价格曲线 P(S) · 虚值平缓 → 平值弯曲 → 实值陡峭",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.10, right=0.95)

    K, t, r, sigma = 3.00, 30.0 / 252.0, 0.02, 0.22
    s_grid = np.linspace(2.55, 3.45, 300)
    p_grid = _bs_put_price(s_grid, K, t, r, sigma)

    ax.plot(s_grid, p_grid, color=BLUE, lw=2.8, label="看跌期权价格 P(S)")

    # Find exact S for Delta = -0.9, -0.5, -0.1
    deltas_grid = _bs_put_delta(s_grid, K, t, r, sigma)
    targets = [(-0.9, UP, "Δ = -0.9 (实值陡)"), (-0.5, GOLD, "Δ = -0.5 (平值 Γ 最大)"), (-0.1, DOWN, "Δ = -0.1 (虚值缓)")]
    for d_target, col, lbl in targets:
        idx = int(np.argmin(np.abs(deltas_grid - d_target)))
        s0 = float(s_grid[idx])
        p0 = float(p_grid[idx])
        slope = float(deltas_grid[idx])
        tang_s = np.array([s0 - 0.12, s0 + 0.12])
        tang_p = p0 + slope * (tang_s - s0)
        ax.plot(tang_s, tang_p, color=col, lw=2.2, ls="--")
        ax.scatter([s0], [p0], color=col, s=55, zorder=6)
        dx_off = 0.04 if d_target > -0.8 else 0.03
        dy_off = 0.035 if d_target != -0.5 else 0.055
        ax.text(s0 + dx_off, p0 + dy_off, lbl, color=col, fontsize=9.0, fontweight="bold")

    ax.set_xlim(2.55, 3.45)
    ax.set_ylim(-0.03, 0.50)
    ax.set_xlabel("标的价格 S")
    ax.set_ylabel("期权价格 P")
    ax.legend(loc="upper right", frameon=True, facecolor=BG_3B1B, edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_022_greeks_delta_gamma_curve.png")


# ---------------------------------------------------------------------------
# 12. atlas_023: IV Monotonic Mapping
# ---------------------------------------------------------------------------
def build_023() -> Path:
    fig, ax = setup_3b1b_canvas(
        title="隐含波动率 (IV) 唯一反解映射",
        subtitle="P_BS(σ) 严格单调递增 · 市价 0.12 → 唯一反解 σ_IV = 24%",
    )
    fig.subplots_adjust(top=0.83, bottom=0.13, left=0.10, right=0.95)

    # Choose T so ATM Put (S=K=3.00, r=0.02) at sigma=0.24 equals 0.1200
    S, K, r = 3.00, 3.00, 0.02
    t_match = 0.189  # gives P_BS(0.24) ≈ 0.1200
    sigmas = np.linspace(0.05, 0.45, 300)
    prices = _bs_put_price(S, K, t_match, r, sigmas)

    iv_target = 0.24
    p_target = float(_bs_put_price(S, K, t_match, r, iv_target))

    ax.plot(sigmas * 100.0, prices, color=BLUE, lw=2.8, label="P_BS(σ) 单调递增")

    # Laser lines
    ax.plot([5.0, iv_target * 100.0], [p_target, p_target], color=UP, ls="--", lw=1.8)
    ax.plot([iv_target * 100.0, iv_target * 100.0], [0.0, p_target], color=GOLD, ls="--", lw=1.8)
    ax.scatter([iv_target * 100.0], [p_target], color=GOLD, s=70, zorder=6)

    ax.text(6.0, p_target + 0.008, f"市价 {p_target:.2f}", color=UP, fontsize=9.8, fontweight="bold")
    ax.text(iv_target * 100.0 + 0.8, 0.015, "σ_IV = 24%", color=GOLD, fontsize=10.0, fontweight="bold")

    ax.set_xlim(5.0, 45.0)
    ax.set_ylim(0.0, 0.24)
    ax.set_xlabel("波动率 σ (%)")
    ax.set_ylabel("理论价格 P_BS")
    ax.legend(loc="upper left", frameon=True, facecolor=BG_3B1B, edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_023_iv_monotonic_mapping.png")


def build_all() -> list[Path]:
    """Generate all 12 figures in Batch 02 (atlas_012 through atlas_023)."""
    builders = [
        build_012,
        build_013,
        build_014,
        build_015,
        build_016,
        build_017,
        build_018,
        build_019,
        build_020,
        build_021,
        build_022,
        build_023,
    ]
    return [fn() for fn in builders]
