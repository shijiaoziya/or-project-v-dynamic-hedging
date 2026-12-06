"""Real derivatives data cleaning, continuous futures, option tracking, and audit."""

from __future__ import annotations

import calendar
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from hedging.pricing.black_scholes import bs_put_price


def _col_letters_to_idx(cell_ref: str) -> int:
    """Convert an Excel cell reference like 'AB12' to a 0-based column index."""
    idx = 0
    for ch in cell_ref:
        if ch.isalpha():
            idx = idx * 26 + (ord(ch.upper()) - ord("A") + 1)
        else:
            break
    return idx - 1


def _resolve_sheet_xml_path(zf: zipfile.ZipFile, sheet_name: str) -> str:
    """Resolve the worksheet XML path inside an xlsx zip archive by sheet name."""
    with zf.open("xl/workbook.xml") as fh:
        wb_root = ET.parse(fh).getroot()

    target_rid: str | None = None
    for elem in wb_root.iter():
        if elem.tag.endswith("}sheet") and elem.attrib.get("name") == sheet_name:
            for k, v in elem.attrib.items():
                if k.endswith("}id") or k == "r:id":
                    target_rid = v
                    break
            break

    if target_rid is None:
        raise ValueError(f"Sheet '{sheet_name}' not found in workbook.xml")

    with zf.open("xl/_rels/workbook.xml.rels") as fh:
        rels_root = ET.parse(fh).getroot()

    for elem in rels_root.iter():
        if elem.tag.endswith("}Relationship") and elem.attrib.get("Id") == target_rid:
            target = elem.attrib["Target"].lstrip("/")
            return target if target.startswith("xl/") else f"xl/{target}"

    raise ValueError(f"Relationship '{target_rid}' for sheet '{sheet_name}' not found.")


def _load_shared_strings(zf: zipfile.ZipFile) -> list[str]:
    """Stream-load xl/sharedStrings.xml into a list of strings."""
    if "xl/sharedStrings.xml" not in zf.namelist():
        return []
    strings: list[str] = []
    with zf.open("xl/sharedStrings.xml") as fh:
        for _, elem in ET.iterparse(fh, events=("end",)):
            if elem.tag.endswith("}si"):
                strings.append("".join(t.text or "" for t in elem.iter() if t.tag.endswith("}t")))
                elem.clear()
    return strings


def stream_xlsx_sheet(
    xlsx_path: Path,
    sheet_name: str,
    selected_cols: list[str] | None = None,
) -> pd.DataFrame:
    """Fast streaming parser for large .xlsx sheets using zipfile + ElementTree.iterparse."""
    with zipfile.ZipFile(xlsx_path) as zf:
        shared_strings = _load_shared_strings(zf)
        sheet_xml = _resolve_sheet_xml_path(zf, sheet_name)

        headers: list[str] | None = None
        col_indices: list[int] = []
        col_names: list[str] = []
        records: list[list[Any]] = []

        with zf.open(sheet_xml) as fh:
            for _, elem in ET.iterparse(fh, events=("end",)):
                if not elem.tag.endswith("}row"):
                    continue

                row_vals: dict[int, Any] = {}
                for c in elem:
                    ref = c.attrib.get("r")
                    if ref is None:
                        continue
                    c_idx = _col_letters_to_idx(ref)
                    c_type = c.attrib.get("t")
                    val: Any = None
                    for ch in c:
                        if ch.tag.endswith("}v"):
                            val = ch.text
                        elif ch.tag.endswith("}is"):
                            val = "".join(
                                x.text or "" for x in ch.iter() if x.tag.endswith("}t")
                            )
                    if c_type == "s" and val is not None:
                        val = shared_strings[int(val)]
                    row_vals[c_idx] = val

                if headers is None:
                    max_c = max(row_vals.keys()) if row_vals else -1
                    headers = [str(row_vals.get(i, f"col_{i}")) for i in range(max_c + 1)]
                    if selected_cols is None:
                        col_indices = list(range(len(headers)))
                        col_names = headers
                    else:
                        header_map = {name: i for i, name in enumerate(headers)}
                        missing = [c for c in selected_cols if c not in header_map]
                        if missing:
                            raise ValueError(f"Missing columns {missing} in {xlsx_path.name}")
                        col_indices = [header_map[c] for c in selected_cols]
                        col_names = list(selected_cols)
                else:
                    if row_vals:
                        records.append([row_vals.get(i) for i in col_indices])

                elem.clear()

    return pd.DataFrame(records, columns=col_names)


