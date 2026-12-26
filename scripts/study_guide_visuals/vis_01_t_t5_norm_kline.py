"""Bespoke Visual 1: t-5 Ex-Ante Normalization with A-Share K-Line & Visual Division."""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib import patches

# Global publication styling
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

# A-Share convention: RED = Up (阳线), GREEN = Down (阴线)
UP_RED = "#c0392b"
DOWN_GREEN = "#16a085"
NAVY = "#1f4e79"
RULER_BLUE = "#2471a3"
RULER_LIGHT = "#d4e6f1"
SLATE = "#5d6d7e"
MUTED = "#95a5a6"
DARK = "#2c3e50"
LIGHT_BG = "#f8fafc"

ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = ROOT / "docs" / "figures" / "sg_vis_01_t_t5_norm_kline.png"


def draw_candlestick(
    ax: plt.Axes,
    x: float,
    o: float,
    h: float,
    l: float,
    c: float,
    width: float = 0.50,
    zorder: int = 4,
) -> None:
    """Draw a single A-share candlestick (Red=Up, Green=Down)."""
    color = UP_RED if c >= o else DOWN_GREEN
    # Wick
    ax.plot([x, x], [l, h], color=color, linewidth=1.35, solid_capstyle="round", zorder=zorder)
    # Body
    bottom = min(o, c)
    height = max(abs(c - o), 0.0035)
    rect = patches.Rectangle(
        (x - width / 2.0, bottom),
        width,
        height,
        facecolor=color,
        edgecolor=color,
        linewidth=0.9,
        zorder=zorder + 1,
    )
    ax.add_patch(rect)


def draw_badge_icon(ax: plt.Axes, cx: float, cy: float, kind: str, r: float = 0.022) -> None:
    """Draw a crisp vector check or cross badge (zero font glyph dependency)."""
    # Adjust aspect ratio for non-square axes (approx 15*0.43 : 6.2*0.33 = 6.45 : 2.05 -> 3.15:1)
    rx = r * 0.42
    ry = r * 1.32
    color = NAVY if kind == "check" else UP_RED
    circle = patches.Ellipse((cx, cy), width=2 * rx, height=2 * ry, facecolor=color, edgecolor="none", zorder=6)
    ax.add_patch(circle)
    if kind == "check":
        ax.plot(
            [cx - rx * 0.45, cx - rx * 0.08, cx + rx * 0.50],
            [cy - ry * 0.05, cy - ry * 0.42, cy + ry * 0.42],
            color="white",
            linewidth=2.0,
            solid_capstyle="round",
            solid_joinstyle="round",
            zorder=7,
        )
    else:
        d = 0.42
        ax.plot([cx - rx * d, cx + rx * d], [cy - ry * d, cy + ry * d], color="white", lw=2.0, solid_capstyle="round", zorder=7)
        ax.plot([cx - rx * d, cx + rx * d], [cy + ry * d, cy - ry * d], color="white", lw=2.0, solid_capstyle="round", zorder=7)


