"""Batch 01 of the Visual Atlas (Ch 0 + Ch 1.1): atlas_001 through atlas_011."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd
from matplotlib import gridspec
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
    PANEL,
    PURPLE,
    ROOT_DIR,
    TEXT,
    TEXT_3B1B,
    UP,
    _finviz_color,
    _squarify_recursive,
    draw_tv_kline,
    load_market_panel,
    load_nav_510880,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
    synthesize_ohlcv_from_closes,
)


@lru_cache(maxsize=1)
def _load_real_bundle() -> dict:
    """Load `scripts/html_atlas/real_data_bundle.json`."""
    bundle_path = ROOT_DIR / "scripts" / "html_atlas" / "real_data_bundle.json"
    with open(bundle_path, "r", encoding="utf-8") as f:
        return json.load(f)


def _draw_treemap_50(
    ax,
    items: list[tuple[str, float, float]],
    vlim: float = 3.5,
    border_lw: float = 1.2,
    compact: bool = False,
) -> None:
    """Render a Finviz-style 50-stock treemap ensuring ALL 50 tiles are legible."""
    valid = [(str(name), float(w), float(ret)) for name, w, ret in items if float(w) > 0]
    valid.sort(key=lambda t: t[1], reverse=True)
    total_w = sum(w for _, w, _ in valid)
    norm_w = [w / total_w for _, w, _ in valid]

    W, H = 100.0, 100.0
    areas = [nw * W * H for nw in norm_w]
    rects: list[tuple[float, float, float, float]] = []
    _squarify_recursive(areas, 0.0, 0.0, W, H, rects)

    ax.set_facecolor(BG)
    ax.set_xlim(0.0, W)
    ax.set_ylim(0.0, H)
    ax.set_xticks([])
    ax.set_yticks([])
    for sp in ax.spines.values():
        sp.set_visible(False)

    for (name, w, ret), nw, (rx, ry, rw, rh) in zip(valid, norm_w, rects):
        col = _finviz_color(ret, vlim=vlim)
        ax.add_patch(
            Rectangle(
                (rx, ry),
                rw,
                rh,
                facecolor=col,
                edgecolor=BG,
                linewidth=border_lw,
            )
        )
        cx, cy = rx + 0.5 * rw, ry + 0.5 * rh
        wt_pct = nw * 100.0
        min_dim = min(rw, rh)

        if compact:
            # Side-by-side 50-stock panels: concise legible labels on every tile
            if rw >= 13.0 and rh >= 11.0:
                fs = min(8.8, max(6.2, 0.28 * min_dim))
                lbl = f"{name}\n{wt_pct:.1f}% {ret:+.1f}%"
            elif rw >= 8.5 and rh >= 7.0:
                fs = min(7.0, max(5.2, 0.25 * min_dim))
                lbl = f"{name}\n{wt_pct:.1f}%"
            else:
                fs = max(4.6, min(5.8, 0.22 * min_dim))
                lbl = f"{name[:4]}\n{wt_pct:.1f}%"
            ax.text(
                cx,
                cy,
                lbl,
                ha="center",
                va="center",
                fontsize=fs,
                fontweight="bold",
                color="#ffffff",
                linespacing=1.12,
            )
        else:
            # Full-width 50-stock canvas: show name, weight%, and return% on all 50 tiles
            if rw >= 12.0 and rh >= 10.0:
                fs = min(10.5, max(7.0, 0.30 * min_dim))
                lbl = f"{name}\n{wt_pct:.2f}%  {ret:+.2f}%"
            elif rw >= 8.0 and rh >= 7.0:
                fs = min(8.2, max(6.0, 0.26 * min_dim))
                lbl = f"{name}\n{wt_pct:.1f}% {ret:+.1f}%"
            else:
                fs = max(5.4, min(6.8, 0.24 * min_dim))
                lbl = f"{name}\n{wt_pct:.1f}%"
            ax.text(
                cx,
                cy,
                lbl,
                ha="center",
                va="center",
                fontsize=fs,
                fontweight="bold",
                color="#ffffff",
                linespacing=1.18,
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
    """atlas_002: 上证红利ETF (510880 / 000015) 全部50只成分股权重热力图."""
    bundle = _load_real_bundle()
    snap = bundle["etf_constituents"]["510880"]["snapshots"]["2026"]
    items = [(c["name"], c["weight_pct"], c["ret_pct"]) for c in snap["constituents"]]

    fig, ax = setup_tv_canvas(
        figsize=(13.5, 7.2),
        title="510880 上证红利ETF 全部50只成分股权重热力图（2026真实快照）",
        subtitle="中证指数 000015 全50只成分股 · 面积 = 真实权重(合计100%) · 红涨绿跌",
    )
    fig.subplots_adjust(top=0.86, bottom=0.03, left=0.02, right=0.98)
    _draw_treemap_50(ax, items, vlim=3.0, border_lw=1.3, compact=False)
    return save_fig(fig, FIG_DIR / "atlas_002_etf_510880_treemap.png", dpi=220)


def _fig_002b_etf_510880_vs_510050_50stocks() -> Path:
    """atlas_002b: 510880(50只) vs 510050(50只) 成分股与行业权重结构对比."""
    bundle = _load_real_bundle()
    ec = bundle["etf_constituents"]
    items_880 = [(c["name"], c["weight_pct"], c["ret_pct"]) for c in ec["510880"]["snapshots"]["2026"]["constituents"]]
    items_050 = [(c["name"], c["weight_pct"], c["ret_pct"]) for c in ec["510050"]["snapshots"]["2026"]["constituents"]]
    sec_cmp = ec["sector_comparison_2026"]
    buckets = sec_cmp["buckets"]
    w_880 = [sec_cmp["510880"][b] for b in buckets]
    w_050 = [sec_cmp["510050"][b] for b in buckets]

    fig = setup_tv_canvas(
        figsize=(15.5, 7.5),
        title="交叉对冲基差根源：510880（50只）vs 510050（50只）成分与行业对比",
        subtitle="2026真实权重快照 · 红利重仓银行/煤炭/交运(87.9%) vs 上证50重仓消费/科技(41.1%)",
    )[0]
    fig.clf()
    fig.set_facecolor(BG)
    from scripts.visual_atlas.tv_engine import add_minimal_title
    add_minimal_title(
        fig,
        "交叉对冲基差根源：510880（50只）vs 510050（50只）成分与行业对比",
        "2026真实权重快照 · 红利重仓银行/煤炭/交运(87.9%) vs 上证50重仓消费/科技(41.1%)",
        dark=True,
    )

    gs = gridspec.GridSpec(1, 3, figure=fig, width_ratios=[1.12, 0.88, 1.12], wspace=0.28)
    fig.subplots_adjust(top=0.82, bottom=0.10, left=0.02, right=0.98)

    ax_left = fig.add_subplot(gs[0, 0])
    _draw_treemap_50(ax_left, items_880, vlim=3.0, border_lw=1.0, compact=True)
    ax_left.set_title("510880 上证红利ETF（50只成分股）", loc="left", pad=6, fontsize=11.0, fontweight="bold", color=TEXT)

    ax_mid = fig.add_subplot(gs[0, 1])
    ax_mid.set_facecolor(PANEL)
    y_pos = np.arange(len(buckets))
    bar_h = 0.34
    ax_mid.barh(y_pos + bar_h / 2, w_880, height=bar_h, color=UP, alpha=0.90, label="510880 红利")
    ax_mid.barh(y_pos - bar_h / 2, w_050, height=bar_h, color=BLUE, alpha=0.90, label="510050 上证50")
    for i, (v8, v5) in enumerate(zip(w_880, w_050)):
        ax_mid.text(v8 + 0.8, i + bar_h / 2, f"{v8:.1f}%", va="center", ha="left", fontsize=8.0, fontweight="bold", color=UP)
        ax_mid.text(v5 + 0.8, i - bar_h / 2, f"{v5:.1f}%", va="center", ha="left", fontsize=8.0, fontweight="bold", color=BLUE)
    ax_mid.set_yticks(y_pos)
    ax_mid.set_yticklabels(buckets, fontsize=9.0, fontweight="bold", color=TEXT)
    ax_mid.invert_yaxis()
    ax_mid.set_xlim(0, 48.0)
    ax_mid.set_xlabel("行业权重 (%)", fontsize=9.0, color=MUTED)
    ax_mid.tick_params(axis="x", colors=MUTED, labelsize=8.0)
    ax_mid.grid(True, axis="x", color=GRID, ls="--", lw=0.6, alpha=0.7)
    for sp in ("top", "right"):
        ax_mid.spines[sp].set_visible(False)
    for sp in ("bottom", "left"):
        ax_mid.spines[sp].set_color(GRID)
    ax_mid.set_title("行业权重结构错配", loc="left", pad=6, fontsize=11.0, fontweight="bold", color=GOLD)
    ax_mid.legend(loc="lower right", frameon=True, facecolor=BG, edgecolor=GRID, labelcolor=TEXT, fontsize=8.5)

    ax_right = fig.add_subplot(gs[0, 2])
    _draw_treemap_50(ax_right, items_050, vlim=3.0, border_lw=1.0, compact=True)
    ax_right.set_title("510050 上证50ETF（50只成分股）", loc="left", pad=6, fontsize=11.0, fontweight="bold", color=TEXT)

    fig.text(
        0.50,
        0.025,
        "结论：510880 集中于银行/煤炭/交运基建(87.86%)，而 510050 含 41.14% 消费医药+科技半导体；用 IH/50ETF 对冲红利必然产生行业基差风险",
        ha="center",
        va="center",
        fontsize=9.5,
        fontweight="bold",
        color=GOLD,
        bbox={"boxstyle": "round,pad=0.30", "facecolor": PANEL, "edgecolor": GOLD, "lw": 1.1},
    )

    return save_fig(fig, FIG_DIR / "atlas_002b_etf_510880_vs_510050_50stocks.png", dpi=220)


def _fig_002c_510880_yearly_evolution_2018_2026() -> Path:
    """atlas_002c: 2018-2026 510880 成分股行业权重与年度调样演变图."""
    bundle = _load_real_bundle()
    snaps = bundle["etf_constituents"]["510880"]["snapshots"]
    years = bundle["etf_constituents"]["510880"]["years"]

    sector_order = [
        ("银行", "#3b82f6"),
        ("煤炭", "#ef5350"),
        ("交运航运", "#f59e0b"),
        ("公用事业", "#26a69a"),
        ("石油石化", "#a855f7"),
        ("建筑地产", "#64748b"),
        ("机械制造", "#06b6d4"),
        ("化工建材", "#ec4899"),
        ("消费医药", "#84cc16"),
        ("非银金融", "#94a3b8"),
    ]

    fig = setup_tv_canvas(figsize=(14.0, 7.6))[0]
    fig.clf()
    fig.set_facecolor(BG)
    from scripts.visual_atlas.tv_engine import add_minimal_title
    add_minimal_title(
        fig,
        "510880 上证红利指数 2018–2026 行业权重与年度调样演变",
        "每年12月定期调样 · 煤炭/交运周期扩张与回归 vs 建筑地产收缩 · 真实成分权重",
        dark=True,
    )

    gs = gridspec.GridSpec(2, 1, figure=fig, height_ratios=[2.35, 1.05], hspace=0.22)
    fig.subplots_adjust(top=0.79, bottom=0.05, left=0.06, right=0.98)

    ax = fig.add_subplot(gs[0, 0])
    ax.set_facecolor(PANEL)
    x = np.arange(len(years), dtype=np.float64)
    bottoms = np.zeros(len(years), dtype=np.float64)
    bar_w = 0.56

    for sec_name, col in sector_order:
        vals = np.array([snaps[y]["sector_weights"].get(sec_name, 0.0) for y in years], dtype=np.float64)
        ax.bar(x, vals, bottom=bottoms, width=bar_w, color=col, edgecolor=BG, linewidth=0.8, label=sec_name, zorder=3)
        for xi, b0, v in zip(x, bottoms, vals):
            if v >= 7.5:
                ax.text(xi, b0 + 0.5 * v, f"{v:.1f}%", ha="center", va="center", fontsize=7.6, fontweight="bold", color="#ffffff", zorder=4)
        bottoms += vals

    ax.set_xticks(x)
    ax.set_xticklabels(years, fontsize=10.0, fontweight="bold", color=TEXT)
    ax.set_ylim(0, 104)
    ax.set_ylabel("行业权重占比 (%)", fontsize=9.5, color=TEXT)
    ax.tick_params(axis="y", colors=MUTED, labelsize=8.5)
    ax.grid(True, axis="y", color=GRID, ls="--", lw=0.6, alpha=0.6)
    for sp in ("top", "right"):
        ax.spines[sp].set_visible(False)
    for sp in ("bottom", "left"):
        ax.spines[sp].set_color(GRID)
    ax.legend(
        loc="upper center",
        bbox_to_anchor=(0.5, 1.13),
        ncol=5,
        frameon=True,
        facecolor=BG,
        edgecolor=GRID,
        labelcolor=TEXT,
        fontsize=8.3,
    )

    # Bottom panel: key yearly rebalancing callout cards (2020, 2022, 2024, 2026)
    ax_bot = fig.add_subplot(gs[1, 0])
    ax_bot.set_facecolor(BG)
    ax_bot.set_xlim(0.0, 10.0)
    ax_bot.set_ylim(0.0, 3.0)
    ax_bot.axis("off")

    highlight_years = ["2020", "2022", "2024", "2026"]
    notes = {
        "2020": "煤炭升至12.2% · 地产降至7.4%",
        "2022": "大调样10只 · 煤炭飙升至23.1%",
        "2024": "银行回升32.2% · 公用事业8.4%",
        "2026": "银行35.5% · 煤炭回落至13.5%",
    }
    for idx, yr in enumerate(highlight_years):
        s = snaps[yr]
        added_names = "、".join([c["name"] for c in s["added"][:2]])
        rem_names = "、".join([c["name"] for c in s["removed"][:2]])
        n_chg = len(s["added"])
        x0 = 0.08 + idx * 2.48
        card = FancyBboxPatch(
            (x0, 0.15),
            2.34,
            2.65,
            boxstyle="round,pad=0.04,rounding_size=0.14",
            facecolor=PANEL,
            edgecolor=GOLD if yr == "2026" else GRID,
            linewidth=1.4 if yr == "2026" else 1.0,
        )
        ax_bot.add_patch(card)
        ax_bot.text(x0 + 0.12, 2.45, f"{yr} 调样 ({n_chg}进{n_chg}出)", ha="left", va="center", fontsize=9.5, fontweight="bold", color=GOLD)
        ax_bot.text(x0 + 0.12, 1.85, f"调入: {added_names}等", ha="left", va="center", fontsize=8.0, color=UP, fontweight="bold")
        ax_bot.text(x0 + 0.12, 1.25, f"调出: {rem_names}等", ha="left", va="center", fontsize=8.0, color=DOWN, fontweight="bold")
        ax_bot.text(x0 + 0.12, 0.58, notes[yr], ha="left", va="center", fontsize=7.6, color=MUTED)

    return save_fig(fig, FIG_DIR / "atlas_002c_510880_yearly_evolution_2018_2026.png", dpi=220)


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
    """atlas_005: 真实 510880 除息日假跌坑 vs 全收益复权连续 K线 (2021-01-18)."""
    nav = load_nav_510880().sort_values("date").reset_index(drop=True)
    ex_idx = int(nav.index[nav["date"] == pd.Timestamp("2021-01-18")][0])
    win = nav.iloc[ex_idx - 17 : ex_idx + 22].reset_index(drop=True)

    tr_closes = win["nav"].to_numpy(dtype=np.float64)
    unit_raw = win["unit_nav"].to_numpy(dtype=np.float64)
    unit_scaled = unit_raw * (tr_closes[0] / unit_raw[0])
    dates = win["date"].tolist()

    o, h, l, c, v = synthesize_ohlcv_from_closes(tr_closes, seed=510880, vol_base=1.6e8)

    fig, ax = setup_tv_canvas(
        title="510880 除息日假跌坑 vs 全收益连续K线",
        subtitle="2021-01-18 真实切片 · 单位净值 2.7302→2.6054 (-4.57%) vs 全收益 2.4751→2.4897 (+0.59%)",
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

    # Highlight the ex-div drop at index 17 (2021-01-18)
    ex_pos = 17
    ax.axvline(ex_pos, color=GOLD, linestyle=":", linewidth=1.1, alpha=0.75, zorder=2)
    ax.annotate(
        "除息假跌坑 -4.57%\n(全收益 +0.59%)",
        xy=(ex_pos, unit_scaled[ex_pos]),
        xytext=(ex_pos + 3.2, unit_scaled[ex_pos] - 0.055),
        fontsize=9.2,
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
        _fig_002b_etf_510880_vs_510050_50stocks,
        _fig_002c_510880_yearly_evolution_2018_2026,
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
