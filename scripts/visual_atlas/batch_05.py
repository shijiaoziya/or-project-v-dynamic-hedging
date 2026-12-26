"""Batch 05 (atlas_044 - atlas_053): Ch 2.2 Volatility & Forecast Visual Atlas.

Generates 10 crisp single-concept 1x1 PNG figures into `docs/figures/`:
    - atlas_044_rv5_kline_anatomy.png
    - atlas_045_log_rv_domain_map.png
    - atlas_046_step5_calendar_alignment.png
    - atlas_047_median_vs_mean_outlier.png
    - atlas_048_jensen_inequality_gap.png
    - atlas_049_truncation_clamp_rails.png
    - atlas_050_three_engines_radar.png
    - atlas_051_chronos_attention_to_fan.png
    - atlas_052_lora_low_rank_matrices.png
    - atlas_053_11_covariates_dashboard.png
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

import numpy as np
from matplotlib import gridspec
from matplotlib.patches import Arc, Circle, FancyArrowPatch, FancyBboxPatch, Rectangle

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
    PURPLE,
    ROOT_DIR,
    TEXT,
    TEXT_3B1B,
    UP,
    add_minimal_title,
    load_market_panel,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
)


@lru_cache(maxsize=1)
def _load_real_bundle() -> dict:
    """Load `scripts/html_atlas/real_data_bundle.json`."""
    bundle_path = ROOT_DIR / "scripts" / "html_atlas" / "real_data_bundle.json"
    with open(bundle_path, "r", encoding="utf-8") as f:
        return json.load(f)


def _draw_padlock(ax, cx: float, cy: float, scale: float = 1.0, color: str = GOLD) -> None:
    """Draw a crisp vector padlock icon without relying on emoji glyphs."""
    w, h = 0.55 * scale, 0.42 * scale
    body = FancyBboxPatch(
        (cx - 0.5 * w, cy - 0.5 * h),
        w,
        h,
        boxstyle="round,pad=0.04,rounding_size=0.06",
        facecolor=color,
        edgecolor=BG_3B1B,
        linewidth=1.4,
        zorder=6,
    )
    ax.add_patch(body)
    shackle = Arc(
        (cx, cy + 0.45 * h),
        width=0.62 * w,
        height=0.72 * h,
        angle=0,
        theta1=0,
        theta2=180,
        color=color,
        linewidth=2.6,
        zorder=5,
    )
    ax.add_patch(shackle)
    keyhole = Circle((cx, cy - 0.03 * h), 0.07 * scale, facecolor=BG_3B1B, zorder=7)
    ax.add_patch(keyhole)


def build_044_rv5_kline_anatomy() -> Path:
    """atlas_044: Real 510880 5-day Close-to-Close RV_5 anatomy with overnight gaps."""
    rv5_ex = _load_real_bundle()["rv5_real_example"]
    c0 = float(rv5_ex["C_0"])
    d0_lbl = rv5_ex["date_0"][5:]
    dates = [d[5:] for d in rv5_ex["dates"]]
    opens = np.array(rv5_ex["opens"], dtype=np.float64)
    highs = np.array(rv5_ex["highs"], dtype=np.float64)
    lows = np.array(rv5_ex["lows"], dtype=np.float64)
    closes = np.array(rv5_ex["closes"], dtype=np.float64)
    r_pct = np.array(rv5_ex["r_i_pct"], dtype=np.float64)
    r_sq = np.array(rv5_ex["r_i2"], dtype=np.float64)
    sum_r2 = float(rv5_ex["sum_r2"])
    rv5_pct = float(rv5_ex["rv5_pct"])
    rv_ann_pct = float(rv5_ex["rv_ann_pct"])

    fig = setup_tv_canvas(figsize=(14.5, 6.8))[0]
    fig.clf()
    fig.set_facecolor(BG)
    add_minimal_title(
        fig,
        "已实现波动率 RV_5 逐日解剖（510880 真实5日切片：2022-04-22 至 04-29）",
        "核心铁律：涨跌幅 r_i = ln(C_i / C_{i-1}) 为【今收对比昨收】（含隔夜跳空），绝非今收对比今开",
        dark=True,
    )

    gs = gridspec.GridSpec(1, 3, figure=fig, width_ratios=[1.55, 0.85, 0.65], wspace=0.16)
    fig.subplots_adjust(top=0.82, bottom=0.10, left=0.05, right=0.97)

    # Panel 1: Real OHLC Candles + C_{i-1} dashed lines + C_{i-1}->C_i return arrows
    ax1 = fig.add_subplot(gs[0, 0])
    ax1.set_facecolor(PANEL)
    prev_closes = np.concatenate(([c0], closes[:-1]))

    # Day 0 close anchor
    ax1.scatter([0.0], [c0], s=70, color=GOLD, zorder=6)
    ax1.text(0.0, c0 + 0.012, f"昨收 C0\n{c0:.4f}", ha="center", va="bottom", fontsize=8.0, fontweight="bold", color=GOLD)

    for i in range(5):
        x = float(i + 1)
        o, h, l, c = opens[i], highs[i], lows[i], closes[i]
        c_prev = prev_closes[i]
        r_val = r_pct[i]

        # Candle color follows TradingView convention (Red if Close >= Open else Green)
        candle_col = UP if c >= o else DOWN
        ax1.plot([x, x], [l, h], color=candle_col, lw=1.4, zorder=3)
        body_lo = min(o, c)
        body_h = max(abs(c - o), 0.0025)
        ax1.add_patch(
            Rectangle((x - 0.17, body_lo), 0.34, body_h, facecolor=candle_col, edgecolor=candle_col, zorder=4)
        )

        # Horizontal dashed previous-close reference line
        ax1.plot([x - 0.72, x + 0.34], [c_prev, c_prev], color=GOLD, lw=1.1, ls="--", alpha=0.85, zorder=2)

        # Vertical Close-to-Close arrow (C_{i-1} -> C_i)
        ret_col = UP if r_val >= 0 else DOWN
        ax1.annotate(
            "",
            xy=(x + 0.28, c),
            xytext=(x + 0.28, c_prev),
            arrowprops={"arrowstyle": "-|>", "mutation_scale": 11, "color": ret_col, "lw": 2.0},
            zorder=6,
        )
        y_lbl = max(h, c_prev) + 0.014 if r_val >= 0 else min(l, c) - 0.022
        ax1.text(
            x + 0.06,
            y_lbl,
            f"r{i+1}={r_val:+.2f}%",
            ha="center",
            va="center",
            fontsize=8.2,
            fontweight="bold",
            color=ret_col,
            bbox={"boxstyle": "round,pad=0.14", "facecolor": BG, "edgecolor": ret_col, "lw": 0.8},
            zorder=7,
        )

    # Highlight Day 1 overnight gap explicitly
    ax1.annotate(
        "隔夜跳空缺口\n(O1≠C0)",
        xy=(0.82, 0.5 * (c0 + opens[0])),
        xytext=(0.05, 2.78),
        fontsize=7.6,
        fontweight="bold",
        color=BLUE,
        arrowprops={"arrowstyle": "->", "mutation_scale": 10, "color": BLUE, "lw": 1.3},
        bbox={"boxstyle": "round,pad=0.16", "facecolor": BG, "edgecolor": BLUE, "lw": 0.8},
        zorder=7,
    )

    ax1.set_xlim(-0.55, 5.65)
    y_min = float(min(lows.min(), c0)) - 0.042
    y_max = float(max(highs.max(), c0)) + 0.042
    ax1.set_ylim(y_min, y_max)
    ax1.set_xticks([0, 1, 2, 3, 4, 5])
    ax1.set_xticklabels([d0_lbl] + dates, fontsize=8.5, color=TEXT, fontweight="bold")
    ax1.set_ylabel("510880 全收益净值", fontsize=9.0, color=TEXT)
    ax1.tick_params(axis="y", colors=MUTED, labelsize=8.0)
    ax1.grid(True, color=GRID, ls="--", lw=0.6, alpha=0.6)
    for sp in ("top", "right"):
        ax1.spines[sp].set_visible(False)
    for sp in ("bottom", "left"):
        ax1.spines[sp].set_color(GRID)
    ax1.set_title("1. 真实日K线与跨日收盘箭头 (C_{i-1} → C_i)", loc="left", pad=8, fontsize=10.5, fontweight="bold", color=TEXT)

    # Panel 2: 5 squared blocks r_i^2
    ax2 = fig.add_subplot(gs[0, 1])
    ax2.set_facecolor(PANEL)
    x2 = np.arange(1, 6, dtype=np.float64)
    cols2 = [UP if r >= 0 else DOWN for r in r_pct]
    ax2.bar(x2, r_sq * 1e4, width=0.56, color=cols2, alpha=0.90, edgecolor=BG, lw=0.8, zorder=3)
    for xi, sq_v in zip(x2, r_sq):
        ax2.text(xi, sq_v * 1e4 + 0.6, f"{sq_v:.6f}", ha="center", va="bottom", fontsize=7.2, fontweight="bold", color=TEXT, rotation=0)
    ax2.set_xticks(x2)
    ax2.set_xticklabels(dates, fontsize=8.0, color=TEXT, fontweight="bold")
    ax2.set_ylim(0, float((r_sq * 1e4).max()) * 1.25)
    ax2.set_ylabel(r"$r_i^2\ (\times 10^{-4})$", fontsize=9.0, color=TEXT)
    ax2.tick_params(axis="y", colors=MUTED, labelsize=8.0)
    ax2.grid(True, axis="y", color=GRID, ls="--", lw=0.6, alpha=0.6)
    for sp in ("top", "right"):
        ax2.spines[sp].set_visible(False)
    for sp in ("bottom", "left"):
        ax2.spines[sp].set_color(GRID)
    ax2.text(
        3.0,
        float((r_sq * 1e4).max()) * 1.12,
        f"Σ r_i² = {sum_r2:.8f}",
        ha="center",
        va="center",
        fontsize=9.2,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": BG, "edgecolor": GOLD, "lw": 1.0},
    )
    ax2.set_title("2. 平方能量块 r_i²", loc="left", pad=8, fontsize=10.5, fontweight="bold", color=TEXT)

    # Panel 3: RV_5 and RV_ann exact readout
    ax3 = fig.add_subplot(gs[0, 2])
    ax3.set_facecolor(BG)
    ax3.set_xlim(0.0, 10.0)
    ax3.set_ylim(0.0, 10.0)
    ax3.axis("off")
    ax3.set_title("3. 开方合成波动率", loc="left", pad=8, fontsize=10.5, fontweight="bold", color=TEXT)

    card1 = FancyBboxPatch((0.4, 5.2), 9.2, 3.8, boxstyle="round,pad=0.1,rounding_size=0.35", facecolor=PANEL, edgecolor=GOLD, lw=1.6)
    ax3.add_patch(card1)
    ax3.text(5.0, 8.15, "5日已实现波动率 RV_5", ha="center", va="center", fontsize=9.8, fontweight="bold", color=TEXT)
    ax3.text(5.0, 7.15, "√(Σ r_i²) = √0.00282817", ha="center", va="center", fontsize=8.5, color=MUTED)
    ax3.text(5.0, 5.95, f"{rv5_pct:.4f}%", ha="center", va="center", fontsize=17.0, fontweight="bold", color=GOLD)

    card2 = FancyBboxPatch((0.4, 0.7), 9.2, 3.8, boxstyle="round,pad=0.1,rounding_size=0.35", facecolor=PANEL, edgecolor=BLUE, lw=1.6)
    ax3.add_patch(card2)
    ax3.text(5.0, 3.65, "年化波动率 RV_ann", ha="center", va="center", fontsize=9.8, fontweight="bold", color=TEXT)
    ax3.text(5.0, 2.65, "RV_5 × √(252 / 5)", ha="center", va="center", fontsize=8.5, color=MUTED)
    ax3.text(5.0, 1.45, f"{rv_ann_pct:.2f}%", ha="center", va="center", fontsize=17.0, fontweight="bold", color=BLUE)

    return save_fig(fig, FIG_DIR / "atlas_044_rv5_kline_anatomy.png", dpi=220)


def build_045_log_rv_domain_map() -> Path:
    """atlas_045: ln(RV_5) maps (0, +inf) onto (-inf, +inf), eliminating negative vol."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="对数域双射：消除负波动率",
        subtitle="ln(RV_5) 将正半轴 (0, +∞) 映射到整条实轴 (-∞, +∞)",
    )
    fig.subplots_adjust(top=0.84, bottom=0.08, left=0.04, right=0.96)
    ax.grid(False)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)

    ax.set_xlim(-6.8, 6.8)
    ax.set_ylim(-0.4, 5.2)

    y_top = 3.85
    y_bot = 1.15

    # Top axis: RV_5 in (0, +inf) with forbidden zone <= 0
    ax.add_patch(Rectangle((-6.2, y_top - 0.38), 6.2, 0.76, facecolor=UP, alpha=0.14, edgecolor="none"))
    ax.plot([-6.2, 0.0], [y_top, y_top], color=UP, lw=2.2, ls="--", alpha=0.75)
    ax.text(-3.1, y_top + 0.56, "禁区 (RV_5 ≤ 0)", ha="center", va="center", fontsize=9.5, fontweight="bold", color=UP)

    ax.plot([0.0, 6.2], [y_top, y_top], color=DOWN, lw=3.0)
    ax.scatter([0.0], [y_top], s=75, facecolor=BG_3B1B, edgecolor=UP, lw=2.2, zorder=6)
    ax.text(0.0, y_top - 0.35, "0", ha="center", va="top", fontsize=9.5, color=MUTED_3B1B)
    ax.text(3.6, y_top + 0.56, "正半轴 (0, +∞)", ha="center", va="center", fontsize=10.0, fontweight="bold", color=DOWN)

    # Bottom axis: ln(RV_5) in (-inf, +inf)
    ax.plot([-6.2, 6.2], [y_bot, y_bot], color=BLUE, lw=3.0)
    ax.text(0.0, y_bot - 0.55, "实轴 (-∞, +∞) · 无边界约束", ha="center", va="center", fontsize=10.0, fontweight="bold", color=TEXT_3B1B)

    # Mapping pairs: (rv_val, x_top, x_bot, label_top, label_bot)
    pairs = [
        (0.55, -5.0, "0.5%", "-5.30"),
        (1.40, -2.5, "1.5%", "-4.20"),
        (2.80, -0.2, "3.0%", "-3.51"),
        (4.80, 2.5, "8.0%", "-2.53"),
        (5.80, 4.8, "20%", "-1.61"),
    ]
    for xt, xb, lt, lb in pairs:
        ax.scatter([xt], [y_top], s=55, color=GOLD, zorder=6)
        ax.scatter([xb], [y_bot], s=55, color=GOLD, zorder=6)
        ax.text(xt, y_top + 0.22, lt, ha="center", va="bottom", fontsize=8.5, color=TEXT_3B1B, fontweight="bold")
        ax.text(xb, y_bot - 0.22, lb, ha="center", va="top", fontsize=8.5, color=TEXT_3B1B, fontweight="bold")
        arrow = FancyArrowPatch(
            (xt, y_top - 0.08),
            (xb, y_bot + 0.08),
            connectionstyle="arc3,rad=0.14",
            arrowstyle="->,head_width=5,head_length=6",
            color=GOLD,
            alpha=0.72,
            lw=1.5,
            zorder=4,
        )
        ax.add_patch(arrow)

    ax.text(
        0.0,
        2.52,
        r"$y = \ln(\mathrm{RV}_5) \;\leftrightarrow\; \exp(y) > 0$",
        ha="center",
        va="center",
        fontsize=11.0,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.3", "facecolor": BG_3B1B, "edgecolor": GOLD, "lw": 1.2},
        zorder=7,
    )

    return save_fig(fig, FIG_DIR / "atlas_045_log_rv_domain_map.png")


