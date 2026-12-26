"""Shared visual rendering engine for the 108-figure TradingView / 3Blue1Brown visual atlas.

Provides:
- Global matplotlib font & DPI configuration (Microsoft YaHei / SimHei / DejaVu Sans).
- TradingView Pro dark theme palette, canvas setup, OHLCV synthesizer, and `draw_tv_kline`.
- Pure-Python/NumPy Bruls-Huizing-van Wijk squarified treemap (`draw_finviz_treemap`).
- 3Blue1Brown dark (`#0f141e`) and Editorial clean light (`#ffffff`/`#f8fafc`) canvases.
- Cached real-data loaders for market_panel, nav_510880, champion_v3_daily, and summary tables.
"""

from __future__ import annotations

import json
from collections.abc import Sequence
from functools import lru_cache
from pathlib import Path
from typing import Any

import matplotlib as mpl
import matplotlib.colors as mcolors
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.axes import Axes
from matplotlib.figure import Figure
from matplotlib.patches import Rectangle

# ---------------------------------------------------------------------------
# Project Paths & Global Matplotlib Configuration
# ---------------------------------------------------------------------------

ROOT_DIR: Path = Path(__file__).resolve().parents[2]
DATA_DIR: Path = ROOT_DIR / "data"
OUTPUTS_DIR: Path = ROOT_DIR / "outputs"
FIG_DIR: Path = ROOT_DIR / "docs" / "figures"

DEFAULT_FIGSIZE: tuple[float, float] = (10.5, 5.6)
DEFAULT_DPI: int = 200

# TradingView Pro Dark Palette (A-share convention: Red=UP, Green=DOWN)
BG = "#131722"
PANEL = "#181c27"
GRID = "#232837"
TEXT = "#d1d4dc"
MUTED = "#787b86"
UP = "#ef5350"
DOWN = "#26a69a"
GOLD = "#f7b731"
BLUE = "#2962ff"
PURPLE = "#ab47bc"

# 3Blue1Brown & Editorial Light Palettes
BG_3B1B = "#0f141e"
GRID_3B1B = "#1e293b"
TEXT_3B1B = "#e2e8f0"
MUTED_3B1B = "#94a3b8"

BG_LIGHT = "#ffffff"
PANEL_LIGHT = "#f8fafc"
GRID_LIGHT = "#e2e8f0"
TEXT_LIGHT = "#0f172a"
MUTED_LIGHT = "#64748b"


def configure_matplotlib() -> None:
    """Apply global matplotlib typography, DPI, and rendering defaults."""
    mpl.rcParams.update(
        {
            "font.sans-serif": ["Microsoft YaHei", "SimHei", "DejaVu Sans"],
            "axes.unicode_minus": False,
            "figure.figsize": DEFAULT_FIGSIZE,
            "figure.dpi": DEFAULT_DPI,
            "savefig.dpi": DEFAULT_DPI,
            "axes.titlesize": 13.0,
            "axes.titleweight": "bold",
            "axes.labelsize": 10.0,
            "xtick.labelsize": 9.0,
            "ytick.labelsize": 9.0,
            "legend.fontsize": 9.0,
        }
    )


configure_matplotlib()


def save_fig(fig: Figure, out_path: str | Path, dpi: int = DEFAULT_DPI) -> Path:
    """Save a matplotlib figure as a crisp PNG preserving facecolor and close it."""
    path = Path(out_path)
    if not path.is_absolute():
        path = FIG_DIR / path
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(
        path,
        dpi=dpi,
        bbox_inches="tight",
        pad_inches=0.14,
        facecolor=fig.get_facecolor(),
        edgecolor="none",
    )
    plt.close(fig)
    return path


# ---------------------------------------------------------------------------
# Canvases & Minimal Titles
# ---------------------------------------------------------------------------


