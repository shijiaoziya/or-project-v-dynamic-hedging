"""Multivariate Chronos-2 zero-shot and rolling LoRA fine-tuning (M7)."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import requests

from hedging.config import get_project_root
from hedging.data.option_surface import COVARIATE_COLS, TARGET_COLS


@dataclass(frozen=True)
class RollingFoldSplit:
    """Strictly causal train / purged-val / test index bounds for one test year."""

    year: int
    train_start: int
    train_end: int
    val_start: int
    val_end: int
    test_start: int
    test_end: int


def build_rolling_year_splits(
    dates: pd.Series | pd.DatetimeIndex,
    years: Sequence[int] = tuple(range(2018, 2027)),
    val_window: int = 60,
    purge: int = 5,
    embargo: int = 1,
) -> list[RollingFoldSplit]:
    """Construct expanding-window 9-fold splits with purge + embargo gaps.

    Enforces ``train_end + purge + embargo <= val_start`` and
    ``val_end + purge + embargo <= test_start`` for every fold.
    """
    dt = pd.to_datetime(dates)
    dt_years = dt.dt.year.to_numpy() if isinstance(dt, pd.Series) else dt.year.to_numpy()
    gap = int(purge) + int(embargo)

    splits: list[RollingFoldSplit] = []
    for y in years:
        test_idx = np.flatnonzero(dt_years == int(y))
        if len(test_idx) == 0:
            raise ValueError(f"No trading days found for test year {y}.")
        test_start = int(test_idx[0])
        test_end = int(test_idx[-1])

        val_end = test_start - gap
        val_start = val_end - int(val_window) + 1
        train_end = val_start - gap
        train_start = 0

        if val_start < 0 or train_end < 100:
            raise ValueError(
                f"Insufficient history for year {y}: train_end={train_end}, val_start={val_start}"
            )
        if train_end + gap > val_start or val_end + gap > test_start:
            raise AssertionError(f"Purge/embargo violation for year {y}.")

        splits.append(
            RollingFoldSplit(
                year=int(y),
                train_start=train_start,
                train_end=train_end,
                val_start=val_start,
                val_end=val_end,
                test_start=test_start,
                test_end=test_end,
            )
        )
    return splits


def _ensure_chronos2_local(
    model_id: str = "amazon/chronos-2",
    cache_dir: Path | None = None,
) -> Path:
    """Download Chronos-2 config + safetensors via hf-mirror and return local directory."""
    slug = model_id.split("/")[-1]
    local_dir = (get_project_root() / "data" / "raw" / slug) if cache_dir is None else cache_dir
    local_dir.mkdir(parents=True, exist_ok=True)
    cfg_path = local_dir / "config.json"
    weights_path = local_dir / "model.safetensors"

    if cfg_path.exists() and weights_path.exists() and weights_path.stat().st_size > 10_000_000:
        return local_dir

    base = f"https://hf-mirror.com/{model_id}/resolve/main"
    for fname, dest in [("config.json", cfg_path), ("model.safetensors", weights_path)]:
        if dest.exists() and (fname != "model.safetensors" or dest.stat().st_size > 10_000_000):
            continue
        last_err: Exception | None = None
        for trust_env in (False, True):
            session = requests.Session()
            session.trust_env = trust_env
            try:
                resp = session.get(f"{base}/{fname}", stream=True, timeout=(15, 60))
                resp.raise_for_status()
                tmp_path = dest.with_suffix(dest.suffix + ".tmp")
                with tmp_path.open("wb") as fh:
                    for chunk in resp.iter_content(chunk_size=1024 * 1024):
                        if chunk:
                            fh.write(chunk)
                tmp_path.replace(dest)
                last_err = None
                break
            except requests.RequestException as exc:
                last_err = exc
        if last_err is not None:
            raise last_err
    return local_dir


def load_chronos2_pipeline(
    model_id: str = "amazon/chronos-2",
    cache_dir: Path | None = None,
    num_threads: int = 16,
) -> Any:
    """Load local Chronos2Pipeline on CPU with explicit thread count."""
    import torch
    from chronos import Chronos2Pipeline

    torch.set_num_threads(int(num_threads))
    local_dir = _ensure_chronos2_local(model_id=model_id, cache_dir=cache_dir)
    return Chronos2Pipeline.from_pretrained(
        str(local_dir),
        local_files_only=True,
        device_map="cpu",
        dtype=torch.float32,
    )


def build_chronos2_series_dict(
    feat_df: pd.DataFrame,
    start_idx: int,
    end_idx_inclusive: int,
) -> dict[str, Any]:
    """Slice ``feat_df[start_idx : end_idx_inclusive + 1]`` into Chronos-2 dict format."""
    sub = feat_df.iloc[start_idx : end_idx_inclusive + 1]
    target = sub[list(TARGET_COLS)].to_numpy(dtype=np.float32).T  # (2, T)
    past_covariates = {
        col: sub[col].to_numpy(dtype=np.float32) for col in COVARIATE_COLS
    }
    return {"target": target, "past_covariates": past_covariates}


def predict_chronos2_windows(
    pipeline: Any,
    feat_df: pd.DataFrame,
    indices: np.ndarray,
    context_length: int = 252,
    horizon: int = 5,
    batch_size: int = 64,
) -> tuple[np.ndarray, np.ndarray]:
    """Run batch multivariate Chronos-2 median 5-day volatility forecasts."""
    inputs = [
        build_chronos2_series_dict(
            feat_df,
            start_idx=max(0, int(t) - int(context_length) + 1),
            end_idx_inclusive=int(t),
        )
        for t in indices
    ]
    quantiles, _ = pipeline.predict_quantiles(
        inputs=inputs,
        prediction_length=int(horizon),
        quantile_levels=[0.5],
        batch_size=int(batch_size),
    )
    step_idx = int(horizon) - 1
    pred_spot = np.empty(len(indices), dtype=float)
    pred_50 = np.empty(len(indices), dtype=float)
    for i, q in enumerate(quantiles):
        q_np = q.detach().cpu().numpy()
        pred_spot[i] = float(np.exp(q_np[0, step_idx, 0]))
        pred_50[i] = float(np.exp(q_np[1, step_idx, 0]))

    return np.clip(pred_spot, 1e-3, 0.5), np.clip(pred_50, 1e-3, 0.5)


def run_chronos2_zeroshot(
    feat_df: pd.DataFrame,
    test_indices: np.ndarray,
    context_length: int = 252,
    horizon: int = 5,
    batch_size: int = 64,
    num_threads: int = 16,
    pipeline: Any | None = None,
) -> tuple[np.ndarray, np.ndarray]:
    """Run multivariate Chronos-2 Zero-Shot with all 11 covariates."""
    pipe = load_chronos2_pipeline(num_threads=num_threads) if pipeline is None else pipeline
    return predict_chronos2_windows(
        pipe,
        feat_df=feat_df,
        indices=test_indices,
        context_length=context_length,
        horizon=horizon,
        batch_size=batch_size,
    )


def run_chronos2_rolling_lora(
    feat_df: pd.DataFrame,
    splits: list[RollingFoldSplit],
    fold_cache_dir: Path,
    context_length: int = 252,
    horizon: int = 5,
    num_steps: int = 60,
    batch_size: int = 32,
    learning_rate: float = 1e-4,
    lora_r: int = 8,
    lora_alpha: int = 16,
    lora_dropout: float = 0.1,
    predict_batch_size: int = 64,
    num_threads: int = 16,
    seed: int = 42,
    force_retrain: bool = False,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Run 9-fold expanding-window LoRA fine-tuning with crash-safe .npz caching."""
    fold_cache_dir.mkdir(parents=True, exist_ok=True)
    base_pipe = None

    all_indices: list[np.ndarray] = []
    all_spot: list[np.ndarray] = []
    all_50: list[np.ndarray] = []

    lora_cfg = {
        "r": int(lora_r),
        "lora_alpha": int(lora_alpha),
        "lora_dropout": float(lora_dropout),
    }

    for sp in splits:
        cache_path = fold_cache_dir / f"fold_{sp.year}.npz"
        test_idx = np.arange(sp.test_start, sp.test_end + 1, dtype=int)

        if cache_path.exists() and not force_retrain:
            cached = np.load(cache_path)
            if len(cached["indices"]) == len(test_idx):
                all_indices.append(cached["indices"])
                all_spot.append(cached["vol_spot"])
                all_50.append(cached["vol_50"])
                print(f"  [Fold {sp.year}] Loaded cached predictions ({len(test_idx)} days).", flush=True)
                continue

        if base_pipe is None:
            base_pipe = load_chronos2_pipeline(num_threads=num_threads)

        train_inputs = [build_chronos2_series_dict(feat_df, sp.train_start, sp.train_end)]
        val_inputs = [build_chronos2_series_dict(feat_df, sp.val_start, sp.val_end)]

        eval_step_int = min(int(num_steps), max(10, int(num_steps) // 3))
        ckpt_dir = fold_cache_dir / f"ckpt_{sp.year}"
        ft_pipe = base_pipe.fit(
            inputs=train_inputs,
            prediction_length=int(horizon),
            validation_inputs=val_inputs,
            finetune_mode="lora",
            lora_config=lora_cfg,
            context_length=int(context_length),
            learning_rate=float(learning_rate),
            num_steps=int(num_steps),
            batch_size=int(batch_size),
            output_dir=str(ckpt_dir),
            min_past=int(horizon),
            remove_printer_callback=True,
            disable_data_parallel=True,
            seed=int(seed) + sp.year,
            eval_strategy="steps",
            eval_steps=eval_step_int,
            save_strategy="steps",
            save_steps=eval_step_int,
            load_best_model_at_end=True,
            metric_for_best_model="eval_loss",
            greater_is_better=False,
            save_total_limit=1,
            logging_steps=eval_step_int,
            report_to="none",
        )

        vol_spot, vol_50 = predict_chronos2_windows(
            ft_pipe,
            feat_df=feat_df,
            indices=test_idx,
            context_length=context_length,
            horizon=horizon,
            batch_size=predict_batch_size,
        )
        np.savez_compressed(
            cache_path,
            indices=test_idx,
            vol_spot=vol_spot,
            vol_50=vol_50,
        )
        all_indices.append(test_idx)
        all_spot.append(vol_spot)
        all_50.append(vol_50)
        print(
            f"  [Fold {sp.year}] Done: train={sp.train_start}..{sp.train_end}, "
            f"val={sp.val_start}..{sp.val_end}, test={sp.test_start}..{sp.test_end}",
            flush=True,
        )

    return np.concatenate(all_indices), np.concatenate(all_spot), np.concatenate(all_50)