def build_046_step5_calendar_alignment() -> Path:
    """atlas_046: 6-row Day 96..105 calendar alignment proving why ONLY step 5 (τ=105) has 0 overlap."""
    fig, ax = setup_tv_canvas(
        figsize=(13.5, 6.8),
        title="第100日 → 第105日窗口对齐演练：为何必须选第5步？",
        subtitle="截止 t=100 收盘决策 · 第1~4步均与已知窗口 [96..100] 重合泄漏 · 唯独第5步 [101..105] 零重合",
    )
    fig.subplots_adjust(top=0.83, bottom=0.07, left=0.02, right=0.98)
    ax.set_facecolor(PANEL)
    ax.grid(False)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)

    ax.set_xlim(92.6, 109.6)
    ax.set_ylim(-0.4, 7.1)

    # Column day headers 96..105
    for d in range(96, 106):
        col = BLUE if d <= 100 else GOLD
        ax.text(d, 6.55, f"D{d}", ha="center", va="center", fontsize=9.5, fontweight="bold", color=col)

    # Cutoff vertical wall between Day 100 and Day 101
    ax.axvline(100.5, color=GOLD, lw=2.2, ls="--", zorder=5)
    ax.text(
        100.5,
        6.92,
        "t=100 收盘决策线 | 左侧已知 · 右侧纯未来",
        ha="center",
        va="center",
        fontsize=9.0,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": BG, "edgecolor": GOLD, "lw": 1.0},
        zorder=6,
    )

    rows = [
        ("t=100 已知", list(range(96, 101)), "known", "已知历史窗口 (5天)", BLUE),
        ("第1步 τ=101", list(range(97, 102)), "leak", "重合 97–100 (4天泄漏 · 80%)", UP),
        ("第2步 τ=102", list(range(98, 103)), "leak", "重合 98–100 (3天泄漏 · 60%)", UP),
        ("第3步 τ=103", list(range(99, 104)), "leak", "重合 99–100 (2天泄漏 · 40%)", UP),
        ("第4步 τ=104", list(range(100, 105)), "leak", "重合 100 (1天泄漏 · 20%)", UP),
        ("第5步 τ=105", list(range(101, 106)), "pure", "0天重合 · 纯未来窗口", DOWN),
    ]

    for r_idx, (row_lbl, days, mode, status_lbl, status_col) in enumerate(rows):
        y = 5.65 - r_idx * 1.02

        # Row subtle background highlight for Row 0 and Row 5
        if mode == "pure":
            ax.add_patch(
                FancyBboxPatch(
                    (92.8, y - 0.39),
                    16.6,
                    0.78,
                    boxstyle="round,pad=0.02,rounding_size=0.12",
                    facecolor=DOWN,
                    alpha=0.12,
                    edgecolor=DOWN,
                    lw=1.4,
                    zorder=1,
                )
            )
        elif mode == "known":
            ax.add_patch(
                FancyBboxPatch(
                    (92.8, y - 0.39),
                    16.6,
                    0.78,
                    boxstyle="round,pad=0.02,rounding_size=0.12",
                    facecolor=BLUE,
                    alpha=0.10,
                    edgecolor=BLUE,
                    lw=1.1,
                    zorder=1,
                )
            )

        ax.text(94.15, y, row_lbl, ha="center", va="center", fontsize=9.5, fontweight="bold", color=TEXT)

        for d in days:
            if mode == "known":
                bcol = BLUE
            elif mode == "pure":
                bcol = DOWN
            else:
                bcol = UP if d <= 100 else GOLD

            rect = FancyBboxPatch(
                (d - 0.38, y - 0.27),
                0.76,
                0.54,
                boxstyle="round,pad=0.02,rounding_size=0.10",
                facecolor=bcol,
                alpha=0.90,
                edgecolor=BG,
                lw=1.0,
                zorder=4,
            )
            ax.add_patch(rect)
            ax.text(d, y, str(d), ha="center", va="center", fontsize=9.2, fontweight="bold", color="#ffffff", zorder=5)

        ax.text(
            107.45,
            y,
            status_lbl,
            ha="center",
            va="center",
            fontsize=8.8,
            fontweight="bold",
            color=status_col,
            bbox={"boxstyle": "round,pad=0.20", "facecolor": BG, "edgecolor": status_col, "lw": 0.9},
            zorder=5,
        )

    return save_fig(fig, FIG_DIR / "atlas_046_step5_calendar_alignment.png", dpi=220)


