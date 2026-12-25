"""Reproduce Champion v3 (2-Period Look-Ahead + Asymmetric Hysteresis) and export audit artifacts."""

from __future__ import annotations

import json
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import cvxpy as cp
import numpy as np
import pandas as pd

# Ensure src/ and scripts/ are importable when running directly on Windows paths.
ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from run_m6_extensions import build_causal_if_scenarios

from hedging.backtest.engine import (
    build_lookahead_step_inputs,
    prepare_backtest_panel,
    run_backtest,
    run_lookahead_backtest,
)
from hedging.backtest.metrics import compute_backtest_summary
from hedging.backtest.overfitting_audit import audit_trial_matrix
from hedging.config import get_project_root, load_config
from hedging.optimization.solvers import LookAheadHedgingOptimizer

REF_PARQUET = Path(
    r"C:\Users\Lenovo\.gemini\antigravity\brain\f816e7b7-bb31-4c3e-a87b-77e312a750d7"
    r"\scratch\champion_sprint\track1_multihorizon\02_LA_w75_Hyst_15_03_20_03.parquet"
)

_WORKER_CTX: dict[str, Any] = {}


def _init_worker(
    panel: pd.DataFrame,
    bt_panel: pd.DataFrame,
    cfg: dict[str, Any],
    scenarios_map: dict[str, np.ndarray],
    if_scen: np.ndarray,
    x_prev_traj: np.ndarray,
) -> None:
    _WORKER_CTX["panel"] = panel
    _WORKER_CTX["bt_panel"] = bt_panel
    _WORKER_CTX["cfg"] = cfg
    _WORKER_CTX["scenarios_map"] = scenarios_map
    _WORKER_CTX["if_scen"] = if_scen
    _WORKER_CTX["x_prev_traj"] = x_prev_traj


def _build_dpp_1scen_problem(
    cvar_beta: float,
    futures_bounds: tuple[float, float],
    put_bounds: tuple[float, float],
    futures_margin_rate: float,
    max_margin_usage: float,
    dro_rho: float,
    w_10d: float,
    beta_cost2: float,
    beta_roll: float,
    r_fut: bool,
    r_put: bool,
) -> tuple[cp.Problem, dict[str, cp.Parameter]]:
    """Build a reusable 1-scenario DPP CVXPY problem for fast WS_t evaluation."""
    h1_p = cp.Parameter(1)
    sig1_p = cp.Parameter((1, 2))
    h2_p = cp.Parameter(1)
    sig2_p = cp.Parameter((1, 2))
    x_pe_p = cp.Parameter(2)
    wc_p = cp.Parameter(2, nonneg=True)
    pr_p = cp.Parameter(nonneg=True)

    x1 = cp.Variable(2)
    x2 = cp.Variable(2)
    u1p = cp.Variable(2, nonneg=True)
    u1m = cp.Variable(2, nonneg=True)
    u2p = cp.Variable(2, nonneg=True)
    u2m = cp.Variable(2, nonneg=True)
    x1fp = cp.Variable(nonneg=True)
    x1fn = cp.Variable(nonneg=True)
    x2fp = cp.Variable(nonneg=True)
    x2fn = cp.Variable(nonneg=True)

    w1 = h1_p + sig1_p @ x1
    w2 = h2_p + sig2_p @ x2
    w10 = w1 + w2
    x1_after_roll = cp.hstack([0.0 if r_fut else x1[0], 0.0 if r_put else x1[1]])

    cons: list[cp.Constraint] = [
        x1 == x_pe_p + u1p - u1m,
        x1[0] == x1fp - x1fn,
        x1[0] >= futures_bounds[0],
        x1[0] <= futures_bounds[1],
        x1[1] >= put_bounds[0],
        x1[1] <= put_bounds[1],
        futures_margin_rate * (x1fp + x1fn) + pr_p * x1[1] <= max_margin_usage,
        x2 == x1_after_roll + u2p - u2m,
        x2[0] == x2fp - x2fn,
        x2[0] >= futures_bounds[0],
        x2[0] <= futures_bounds[1],
        x2[1] >= put_bounds[0],
        x2[1] <= put_bounds[1],
        futures_margin_rate * (x2fp + x2fn) + pr_p * x2[1] <= max_margin_usage,
    ]
    eta1 = cp.Variable()
    z1 = cp.Variable(1, nonneg=True)
    cons.append(z1 >= -w1 - eta1)
    cvar1 = eta1 + cp.sum(z1) / (1.0 - cvar_beta)

    eta10 = cp.Variable()
    z10 = cp.Variable(1, nonneg=True)
    cons.append(z10 >= -w10 - eta10)
    cvar10 = eta10 + cp.sum(z10) / (1.0 - cvar_beta)

    risk_expr = (1.0 - w_10d) * cvar1 + w_10d * cvar10
    tx1 = wc_p @ (u1p + u1m)
    tx2 = beta_cost2 * (wc_p @ (u2p + u2m))
    roll_terms = []
    if r_fut:
        roll_terms.append(wc_p[0] * (x1fp + x1fn))
    if r_put:
        roll_terms.append(wc_p[1] * x1[1])
    roll_liq = beta_roll * cp.sum(roll_terms) if roll_terms else 0.0
    dro_expr = dro_rho * (cp.norm2(x1) + beta_cost2 * cp.norm2(x2))

    prob = cp.Problem(cp.Minimize(risk_expr + tx1 + tx2 + roll_liq + dro_expr), cons)
    params = {
        "h1": h1_p,
        "sig1": sig1_p,
        "h2": h2_p,
        "sig2": sig2_p,
        "x_pe": x_pe_p,
        "wc": wc_p,
        "pr": pr_p,
    }
    return prob, params


