"""Batch 06 (atlas_054 .. atlas_065): Ch 2.3 Paired FHS & Period 1/2 Multi-K-Lines.

Generates 12 crisp single-concept PNGs into `docs/figures/`:
- atlas_054_9_quantiles_vs_300_bars.png
- atlas_055_tv_t5_ewma_ruler.png
- atlas_056_normalization_divide_scale.png
- atlas_057_500_kline_library_strip.png
- atlas_058_with_replacement_drop.png
- atlas_059_same_day_locked_bundle.png
- atlas_060_period1_diverse_tv_klines.png
- atlas_061_denorm_magnifying_stretch.png
- atlas_062_period1_to_period2_10d_tv_klines.png
- atlas_063_deep_itm_crash_kline.png
- atlas_064_mult_iv_vs_overwrite_cliff.png
- atlas_065_300_paths_to_matrix.png
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Rectangle

from scripts.visual_atlas.tv_engine import (
    BG,
    BLUE,
    DOWN,
    FIG_DIR,
    GOLD,
    GRID,
    MUTED,
    MUTED_3B1B,
    ROOT_DIR,
    TEXT,
    TEXT_3B1B,
    UP,
    draw_tv_kline,
    load_nav_510880,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
    synthesize_ohlcv_from_closes,
)


def _load_fhs_6scenarios_real() -> dict:
    """Load real 6-scenario FHS anchor data from real_data_bundle.json."""
    bundle_path = ROOT_DIR / "scripts" / "html_atlas" / "real_data_bundle.json"
    with bundle_path.open("r", encoding="utf-8") as f:
        return json.load(f)["fhs_6scenarios_real"]


def _synth_pattern(
    start_price: float,
    daily_rets: np.ndarray,
    seed: int = 42,
    vol_base: float = 1.5e8,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build OHLCV for a 5-day or 10-day return pattern starting at `start_price`."""
    closes = start_price * np.cumprod(1.0 + np.asarray(daily_rets, dtype=np.float64))
    o, h, l, c, v = synthesize_ohlcv_from_closes(closes, seed=seed, vol_base=vol_base)
    # Ensure first open reflects day-0 move cleanly
    o[0] = start_price
    for i in range(1, len(c)):
        o[i] = c[i - 1] * (1.0 + (o[i] - c[i - 1]) * 0.25 / max(c[i - 1], 1e-6))
    h = np.maximum(h, np.maximum(o, c))
    l = np.minimum(l, np.minimum(o, c))
    return o, h, l, c, v


def build_atlas_054() -> Path:
    """9 分位点粗砖块 vs 300 情景细柱."""
    fig, (ax1, ax2) = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        nrows=1,
        ncols=2,
        title="9 分位点粗砖块 vs 300 情景细柱",
        subtitle="11.1% 粗粒度切不出 5% 尾部 · 300 情景精确切出最左 15 根",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.06, right=0.97, wspace=0.16)

    rng = np.random.default_rng(54)
    samples = np.sort(rng.normal(0.002, 0.032, 300))
    samples[:15] -= np.linspace(0.045, 0.012, 15)

    # Left: 9 quantile bricks (each 11.1%)
    q_vals = [float(np.mean(samples[i * 33 : (i + 1) * 33])) * 100 for i in range(9)]
    x9 = np.arange(9)
    cols9 = [DOWN if v < 0 else UP for v in q_vals]
    bars = ax1.bar(x9, q_vals, width=0.82, color=cols9, alpha=0.85, edgecolor=TEXT_3B1B, linewidth=0.8)
    bars[0].set_edgecolor(GOLD)
    bars[0].set_linewidth(2.0)

    ax1.axhline(0.0, color=MUTED_3B1B, linewidth=0.9)
    # 5% cut line falls inside brick #0 (at 5/11.1 = 0.45 of brick width)
    cut_x = -0.41 + 0.82 * (5.0 / 11.1)
    ax1.plot([cut_x, cut_x], [q_vals[0] - 0.6, max(q_vals) * 1.45], color=GOLD, linestyle="--", linewidth=1.8, zorder=5)
    ax1.text(
        cut_x + 0.15,
        max(q_vals) * 0.72,
        "5% 切线\n切不出!",
        color=GOLD,
        fontsize=10.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.3", "facecolor": "#1e293b", "edgecolor": GOLD, "lw": 1.2},
    )
    ax1.text(0, q_vals[0] - 1.3, "每格 11.1%", ha="center", va="top", color=TEXT_3B1B, fontsize=9.0, fontweight="bold")
    ax1.set_xticks(x9)
    ax1.set_xticklabels([f"Q{i+1}" for i in range(9)], color=MUTED_3B1B)
    ax1.set_ylabel("5 日收益 (%)", color=TEXT_3B1B)
    ax1.set_title("9 分位点 (粗砖块)", loc="left", color=TEXT_3B1B, fontsize=11.5, fontweight="bold", pad=8)
    ax1.set_ylim(min(samples) * 100 * 1.18, max(samples) * 100 * 1.20)

    # Right: 300 thin scenario bars
    s_pct = samples * 100.0
    x300 = np.arange(300)
    cols300 = [DOWN if i < 15 else ("#475569" if v < 0 else "#64748b") for i, v in enumerate(s_pct)]
    ax2.bar(x300, s_pct, width=1.0, color=cols300, linewidth=0)
    ax2.axhline(0.0, color=MUTED_3B1B, linewidth=0.9)
    ax2.axvline(14.5, color=GOLD, linestyle="--", linewidth=1.8, zorder=5)
    ax2.axvspan(-0.5, 14.5, color=DOWN, alpha=0.16)
    ax2.text(
        22,
        min(s_pct) * 0.78,
        "15 根 = 5.0%\n精确尾部",
        color=GOLD,
        fontsize=10.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.3", "facecolor": "#1e293b", "edgecolor": GOLD, "lw": 1.2},
    )
    ax2.set_xticks([0, 15, 150, 299])
    ax2.set_xticklabels(["#1", "#15", "#150", "#300"], color=MUTED_3B1B)
    ax2.set_title("300 情景分布 (细柱)", loc="left", color=TEXT_3B1B, fontsize=11.5, fontweight="bold", pad=8)
    ax2.set_ylim(ax1.get_ylim())

    return save_fig(fig, FIG_DIR / "atlas_054_9_quantiles_vs_300_bars.png")