def draw_top_timeline(fig: plt.Figure) -> None:
    """Draw Top Strip: A-Share K-line timeline + time wall + EWMA physical ruler."""
    ax_k = fig.add_axes([0.055, 0.555, 0.89, 0.285])
    ax_r = fig.add_axes([0.055, 0.425, 0.89, 0.115], sharex=ax_k)

    # 15 trading days: 0..9 -> t-14..t-5, 10..14 -> t-4..t
    labels = [f"t-{14 - i}" for i in range(14)] + ["t"]
    xs = np.arange(15, dtype=float)
    wall_x = 9.5

    # Calm alternating A-share candlesticks around 3.00 (t-14 .. t-5)
    calm_ohlc = [
        (2.992, 3.012, 2.982, 3.006),  # t-14 up (red)
        (3.006, 3.015, 2.990, 2.995),  # t-13 down (green)
        (2.995, 3.010, 2.988, 3.005),  # t-12 up
        (3.005, 3.020, 2.996, 3.014),  # t-11 up
        (3.014, 3.018, 2.994, 2.998),  # t-10 down
        (2.998, 3.008, 2.985, 2.990),  # t-9 down
        (2.990, 3.010, 2.986, 3.004),  # t-8 up
        (3.004, 3.016, 2.998, 3.011),  # t-7 up
        (3.011, 3.015, 2.992, 2.996),  # t-6 down
        (2.996, 3.006, 2.989, 3.000),  # t-5 up -> closes cleanly at 3.000
    ]

    # 5 dramatic green crash candlesticks plunging -10.0% (3.000 -> 2.700)
    crash_ohlc = [
        (2.992, 2.998, 2.922, 2.930),  # t-4 down
        (2.926, 2.935, 2.855, 2.865),  # t-3 down
        (2.862, 2.872, 2.790, 2.800),  # t-2 down
        (2.796, 2.810, 2.730, 2.740),  # t-1 down
        (2.738, 2.748, 2.690, 2.700),  # t   down -> -10.0%
    ]

    # Subtle background zones
    ax_k.axvspan(-0.65, wall_x, color="#f4f8fb", alpha=0.9, zorder=0)
    ax_k.axvspan(wall_x, 14.65, color="#f3fbf8", alpha=0.9, zorder=0)

    # Reference price 3.000 line
    ax_k.plot([9.0, 14.35], [3.000, 3.000], color=SLATE, linestyle=":", linewidth=1.1, alpha=0.7, zorder=2)
    ax_k.plot([13.7, 14.35], [2.700, 2.700], color=DOWN_GREEN, linestyle=":", linewidth=1.1, alpha=0.8, zorder=2)

    for i, (o, h, l, c) in enumerate(calm_ohlc + crash_ohlc):
        draw_candlestick(ax_k, xs[i], o, h, l, c, width=0.50)

    # Zone headers (minimalist)
    ax_k.text(
        4.5,
        3.072,
        "事前历史窗口 (t-14 ~ t-5)",
        ha="center",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color=NAVY,
    )
    ax_k.text(
        12.0,
        3.072,
        "未来 5 日暴跌  r = -10.0%",
        ha="center",
        va="top",
        fontsize=10.0,
        fontweight="bold",
        color=DOWN_GREEN,
    )

    # Bracket over t-4 .. t
    bx0, bx1, by = 9.75, 14.25, 3.028
    ax_k.plot([bx0, bx0, bx1, bx1], [by - 0.012, by, by, by - 0.012], color=DOWN_GREEN, linewidth=1.5, zorder=5)

    # Drop arrow at right side showing 3.00 -> 2.70 (-10.0%)
    ax_k.annotate(
        "",
        xy=(14.32, 2.702),
        xytext=(14.32, 2.998),
        arrowprops={"arrowstyle": "-|>,head_width=0.25,head_length=0.4", "color": DOWN_GREEN, "lw": 1.8},
        zorder=6,
    )
    ax_k.text(
        14.42,
        2.85,
        "-10.0%",
        ha="left",
        va="center",
        fontsize=9.5,
        fontweight="bold",
        color=DOWN_GREEN,
        rotation=90,
    )

    # Glowing vertical time wall at t-5 (x = 9.5)
    for lw, alpha in [(14, 0.09), (6, 0.18)]:
        ax_k.axvline(wall_x, color=UP_RED, linewidth=lw, alpha=alpha, zorder=3)
        ax_r.axvline(wall_x, color=UP_RED, linewidth=lw, alpha=alpha, zorder=3)
    ax_k.axvline(wall_x, color=UP_RED, linestyle="--", linewidth=2.1, zorder=7)
    ax_r.axvline(wall_x, color=UP_RED, linestyle="--", linewidth=2.1, zorder=7)

    # Wall badge on top
    ax_k.text(
        wall_x,
        3.095,
        "t-5 收盘（事前时间墙）",
        ha="center",
        va="bottom",
        fontsize=9.5,
        fontweight="bold",
        color="white",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": UP_RED, "edgecolor": "none"},
        clip_on=False,
        zorder=10,
    )

    # A-share legend pill in top-left of K-line
    legend_handles = [
        patches.Patch(facecolor=UP_RED, edgecolor=UP_RED, label="阳线 (涨)"),
        patches.Patch(facecolor=DOWN_GREEN, edgecolor=DOWN_GREEN, label="阴线 (跌)"),
    ]
    ax_k.legend(
        handles=legend_handles,
        loc="lower left",
        frameon=True,
        facecolor="white",
        edgecolor="#dce4ec",
        fontsize=8.3,
        ncol=2,
        handlelength=1.0,
        columnspacing=1.0,
    )

    ax_k.set_xlim(-0.65, 14.85)
    ax_k.set_ylim(2.66, 3.09)
    ax_k.set_yticks([2.70, 2.85, 3.00])
    ax_k.set_yticklabels(["2.70", "2.85", "3.00"], fontsize=8.5, color=SLATE)
    ax_k.grid(axis="y", color="#e5eaef", linewidth=0.7, zorder=1)
    ax_k.spines["top"].set_visible(False)
    ax_k.spines["right"].set_visible(False)
    ax_k.spines["bottom"].set_visible(False)
    ax_k.spines["left"].set_color("#cbd5e1")
    ax_k.tick_params(axis="x", bottom=False, labelbottom=False)
    ax_k.set_ylabel("净值 / 价格", fontsize=9.0, color=SLATE, labelpad=6)

    # --- Physical EWMA Decaying Ruler under t-14 .. t-5 ---
    ax_r.axvspan(-0.65, wall_x, color="#eef5fb", alpha=0.85, zorder=0)
    ax_r.axvspan(wall_x, 14.65, color="#f8f9fa", alpha=0.6, zorder=0)

    # Weights w_k = 0.06 * 0.94^k where k=0 at t-5 (idx 9) and k=9 at t-14 (idx 0)
    ks = np.arange(9, -1, -1)
    weights = 0.06 * (0.94**ks)
    bar_colors = [plt.cm.Blues(0.45 + 0.42 * (1.0 - k / 9.0)) for k in ks]

    ax_r.bar(xs[:10], weights, width=0.58, color=bar_colors, edgecolor=NAVY, linewidth=0.6, zorder=4)

    # Ruler baseline & end-ticks spanning t-14 .. t-5
    ax_r.plot([-0.35, 9.35], [0.0, 0.0], color=NAVY, linewidth=2.0, zorder=5)
    for tick_x in np.arange(0, 10):
        ax_r.plot([tick_x, tick_x], [-0.005, 0.0], color=NAVY, linewidth=1.2, zorder=5)

    # Ruler label
    ax_r.text(
        4.5,
        0.072,
        r"t-5 事前标尺  $\hat{\sigma}_{t|t-5} = 2.0\%$   ($w_k = 0.06 \times 0.94^k$)",
        ha="center",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color=NAVY,
        zorder=6,
    )

    # Right of time wall in ruler axis: sealed / no future info
    ax_r.text(
        12.0,
        0.036,
        "时间墙右侧：t-5 时刻不可见",
        ha="center",
        va="center",
        fontsize=9.0,
        color=SLATE,
        style="italic",
    )

    ax_r.set_ylim(-0.006, 0.080)
    ax_r.set_yticks([])
    ax_r.set_xticks(xs)
    ax_r.set_xticklabels(labels, fontsize=8.8)
    for idx, tick_lbl in enumerate(ax_r.get_xticklabels()):
        if idx == 9:
            tick_lbl.set_color(UP_RED)
            tick_lbl.set_fontweight("bold")
        elif idx > 9:
            tick_lbl.set_color(DOWN_GREEN)
            tick_lbl.set_fontweight("bold")
        else:
            tick_lbl.set_color(DARK)

    ax_r.spines["top"].set_visible(False)
    ax_r.spines["right"].set_visible(False)
    ax_r.spines["left"].set_visible(False)
    ax_r.spines["bottom"].set_color("#cbd5e1")