def _vss_chunk_worker(indices: list[int]) -> list[dict[str, Any]]:
    """Compute (WS_t, RP_t, EEV_t) on the 2-period lookahead objective for a chunk of days."""
    bt_panel = _WORKER_CTX["bt_panel"]
    cfg = _WORKER_CTX["cfg"]
    scen = _WORKER_CTX["scenarios_map"]["chronos2_lora"]
    x_prev_traj = _WORKER_CTX["x_prev_traj"]

    opt_cfg = cfg["optimization"]
    costs_cfg = cfg["costs"]
    la_cfg = cfg["lookahead"]

    alpha = float(opt_cfg["default_alpha"])
    dro_rho = float(opt_cfg["dro_rho_default"])
    cvar_beta = float(opt_cfg["cvar_beta"])
    fut_bounds = (float(opt_cfg["futures_bounds"][0]), float(opt_cfg["futures_bounds"][1]))
    put_bounds = (float(opt_cfg["put_bounds"][0]), float(opt_cfg["put_bounds"][1]))
    fut_margin_rate = float(opt_cfg["futures_margin_rate"])
    max_margin = float(opt_cfg["max_margin_usage"])
    w_10d = float(la_cfg["w_10d"])
    beta_cost2 = float(la_cfg["beta_cost2"])
    beta_roll = float(la_cfg["beta_roll"])

    c_fut = (float(costs_cfg["futures_fee_bps"]) + float(costs_cfg["futures_slippage_bps"])) / 10_000.0
    opt_fee_cny = float(costs_cfg["option_fee_per_contract_cny"])
    opt_slip_px = float(costs_cfg["option_slippage_ticks"]) * float(costs_cfg["option_tick_size"])

    n_scen = int(scen.shape[1])
    rng = np.random.default_rng(int(cfg["project"]["seed"]))
    perm_idx = rng.permutation(n_scen)

    la_rp = LookAheadHedgingOptimizer(
        n_scenarios=n_scen,
        cvar_beta=cvar_beta,
        futures_bounds=fut_bounds,
        put_bounds=put_bounds,
        futures_margin_rate=fut_margin_rate,
        max_margin_usage=max_margin,
        dro_rho=dro_rho,
        w_10d=w_10d,
        beta_cost2=beta_cost2,
        beta_roll=beta_roll,
        solver="CLARABEL",
    )
    la_ev = LookAheadHedgingOptimizer(
        n_scenarios=1,
        cvar_beta=cvar_beta,
        futures_bounds=fut_bounds,
        put_bounds=put_bounds,
        futures_margin_rate=fut_margin_rate,
        max_margin_usage=max_margin,
        dro_rho=dro_rho,
        w_10d=w_10d,
        beta_cost2=beta_cost2,
        beta_roll=beta_roll,
        solver="CLARABEL",
    )

    ws_problems: dict[tuple[bool, bool], tuple[cp.Problem, dict[str, cp.Parameter]]] = {}
    for rf in (False, True):
        for rp in (False, True):
            ws_problems[(rf, rp)] = _build_dpp_1scen_problem(
                cvar_beta,
                fut_bounds,
                put_bounds,
                fut_margin_rate,
                max_margin,
                dro_rho,
                w_10d,
                beta_cost2,
                beta_roll,
                rf,
                rp,
            )

    rows: list[dict[str, Any]] = []
    for t in indices:
        row = bt_panel.iloc[t]
        c_put = (opt_fee_cny / float(row["opt_unit"]) + opt_slip_px) / float(row["close_50"])
        costs_vec = np.array([c_fut, c_put], dtype=float)
        put_ratio = float(row["opt_close"]) / float(row["close_50"])
        x_pe = x_prev_traj[t]

        h1, sig1, h2, sig2, roll_soon = build_lookahead_step_inputs(
            bt_panel=bt_panel, cfg=cfg, scenarios=scen, t=t, perm_idx=perm_idx
        )

        # RP
        res_rp = la_rp.solve(h1, sig1, h2, sig2, x_pe, costs_vec, alpha, roll_soon, put_ratio)
        rp_val = float(res_rp.objective_value)

        # EV -> EEV
        h1_m = np.array([float(np.mean(h1))], dtype=float)
        sig1_m = np.mean(sig1, axis=0, keepdims=True)
        h2_m = np.array([float(np.mean(h2))], dtype=float)
        sig2_m = np.mean(sig2, axis=0, keepdims=True)
        res_ev = la_ev.solve(h1_m, sig1_m, h2_m, sig2_m, x_pe, costs_vec, alpha, roll_soon, put_ratio)
        res_eev = la_rp.solve(
            h1, sig1, h2, sig2, x_pe, costs_vec, alpha, roll_soon, put_ratio, fixed_x1=res_ev.x
        )
        eev_val = float(res_eev.objective_value)

        # WS (average over all 300 1-scenario problems)
        rf_b = bool(roll_soon[0] > 0.5)
        rp_b = bool(roll_soon[1] > 0.5)
        prob_ws, params_ws = ws_problems[(rf_b, rp_b)]
        params_ws["x_pe"].value = x_pe
        params_ws["wc"].value = np.maximum(alpha * costs_vec, 0.0)
        params_ws["pr"].value = max(put_ratio, 0.0)
        ws_vals = np.empty(n_scen, dtype=float)
        for s in range(n_scen):
            params_ws["h1"].value = h1[s : s + 1]
            params_ws["sig1"].value = sig1[s : s + 1]
            params_ws["h2"].value = h2[s : s + 1]
            params_ws["sig2"].value = sig2[s : s + 1]
            prob_ws.solve(solver=cp.CLARABEL, warm_start=True)
            ws_vals[s] = float(prob_ws.value)
        ws_val = float(np.mean(ws_vals))

        rows.append(
            {
                "t": t,
                "date": row["date"],
                "is_strict_oos": bool(row["is_strict_oos"]),
                "ws": ws_val,
                "rp": rp_val,
                "eev": eev_val,
                "vss": eev_val - rp_val,
                "evpi": rp_val - ws_val,
                "violation_ws_rp": ws_val > rp_val + 1e-6,
                "violation_rp_eev": rp_val > eev_val + 1e-6,
            }
        )
    return rows