def build_atlas_055() -> Path:
    """TradingView 级 t-14..t-5 | t-4..t 历史时间线与事前标尺 σ_{t-5}."""
    df = load_nav_510880()
    sub = df[df["date"] >= "2026-04-09"].head(15).reset_index(drop=True)
    closes = sub["unit_nav"].to_numpy()
    o, h, l, c, v = synthesize_ohlcv_from_closes(closes, seed=55, vol_base=1.8e8)
    t_labels = [f"t-{14 - i}" if i < 14 else "t" for i in range(15)]

    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.6),
        title=r"历史时间线与事前标尺 $\sigma_{t-5}$",
        subtitle="510880 真实 15 日切片 · 严守时间先后防未来泄露",
    )
    fig.subplots_adjust(top=0.81, bottom=0.12, left=0.04, right=0.90)
    draw_tv_kline(ax, o, h, l, c, v=v, dates=t_labels, max_xticks=8)

    # Vertical gold line at t-5 (index 9)
    ax.axvline(9.0, color=GOLD, linestyle="--", linewidth=2.0, zorder=6)
    ax.axvspan(9.45, 14.5, color=BLUE, alpha=0.14, zorder=1)

    y_top = ax.get_ylim()[1]
    y_bot = ax.get_ylim()[0]
    y_span = y_top - y_bot
    ax.text(
        9.0,
        y_top - 0.04 * y_span,
        r" 事前标尺 $\sigma_{t-5}$ ",
        ha="center",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color="#131722",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": GOLD, "edgecolor": "none"},
        zorder=7,
    )
    ax.text(
        12.0,
        y_top - 0.14 * y_span,
        "待测 5 日窗口",
        ha="center",
        va="top",
        fontsize=9.5,
        fontweight="bold",
        color="#93c5fd",
        bbox={"boxstyle": "round,pad=0.22", "facecolor": "#1e3a8a", "edgecolor": BLUE, "alpha": 0.85},
        zorder=7,
    )
    ax.text(
        4.0,
        y_top - 0.06 * y_span,
        "历史 10 日",
        ha="center",
        va="top",
        fontsize=9.0,
        color=MUTED,
        zorder=7,
    )
    return save_fig(fig, FIG_DIR / "atlas_055_tv_t5_ewma_ruler.png")


def build_atlas_056() -> Path:
    """归一化“除以当时尺子”视觉缩放对比."""
    fig, (ax1, ax2) = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        nrows=1,
        ncols=2,
        title="归一化“除以当时尺子”缩放对比",
        subtitle="同样 -10% 冲击 · 除以 2% 平静标尺 vs 8% 危机标尺",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.08, right=0.96, wspace=0.18)

    # Left: -10% / 2% = -5.0σ
    ax1.bar([0], [-5.0], width=0.45, color=DOWN, edgecolor=TEXT_3B1B, linewidth=1.2)
    ax1.axhline(0.0, color=MUTED_3B1B, linewidth=1.0)
    ax1.text(0, -2.5, "-5.0σ", ha="center", va="center", color="#ffffff", fontsize=15, fontweight="bold")
    ax1.text(
        0,
        0.35,
        "-10% ÷ 2% 平静标尺",
        ha="center",
        va="bottom",
        color=GOLD,
        fontsize=10.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": "#1e293b", "edgecolor": GOLD},
    )
    ax1.set_xlim(-0.8, 0.8)
    ax1.set_ylim(-5.8, 1.2)
    ax1.set_xticks([0])
    ax1.set_xticklabels(["极端巨震"], color=TEXT_3B1B, fontsize=10.5, fontweight="bold")
    ax1.set_ylabel("标准差倍数 (σ)", color=TEXT_3B1B)
    ax1.set_title("平静期冲击", loc="left", color=TEXT_3B1B, fontsize=11.5, fontweight="bold", pad=8)

    # Right: -10% / 8% = -1.25σ
    ax2.bar([0], [-1.25], width=0.45, color=DOWN, alpha=0.85, edgecolor=TEXT_3B1B, linewidth=1.2)
    ax2.axhline(0.0, color=MUTED_3B1B, linewidth=1.0)
    ax2.text(0, -1.55, "-1.25σ", ha="center", va="top", color=DOWN, fontsize=14, fontweight="bold")
    ax2.text(
        0,
        0.35,
        "-10% ÷ 8% 危机标尺",
        ha="center",
        va="bottom",
        color="#93c5fd",
        fontsize=10.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": "#1e293b", "edgecolor": BLUE},
    )
    ax2.set_xlim(-0.8, 0.8)
    ax2.set_ylim(-5.8, 1.2)
    ax2.set_xticks([0])
    ax2.set_xticklabels(["常态波动"], color=TEXT_3B1B, fontsize=10.5, fontweight="bold")
    ax2.set_title("危机期冲击", loc="left", color=TEXT_3B1B, fontsize=11.5, fontweight="bold", pad=8)

    return save_fig(fig, FIG_DIR / "atlas_056_normalization_divide_scale.png")


