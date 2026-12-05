"""Volatility forecasting engines: EWMA, GJR-GARCH(1,1), and Chronos-Bolt."""

import warnings
from pathlib import Path

import numpy as np
import requests
from arch import arch_model

from hedging.config import get_project_root


def ewma_vol_5d_series(
    ret_1d: np.ndarray,
    lam: float = 0.94,
    floor: float = 1e-4,
) -> np.ndarray:
    """Compute strictly causal 5-day volatility series via RiskMetrics EWMA."""
    r = np.asarray(ret_1d, dtype=float)
    n = len(r)
    var_1d = np.empty(n, dtype=float)
    valid_init = r[~np.isnan(r)][:20]
    init_var = float(np.var(valid_init)) if len(valid_init) > 1 else 1e-4
    init_var = max(init_var, floor * floor)

    prev_var = init_var
    for t in range(n):
        rt = r[t]
        if np.isnan(rt):
            var_1d[t] = prev_var
        else:
            prev_var = lam * prev_var + (1.0 - lam) * (rt * rt)
            prev_var = max(prev_var, floor * floor)
            var_1d[t] = prev_var

    return np.clip(np.sqrt(5.0 * var_1d), floor, 0.5)


def _gjr_5d_vol_from_params(
    last_ret_pct: float,
    last_var_pct: float,
    omega: float,
    alpha: float,
    gamma: float,
    beta: float,
    horizon: int = 5,
) -> float:
    """Compute h-step cumulative volatility (decimal) from GJR-GARCH(1,1) params."""
    indicator = 1.0 if last_ret_pct < 0.0 else 0.0
    h1 = omega + (alpha + gamma * indicator) * (last_ret_pct * last_ret_pct) + beta * last_var_pct
    persistence = alpha + 0.5 * gamma + beta
    total_var_pct = max(h1, 1e-8)
    curr_h = h1
    for _ in range(1, horizon):
        curr_h = omega + persistence * curr_h
        total_var_pct += max(curr_h, 1e-8)
    return float(np.sqrt(total_var_pct) / 100.0)


def forecast_gjr_garch_5d_vol(
    ret_1d: np.ndarray,
    backtest_indices: np.ndarray,
    context_window: int = 500,
    refit_every: int = 5,
    ewma_fallback: np.ndarray | None = None,
) -> np.ndarray:
    """Strictly causal GJR-GARCH(1,1)-t 5-day volatility forecasts with EWMA fallback."""
    r = np.asarray(ret_1d, dtype=float)
    bt_idx = np.asarray(backtest_indices, dtype=int)
    if ewma_fallback is None:
        ewma_fallback = ewma_vol_5d_series(r)

    preds = np.empty(len(bt_idx), dtype=float)
    fitted_params: tuple[float, float, float, float] | None = None
    last_var_pct = 1.0
    last_t = -1

    for pos, t in enumerate(bt_idx):
        fallback_val = float(ewma_fallback[t])
        do_refit = (pos % refit_every == 0) or (fitted_params is None)

        if do_refit:
            start = max(1, t - context_window + 1)
            win = r[start : t + 1]
            win = win[~np.isnan(win)] * 100.0
            if len(win) < 100:
                preds[pos] = fallback_val
                fitted_params = None
                continue
            try:
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore")
                    am = arch_model(
                        win,
                        mean="Zero",
                        vol="Garch",
                        p=1,
                        o=1,
                        q=1,
                        dist="t",
                        rescale=False,
                    )
                    res = am.fit(disp="off", show_warning=False)
                if res.convergence_flag != 0:
                    raise RuntimeError("GARCH did not converge")
                p_dict = res.params.to_dict()
                omega = float(p_dict["omega"])
                alpha = float(p_dict["alpha[1]"])
                gamma = float(p_dict["gamma[1]"])
                beta = float(p_dict["beta[1]"])
                if omega <= 0 or (alpha + 0.5 * gamma + beta) >= 0.999:
                    raise RuntimeError("Explosive GARCH persistence")

                fcast = res.forecast(horizon=5, reindex=False)
                var_5d_pct = float(np.sum(fcast.variance.to_numpy()[-1]))
                vol_5d = float(np.sqrt(max(var_5d_pct, 1e-8)) / 100.0)
                if not np.isfinite(vol_5d) or vol_5d <= 1e-3 or vol_5d > 0.5:
                    raise RuntimeError("Out-of-range GARCH forecast")

                fitted_params = (omega, alpha, gamma, beta)
                last_var_pct = float(res.conditional_volatility[-1] ** 2)
                last_t = t
                preds[pos] = vol_5d
                continue
            except (RuntimeError, ValueError, KeyError, ArithmeticError, FloatingPointError):
                fitted_params = None
                preds[pos] = fallback_val
                continue

        # Intermediate day: strictly causal variance recursion from last_t + 1 to t.
        assert fitted_params is not None
        omega, alpha, gamma, beta = fitted_params
        try:
            for k in range(last_t + 1, t + 1):
                rk_pct = float(r[k - 1] * 100.0) if not np.isnan(r[k - 1]) else 0.0
                ind = 1.0 if rk_pct < 0.0 else 0.0
                last_var_pct = (
                    omega + (alpha + gamma * ind) * (rk_pct * rk_pct) + beta * last_var_pct
                )
            rt_pct = float(r[t] * 100.0) if not np.isnan(r[t]) else 0.0
            vol_5d = _gjr_5d_vol_from_params(
                rt_pct, last_var_pct, omega, alpha, gamma, beta, horizon=5
            )
            if not np.isfinite(vol_5d) or vol_5d <= 1e-3 or vol_5d > 0.5:
                preds[pos] = fallback_val
            else:
                preds[pos] = vol_5d
            last_t = t
        except (RuntimeError, ValueError, KeyError, ArithmeticError, FloatingPointError):
            preds[pos] = fallback_val

    return np.clip(preds, 1e-3, 0.5)