def _plateau_worker(spec: dict[str, Any]) -> tuple[dict[str, Any], pd.DataFrame]:
    bt_panel = _WORKER_CTX["bt_panel"]
    cfg = _WORKER_CTX["cfg"]
    scen = _WORKER_CTX["scenarios_map"]["chronos2_lora"]
    df = run_lookahead_backtest(
        bt_panel=bt_panel,
        cfg=cfg,
        scenarios=scen,
        dro_rho=float(spec["dro_rho"]),
        w_10d=float(spec["w_10d"]),
        hysteresis_cfg=spec["hysteresis_cfg"],
        use_hysteresis=bool(spec["use_hysteresis"]),
    )
    return spec, df


def _gate5_trial_worker(spec: dict[str, Any]) -> tuple[str, np.ndarray]:
    name = str(spec["name"])
    kwargs = dict(spec["kwargs"])
    bt_panel = _WORKER_CTX["bt_panel"]
    cfg = _WORKER_CTX["cfg"]
    scen_key = kwargs.pop("scen_key", None)
    if scen_key is not None:
        kwargs["scenarios"] = _WORKER_CTX["scenarios_map"][scen_key]
    if kwargs.pop("use_full_panel", False):
        kwargs["full_panel"] = _WORKER_CTX["panel"]
    if kwargs.pop("use_if_scen", False):
        kwargs["if_scenarios"] = _WORKER_CTX["if_scen"]
    df = run_backtest(bt_panel, cfg, **kwargs)
    return name, df["net_ret"].to_numpy(dtype=float)