def build_atlas_057() -> Path:
    """500 日历史 5 日 K线档案馆."""
    df = load_nav_510880()
    n_df = len(df)
    offsets = [n_df - 520, n_df - 510, n_df - 370, n_df - 140, n_df - 20]
    card_ids = ["#1", "#2", "#142", "#388", "#500"]

    fig = plt.figure(figsize=(11.2, 5.2), dpi=200, facecolor=BG)
    fig.suptitle(
        "500 日历史 5 日 K线档案馆",
        x=0.04,
        y=0.96,
        ha="left",
        va="top",
        fontsize=13.5,
        fontweight="bold",
        color=TEXT,
    )
    fig.text(
        0.04,
        0.895,
        "连续 5 日标准波动块 · 按序号归档待抽样",
        ha="left",
        va="top",
        fontsize=9.5,
        color=MUTED,
    )

    gs = fig.add_gridspec(1, 5, left=0.03, right=0.97, top=0.77, bottom=0.12, wspace=0.28)
    for idx, (off, cid) in enumerate(zip(offsets, card_ids)):
        ax = fig.add_subplot(gs[0, idx])
        closes = df["unit_nav"].iloc[off : off + 5].to_numpy()
        o, h, l, c, v = synthesize_ohlcv_from_closes(closes, seed=57 + idx, vol_base=1.5e8)
        draw_tv_kline(
            ax,
            o,
            h,
            l,
            c,
            v=v,
            dates=["d1", "d2", "d3", "d4", "d5"],
            right_axis=False,
            show_last_price=False,
            max_xticks=3,
        )
        ax.set_yticks([])
        for sp in ax.spines.values():
            sp.set_visible(True)
            sp.set_color(GOLD if cid == "#142" else GRID)
            sp.set_linewidth(1.8 if cid == "#142" else 1.0)
        ax.set_title(cid, loc="center", pad=6, fontsize=11.0, fontweight="bold", color=GOLD if cid == "#142" else TEXT)

    # Clean ellipsis dots between cards 2->3, 3->4, 4->5
    for x_dot in [0.402, 0.598, 0.793]:
        fig.text(x_dot, 0.45, "···", ha="center", va="center", fontsize=16, fontweight="bold", color=MUTED)

    return save_fig(fig, FIG_DIR / "atlas_057_500_kline_library_strip.png")


