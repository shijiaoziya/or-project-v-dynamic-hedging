"""Bespoke Visual 03: Deep-ITM Multiplicative IV Extrapolation (Before vs After).

Generates docs/figures/sg_vis_03_deep_itm_mult_iv.png at 300 DPI (15.0 x 5.6 in).
"""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib import patches
from matplotlib.axes import Axes

# Publication typography & crisp rendering
plt.rcParams.update(
    {
        "font.sans-serif": ["Microsoft YaHei", "SimHei", "DejaVu Sans"],
        "axes.unicode_minus": False,
        "figure.dpi": 300,
        "savefig.dpi": 300,
        "figure.facecolor": "white",
        "savefig.facecolor": "white",
    }
)

# Palette (A-share convention: Red = Up, Green = Down)
ASHARE_RED = "#c0392b"
ASHARE_GREEN = "#16a085"
NAVY = "#1f4e79"
SLATE_BLUE = "#6c8499"
DARK_TEXT = "#1c2833"
MUTED_TEXT = "#566573"
BORDER_GRAY = "#d5dbdb"
CARD_BG = "#fafbfc"
SOFT_GREEN = "#e8f8f5"
SOFT_RED = "#fdedec"
SOFT_BLUE = "#eaf2f8"

ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = ROOT / "docs" / "figures" / "sg_vis_03_deep_itm_mult_iv.png"


FIG_W, FIG_H = 15.0, 5.6
ASPECT = FIG_W / FIG_H


def draw_check_badge(ax: Axes, cx: float, cy: float, r: float = 0.022) -> None:
    """Draw a crisp circular green check badge (aspect-corrected, no emoji dependency)."""
    rx = r / ASPECT
    ry = r
    circ = patches.Ellipse(
        (cx, cy), width=2 * rx, height=2 * ry, facecolor=ASHARE_GREEN, edgecolor="none", zorder=6
    )
    ax.add_patch(circ)
    ax.plot(
        [cx - rx * 0.45, cx - rx * 0.10, cx + rx * 0.48],
        [cy - ry * 0.05, cy - ry * 0.42, cy + ry * 0.38],
        color="white",
        linewidth=2.0,
        solid_capstyle="round",
        solid_joinstyle="round",
        zorder=7,
    )


def draw_cross_badge(ax: Axes, cx: float, cy: float, r: float = 0.022) -> None:
    """Draw a crisp circular red cross badge (aspect-corrected, no emoji dependency)."""
    rx = r / ASPECT
    ry = r
    circ = patches.Ellipse(
        (cx, cy), width=2 * rx, height=2 * ry, facecolor=ASHARE_RED, edgecolor="none", zorder=6
    )
    ax.add_patch(circ)
    dx = rx * 0.38
    dy = ry * 0.38
    ax.plot(
        [cx - dx, cx + dx],
        [cy - dy, cy + dy],
        color="white",
        linewidth=2.0,
        solid_capstyle="round",
        zorder=7,
    )
    ax.plot(
        [cx - dx, cx + dx],
        [cy + dy, cy - dy],
        color="white",
        linewidth=2.0,
        solid_capstyle="round",
        zorder=7,
    )


def draw_candlestick(
    ax: Axes,
    x: float,
    o: float,
    h: float,
    low: float,
    c: float,
    width: float = 0.020,
) -> None:
    """Draw a single A-share candlestick (Red = Up, Green = Down)."""
    is_up = c >= o
    color = ASHARE_RED if is_up else ASHARE_GREEN
    # Wick
    ax.plot([x, x], [low, h], color=color, linewidth=1.6, zorder=3)
    # Body
    bottom = min(o, c)
    height = max(abs(c - o), 0.004)
    rect = patches.Rectangle(
        (x - width / 2, bottom),
        width,
        height,
        facecolor=color,
        edgecolor=color,
        linewidth=1.0,
        zorder=4,
    )
    ax.add_patch(rect)


