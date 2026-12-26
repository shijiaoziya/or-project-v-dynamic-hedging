"""Batch 01 of the Visual Atlas (Ch 0 + Ch 1.1): atlas_001 through atlas_011."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
from matplotlib.patches import Arc, Circle, FancyArrowPatch, FancyBboxPatch, Polygon, Rectangle

from scripts.visual_atlas.tv_engine import (
    BG,
    BG_3B1B,
    BLUE,
    DOWN,
    FIG_DIR,
    GOLD,
    GRID,
    MUTED,
    MUTED_3B1B,
    PURPLE,
    TEXT,
    TEXT_3B1B,
    UP,
    draw_finviz_treemap,
    draw_tv_kline,
    load_market_panel,
    load_nav_510880,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
    synthesize_ohlcv_from_closes,
)


def _fig_001_institutional_dilemma() -> Path:
    """atlas_001: 1亿元机构红利底仓“两难天平” (3B1B visual metaphor)."""
    fig, ax = setup_3b1b_canvas(
        title="1亿元机构红利底仓 · 两难天平",
        subtitle="锁仓收息 vs 下跌敞口",
    )
    fig.subplots_adjust(top=0.84, bottom=0.06, left=0.04, right=0.96)
    ax.set_xlim(-6.0, 6.0)
    ax.set_ylim(-3.2, 3.4)
    ax.axis("off")

    # Central fulcrum triangle
    fulcrum = Polygon(
        [(-0.55, -2.35), (0.55, -2.35), (0.0, -0.85)],
        closed=True,
        facecolor="#1e293b",
        edgecolor=MUTED_3B1B,
        linewidth=1.8,
        zorder=2,
    )
    ax.add_patch(fulcrum)
    ax.plot([-2.0, 2.0], [-2.35, -2.35], color=MUTED_3B1B, linewidth=2.0, zorder=2)

    # Tilted balance beam (left side heavier / locked down)
    lx, ly = -3.4, -1.25
    rx, ry = 3.4, -0.25
    ax.plot([lx, rx], [ly, ry], color=TEXT_3B1B, linewidth=4.0, solid_capstyle="round", zorder=3)
    ax.add_patch(Circle((0.0, -0.75), 0.16, facecolor=GOLD, edgecolor=BG_3B1B, linewidth=1.5, zorder=4))

    # Left Pan: Locked 1亿红利底仓
    ax.plot([lx, lx], [ly, ly - 0.55], color=MUTED_3B1B, linewidth=1.5, zorder=2)
    left_box = FancyBboxPatch(
        (lx - 1.75, ly - 1.65),
        3.5,
        1.1,
        boxstyle="round,pad=0.12,rounding_size=0.18",
        facecolor="#172554",
        edgecolor=BLUE,
        linewidth=2.0,
        zorder=3,
    )
    ax.add_patch(left_box)
    ax.text(lx, ly - 0.92, "1亿红利底仓", ha="center", va="center", fontsize=13.5, fontweight="bold", color=TEXT_3B1B, zorder=5)
    ax.text(lx, ly - 1.36, "稳收股息 · 禁止抛售", ha="center", va="center", fontsize=10.0, color=GOLD, fontweight="bold", zorder=5)

    # Stylized padlock / chain icon above left pan
    lock_x, lock_y = lx, ly + 0.55
    ax.add_patch(Arc((lock_x, lock_y + 0.25), 0.62, 0.72, theta1=0, theta2=180, color=GOLD, linewidth=3.2, zorder=4))
    ax.add_patch(
        FancyBboxPatch(
            (lock_x - 0.42, lock_y - 0.28),
            0.84,
            0.58,
            boxstyle="round,pad=0.04,rounding_size=0.10",
            facecolor=GOLD,
            edgecolor=BG_3B1B,
            linewidth=1.5,
            zorder=5,
        )
    )
    ax.add_patch(Circle((lock_x, lock_y + 0.02), 0.08, facecolor=BG_3B1B, zorder=6))
    ax.text(lock_x, lock_y + 0.95, "锁仓约束", ha="center", va="center", fontsize=10.5, fontweight="bold", color=GOLD)

    # Right Pan: Crash risk exposure
    ax.plot([rx, rx], [ry, ry - 0.65], color=MUTED_3B1B, linewidth=1.5, zorder=2)
    right_box = FancyBboxPatch(
        (rx - 1.75, ry - 1.75),
        3.5,
        1.1,
        boxstyle="round,pad=0.12,rounding_size=0.18",
        facecolor="#0f2f2b",
        edgecolor=DOWN,
        linewidth=2.0,
        zorder=3,
    )
    ax.add_patch(right_box)
    ax.text(rx, ry - 1.02, "暴跌风险", ha="center", va="center", fontsize=13.5, fontweight="bold", color=TEXT_3B1B, zorder=5)
    ax.text(rx, ry - 1.46, "净值腰斩", ha="center", va="center", fontsize=10.5, color=DOWN, fontweight="bold", zorder=5)

    # Stylized lightning / crash arrow above right pan
    bolt = Polygon(
        [(rx + 0.15, ry + 1.85), (rx - 0.35, ry + 0.95), (rx + 0.05, ry + 0.95), (rx - 0.25, ry + 0.20),
         (rx + 0.45, ry + 1.15), (rx + 0.05, ry + 1.15)],
        closed=True,
        facecolor=DOWN,
        edgecolor="#a7f3d0",
        linewidth=1.0,
        zorder=5,
    )
    ax.add_patch(bolt)
    ax.text(rx, ry + 2.15, "下行冲击", ha="center", va="center", fontsize=10.5, fontweight="bold", color=DOWN)

    return save_fig(fig, FIG_DIR / "atlas_001_institutional_dilemma.png")


def _fig_002_etf_510880_treemap() -> Path:
    """atlas_002: 上证红利ETF (510880) 16只重仓成分股权重热力图."""
    items = [
        ("中国神华", 4.2, 2.35),
        ("中远海控", 3.9, 3.10),
        ("陕西煤业", 3.6, 1.85),
        ("中国石化", 3.3, -1.20),
        ("农业银行", 3.1, 1.15),
        ("建设银行", 3.0, 0.95),
        ("工商银行", 2.9, -0.65),
        ("中国银行", 2.8, 0.80),
        ("交通银行", 2.7, -0.90),
        ("中国石油", 2.6, -1.85),
        ("大秦铁路", 2.5, 1.40),
        ("招商银行", 2.4, -2.40),
        ("南京银行", 2.2, 1.60),
        ("唐山港", 2.1, -0.45),
        ("海澜之家", 2.0, -2.75),
        ("兴业银行", 1.9, 1.05),
    ]
    fig, ax = setup_tv_canvas(
        title="510880 上证红利ETF 成分股权重热力图（示意日）",
        subtitle="面积 = 成分权重 · 红涨绿跌",
    )
    fig.subplots_adjust(top=0.84, bottom=0.04, left=0.03, right=0.97)
    draw_finviz_treemap(ax, items, vlim=3.5)
    # Ensure even the smallest tile (兴业银行) displays its normalized weight % consistently
    total_w = sum(w for _, w, _ in items)
    wt_map = {name: f"{w / total_w * 100:.1f}%" for name, w, _ in items}
    ret_map = {name: f"{ret:+.2f}%" for name, _, ret in items}
    for txt in ax.texts:
        s = txt.get_text()
        name = s.split("\n", 1)[0]
        if name in wt_map and wt_map[name] not in s:
            txt.set_text(f"{name}\n{wt_map[name]}  {ret_map[name]}")
            txt.set_fontsize(max(6.8, txt.get_fontsize() * 0.92))
    return save_fig(fig, FIG_DIR / "atlas_002_etf_510880_treemap.png")


def _fig_003_four_regimes_tv_kline() -> Path:
    """atlas_003: 510880 真实历史 2018–2026 四大周期 TradingView K线全景."""
    nav = load_nav_510880().sort_values("date").copy()
    sub = nav[(nav["date"] >= "2018-01-01") & (nav["date"] <= "2026-03-26")].set_index("date")
    res = sub["nav"].resample("3W").last().dropna()
    dates = res.index.tolist()
    closes = res.to_numpy(dtype=np.float64)
    o, h, l, c, v = synthesize_ohlcv_from_closes(closes, seed=2018, vol_base=1.5e8)

    fig, ax = setup_tv_canvas(
        title="510880 全收益净值 · 2018–2026 四大周期",
        subtitle="3周线 K线全景 · 红涨绿跌",
    )
    fig.subplots_adjust(top=0.83, bottom=0.11, left=0.04, right=0.90)
    draw_tv_kline(ax, o, h, l, c, v=v, dates=dates, max_xticks=8, width=0.66)

    # Map regime date boundaries to bar indices
    date_arr = pd.DatetimeIndex(dates)
    regimes = [
        ("2018-01-01", "2019-01-01", "2018熊市", DOWN),
        ("2020-01-01", "2020-09-01", "2020疫情", GOLD),
        ("2022-01-01", "2023-12-31", "2022-23震荡", BLUE),
        ("2024-01-01", "2026-03-26", "2024-26样本外", PURPLE),
    ]
    y_top = ax.get_ylim()[1]
    y_bot = ax.get_ylim()[0]
    y_label = y_bot + 0.935 * (y_top - y_bot)

    for start_s, end_s, label, col in regimes:
        i0 = int(np.searchsorted(date_arr, pd.Timestamp(start_s), side="left"))
        i1 = int(np.searchsorted(date_arr, pd.Timestamp(end_s), side="right")) - 1
        i0 = max(0, min(i0, len(dates) - 1))
        i1 = max(i0 + 1, min(i1, len(dates) - 1))
        ax.axvspan(i0 - 0.4, i1 + 0.4, color=col, alpha=0.11, zorder=0)
        ax.text(
            0.5 * (i0 + i1),
            y_label,
            label,
            ha="center",
            va="top",
            fontsize=8.5,
            fontweight="bold",
            color=col,
            bbox={"boxstyle": "round,pad=0.20", "facecolor": BG, "edgecolor": col, "linewidth": 0.9, "alpha": 0.88},
            zorder=7,
        )

    return save_fig(fig, FIG_DIR / "atlas_003_four_regimes_tv_kline.png")


def _fig_004_five_chapter_relay() -> Path:
    """atlas_004: 每日 15:00 收盘五站接力闭环 (circular relay)."""
    fig, ax = setup_3b1b_canvas(
        title="每日 15:00 收盘 · 五站接力闭环",
        subtitle="单向决策流水线",
    )
    fig.subplots_adjust(top=0.84, bottom=0.05, left=0.04, right=0.96)
    ax.set_xlim(-2.6, 2.6)
    ax.set_ylim(-2.45, 2.45)
    ax.set_aspect("equal")
    ax.axis("off")

    R = 1.68
    ax.add_patch(Circle((0, 0), R, fill=False, edgecolor="#1e293b", linewidth=3.0, linestyle="--", zorder=1))

    # Center hub
    ax.add_patch(Circle((0, 0), 0.62, facecolor="#172554", edgecolor=GOLD, linewidth=2.2, zorder=3))
    ax.text(0, 0.10, "15:00", ha="center", va="center", fontsize=14.0, fontweight="bold", color=GOLD, zorder=4)
    ax.text(0, -0.22, "收盘", ha="center", va="center", fontsize=11.0, fontweight="bold", color=TEXT_3B1B, zorder=4)

    stations = [
        ("1 标的", BLUE),
        ("2 预测", PURPLE),
        ("3 优化", UP),
        ("4 核算", GOLD),
        ("5 实证", DOWN),
    ]
    angles_deg = [90, 18, -54, -126, -198]
    coords = [(R * np.cos(np.deg2rad(a)), R * np.sin(np.deg2rad(a))) for a in angles_deg]

    for (label, col), (x, y) in zip(stations, coords):
        pill = FancyBboxPatch(
            (x - 0.62, y - 0.28),
            1.24,
            0.56,
            boxstyle="round,pad=0.06,rounding_size=0.22",
            facecolor="#162032",
            edgecolor=col,
            linewidth=2.4,
            zorder=5,
        )
        ax.add_patch(pill)
        ax.text(x, y, label, ha="center", va="center", fontsize=12.0, fontweight="bold", color=TEXT_3B1B, zorder=6)

    # Curved clockwise arrows between adjacent stations
    for i in range(5):
        a1 = np.deg2rad(angles_deg[i] - 25)
        a2 = np.deg2rad(angles_deg[(i + 1) % 5] + 25)
        p1 = (R * np.cos(a1), R * np.sin(a1))
        p2 = (R * np.cos(a2), R * np.sin(a2))
        arrow = FancyArrowPatch(
            p1,
            p2,
            connectionstyle="arc3,rad=-0.18",
            arrowstyle="-|>,head_length=7,head_width=4.5",
            color=MUTED_3B1B,
            linewidth=2.0,
            zorder=4,
        )
        ax.add_patch(arrow)

    return save_fig(fig, FIG_DIR / "atlas_004_five_chapter_relay.png")


def _fig_005_exdiv_vs_tr_tv_kline() -> Path:
    """atlas_005: 真实 510880 除息日假跌坑 vs 全收益复权连续 K线."""
    nav = load_nav_510880().sort_values("date").reset_index(drop=True)
    ex_idx = int(nav.index[nav["date"] == pd.Timestamp("2025-01-21")][0])
    win = nav.iloc[ex_idx - 18 : ex_idx + 22].reset_index(drop=True)

    tr_closes = win["nav"].to_numpy(dtype=np.float64)
    unit_raw = win["unit_nav"].to_numpy(dtype=np.float64)
    unit_scaled = unit_raw * (tr_closes[0] / unit_raw[0])
    dates = win["date"].tolist()

    o, h, l, c, v = synthesize_ohlcv_from_closes(tr_closes, seed=510880, vol_base=1.6e8)

    fig, ax = setup_tv_canvas(
        title="510880 除息日假跌坑 vs 全收益连续K线",
        subtitle="2025-01 真实切片 · 全收益K线 vs 单位净值虚线",
    )
    fig.subplots_adjust(top=0.83, bottom=0.11, left=0.04, right=0.90)
    draw_tv_kline(ax, o, h, l, c, v=v, dates=dates, max_xticks=6)

    # Expand y-limits cleanly if unit_scaled dips below p_min
    ymin, ymax = ax.get_ylim()
    u_min = float(np.min(unit_scaled))
    if u_min < ymin + 0.16 * (ymax - ymin):
        span = ymax - u_min
        ax.set_ylim(u_min - 0.18 * span, ymax + 0.04 * span)

    x = np.arange(len(win), dtype=np.float64)
    ax.plot(x, unit_scaled, color=GOLD, linestyle="--", linewidth=2.2, label="单位净值（除息）", zorder=6)

    # Highlight the ex-div drop at index 18
    ex_pos = 18
    ax.axvline(ex_pos, color=GOLD, linestyle=":", linewidth=1.1, alpha=0.75, zorder=2)
    ax.annotate(
        "除息假跌坑 -4.5%",
        xy=(ex_pos, unit_scaled[ex_pos]),
        xytext=(ex_pos + 3.5, unit_scaled[ex_pos] - 0.045),
        fontsize=9.5,
        fontweight="bold",
        color=GOLD,
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.6},
        bbox={"boxstyle": "round,pad=0.22", "facecolor": BG, "edgecolor": GOLD, "linewidth": 1.0},
        zorder=8,
    )
    ax.legend(loc="upper left", frameon=True, facecolor=BG, edgecolor=GRID, labelcolor=TEXT, fontsize=8.5)

    return save_fig(fig, FIG_DIR / "atlas_005_exdiv_vs_tr_tv_kline.png")


def _fig_006_compounding_drag_bars() -> Path:
    """atlas_006: +2% 后 -2% 复利不对称损耗."""
    fig, ax = setup_3b1b_canvas(
        title="复利不对称损耗 · +2% 后 -2%",
        subtitle="100.00 → 102.00 → 99.96",
    )
    fig.subplots_adjust(top=0.83, bottom=0.12, left=0.08, right=0.95)

    labels = ["起点", "+2%", "-2%"]
    vals = [100.00, 102.00, 99.96]
    cols = [BLUE, UP, DOWN]
    x = np.arange(3)

    bars = ax.bar(x, vals, width=0.48, color=cols, edgecolor="#0f141e", linewidth=1.2, zorder=3)
    ax.axhline(100.00, color=GOLD, linestyle="--", linewidth=1.4, zorder=4)
    ax.set_ylim(98.6, 102.65)
    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=11.0, fontweight="bold", color=TEXT_3B1B)
    ax.set_ylabel("净值", color=TEXT_3B1B)

    for bar, v in zip(bars, vals):
        ax.text(
            bar.get_x() + bar.get_width() / 2.0,
            v + 0.08,
            f"{v:.2f}",
            ha="center",
            va="bottom",
            fontsize=11.5,
            fontweight="bold",
            color=TEXT_3B1B,
        )

    # Highlight the -0.04 compounding drag gap at x=2
    ax.annotate(
        "-0.04 损耗",
        xy=(2.0, 99.96),
        xytext=(1.35, 99.10),
        fontsize=10.5,
        fontweight="bold",
        color=GOLD,
        arrowprops={"arrowstyle": "->", "color": GOLD, "lw": 1.8},
        bbox={"boxstyle": "round,pad=0.24", "facecolor": "#172554", "edgecolor": GOLD, "linewidth": 1.2},
        zorder=6,
    )

    return save_fig(fig, FIG_DIR / "atlas_006_compounding_drag_bars.png")


def _fig_007_log_return_additivity() -> Path:
    """atlas_007: 对数收益率跨日首尾相接标尺."""
    fig, ax = setup_3b1b_canvas(
        title="对数收益率 · 跨日首尾相接",
        subtitle="r1 + r2 + r3 + r4 + r5 = R_5d",
    )
    fig.subplots_adjust(top=0.83, bottom=0.10, left=0.06, right=0.96)
    ax.set_xlim(-0.5, 5.5)
    ax.set_ylim(-0.4, 3.6)
    ax.axis("off")

    # 5 daily log returns (%)
    rets = [1.20, -0.50, 1.40, 0.80, -0.40]
    tags = ["r1", "r2", "r3", "r4", "r5"]
    cum = np.concatenate([[0.0], np.cumsum(rets)])

    # Top row: 5 mini candles representing daily moves
    base_y = 2.25
    for i, (r, tag) in enumerate(zip(rets, tags)):
        cx = i + 0.5
        col = UP if r >= 0 else DOWN
        h_bar = max(abs(r) * 0.45, 0.16)
        y0 = base_y if r >= 0 else base_y - h_bar
        ax.plot([cx, cx], [y0 - 0.14, y0 + h_bar + 0.14], color=col, linewidth=1.6, zorder=2)
        ax.add_patch(Rectangle((cx - 0.18, y0), 0.36, h_bar, facecolor=col, edgecolor=col, zorder=3))
        ax.text(cx, base_y + 0.92, f"{tag}: {r:+.1f}%", ha="center", va="center", fontsize=10.0, fontweight="bold", color=col)

    # Bottom row: additive horizontal ruler
    ruler_y = 0.65
    scale = 4.6 / max(cum.max(), 2.5)
    x_start = 0.35
    ax.plot([x_start, x_start + cum[-1] * scale + 0.4], [ruler_y, ruler_y], color=MUTED_3B1B, linewidth=1.2, zorder=1)

    for i, (r, tag) in enumerate(zip(rets, tags)):
        x0 = x_start + cum[i] * scale
        x1 = x_start + cum[i + 1] * scale
        col = UP if r >= 0 else DOWN
        y_off = 0.20 if r >= 0 else -0.20
        ax.add_patch(
            FancyArrowPatch(
                (x0, ruler_y + y_off),
                (x1, ruler_y + y_off),
                arrowstyle="-|>,head_length=7,head_width=4",
                color=col,
                linewidth=2.6,
                zorder=4,
            )
        )
        ax.text(
            0.5 * (x0 + x1),
            ruler_y + y_off + (0.26 if r >= 0 else -0.26),
            f"{tag} ({r:+.1f}%)",
            ha="center",
            va="center",
            fontsize=8.5,
            fontweight="bold",
            color=col,
            bbox={"boxstyle": "round,pad=0.12", "facecolor": BG_3B1B, "edgecolor": "none", "alpha": 0.95},
            zorder=6,
        )

    # Total R_5d bracket (keep vertical dotted guides below the top arrow labels)
    x_end = x_start + cum[-1] * scale
    ax.plot([x_start, x_start], [ruler_y - 0.42, ruler_y + 0.14], color=GOLD, linewidth=1.4, linestyle=":", zorder=2)
    ax.plot([x_end, x_end], [ruler_y - 0.42, ruler_y + 0.14], color=GOLD, linewidth=1.4, linestyle=":", zorder=2)
    ax.text(
        0.5 * (x_start + x_end),
        -0.12,
        f"R_5d = {cum[-1]:+.2f}%",
        ha="center",
        va="center",
        fontsize=12.0,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.25", "facecolor": "#172554", "edgecolor": GOLD, "linewidth": 1.4},
    )

    return save_fig(fig, FIG_DIR / "atlas_007_log_return_additivity.png")


def _fig_008_short_selling_mechanics() -> Path:
    """atlas_008: 衍生品“先卖后买”镜像赚钱机制."""
    fig, ax = setup_3b1b_canvas(
        title="衍生品镜像做空 · 先卖后买",
        subtitle="3.00 → 2.70 = +0.30",
    )
    fig.subplots_adjust(top=0.83, bottom=0.12, left=0.08, right=0.92)

    t = np.linspace(0, 10, 45)
    price = 3.00 - 0.30 * (t / 10.0) + 0.018 * np.sin(1.8 * t)
    price[0] = 3.00
    price[-1] = 2.70

    ax.plot(t, price, color=DOWN, linewidth=2.8, zorder=3)
    ax.fill_between(t, price, 2.70, color=DOWN, alpha=0.10, zorder=1)

    ax.scatter([0, 10], [3.00, 2.70], color=[GOLD, UP], s=90, zorder=5)
    ax.axhline(3.00, color=GOLD, linestyle=":", linewidth=1.2, alpha=0.8)
    ax.axhline(2.70, color=UP, linestyle=":", linewidth=1.2, alpha=0.8)

    ax.text(0.4, 3.025, "先卖 3.00", fontsize=11.0, fontweight="bold", color=GOLD, va="bottom")
    ax.text(9.6, 2.675, "后买 2.70", fontsize=11.0, fontweight="bold", color=UP, ha="right", va="top")

    # Profit arrow on the right
    ax.annotate(
        "",
        xy=(10.4, 2.70),
        xytext=(10.4, 3.00),
        arrowprops={"arrowstyle": "<->", "color": UP, "lw": 2.2},
    )
    ax.text(
        10.55,
        2.85,
        "盈利 +0.30",
        fontsize=11.5,
        fontweight="bold",
        color=UP,
        va="center",
        bbox={"boxstyle": "round,pad=0.22", "facecolor": "#172554", "edgecolor": UP, "linewidth": 1.2},
    )

    ax.set_xlim(-0.4, 12.6)
    ax.set_ylim(2.62, 3.09)
    ax.set_xlabel("交易时间", color=TEXT_3B1B)
    ax.set_ylabel("价格", color=TEXT_3B1B)
    ax.set_xticks([])

    return save_fig(fig, FIG_DIR / "atlas_008_short_selling_mechanics.png")


def _fig_009_margin_leverage_tank() -> Path:
    """atlas_009: 12% 保证金撬动 100% 名义敞口 (8.3× 杠杆)."""
    fig, ax = setup_3b1b_canvas(
        title="保证金杠杆 · 12% 撬动 100%",
        subtitle="1,200万 保证金 → 1亿元 名义敞口",
    )
    fig.subplots_adjust(top=0.84, bottom=0.06, left=0.04, right=0.96)
    ax.set_xlim(-5.5, 5.5)
    ax.set_ylim(-2.6, 3.0)
    ax.axis("off")

    # Lever fulcrum positioned to show mechanical advantage
    fx = 1.6
    fulcrum = Polygon(
        [(fx - 0.55, -2.0), (fx + 0.55, -2.0), (fx, -1.05)],
        closed=True,
        facecolor="#1e293b",
        edgecolor=MUTED_3B1B,
        linewidth=1.8,
        zorder=2,
    )
    ax.add_patch(fulcrum)
    ax.plot([-4.8, 4.8], [-2.0, -2.0], color=MUTED_3B1B, linewidth=1.8, zorder=1)

    # Lever beam tilted up on the right (lifting 1亿元)
    x_l, y_l = -4.0, -1.55
    x_r, y_r = 3.8, -0.55
    ax.plot([x_l, x_r], [y_l, y_r], color=TEXT_3B1B, linewidth=4.5, solid_capstyle="round", zorder=3)
    ax.add_patch(Circle((fx, -0.83), 0.14, facecolor=GOLD, edgecolor=BG_3B1B, linewidth=1.4, zorder=4))

    # Left small margin block: 1,200万 (12%)
    m_box = FancyBboxPatch(
        (x_l - 0.75, y_l + 0.12),
        1.5,
        0.95,
        boxstyle="round,pad=0.08,rounding_size=0.14",
        facecolor="#172554",
        edgecolor=GOLD,
        linewidth=2.2,
        zorder=4,
    )
    ax.add_patch(m_box)
    ax.text(x_l, y_l + 0.72, "1,200万", ha="center", va="center", fontsize=12.5, fontweight="bold", color=GOLD, zorder=5)
    ax.text(x_l, y_l + 0.34, "12% 保证金", ha="center", va="center", fontsize=9.5, fontweight="bold", color=TEXT_3B1B, zorder=5)

    # Downward push arrow on margin
    ax.add_patch(
        FancyArrowPatch(
            (x_l, y_l + 2.15),
            (x_l, y_l + 1.18),
            arrowstyle="-|>,head_length=9,head_width=5.5",
            color=GOLD,
            linewidth=3.0,
            zorder=5,
        )
    )

    # Right huge notional block: 1亿元 (100%)
    n_box = FancyBboxPatch(
        (x_r - 1.35, y_r + 0.15),
        2.7,
        2.1,
        boxstyle="round,pad=0.10,rounding_size=0.18",
        facecolor="#3b1620",
        edgecolor=UP,
        linewidth=2.4,
        zorder=4,
    )
    ax.add_patch(n_box)
    ax.text(x_r, y_r + 1.45, "1亿元", ha="center", va="center", fontsize=18.0, fontweight="bold", color=UP, zorder=5)
    ax.text(x_r, y_r + 0.80, "100% 名义敞口", ha="center", va="center", fontsize=10.5, fontweight="bold", color=TEXT_3B1B, zorder=5)

    # Center-top leverage badge
    ax.text(
        -0.4,
        1.75,
        "8.3× 杠杆",
        ha="center",
        va="center",
        fontsize=15.0,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.32", "facecolor": "#172554", "edgecolor": GOLD, "linewidth": 1.8},
    )

    return save_fig(fig, FIG_DIR / "atlas_009_margin_leverage_tank.png")


def _fig_010_cross_hedge_dual_tv_kline() -> Path:
    """atlas_010: 交叉对冲 510880 vs 510050 真实 TradingView 走势对比."""
    mp = load_market_panel().sort_values("date").reset_index(drop=True)
    win = mp[(mp["date"] >= "2024-07-01")].head(80).reset_index(drop=True)

    spot = win["nav_spot"].to_numpy(dtype=np.float64)
    bench = win["nav_50"].to_numpy(dtype=np.float64)
    spot_norm = spot / spot[0]
    bench_norm = bench / bench[0]
    dates = win["date"].tolist()

    o, h, l, c, v = synthesize_ohlcv_from_closes(spot_norm, seed=510050, vol_base=1.4e8)

    fig, ax = setup_tv_canvas(
        title="交叉对冲 · 510880 vs 510050 走势对比",
        subtitle="归一化净值（80交易日真实切片）",
    )
    fig.subplots_adjust(top=0.83, bottom=0.11, left=0.04, right=0.90)
    draw_tv_kline(ax, o, h, l, c, v=v, dates=dates, max_xticks=6)

    # Ensure y-axis encompasses both normalized series
    ymin, ymax = ax.get_ylim()
    b_min, b_max = float(np.min(bench_norm)), float(np.max(bench_norm))
    new_min = min(ymin, b_min - 0.03)
    new_max = max(ymax, b_max + 0.03)
    ax.set_ylim(new_min, new_max)

    x = np.arange(len(win), dtype=np.float64)
    ax.plot(x, bench_norm, color=GOLD, linewidth=2.1, label="510050 基准线", zorder=6)
    ax.plot([], [], color=UP, linewidth=4.0, label="510880 K线")
    ax.legend(loc="upper left", frameon=True, facecolor=BG, edgecolor=GRID, labelcolor=TEXT, fontsize=8.8)

    return save_fig(fig, FIG_DIR / "atlas_010_cross_hedge_dual_tv_kline.png")


def _fig_011_basis_divergence_zoom() -> Path:
    """atlas_011: 危机期交叉基差错配放大镜 (real market_panel stress window)."""
    mp = load_market_panel().sort_values("date").reset_index(drop=True)
    win = mp[(mp["date"] >= "2021-01-15") & (mp["date"] <= "2021-04-30")].reset_index(drop=True)

    spot_norm = win["nav_spot"].to_numpy(dtype=np.float64)
    bench_norm = win["nav_50"].to_numpy(dtype=np.float64)
    spot_norm = spot_norm / spot_norm[0]
    bench_norm = bench_norm / bench_norm[0]
    dates = win["date"].tolist()
    x = np.arange(len(win), dtype=np.float64)

    fig, ax = setup_tv_canvas(
        title="危机期交叉基差错配 · 放大镜",
        subtitle="2021-01 至 2021-04 真实行情 · 510880 vs 510050",
    )
    fig.subplots_adjust(top=0.83, bottom=0.11, left=0.06, right=0.95)

    ax.plot(x, spot_norm, color=UP, linewidth=2.3, label="510880 现货", zorder=4)
    ax.plot(x, bench_norm, color=BLUE, linewidth=2.3, label="510050 对冲标", zorder=4)
    ax.fill_between(x, spot_norm, bench_norm, color=GOLD, alpha=0.22, zorder=2)

    spread = spot_norm - bench_norm
    max_i = int(np.argmax(np.abs(spread)))
    mid_y = 0.5 * (spot_norm[max_i] + bench_norm[max_i])
    ax.annotate(
        "",
        xy=(max_i, spot_norm[max_i]),
        xytext=(max_i, bench_norm[max_i]),
        arrowprops={"arrowstyle": "<->", "color": GOLD, "lw": 1.8},
        zorder=5,
    )
    ax.text(
        max_i - 2.0,
        mid_y,
        f"基差漂移\n{spread[max_i]:+.1%}",
        ha="right",
        va="center",
        fontsize=9.5,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.22", "facecolor": BG, "edgecolor": GOLD, "linewidth": 1.1},
        zorder=6,
    )

    n_ticks = 6
    tick_idx = np.unique(np.linspace(0, len(win) - 1, n_ticks, dtype=int))
    ax.set_xticks(tick_idx)
    ax.set_xticklabels([dates[i].strftime("%Y-%m-%d") for i in tick_idx], color=MUTED, fontsize=8.0)
    ax.set_ylabel("归一化净值", color=TEXT)
    ax.legend(loc="upper left", frameon=True, facecolor=BG, edgecolor=GRID, labelcolor=TEXT, fontsize=8.8)

    return save_fig(fig, FIG_DIR / "atlas_011_basis_divergence_zoom.png")


def build_all() -> list[Path]:
    """Generate all 11 figures for Batch 01 (Ch 0 + Ch 1.1)."""
    builders = [
        _fig_001_institutional_dilemma,
        _fig_002_etf_510880_treemap,
        _fig_003_four_regimes_tv_kline,
        _fig_004_five_chapter_relay,
        _fig_005_exdiv_vs_tr_tv_kline,
        _fig_006_compounding_drag_bars,
        _fig_007_log_return_additivity,
        _fig_008_short_selling_mechanics,
        _fig_009_margin_leverage_tank,
        _fig_010_cross_hedge_dual_tv_kline,
        _fig_011_basis_divergence_zoom,
    ]
    paths: list[Path] = []
    for fn in builders:
        p = fn()
        print(f"  [batch_01] -> {p.name}")
        paths.append(p)
    return paths