def build_047_median_vs_mean_outlier() -> Path:
    """atlas_047: Right-skewed heavy tail: Median q_0.5 stays anchored vs Mean pulled by outliers."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="右偏厚尾拔河：中位数稳态 vs 均值拉偏",
        subtitle="极端异常值拖拽均值 μ 右移 · 中位数 q_0.5 稳如泰山",
    )
    fig.subplots_adjust(top=0.84, bottom=0.12, left=0.06, right=0.96)

    x = np.linspace(0.05, 8.5, 600)
    # Right-skewed lognormal bulk + heavy-tail outlier bump
    sigma_ln, mu_ln = 0.52, 0.45
    pdf = np.exp(-((np.log(x) - mu_ln) ** 2) / (2 * sigma_ln ** 2)) / (x * sigma_ln * np.sqrt(2 * np.pi))
    outlier_bump = 0.055 * np.exp(-0.5 * ((x - 6.8) / 0.45) ** 2)
    y = pdf + outlier_bump

    ax.plot(x, y, color=BLUE, lw=2.4, zorder=4)
    ax.fill_between(x, 0, y, where=(x <= 5.2), color=BLUE, alpha=0.18, zorder=2)
    ax.fill_between(x, 0, y, where=(x >= 5.2), color=UP, alpha=0.30, zorder=3)

    med_x = float(np.exp(mu_ln))
    mean_x = 3.15

    # Median anchor
    ax.axvline(med_x, color=DOWN, lw=2.6, ls="-", zorder=5)
    ax.scatter([med_x], [0.0], s=110, color=DOWN, zorder=6)
    ax.text(
        med_x,
        0.52,
        "中位数 q_0.5",
        ha="center",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color="#ffffff",
        bbox={"boxstyle": "round,pad=0.28", "facecolor": DOWN, "edgecolor": "none"},
        zorder=7,
    )

    # Mean pulled right
    ax.axvline(mean_x, color=UP, lw=2.6, ls="--", zorder=5)
    ax.scatter([mean_x], [0.0], s=110, color=UP, zorder=6)
    ax.text(
        mean_x,
        0.37,
        "均值 μ",
        ha="center",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color="#ffffff",
        bbox={"boxstyle": "round,pad=0.28", "facecolor": UP, "edgecolor": "none"},
        zorder=7,
    )

    # Tug-of-war arrow from median to mean to outlier
    ax.add_patch(
        FancyArrowPatch(
            (med_x + 0.12, 0.14),
            (mean_x - 0.10, 0.14),
            arrowstyle="->,head_width=6,head_length=7",
            color=GOLD,
            lw=2.2,
            zorder=6,
        )
    )
    ax.text(
        0.5 * (med_x + mean_x),
        0.095,
        "右偏拉扯",
        ha="center",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.18", "facecolor": BG_3B1B, "edgecolor": "none", "alpha": 0.92},
        zorder=7,
    )

    ax.annotate(
        "极端异常值",
        xy=(6.8, 0.06),
        xytext=(6.8, 0.20),
        ha="center",
        fontsize=9.5,
        fontweight="bold",
        color=UP,
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.8},
    )

    ax.set_xlim(0.0, 8.5)
    ax.set_ylim(0.0, 0.62)
    ax.set_xlabel("波动率实现值", color=TEXT_3B1B)
    ax.set_ylabel("概率密度", color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_047_median_vs_mean_outlier.png")


def build_048_jensen_inequality_gap() -> Path:
    """atlas_048: Convex exp(y) chord E[e^Y] strictly above arc e^{E[Y]} (Jensen gap)."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="Jensen 不等式：凸曲线上的几何缺口",
        subtitle="均值点弧高 e^{E[Y]} 严格低于两端弦高 E[e^Y]",
    )
    fig.subplots_adjust(top=0.84, bottom=0.12, left=0.07, right=0.96)

    y = np.linspace(-0.2, 2.35, 300)
    fy = np.exp(y)
    ax.plot(y, fy, color=BLUE, lw=2.8, zorder=3)
    ax.text(2.15, np.exp(2.15) - 0.6, "f(y) = e^y", fontsize=11.0, fontweight="bold", color=BLUE)

    y1, y2 = 0.25, 2.05
    ym = 0.5 * (y1 + y2)
    f1, f2 = float(np.exp(y1)), float(np.exp(y2))
    f_arc = float(np.exp(ym))
    f_chord = 0.5 * (f1 + f2)

    # Chord
    ax.plot([y1, y2], [f1, f2], color=GOLD, lw=2.2, ls="--", zorder=4)
    ax.scatter([y1, y2], [f1, f2], s=70, color=GOLD, zorder=5)

    # Midpoint vertical drop & Jensen gap
    ax.plot([ym, ym], [0.0, f_chord], color=MUTED_3B1B, lw=1.2, ls=":", zorder=2)
    ax.plot([ym, ym], [f_arc, f_chord], color=UP, lw=4.5, zorder=5)

    ax.scatter([ym], [f_arc], s=95, color=DOWN, zorder=6)
    ax.scatter([ym], [f_chord], s=95, color=GOLD, zorder=6)

    ax.text(ym + 0.08, f_arc - 0.15, "e^{E[Y]}", ha="left", va="top", fontsize=10.5, fontweight="bold", color=DOWN)
    ax.text(ym - 0.08, f_chord + 0.15, "E[e^Y]", ha="right", va="bottom", fontsize=10.5, fontweight="bold", color=GOLD)

    ax.text(
        ym + 0.12,
        0.5 * (f_arc + f_chord),
        "Jensen 缺口\nE[e^Y] > e^{E[Y]}",
        ha="left",
        va="center",
        fontsize=10.0,
        fontweight="bold",
        color=UP,
        bbox={"boxstyle": "round,pad=0.25", "facecolor": BG_3B1B, "edgecolor": UP, "lw": 1.1},
    )

    ax.set_xticks([y1, ym, y2])
    ax.set_xticklabels(["$y_1$", "$\\mathbb{E}[Y]$", "$y_2$"], fontsize=10.0, color=TEXT_3B1B, fontweight="bold")
    ax.set_xlim(-0.15, 2.35)
    ax.set_ylim(0.0, 10.5)
    ax.set_ylabel("exp(y)", color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_048_jensen_inequality_gap.png")


def build_049_truncation_clamp_rails() -> Path:
    """atlas_049: Truncation operator T_[sigma_min, sigma_max] physical guardrails."""
    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.6),
        title="区间截断算子：上下物理护栏",
        subtitle="越界预测值被上下护栏稳稳挡回安全区间 [σ_min, σ_max]",
    )
    fig.subplots_adjust(top=0.84, bottom=0.12, left=0.07, right=0.95)

    t = np.arange(0, 60)
    rng = np.random.default_rng(19)
    raw = 2.2 + 0.65 * np.sin(t * 0.22) + rng.normal(0.0, 0.28, size=len(t))
    # Inject clear upper and lower breaches
    raw[12], raw[13] = 4.65, 4.35
    raw[29] = 0.25
    raw[44], raw[45] = 4.50, 4.10
    raw[53] = 0.35

    s_min, s_max = 0.80, 3.60
    clamped = np.clip(raw, s_min, s_max)

    # Safe zone shading & guardrails
    ax.axhspan(s_min, s_max, color=DOWN, alpha=0.08, zorder=1)
    ax.axhline(s_max, color=UP, lw=2.8, zorder=4)
    ax.axhline(s_min, color=DOWN, lw=2.8, zorder=4)

    ax.text(1.0, s_max + 0.14, "上护栏 σ_max", ha="left", va="bottom", fontsize=9.5, fontweight="bold", color=UP)
    ax.text(1.0, s_min - 0.14, "下护栏 σ_min", ha="left", va="top", fontsize=9.5, fontweight="bold", color=DOWN)

    # Raw out-of-bounds vs clamped
    ax.plot(t, raw, color=MUTED, lw=1.2, ls=":", alpha=0.75, zorder=2)
    ax.plot(t, clamped, color=GOLD, lw=2.2, zorder=5)

    breach_hi = raw > s_max
    breach_lo = raw < s_min
    for idx in np.where(breach_hi | breach_lo)[0]:
        col = UP if breach_hi[idx] else DOWN
        ax.scatter([t[idx]], [raw[idx]], s=55, facecolor="none", edgecolor=col, lw=1.8, zorder=6)
        ax.scatter([t[idx]], [clamped[idx]], s=55, facecolor=col, edgecolor=BG, lw=1.0, zorder=7)
        ax.add_patch(
            FancyArrowPatch(
                (t[idx], raw[idx]),
                (t[idx], clamped[idx]),
                arrowstyle="->,head_width=4,head_length=5",
                color=col,
                lw=1.6,
                zorder=6,
            )
        )

    ax.set_xlim(-1, 60)
    ax.set_ylim(0.0, 5.1)
    ax.set_xlabel("交易日 t", color=TEXT)
    ax.set_ylabel("波动率 (%)", color=TEXT)

    return save_fig(fig, FIG_DIR / "atlas_049_truncation_clamp_rails.png")


