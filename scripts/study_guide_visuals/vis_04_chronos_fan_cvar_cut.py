"""Visual 04: Chronos-2 252-day attention -> 9-quantile fan -> 300-point CVaR95 cut."""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib import patches
from matplotlib.collections import LineCollection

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
OUT_PATH = ROOT / "docs" / "figures" / "sg_vis_04_chronos_fan_cvar_cut.png"

# Palette (A-share convention: Red = Up/Crisis Surge/Tail Loss, Green = Down/Normal)
NAVY = "#1f4e79"
SLATE = "#4a5568"
MUTED = "#94a3b8"
CRIMSON = "#c0392b"
RED_BRIGHT = "#e74c3c"
ORANGE = "#e67e22"
GOLD = "#f39c12"
GREEN_COOL = "#16a085"
GREEN_SOFT = "#a3d9c9"
GREY_BAR = "#cbd5e1"
GRID_COLOR = "#e2e8f0"


def _build_vol_history() -> tuple[np.ndarray, np.ndarray]:
    """Generate a realistic 252-day volatility curve with 2 past spikes + rising tail."""
    days = np.arange(-251, 1)  # 252 points: -251 .. 0
    rng = np.random.default_rng(42)

    base = 17.0 + 1.2 * np.sin(np.linspace(0, 3.2 * np.pi, 252))
    noise = rng.normal(0.0, 0.55, size=252)
    # Smooth noise slightly
    noise = np.convolve(noise, [0.25, 0.5, 0.25], mode="same")

    # Two past crisis spikes + rising tail at day t=0
    spike1 = 24.5 * np.exp(-0.5 * ((days + 196) / 7.5) ** 2)
    spike2 = 20.5 * np.exp(-0.5 * ((days + 92) / 8.5) ** 2)
    tail_rise = 13.5 * np.exp(-0.5 * ((days - 2) / 11.0) ** 2)

    vol = base + noise + spike1 + spike2 + tail_rise
    return days, vol


