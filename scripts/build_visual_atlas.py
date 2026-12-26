"""CLI runner for the 108-figure TradingView / 3Blue1Brown Visual Atlas.

Usage:
    E:\\Python\\python.exe scripts/build_visual_atlas.py --batch 1
    E:\\Python\\python.exe scripts/build_visual_atlas.py --all
    E:\\Python\\python.exe scripts/build_visual_atlas.py --smoke
"""

from __future__ import annotations

import argparse
import importlib
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from scripts.visual_atlas.tv_engine import (
    FIG_DIR,
    draw_finviz_treemap,
    draw_tv_kline,
    load_nav_510880,
    save_fig,
    setup_tv_canvas,
    synthesize_ohlcv_from_closes,
)


def run_smoke_test() -> list[Path]:
    """Render 1 TradingView K-line (real 510880 slice) and 1 Finviz Treemap for visual inspection."""
    nav_df = load_nav_510880().tail(60).reset_index(drop=True)
    closes = nav_df["unit_nav"].to_numpy()
    dates = nav_df["date"].tolist()
    o, h, l, c, v = synthesize_ohlcv_from_closes(closes, seed=42, vol_base=1.8e8)

    fig_k, ax_k = setup_tv_canvas(
        title="红利ETF (510880) · 日线K线",
        subtitle="TradingView Pro 暗色主题 · 红涨绿跌 (近60交易日)",
    )
    fig_k.subplots_adjust(top=0.82, bottom=0.12, left=0.04, right=0.90)
    draw_tv_kline(ax_k, o, h, l, c, v=v, dates=dates)
    kline_path = save_fig(fig_k, FIG_DIR / "_smoke_kline.png")

    # Sample Finviz Treemap of representative dividend/value basket
    items = [
        ("银行金融", 28.5, 2.15),
        ("煤炭能源", 18.2, 3.40),
        ("交通运输", 14.0, -1.25),
        ("公用事业", 11.8, 0.85),
        ("建筑建材", 9.5, -2.60),
        ("钢铁冶金", 7.2, 1.45),
        ("化工材料", 5.8, -0.55),
        ("医药消费", 5.0, -3.10),
    ]
    fig_t, ax_t = setup_tv_canvas(
        title="红利篮子行业权重与日涨跌热力图",
        subtitle="Finviz Squarified Treemap · 面积=权重 · 红涨绿跌",
    )
    fig_t.subplots_adjust(top=0.82, bottom=0.06, left=0.04, right=0.96)
    draw_finviz_treemap(ax_t, items)
    treemap_path = save_fig(fig_t, FIG_DIR / "_smoke_treemap.png")

    return [kline_path, treemap_path]


def run_batch(batch_num: int) -> None:
    """Dynamically import `scripts.visual_atlas.batch_XX` and execute `build_all()`."""
    if not 1 <= batch_num <= 10:
        raise ValueError(f"batch must be in 1..10, got {batch_num}")
    mod_name = f"scripts.visual_atlas.batch_{batch_num:02d}"
    module = importlib.import_module(mod_name)
    if not hasattr(module, "build_all"):
        raise AttributeError(f"{mod_name} does not define build_all()")
    print(f"[atlas] Running {mod_name}.build_all() ...")
    module.build_all()
    print(f"[atlas] Completed {mod_name}.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build TradingView / 3B1B Visual Atlas")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--batch", type=int, help="Batch number to build (1..10)")
    group.add_argument("--all", action="store_true", help="Build all batches 1..10")
    group.add_argument("--smoke", action="store_true", help="Run smoke test (K-line + Treemap)")
    args = parser.parse_args()

    if args.smoke:
        paths = run_smoke_test()
        for p in paths:
            print(f"[smoke] Generated: {p}")
    elif args.all:
        for b in range(1, 11):
            run_batch(b)
    else:
        run_batch(args.batch)


if __name__ == "__main__":
    main()