def build_atlas_058() -> Path:
    """三层无交叉抽样与随机置换图 (500 → 300 → 300)."""
    data = _load_fhs_6scenarios_real()
    pool_start = data["pool_start_date"]
    pool_end = data["pool_end_date"]

    fig, ax = setup_3b1b_canvas(
        figsize=(11.2, 6.0),
        title="有放回抽样 + 独立随机置换 (500 → 300 → 300)",
        subtitle="第1期有放回抽300组 · 第2期对300组独立随机置换 π(s)",
    )
    fig.subplots_adjust(top=0.81, bottom=0.06, left=0.03, right=0.97)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.set_xticks([])
    ax.set_yticks([])
    ax.grid(False)
    for sp in ax.spines.values():
        sp.set_visible(False)

    bx0, bw = 27.0, 69.0

    # Left column Tier labels (zero overlap with arrows)
    tiers_meta = [
        (82.0, f"500日历史池\n({pool_start}..{pool_end})", TEXT_3B1B, "#475569"),
        (50.0, "有放回抽300组\n第1期 [t, t+5]", "#93c5fd", BLUE),
        (18.0, "对300组独立随机置换 π(s)\n第2期 [t+5, t+10]", GOLD, GOLD),
    ]
    for y_mid, txt, tc, ec in tiers_meta:
        ax.text(
            13.0,
            y_mid,
            txt,
            ha="center",
            va="center",
            color=tc,
            fontsize=9.2,
            fontweight="bold",
            bbox={"boxstyle": "round,pad=0.45", "facecolor": "#141c2b", "edgecolor": ec, "lw": 1.3},
        )

    # Three horizontal pool bars
    ax.add_patch(FancyBboxPatch((bx0, 77), bw, 10, boxstyle="round,pad=0.3", facecolor="#1e293b", edgecolor="#475569", lw=1.4))
    ax.add_patch(FancyBboxPatch((bx0, 45), bw, 10, boxstyle="round,pad=0.3", facecolor="#1e293b", edgecolor=BLUE, lw=1.4))
    ax.add_patch(FancyBboxPatch((bx0, 13), bw, 10, boxstyle="round,pad=0.3", facecolor="#1e293b", edgecolor=GOLD, lw=1.4))

    # Tier 1 -> Tier 2: Strictly monotonic non-crossing mapping
    # (#14 -> #9, #142 -> #108 & #109, #271 -> #185, #405 -> #268)
    t1_to_t2 = [
        ("#14", 14 / 500, 9 / 300, "#38bdf8", "#9"),
        ("#142", 142 / 500, 104 / 300, GOLD, "#108"),
        ("#142", 142 / 500, 114 / 300, GOLD, "#109"),
        ("#271", 271 / 500, 185 / 300, "#38bdf8", "#185"),
        ("#405", 405 / 500, 268 / 300, "#38bdf8", "#268"),
    ]

    seen_t1 = set()
    for lbl, f1, f2, col, t2_lbl in t1_to_t2:
        x1 = bx0 + bw * f1
        x2 = bx0 + bw * f2
        if lbl not in seen_t1:
            seen_t1.add(lbl)
            ax.add_patch(Rectangle((x1 - 0.65, 77), 1.3, 10, facecolor=col, edgecolor="none", zorder=4))
            ax.text(x1, 89.0, lbl, ha="center", va="bottom", color=col, fontsize=9.0, fontweight="bold")

        ax.add_patch(Rectangle((x2 - 0.55, 45), 1.1, 10, facecolor=col, edgecolor="none", zorder=4))
        if t2_lbl == "#108":
            ax.text(x2 - 1.1, 50.0, t2_lbl, ha="right", va="center", color=col, fontsize=8.5, fontweight="bold", zorder=5)
        elif t2_lbl == "#109":
            ax.text(x2 + 1.1, 50.0, t2_lbl, ha="left", va="center", color=col, fontsize=8.5, fontweight="bold", zorder=5)
        else:
            ax.text(x2 + 1.1, 50.0, t2_lbl, ha="left", va="center", color=col, fontsize=8.5, fontweight="bold", zorder=5)

        rad = 0.08 if t2_lbl == "#108" else (-0.08 if t2_lbl == "#109" else (0.04 if x2 > x1 else -0.04))
        ax.add_patch(
            FancyArrowPatch(
                (x1, 76.0),
                (x2, 56.0),
                connectionstyle=f"arc3,rad={rad}",
                arrowstyle="-|>,head_length=5,head_width=3",
                color=col,
                linewidth=2.0,
                alpha=0.92,
                zorder=3,
            )
        )

    # #142 doubled callout
    ax.text(
        bx0 + bw * (142 / 500) + 5.0,
        66.5,
        "#142 重复抽中 ×2",
        ha="left",
        va="center",
        color=GOLD,
        fontsize=9.0,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": "#1e293b", "edgecolor": GOLD},
        zorder=6,
    )

    # Tier 2 -> Tier 3: 300 -> 300 independent random permutation pi(s)
    perm_pairs = [
        (9 / 300, 242 / 300, "#38bdf8", "#242"),
        (104 / 300, 38 / 300, GOLD, "#38"),
        (114 / 300, 196 / 300, GOLD, "#196"),
        (185 / 300, 12 / 300, "#38bdf8", "#12"),
        (268 / 300, 286 / 300, "#38bdf8", "#286"),
    ]
    for f2, f3, col, t3_lbl in perm_pairs:
        x2 = bx0 + bw * f2
        x3 = bx0 + bw * f3
        ax.add_patch(Rectangle((x3 - 0.55, 13), 1.1, 10, facecolor=col, edgecolor="none", zorder=4))
        ax.text(x3, 11.2, t3_lbl, ha="center", va="top", color=col, fontsize=8.5, fontweight="bold")
        rad = -0.06 if x3 < x2 else 0.06
        ax.add_patch(
            FancyArrowPatch(
                (x2, 44.0),
                (x3, 24.0),
                connectionstyle=f"arc3,rad={rad}",
                arrowstyle="-|>,head_length=5,head_width=3",
                color=col,
                linewidth=1.8,
                linestyle="--",
                alpha=0.88,
                zorder=3,
            )
        )

    # Explicit callout at bottom
    ax.text(
        bx0 + bw * 0.5,
        3.2,
        "300→300 随机置换配对 · 绝非300抽2！",
        ha="center",
        va="center",
        color="#131722",
        fontsize=10.0,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.35", "facecolor": GOLD, "edgecolor": "none"},
        zorder=7,
    )
    return save_fig(fig, FIG_DIR / "atlas_058_with_replacement_drop.png")


