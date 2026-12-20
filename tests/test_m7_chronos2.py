"""M7 tests: causal option-surface features, 9-fold purge/embargo, and Chronos-2 dry-run."""

from __future__ import annotations

import subprocess
import sys

import numpy as np
import pandas as pd

from hedging.config import get_project_root
from hedging.data.option_surface import (
    ALL_FEATURE_COLS,
    build_option_surface_features,
)
from hedging.forecasting.chronos2_finetune import build_rolling_year_splits


def test_option_surface_causal_truncation_and_no_nans() -> None:
    """Verify 0 NaNs and exact 1,000-day causal truncation invariance (max_err == 0.0)."""
    root = get_project_root()
    pdir = root / "data" / "processed"
    mp = pd.read_parquet(pdir / "market_panel.parquet")
    op = pd.read_parquet(pdir / "options_50etf_clean.parquet")

    feat_full = build_option_surface_features(mp, op)
    assert len(feat_full) == 2649
    assert str(pd.to_datetime(feat_full["date"]).min().date()) == "2015-05-04"
    assert str(pd.to_datetime(feat_full["date"]).max().date()) == "2026-03-26"
    assert not feat_full[list(ALL_FEATURE_COLS)].isna().any().any()

    mp_bt = mp.loc[mp["is_backtest"].to_numpy(dtype=bool)].sort_values("date").reset_index(drop=True)
    cutoff = pd.to_datetime(mp_bt["date"].iloc[-1001])
    mp_trunc = mp[pd.to_datetime(mp["date"]) <= cutoff].copy()
    op_trunc = op[pd.to_datetime(op["date"]) <= cutoff].copy()
    feat_trunc = build_option_surface_features(mp_trunc, op_trunc)

    n_t = len(feat_trunc)
    max_err = float(
        np.max(
            np.abs(
                feat_full.iloc[:n_t][list(ALL_FEATURE_COLS)].to_numpy(dtype=float)
                - feat_trunc[list(ALL_FEATURE_COLS)].to_numpy(dtype=float)
            )
        )
    )
    assert max_err == 0.0


def test_rolling_year_splits_purge_and_embargo() -> None:
    """Verify 9-fold expanding-window splits enforce purge=5, embargo=1 gaps."""
    root = get_project_root()
    feat = pd.read_parquet(root / "data" / "processed" / "option_surface_features.parquet")
    splits = build_rolling_year_splits(feat["date"], years=tuple(range(2018, 2027)))
    assert len(splits) == 9
    assert [sp.year for sp in splits] == list(range(2018, 2027))

    for sp in splits:
        assert sp.train_start == 0
        assert sp.train_end + 6 <= sp.val_start
        assert sp.val_end + 6 <= sp.test_start
        assert sp.test_start <= sp.test_end


def test_m7_dry_run_smoke() -> None:
    """Verify scripts/run_m7_chronos2_lora.py --dry-run runs end-to-end."""
    root = get_project_root()
    script_path = root / "scripts" / "run_m7_chronos2_lora.py"
    proc = subprocess.run(
        [sys.executable, str(script_path), "--dry-run"],
        check=False,
        cwd=str(root),
        capture_output=True,
        text=True,
        timeout=300,
    )
    assert proc.returncode == 0, f"dry-run failed:\n{proc.stdout}\n{proc.stderr}"
    assert "[DRY-RUN] Passed" in proc.stdout