def add_minimal_title(
    fig_or_ax: Figure | Axes,
    title: str,
    subtitle: str = "",
    dark: bool = True,
) -> None:
    """Attach a concise, uncluttered title and optional subtitle to a Figure or Axes."""
    title_color = TEXT if dark else TEXT_LIGHT
    sub_color = MUTED if dark else MUTED_LIGHT

    if isinstance(fig_or_ax, Figure):
        if title:
            fig_or_ax.suptitle(
                title,
                x=0.04,
                y=0.97,
                ha="left",
                va="top",
                fontsize=13.5,
                fontweight="bold",
                color=title_color,
            )
        if subtitle:
            fig_or_ax.text(
                0.04,
                0.905 if title else 0.96,
                subtitle,
                transform=fig_or_ax.transFigure,
                ha="left",
                va="top",
                fontsize=9.5,
                color=sub_color,
            )
    else:
        if title and subtitle:
            fig_or_ax.set_title(
                f"{title}\n{subtitle}",
                loc="left",
                pad=10,
                fontsize=12.5,
                fontweight="bold",
                color=title_color,
            )
        elif title:
            fig_or_ax.set_title(
                title,
                loc="left",
                pad=10,
                fontsize=12.5,
                fontweight="bold",
                color=title_color,
            )


def setup_tv_canvas(
    figsize: tuple[float, float] = DEFAULT_FIGSIZE,
    nrows: int = 1,
    ncols: int = 1,
    title: str = "",
    subtitle: str = "",
    **subplot_kw: Any,
) -> tuple[Figure, Any]:
    """Create a TradingView Pro dark canvas (`#131722` bg, `#181c27` panel)."""
    configure_matplotlib()
    fig, axes = plt.subplots(
        nrows,
        ncols,
        figsize=figsize,
        dpi=DEFAULT_DPI,
        facecolor=BG,
        **subplot_kw,
    )
    ax_list = np.atleast_1d(axes).ravel()
    for ax in ax_list:
        ax.set_facecolor(PANEL)
        ax.tick_params(colors=MUTED, labelsize=8.5)
        ax.xaxis.label.set_color(TEXT)
        ax.yaxis.label.set_color(TEXT)
        for spine_name, spine in ax.spines.items():
            if spine_name in ("top", "left"):
                spine.set_visible(False)
            else:
                spine.set_color(GRID)
                spine.set_linewidth(0.8)
        ax.grid(True, color=GRID, linestyle="--", linewidth=0.6, alpha=0.85)
    if title or subtitle:
        add_minimal_title(fig, title, subtitle, dark=True)
    return fig, axes


def setup_3b1b_canvas(
    figsize: tuple[float, float] = DEFAULT_FIGSIZE,
    title: str = "",
    subtitle: str = "",
    nrows: int = 1,
    ncols: int = 1,
    **subplot_kw: Any,
) -> tuple[Figure, Any]:
    """Create a 3Blue1Brown-inspired dark (`#0f141e`) vector canvas."""
    configure_matplotlib()
    fig, axes = plt.subplots(
        nrows,
        ncols,
        figsize=figsize,
        dpi=DEFAULT_DPI,
        facecolor=BG_3B1B,
        **subplot_kw,
    )
    ax_list = np.atleast_1d(axes).ravel()
    for ax in ax_list:
        ax.set_facecolor(BG_3B1B)
        ax.tick_params(colors=MUTED_3B1B, labelsize=9.0)
        ax.xaxis.label.set_color(TEXT_3B1B)
        ax.yaxis.label.set_color(TEXT_3B1B)
        for spine_name, spine in ax.spines.items():
            if spine_name in ("top", "right"):
                spine.set_visible(False)
            else:
                spine.set_color(GRID_3B1B)
                spine.set_linewidth(0.9)
        ax.grid(True, color=GRID_3B1B, linestyle="-", linewidth=0.6, alpha=0.75)
    if title or subtitle:
        add_minimal_title(fig, title, subtitle, dark=True)
    return fig, axes


def setup_clean_light_canvas(
    figsize: tuple[float, float] = DEFAULT_FIGSIZE,
    title: str = "",
    subtitle: str = "",
    nrows: int = 1,
    ncols: int = 1,
    **subplot_kw: Any,
) -> tuple[Figure, Any]:
    """Create an editorial clean light (`#ffffff` / `#f8fafc`) canvas."""
    configure_matplotlib()
    fig, axes = plt.subplots(
        nrows,
        ncols,
        figsize=figsize,
        dpi=DEFAULT_DPI,
        facecolor=BG_LIGHT,
        **subplot_kw,
    )
    ax_list = np.atleast_1d(axes).ravel()
    for ax in ax_list:
        ax.set_facecolor(PANEL_LIGHT)
        ax.tick_params(colors=MUTED_LIGHT, labelsize=9.0)
        ax.xaxis.label.set_color(TEXT_LIGHT)
        ax.yaxis.label.set_color(TEXT_LIGHT)
        for spine_name, spine in ax.spines.items():
            if spine_name in ("top", "right"):
                spine.set_visible(False)
            else:
                spine.set_color(GRID_LIGHT)
                spine.set_linewidth(0.9)
        ax.grid(True, color=GRID_LIGHT, linestyle="--", linewidth=0.7, alpha=0.9)
    if title or subtitle:
        add_minimal_title(fig, title, subtitle, dark=False)
    return fig, axes