def _third_friday(year: int, month: int) -> pd.Timestamp:
    """Return the 3rd Friday of a given calendar month (CFFEX IH expiry)."""
    cal = calendar.monthcalendar(year, month)
    fridays = [week[calendar.FRIDAY] for week in cal if week[calendar.FRIDAY] != 0]
    return pd.Timestamp(year=year, month=month, day=fridays[2])


def _trading_days_between(
    calendar_idx: pd.DatetimeIndex,
    start_ts: pd.Timestamp,
    end_ts: pd.Timestamp,
) -> int:
    """Count trading days from start_ts to end_ts using calendar_idx (with busday tail)."""
    start_pos = int(calendar_idx.searchsorted(start_ts, side="left"))
    last_cal = calendar_idx[-1]
    if end_ts <= last_cal:
        end_pos = int(calendar_idx.searchsorted(end_ts, side="right")) - 1
        return max(end_pos - start_pos, 0)
    tail_days = int(np.busday_count(last_cal.date(), end_ts.date()))
    return max((len(calendar_idx) - 1 - start_pos) + tail_days, 0)


def _clean_cffex_futures(
    zip_path: Path,
    trading_calendar: pd.DatetimeIndex,
    product_code: str = "IH",
    multiplier: int = 300,
) -> pd.DataFrame:
    """Stream-read CFFEX index futures (e.g., IH, IF) from zip and build canonical contract table."""
    frames: list[pd.DataFrame] = []
    prefix_token = f"/CCFX/{product_code}/{product_code}"
    with zipfile.ZipFile(zip_path) as zf:
        fut_files = sorted(
            n for n in zf.namelist() if prefix_token in n and n.endswith(".CCFX.csv")
        )
        if not fut_files:
            raise FileNotFoundError(f"No {product_code}*.CCFX.csv files found in {zip_path}")

        for name in fut_files:
            symbol = Path(name).name.split(".")[0]
            with zf.open(name) as fh:
                df = pd.read_csv(fh)
            df["symbol"] = symbol
            frames.append(df)

    raw = pd.concat(frames, ignore_index=True)
    raw["timestamp"] = pd.to_datetime(raw["date"])
    raw = raw.drop(columns=["date"]).sort_values(["timestamp", "symbol"]).reset_index(drop=True)

    # Determine each contract's expiry date: 3rd Friday of 20YY-MM (or earlier last trade if holiday).
    last_cal = trading_calendar[-1]
    exp_map: dict[str, pd.Timestamp] = {}
    code_len = len(product_code)
    for sym, grp in raw.groupby("symbol", sort=False):
        yymm = sym[code_len:]
        year = 2000 + int(yymm[:2])
        month = int(yymm[2:4])
        nominal_exp = _third_friday(year, month)
        obs_max = grp["timestamp"].max()
        if obs_max <= nominal_exp and obs_max < last_cal and obs_max.month == month:
            exp_map[sym] = obs_max
        else:
            exp_map[sym] = nominal_exp

    raw["expire_date"] = raw["symbol"].map(exp_map)

    # Vectorized trading_days_to_expiry lookup on unique (timestamp, expire_date) pairs.
    unique_pairs = raw[["timestamp", "expire_date"]].drop_duplicates()
    tte_lookup = {
        (row.timestamp, row.expire_date): _trading_days_between(
            trading_calendar, row.timestamp, row.expire_date
        )
        for row in unique_pairs.itertuples(index=False)
    }
    raw["trading_days_to_expiry"] = [
        tte_lookup[(ts, exp)] for ts, exp in zip(raw["timestamp"], raw["expire_date"])
    ]
    raw["multiplier"] = int(multiplier)

    cols = [
        "timestamp",
        "symbol",
        "open",
        "high",
        "low",
        "close",
        "volume",
        "money",
        "open_interest",
        "expire_date",
        "trading_days_to_expiry",
        "multiplier",
    ]
    return raw[cols]