def _draw_left_panel(ax: plt.Axes) -> None:
    """Left Panel: 252-day volatility curve, attention arcs, 9-quantile fan, t+5 median."""
    days, vol = _build_vol_history()

    # Map 252 history days [-251, 0] -> [-10.0, 0.0], and 5 future steps -> [1.15 .. 5.75]
    x_hist = np.linspace(-10.0, 0.0, len(days))
    x_fut = np.linspace(1.15, 5.75, 5)

    # Colored line segments for history: calm in slate/navy, spikes/rising tail in crimson
    points = np.array([x_hist, vol]).T.reshape(-1, 1, 2)
    segments = np.concatenate([points[:-1], points[1:]], axis=1)
    seg_vals = 0.5 * (vol[:-1] + vol[1:])
    seg_colors = [
        RED_BRIGHT if v >= 26.5 else ("#d97706" if v >= 22.5 else NAVY)
        for v in seg_vals
    ]
    lc = LineCollection(segments, colors=seg_colors, linewidths=2.0, zorder=4)
    ax.add_collection(lc)
    ax.fill_between(x_hist, 10.0, vol, color="#dbeafe", alpha=0.28, zorder=1)

    # Locate the 2 past crisis peaks and 2 calm reference points
    idx_p1 = int(np.argmax(vol[:90]))
    idx_p2 = int(np.argmax(vol[90:200])) + 90
    idx_calm1 = 108
    idx_calm2 = 205
    x0, y0 = x_hist[-1], vol[-1]

    # Faint thin attention lines to calm periods (arching gently)
    for idx_c, rad in [(idx_calm1, 0.24), (idx_calm2, 0.28)]:
        arc = patches.FancyArrowPatch(
            (x0, y0),
            (x_hist[idx_c], vol[idx_c]),
            connectionstyle=f"arc3,rad={rad}",
            arrowstyle="-",
            linewidth=0.85,
            color=MUTED,
            alpha=0.35,
            zorder=2,
        )
        ax.add_patch(arc)

    # Thick translucent orange/red attention arcs arching ABOVE to the 2 past crisis peaks
    for idx_p, rad, lw in [(idx_p1, 0.36, 2.5), (idx_p2, 0.42, 2.9)]:
        arc = patches.FancyArrowPatch(
            (x0, y0),
            (x_hist[idx_p], vol[idx_p]),
            connectionstyle=f"arc3,rad={rad}",
            arrowstyle="-|>",
            mutation_scale=12,
            linewidth=lw,
            color=RED_BRIGHT,
            alpha=0.62,
            zorder=5,
        )
        ax.add_patch(arc)
        ax.scatter(
            [x_hist[idx_p]],
            [vol[idx_p]],
            s=42,
            color=CRIMSON,
            edgecolor="white",
            linewidth=1.0,
            zorder=6,
        )

    ax.text(
        -4.3,
        47.5,
        "自注意力聚焦历史危机峰值",
        ha="center",
        va="center",
        fontsize=8.8,
        fontweight="bold",
        color=CRIMSON,
        bbox={"boxstyle": "round,pad=0.28", "facecolor": "#fef2f2", "edgecolor": "#fca5a5", "lw": 0.9},
        zorder=8,
    )

    # Vertical "今天 t" wall
    ax.axvline(0.0, color=NAVY, linestyle="--", linewidth=1.6, alpha=0.85, zorder=3)
    ax.text(
        0.0,
        54.5,
        "今天 t",
        ha="center",
        va="bottom",
        fontsize=9.5,
        fontweight="bold",
        color=NAVY,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": "#eff6ff", "edgecolor": NAVY, "lw": 1.0},
        zorder=9,
    )
    ax.scatter([x0], [y0], s=48, color=CRIMSON, edgecolor="white", linewidth=1.1, zorder=7)

    # Future 5 steps x 9 quantiles fan
    # Median drifts gently upward then stabilizes; spread widens with sqrt(h)
    steps = np.arange(1, 6)
    medians = y0 + np.array([0.8, 1.5, 2.0, 2.3, 2.5])
    z_q = np.array([-1.55, -1.12, -0.76, -0.38, 0.0, 0.42, 0.88, 1.38, 1.95])
    spread = 2.1 * np.sqrt(steps)
    q_matrix = medians[:, None] + spread[:, None] * z_q[None, :]  # (5, 9)

    # Shaded fan bands connecting t to t+1..t+5
    x_fan = np.concatenate([[0.0], x_fut])
    band_alphas = [0.10, 0.14, 0.18, 0.22]
    band_colors = ["#fca5a5", "#f87171", "#fb923c", "#f59e0b"]
    for b in range(4):
        low = np.concatenate([[y0], q_matrix[:, b]])
        high = np.concatenate([[y0], q_matrix[:, 8 - b]])
        ax.fill_between(
            x_fan,
            low,
            high,
            color=band_colors[b],
            alpha=band_alphas[b],
            linewidth=0,
            zorder=2,
        )

    # Median trajectory line
    ax.plot(
        x_fan,
        np.concatenate([[y0], medians]),
        color=NAVY,
        linewidth=1.8,
        linestyle="-",
        zorder=5,
    )

    # Plot 9 crisp quantile dots at each column t+1 .. t+5
    dot_colors = [
        "#64748b",
        "#64748b",
        "#475569",
        "#334155",
        NAVY,
        "#d97706",
        "#ea580c",
        "#dc2626",
        CRIMSON,
    ]
    for i, x_col in enumerate(x_fut):
        ax.plot(
            [x_col, x_col],
            [q_matrix[i, 0], q_matrix[i, -1]],
            color=MUTED,
            linewidth=0.7,
            alpha=0.45,
            zorder=3,
        )
        for q_idx in range(9):
            is_target = i == 4 and q_idx == 4
            ax.scatter(
                [x_col],
                [q_matrix[i, q_idx]],
                s=64 if is_target else 28,
                color=GOLD if is_target else dot_colors[q_idx],
                edgecolor="white",
                linewidth=1.0 if is_target else 0.6,
                zorder=9 if is_target else 6,
            )

    # Bold gold target ring isolating Step t+5, middle dot q_0.5
    tx, ty = x_fut[4], q_matrix[4, 4]
    ax.scatter(
        [tx],
        [ty],
        s=260,
        facecolors="none",
        edgecolors=GOLD,
        linewidth=2.6,
        zorder=10,
    )
    ax.scatter(
        [tx],
        [ty],
        s=430,
        facecolors="none",
        edgecolors="#fde68a",
        linewidth=2.2,
        alpha=0.9,
        zorder=8,
    )
    ax.annotate(
        "仅取第 5 步中位数\n(t+5, $q_{0.5}$)",
        xy=(tx - 0.06, ty - 1.55),
        xytext=(3.2, 16.5),
        ha="center",
        va="center",
        fontsize=8.8,
        fontweight="bold",
        color="#92400e",
        bbox={"boxstyle": "round,pad=0.32", "facecolor": "#fffbeb", "edgecolor": GOLD, "lw": 1.4},
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.8, "connectionstyle": "arc3,rad=0.22"},
        zorder=11,
    )

    # Crisp quantile labels on right of t+5
    ax.text(x_fut[-1] + 0.42, q_matrix[-1, 8], "$q_{0.9}$", va="center", ha="left", fontsize=8.5, color=CRIMSON, fontweight="bold")
    ax.text(x_fut[-1] + 0.42, q_matrix[-1, 4], "$q_{0.5}$", va="center", ha="left", fontsize=8.8, color="#92400e", fontweight="bold")
    ax.text(x_fut[-1] + 0.42, q_matrix[-1, 0], "$q_{0.1}$", va="center", ha="left", fontsize=8.5, color=SLATE, fontweight="bold")

    # Axes styling
    ax.set_xlim(-10.4, 6.95)
    ax.set_ylim(11.5, 57.5)
    tick_pos = [-10.0, -5.0, 0.0, *x_fut]
    tick_lbl = ["t-252", "t-126", "t", "t+1", "t+2", "t+3", "t+4", "t+5"]
    ax.set_xticks(tick_pos)
    ax.set_xticklabels(tick_lbl, fontsize=8.5, color=SLATE)
    ax.set_yticks([15, 25, 35, 45])
    ax.set_yticklabels(["15%", "25%", "35%", "45%"], fontsize=8.5, color=SLATE)
    ax.set_ylabel("年化波动率", fontsize=9.2, color=SLATE, labelpad=4)
    ax.grid(axis="y", color=GRID_COLOR, linewidth=0.7, linestyle=":")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(MUTED)
    ax.spines["bottom"].set_color(MUTED)
    ax.set_title(
        "① Chronos-2：看 252 天曲线 → 9 分位扇形 → 只取第 5 步中位数",
        fontsize=11.0,
        fontweight="bold",
        color=NAVY,
        pad=14,
        loc="left",
    )


