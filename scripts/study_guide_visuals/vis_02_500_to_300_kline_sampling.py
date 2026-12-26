"""Visual 02: 500-to-300 Paired Bootstrap K-Line Sampling & Chronos Scale Amplification.

Generates: docs/figures/sg_vis_02_500_to_300_kline_sampling.png
"""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib import patches
from matplotlib.axes import Axes
from matplotlib.path import Path as MplPath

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

ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = ROOT / "docs" / "figures" / "sg_vis_02_500_to_300_kline_sampling.png"

# A-Share Candlestick Colors: RED = Up, GREEN = Down
UP_RED = "#c0392b"
DOWN_GREEN = "#16a085"

NAVY = "#1f4e79"
GOLD = "#d4ac0d"
AMBER = "#d35400"
BLUE = "#2874a6"
SLATE = "#5d6d7e"
LIGHT_BG = "#f8f9fa"


def draw_candlesticks(
    ax: Axes,
    x0: float,
    y0: float,
    w: float,
    h: float,
    ohlc: list[tuple[float, float, float, float]],
    *,
    y_min: float = 0.0,
    y_max: float = 1.0,
    body_ratio: float = 0.54,
    wick_lw: float = 1.1,
    edge_lw: float = 0.6,
    zorder: int = 6,
) -> None:
    """Draw real OHLC candlesticks inside box (x0, y0, w, h) using A-share colors."""
    n = len(ohlc)
    step = w / n
    body_w = step * body_ratio
    span = max(y_max - y_min, 1e-6)

    def map_y(val: float) -> float:
        return y0 + ((val - y_min) / span) * h

    for i, (op, hi, lo, cl) in enumerate(ohlc):
        cx = x0 + (i + 0.5) * step
        is_up = cl >= op
        color = UP_RED if is_up else DOWN_GREEN

        y_hi = map_y(hi)
        y_lo = map_y(lo)
        y_op = map_y(op)
        y_cl = map_y(cl)

        # Wick
        ax.plot([cx, cx], [y_lo, y_hi], color=color, lw=wick_lw, zorder=zorder, solid_capstyle="round")

        # Body
        b_bot = min(y_op, y_cl)
        b_h = max(abs(y_cl - y_op), h * 0.035)  # minimum visible doji height
        rect = patches.Rectangle(
            (cx - body_w / 2, b_bot),
            body_w,
            b_h,
            facecolor=color,
            edgecolor=color,
            linewidth=edge_lw,
            zorder=zorder + 0.2,
        )
        ax.add_patch(rect)


def draw_rounded_card(
    ax: Axes,
    x: float,
    y: float,
    w: float,
    h: float,
    *,
    face: str = "white",
    edge: str = "#bdc3c7",
    lw: float = 1.2,
    ls: str = "-",
    radius: float = 0.012,
    shadow: bool = True,
    zorder: int = 3,
) -> None:
    """Draw a crisp rounded card with optional subtle drop shadow."""
    if shadow:
        sh = patches.FancyBboxPatch(
            (x + 0.0025, y - 0.004),
            w,
            h,
            boxstyle=f"round,pad=0.0,rounding_size={radius}",
            facecolor="#ebedef",
            edgecolor="none",
            zorder=zorder - 0.5,
        )
        ax.add_patch(sh)
    box = patches.FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle=f"round,pad=0.0,rounding_size={radius}",
        facecolor=face,
        edgecolor=edge,
        linewidth=lw,
        linestyle=ls,
        zorder=zorder,
    )
    ax.add_patch(box)


def draw_curved_arrow(
    ax: Axes,
    p0: tuple[float, float],
    p1: tuple[float, float],
    *,
    color: str,
    lw: float = 2.0,
    rad: float = 0.18,
    ls: str = "-",
    alpha: float = 0.95,
    zorder: int = 5,
    ms: float = 13,
) -> None:
    """Draw a smooth curved extraction arc with a crisp, proportional arrowhead."""
    arr = patches.FancyArrowPatch(
        p0,
        p1,
        connectionstyle=f"arc3,rad={rad}",
        arrowstyle="-|>,head_length=0.55,head_width=0.32",
        color=color,
        linewidth=lw,
        linestyle=ls,
        alpha=alpha,
        mutation_scale=ms,
        zorder=zorder,
    )
    ax.add_patch(arr)