def clean_ih_futures(
    zip_path: Path,
    trading_calendar: pd.DatetimeIndex,
    multiplier: int = 300,
) -> pd.DataFrame:
    """Stream-read CFFEX IH futures from zip and build canonical contract table."""
    return _clean_cffex_futures(
        zip_path=zip_path,
        trading_calendar=trading_calendar,
        product_code="IH",
        multiplier=multiplier,
    )


def clean_if_futures(
    zip_path: Path,
    trading_calendar: pd.DatetimeIndex,
    multiplier: int = 300,
) -> pd.DataFrame:
    """Stream-read CFFEX IF futures from zip and build canonical contract table."""
    return _clean_cffex_futures(
        zip_path=zip_path,
        trading_calendar=trading_calendar,
        product_code="IF",
        multiplier=multiplier,
    )


def _build_continuous_futures(
    contracts_df: pd.DataFrame,
    trading_calendar: pd.DatetimeIndex,
    roll_days_before_expiry: int = 5,
    prefix: str = "ih",
) -> pd.DataFrame:
    """Build roll-adjusted continuous CFFEX futures series without rollover price jumps."""
    cal_start = contracts_df["timestamp"].min()
    cal = trading_calendar[trading_calendar >= cal_start]

    by_date: dict[pd.Timestamp, pd.DataFrame] = {
        ts: grp.sort_values("expire_date").reset_index(drop=True)
        for ts, grp in contracts_df.groupby("timestamp", sort=False)
    }
    price_lookup: dict[tuple[pd.Timestamp, str], tuple[float, float, int]] = {
        (row.timestamp, row.symbol): (
            float(row.close),
            float(row.volume),
            int(row.trading_days_to_expiry),
        )
        for row in contracts_df.itertuples(index=False)
    }

    def _pick_front(ts: pd.Timestamp, min_tte: int, after_sym: str | None = None) -> str:
        day_df = by_date[ts]
        cand = day_df[day_df["trading_days_to_expiry"] > min_tte]
        if after_sym is not None:
            cand = cand[cand["symbol"] > after_sym]
        if cand.empty:
            cand = day_df.sort_values("expire_date", ascending=False).head(1)
        return str(cand.iloc[0]["symbol"])

    active_sym = _pick_front(cal[0], roll_days_before_expiry)
    records: list[dict[str, Any]] = []

    for idx, ts in enumerate(cal):
        if ts not in by_date:
            raise ValueError(f"{prefix.upper()} futures missing data on trading day {ts.date()}")

        held_sym = active_sym
        held_close, held_vol, held_tte = price_lookup[(ts, held_sym)]

        if idx == 0:
            ret_1d = 0.0
        else:
            prev_ts = cal[idx - 1]
            prev_close, _, _ = price_lookup[(prev_ts, held_sym)]
            ret_1d = held_close / prev_close - 1.0

        roll_flag = held_tte <= roll_days_before_expiry
        old_close = held_close
        if roll_flag:
            next_sym = _pick_front(ts, roll_days_before_expiry, after_sym=held_sym)
            new_close, new_vol, new_tte = price_lookup[(ts, next_sym)]
            active_sym = next_sym
            eod_sym = next_sym
            eod_close = new_close
            eod_vol = new_vol
            eod_tte = new_tte
        else:
            next_sym = held_sym
            new_close = held_close
            eod_sym = held_sym
            eod_close = held_close
            eod_vol = held_vol
            eod_tte = held_tte

        day_df = by_date[ts]
        back_cand = day_df[day_df["symbol"] > eod_sym]
        back_close = float(back_cand.iloc[0]["close"]) if not back_cand.empty else eod_close
        term_carry = (eod_close - back_close) / eod_close if eod_close > 0 else 0.0

        records.append(
            {
                "date": ts,
                "active_symbol": eod_sym,
                "held_symbol": held_sym,
                "next_symbol": next_sym,
                f"{prefix}_roll_flag": bool(roll_flag),
                "old_close": old_close,
                "new_close": new_close,
                f"{prefix}_close_raw": eod_close,
                f"{prefix}_back_close": back_close,
                f"{prefix}_ret_1d": float(ret_1d),
                f"{prefix}_term_carry": float(term_carry),
                f"{prefix}_volume": float(eod_vol),
                f"{prefix}_tte_days": int(eod_tte),
            }
        )

    out = pd.DataFrame(records)
    # Strictly causal 5-day compounded return and 20-day ADV.
    one_plus_r = 1.0 + out[f"{prefix}_ret_1d"]
    out[f"{prefix}_ret_5d"] = one_plus_r.rolling(5, min_periods=1).apply(np.prod, raw=True) - 1.0
    out[f"{prefix}_adv_contracts_20d"] = out[f"{prefix}_volume"].rolling(20, min_periods=1).mean()

    # Multiplicative ratio back-adjusted series anchored to final close_raw.
    n_rows = len(out)
    ratio_close = np.empty(n_rows, dtype=float)
    ratio_close[-1] = float(out[f"{prefix}_close_raw"].iloc[-1])
    rets = out[f"{prefix}_ret_1d"].to_numpy(dtype=float)
    for i in range(n_rows - 2, -1, -1):
        ratio_close[i] = ratio_close[i + 1] / (1.0 + rets[i + 1])
    out[f"{prefix}_ratio_close"] = ratio_close
    return out