def draw_division_panel(
    ax: plt.Axes,
    header: str,
    header_color: str,
    bg_tint: str,
    ruler_pct: float,
    ruler_label: str,
    ruler_color: str,
    inflated: bool,
    sigma_val: float,
    result_color: str,
    result_tag: str,
    is_wrong: bool,
) -> None:
    """Draw proportional visual division: [Green -10%] ÷ [Ruler] = [Result σ]."""
    ax.set_xlim(0.0, 1.0)
    ax.set_ylim(0.0, 1.0)
    ax.axis("off")

    # Subtle panel frame (clean thin border, not a heavy PPT box)
    panel = patches.FancyBboxPatch(
        (0.01, 0.02),
        0.98,
        0.95,
        boxstyle="round,pad=0.01,rounding_size=0.025",
        facecolor=bg_tint,
        edgecolor=header_color,
        linewidth=1.5,
        alpha=0.95,
        zorder=0,
    )
    ax.add_patch(panel)

    # Panel title with crisp vector icon
    icon_x = 0.265 if not is_wrong else 0.245
    draw_badge_icon(ax, icon_x, 0.875, "cross" if is_wrong else "check")
    ax.text(
        icon_x + 0.024,
        0.875,
        header,
        ha="left",
        va="center",
        fontsize=11.0,
        fontweight="bold",
        color=header_color,
        zorder=5,
    )

    # Common baseline & scale: 10.0% -> height 0.48, 5.0 sigma -> height 0.48
    base_y = 0.22
    pct_scale = 0.048  # 10% -> 0.48
    sig_scale = 0.096  # 5.0 sigma -> 0.48

    # Baseline
    ax.plot([0.07, 0.93], [base_y, base_y], color="#94a3b8", linewidth=1.2, zorder=2)

    # 1. Numerator: Green crash bar (-10.0%)
    num_x, bar_w = 0.16, 0.11
    num_h = 10.0 * pct_scale
    ax.add_patch(
        patches.Rectangle(
            (num_x - bar_w / 2, base_y),
            bar_w,
            num_h,
            facecolor=DOWN_GREEN,
            edgecolor="#0e6655",
            linewidth=1.1,
            zorder=4,
        )
    )
    ax.text(num_x, base_y + num_h + 0.025, "-10.0%", ha="center", va="bottom", fontsize=10.5, fontweight="bold", color=DOWN_GREEN)
    ax.text(num_x, base_y - 0.045, "未来5日收益", ha="center", va="top", fontsize=8.5, color=SLATE)

    # Division symbol
    ax.text(0.305, base_y + 0.22, "÷", ha="center", va="center", fontsize=22, fontweight="bold", color=DARK)

    # 2. Denominator: Physical Ruler Bar (2.0% vs 8.0%)
    den_x = 0.45
    den_h = ruler_pct * pct_scale
    if not inflated:
        ax.add_patch(
            patches.Rectangle(
                (den_x - bar_w / 2, base_y),
                bar_w,
                den_h,
                facecolor=ruler_color,
                edgecolor=NAVY,
                linewidth=1.1,
                zorder=4,
            )
        )
        # Ruler tick marks on the bar
        for ty in np.linspace(base_y + 0.02, base_y + den_h - 0.015, 3):
            ax.plot([den_x - bar_w / 2, den_x - bar_w / 4], [ty, ty], color="white", linewidth=0.9, zorder=5)
    else:
        # Base 2.0% + bloated 6.0% extension
        base_h = 2.0 * pct_scale
        ax.add_patch(
            patches.Rectangle(
                (den_x - bar_w / 2, base_y),
                bar_w,
                base_h,
                facecolor=RULER_BLUE,
                edgecolor=NAVY,
                linewidth=1.0,
                zorder=4,
            )
        )
        ax.add_patch(
            patches.Rectangle(
                (den_x - bar_w / 2, base_y + base_h),
                bar_w,
                den_h - base_h,
                facecolor="#fadbd8",
                edgecolor=UP_RED,
                linewidth=1.2,
                linestyle="--",
                hatch="///",
                zorder=4,
            )
        )

    ax.text(
        den_x,
        base_y + den_h + 0.025,
        f"{ruler_pct:.1f}%",
        ha="center",
        va="bottom",
        fontsize=10.5,
        fontweight="bold",
        color=UP_RED if inflated else NAVY,
    )
    ax.text(den_x, base_y - 0.045, ruler_label, ha="center", va="top", fontsize=8.5, color=UP_RED if inflated else SLATE)

    # Equals symbol
    ax.text(0.595, base_y + 0.22, "=", ha="center", va="center", fontsize=22, fontweight="bold", color=DARK)

    # 3. Result: Normalized sigma bar (-5.0 σ vs -1.25 σ)
    res_x, res_w = 0.77, 0.13
    res_h = abs(sigma_val) * sig_scale
    ax.add_patch(
        patches.Rectangle(
            (res_x - res_w / 2, base_y),
            res_w,
            res_h,
            facecolor=result_color,
            edgecolor=DARK if is_wrong else "#922b21",
            linewidth=1.2,
            zorder=4,
        )
    )

    if is_wrong:
        # Stamp crisp vector red X over the squashed stub bar
        dx, dy = 0.045, 0.085
        cx, cy = res_x, base_y + res_h / 2.0
        ax.plot([cx - dx, cx + dx], [cy - dy, cy + dy], color=UP_RED, linewidth=3.4, solid_capstyle="round", zorder=6)
        ax.plot([cx - dx, cx + dx], [cy + dy, cy - dy], color=UP_RED, linewidth=3.4, solid_capstyle="round", zorder=6)

    ax.text(
        res_x,
        base_y + res_h + 0.025,
        f"{sigma_val:.2f} σ" if abs(sigma_val) < 2 else f"{sigma_val:.1f} σ",
        ha="center",
        va="bottom",
        fontsize=12.0,
        fontweight="bold",
        color=MUTED if is_wrong else UP_RED,
    )
    ax.text(
        res_x,
        base_y - 0.045,
        result_tag,
        ha="center",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color=UP_RED if not is_wrong else SLATE,
    )