def build_atlas_059() -> Path:
    """同日三维捆绑胶囊（现货 + 期货 + 期权隐波）."""
    fig, (ax1, ax2) = setup_3b1b_canvas(
        figsize=(10.5, 5.2),
        nrows=1,
        ncols=2,
        title="同日三维捆绑胶囊 (现货 + 期货 + 隐波)",
        subtitle="同一天联动抽取保住对冲相关性 · 错位混搭即失效",
    )
    fig.subplots_adjust(top=0.80, bottom=0.10, left=0.05, right=0.95, wspace=0.14)

    for ax in (ax1, ax2):
        ax.set_xlim(0, 100)
        ax.set_ylim(0, 100)
        ax.set_xticks([])
        ax.set_yticks([])
        ax.grid(False)
        for sp in ax.spines.values():
            sp.set_visible(False)

    # Left: Locked bundle
    cap = FancyBboxPatch((8, 16), 84, 68, boxstyle="round,pad=2.5,rounding_size=8", facecolor="#162032", edgecolor=GOLD, lw=2.2)
    ax1.add_patch(cap)
    ax1.text(50, 91, "同日锁定 #142", ha="center", va="center", color=GOLD, fontsize=11.5, fontweight="bold")

    items_ok = [
        (64, "现货", "-3.2%", DOWN),
        (43, "期货", "-3.5%", DOWN),
        (22, "隐波", "+4.8%", UP),
    ]
    for y0, name, val, col in items_ok:
        box = FancyBboxPatch((16, y0), 68, 14, boxstyle="round,pad=1.0", facecolor="#0f172a", edgecolor=col, lw=1.4)
        ax1.add_patch(box)
        ax1.text(24, y0 + 7, f"#142  {name}", ha="left", va="center", color=TEXT_3B1B, fontsize=10.5, fontweight="bold")
        ax1.text(78, y0 + 7, val, ha="right", va="center", color=col, fontsize=11.5, fontweight="bold")
    ax1.text(50, 6, "对冲同步 · 相关性完整", ha="center", va="center", color="#86efac", fontsize=10.0, fontweight="bold")

    # Right: Broken mismatch
    cap_bad = FancyBboxPatch((8, 16), 84, 68, boxstyle="round,pad=2.5,rounding_size=8", facecolor="#1f1620", edgecolor=UP, lw=2.0, linestyle="--")
    ax2.add_patch(cap_bad)
    ax2.text(50, 91, "× 错位混搭", ha="center", va="center", color=UP, fontsize=11.5, fontweight="bold")

    items_bad = [
        (64, "#142 现货", "-3.2%", DOWN),
        (43, "#089 期货", "+1.1%", UP),
        (22, "#310 隐波", "-2.0%", DOWN),
    ]
    for y0, name, val, col in items_bad:
        box = FancyBboxPatch((16, y0), 68, 14, boxstyle="round,pad=1.0", facecolor="#0f172a", edgecolor="#475569", lw=1.2)
        ax2.add_patch(box)
        ax2.text(24, y0 + 7, name, ha="left", va="center", color=TEXT_3B1B, fontsize=10.5, fontweight="bold")
        ax2.text(78, y0 + 7, val, ha="right", va="center", color=col, fontsize=11.5, fontweight="bold")
    ax2.text(50, 50, "×", ha="center", va="center", color=UP, fontsize=44, alpha=0.45, fontweight="bold")
    ax2.text(50, 6, "现货配错天 · 对冲失效", ha="center", va="center", color=UP, fontsize=10.0, fontweight="bold")

    return save_fig(fig, FIG_DIR / "atlas_059_same_day_locked_bundle.png")


def build_atlas_060() -> Path:
    """未来第一期 [t+1..t+5] 6个真实情景 TradingView 5 日 K线画廊."""
    data = _load_fhs_6scenarios_real()
    anchor_date = data["anchor_date"]
    s_t_spot = float(data["s_t_spot"])
    sig_spot = float(data["sigma_hat_spot"]) * 100.0
    sig_50 = float(data["sigma_hat_50"]) * 100.0
    scenarios = data["scenarios"]

    fig, axes = setup_tv_canvas(
        figsize=(11.8, 6.6),
        nrows=2,
        ncols=3,
        title="第一期 [t+1..t+5] 六大真实情景 5 日 K线",
        subtitle=f"锚定 {anchor_date} (S_t={s_t_spot:.3f} · σ_spot={sig_spot:.2f}%, σ_50={sig_50:.2f}%)",
    )
    fig.subplots_adjust(top=0.81, bottom=0.07, left=0.03, right=0.95, hspace=0.38, wspace=0.22)

    for ax, sc in zip(axes.ravel(), scenarios):
        ohlc = sc["scaled_ohlc_spot"]
        o = np.array([bar["open"] for bar in ohlc], dtype=np.float64)
        h = np.array([bar["high"] for bar in ohlc], dtype=np.float64)
        l = np.array([bar["low"] for bar in ohlc], dtype=np.float64)
        c = np.array([bar["close"] for bar in ohlc], dtype=np.float64)
        dates_short = [d[5:] for d in sc["dates"]]

        draw_tv_kline(
            ax,
            o,
            h,
            l,
            c,
            v=None,
            dates=dates_short,
            title=f"{sc['label']} ({sc['dates'][0]})",
            right_axis=True,
            show_last_price=True,
            max_xticks=5,
        )
        yb, yt = ax.get_ylim()
        ax.set_ylim(yb, yt + 0.10 * (yt - yb))
        ax.axhline(s_t_spot, color=MUTED, linestyle=":", linewidth=0.9, alpha=0.65, zorder=2)

        r1_pct = float(sc["r1_spot_scaled"]) * 100.0
        z_val = float(sc["z_spot"])
        badge_col = UP if r1_pct >= 0 else DOWN
        ax.text(
            0.03,
            0.95,
            f"Z={z_val:+.2f}σ  r1={r1_pct:+.2f}%",
            transform=ax.transAxes,
            ha="left",
            va="top",
            fontsize=8.1,
            fontweight="bold",
            color="#ffffff",
            bbox={"boxstyle": "round,pad=0.20", "facecolor": "#131722", "edgecolor": badge_col, "alpha": 0.92, "lw": 1.1},
            zorder=8,
        )

    return save_fig(fig, FIG_DIR / "atlas_060_period1_diverse_tv_klines.png")