def _compute_x_prev_eff_trajectory(bt_panel: pd.DataFrame, df_v3: pd.DataFrame) -> np.ndarray:
    """Reconstruct exact x_prev_eff[t] encountered at each day t in Champion v3."""
    n_rows = len(bt_panel)
    ih_roll = bt_panel["ih_roll_flag"].to_numpy(dtype=bool)
    opt_roll = bt_panel["opt_roll_flag"].to_numpy(dtype=bool)
    close_50 = bt_panel["close_50"].to_numpy(dtype=float)
    x_fut = df_v3["x_fut"].to_numpy(dtype=float)
    x_put = df_v3["x_put"].to_numpy(dtype=float)

    traj = np.zeros((n_rows, 2), dtype=float)
    x_ih_prev = 0.0
    n_put_prev = 0.0
    for t in range(n_rows):
        x_eff_fut = 0.0 if (t > 0 and ih_roll[t]) else x_ih_prev
        x_put_mtm = n_put_prev * close_50[t]
        x_eff_put = 0.0 if (t > 0 and opt_roll[t]) else x_put_mtm
        traj[t, 0] = x_eff_fut
        traj[t, 1] = x_eff_put
        x_ih_prev = float(x_fut[t])
        n_put_prev = float(x_put[t] / close_50[t])
    return traj