# ---------------------------------------------------------------------------
# TradingView OHLCV Synthesizer & Candlestick Renderer
# ---------------------------------------------------------------------------


def synthesize_ohlcv_from_closes(
    closes: Sequence[float] | np.ndarray,
    seed: int = 42,
    vol_base: float = 1e6,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Deterministically synthesize realistic OHLCV arrays from a close-price series."""
    c = np.asarray(closes, dtype=np.float64).ravel()
    n = len(c)
    if n == 0:
        raise ValueError("closes must be non-empty")

    rng = np.random.default_rng(seed)
    rets = np.zeros(n, dtype=np.float64)
    if n > 1:
        rets[1:] = np.diff(c) / np.maximum(np.abs(c[:-1]), 1e-12)

    # Estimate typical daily volatility scale for realistic wicks
    vol_scale = float(np.nanstd(rets[1:])) if n > 2 else 0.012
    vol_scale = max(vol_scale, 0.004)

    o = np.empty(n, dtype=np.float64)
    o[0] = c[0] * (1.0 - rng.normal(0.0, 0.35 * vol_scale))
    if n > 1:
        gaps = rng.normal(0.0, 0.18 * vol_scale, size=n - 1)
        o[1:] = c[:-1] * (1.0 + gaps)

    body_hi = np.maximum(o, c)
    body_lo = np.minimum(o, c)

    wick_up = np.abs(rng.normal(0.0, 0.45 * vol_scale, size=n)) * c
    wick_dn = np.abs(rng.normal(0.0, 0.45 * vol_scale, size=n)) * c

    h = body_hi + wick_up
    l = np.maximum(body_lo - wick_dn, 1e-6)

    # Volume correlates with |return| + intraday range
    rel_move = np.abs(rets) / vol_scale
    noise = rng.lognormal(mean=0.0, sigma=0.28, size=n)
    v = vol_base * (0.65 + 0.55 * np.clip(rel_move, 0.0, 3.0)) * noise
    return o, h, l, c, v


def draw_tv_kline(
    ax: Axes,
    o: Sequence[float] | np.ndarray,
    h: Sequence[float] | np.ndarray,
    l: Sequence[float] | np.ndarray,
    c: Sequence[float] | np.ndarray,
    v: Sequence[float] | np.ndarray | None = None,
    dates: Sequence[Any] | None = None,
    title: str = "",
    right_axis: bool = True,
    width: float = 0.62,
    wick_lw: float = 1.1,
    vol_alpha: float = 0.28,
    show_last_price: bool = True,
    max_xticks: int = 7,
) -> Axes:
    """Render a crisp TradingView Pro candlestick chart with A-share Red=Up, Green=Down.

    Enforces strict y-axis scaling so `min(low)` to `max(high)` fills 62%-78% of the
    price pane (reserving bottom ~20% for volume when `v` is given, plus ~10% headroom).
    """
    o_arr = np.asarray(o, dtype=np.float64).ravel()
    h_arr = np.asarray(h, dtype=np.float64).ravel()
    l_arr = np.asarray(l, dtype=np.float64).ravel()
    c_arr = np.asarray(c, dtype=np.float64).ravel()
    n = len(c_arr)
    if not (len(o_arr) == len(h_arr) == len(l_arr) == n):
        raise ValueError("o, h, l, c must have identical length")
    if n == 0:
        raise ValueError("OHLC arrays must be non-empty")

    x = np.arange(n, dtype=np.float64)
    is_up = c_arr >= o_arr
    colors = [UP if up else DOWN for up in is_up]

    # Style price axes
    ax.set_facecolor(PANEL)
    ax.grid(True, color=GRID, linestyle="--", linewidth=0.6, alpha=0.85)
    ax.tick_params(colors=MUTED, labelsize=8.5)
    for spine_name, spine in ax.spines.items():
        if spine_name == "top":
            spine.set_visible(False)
        elif spine_name == "left":
            spine.set_visible(not right_axis)
            spine.set_color(GRID)
        elif spine_name == "right":
            spine.set_visible(right_axis)
            spine.set_color(GRID)
        else:
            spine.set_color(GRID)

    if right_axis:
        ax.yaxis.tick_right()
        ax.yaxis.set_label_position("right")

    # Enforce strict y-axis scaling: candles fill 62%–78% of the price pane
    p_min = float(np.nanmin(l_arr))
    p_max = float(np.nanmax(h_arr))
    p_span = max(p_max - p_min, 1e-4 * max(abs(p_max), 1.0))

    if v is not None:
        # 21% bottom reserve for volume + 10% top headroom => 69% candle fill
        total_span = p_span / 0.69
        y_bottom = p_min - 0.21 * total_span
        y_top = p_max + 0.10 * total_span
    else:
        # 12% bottom + 12% top => 76% candle fill
        total_span = p_span / 0.76
        y_bottom = p_min - 0.12 * total_span
        y_top = p_max + 0.12 * total_span

    ax.set_ylim(y_bottom, y_top)
    ax.set_xlim(-0.8, n - 0.2)

    # Volume strip in bottom ~15% via background twin axis
    if v is not None:
        v_arr = np.asarray(v, dtype=np.float64).ravel()
        if len(v_arr) != n:
            raise ValueError("v must have the same length as o, h, l, c")
        v_max = max(float(np.nanmax(v_arr)), 1.0)
        ax_vol = ax.twinx()
        ax_vol.set_facecolor(PANEL)
        ax_vol.set_zorder(ax.get_zorder() - 1)
        ax.patch.set_visible(False)
        ax_vol.bar(
            x,
            v_arr,
            width=width * 0.95,
            color=colors,
            alpha=vol_alpha,
            linewidth=0,
            zorder=1,
        )
        # Scale so max volume bar reaches 15% of total pane height
        ax_vol.set_ylim(0.0, v_max / 0.15)
        ax_vol.set_yticks([])
        for sp in ax_vol.spines.values():
            sp.set_visible(False)

    # Draw wicks
    ax.vlines(x, l_arr, h_arr, colors=colors, linewidth=wick_lw, zorder=3)

    # Draw candle bodies with minimum visible doji height
    min_body = 0.008 * p_span
    for xi, oi, ci, col in zip(x, o_arr, c_arr, colors):
        lo_b = min(oi, ci)
        hi_b = max(oi, ci)
        bh = max(hi_b - lo_b, min_body)
        if hi_b - lo_b < min_body:
            lo_b = 0.5 * (oi + ci) - 0.5 * min_body
        rect = Rectangle(
            (xi - 0.5 * width, lo_b),
            width,
            bh,
            facecolor=col,
            edgecolor=col,
            linewidth=0.6,
            zorder=4,
        )
        ax.add_patch(rect)

    # Last price marker line & pill
    if show_last_price:
        last_c = float(c_arr[-1])
        last_col = UP if is_up[-1] else DOWN
        ax.axhline(last_c, color=last_col, linestyle=":", linewidth=0.9, alpha=0.75, zorder=2)
        x_tag = 1.005 if right_axis else -0.005
        ha_tag = "left" if right_axis else "right"
        ax.text(
            x_tag,
            last_c,
            f" {last_c:.3f} " if abs(last_c) < 100 else f" {last_c:.1f} ",
            transform=ax.get_yaxis_transform(),
            va="center",
            ha=ha_tag,
            fontsize=8.0,
            fontweight="bold",
            color="#ffffff",
            bbox={"boxstyle": "round,pad=0.18", "facecolor": last_col, "edgecolor": "none"},
            zorder=6,
        )

    # Bottom date / step ticks
    n_ticks = min(max_xticks, n)
    tick_idx = np.unique(np.linspace(0, n - 1, n_ticks, dtype=int))
    ax.set_xticks(tick_idx)
    if dates is not None:
        date_seq = list(dates)
        labels = []
        for idx in tick_idx:
            val = date_seq[idx]
            if hasattr(val, "strftime"):
                labels.append(val.strftime("%Y-%m-%d"))
            else:
                labels.append(str(val)[:10])
        ax.set_xticklabels(labels, color=MUTED, fontsize=8.0)
    else:
        ax.set_xticklabels([str(int(i)) for i in tick_idx], color=MUTED, fontsize=8.0)

    if title:
        ax.set_title(title, loc="left", pad=8, fontsize=11.5, fontweight="bold", color=TEXT)

    return ax


# ---------------------------------------------------------------------------
# Pure-Python / NumPy Squarified Treemap (Bruls-Huizing-van Wijk)
# ---------------------------------------------------------------------------


def _worst_aspect_ratio(row: list[float], side_len: float) -> float:
    """Compute worst aspect ratio in a candidate row along `side_len`."""
    if not row or side_len <= 0:
        return float("inf")
    s = sum(row)
    w2 = side_len * side_len
    s2 = s * s
    worst = 0.0
    for r in row:
        if r <= 0:
            continue
        ratio = max((w2 * r) / s2, s2 / (w2 * r))
        worst = max(worst, ratio)
    return worst


def _squarify_recursive(
    sizes: list[float],
    x: float,
    y: float,
    dx: float,
    dy: float,
    out_rects: list[tuple[float, float, float, float]],
) -> None:
    """Exact Bruls-Huizing-van Wijk squarified treemap layout."""
    if not sizes:
        return
    if len(sizes) == 1:
        out_rects.append((x, y, dx, dy))
        return

    w = min(dx, dy)
    row: list[float] = []
    idx = 0
    while idx < len(sizes):
        cand = sizes[idx]
        if not row or _worst_aspect_ratio(row + [cand], w) <= _worst_aspect_ratio(row, w):
            row.append(cand)
            idx += 1
        else:
            break

    row_sum = sum(row)
    if dx >= dy:
        # Lay out vertical strip on the left
        strip_w = row_sum / max(dy, 1e-12)
        cy = y
        for r in row:
            rh = r / max(strip_w, 1e-12)
            out_rects.append((x, cy, strip_w, rh))
            cy += rh
        _squarify_recursive(sizes[idx:], x + strip_w, y, dx - strip_w, dy, out_rects)
    else:
        # Lay out horizontal strip on the bottom
        strip_h = row_sum / max(dx, 1e-12)
        cx = x
        for r in row:
            rw = r / max(strip_h, 1e-12)
            out_rects.append((cx, y, rw, strip_h))
            cx += rw
        _squarify_recursive(sizes[idx:], x, y + strip_h, dx, dy - strip_h, out_rects)


def _finviz_color(pct_return: float, vlim: float = 4.0) -> str:
    """Map percentage return to A-share Red (UP) / Green (DOWN) Finviz tile color."""
    if abs(pct_return) < 1e-4:
        return "#37474f"
    t = min(abs(pct_return) / max(vlim, 1e-6), 1.0)
    if pct_return > 0:
        c0 = np.array(mcolors.to_rgb("#5c2b2e"))
        c1 = np.array(mcolors.to_rgb("#ef5350"))
        c2 = np.array(mcolors.to_rgb("#b71c1c"))
    else:
        c0 = np.array(mcolors.to_rgb("#1d4d47"))
        c1 = np.array(mcolors.to_rgb("#26a69a"))
        c2 = np.array(mcolors.to_rgb("#004d40"))
    rgb = c0 + (c1 - c0) * (t / 0.5) if t <= 0.5 else c1 + (c2 - c1) * ((t - 0.5) / 0.5)
    return mcolors.to_hex(np.clip(rgb, 0.0, 1.0))


def draw_finviz_treemap(
    ax: Axes,
    items: Sequence[tuple[str, float, float]],
    title: str = "",
    vlim: float = 4.0,
    border_color: str = BG,
    border_lw: float = 1.6,
    show_weight: bool = True,
) -> Axes:
    """Render a Finviz-style squarified treemap from `(name, weight, pct_return)` tuples.

    Rectangle areas are strictly proportional to `weight`. Positive `pct_return` maps
    to A-share Red and negative maps to A-share Green.
    """
    valid = [(str(name), float(w), float(ret)) for name, w, ret in items if float(w) > 0]
    if not valid:
        raise ValueError("items must contain at least one entry with positive weight")

    valid.sort(key=lambda t: t[1], reverse=True)
    total_w = sum(w for _, w, _ in valid)
    norm_w = [w / total_w for _, w, _ in valid]

    # Use [0, 100] x [0, 100] virtual canvas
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
        patch = Rectangle(
            (rx, ry),
            rw,
            rh,
            facecolor=col,
            edgecolor=border_color,
            linewidth=border_lw,
        )
        ax.add_patch(patch)

        # Graceful adaptive typography to avoid overflow/overlap on small tiles
        min_dim = min(rw, rh)
        cx, cy = rx + 0.5 * rw, ry + 0.5 * rh
        ret_str = f"{ret:+.2f}%"
        wt_str = f"{nw * 100:.1f}%"

        if rw >= 16.0 and rh >= 14.0:
            fs_name = min(13.0, max(8.0, 0.28 * min_dim))
            fs_sub = max(7.0, fs_name * 0.78)
            label = f"{name}\n{wt_str}  {ret_str}" if show_weight else f"{name}\n{ret_str}"
            ax.text(
                cx,
                cy,
                label,
                ha="center",
                va="center",
                fontsize=fs_name if not show_weight else fs_sub,
                fontweight="bold",
                color="#ffffff",
                linespacing=1.28,
            )
        elif rw >= 9.0 and rh >= 8.0:
            fs_small = max(6.5, min(9.0, 0.26 * min_dim))
            ax.text(
                cx,
                cy,
                f"{name}\n{ret_str}",
                ha="center",
                va="center",
                fontsize=fs_small,
                fontweight="bold",
                color="#ffffff",
                linespacing=1.15,
            )
        elif rw >= 5.5 and rh >= 5.0:
            ax.text(
                cx,
                cy,
                name[:4],
                ha="center",
                va="center",
                fontsize=6.0,
                fontweight="bold",
                color="#ffffff",
            )

    if title:
        ax.set_title(title, loc="left", pad=8, fontsize=12.0, fontweight="bold", color=TEXT)
    return ax


# ---------------------------------------------------------------------------
# Cached Real-Data Loaders
# ---------------------------------------------------------------------------


@lru_cache(maxsize=1)
def load_market_panel() -> pd.DataFrame:
    """Load `data/processed/market_panel.parquet` with datetime `date` column."""
    df = pd.read_parquet(DATA_DIR / "processed" / "market_panel.parquet")
    if "date" in df.columns:
        df["date"] = pd.to_datetime(df["date"])
    return df


@lru_cache(maxsize=1)
def load_nav_510880() -> pd.DataFrame:
    """Load `data/raw/nav_510880.parquet` with datetime `date` column."""
    df = pd.read_parquet(DATA_DIR / "raw" / "nav_510880.parquet")
    if "date" in df.columns:
        df["date"] = pd.to_datetime(df["date"])
    return df


@lru_cache(maxsize=1)
def load_champion_daily() -> pd.DataFrame:
    """Load `data/processed/champion_v3_daily.parquet` with datetime `date` column."""
    df = pd.read_parquet(DATA_DIR / "processed" / "champion_v3_daily.parquet")
    if "date" in df.columns:
        df["date"] = pd.to_datetime(df["date"])
    return df


@lru_cache(maxsize=1)
def load_summary_tables() -> dict[str, Any]:
    """Load key summary CSV/JSON tables from `outputs/tables/`."""
    tbl_dir = OUTPUTS_DIR / "tables"
    with open(tbl_dir / "champion_v3_margin_stats.json", "r", encoding="utf-8") as f:
        margin_stats = json.load(f)
    return {
        "summary": pd.read_csv(tbl_dir / "champion_v3_summary.csv"),
        "calendar_years": pd.read_csv(tbl_dir / "champion_v3_calendar_years.csv"),
        "plateau": pd.read_csv(tbl_dir / "champion_v3_plateau.csv"),
        "vss_summary": pd.read_csv(tbl_dir / "champion_v3_vss_summary.csv"),
        "margin_stats": margin_stats,
        "gate3_forecast_eval": pd.read_csv(tbl_dir / "gate3_forecast_eval.csv"),
    }