def build_atlas_061() -> Path:
    """反归一化“放大镜”缩放效果 (真实情景 6 · 危机同步暴跌)."""
    data = _load_fhs_6scenarios_real()
    sc6 = data["scenarios"][5]
    anchor_date = data["anchor_date"]
    s_t_spot = float(data["s_t_spot"])
    c0_hist = float(sc6["c0_spot"])

    o1 = np.array(sc6["opens_spot"], dtype=np.float64)
    h1 = np.array(sc6["highs_spot"], dtype=np.float64)
    l1 = np.array(sc6["lows_spot"], dtype=np.float64)
    c1 = np.array(sc6["closes_spot"], dtype=np.float64)

    ohlc2 = sc6["scaled_ohlc_spot"]
    o2 = np.array([bar["open"] for bar in ohlc2], dtype=np.float64)
    h2 = np.array([bar["high"] for bar in ohlc2], dtype=np.float64)
    l2 = np.array([bar["low"] for bar in ohlc2], dtype=np.float64)
    c2 = np.array([bar["close"] for bar in ohlc2], dtype=np.float64)

    dates_hist = [d[5:] for d in sc6["dates"]]
    dates_fut = [f"d{i+1}" for i in range(5)]

    fig, (ax1, ax2) = setup_tv_canvas(
        figsize=(11.0, 5.6),
        nrows=1,
        ncols=2,
        title="反归一化“放大镜”缩放对比 · 情景 6 危机同步暴跌",
        subtitle=f"{sc6['dates'][0]}..{sc6['dates'][-1]} 历史模板 → 锚定 {anchor_date} 预测放大 (统一纵轴)",
    )
    fig.subplots_adjust(top=0.80, bottom=0.10, left=0.04, right=0.93, wspace=0.18)

    r5_pct = float(sc6["r5_spot"]) * 100.0
    sig_ex = float(sc6["sigma_ex_spot"]) * 100.0
    z_val = float(sc6["z_spot"])
    sig_hat = float(sc6["sigma_hat_spot"]) * 100.0
    r1_pct = float(sc6["r1_spot_scaled"]) * 100.0

    draw_tv_kline(
        ax1,
        o1,
        h1,
        l1,
        c1,
        v=None,
        dates=dates_hist,
        title=f"历史原始5日 ({r5_pct:+.2f}% ÷ σ(t-5)={sig_ex:.2f}% = {z_val:+.2f}σ)",
        show_last_price=True,
    )
    draw_tv_kline(
        ax2,
        o2,
        h2,
        l2,
        c2,
        v=None,
        dates=dates_fut,
        title=f"× 今日Chronos预测 {sig_hat:.2f}% → {r1_pct:+.2f}%",
        show_last_price=True,
    )

    # Lock both panels to the exact same y-axis scale covering both series
    y_lo = min(float(np.min(l1)), float(np.min(l2)))
    y_hi = max(float(np.max(h1)), float(np.max(h2)), s_t_spot)
    pad = 0.14 * (y_hi - y_lo)
    shared_ylim = (y_lo - pad, y_hi + pad)
    ax1.set_ylim(shared_ylim)
    ax2.set_ylim(shared_ylim)

    ax1.axhline(c0_hist, color=MUTED, linestyle=":", linewidth=1.0, alpha=0.75)
    ax2.axhline(s_t_spot, color=MUTED, linestyle=":", linewidth=1.0, alpha=0.75)

    stretch = abs(r1_pct / r5_pct)
    ax1.text(
        0.04,
        0.94,
        f"原始跌幅 {r5_pct:+.2f}%",
        transform=ax1.transAxes,
        ha="left",
        va="top",
        color=TEXT,
        fontsize=9.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": "#131722", "edgecolor": MUTED},
        zorder=8,
    )
    ax2.text(
        0.04,
        0.94,
        f"{stretch:.1f}× 放大冲击 ({r1_pct:+.2f}%)",
        transform=ax2.transAxes,
        ha="left",
        va="top",
        color=GOLD,
        fontsize=9.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.25", "facecolor": "#131722", "edgecolor": GOLD},
        zorder=8,
    )

    return save_fig(fig, FIG_DIR / "atlas_061_denorm_magnifying_stretch.png")


def build_atlas_062() -> Path:
    """未来第一期 → 第二期 [t+6..t+10] 4条真实 10 日 TradingView K线接力画廊."""
    data = _load_fhs_6scenarios_real()
    scenarios = data["scenarios"]
    # Highlighted 4 scenarios: 情景1 (+ #142), 情景3 (+ #219), 情景5 (+ #264), 情景6 (+ #178)
    selected = [scenarios[0], scenarios[2], scenarios[4], scenarios[5]]
    tte = int(data["opt_tte_days_t"])
    roll_soon = bool(data["roll_soon"])

    fig, axes = setup_tv_canvas(
        figsize=(11.6, 6.8),
        nrows=2,
        ncols=2,
        title="第一期 → 第二期 [t+6..t+10] 真实 10 日 K线接力",
        subtitle="蓝区: 第一期 [d1..d5] · 金区: 第二期置换配对 [d6..d10]",
    )
    fig.subplots_adjust(top=0.80, bottom=0.07, left=0.03, right=0.93, hspace=0.36, wspace=0.20)

    # roll_soon=True (tte=8 <= 10) 次月切换 badge at top-right of figure
    if roll_soon:
        fig.text(
            0.96,
            0.955,
            f"roll_soon=True (tte={tte} ≤ 10) 次月切换",
            ha="right",
            va="top",
            fontsize=9.2,
            fontweight="bold",
            color="#131722",
            bbox={"boxstyle": "round,pad=0.3", "facecolor": GOLD, "edgecolor": "none"},
        )

    d_labels = [f"d{i+1}" for i in range(10)]
    for ax, sc in zip(axes.ravel(), selected):
        p1_ohlc = sc["scaled_ohlc_spot"]
        p2_ohlc = sc["p2_scaled_ohlc_spot"]
        chain = p1_ohlc + p2_ohlc
        o = np.array([bar["open"] for bar in chain], dtype=np.float64)
        h = np.array([bar["high"] for bar in chain], dtype=np.float64)
        l = np.array([bar["low"] for bar in chain], dtype=np.float64)
        c = np.array([bar["close"] for bar in chain], dtype=np.float64)

        perm_idx = int(sc["perm_target_idx"])
        p1_ret = float(sc["r1_spot_scaled"]) * 100.0
        p2_ret = float(sc["p2_r_spot"]) * 100.0
        title_str = f"{sc['label']} + #{perm_idx} ({sc['p2_label']})"

        draw_tv_kline(ax, o, h, l, c, v=None, dates=d_labels, title=title_str, right_axis=True, show_last_price=True, max_xticks=5)
        yb, yt = ax.get_ylim()
        ax.set_ylim(yb, yt + 0.10 * (yt - yb))
        ax.axvspan(-0.5, 4.5, color=BLUE, alpha=0.11, zorder=1)
        ax.axvspan(4.5, 9.5, color=GOLD, alpha=0.11, zorder=1)
        ax.axvline(4.5, color=GOLD, linestyle="--", linewidth=1.4, zorder=5)

        ax.text(
            0.03,
            0.94,
            f"P1: {p1_ret:+.1f}%  →  P2: {p2_ret:+.1f}%",
            transform=ax.transAxes,
            ha="left",
            va="top",
            fontsize=8.3,
            fontweight="bold",
            color=TEXT,
            bbox={"boxstyle": "round,pad=0.22", "facecolor": "#131722", "edgecolor": GOLD, "alpha": 0.90, "lw": 1.0},
            zorder=8,
        )

    return save_fig(fig, FIG_DIR / "atlas_062_period1_to_period2_10d_tv_klines.png")


