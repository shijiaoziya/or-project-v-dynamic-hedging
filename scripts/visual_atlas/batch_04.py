"""Batch 04 of the Visual Atlas: Ch 2.0 + Ch 2.1 (atlas_033 to atlas_043).

Generates 11 crisp 1x1 figures into `docs/figures/`:
- atlas_033_direction_noise_vs_vol_cluster.png
- atlas_034_causal_wall_tv_kline.png
- atlas_035_conditional_expectation_beam.png
- atlas_036_covariance_four_quadrants.png
- atlas_037_correlation_spectrum.png
- atlas_038_normal_vs_t4_fat_tail.png
- atlas_039_ma20_ghost_drop_bug.png
- atlas_040_ewma_decay_weights.png
- atlas_041_ewma_calm_vs_crash.png
- atlas_042_overlapping_5d_klines.png
- atlas_043_autocorr_grid_and_purge.png
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
from matplotlib.patches import FancyBboxPatch, Rectangle
from scipy import stats

from scripts.visual_atlas.tv_engine import (
    BG_3B1B,
    BLUE,
    DOWN,
    FIG_DIR,
    GOLD,
    MUTED,
    MUTED_3B1B,
    PANEL,
    TEXT,
    TEXT_3B1B,
    UP,
    draw_tv_kline,
    load_market_panel,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
    synthesize_ohlcv_from_closes,
)


def _get_real_spot_slice(start_idx: int, length: int) -> pd.DataFrame:
    """Return a clean slice of `market_panel` with `date`, `nav_spot`, `ret_1d_spot`."""
    mp = load_market_panel().dropna(subset=["nav_spot", "ret_1d_spot"]).reset_index(drop=True)
    return mp.iloc[start_idx : start_idx + length].reset_index(drop=True)


def build_033() -> Path:
    """atlas_033: Real 100-day 510880 TradingView K-line spanning calm -> storm cluster."""
    df = _get_real_spot_slice(1905, 100)  # 2019-11-07 to 2020-04-03
    closes = df["nav_spot"].to_numpy()
    rets = df["ret_1d_spot"].to_numpy() * 100.0
    dates = df["date"].tolist()
    o, h, l, c, _ = synthesize_ohlcv_from_closes(closes, seed=33, vol_base=1.8e8)

    fig, ax = setup_tv_canvas(
        title="510880 · 波动率聚集",
        subtitle="方向随机 · 振幅成簇",
    )
    fig.subplots_adjust(top=0.83, bottom=0.11, left=0.04, right=0.91)

    draw_tv_kline(ax, o, h, l, c, v=None, dates=dates, show_last_price=True, max_xticks=6)

    # Reserve bottom 26% of pane for amplitude envelope
    p_min, p_max = float(np.min(l)), float(np.max(h))
    p_span = max(p_max - p_min, 1e-4)
    total_span = p_span / 0.64
    ax.set_ylim(p_min - 0.28 * total_span, p_max + 0.08 * total_span)

    x = np.arange(len(closes), dtype=np.float64)
    abs_r = np.abs(rets)
    env = pd.Series(abs_r).rolling(7, min_periods=1, center=True).mean().to_numpy()

    ax_env = ax.twinx()
    ax_env.set_zorder(ax.get_zorder() - 1)
    ax.patch.set_visible(False)
    bar_cols = [UP if r < 0 and a > 1.5 else (GOLD if a > 1.5 else DOWN) for r, a in zip(rets, abs_r)]
    ax_env.bar(x, abs_r, width=0.65, color=bar_cols, alpha=0.35, linewidth=0)
    ax_env.plot(x, env, color=GOLD, linewidth=1.8, alpha=0.95)
    ax_env.set_ylim(0.0, float(np.max(abs_r)) / 0.22)
    ax_env.set_yticks([])
    for sp in ax_env.spines.values():
        sp.set_visible(False)

    # Calm vs Storm cluster markers
    ax.axvline(49.5, color=MUTED, linestyle="--", linewidth=1.0, alpha=0.65)
    ax.text(24, p_max + 0.04 * total_span, "平静簇", color=DOWN, fontsize=10.5, fontweight="bold", ha="center")
    ax.text(74, p_max + 0.04 * total_span, "风暴簇", color=UP, fontsize=10.5, fontweight="bold", ha="center")
    ax.text(
        0.015,
        0.04,
        "振幅包络 |r_t|",
        transform=ax.transAxes,
        color=GOLD,
        fontsize=8.5,
        fontweight="bold",
    )

    return save_fig(fig, FIG_DIR / "atlas_033_direction_noise_vs_vol_cluster.png")


def build_034() -> Path:
    """atlas_034: Causal wall F_t on real 50-day TradingView K-line."""
    df = _get_real_spot_slice(1938, 50)
    closes = df["nav_spot"].to_numpy()
    dates = df["date"].tolist()
    o, h, l, c, v = synthesize_ohlcv_from_closes(closes, seed=34, vol_base=1.8e8)

    fig, ax = setup_tv_canvas(
        title=r"因果时间铁墙 $\mathcal{F}_t$",
        subtitle="仅用 t 日前已知信息",
    )
    fig.subplots_adjust(top=0.83, bottom=0.11, left=0.04, right=0.91)

    # Draw full 50-day axis first, then mask future t+1..t+10
    draw_tv_kline(ax, o, h, l, c, v=v, dates=dates, show_last_price=False, max_xticks=6)

    y_lo, y_hi = ax.get_ylim()
    cutoff = 39.5

    # Lock / blur future zone (t+1..t+10)
    lock_rect = Rectangle(
        (cutoff, y_lo),
        50.0 - cutoff,
        y_hi - y_lo,
        facecolor="#090c12",
        edgecolor="none",
        alpha=0.86,
        hatch="///",
        zorder=7,
    )
    ax.add_patch(lock_rect)

    # Gold causal barrier at t
    ax.axvline(cutoff, color=GOLD, linewidth=2.6, zorder=8)
    ax.text(
        cutoff - 0.8,
        y_hi - 0.06 * (y_hi - y_lo),
        r"$\mathcal{F}_t$ (t 日)",
        color=GOLD,
        fontsize=10.5,
        fontweight="bold",
        ha="right",
        va="top",
        zorder=9,
    )
    ax.text(
        44.5,
        0.5 * (y_lo + y_hi),
        "严禁偷看未来\nt+1 .. t+10",
        color=UP,
        fontsize=10.5,
        fontweight="bold",
        ha="center",
        va="center",
        bbox={"boxstyle": "round,pad=0.35", "facecolor": "#131722", "edgecolor": UP, "linewidth": 1.2},
        zorder=9,
    )

    return save_fig(fig, FIG_DIR / "atlas_034_causal_wall_tv_kline.png")


def build_035() -> Path:
    """atlas_035: Conditional expectation spotlight F_t (calm narrow vs crash wide)."""
    fig, ax = setup_3b1b_canvas(
        title=r"信息集 $\mathcal{F}_t$ 条件分布",
        subtitle="同模型随状态切换宽窄",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.07, right=0.96)

    x = np.linspace(-9.0, 9.0, 600)
    y_calm = stats.norm.pdf(x, loc=0.0, scale=0.8)
    y_crash = stats.norm.pdf(x, loc=0.0, scale=3.2)

    ax.plot(x, y_calm, color=DOWN, linewidth=2.6, label="平静日 (σ=0.8%)")
    ax.fill_between(x, 0.0, y_calm, color=DOWN, alpha=0.22)

    ax.plot(x, y_crash, color=UP, linewidth=2.6, label="暴跌日 (σ=3.2%)")
    ax.fill_between(x, 0.0, y_crash, color=UP, alpha=0.20)

    ax.axvline(0.0, color=GOLD, linestyle="--", linewidth=1.4, alpha=0.9)
    ax.text(0.35, 0.50, r"$\mathbb{E}[r|\mathcal{F}_t]=0$", color=GOLD, fontsize=10.5, fontweight="bold")

    ax.annotate(
        "平静日 · 窄分布",
        xy=(0.9, 0.30),
        xytext=(3.2, 0.36),
        color=DOWN,
        fontsize=10.5,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": DOWN, "lw": 1.4},
    )
    ax.annotate(
        "暴跌日 · 宽尾分布",
        xy=(3.5, 0.055),
        xytext=(4.3, 0.16),
        color=UP,
        fontsize=10.5,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.4},
    )

    ax.set_xlim(-8.5, 8.5)
    ax.set_ylim(0.0, 0.56)
    ax.set_xlabel("日收益率 (%)", color=TEXT_3B1B)
    ax.set_ylabel("条件概率密度", color=TEXT_3B1B)
    ax.legend(loc="upper left", frameon=False, labelcolor=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_035_conditional_expectation_beam.png")


def build_036() -> Path:
    """atlas_036: Real covariance four quadrants (ret_1d_spot vs ret_1d_50)."""
    mp = load_market_panel().dropna(subset=["ret_1d_spot", "ret_1d_50"]).reset_index(drop=True)
    x = mp["ret_1d_spot"].to_numpy() * 100.0
    y = mp["ret_1d_50"].to_numpy() * 100.0
    corr = float(np.corrcoef(x, y)[0, 1])

    fig, ax = setup_tv_canvas(
        title="协方差四象限散点",
        subtitle=f"510880 vs 50ETF · ρ = {corr:+.2f}",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.09, right=0.96)

    lim = 6.5
    q1 = (x > 0) & (y > 0)
    q3 = (x < 0) & (y < 0)
    other = ~(q1 | q3)

    # Subtle quadrant highlights for Q1 and Q3
    ax.add_patch(Rectangle((0, 0), lim, lim, facecolor=UP, alpha=0.06, zorder=0))
    ax.add_patch(Rectangle((-lim, -lim), lim, lim, facecolor=DOWN, alpha=0.06, zorder=0))

    ax.scatter(x[other], y[other], s=10, color=MUTED, alpha=0.32, edgecolors="none", zorder=2)
    ax.scatter(x[q1], y[q1], s=12, color=UP, alpha=0.55, edgecolors="none", zorder=3)
    ax.scatter(x[q3], y[q3], s=12, color=DOWN, alpha=0.55, edgecolors="none", zorder=3)

    # Regression line
    slope, intercept = np.polyfit(x, y, 1)
    xs = np.array([-lim * 0.85, lim * 0.85])
    ax.plot(xs, slope * xs + intercept, color=GOLD, linewidth=2.0, linestyle="-", zorder=4)

    ax.axhline(0.0, color=TEXT, linewidth=0.9, linestyle="--", alpha=0.5)
    ax.axvline(0.0, color=TEXT, linewidth=0.9, linestyle="--", alpha=0.5)

    ax.text(
        4.3,
        5.1,
        f"Q1 同涨\n{q1.mean():.1%}",
        color=UP,
        fontsize=10.0,
        fontweight="bold",
        ha="center",
        bbox={"boxstyle": "round,pad=0.22", "facecolor": PANEL, "edgecolor": "none", "alpha": 0.82},
        zorder=5,
    )
    ax.text(
        -4.3,
        -5.1,
        f"Q3 同跌\n{q3.mean():.1%}",
        color=DOWN,
        fontsize=10.0,
        fontweight="bold",
        ha="center",
        bbox={"boxstyle": "round,pad=0.22", "facecolor": PANEL, "edgecolor": "none", "alpha": 0.82},
        zorder=5,
    )
    ax.text(
        -5.8,
        5.3,
        f"ρ = {corr:+.2f}",
        color=GOLD,
        fontsize=11.0,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": PANEL, "edgecolor": GOLD, "linewidth": 1.0},
    )

    ax.set_xlim(-lim, lim)
    ax.set_ylim(-lim, lim)
    ax.set_xlabel("510880 日收益 (%)", color=TEXT)
    ax.set_ylabel("50ETF 日收益 (%)", color=TEXT)

    return save_fig(fig, FIG_DIR / "atlas_036_covariance_four_quadrants.png")


def build_037() -> Path:
    """atlas_037: Correlation spectrum rho in [-1, 0, +1]."""
    fig, ax = setup_3b1b_canvas(
        title="相关系数光谱 ρ ∈ [-1, +1]",
        subtitle="方向与线性紧密度",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.05, right=0.95)
    ax.grid(False)
    ax.set_xlim(-1.45, 1.45)
    ax.set_ylim(-0.2, 1.25)
    ax.set_yticks([])
    for sp in ("left", "top", "right"):
        ax.spines[sp].set_visible(False)

    # Number line at y = 0.08
    ax.axhline(0.08, xmin=0.08, xmax=0.92, color=TEXT_3B1B, linewidth=2.2)
    for pos, lbl, col in [(-1.0, "ρ = -1.0\n完全负相关", DOWN), (0.0, "ρ = 0.0\n零相关", MUTED_3B1B), (1.0, "ρ = +1.0\n完全正相关", UP)]:
        ax.scatter([pos], [0.08], s=90, color=col, zorder=5)
        ax.text(pos, -0.04, lbl, color=col, fontsize=10.0, fontweight="bold", ha="center", va="top")

    rng = np.random.default_rng(37)
    configs = [
        (-1.0, -0.98, DOWN),
        (0.0, 0.0, MUTED_3B1B),
        (1.0, 0.98, UP),
    ]
    for cx, rho_val, col in configs:
        # Mini scatter box centered at (cx, 0.65)
        bw, bh = 0.62, 0.56
        box = FancyBboxPatch(
            (cx - bw / 2, 0.36),
            bw,
            bh,
            boxstyle="round,pad=0.02",
            facecolor="#161d2b",
            edgecolor=col,
            linewidth=1.6,
        )
        ax.add_patch(box)
        z1 = rng.normal(0, 1, 90)
        z2 = rng.normal(0, 1, 90)
        px = z1
        py = rho_val * z1 + np.sqrt(max(1.0 - rho_val**2, 0.0)) * z2
        # Normalize to fit cleanly inside box
        px = cx + np.clip(px / 3.0, -0.9, 0.9) * (bw * 0.44)
        py = 0.64 + np.clip(py / 3.0, -0.9, 0.9) * (bh * 0.44)
        ax.scatter(px, py, s=16, color=col, alpha=0.85, edgecolors="none", zorder=4)

    ax.set_xticks([])
    ax.spines["bottom"].set_visible(False)

    return save_fig(fig, FIG_DIR / "atlas_037_correlation_spectrum.png")


def build_038() -> Path:
    """atlas_038: Normal vs Student-t4 left-tail probability ratio (-6 sigma to -2 sigma)."""
    fig, ax = setup_3b1b_canvas(
        title=r"正态 vs Student-$t_4$ 左尾倍差",
        subtitle="极端暴跌概率落差 (-6σ..-2σ)",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.10, right=0.96)

    z = np.linspace(-5.6, -1.9, 400)
    p_norm = stats.norm.cdf(z)
    p_t4 = stats.t.cdf(z, df=4)

    ax.semilogy(z, p_t4, color=UP, linewidth=2.8, label=r"Student-$t_4$ 厚尾")
    ax.semilogy(z, p_norm, color=BLUE, linewidth=2.4, linestyle="--", label="正态分布")
    ax.fill_between(z, p_norm, p_t4, color=UP, alpha=0.16)

    callouts = [
        (-3.0, "-3σ: 14.8×", (0.25, 1.4)),
        (-4.0, "-4σ: 254×", (0.25, 1.8)),
        (-5.0, "-5σ: 13,065×", (0.25, 2.2)),
    ]
    for zv, txt, (dx, mult) in callouts:
        pn = float(stats.norm.cdf(zv))
        pt = float(stats.t.cdf(zv, df=4))
        ax.plot([zv, zv], [pn, pt], color=GOLD, linewidth=1.6, linestyle=":")
        ax.scatter([zv, zv], [pn, pt], color=GOLD, s=36, zorder=5)
        ax.text(
            zv + 0.08,
            np.sqrt(pn * pt) * mult,
            txt,
            color=GOLD,
            fontsize=10.5,
            fontweight="bold",
            ha="left",
            va="center",
        )

    ax.set_xlim(-5.6, -1.9)
    ax.set_ylim(5e-8, 0.08)
    ax.set_xlabel("标准差倍数 z", color=TEXT_3B1B)
    ax.set_ylabel("左尾累计概率 (对数)", color=TEXT_3B1B)
    ax.legend(loc="lower right", frameon=False, labelcolor=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_038_normal_vs_t4_fat_tail.png")


def build_039() -> Path:
    """atlas_039: MA20 equal-weight ghost drop bug at Day 21."""
    fig, ax = setup_3b1b_canvas(
        title="MA20 等权窗口“幽灵跌落”",
        subtitle="旧冲击移出窗口引发假断崖",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.09, right=0.96)

    # Day 1 has -4.5% shock, Days 2..30 are calm +/-0.3%
    days = np.arange(1, 31)
    rets = np.full(30, 0.003)
    rets[0] = -0.045
    rets[1::2] = -0.003

    np.array([np.sqrt(np.mean(rets[max(0, i - 19) : i + 1] ** 2)) * np.sqrt(252) * 100 for i in range(30)])
    # Wait: on days 1..19 partial window would slope down; use fixed 20-day window padded before Day 1 with calm 0.3%
    padded = np.concatenate([np.full(19, 0.003), rets])
    ma20_fixed = np.array([np.sqrt(np.mean(padded[i : i + 20] ** 2)) * np.sqrt(252) * 100 for i in range(30)])

    ax.plot(days, ma20_fixed, color=UP, linewidth=2.8, marker="o", markersize=4.5, label="MA20 等权波动率")
    ax.axvline(21, color=GOLD, linestyle="--", linewidth=1.6)
    ax.axvspan(20.3, 21.7, color=GOLD, alpha=0.12)

    ax.annotate(
        "幽灵跌落 (Day 21)\n当日风平浪静",
        xy=(21, ma20_fixed[20]),
        xytext=(22.3, 13.5),
        color=GOLD,
        fontsize=10.5,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.6},
    )
    ax.text(10.5, 17.4, "Day 1 暴跌仍在窗内", color=UP, fontsize=9.5, fontweight="bold", ha="center")

    ax.set_xlim(1, 30)
    ax.set_ylim(2.0, 20.0)
    ax.set_xlabel("交易日 (Day)", color=TEXT_3B1B)
    ax.set_ylabel("年化波动率 (%)", color=TEXT_3B1B)
    ax.legend(loc="upper right", frameon=False, labelcolor=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_039_ma20_ghost_drop_bug.png")


def build_040() -> Path:
    """atlas_040: Causal EWMA (lambda=0.94) exponential decay weights."""
    fig, ax = setup_3b1b_canvas(
        title="因果 EWMA 衰减权重 (λ=0.94)",
        subtitle="近重远轻 · 平滑无断崖",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.09, right=0.96)

    lam = 0.94
    k = np.arange(0, 41)
    w = (1.0 - lam) * (lam**k) * 100.0  # percent

    ax.bar(k, w, width=0.72, color=BLUE, alpha=0.82, edgecolor="none")
    ax.plot(k, w, color=GOLD, linewidth=1.8)

    ax.axvline(11.2, color=DOWN, linestyle="--", linewidth=1.6)
    ax.text(11.7, 5.2, "11.2天 半衰期", color=DOWN, fontsize=10.0, fontweight="bold")

    ax.axvline(22.4, color=UP, linestyle="--", linewidth=1.6)
    ax.text(22.9, 3.6, "22.4天 75%衰减", color=UP, fontsize=10.0, fontweight="bold")

    ax.set_xlim(-0.8, 40.8)
    ax.set_ylim(0.0, 6.8)
    ax.set_xlabel("滞后天数 k", color=TEXT_3B1B)
    ax.set_ylabel("权重 (%)", color=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_040_ewma_decay_weights.png")


def build_041() -> Path:
    """atlas_041: EWMA instant response: calm day (+0.5%) vs crash day (-4.0%)."""
    fig, ax = setup_3b1b_canvas(
        title="EWMA 即时响应对比",
        subtitle="起点 1.00% 日波动 → 平静日 +0.5% 降至 0.9772% vs 暴跌日 -4.0% 跃升至 1.3784%",
    )
    fig.subplots_adjust(top=0.83, bottom=0.14, left=0.09, right=0.96)

    lam = 0.94
    n = 26
    t = np.arange(n)

    def _run_ewma(shock: float) -> np.ndarray:
        var = np.empty(n)
        var[0] = 0.01**2  # 1.00% daily vol
        for i in range(1, n):
            if i < 5:
                var[i] = var[0]
            elif i == 5:
                var[i] = lam * var[i - 1] + (1.0 - lam) * (shock**2)
            else:
                var[i] = lam * var[i - 1] + (1.0 - lam) * (0.005**2)
        return np.sqrt(var) * 100.0

    vol_calm = _run_ewma(0.005)
    vol_crash = _run_ewma(-0.040)

    ax.plot(t, vol_crash, color=UP, linewidth=2.8, marker="o", markersize=4, label="暴跌日 (-4.0% → 1.3784%)")
    ax.plot(t, vol_calm, color=DOWN, linewidth=2.6, marker="s", markersize=4, label="平静日 (+0.5% → 0.9772%)")
    ax.axvline(5, color=GOLD, linestyle="--", linewidth=1.4, alpha=0.85)
    ax.text(5.4, 1.44, "Day 5 冲击", color=GOLD, fontsize=10.0, fontweight="bold")
    ax.annotate(
        "1.3784%",
        xy=(5, vol_crash[5]),
        xytext=(7.2, 1.40),
        color=UP,
        fontsize=9.5,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": UP, "lw": 1.3},
    )
    ax.annotate(
        "0.9772%",
        xy=(5, vol_calm[5]),
        xytext=(5.8, 0.84),
        color=DOWN,
        fontsize=9.5,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": DOWN, "lw": 1.3},
    )

    ax.set_xlim(0, 25)
    ax.set_ylim(0.76, 1.52)
    ax.set_xlabel("交易日 t", color=TEXT_3B1B)
    ax.set_ylabel("EWMA 日波动率 (%)", color=TEXT_3B1B)
    ax.legend(loc="upper right", frameon=False, labelcolor=TEXT_3B1B)

    return save_fig(fig, FIG_DIR / "atlas_041_ewma_calm_vs_crash.png")


def build_042() -> Path:
    """atlas_042: Adjacent 5-day rolling windows sharing 4 TradingView K-lines (d2..d5)."""
    df = _get_real_spot_slice(1978, 6)
    closes = df["nav_spot"].to_numpy()
    o, h, l, c, _ = synthesize_ohlcv_from_closes(closes, seed=42, vol_base=1.8e8)

    fig, ax = setup_tv_canvas(
        title="相邻 5 日窗口共享 4 根 K线",
        subtitle="80% 重叠 (d2..d5)",
    )
    fig.subplots_adjust(top=0.83, bottom=0.12, left=0.05, right=0.90)

    draw_tv_kline(ax, o, h, l, c, v=None, dates=None, show_last_price=False, width=0.52)
    ax.set_xticks(np.arange(6))
    ax.set_xticklabels([f"d{i}" for i in range(1, 7)], color=TEXT, fontsize=10.5, fontweight="bold")

    p_min, p_max = float(np.min(l)), float(np.max(h))
    p_span = max(p_max - p_min, 1e-4)
    y_lo = p_min - 0.30 * p_span
    y_hi = p_max + 0.30 * p_span
    ax.set_ylim(y_lo, y_hi)

    # Highlight 4 shared candles d2..d5 (indices 1..4)
    shared = Rectangle(
        (0.55, p_min - 0.08 * p_span),
        3.9,
        p_span + 0.16 * p_span,
        facecolor=GOLD,
        edgecolor=GOLD,
        alpha=0.12,
        linewidth=1.5,
        linestyle="--",
        zorder=1,
    )
    ax.add_patch(shared)
    ax.text(2.5, p_max + 0.03 * p_span, "共享 4 根", color=GOLD, fontsize=10.5, fontweight="bold", ha="center")

    # Top bracket [d1..d5] -> x in [0, 4]
    yt = p_max + 0.17 * p_span
    ax.plot([0, 0, 4, 4], [yt - 0.04 * p_span, yt, yt, yt - 0.04 * p_span], color=UP, linewidth=2.0)
    ax.text(2.0, yt + 0.03 * p_span, "窗口1 [d1..d5]", color=UP, fontsize=10.0, fontweight="bold", ha="center")

    # Bottom bracket [d2..d6] -> x in [1, 5]
    yb = p_min - 0.17 * p_span
    ax.plot([1, 1, 5, 5], [yb + 0.04 * p_span, yb, yb, yb + 0.04 * p_span], color=DOWN, linewidth=2.0)
    ax.text(3.0, yb - 0.07 * p_span, "窗口2 [d2..d6]", color=DOWN, fontsize=10.0, fontweight="bold", ha="center")

    return save_fig(fig, FIG_DIR / "atlas_042_overlapping_5d_klines.png")


def build_043() -> Path:
    """atlas_043: 5x5 overlap autocorrelation grid (4/5 = 0.80) + Purge & Embargo bar."""
    fig, ax = setup_3b1b_canvas(
        title="窗口重叠自相关与隔离带",
        subtitle="4/5 = 0.80 重叠 · Purge & Embargo",
    )
    fig.subplots_adjust(top=0.83, bottom=0.10, left=0.08, right=0.95)
    ax.grid(False)
    for sp in ax.spines.values():
        sp.set_visible(False)
    ax.set_xticks([])
    ax.set_yticks([])

    # Draw 5x5 grid in upper area: x in [1.0, 6.0], y in [2.2, 7.2]
    ax.set_xlim(0.0, 8.2)
    ax.set_ylim(0.0, 7.8)

    for row in range(5):
        for col in range(5):
            # Shared diagonal blocks (indices 1..4 on main diagonal)
            is_shared = (row == col) and (row >= 1)
            is_diag0 = (row == 0) and (col == 0)
            fc = GOLD if is_shared else (BLUE if is_diag0 else "#1c2436")
            alpha = 0.88 if is_shared else (0.45 if is_diag0 else 0.75)
            rect = Rectangle(
                (1.5 + col * 0.95, 6.1 - row * 0.95),
                0.88,
                0.88,
                facecolor=fc,
                edgecolor=BG_3B1B,
                linewidth=1.5,
                alpha=alpha,
            )
            ax.add_patch(rect)
            if is_shared:
                ax.text(
                    1.5 + col * 0.95 + 0.44,
                    6.1 - row * 0.95 + 0.44,
                    f"d{col+1}",
                    color="#0f141e",
                    fontsize=9.5,
                    fontweight="bold",
                    ha="center",
                    va="center",
                )

    ax.text(6.65, 4.7, "4/5 = 0.80\n重叠自相关", color=GOLD, fontsize=11.5, fontweight="bold", ha="left", va="center")

    # Bottom Purge & Embargo isolation bar (y in [0.4, 1.3])
    segments = [
        (0.4, 2.8, BLUE, "训练集"),
        (3.2, 1.1, UP, "Purge 5天"),
        (4.3, 0.9, GOLD, "Embargo"),
        (5.2, 2.5, DOWN, "测试集"),
    ]
    for sx, sw, scol, slbl in segments:
        bar = FancyBboxPatch(
            (sx, 0.45),
            sw - 0.06,
            0.78,
            boxstyle="round,pad=0.03",
            facecolor=scol,
            edgecolor="none",
            alpha=0.85,
        )
        ax.add_patch(bar)
        ax.text(
            sx + (sw - 0.06) / 2,
            0.84,
            slbl,
            color="#ffffff",
            fontsize=9.5,
            fontweight="bold",
            ha="center",
            va="center",
        )

    return save_fig(fig, FIG_DIR / "atlas_043_autocorr_grid_and_purge.png")


def build_all() -> list[Path]:
    """Generate all 11 figures (atlas_033 to atlas_043) and return their Paths."""
    builders = [
        build_033,
        build_034,
        build_035,
        build_036,
        build_037,
        build_038,
        build_039,
        build_040,
        build_041,
        build_042,
        build_043,
    ]
    return [fn() for fn in builders]


if __name__ == "__main__":
    for p in build_all():
        print(p)