def _draw_right_panel(ax_top: plt.Axes, ax_bot: plt.Axes) -> None:
    """Right Panel: Top (S=9 blocks) vs Bottom (S=300 sorted FHS bars) with 5% laser cut."""
    # --- TOP STRIP: S = 9 equal blocks (each 11.11% wide) ---
    n_blocks = 9
    w_block = 100.0 / n_blocks
    x_blocks = np.arange(n_blocks) * w_block
    # Sorted loss profile: tallest crimson crash block on left, tapering to calm/gain on right
    h_blocks = np.array([0.88, 0.58, 0.46, 0.37, 0.30, 0.24, 0.19, 0.15, 0.11])
    c_blocks = [CRIMSON] + [GREY_BAR] * 5 + ["#a7d7c5", "#84ccb4", GREEN_COOL]

    for i in range(n_blocks):
        ax_top.bar(
            x_blocks[i],
            h_blocks[i],
            width=w_block - 0.55,
            align="edge",
            color=c_blocks[i],
            edgecolor="white",
            linewidth=0.9,
            alpha=0.92 if i == 0 else 0.85,
            zorder=3,
        )

    # Bold 11.1% bracket on Block #1 (cleanly above laser cut)
    ax_top.annotate(
        "",
        xy=(0.2, 0.94),
        xytext=(w_block - 0.5, 0.94),
        arrowprops={"arrowstyle": "<->", "color": CRIMSON, "lw": 1.3},
        zorder=6,
    )
    ax_top.text(
        w_block + 1.2,
        0.94,
        "单块宽 11.1%",
        ha="left",
        va="center",
        fontsize=8.2,
        fontweight="bold",
        color=CRIMSON,
    )

    # Crimson 5% laser line
    ax_top.axvline(5.0, color=RED_BRIGHT, linewidth=2.4, linestyle="-", zorder=7)
    ax_top.scatter([5.0], [0.89], s=34, color=RED_BRIGHT, zorder=8)

    # Crisp badge explaining single-point failure
    ax_top.text(
        14.0,
        0.74,
        "S = 9 原生分位点：单点占 11.1% > 5%，尾部退化成 1 个点 ×",
        ha="left",
        va="center",
        fontsize=8.8,
        fontweight="bold",
        color=CRIMSON,
        bbox={"boxstyle": "round,pad=0.35", "facecolor": "#fef2f2", "edgecolor": "#f87171", "lw": 1.1},
        zorder=8,
    )

    ax_top.set_xlim(0.0, 100.0)
    ax_top.set_ylim(0.0, 1.20)
    ax_top.set_xticks([0, 5, 11.1, 25, 50, 75, 100])
    ax_top.set_xticklabels(["0%", "5%", "11.1%", "25%", "50%", "75%", "100%"], fontsize=7.8, color=SLATE)
    ax_top.set_yticks([])
    ax_top.spines["top"].set_visible(False)
    ax_top.spines["right"].set_visible(False)
    ax_top.spines["left"].set_visible(False)
    ax_top.spines["bottom"].set_color(MUTED)
    ax_top.set_title(
        "② 为什么 9 个点切不出 95% CVaR，必须扩到 300 个点？",
        fontsize=11.0,
        fontweight="bold",
        color=NAVY,
        pad=14,
        loc="left",
    )

    # --- BOTTOM STRIP: S = 300 sorted vertical loss bars ---
    n_bars = 300
    w_bar = 100.0 / n_bars
    x_bars = np.arange(n_bars) * w_bar
    p = (np.arange(n_bars) + 0.5) / n_bars  # percentile 0..1

    # Realistic sorted left-tail loss curve (heavy left tail -> moderate -> small/gain)
    h_bars = 0.88 * np.exp(-p * 6.5) + 0.16 * (1.0 - p) + 0.04
    h_bars[:15] += np.linspace(0.14, 0.02, 15)

    bar_colors = []
    for i in range(n_bars):
        if i < 15:
            bar_colors.append(CRIMSON if i < 7 else RED_BRIGHT)
        elif i < 90:
            bar_colors.append("#94a3b8")
        elif i < 200:
            bar_colors.append("#cbd5e1")
        else:
            bar_colors.append(GREEN_SOFT if i < 255 else GREEN_COOL)

    ax_bot.bar(
        x_bars,
        h_bars,
        width=w_bar * 0.92,
        align="edge",
        color=bar_colors,
        linewidth=0,
        zorder=3,
    )

    # Same 5% crimson laser line cleanly slicing 15 bars
    ax_bot.axvline(5.0, color=RED_BRIGHT, linewidth=2.4, linestyle="-", zorder=7)
    ax_bot.axvspan(0.0, 5.0, color="#fee2e2", alpha=0.35, zorder=1)

    # Neat bracket over [0%, 5%] showing average = CVaR_95 (label cleanly to the right of laser line)
    bracket_y = 1.03
    ax_bot.plot([0.2, 0.2, 4.9, 4.9], [0.98, bracket_y, bracket_y, 0.98], color=CRIMSON, lw=1.4, zorder=8)
    ax_bot.text(
        6.5,
        1.03,
        "左侧 15 条均值 = $\\mathrm{CVaR}_{95}$",
        ha="left",
        va="center",
        fontsize=8.5,
        fontweight="bold",
        color=CRIMSON,
    )

    ax_bot.text(
        14.0,
        0.74,
        "S = 300 配对历史情景：最差 5% = 15 个真实危机样本 $\\checkmark$",
        ha="left",
        va="center",
        fontsize=8.8,
        fontweight="bold",
        color="#065f46",
        bbox={"boxstyle": "round,pad=0.35", "facecolor": "#ecfdf5", "edgecolor": GREEN_COOL, "lw": 1.1},
        zorder=8,
    )

    ax_bot.set_xlim(0.0, 100.0)
    ax_bot.set_ylim(0.0, 1.22)
    ax_bot.set_xticks([0, 5, 25, 50, 75, 100])
    ax_bot.set_xticklabels(["0%", "5%\n(CVaR 切线)", "25%", "50%", "75%", "100%"], fontsize=8.0, color=SLATE)
    ax_bot.set_xlabel("排序后情景分位（最差亏损 ← 0% ~ 100% → 正常/收益）", fontsize=8.8, color=SLATE, labelpad=5)
    ax_bot.set_yticks([])
    ax_bot.spines["top"].set_visible(False)
    ax_bot.spines["right"].set_visible(False)
    ax_bot.spines["left"].set_visible(False)
    ax_bot.spines["bottom"].set_color(MUTED)


def main() -> None:
    fig = plt.figure(figsize=(15.5, 5.8), facecolor="white")

    # Explicit non-overlapping layout: Left panel (50%), Right panel (41% stacked top/bottom)
    ax_left = fig.add_axes([0.048, 0.13, 0.465, 0.76])
    ax_right_top = fig.add_axes([0.565, 0.545, 0.405, 0.345])
    ax_right_bot = fig.add_axes([0.565, 0.13, 0.405, 0.345])

    _draw_left_panel(ax_left)
    _draw_right_panel(ax_right_top, ax_right_bot)

    # Subtle vertical divider between Left and Right panels
    divider = patches.ConnectionPatch(
        xyA=(0.535, 0.08),
        xyB=(0.535, 0.92),
        coordsA="figure fraction",
        coordsB="figure fraction",
        color=GRID_COLOR,
        linewidth=1.5,
        linestyle="-",
    )
    fig.add_artist(divider)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT_PATH, dpi=300, facecolor="white")
    plt.close(fig)
    print(f"Saved {OUT_PATH}")


if __name__ == "__main__":
    main()