def build_atlas_063() -> Path:
    """深度实值看跌期权产生场景."""
    # Crash from 3.10 -> 2.60 over 15 days
    rets = np.array(
        [-0.005, -0.012, -0.008, -0.018, -0.022, -0.015, -0.025, -0.010, -0.020, -0.016, -0.012, -0.018, -0.008, -0.006, 0.002]
    )
    o, h, l, c, v = _synth_pattern(3.10, rets, seed=63, vol_base=2.2e8)
    # Rescale exactly so start=3.10 and end=2.60
    scale = (2.60 - 3.10) / (c[-1] - 3.10)
    o = 3.10 + (o - 3.10) * scale
    h = 3.10 + (h - 3.10) * scale
    l = 3.10 + (l - 3.10) * scale
    c = 3.10 + (c - 3.10) * scale

    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.6),
        title="深度实值看跌期权产生场景",
        subtitle="标的暴跌 3.10 → 2.60 · 旧行权价 K=3.10 高悬上方",
    )
    fig.subplots_adjust(top=0.81, bottom=0.12, left=0.04, right=0.90)
    draw_tv_kline(ax, o, h, l, c, v=v, dates=[f"d{i}" for i in range(1, 16)], max_xticks=8)

    # Expand top slightly to show K=3.10 clearly above
    yb, yt = ax.get_ylim()
    ax.set_ylim(yb, max(yt, 3.18))
    ax.axhline(3.10, color=GOLD, linestyle="--", linewidth=2.0, zorder=6)
    ax.text(0.5, 3.115, "旧行权价 K = 3.10", color=GOLD, fontsize=10.5, fontweight="bold", zorder=7)

    # Vertical arrow showing deep ITM gap
    ax.annotate(
        "",
        xy=(14.0, 3.10),
        xytext=(14.0, 2.60),
        arrowprops={"arrowstyle": "<->", "color": GOLD, "lw": 2.0},
        zorder=7,
    )
    ax.text(13.6, 2.85, "深度实值\n(-16.1%)", ha="right", va="center", color=GOLD, fontsize=10.0, fontweight="bold")

    # Clean IV pills
    ax.text(
        1.0,
        2.68,
        "旧合约隐波 141%",
        color="#131722",
        fontsize=10.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.3", "facecolor": GOLD, "edgecolor": "none"},
        zorder=7,
    )
    ax.text(
        1.0,
        2.58,
        "当前平值隐波 88%",
        color="#ffffff",
        fontsize=10.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.3", "facecolor": BLUE, "edgecolor": "none"},
        zorder=7,
    )
    return save_fig(fig, FIG_DIR / "atlas_063_deep_itm_crash_kline.png")