def draw_magnifying_glass(ax: Axes, cx: float, cy: float, r: float, aspect: float = 2.135) -> None:
    """Draw a geometrically circular magnifying glass icon compensating for axes aspect ratio."""
    rx = r / aspect
    ry = r

    # Handle (angle in display space)
    ang = np.deg2rad(-45)
    hx0 = cx + (rx * 0.92) * np.cos(ang)
    hy0 = cy + (ry * 0.92) * np.sin(ang)
    hx1 = cx + (rx * 1.95) * np.cos(ang)
    hy1 = cy + (ry * 1.95) * np.sin(ang)
    ax.plot([hx0, hx1], [hy0, hy1], color=NAVY, lw=6.0, solid_capstyle="round", zorder=6)
    ax.plot([hx0, hx1], [hy0, hy1], color="#5dade2", lw=2.4, solid_capstyle="round", zorder=6.5)

    # Outer rim & glass (true circle in display pixels)
    rim = patches.Ellipse((cx, cy), width=2 * rx, height=2 * ry, facecolor="#eaf2f8", edgecolor=NAVY, lw=3.0, zorder=7)
    ax.add_patch(rim)
    inner = patches.Ellipse(
        (cx, cy), width=2 * rx * 0.86, height=2 * ry * 0.86, facecolor="#ffffff", edgecolor="#85c1e9", lw=1.0, alpha=0.88, zorder=7.2
    )
    ax.add_patch(inner)

    # Glare arc
    arc = patches.Arc(
        (cx, cy),
        width=2 * rx * 0.68,
        height=2 * ry * 0.68,
        angle=0,
        theta1=110,
        theta2=165,
        color="#aed6f1",
        lw=2.2,
        capstyle="round",
        zorder=7.5,
    )
    ax.add_patch(arc)

    ax.text(
        cx,
        cy + 0.015,
        r"$\times\,\hat{\sigma}_{\mathrm{Chronos}}$",
        ha="center",
        va="center",
        fontsize=9.2,
        fontweight="bold",
        color=NAVY,
        zorder=8,
    )
    ax.text(
        cx,
        cy - 0.017,
        "= 4.0%",
        ha="center",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color=UP_RED,
        zorder=8,
    )