def build_figure() -> Path:
    fig = plt.figure(figsize=(15.0, 6.2), facecolor="white")

    # Header
    fig.text(
        0.5,
        0.972,
        "为什么必须用 t-5 事前标尺归一化未来 5 日收益？",
        ha="center",
        va="top",
        fontsize=15.0,
        fontweight="bold",
        color=NAVY,
    )
    fig.text(
        0.5,
        0.930,
        "A 股真实 K 线时间墙（红涨绿跌）  +  事前 / 事后标尺视觉除法对比",
        ha="center",
        va="top",
        fontsize=9.8,
        color=SLATE,
    )

    draw_top_timeline(fig)

    # Bottom Split
    ax_left = fig.add_axes([0.055, 0.035, 0.43, 0.325])
    draw_division_panel(
        ax=ax_left,
        header="正确：除以 t-5 事前标尺",
        header_color=NAVY,
        bg_tint="#f4f8fb",
        ruler_pct=2.0,
        ruler_label="t-5 事前标尺",
        ruler_color=RULER_BLUE,
        inflated=False,
        sigma_val=-5.0,
        result_color=UP_RED,
        result_tag="保留黑天鹅冲击!",
        is_wrong=False,
    )

    ax_right = fig.add_axes([0.515, 0.035, 0.43, 0.325])
    draw_division_panel(
        ax=ax_right,
        header="错误：误用 t 日事后高标尺",
        header_color=UP_RED,
        bg_tint="#fdf5f5",
        ruler_pct=8.0,
        ruler_label="暴跌撑大的高标尺",
        ruler_color=MUTED,
        inflated=True,
        sigma_val=-1.25,
        result_color="#bdc3c7",
        result_tag="黑天鹅被洗白!",
        is_wrong=True,
    )

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT_PATH, dpi=300, facecolor="white")
    plt.close(fig)
    return OUT_PATH


if __name__ == "__main__":
    out = build_figure()
    print(f"Saved: {out}")