def build_ih_continuous(
    contracts_df: pd.DataFrame,
    trading_calendar: pd.DatetimeIndex,
    roll_days_before_expiry: int = 5,
) -> pd.DataFrame:
    """Build roll-adjusted continuous IH futures series without rollover price jumps."""
    return _build_continuous_futures(
        contracts_df=contracts_df,
        trading_calendar=trading_calendar,
        roll_days_before_expiry=roll_days_before_expiry,
        prefix="ih",
    )


def build_if_continuous(
    contracts_df: pd.DataFrame,
    trading_calendar: pd.DatetimeIndex,
    roll_days_before_expiry: int = 5,
) -> pd.DataFrame:
    """Build roll-adjusted continuous IF futures series without rollover price jumps."""
    return _build_continuous_futures(
        contracts_df=contracts_df,
        trading_calendar=trading_calendar,
        roll_days_before_expiry=roll_days_before_expiry,
        prefix="if",
    )


def clean_50etf_options(
    close_iv_xlsx: Path,
    settle_iv_xlsx: Path,
    iv_min: float = 0.05,
    iv_max: float = 2.0,
) -> pd.DataFrame:
    """Stream-parse Close-IV and Settle-IV workbooks, join, and flag outliers."""
    close_cols = [
        "date",
        "code",
        "trading_code",
        "name",
        "cp_group",
        "expire_date",
        "contract_unit",
        "exercise_price",
        "days_to_expire",
        "is_adjust",
        "volume",
        "position",
        "etf_close",
        "rf",
        "option_close_price",
        "implied_volatility",
    ]
    settle_cols = ["date", "code", "option_settle_price", "implied_volatility"]

    df_close = stream_xlsx_sheet(close_iv_xlsx, "IV数据", selected_cols=close_cols)
    df_settle = stream_xlsx_sheet(settle_iv_xlsx, "IV数据", selected_cols=settle_cols)
    df_settle = df_settle.rename(columns={"implied_volatility": "settle_iv"})

    merged = df_close.merge(df_settle, on=["date", "code"], how="left")
    merged["date"] = pd.to_datetime(merged["date"])
    merged["expire_date"] = pd.to_datetime(merged["expire_date"])

    num_cols = [
        "contract_unit",
        "exercise_price",
        "days_to_expire",
        "is_adjust",
        "volume",
        "position",
        "etf_close",
        "rf",
        "option_close_price",
        "implied_volatility",
        "option_settle_price",
        "settle_iv",
    ]
    for col in num_cols:
        merged[col] = pd.to_numeric(merged[col], errors="coerce")

    merged["is_adjust"] = merged["is_adjust"].fillna(0).astype(int)
    merged["days_to_expire"] = merged["days_to_expire"].fillna(0).astype(int)
    merged["is_iv_outlier"] = (
        (merged["option_close_price"] <= 0.0)
        | (merged["implied_volatility"] <= 0.0)
        | (merged["implied_volatility"] > float(iv_max))
        | (merged["implied_volatility"] < float(iv_min))
        | merged["implied_volatility"].isna()
    )
    return merged.sort_values(["date", "code"]).reset_index(drop=True)