def build_figure() -> Path:
    fig, ax = plt.subplots(figsize=(16.0, 7.6), facecolor="white")
    fig.subplots_adjust(left=0.008, right=0.992, top=0.985, bottom=0.015)
    ax.set_xlim(0.0, 1.0)
    ax.set_ylim(0.0, 1.0)
    ax.axis("off")

    # =========================================================================
    # HEADER + MINI LEGEND
    # =========================================================================
    ax.text(
        0.028,
        0.972,
        "500 → 300 有放回配对重抽样 & 尺度放大串联",
        ha="left",
        va="top",
        fontsize=15.5,
        fontweight="bold",
        color=NAVY,
        zorder=10,
    )
    ax.text(
        0.028,
        0.934,
        "500 历史切片池 (τ=1…500)  →  有放回抽入 300 情景槽  →  乘今日预测尺度放大并串联 10 日路径",
        ha="left",
        va="top",
        fontsize=9.5,
        color=SLATE,
        zorder=10,
    )

    # Top-right compact A-share legend
    draw_rounded_card(ax, 0.765, 0.928, 0.208, 0.046, face="#f8f9fa", edge="#d5d8dc", lw=1.0, shadow=False, radius=0.008)
    draw_candlesticks(ax, 0.775, 0.934, 0.018, 0.034, [(0.25, 0.85, 0.15, 0.75)], y_min=0, y_max=1, body_ratio=0.55)
    ax.text(0.796, 0.951, "阳线 (涨)", ha="left", va="center", fontsize=8.5, fontweight="bold", color=UP_RED)
    draw_candlesticks(ax, 0.865, 0.934, 0.018, 0.034, [(0.75, 0.85, 0.15, 0.25)], y_min=0, y_max=1, body_ratio=0.55)
    ax.text(0.886, 0.951, "阴线 (跌)", ha="left", va="center", fontsize=8.5, fontweight="bold", color=DOWN_GREEN)

    # =========================================================================
    # TOP ROW: 500-DAY HISTORICAL 5-DAY K-LINE POOL (7 crisp mini-cards)
    # =========================================================================
    draw_rounded_card(
        ax, 0.025, 0.602, 0.950, 0.286, face="#fbfcfc", edge="#aeb6bf", lw=1.3, ls="--", shadow=False, radius=0.014, zorder=1
    )
    ax.text(
        0.040,
        0.888,
        " 500 个历史 5 日 K 线切片池  (τ = 1, 2, …, 142, …, 319, …, 487, …, 500) ",
        ha="left",
        va="center",
        fontsize=9.4,
        fontweight="bold",
        color=NAVY,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": "white", "edgecolor": "#aeb6bf", "lw": 1.0},
        zorder=8,
    )

    # Varied 5-day OHLC datasets (y in [0, 1])
    k_gentle_up = [
        (0.22, 0.36, 0.18, 0.33),
        (0.33, 0.48, 0.30, 0.44),
        (0.44, 0.60, 0.40, 0.56),
        (0.56, 0.72, 0.52, 0.68),
        (0.68, 0.86, 0.64, 0.82),
    ]
    k_doji_flat = [
        (0.48, 0.58, 0.38, 0.50),
        (0.50, 0.60, 0.42, 0.49),
        (0.49, 0.57, 0.40, 0.52),
        (0.52, 0.62, 0.43, 0.51),
        (0.51, 0.59, 0.42, 0.53),
    ]
    k_mild_mix = [
        (0.40, 0.56, 0.35, 0.52),
        (0.52, 0.58, 0.40, 0.43),
        (0.43, 0.55, 0.39, 0.50),
        (0.50, 0.64, 0.46, 0.60),
        (0.60, 0.66, 0.50, 0.54),
    ]
    k_crash_142 = [
        (0.90, 0.94, 0.70, 0.74),
        (0.74, 0.78, 0.54, 0.58),
        (0.58, 0.62, 0.38, 0.42),
        (0.42, 0.46, 0.22, 0.26),
        (0.26, 0.30, 0.08, 0.12),
    ]
    k_v_rebound = [
        (0.78, 0.82, 0.50, 0.54),
        (0.54, 0.58, 0.25, 0.29),
        (0.29, 0.42, 0.18, 0.38),
        (0.38, 0.64, 0.35, 0.60),
        (0.60, 0.86, 0.56, 0.82),
    ]
    k_spike_pullback = [
        (0.32, 0.55, 0.28, 0.52),
        (0.52, 0.82, 0.48, 0.78),
        (0.78, 0.90, 0.60, 0.64),
        (0.64, 0.68, 0.42, 0.46),
        (0.46, 0.52, 0.30, 0.34),
    ]
    k_chop_500 = [
        (0.44, 0.62, 0.38, 0.56),
        (0.56, 0.64, 0.40, 0.44),
        (0.44, 0.58, 0.34, 0.52),
        (0.52, 0.66, 0.44, 0.48),
        (0.48, 0.64, 0.42, 0.58),
    ]

    top_cards = [
        {"x": 0.036, "w": 0.092, "id": "#1", "tag": "+0.8σ", "ohlc": k_gentle_up, "edge": "#7f8c8d", "face": "white", "lw": 1.2},
        {"x": 0.142, "w": 0.092, "id": "#2", "tag": "+0.1σ", "ohlc": k_doji_flat, "edge": "#7f8c8d", "face": "white", "lw": 1.2},
        {"x": 0.248, "w": 0.092, "id": "#3", "tag": "+0.3σ", "ohlc": k_mild_mix, "edge": "#7f8c8d", "face": "white", "lw": 1.2},
        {"x": 0.398, "w": 0.104, "id": "#142", "tag": "z=-1.5σ", "ohlc": k_crash_142, "edge": UP_RED, "face": "#fff9f0", "lw": 2.4},
        {"x": 0.560, "w": 0.092, "id": "#319", "tag": "V型反转", "ohlc": k_v_rebound, "edge": BLUE, "face": "#f4f9fd", "lw": 1.8},
        {"x": 0.710, "w": 0.092, "id": "#487", "tag": "冲高回落", "ohlc": k_spike_pullback, "edge": DOWN_GREEN, "face": "#f2fbf9", "lw": 1.8},
        {"x": 0.860, "w": 0.092, "id": "#500", "tag": "震荡", "ohlc": k_chop_500, "edge": "#7f8c8d", "face": "white", "lw": 1.2},
    ]

    # Ellipses between cards
    for ex in [0.369, 0.531, 0.681, 0.831]:
        ax.text(ex, 0.778, "···", ha="center", va="center", fontsize=16, fontweight="bold", color=SLATE, zorder=5)

    for c in top_cards:
        cx0, cw = c["x"], c["w"]
        cy0, ch = 0.692, 0.172
        if c["id"] == "#142":
            # Gold outer halo + red inner border for #142
            halo = patches.FancyBboxPatch(
                (cx0 - 0.004, cy0 - 0.004),
                cw + 0.008,
                ch + 0.008,
                boxstyle="round,pad=0.0,rounding_size=0.014",
                facecolor="none",
                edgecolor=GOLD,
                linewidth=2.8,
                zorder=2.8,
            )
            ax.add_patch(halo)
        draw_rounded_card(ax, cx0, cy0, cw, ch, face=c["face"], edge=c["edge"], lw=c["lw"], zorder=4)

        # Header badge inside card
        badge_col = c["edge"] if c["id"] in ("#142", "#319", "#487") else NAVY
        ax.text(cx0 + 0.008, cy0 + ch - 0.016, c["id"], ha="left", va="center", fontsize=8.8, fontweight="bold", color=badge_col, zorder=6)
        ax.text(cx0 + cw - 0.008, cy0 + ch - 0.016, c["tag"], ha="right", va="center", fontsize=7.6, fontweight="bold", color=SLATE, zorder=6)

        # Mini K-line chart inside card
        draw_candlesticks(ax, cx0 + 0.008, cy0 + 0.012, cw - 0.016, ch - 0.044, c["ohlc"], wick_lw=1.1, zorder=6)

    # =========================================================================
    # TIGHTLY BOUND 50ETF CRASH + IV SPIKE UNDER #142 (同日捆绑不拆散)
    # =========================================================================
    bx, by, bw, bh = 0.376, 0.610, 0.148, 0.064
    # Clasp / Ribbon connecting #142 (y=0.692) to bound box (y=0.674)
    for rx in [0.422, 0.478]:
        ax.plot([rx, rx], [0.672, 0.694], color=GOLD, lw=3.8, zorder=7)
        ax.plot([rx, rx], [0.672, 0.694], color=UP_RED, lw=1.3, zorder=7.2)

    draw_rounded_card(ax, bx, by, bw, bh, face="#fffdf5", edge=GOLD, lw=1.8, shadow=False, radius=0.008, zorder=6)
    # Left half: 50ETF green crash K-line
    ax.text(bx + 0.006, by + bh - 0.011, "50ETF", ha="left", va="center", fontsize=7.2, fontweight="bold", color=DOWN_GREEN, zorder=7)
    draw_candlesticks(
        ax,
        bx + 0.006,
        by + 0.006,
        0.056,
        0.036,
        [(0.88, 0.92, 0.62, 0.66), (0.66, 0.70, 0.38, 0.42), (0.42, 0.46, 0.14, 0.18)],
        wick_lw=1.0,
        zorder=7,
    )
    # Divider
    ax.plot([bx + 0.068, bx + 0.068], [by + 0.008, by + bh - 0.008], color="#e5e7e9", lw=1.0, zorder=7)
    # Right half: Red IV spike gauge
    ax.text(bx + 0.074, by + bh - 0.012, "Δln IV", ha="left", va="center", fontsize=7.2, fontweight="bold", color=UP_RED, zorder=7)
    ax.text(bx + bw - 0.006, by + bh - 0.012, "+0.25", ha="right", va="center", fontsize=7.6, fontweight="bold", color=UP_RED, zorder=7)
    # Gauge bar
    ax.add_patch(patches.Rectangle((bx + 0.074, by + 0.012), 0.066, 0.016, facecolor="#f2f3f4", edgecolor="#d5d8dc", lw=0.7, zorder=7))
    ax.add_patch(patches.Rectangle((bx + 0.074, by + 0.012), 0.054, 0.016, facecolor=UP_RED, edgecolor="none", zorder=7.2))
    # Clasp pill label
    ax.text(
        bx + bw + 0.006,
        by + bh * 0.50,
        "同日捆绑\n不拆散",
        ha="left",
        va="center",
        fontsize=7.4,
        fontweight="bold",
        color=AMBER,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": "#fef5e7", "edgecolor": GOLD, "lw": 1.1},
        zorder=8,
    )

    # =========================================================================
    # MIDDLE ROW: EXTRACTION ARCS -> 300-SLOT RACK
    # =========================================================================
    draw_rounded_card(
        ax, 0.025, 0.372, 0.950, 0.165, face="#f8fafc", edge=NAVY, lw=1.4, shadow=False, radius=0.014, zorder=1
    )
    ax.text(
        0.040,
        0.537,
        " 300 个情景槽  (s = 1, 2, 3, …, 299, 300) ",
        ha="left",
        va="center",
        fontsize=9.4,
        fontweight="bold",
        color=NAVY,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": "white", "edgecolor": NAVY, "lw": 1.1},
        zorder=8,
    )

    # Slot cards inside 300-rack
    slots = [
        {"x": 0.055, "w": 0.115, "s": "s = 1", "src": "#142", "ohlc": k_crash_142, "edge": UP_RED, "face": "#fff9f0", "lw": 2.2},
        {"x": 0.215, "w": 0.115, "s": "s = 2", "src": "#319", "ohlc": k_v_rebound, "edge": BLUE, "face": "#f4f9fd", "lw": 1.6},
        {"x": 0.375, "w": 0.115, "s": "s = 3", "src": "#487", "ohlc": k_spike_pullback, "edge": DOWN_GREEN, "face": "#f2fbf9", "lw": 1.6},
        {"x": 0.610, "w": 0.115, "s": "s = 299", "src": "#142", "ohlc": k_crash_142, "edge": UP_RED, "face": "#fff9f0", "lw": 2.2},
        {"x": 0.785, "w": 0.115, "s": "s = 300", "src": "#1", "ohlc": k_gentle_up, "edge": "#7f8c8d", "face": "white", "lw": 1.3},
    ]
    ax.text(0.550, 0.450, "···", ha="center", va="center", fontsize=17, fontweight="bold", color=SLATE, zorder=5)

    for sl in slots:
        sx0, sw = sl["x"], sl["w"]
        sy0, sh = 0.386, 0.124
        if sl["src"] == "#142":
            ax.add_patch(
                patches.FancyBboxPatch(
                    (sx0 - 0.0035, sy0 - 0.0035),
                    sw + 0.007,
                    sh + 0.007,
                    boxstyle="round,pad=0.0,rounding_size=0.012",
                    facecolor="none",
                    edgecolor=GOLD,
                    linewidth=2.4,
                    zorder=2.8,
                )
            )
        draw_rounded_card(ax, sx0, sy0, sw, sh, face=sl["face"], edge=sl["edge"], lw=sl["lw"], zorder=4)
        ax.text(sx0 + 0.008, sy0 + sh - 0.015, sl["s"], ha="left", va="center", fontsize=8.8, fontweight="bold", color=NAVY, zorder=6)
        ax.text(
            sx0 + sw - 0.008,
            sy0 + sh - 0.015,
            f"← {sl['src']}",
            ha="right",
            va="center",
            fontsize=8.0,
            fontweight="bold",
            color=sl["edge"] if sl["src"] != "#1" else SLATE,
            zorder=6,
        )
        draw_candlesticks(ax, sx0 + 0.010, sy0 + 0.009, sw - 0.020, sh - 0.038, sl["ohlc"], wick_lw=1.0, zorder=6)

    # Secondary extraction arcs (subtle)
    draw_curved_arrow(ax, (0.606, 0.696), (0.273, 0.515), color=BLUE, lw=1.4, rad=-0.16, ls="--", alpha=0.65, zorder=3.5)
    draw_curved_arrow(ax, (0.756, 0.696), (0.433, 0.515), color=DOWN_GREEN, lw=1.4, rad=-0.14, ls="--", alpha=0.65, zorder=3.5)
    draw_curved_arrow(ax, (0.082, 0.696), (0.842, 0.515), color=SLATE, lw=1.2, rad=-0.14, ls=":", alpha=0.55, zorder=3.2)

    # PRIMARY DOUBLE-DRAW ARCS FROM #142 INTO BOTH s=1 AND s=299
    draw_curved_arrow(ax, (0.415, 0.616), (0.115, 0.516), color=UP_RED, lw=2.8, rad=0.14, alpha=0.95, zorder=7)
    draw_curved_arrow(ax, (0.485, 0.616), (0.668, 0.516), color=UP_RED, lw=2.8, rad=-0.18, alpha=0.95, zorder=7)

    ax.text(
        0.555,
        0.576,
        "有放回随机抽签 (#142 同时抽中 s=1 与 s=299)",
        ha="center",
        va="center",
        fontsize=8.6,
        fontweight="bold",
        color=UP_RED,
        bbox={"boxstyle": "round,pad=0.26", "facecolor": "#fdedec", "edgecolor": UP_RED, "lw": 1.2},
        zorder=9,
    )

    # =========================================================================
    # BOTTOM ZOOM STRIP: s=1 NORMALIZED -> MAGNIFYING GLASS -> 2x STRETCH + 10D CHAIN
    # =========================================================================
    # Zoom cone from s=1 card (0.055..0.170, y=0.386) down to bottom strip (0.025..0.975, y=0.340)
    cone = MplPath([(0.055, 0.386), (0.170, 0.386), (0.265, 0.340), (0.025, 0.340), (0.055, 0.386)])
    ax.add_patch(patches.PathPatch(cone, facecolor="#fef5e7", edgecolor="none", alpha=0.55, zorder=1))
    ax.plot([0.055, 0.025], [0.386, 0.340], color=GOLD, lw=1.5, ls="--", zorder=3)
    ax.plot([0.170, 0.265], [0.386, 0.340], color=GOLD, lw=1.5, ls="--", zorder=3)

    draw_rounded_card(
        ax, 0.025, 0.025, 0.950, 0.315, face="#fffdf9", edge=AMBER, lw=1.6, shadow=True, radius=0.014, zorder=2
    )
    ax.text(
        0.040,
        0.340,
        " 放大 s = 1 (#142)：归一化小 K 线  →  乘今日预测尺度放大  →  两期 10 日路径串联 ",
        ha="left",
        va="center",
        fontsize=9.4,
        fontweight="bold",
        color=AMBER,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": "white", "edgecolor": AMBER, "lw": 1.1},
        zorder=8,
    )

    # 1. Left: Short Normalized 5-Day K-lines (z = -1.5σ)
    lx, ly, lw_box, lh_box = 0.048, 0.055, 0.195, 0.245
    draw_rounded_card(ax, lx, ly, lw_box, lh_box, face="white", edge="#bdc3c7", lw=1.2, shadow=False, radius=0.010, zorder=3)
    ax.text(lx + lw_box / 2, ly + lh_box - 0.020, "归一化残差  [t+1..t+5]", ha="center", va="center", fontsize=8.8, fontweight="bold", color=NAVY, zorder=6)
    ax.text(lx + lw_box / 2, ly + lh_box - 0.046, "z = -1.5σ  (小幅度)", ha="center", va="center", fontsize=8.2, fontweight="bold", color=DOWN_GREEN, zorder=6)

    # Reference baseline & short height (exact half of the stretched height!)
    short_h = 0.088
    short_y0 = ly + 0.055
    ax.axhline(short_y0 + short_h, xmin=lx + 0.02, xmax=lx + lw_box - 0.02, color="#d5d8dc", lw=0.9, ls=":", zorder=4)
    ax.axhline(short_y0, xmin=lx + 0.02, xmax=lx + lw_box - 0.02, color="#d5d8dc", lw=0.9, ls=":", zorder=4)
    draw_candlesticks(ax, lx + 0.025, short_y0, lw_box - 0.050, short_h, k_crash_142, wick_lw=1.4, zorder=6)
    # Height bracket for 1x
    ax.annotate("", xy=(lx + lw_box - 0.016, short_y0 + short_h), xytext=(lx + lw_box - 0.016, short_y0),
                arrowprops={"arrowstyle": "<->", "color": SLATE, "lw": 1.2}, zorder=7)
    ax.text(lx + lw_box - 0.012, short_y0 + short_h / 2, "1×", ha="left", va="center", fontsize=7.6, fontweight="bold", color=SLATE, zorder=7)

    # Arrow into magnifying glass
    ax.annotate("", xy=(0.285, 0.185), xytext=(0.246, 0.185), arrowprops={"arrowstyle": "-|>,head_width=0.35,head_length=0.5", "color": NAVY, "lw": 2.2}, zorder=7)

    # 2. Middle: Magnifying Glass (× Chronos 4.0%)
    draw_magnifying_glass(ax, 0.342, 0.195, 0.072, aspect=2.135)

    # Subtle magnification rays from lens to stretched K-lines
    ax.plot([0.378, 0.435], [0.232, 0.258], color="#85c1e9", lw=1.4, ls="--", zorder=3)
    ax.plot([0.378, 0.435], [0.158, 0.072], color="#85c1e9", lw=1.4, ls="--", zorder=3)
    ax.annotate("", xy=(0.432, 0.185), xytext=(0.382, 0.185), arrowprops={"arrowstyle": "-|>,head_width=0.35,head_length=0.5", "color": UP_RED, "lw": 2.4}, zorder=7)

    # 3. Right-Center & Far-Right: Continuous 10-Day K-line Path [t+1..t+5] + [t+6..t+10]
    px, py, pw, ph = 0.438, 0.045, 0.515, 0.268
    draw_rounded_card(ax, px, py, pw, ph, face="white", edge=NAVY, lw=1.3, shadow=False, radius=0.010, zorder=3)

    # Panel divider between Period 1 [t+1..t+5] and Period 2 [t+6..t+10]
    split_x = px + 0.255
    ax.plot([split_x, split_x], [py + 0.015, py + ph - 0.032], color="#aeb6bf", lw=1.2, ls="--", zorder=4)

    ax.text(px + 0.128, py + ph - 0.020, "第 1 期 [t+1..t+5]  (2× 放大至 -6.0%)", ha="center", va="center", fontsize=8.8, fontweight="bold", color=UP_RED, zorder=6)
    ax.text(split_x + 0.128, py + ph - 0.020, "第 2 期 [t+6..t+10]  (接续第 2 签 s'=319)", ha="center", va="center", fontsize=8.8, fontweight="bold", color=BLUE, zorder=6)

    # Continuous price level across both 5-day blocks:
    # Period 1 drops from 0.90 down to 0.12 (physical height = 2 * short_h = 0.176!)
    tall_h = short_h * 2.0  # exact 2x physical stretch!
    tall_y0 = py + 0.036
    draw_candlesticks(ax, px + 0.052, tall_y0, 0.192, tall_h, k_crash_142, y_min=0.0, y_max=1.0, wick_lw=1.6, zorder=6)

    # 2x stretch bracket on left of Period 1
    ax.annotate("", xy=(px + 0.042, tall_y0 + tall_h), xytext=(px + 0.042, tall_y0),
                arrowprops={"arrowstyle": "<->", "color": UP_RED, "lw": 1.6}, zorder=7)
    ax.text(px + 0.021, tall_y0 + tall_h / 2, "2×\n-6.0%", ha="center", va="center", fontsize=7.8, fontweight="bold", color=UP_RED, zorder=7)

    # Period 2 snaps right onto S_{t+5} (close of day 5 = 0.12) and rebounds!
    # Shift k_v_rebound so its first open starts at 0.12!
    k_period2_cont = [
        (0.12, 0.16, 0.04, 0.07),
        (0.07, 0.18, 0.05, 0.16),
        (0.16, 0.34, 0.14, 0.31),
        (0.31, 0.52, 0.28, 0.48),
        (0.48, 0.68, 0.44, 0.63),
    ]
    draw_candlesticks(ax, split_x + 0.015, tall_y0, 0.205, tall_h, k_period2_cont, y_min=0.0, y_max=1.0, wick_lw=1.6, zorder=6)

    # Key price anchor dots: S_t, S_{t+5} (snap joint), S_{t+10}
    def map_tall_y(val: float) -> float:
        return tall_y0 + val * tall_h

    s_t_pt = (px + 0.052 + 0.192 / 10, map_tall_y(0.90))
    s_t5_pt = (split_x, map_tall_y(0.12))
    s_t10_pt = (split_x + 0.015 + 0.205 * 0.9, map_tall_y(0.63))

    # Snap connector line at S_{t+5}
    ax.plot([px + 0.220, split_x + 0.035], [s_t5_pt[1], s_t5_pt[1]], color=AMBER, lw=2.0, ls="-", zorder=6.5)
    ax.scatter([s_t_pt[0], s_t10_pt[0]], [s_t_pt[1], s_t10_pt[1]], s=36, color=NAVY, zorder=8)
    ax.scatter([s_t5_pt[0]], [s_t5_pt[1]], s=64, color=GOLD, edgecolor=UP_RED, lw=1.6, zorder=9)

    ax.text(s_t_pt[0] + 0.012, s_t_pt[1] + 0.012, r"$S_t$", ha="left", va="bottom", fontsize=9.2, fontweight="bold", color=NAVY, zorder=9)
    ax.text(
        s_t5_pt[0],
        s_t5_pt[1] - 0.016,
        r"$S_{t+5}$ 首尾相接",
        ha="center",
        va="top",
        fontsize=8.0,
        fontweight="bold",
        color=AMBER,
        bbox={"boxstyle": "round,pad=0.16", "facecolor": "#fef5e7", "edgecolor": GOLD, "lw": 1.0},
        zorder=9,
    )
    ax.text(s_t10_pt[0] + 0.008, s_t10_pt[1] + 0.012, r"$S_{t+10}$", ha="left", va="bottom", fontsize=9.2, fontweight="bold", color=NAVY, zorder=9)

    # Bottom summary pill inside 10-day box
    ax.text(
        px + pw - 0.014,
        py + 0.022,
        r"10 日连续路径: $S_t \rightarrow S_{t+5} \rightarrow S_{t+10}$",
        ha="right",
        va="center",
        fontsize=8.4,
        fontweight="bold",
        color=NAVY,
        bbox={"boxstyle": "round,pad=0.20", "facecolor": "#eaf2f8", "edgecolor": "#aed6f1", "lw": 1.0},
        zorder=8,
    )

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT_PATH, dpi=300, facecolor="white")
    plt.close(fig)
    return OUT_PATH


if __name__ == "__main__":
    out = build_figure()
    print(f"Saved: {out}")