def _ensure_chronos_local(model_id: str, cache_dir: Path | None = None) -> Path:
    """Download Chronos model files via requests (hf-mirror) and return local dir."""
    slug = model_id.split("/")[-1]
    local_dir = (get_project_root() / "data" / "raw" / slug) if cache_dir is None else cache_dir
    local_dir.mkdir(parents=True, exist_ok=True)
    cfg_path = local_dir / "config.json"
    weights_path = local_dir / "model.safetensors"

    if cfg_path.exists() and weights_path.exists() and weights_path.stat().st_size > 1_000_000:
        return local_dir

    session = requests.Session()
    session.trust_env = False
    base = f"https://hf-mirror.com/{model_id}/resolve/main"
    for fname, dest in [("config.json", cfg_path), ("model.safetensors", weights_path)]:
        if dest.exists() and (fname != "model.safetensors" or dest.stat().st_size > 1_000_000):
            continue
        resp = session.get(f"{base}/{fname}", stream=True, timeout=60)
        resp.raise_for_status()
        tmp_path = dest.with_suffix(dest.suffix + ".tmp")
        with tmp_path.open("wb") as fh:
            for chunk in resp.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    fh.write(chunk)
        tmp_path.replace(dest)
    return local_dir


def forecast_chronos_bolt_5d_vol(
    log_rv_5d: np.ndarray,
    backtest_indices: np.ndarray,
    context_window: int = 252,
    model_id: str = "amazon/chronos-bolt-tiny",
    batch_size: int = 128,
) -> np.ndarray:
    """Zero-shot batch 5-day volatility forecast using Chronos-Bolt median."""
    import torch
    from chronos import BaseChronosPipeline

    series = np.asarray(log_rv_5d, dtype=np.float32)
    bt_idx = np.asarray(backtest_indices, dtype=int)

    windows = np.empty((len(bt_idx), context_window), dtype=np.float32)
    for pos, t in enumerate(bt_idx):
        start = t - context_window + 1
        if start < 0:
            raise ValueError(f"Insufficient history for Chronos context at index {t}.")
        win = series[start : t + 1]
        if np.isnan(win).any():
            raise ValueError(f"NaN found in Chronos input window ending at {t}.")
        windows[pos] = win

    local_dir = _ensure_chronos_local(model_id)
    pipeline = BaseChronosPipeline.from_pretrained(
        str(local_dir),
        local_files_only=True,
        device_map="cpu",
        dtype=torch.float32,
    )

    preds = np.empty(len(bt_idx), dtype=float)
    for start_pos in range(0, len(bt_idx), batch_size):
        end_pos = min(start_pos + batch_size, len(bt_idx))
        batch_tensor = torch.from_numpy(windows[start_pos:end_pos])
        quantiles, _ = pipeline.predict_quantiles(
            inputs=batch_tensor,
            prediction_length=5,
            quantile_levels=[0.5],
        )
        step5_log_rv = quantiles[:, 4, 0].detach().cpu().numpy()
        preds[start_pos:end_pos] = np.exp(step5_log_rv)

    return np.clip(preds, 1e-3, 0.5)
