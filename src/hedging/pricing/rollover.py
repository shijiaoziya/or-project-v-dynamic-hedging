"""Monthly contract calendar and forced rollover schedule (SSE 50ETF 4th-Wednesday rule)."""

import calendar
from dataclasses import dataclass

import pandas as pd


def fourth_wednesday(year: int, month: int) -> pd.Timestamp:
    """Return the 4th Wednesday of a given calendar month (SSE option expiry)."""
    cal = calendar.monthcalendar(year, month)
    wednesdays = [week[calendar.WEDNESDAY] for week in cal if week[calendar.WEDNESDAY] != 0]
    return pd.Timestamp(year=year, month=month, day=wednesdays[3])


@dataclass(frozen=True)
class _MonthlyContract:
    contract_id: str
    expiry_date: pd.Timestamp
    expiry_idx: int


def _build_monthly_candidates(
    dates_index: pd.DatetimeIndex,
    extra_months: int = 4,
) -> list[_MonthlyContract]:
    first_date = dates_index[0]
    last_date = dates_index[-1]
    start_period = pd.Period(first_date, freq="M")
    end_period = pd.Period(last_date, freq="M") + extra_months

    candidates: list[_MonthlyContract] = []
    for p in pd.period_range(start_period, end_period, freq="M"):
        exp_dt = fourth_wednesday(p.year, p.month)
        pos = int(dates_index.searchsorted(exp_dt, side="left"))
        if pos < len(dates_index):
            actual_exp_dt = dates_index[pos]
            exp_idx = pos
        else:
            # Estimate future trading-day index beyond the end of the dataset (~21 trading days/mo).
            months_ahead = (p - pd.Period(last_date, freq="M")).n
            exp_idx = len(dates_index) - 1 + max(months_ahead, 1) * 21
            actual_exp_dt = exp_dt
        candidates.append(
            _MonthlyContract(
                contract_id=f"{p.year:04d}-{p.month:02d}",
                expiry_date=actual_exp_dt,
                expiry_idx=exp_idx,
            )
        )
    return candidates


def build_monthly_contract_schedule(
    dates: pd.Series,
    price_series: pd.Series,
    roll_days_before_expiry: int = 5,
    moneyness: float = 1.0,
    trading_days_per_year: int = 252,
) -> pd.DataFrame:
    """Build daily active contract schedule with T - t <= roll_days forced rollover."""
    dates_dt = pd.to_datetime(dates).reset_index(drop=True)
    prices = pd.to_numeric(price_series).reset_index(drop=True).to_numpy(dtype=float)
    if not dates_dt.is_monotonic_increasing or dates_dt.duplicated().any():
        raise ValueError("dates must be strictly increasing without duplicates.")
    if len(dates_dt) != len(prices) or len(dates_dt) == 0:
        raise ValueError("dates and price_series must have the same positive length.")

    dates_index = pd.DatetimeIndex(dates_dt)
    candidates = _build_monthly_candidates(dates_index)

    def _pick_next_contract(day_idx: int, min_ptr: int) -> tuple[int, _MonthlyContract]:
        for ptr in range(min_ptr, len(candidates)):
            if candidates[ptr].expiry_idx - day_idx > roll_days_before_expiry:
                return ptr, candidates[ptr]
        raise RuntimeError(f"No valid future contract found at day index {day_idx}.")

    ptr, active = _pick_next_contract(0, 0)
    active_strike = float(moneyness) * prices[0]

    rows: list[dict[str, object]] = []
    for i in range(len(dates_dt)):
        if i > 0 and (active.expiry_idx - i) <= roll_days_before_expiry:
            old_id = active.contract_id
            old_strike = active_strike
            old_tau_days = active.expiry_idx - i
            old_tau = max(old_tau_days / float(trading_days_per_year), 0.0)
            ptr, active = _pick_next_contract(i, ptr + 1)
            active_strike = float(moneyness) * prices[i]
            is_roll = True
        else:
            old_id = None
            old_strike = float("nan")
            old_tau_days = -1
            old_tau = float("nan")
            is_roll = False

        tau_days = active.expiry_idx - i
        tau = tau_days / float(trading_days_per_year)
        rows.append(
            {
                "date": dates_dt.iloc[i],
                "contract_id": active.contract_id,
                "strike": active_strike,
                "expiry_date": active.expiry_date,
                "tau_days": tau_days,
                "tau": tau,
                "is_roll_day": is_roll,
                "old_contract_id": old_id,
                "old_strike": old_strike,
                "old_tau_days": old_tau_days,
                "old_tau": old_tau,
            }
        )

    return pd.DataFrame(rows)