def build_050_three_engines_radar() -> Path:
    """atlas_050: SAA vs Chronos-Bolt vs Chronos-2 LoRA capability radar + QLIKE 0.648 -> 0.591."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="三代预测引擎能力阶梯",
        subtitle="SAA 静态历史 vs Chronos-Bolt 零样本 vs Chronos-2 LoRA 微调",
        subplot_kw={"projection": "polar"},
    )
    fig.subplots_adjust(top=0.80, bottom=0.08, left=0.06, right=0.68)

    categories = ["因果动态", "微调适配", "QLIKE精度", "分位校准", "协变量融合"]
    n_vars = len(categories)
    angles = np.linspace(0, 2 * np.pi, n_vars, endpoint=False).tolist()
    angles += angles[:1]

    saa = [0.20, 0.15, 0.55, 0.50, 0.10]
    bolt = [0.85, 0.20, 0.62, 0.68, 0.30]
    lora = [0.95, 0.96, 0.92, 0.94, 0.95]

    for vals, col, lbl, alpha in [
        (saa, MUTED_3B1B, "SAA 静态", 0.14),
        (bolt, BLUE, "Chronos-Bolt 零样本", 0.18),
        (lora, GOLD, "Chronos-2 LoRA", 0.26),
    ]:
        v_closed = vals + vals[:1]
        ax.plot(angles, v_closed, color=col, lw=2.4, label=lbl, zorder=5)
        ax.fill(angles, v_closed, color=col, alpha=alpha, zorder=3)

    ax.set_theta_offset(np.pi / 2)
    ax.set_theta_direction(-1)
    ax.set_xticks(angles[:-1])
    ax.set_xticklabels(categories, fontsize=10.0, fontweight="bold", color=TEXT_3B1B)
    ax.set_ylim(0, 1.05)
    ax.set_yticks([0.25, 0.5, 0.75, 1.0])
    ax.set_yticklabels(["", "", "", ""])
    ax.spines["polar"].set_color(GRID_3B1B)
    ax.grid(color=GRID_3B1B, lw=0.8)

    ax.legend(
        loc="upper left",
        bbox_to_anchor=(1.12, 0.95),
        frameon=True,
        facecolor=BG_3B1B,
        edgecolor=GRID_3B1B,
        labelcolor=TEXT_3B1B,
        fontsize=9.5,
    )

    fig.text(
        0.74,
        0.34,
        "QLIKE 损失改善\n0.648  →  0.591",
        ha="left",
        va="center",
        fontsize=11.5,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.45", "facecolor": BG_3B1B, "edgecolor": GOLD, "lw": 1.4},
    )

    return save_fig(fig, FIG_DIR / "atlas_050_three_engines_radar.png")


def build_051_chronos_attention_to_fan() -> Path:
    """atlas_051: Chronos-2 internal pipeline: 252d history -> attention arcs -> 9-quantile fan."""
    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.6),
        title="Chronos-2 内部工作机制全景",
        subtitle="252日历史序列 -> 危机注意力弧 -> 9分位预测扇形",
    )
    fig.subplots_adjust(top=0.84, bottom=0.12, left=0.06, right=0.95)

    # Pull 252-day real slice from market_panel
    df = load_market_panel().dropna(subset=["rv_5d_50"]).tail(252).reset_index(drop=True)
    hist_rv = df["rv_5d_50"].to_numpy(dtype=np.float64) * 100.0
    t_hist = np.arange(-251, 1)

    ax.plot(t_hist, hist_rv, color=TEXT, lw=1.4, alpha=0.9, zorder=4)

    # Highlight two historical volatility spikes for attention arcs
    idx1 = int(np.argmax(hist_rv[:110]))
    idx2 = 110 + int(np.argmax(hist_rv[110:210]))
    t_cur, v_cur = 0.0, float(hist_rv[-1])
    y_max = float(np.max(hist_rv)) * 1.25

    for idx in (idx1, idx2):
        ti, vi = float(t_hist[idx]), float(hist_rv[idx])
        ax.scatter([ti], [vi], s=65, color=UP, zorder=6)
        arc = FancyArrowPatch(
            (ti, vi),
            (t_cur, v_cur),
            connectionstyle="arc3,rad=-0.28",
            arrowstyle="->,head_width=5,head_length=6",
            color=GOLD,
            lw=1.8,
            alpha=0.85,
            zorder=5,
        )
        ax.add_patch(arc)
    ax.text(-125, y_max * 0.88, "历史危机注意力弧", ha="center", va="center", fontsize=9.5, fontweight="bold", color=GOLD)

    ax.axvline(0.0, color=MUTED, lw=1.3, ls="--", zorder=3)
    ax.text(-2.0, y_max * 0.96, "t=0", ha="right", va="top", fontsize=9.0, color=MUTED, fontweight="bold")

    # Right: 9-quantile fan t+1..t+5 (scaled visually wide enough to read cleanly)
    t_fut = np.array([0.0, 8.0, 16.0, 24.0, 32.0, 40.0])  # visual projection of t+1..t+5
    np.linspace(0.1, 0.9, 9)
    spread = np.array([0.0, 0.35, 0.55, 0.72, 0.88, 1.02]) * (0.28 * y_max)
    center = v_cur + np.array([0.0, 0.02, 0.04, 0.05, 0.06, 0.07]) * y_max

    for k in range(4):
        lo = center - (1.0 - k * 0.22) * spread
        hi = center + (1.0 - k * 0.22) * spread
        ax.fill_between(t_fut, lo, hi, color=BLUE, alpha=0.14 + k * 0.07, zorder=2)

    ax.plot(t_fut, center, color=GOLD, lw=2.2, zorder=6)
    ax.scatter([t_fut[-1]], [center[-1]], s=140, facecolor="none", edgecolor=GOLD, lw=2.5, zorder=7)
    ax.scatter([t_fut[-1]], [center[-1]], s=40, facecolor=GOLD, zorder=8)

    ax.text(t_fut[-1] + 2.0, center[-1] + 0.12 * y_max, "(t+5, q_0.5)", ha="left", va="bottom", fontsize=9.5, fontweight="bold", color=GOLD)
    ax.text(t_fut[-1] + 2.0, center[-1] - 0.25 * y_max, "q_0.1..q_0.9", ha="left", va="top", fontsize=8.5, color=BLUE, fontweight="bold")

    ax.set_xlim(-256, 72)
    ax.set_ylim(0.0, y_max * 1.06)
    ax.set_xticks([-251, -180, -120, -60, 0, 40])
    ax.set_xticklabels(["-252d", "-180d", "-120d", "-60d", "t=0", "t+5"], color=MUTED)
    ax.set_ylabel("RV_5 (%)", color=TEXT)

    return save_fig(fig, FIG_DIR / "atlas_051_chronos_attention_to_fan.png")


def build_052_lora_low_rank_matrices() -> Path:
    """atlas_052: LoRA low-rank matrices: frozen W_0 + thin A x B (r=8), -99% params."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.6),
        title="LoRA 低秩微调视觉解剖",
        subtitle="冻结巨型主干 W_0 + 极瘦可训练条带 A × B (r=8)",
    )
    fig.subplots_adjust(top=0.84, bottom=0.08, left=0.04, right=0.96)
    ax.grid(False)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)

    ax.set_xlim(0.0, 10.0)
    ax.set_ylim(0.0, 5.5)

    # Frozen W_0 (d x d)
    w0 = FancyBboxPatch(
        (0.9, 1.05), 3.1, 3.1, boxstyle="round,pad=0.04,rounding_size=0.10", facecolor="#1e293b", edgecolor=BLUE, lw=2.0
    )
    ax.add_patch(w0)
    _draw_padlock(ax, 2.45, 2.75, scale=1.05, color=BLUE)
    ax.text(2.45, 1.75, "W_0 (d×d)", ha="center", va="center", fontsize=11.0, fontweight="bold", color=TEXT_3B1B)
    ax.text(2.45, 1.32, "冻结", ha="center", va="center", fontsize=9.5, fontweight="bold", color=BLUE)

    # Plus sign
    ax.text(4.55, 2.60, "+", ha="center", va="center", fontsize=22.0, fontweight="bold", color=TEXT_3B1B)

    # Thin strip A (d x r)
    mat_a = FancyBboxPatch(
        (5.15, 1.05), 0.48, 3.1, boxstyle="round,pad=0.02,rounding_size=0.06", facecolor=UP, alpha=0.85, edgecolor=GOLD, lw=1.6
    )
    ax.add_patch(mat_a)
    ax.text(5.39, 4.42, "A (d×r)", ha="center", va="center", fontsize=9.5, fontweight="bold", color=GOLD)

    ax.text(5.98, 2.60, "×", ha="center", va="center", fontsize=18.0, fontweight="bold", color=GOLD)

    # Thin strip B (r x d)
    mat_b = FancyBboxPatch(
        (6.35, 2.36), 3.0, 0.48, boxstyle="round,pad=0.02,rounding_size=0.06", facecolor=UP, alpha=0.85, edgecolor=GOLD, lw=1.6
    )
    ax.add_patch(mat_b)
    ax.text(7.85, 3.12, "B (r×d) · r=8", ha="center", va="center", fontsize=9.5, fontweight="bold", color=GOLD)
    ax.text(7.85, 1.98, "可训练低秩条带", ha="center", va="center", fontsize=9.5, fontweight="bold", color=UP)

    # -99% badge
    ax.text(
        7.45,
        0.95,
        "参数量 -99%",
        ha="center",
        va="center",
        fontsize=12.0,
        fontweight="bold",
        color=BG_3B1B,
        bbox={"boxstyle": "round,pad=0.35", "facecolor": GOLD, "edgecolor": "none"},
    )

    return save_fig(fig, FIG_DIR / "atlas_052_lora_low_rank_matrices.png")