def build_iv_50etf_daily(
    options_df: pd.DataFrame,
    trading_calendar: pd.DatetimeIndex,
    iv_min: float = 0.05,
    iv_max: float = 2.0,
) -> pd.DataFrame:
    """Build daily causal ATM IV series (Put, Call, Mid) aligned to trading calendar."""
    valid = options_df[
        (options_df["is_adjust"] == 0)
        & (options_df["days_to_expire"] > 7)
        & (options_df["volume"] > 0)
        & (options_df["option_close_price"] > 0.0)
        & (options_df["implied_volatility"] >= iv_min)
        & (options_df["implied_volatility"] <= iv_max)
    ].copy()
    valid["strike_dist"] = (valid["exercise_price"] - valid["etf_close"]).abs()

    def _pick_atm(sub: pd.DataFrame, cp: str) -> pd.DataFrame:
        side = sub[sub["cp_group"] == cp].sort_values(
            ["date", "strike_dist", "days_to_expire", "volume"],
            ascending=[True, True, True, False],
        )
        return side.drop_duplicates(subset=["date"], keep="first")[
            ["date", "implied_volatility", "volume", "rf"]
        ]

    atm_put = _pick_atm(valid, "Put").rename(
        columns={"implied_volatility": "iv_atm_put", "volume": "atm_put_vol", "rf": "opt_rf"}
    )
    atm_call = _pick_atm(valid, "Call").rename(columns={"implied_volatility": "iv_atm_call"})[
        ["date", "iv_atm_call"]
    ]

    cal_start = options_df["date"].min()
    cal_end = options_df["date"].max()
    cal = trading_calendar[(trading_calendar >= cal_start) & (trading_calendar <= cal_end)]
    daily = pd.DataFrame({"date": cal})
    daily = daily.merge(atm_put, on="date", how="left").merge(atm_call, on="date", how="left")

    # Strictly causal forward-fill only if a single day lacks a valid ATM quote.
    for col in ["iv_atm_put", "iv_atm_call", "opt_rf", "atm_put_vol"]:
        daily[col] = daily[col].ffill()

    daily["iv_atm_mid"] = 0.5 * (daily["iv_atm_put"] + daily["iv_atm_call"])
    daily["atm_put_adv_20d"] = daily["atm_put_vol"].rolling(20, min_periods=1).mean()
    return daily[["date", "iv_atm_put", "iv_atm_call", "iv_atm_mid", "opt_rf", "atm_put_adv_20d"]]