def build_atlas_064() -> Path:
    """乘性比例外推 vs 错误直接覆盖断崖."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.4),
        title="乘性比例外推 vs 错误直接覆盖断崖",
        subtitle="旧合约隐波从 141% 出发 · 严防覆盖跌破理论下限",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.08, right=0.95)

    x = np.array([0, 1])
    # Smooth multiplicative path
    ax.plot(x, [141.0, 155.1], color=GOLD, linewidth=3.2, marker="o", markersize=9, zorder=5)
    # Cliff overwrite path
    ax.plot(x, [141.0, 96.8], color=UP, linewidth=3.2, linestyle="--", marker="o", markersize=9, zorder=5)

    # Theoretical floor
    ax.axhline(108.0, color="#64748b", linestyle=":", linewidth=1.8, zorder=3)
    ax.axhspan(85.0, 108.0, color=UP, alpha=0.10, zorder=1)
    ax.text(0.03, 109.5, "无套利理论下限", color=MUTED_3B1B, fontsize=9.5, fontweight="bold")

    ax.text(0.02, 143.5, "起点: 141%", color=TEXT_3B1B, fontsize=11.0, fontweight="bold")
    ax.text(
        0.98,
        158.0,
        "乘性外推: 141% × 1.10 = 155.1% (平滑)",
        ha="right",
        va="bottom",
        color=GOLD,
        fontsize=10.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.3", "facecolor": "#1e293b", "edgecolor": GOLD},
    )
    ax.text(
        0.98,
        93.5,
        "直接覆盖: 141% → 96.8% (断崖跌破下限!)",
        ha="right",
        va="top",
        color=UP,
        fontsize=10.5,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.3", "facecolor": "#1e293b", "edgecolor": UP},
    )

    ax.set_xlim(-0.08, 1.08)
    ax.set_ylim(85, 172)
    ax.set_xticks([0, 1])
    ax.set_xticklabels(["第一期 (当前)", "第二期 (外推)"], color=TEXT_3B1B, fontsize=10.5, fontweight="bold")
    ax.set_ylabel("隐含波动率 (%)", color=TEXT_3B1B)
    return save_fig(fig, FIG_DIR / "atlas_064_mult_iv_vs_overwrite_cliff.png")


def build_atlas_065() -> Path:
    """300 条 10 日路径批量 BS 重定价 → 整齐输出两张 300×2 损益矩阵 Σ_{1,t}, Σ_{2,t}."""
    fig, ax = setup_3b1b_canvas(
        figsize=(10.5, 5.2),
        title="300 条 10 日路径批量 BS 重定价",
        subtitle="第一期与第二期分别输出 300×2 损益矩阵 $\\Sigma_{1,t}$ , $\\Sigma_{2,t}$",
    )
    fig.subplots_adjust(top=0.80, bottom=0.10, left=0.04, right=0.96)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.set_xticks([])
    ax.set_yticks([])
    ax.grid(False)
    for sp in ax.spines.values():
        sp.set_visible(False)

    # Left: Fan of 10-day paths in [4, 42] x [16, 84]
    fan_box = FancyBboxPatch((4, 16), 38, 68, boxstyle="round,pad=1.0", facecolor="#141b29", edgecolor="#334155", lw=1.2)
    ax.add_patch(fan_box)
    ax.text(23, 88, "300 条 10 日路径", ha="center", va="bottom", color=TEXT_3B1B, fontsize=10.5, fontweight="bold")

    rng = np.random.default_rng(65)
    t_grid = np.linspace(6, 40, 11)
    for _ in range(45):
        rets = rng.normal(0.0, 2.8, 10)
        y_path = 50.0 + np.concatenate([[0.0], np.cumsum(rets)])
        y_path = np.clip(y_path, 19, 81)
        ax.plot(t_grid[:6], y_path[:6], color=BLUE, alpha=0.45, linewidth=0.9)
        ax.plot(t_grid[5:], y_path[5:], color=GOLD, alpha=0.45, linewidth=0.9)
    ax.axvline(23.0, ymin=0.18, ymax=0.82, color=GOLD, linestyle="--", linewidth=1.2)
    ax.text(14.5, 19, "第一期", ha="center", va="bottom", color="#93c5fd", fontsize=8.5, fontweight="bold")
    ax.text(31.5, 19, "第二期", ha="center", va="bottom", color=GOLD, fontsize=8.5, fontweight="bold")

    # Middle arrow: Batch BS Repricing
    arr = FancyArrowPatch((44, 50), (57, 50), arrowstyle="-|>,head_length=7,head_width=4", color=GOLD, linewidth=2.5)
    ax.add_patch(arr)
    ax.text(50.5, 55, "批量 BS\n重定价", ha="center", va="bottom", color=GOLD, fontsize=9.5, fontweight="bold")

    # Right: Two 300x2 matrices
    for mx, title_m, border_c in [(60, "$\\Sigma_{1,t}$ (300×2)", BLUE), (80, "$\\Sigma_{2,t}$ (300×2)", GOLD)]:
        m_box = FancyBboxPatch((mx, 16), 16, 68, boxstyle="round,pad=0.6", facecolor="#141b29", edgecolor=border_c, lw=1.6)
        ax.add_patch(m_box)
        ax.text(mx + 8, 88, title_m, ha="center", va="bottom", color=border_c if border_c == GOLD else "#93c5fd", fontsize=10.5, fontweight="bold")
        ax.text(mx + 4.2, 80, "现货", ha="center", va="center", color=TEXT_3B1B, fontsize=8.5, fontweight="bold")
        ax.text(mx + 11.8, 80, "看跌", ha="center", va="center", color=TEXT_3B1B, fontsize=8.5, fontweight="bold")
        for r in range(10):
            ry = 71 - r * 5.6
            c1 = UP if rng.random() > 0.45 else DOWN
            c2 = DOWN if c1 == UP else UP
            ax.add_patch(Rectangle((mx + 1.4, ry), 5.8, 4.2, facecolor=c1, alpha=0.72, edgecolor="none"))
            ax.add_patch(Rectangle((mx + 8.8, ry), 5.8, 4.2, facecolor=c2, alpha=0.72, edgecolor="none"))
        ax.text(mx + 8, 19, "··· 300 行 ···", ha="center", va="center", color=MUTED_3B1B, fontsize=8.0)

    return save_fig(fig, FIG_DIR / "atlas_065_300_paths_to_matrix.png")


def build_all() -> list[Path]:
    """Generate all 12 figures for Batch 06 (atlas_054 .. atlas_065)."""
    builders = [
        build_atlas_054,
        build_atlas_055,
        build_atlas_056,
        build_atlas_057,
        build_atlas_058,
        build_atlas_059,
        build_atlas_060,
        build_atlas_061,
        build_atlas_062,
        build_atlas_063,
        build_atlas_064,
        build_atlas_065,
    ]
    paths: list[Path] = []
    for fn in builders:
        p = fn()
        print(f"  [batch_06] saved {p.name}")
        paths.append(p)
    return paths


if __name__ == "__main__":
    build_all()