def build_053_11_covariates_dashboard() -> Path:
    """atlas_053: 11 strictly causal covariates real-time dashboard (t-day close ready)."""
    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.6),
        title="11 项严格因果协变量实时仪表盘",
        subtitle="全量信号 t日收盘就位 · 零未来函数",
    )
    fig.subplots_adjust(top=0.84, bottom=0.06, left=0.04, right=0.96)
    ax.set_facecolor(BG)
    ax.grid(False)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)

    ax.set_xlim(0.0, 10.0)
    ax.set_ylim(0.0, 11.8)

    covariates = [
        ("现货日收益", 0.58, "+0.62%", UP),
        ("50ETF收益", 0.52, "+0.48%", UP),
        ("现货RV_5", 0.72, "1.85%", GOLD),
        ("50ETF RV_5", 0.68, "1.74%", GOLD),
        ("20日年化波", 0.64, "18.2%", BLUE),
        ("IH基差率", 0.42, "-0.31%", DOWN),
        ("期限斜率", 0.50, "+0.18%", BLUE),
        ("平值隐波", 0.76, "20.4%", GOLD),
        ("隐波微笑", 0.61, "+1.9%", PURPLE),
        ("期权PCR", 0.55, "0.87", DOWN),
        ("无风险利率", 0.35, "1.65%", MUTED),
    ]

    for idx, (name, frac, val_str, col) in enumerate(covariates):
        y = 10.8 - idx * 0.96
        # Row card
        card = FancyBboxPatch(
            (0.25, y - 0.34), 9.50, 0.68, boxstyle="round,pad=0.02,rounding_size=0.08", facecolor=PANEL, edgecolor=GRID, lw=0.8
        )
        ax.add_patch(card)
        # Green ready LED
        ax.scatter([0.60], [y], s=50, color=DOWN, zorder=5)
        ax.text(0.88, y, name, ha="left", va="center", fontsize=9.5, fontweight="bold", color=TEXT)
        # Value bar
        ax.add_patch(Rectangle((3.10, y - 0.14), 3.60, 0.28, facecolor=BG, edgecolor=GRID, lw=0.6))
        ax.add_patch(Rectangle((3.10, y - 0.14), 3.60 * frac, 0.28, facecolor=col, alpha=0.90))
        ax.text(7.05, y, val_str, ha="left", va="center", fontsize=9.5, fontweight="bold", color=col)
        ax.text(
            9.45,
            y,
            "t日收盘就位",
            ha="right",
            va="center",
            fontsize=8.2,
            fontweight="bold",
            color=DOWN,
            bbox={"boxstyle": "round,pad=0.16", "facecolor": BG, "edgecolor": DOWN, "lw": 0.8},
        )

    return save_fig(fig, FIG_DIR / "atlas_053_11_covariates_dashboard.png")


def build_all() -> list[Path]:
    """Generate all 10 Batch 05 figures (atlas_044 - atlas_053)."""
    builders = [
        build_044_rv5_kline_anatomy,
        build_045_log_rv_domain_map,
        build_046_step5_calendar_alignment,
        build_047_median_vs_mean_outlier,
        build_048_jensen_inequality_gap,
        build_049_truncation_clamp_rails,
        build_050_three_engines_radar,
        build_051_chronos_attention_to_fan,
        build_052_lora_low_rank_matrices,
        build_053_11_covariates_dashboard,
    ]
    paths: list[Path] = []
    for fn in builders:
        out = fn()
        print(f"[batch_05] Built {out.name}")
        paths.append(out)
    return paths