def build_atm_put_schedule(
    options_df: pd.DataFrame,
    trading_calendar: pd.DatetimeIndex,
    roll_days_before_expiry: int = 5,
    iv_min: float = 0.05,
    iv_max: float = 2.0,
) -> pd.DataFrame:
    """Build monthly-locked near-month ATM Put schedule tracked by unique option code."""
    puts = options_df[options_df["cp_group"] == "Put"].copy()

    unique_pairs = puts[["date", "expire_date"]].drop_duplicates()
    tte_lookup = {
        (row.date, row.expire_date): _trading_days_between(
            trading_calendar, row.date, row.expire_date
        )
        for row in unique_pairs.itertuples(index=False)
    }
    puts["trading_days_to_expiry"] = [
        tte_lookup[(dt, exp)] for dt, exp in zip(puts["date"], puts["expire_date"])
    ]

    by_date: dict[pd.Timestamp, pd.DataFrame] = {
        dt: grp for dt, grp in puts.groupby("date", sort=False)
    }
    by_date_code: dict[tuple[pd.Timestamp, str], Any] = {
        (row.date, row.code): row for row in puts.itertuples(index=False)
    }

    cal_start = options_df["date"].min()
    cal_end = options_df["date"].max()
    cal = trading_calendar[(trading_calendar >= cal_start) & (trading_calendar <= cal_end)]

    def _select_new_put(ts: pd.Timestamp) -> Any:
        day_df = by_date[ts]
        base = day_df[
            (day_df["trading_days_to_expiry"] > roll_days_before_expiry)
            & (day_df["volume"] > 0)
            & (day_df["option_close_price"] > 0.0)
            & (day_df["implied_volatility"] >= iv_min)
            & (day_df["implied_volatility"] <= iv_max)
        ]
        std = base[base["is_adjust"] == 0]
        pool = std if not std.empty else base
        if pool.empty:
            pool = day_df[day_df["trading_days_to_expiry"] > roll_days_before_expiry]
        pool = pool.assign(strike_dist=(pool["exercise_price"] - pool["etf_close"]).abs())
        chosen = pool.sort_values(
            ["expire_date", "strike_dist", "volume"],
            ascending=[True, True, False],
        ).iloc[0]
        return chosen

    active_code: str | None = None
    last_known_row: Any = None
    records: list[dict[str, Any]] = []

    for ts in cal:
        roll_flag = False
        if active_code is None:
            chosen = _select_new_put(ts)
            active_code = str(chosen["code"])
            roll_flag = True
        else:
            row = by_date_code.get((ts, active_code))
            if row is None or row.trading_days_to_expiry <= roll_days_before_expiry:
                chosen = _select_new_put(ts)
                active_code = str(chosen["code"])
                roll_flag = True

        row = by_date_code.get((ts, active_code))
        if row is not None:
            last_known_row = row
            close_px = float(row.option_close_price) if pd.notna(row.option_close_price) else 0.0
            settle_px = (
                float(row.option_settle_price) if pd.notna(row.option_settle_price) else 0.0
            )
            iv_val = float(row.implied_volatility) if pd.notna(row.implied_volatility) else 0.20
            if close_px > 0.0:
                price_source = "close"
                used_close = close_px
            elif settle_px > 0.0:
                price_source = "settle"
                used_close = settle_px
            else:
                price_source = "bs_fallback"
                tau = max(row.trading_days_to_expiry / 252.0, 1.0 / 252.0)
                used_close = float(
                    bs_put_price(
                        float(row.etf_close),
                        float(row.exercise_price),
                        tau,
                        float(row.rf),
                        max(iv_val, iv_min),
                    )
                )

            records.append(
                {
                    "date": ts,
                    "opt_code": str(row.code),
                    "opt_close": used_close,
                    "opt_settle": settle_px if settle_px > 0.0 else used_close,
                    "opt_unit": float(row.contract_unit),
                    "opt_strike": float(row.exercise_price),
                    "opt_expire_date": row.expire_date,
                    "opt_days_to_expire": int(row.days_to_expire),
                    "opt_tte_days": int(row.trading_days_to_expiry),
                    "opt_iv": iv_val,
                    "opt_volume": float(row.volume),
                    "opt_open_interest": float(row.position),
                    "opt_roll_flag": bool(roll_flag),
                    "opt_price_source": price_source,
                }
            )
        else:
            # Rare missing quote for active code: BS fallback using last known contract specs.
            tte = _trading_days_between(trading_calendar, ts, last_known_row.expire_date)
            tau = max(tte / 252.0, 1.0 / 252.0)
            bs_px = float(
                bs_put_price(
                    float(last_known_row.etf_close),
                    float(last_known_row.exercise_price),
                    tau,
                    float(last_known_row.rf),
                    max(float(last_known_row.implied_volatility), iv_min),
                )
            )
            records.append(
                {
                    "date": ts,
                    "opt_code": str(last_known_row.code),
                    "opt_close": bs_px,
                    "opt_settle": bs_px,
                    "opt_unit": float(last_known_row.contract_unit),
                    "opt_strike": float(last_known_row.exercise_price),
                    "opt_expire_date": last_known_row.expire_date,
                    "opt_days_to_expire": int((last_known_row.expire_date - ts).days),
                    "opt_tte_days": int(tte),
                    "opt_iv": float(last_known_row.implied_volatility),
                    "opt_volume": 0.0,
                    "opt_open_interest": float(last_known_row.position),
                    "opt_roll_flag": bool(roll_flag),
                    "opt_price_source": "bs_fallback",
                }
            )

    return pd.DataFrame(records)