def build_figure() -> None:
    fig, ax = plt.subplots(figsize=(15.0, 5.6), facecolor="white")
    fig.subplots_adjust(left=0.01, right=0.99, top=0.98, bottom=0.02)
    ax.set_xlim(0.0, 1.0)
    ax.set_ylim(0.0, 1.0)
    ax.axis("off")

    # =========================================================================
    # Global Header
    # =========================================================================
    ax.text(
        0.50,
        0.955,
        "深度实值合约 IV 外推：直接平值覆盖 vs 乘性比例外推",
        ha="center",
        va="center",
        fontsize=15.5,
        fontweight="bold",
        color=DARK_TEXT,
    )
    ax.text(
        0.50,
        0.908,
        "Before（今天 t）→ After（5 天后 t+5）· 保留合约固有恐慌偏度，拒绝虚假波动率骤降",
        ha="center",
        va="center",
        fontsize=10.5,
        color=MUTED_TEXT,
    )

    # =========================================================================
    # Panel Cards (Left: Today t | Right: 5 Days Later t+5)
    # =========================================================================
    left_card = patches.FancyBboxPatch(
        (0.02, 0.05),
        0.465,
        0.81,
        boxstyle="round,pad=0.006,rounding_size=0.018",
        facecolor=CARD_BG,
        edgecolor=BORDER_GRAY,
        linewidth=1.3,
        zorder=1,
    )
    right_card = patches.FancyBboxPatch(
        (0.515, 0.05),
        0.465,
        0.81,
        boxstyle="round,pad=0.006,rounding_size=0.018",
        facecolor=CARD_BG,
        edgecolor=BORDER_GRAY,
        linewidth=1.3,
        zorder=1,
    )
    ax.add_patch(left_card)
    ax.add_patch(right_card)

    # Panel Headers
    ax.text(
        0.2525,
        0.825,
        "今天 t：标的暴跌后，手里合约已成高 IV 深度实值",
        ha="center",
        va="center",
        fontsize=12.0,
        fontweight="bold",
        color=NAVY,
        zorder=5,
    )
    ax.text(
        0.7475,
        0.825,
        "5 天后 t+5（假设大盘恐慌涨 +10%：平值 88% → 96.8%）",
        ha="center",
        va="center",
        fontsize=12.0,
        fontweight="bold",
        color=NAVY,
        zorder=5,
    )

    # =========================================================================
    # LEFT PANEL — Part A: A-Share K-Line Crash (3.10 -> 2.60)
    # =========================================================================
    # Coordinate mapping for price [2.50, 3.22] -> y [0.16, 0.72]
    p_min, p_max = 2.50, 3.22
    y_bot, y_top = 0.16, 0.72

    def py(price: float) -> float:
        return y_bot + (price - p_min) / (p_max - p_min) * (y_top - y_bot)

    # Subtle plot frame for K-line
    k_box = patches.FancyBboxPatch(
        (0.038, 0.12),
        0.255,
        0.65,
        boxstyle="round,pad=0.004,rounding_size=0.012",
        facecolor="white",
        edgecolor="#e5e8e8",
        linewidth=1.0,
        zorder=2,
    )
    ax.add_patch(k_box)

    ax.text(
        0.048,
        0.745,
        "标的 50ETF 日 K 线（红涨绿跌）",
        ha="left",
        va="center",
        fontsize=9.2,
        fontweight="bold",
        color=MUTED_TEXT,
        zorder=5,
    )

    # Strike K = 3.10 dashed line
    y_k = py(3.10)
    y_s = py(2.60)
    ax.plot([0.046, 0.285], [y_k, y_k], linestyle="--", color=NAVY, linewidth=1.5, zorder=3)
    ax.text(
        0.283,
        y_k + 0.016,
        "行权价 K = 3.10",
        ha="right",
        va="bottom",
        fontsize=9.0,
        fontweight="bold",
        color=NAVY,
        zorder=5,
    )

    # Intrinsic value shaded band (2.60 to 3.10) on the right half
    gap_rect = patches.Rectangle(
        (0.195, y_s),
        0.088,
        y_k - y_s,
        facecolor=SOFT_GREEN,
        edgecolor="none",
        alpha=0.85,
        zorder=2,
    )
    ax.add_patch(gap_rect)

    # Candlesticks: Day 1 small red up to 3.10, then 5-day green crash to 2.60
    candles = [
        (0.062, 3.06, 3.13, 3.04, 3.10),  # Red (Up) at 3.10
        (0.092, 3.10, 3.11, 2.98, 3.00),  # Green crash
        (0.122, 2.99, 3.01, 2.86, 2.88),  # Green crash
        (0.152, 2.87, 2.89, 2.75, 2.77),  # Green crash
        (0.182, 2.76, 2.78, 2.66, 2.68),  # Green crash
        (0.212, 2.68, 2.70, 2.58, 2.60),  # Green crash -> S = 2.60
    ]
    for cx, o, h, low, c in candles:
        draw_candlestick(ax, cx, py(o), py(h), py(low), py(c), width=0.017)

    # Spot level S = 2.60 dotted line
    ax.plot([0.212, 0.285], [y_s, y_s], linestyle=":", color=ASHARE_GREEN, linewidth=1.4, zorder=3)
    ax.text(
        0.212,
        y_s - 0.022,
        "S = 2.60",
        ha="center",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color=ASHARE_GREEN,
        zorder=5,
    )

    # Vertical double-arrow for intrinsic value gap K - S = 0.50
    ax.annotate(
        "",
        xy=(0.246, y_k - 0.006),
        xytext=(0.246, y_s + 0.006),
        arrowprops={"arrowstyle": "<->", "color": ASHARE_GREEN, "lw": 1.8},
        zorder=5,
    )
    ax.text(
        0.251,
        (y_k + y_s) / 2 + 0.022,
        "K − S = 0.50",
        ha="left",
        va="center",
        fontsize=9.0,
        fontweight="bold",
        color=ASHARE_GREEN,
        zorder=5,
    )
    ax.text(
        0.251,
        (y_k + y_s) / 2 - 0.024,
        "深度实值!",
        ha="left",
        va="center",
        fontsize=9.2,
        fontweight="bold",
        color=ASHARE_GREEN,
        bbox={"boxstyle": "round,pad=0.18", "facecolor": "white", "edgecolor": ASHARE_GREEN, "lw": 0.9},
        zorder=5,
    )

    # =========================================================================
    # LEFT PANEL — Part B: Two Vertical IV Gauges (Today t)
    # =========================================================================
    iv_box = patches.FancyBboxPatch(
        (0.305, 0.12),
        0.165,
        0.65,
        boxstyle="round,pad=0.004,rounding_size=0.012",
        facecolor="white",
        edgecolor="#e5e8e8",
        linewidth=1.0,
        zorder=2,
    )
    ax.add_patch(iv_box)

    ax.text(
        0.3875,
        0.745,
        "今天 t 的 IV 对比",
        ha="center",
        va="center",
        fontsize=9.5,
        fontweight="bold",
        color=MUTED_TEXT,
        zorder=5,
    )

    # Shared IV scale for Left gauges: 0% at y=0.23, 165% at y=0.69
    iv_base_y = 0.23
    iv_scale = (0.69 - 0.23) / 165.0

    def ivy_left(iv: float) -> float:
        return iv_base_y + iv * iv_scale

    # Baseline axis
    ax.plot([0.318, 0.458], [iv_base_y, iv_base_y], color=BORDER_GRAY, linewidth=1.2, zorder=3)

    # Gauge 1: ATM 88%
    bar_w = 0.042
    x_atm = 0.350
    h_atm = 88.0 * iv_scale
    rect_atm = patches.FancyBboxPatch(
        (x_atm - bar_w / 2, iv_base_y),
        bar_w,
        h_atm,
        boxstyle="round,pad=0.0,rounding_size=0.006",
        facecolor=SLATE_BLUE,
        edgecolor="none",
        zorder=4,
    )
    ax.add_patch(rect_atm)
    ax.text(
        x_atm,
        iv_base_y + h_atm + 0.016,
        "88%",
        ha="center",
        va="bottom",
        fontsize=11.0,
        fontweight="bold",
        color=SLATE_BLUE,
        zorder=5,
    )
    ax.text(
        x_atm,
        iv_base_y - 0.018,
        "市场平值\n基准",
        ha="center",
        va="top",
        fontsize=8.6,
        color=MUTED_TEXT,
        zorder=5,
    )

    # Gauge 2: Held Contract 141%
    x_held = 0.425
    h_held = 141.0 * iv_scale
    rect_held = patches.FancyBboxPatch(
        (x_held - bar_w / 2, iv_base_y),
        bar_w,
        h_held,
        boxstyle="round,pad=0.0,rounding_size=0.006",
        facecolor=NAVY,
        edgecolor="none",
        zorder=4,
    )
    ax.add_patch(rect_held)
    ax.text(
        x_held,
        iv_base_y + h_held + 0.016,
        "141%",
        ha="center",
        va="bottom",
        fontsize=11.5,
        fontweight="bold",
        color=NAVY,
        zorder=5,
    )
    ax.text(
        x_held,
        iv_base_y - 0.018,
        "手里锁定\n合约",
        ha="center",
        va="top",
        fontsize=8.6,
        fontweight="bold",
        color=NAVY,
        zorder=5,
    )

    # Panic skew callout cleanly centered in the gap between 88% and 141%
    y_88 = ivy_left(88.0)
    y_141 = ivy_left(141.0)
    x_gap = (x_atm + x_held) / 2
    ax.plot(
        [x_atm + bar_w / 2 + 0.002, x_held - bar_w / 2 - 0.002],
        [y_88, y_88],
        color="#aab7b8",
        lw=1.0,
        ls="--",
        zorder=3,
    )
    ax.plot(
        [x_gap - 0.006, x_held - bar_w / 2 - 0.002],
        [y_141, y_141],
        color="#aab7b8",
        lw=1.0,
        ls="--",
        zorder=3,
    )
    ax.annotate(
        "",
        xy=(x_gap, y_141),
        xytext=(x_gap, y_88),
        arrowprops={"arrowstyle": "<->", "color": NAVY, "lw": 1.4},
        zorder=5,
    )
    ax.text(
        x_gap,
        (y_88 + y_141) / 2 + 0.014,
        "+53%\n恐慌偏度",
        ha="center",
        va="center",
        fontsize=8.2,
        fontweight="bold",
        color=NAVY,
        bbox={"boxstyle": "round,pad=0.18", "facecolor": SOFT_BLUE, "edgecolor": NAVY, "lw": 0.8},
        zorder=6,
    )

    # =========================================================================
    # CENTER TRANSITION ARROW (Before -> After)
    # =========================================================================
    ax.annotate(
        "",
        xy=(0.514, 0.455),
        xytext=(0.486, 0.455),
        arrowprops={"arrowstyle": "-|>,head_width=0.35,head_length=0.45", "color": NAVY, "lw": 2.5},
        zorder=6,
    )

    # =========================================================================
    # RIGHT PANEL — Before (141%) -> After (155.1% vs 96.8%)
    # =========================================================================
    # Coordinate mapping for Right Panel IV [75%, 172%] -> y [0.15, 0.72]
    r_min, r_max = 75.0, 172.0
    ry_bot, ry_top = 0.15, 0.72

    def ry(iv: float) -> float:
        return ry_bot + (iv - r_min) / (r_max - r_min) * (ry_top - ry_bot)

    # Subtle horizontal grid lines in Right Panel
    for lvl in (96.8, 141.0, 155.1):
        ax.plot([0.535, 0.960], [ry(lvl), ry(lvl)], color="#eaeded", lw=1.0, ls=":", zorder=2)

    # Left anchor column (Before: Today t = 141%)
    x_t0 = 0.590
    y_141_r = ry(141.0)
    y_968_r = ry(96.8)
    y_1551_r = ry(155.1)

    t0_card = patches.FancyBboxPatch(
        (0.534, y_141_r - 0.075),
        0.112,
        0.150,
        boxstyle="round,pad=0.004,rounding_size=0.012",
        facecolor=SOFT_BLUE,
        edgecolor=NAVY,
        linewidth=1.6,
        zorder=4,
    )
    ax.add_patch(t0_card)
    ax.text(
        x_t0,
        y_141_r + 0.042,
        "今天 t 起点",
        ha="center",
        va="center",
        fontsize=9.2,
        fontweight="bold",
        color=MUTED_TEXT,
        zorder=5,
    )
    ax.text(
        x_t0,
        y_141_r - 0.002,
        "141%",
        ha="center",
        va="center",
        fontsize=16.0,
        fontweight="bold",
        color=NAVY,
        zorder=5,
    )
    ax.text(
        x_t0,
        y_141_r - 0.046,
        "手里锁定合约",
        ha="center",
        va="center",
        fontsize=8.6,
        color=NAVY,
        zorder=5,
    )

    # Small context pill below t0
    ax.text(
        x_t0,
        0.175,
        "大盘恐慌 +10%\n平值 88% → 96.8%",
        ha="center",
        va="center",
        fontsize=8.5,
        color=MUTED_TEXT,
        bbox={"boxstyle": "round,pad=0.25", "facecolor": "white", "edgecolor": BORDER_GRAY, "lw": 1.0},
        zorder=4,
    )

    # -------------------------------------------------------------------------
    # Branch 1 (TOP / CORRECT): Multiplicative Scaling 141% -> 155.1%
    # -------------------------------------------------------------------------
    # Clean green upward arrow
    ax.annotate(
        "",
        xy=(0.742, y_1551_r),
        xytext=(0.652, y_141_r + 0.018),
        arrowprops={
            "arrowstyle": "-|>,head_width=0.42,head_length=0.6",
            "color": ASHARE_GREEN,
            "lw": 3.2,
            "connectionstyle": "arc3,rad=-0.08",
        },
        zorder=5,
    )
    ax.text(
        0.692,
        (y_141_r + y_1551_r) / 2 + 0.055,
        "× 1.10",
        ha="center",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color=ASHARE_GREEN,
        bbox={"boxstyle": "round,pad=0.18", "facecolor": "white", "edgecolor": ASHARE_GREEN, "lw": 1.0},
        zorder=6,
    )

    # Green outcome card
    ok_card = patches.FancyBboxPatch(
        (0.748, y_1551_r - 0.115),
        0.215,
        0.220,
        boxstyle="round,pad=0.004,rounding_size=0.012",
        facecolor=SOFT_GREEN,
        edgecolor=ASHARE_GREEN,
        linewidth=1.8,
        zorder=4,
    )
    ax.add_patch(ok_card)
    draw_check_badge(ax, 0.768, y_1551_r + 0.070, r=0.022)
    ax.text(
        0.785,
        y_1551_r + 0.070,
        "乘性比例外推（正确）",
        ha="left",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color=ASHARE_GREEN,
        zorder=5,
    )
    ax.text(
        0.8555,
        y_1551_r + 0.010,
        "141% × (96.8% / 88%) = 155.1%",
        ha="center",
        va="center",
        fontsize=10.2,
        fontweight="bold",
        color=DARK_TEXT,
        zorder=5,
    )
    ax.text(
        0.8555,
        y_1551_r - 0.058,
        "同比例 ×1.10，忠实锚定 141% 起点",
        ha="center",
        va="center",
        fontsize=9.2,
        fontweight="bold",
        color=ASHARE_GREEN,
        zorder=5,
    )

    # -------------------------------------------------------------------------
    # Branch 2 (BOTTOM / WRONG): Direct ATM Overwrite 141% -> 96.8%
    # -------------------------------------------------------------------------
    # Dramatic red cliff arrow
    ax.annotate(
        "",
        xy=(0.742, y_968_r + 0.015),
        xytext=(0.652, y_141_r - 0.018),
        arrowprops={
            "arrowstyle": "-|>,head_width=0.45,head_length=0.65",
            "color": ASHARE_RED,
            "lw": 3.4,
            "connectionstyle": "arc3,rad=0.14",
        },
        zorder=5,
    )
    ax.text(
        0.692,
        (y_141_r + y_968_r) / 2 - 0.055,
        "-44.2%!",
        ha="center",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color=ASHARE_RED,
        bbox={"boxstyle": "round,pad=0.18", "facecolor": "white", "edgecolor": ASHARE_RED, "lw": 1.0},
        zorder=6,
    )

    # Red outcome card
    bad_card = patches.FancyBboxPatch(
        (0.748, y_968_r - 0.095),
        0.215,
        0.195,
        boxstyle="round,pad=0.004,rounding_size=0.012",
        facecolor=SOFT_RED,
        edgecolor=ASHARE_RED,
        linewidth=1.8,
        zorder=4,
    )
    ax.add_patch(bad_card)
    draw_cross_badge(ax, 0.768, y_968_r + 0.065, r=0.022)
    ax.text(
        0.785,
        y_968_r + 0.065,
        "直接平值覆盖（错误）",
        ha="left",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color=ASHARE_RED,
        zorder=5,
    )
    ax.text(
        0.8555,
        y_968_r + 0.008,
        "141%  →  96.8%",
        ha="center",
        va="center",
        fontsize=12.5,
        fontweight="bold",
        color=DARK_TEXT,
        zorder=5,
    )
    ax.text(
        0.8555,
        y_968_r - 0.052,
        "凭空暴跌 -44.2%! 虚假波动率骤降",
        ha="center",
        va="center",
        fontsize=9.2,
        fontweight="bold",
        color=ASHARE_RED,
        zorder=5,
    )

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT_PATH, dpi=300)
    plt.close(fig)
    print(f"Saved: {OUT_PATH}")


if __name__ == "__main__":
    build_figure()