def main() -> None:
    """Run Champion v3 reproduction, parity check, and all audit exports."""
    t0 = time.perf_counter()
    cfg = load_config()
    root = get_project_root()
    processed_dir = root / cfg["paths"]["processed_dir"]
    tables_dir = root / cfg["paths"]["outputs_dir"] / "tables"
    tables_dir.mkdir(parents=True, exist_ok=True)

    tdpy = int(cfg["horizon"]["trading_days_per_year"])
    alpha = float(cfg["optimization"]["default_alpha"])
    dro_rho = float(cfg["optimization"]["dro_rho_default"])
    stress_periods: dict[str, list[str]] = cfg["stress_periods"]

    panel = pd.read_parquet(processed_dir / "market_panel.parquet")
    options_df = pd.read_parquet(processed_dir / "options_50etf_clean.parquet")
    bt_panel = prepare_backtest_panel(panel, options_df)

    scen_lora = np.load(processed_dir / "scenarios_chronos2_lora.npz")["scenarios"]
    scenarios_map = {
        "saa": np.load(processed_dir / "scenarios_saa.npz")["scenarios"],
        "gjr_garch": np.load(processed_dir / "scenarios_gjr_garch.npz")["scenarios"],
        "chronos_bolt": np.load(processed_dir / "scenarios_chronos_bolt.npz")["scenarios"],
        "chronos2_zs": np.load(processed_dir / "scenarios_chronos2_zeroshot.npz")["scenarios"],
        "chronos2_lora": scen_lora,
    }
    if_scen = build_causal_if_scenarios(
        panel, bt_panel, scenarios_map["chronos_bolt"], seed=int(cfg["project"]["seed"])
    )

    # 1. Reproduce Champion v3 and assert bit-for-bit parity <= 1e-6
    print("1/6 Reproducing Champion v3 (2-Period Look-Ahead + Asymmetric Hysteresis)...", flush=True)
    df_v3 = run_lookahead_backtest(bt_panel=bt_panel, cfg=cfg, scenarios=scen_lora)
    if REF_PARQUET.exists():
        ref_df = pd.read_parquet(REF_PARQUET)
        for col in (
            "gross_ret",
            "cost",
            "net_ret",
            "x_fut",
            "x_put",
            "turnover",
            "part_fut",
            "part_put",
            "margin_usage",
            "nav",
        ):
            max_diff = float(np.max(np.abs(df_v3[col].to_numpy() - ref_df[col].to_numpy())))
            assert max_diff <= 1e-6, f"Parity mismatch in {col}: {max_diff}"
        print("  Bit-for-bit parity vs reference parquet verified (<= 1e-6).", flush=True)

    df_v3.to_parquet(processed_dir / "champion_v3_daily.parquet", index=False)

    # 2. Export champion_v3_summary.csv & champion_v3_margin_stats.json & champion_v3_calendar_years.csv
    print("2/6 Exporting summary, margin stats, and calendar-year breakdown...", flush=True)
    df_nh = run_backtest(bt_panel, cfg, mode="no_hedge")
    df_v2 = run_backtest(
        bt_panel,
        cfg,
        mode="convex",
        scenarios=scen_lora,
        objective="cvar_lp",
        alpha=alpha,
        dro_rho=dro_rho,
    )

    all_mask = np.ones(len(df_v3), dtype=bool)
    oos_mask = df_v3["is_strict_oos"].to_numpy(dtype=bool)
    dates_v3 = pd.to_datetime(df_v3["date"])

    summary_rows: list[dict[str, Any]] = []
    for strat_name, df_s in [
        ("Champion_v3_LA_Hyst", df_v3),
        ("v2_Chronos2_LoRA_DRO_CVaR", df_v2),
        ("No_Hedge", df_nh),
    ]:
        for sample_label, mask in [("Full_2018_2026", all_mask), ("OOS_2024_2026", oos_mask)]:
            s = compute_backtest_summary(df_s.loc[mask], trading_days_per_year=tdpy)
            s["strategy"] = strat_name
            s["sample"] = sample_label
            summary_rows.append(s)

    for reg_name, (s_str, e_str) in stress_periods.items():
        rmask = ((dates_v3 >= pd.Timestamp(s_str)) & (dates_v3 <= pd.Timestamp(e_str))).to_numpy()
        if np.any(rmask):
            s = compute_backtest_summary(df_v3.loc[rmask], trading_days_per_year=tdpy)
            s["strategy"] = "Champion_v3_LA_Hyst"
            s["sample"] = reg_name
            summary_rows.append(s)

    pd.DataFrame(summary_rows).to_csv(tables_dir / "champion_v3_summary.csv", index=False)

    margin_limit = float(cfg["optimization"]["max_margin_usage"])
    adv_limit = float(cfg["real_data"]["max_adv_participation"])
    m_arr = df_v3["margin_usage"].to_numpy(dtype=float)
    pf_arr = df_v3["part_fut"].to_numpy(dtype=float)
    pp_arr = df_v3["part_put"].to_numpy(dtype=float)
    margin_stats = {
        "n_days": len(df_v3),
        "max_margin_usage": float(np.max(m_arr)),
        "p99_margin_usage": float(np.percentile(m_arr, 99)),
        "p95_margin_usage": float(np.percentile(m_arr, 95)),
        "mean_margin_usage": float(np.mean(m_arr)),
        "margin_limit": margin_limit,
        "n_margin_breaches": int(np.sum(m_arr > margin_limit + 1e-6)),
        "max_adv_participation": float(max(np.max(pf_arr), np.max(pp_arr))),
        "max_part_fut": float(np.max(pf_arr)),
        "max_part_put": float(np.max(pp_arr)),
        "adv_limit": adv_limit,
        "n_adv_breaches": int(np.sum((pf_arr > adv_limit + 1e-6) | (pp_arr > adv_limit + 1e-6))),
        "avg_fut_weight": float(df_v3["x_fut"].mean()),
        "avg_put_weight": float(df_v3["x_put"].mean()),
        "pct_days_fut_active": float(np.mean(np.abs(df_v3["x_fut"]) > 1e-6)),
        "pct_days_put_active": float(np.mean(np.abs(df_v3["x_put"]) > 1e-6)),
    }
    (tables_dir / "champion_v3_margin_stats.json").write_text(
        json.dumps(margin_stats, indent=2), encoding="utf-8"
    )

    cal_rows: list[dict[str, Any]] = []
    years = sorted(dates_v3.dt.year.unique().tolist())
    for yr in years:
        ymask = (dates_v3.dt.year == yr).to_numpy()
        s_v3 = compute_backtest_summary(df_v3.loc[ymask], trading_days_per_year=tdpy)
        s_nh = compute_backtest_summary(df_nh.loc[ymask], trading_days_per_year=tdpy)
        s_v3["year"] = int(yr)
        s_v3["nh_ann_return"] = s_nh["ann_return"]
        s_v3["nh_sharpe"] = s_nh["sharpe"]
        s_v3["nh_max_drawdown"] = s_nh["max_drawdown"]
        cal_rows.append(s_v3)
    pd.DataFrame(cal_rows).to_csv(tables_dir / "champion_v3_calendar_years.csv", index=False)

    # 3. Realized EV vs RP + 2-Period Birge-Louveaux VSS (WS <= RP <= EEV)
    print("3/6 Running realized EV vs RP and 2-period Birge-Louveaux VSS (1,995 days)...", flush=True)
    df_v3_ev = run_lookahead_backtest(
        bt_panel=bt_panel, cfg=cfg, scenarios=scen_lora, ev_deterministic=True
    )
    x_prev_traj = _compute_x_prev_eff_trajectory(bt_panel, df_v3)

    n_workers = min(4, os.cpu_count() or 4)
    chunks = [list(arr) for arr in np.array_split(np.arange(len(bt_panel)), n_workers)]
    vss_rows: list[dict[str, Any]] = []
    with ProcessPoolExecutor(
        max_workers=n_workers,
        initializer=_init_worker,
        initargs=(panel, bt_panel, cfg, scenarios_map, if_scen, x_prev_traj),
    ) as pool:
        futs = [pool.submit(_vss_chunk_worker, ch) for ch in chunks if len(ch) > 0]
        for fut in as_completed(futs):
            vss_rows.extend(fut.result())

    vss_daily_df = pd.DataFrame(vss_rows).sort_values("t").reset_index(drop=True)
    n_viol_ws = int(vss_daily_df["violation_ws_rp"].sum())
    n_viol_eev = int(vss_daily_df["violation_rp_eev"].sum())
    assert n_viol_ws == 0 and n_viol_eev == 0, (
        f"2-period VSS sandwich violation: WS>RP={n_viol_ws}, RP>EEV={n_viol_eev}"
    )

    vss_dates = pd.to_datetime(vss_daily_df["date"])
    slices: list[tuple[str, np.ndarray]] = [
        ("full_sample", all_mask),
        ("strict_oos", oos_mask),
    ]
    for rname, (s_str, e_str) in stress_periods.items():
        rmask = ((vss_dates >= pd.Timestamp(s_str)) & (vss_dates <= pd.Timestamp(e_str))).to_numpy()
        if np.any(rmask):
            slices.append((rname, rmask))

    vss_summary_rows: list[dict[str, Any]] = []
    for slabel, mask in slices:
        sub_v = vss_daily_df.loc[mask]
        s_ev = compute_backtest_summary(df_v3_ev.loc[mask], trading_days_per_year=tdpy)
        s_rp = compute_backtest_summary(df_v3.loc[mask], trading_days_per_year=tdpy)
        eev_mean = float(sub_v["eev"].mean())
        vss_mean = float(sub_v["vss"].mean())
        vss_summary_rows.append(
            {
                "slice": slabel,
                "n_days": len(sub_v),
                "n_violations_ws_rp": int(sub_v["violation_ws_rp"].sum()),
                "n_violations_rp_eev": int(sub_v["violation_rp_eev"].sum()),
                "ws_mean": float(sub_v["ws"].mean()),
                "rp_mean": float(sub_v["rp"].mean()),
                "eev_mean": eev_mean,
                "vss_mean": vss_mean,
                "evpi_mean": float(sub_v["evpi"].mean()),
                "vss_pct_eev_mean": float(vss_mean / max(abs(eev_mean), 1e-12)),
                "realized_ev_ann_return": s_ev["ann_return"],
                "realized_ev_sharpe": s_ev["sharpe"],
                "realized_ev_max_drawdown": s_ev["max_drawdown"],
                "realized_rp_ann_return": s_rp["ann_return"],
                "realized_rp_sharpe": s_rp["sharpe"],
                "realized_rp_max_drawdown": s_rp["max_drawdown"],
                "realized_cagr_diff": s_rp["ann_return"] - s_ev["ann_return"],
                "realized_sharpe_diff": s_rp["sharpe"] - s_ev["sharpe"],
            }
        )
    pd.DataFrame(vss_summary_rows).to_csv(tables_dir / "champion_v3_vss_summary.csv", index=False)

    # 4. Neighborhood plateau sweep
    print("4/6 Running Champion v3 neighborhood plateau sweep...", flush=True)
    hyst_champ = {"theta_enter": 0.15, "delta_inc": 0.03, "delta_dec": 0.20, "theta_exit": 0.03}
    plateau_specs: list[dict[str, Any]] = [
        {"label": "LA_w50_ChampHyst", "w_10d": 0.50, "dro_rho": 0.05, "use_hysteresis": True, "hysteresis_cfg": hyst_champ},
        {"label": "LA_w60_ChampHyst", "w_10d": 0.60, "dro_rho": 0.05, "use_hysteresis": True, "hysteresis_cfg": hyst_champ},
        {"label": "LA_w90_ChampHyst", "w_10d": 0.90, "dro_rho": 0.05, "use_hysteresis": True, "hysteresis_cfg": hyst_champ},
        {"label": "LA_w75_NoHyst", "w_10d": 0.75, "dro_rho": 0.05, "use_hysteresis": False, "hysteresis_cfg": None},
        {
            "label": "LA_w75_Hyst_10_02_15_03",
            "w_10d": 0.75,
            "dro_rho": 0.05,
            "use_hysteresis": True,
            "hysteresis_cfg": {"theta_enter": 0.10, "delta_inc": 0.02, "delta_dec": 0.15, "theta_exit": 0.03},
        },
        {
            "label": "LA_w75_Hyst_12_024_16_024",
            "w_10d": 0.75,
            "dro_rho": 0.05,
            "use_hysteresis": True,
            "hysteresis_cfg": {"theta_enter": 0.12, "delta_inc": 0.024, "delta_dec": 0.16, "theta_exit": 0.024},
        },
        {
            "label": "LA_w75_Hyst_18_036_24_036",
            "w_10d": 0.75,
            "dro_rho": 0.05,
            "use_hysteresis": True,
            "hysteresis_cfg": {"theta_enter": 0.18, "delta_inc": 0.036, "delta_dec": 0.24, "theta_exit": 0.036},
        },
        {"label": "LA_w75_ChampHyst_rho00", "w_10d": 0.75, "dro_rho": 0.0, "use_hysteresis": True, "hysteresis_cfg": hyst_champ},
        {"label": "LA_w75_ChampHyst_rho02", "w_10d": 0.75, "dro_rho": 0.02, "use_hysteresis": True, "hysteresis_cfg": hyst_champ},
        {"label": "LA_w75_ChampHyst_rho08", "w_10d": 0.75, "dro_rho": 0.08, "use_hysteresis": True, "hysteresis_cfg": hyst_champ},
    ]
    plateau_dfs: dict[str, pd.DataFrame] = {"Champion_v3_w75_Hyst_15_03_20_03": df_v3}
    plateau_meta: dict[str, dict[str, Any]] = {
        "Champion_v3_w75_Hyst_15_03_20_03": {
            "label": "Champion_v3_w75_Hyst_15_03_20_03",
            "w_10d": 0.75,
            "dro_rho": 0.05,
            "use_hysteresis": True,
            "hysteresis_cfg": hyst_champ,
        }
    }
    with ProcessPoolExecutor(
        max_workers=n_workers,
        initializer=_init_worker,
        initargs=(panel, bt_panel, cfg, scenarios_map, if_scen, x_prev_traj),
    ) as pool:
        futs = [pool.submit(_plateau_worker, sp) for sp in plateau_specs]
        for fut in as_completed(futs):
            sp, df_p = fut.result()
            plateau_dfs[sp["label"]] = df_p
            plateau_meta[sp["label"]] = sp

    plateau_rows: list[dict[str, Any]] = []
    for lbl, df_p in plateau_dfs.items():
        sp = plateau_meta[lbl]
        hc = sp["hysteresis_cfg"] or {"theta_enter": 0.0, "delta_inc": 0.0, "delta_dec": 0.0, "theta_exit": 0.0}
        for s_name, mask in [("Full_2018_2026", all_mask), ("OOS_2024_2026", oos_mask)]:
            s = compute_backtest_summary(df_p.loc[mask], trading_days_per_year=tdpy)
            s["label"] = lbl
            s["sample"] = s_name
            s["w_10d"] = float(sp["w_10d"])
            s["dro_rho"] = float(sp["dro_rho"])
            s["use_hysteresis"] = bool(sp["use_hysteresis"])
            s["theta_enter"] = float(hc["theta_enter"])
            s["delta_inc"] = float(hc["delta_inc"])
            s["delta_dec"] = float(hc["delta_dec"])
            s["theta_exit"] = float(hc["theta_exit"])
            plateau_rows.append(s)
    pd.DataFrame(plateau_rows).sort_values(["sample", "label"]).to_csv(
        tables_dir / "champion_v3_plateau.csv", index=False
    )

    # 5. Gate 5 Statistical Overfitting Audit across full M5+M6+M7+v3 trial pool
    print("5/6 Running Gate 5 statistical audit (M5+M6+M7+v3 trials)...", flush=True)
    alpha_grid = [float(a) for a in cfg["optimization"]["alpha_grid"]]
    dro_rho_grid = [float(r) for r in cfg["optimization"]["dro_rho_grid"]]
    vrp_grid = [float(v) for v in cfg["costs"]["vrp_grid"] if float(v) > 0.0]

    gate5_specs: list[dict[str, Any]] = [
        {"name": "M5_Baseline_No_Hedge", "kwargs": {"mode": "no_hedge"}},
        {"name": "M5_Baseline_Beta_Delta", "kwargs": {"mode": "beta_delta", "use_full_panel": True}},
    ]
    for fam, skey, obj in [
        ("SAA_MV", "saa", "mv_socp"),
        ("GJR_GARCH_MV", "gjr_garch", "mv_socp"),
        ("Chronos_MV", "chronos_bolt", "mv_socp"),
        ("Chronos_SemiVar", "chronos_bolt", "semivar_socp"),
        ("Chronos_CVaR", "chronos_bolt", "cvar_lp"),
    ]:
        for a in alpha_grid:
            gate5_specs.append(
                {
                    "name": f"M5_Frontier_{fam}_alpha_{a:g}",
                    "kwargs": {"mode": "convex", "scen_key": skey, "objective": obj, "alpha": a},
                }
            )
    for sname, skw in [
        ("M5_Sens_Weekly_5D", {"rebalance_every": 5, "alpha": alpha}),
        ("M5_Sens_Zero_Cost", {"cost_multiplier": 0.0, "alpha": 0.0}),
        ("M5_Sens_2x_Cost", {"cost_multiplier": 2.0, "alpha": alpha}),
        *((f"M5_Sens_VRP_{v:g}", {"vrp_spread": v, "alpha": alpha}) for v in vrp_grid),
        ("M5_Sens_Zero_Basis", {"zero_basis_mode": True, "alpha": alpha}),
    ]:
        gate5_specs.append(
            {
                "name": sname,
                "kwargs": {"mode": "convex", "scen_key": "chronos_bolt", "objective": "cvar_lp", **skw},
            }
        )
    for rho in dro_rho_grid:
        if rho > 0.0:
            gate5_specs.append(
                {
                    "name": f"M6a_DRO_rho_{rho:g}",
                    "kwargs": {"mode": "convex", "scen_key": "chronos_bolt", "objective": "cvar_lp", "alpha": alpha, "dro_rho": rho},
                }
            )
    gate5_specs.append(
        {"name": "M6d_IF_Put", "kwargs": {"mode": "convex", "scen_key": "chronos_bolt", "objective": "cvar_lp", "alpha": alpha, "futures_universe": "if", "use_if_scen": True}}
    )
    gate5_specs.append(
        {"name": "M6d_IH_IF_Put", "kwargs": {"mode": "convex", "scen_key": "chronos_bolt", "objective": "cvar_lp", "alpha": alpha, "futures_universe": "ih_if", "use_if_scen": True}}
    )
    for c2_key, c2_label in [("chronos2_zs", "Chronos2_ZS"), ("chronos2_lora", "Chronos2_LoRA")]:
        for opt_label, obj, dro_r in [("MV", "mv_socp", 0.0), ("CVaR", "cvar_lp", 0.0), ("DRO_0.05", "cvar_lp", 0.05)]:
            gate5_specs.append(
                {
                    "name": f"M7_{c2_label}_{opt_label}",
                    "kwargs": {"mode": "convex", "scen_key": c2_key, "objective": obj, "alpha": alpha, "dro_rho": dro_r},
                }
            )

    trial_rets: dict[str, np.ndarray] = {}
    with ProcessPoolExecutor(
        max_workers=n_workers,
        initializer=_init_worker,
        initargs=(panel, bt_panel, cfg, scenarios_map, if_scen, x_prev_traj),
    ) as pool:
        futs = [pool.submit(_gate5_trial_worker, sp) for sp in gate5_specs]
        for fut in as_completed(futs):
            nm, r_arr = fut.result()
            trial_rets[nm] = r_arr

    for lbl, df_p in plateau_dfs.items():
        trial_rets[f"v3_{lbl}"] = df_p["net_ret"].to_numpy(dtype=float)

    all_names = [sp["name"] for sp in gate5_specs] + [f"v3_{lbl}" for lbl in plateau_dfs]
    ret_mat = np.column_stack([trial_rets[nm] for nm in all_names])
    audit_rows, _ = audit_trial_matrix(
        trial_names=all_names,
        return_matrix=ret_mat,
        n_groups=8,
        n_test_groups=4,
        embargo=5,
        fdr_alpha=0.05,
    )
    audit_df = pd.DataFrame(audit_rows)
    audit_df.to_csv(tables_dir / "champion_v3_gate5_audit.csv", index=False)

    # 6. Print final verified numbers
    v3_full = compute_backtest_summary(df_v3.loc[all_mask], trading_days_per_year=tdpy)
    v3_oos = compute_backtest_summary(df_v3.loc[oos_mask], trading_days_per_year=tdpy)
    v3_g5 = audit_df.loc[audit_df["trial"] == "v3_Champion_v3_w75_Hyst_15_03_20_03"].iloc[0]
    print(
        f"6/6 Done in {time.perf_counter() - t0:.1f}s | "
        f"Full: CAGR={v3_full['ann_return']*100:.2f}%, Vol={v3_full['ann_vol']*100:.2f}%, "
        f"SR={v3_full['sharpe']:.3f}, MaxDD={v3_full['max_drawdown']*100:.2f}%, Cost={v3_full['ann_cost_drag']*100:.3f}%/yr | "
        f"OOS: CAGR={v3_oos['ann_return']*100:.2f}%, SR={v3_oos['sharpe']:.3f}, "
        f"MaxDD={v3_oos['max_drawdown']*100:.2f}%, Cost={v3_oos['ann_cost_drag']*100:.3f}%/yr | "
        f"Gate5 DSR={v3_g5['dsr']:.4f} (N={len(all_names)})",
        flush=True,
    )


if __name__ == "__main__":
    main()