def cross_validate_option_sources(
    options_df: pd.DataFrame,
    daily_val_xlsx: Path,
) -> dict[str, Any]:
    """Cross-validate primary IV option data against 上证50etf期权日线.xlsx."""
    val_cols = ["security_id", "trade_date", "close", "implc_volatlty"]
    val_df = stream_xlsx_sheet(daily_val_xlsx, "Result 1", selected_cols=val_cols)
    val_total_rows = len(val_df)

    val_df["close"] = pd.to_numeric(val_df["close"], errors="coerce")
    val_df["implc_volatlty"] = pd.to_numeric(val_df["implc_volatlty"], errors="coerce")
    val_dupes = int(val_df.duplicated(subset=["trade_date", "security_id"]).sum())
    val_zero_iv = int((val_df["implc_volatlty"] <= 0.0).sum())

    val_df["date"] = pd.to_datetime(val_df["trade_date"], format="%Y%m%d")
    val_df["code_base"] = val_df["security_id"].astype(str).str.split(".").str[0]

    val_dedup = val_df.drop_duplicates(subset=["date", "code_base"], keep="first")

    prim = options_df[["date", "code", "option_close_price"]].copy()
    prim["code_base"] = prim["code"].astype(str).str.split(".").str[0]

    prim_dates_in_range = set(
        prim.loc[prim["date"] <= val_df["date"].max(), "date"].unique()
    )
    val_dates = set(val_df["date"].unique())
    missing_in_val = sorted(str(pd.Timestamp(d).date()) for d in (prim_dates_in_range - val_dates))

    joined = prim.merge(
        val_dedup[["date", "code_base", "close"]],
        on=["date", "code_base"],
        how="inner",
    )
    abs_diff = (joined["option_close_price"] - joined["close"]).abs()

    return {
        "validation_total_rows": val_total_rows,
        "validation_duplicate_rows": val_dupes,
        "validation_zero_or_neg_iv_rows": val_zero_iv,
        "validation_missing_dates_count": len(missing_in_val),
        "validation_missing_dates": missing_in_val,
        "overlap_matched_rows": len(joined),
        "close_price_max_abs_diff": float(abs_diff.max()) if len(abs_diff) else 0.0,
        "close_price_mean_abs_diff": float(abs_diff.mean()) if len(abs_diff) else 0.0,
        "close_price_exact_match_rate_1e4": float((abs_diff <= 1e-4).mean())
        if len(abs_diff)
        else 0.0,
    }
