"""Configuration loader for Project V."""

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml


@dataclass(frozen=True)
class RealDataConfig:
    """Typed configuration for real derivatives data cleaning and alignment."""

    raw_parent_dir: Path
    ih_zip_path: Path
    option_close_iv_xlsx: Path
    option_settle_iv_xlsx: Path
    option_daily_val_xlsx: Path
    iv_min: float
    iv_max: float
    ih_multiplier: int
    ih_roll_days_before_expiry: int
    impact_eta: float
    max_adv_participation: float
    portfolio_notional_cny: float


def get_project_root() -> Path:
    """Return the root directory of the project-v-hedging repository."""
    return Path(__file__).resolve().parents[2]


def _resolve_path(raw: str | Path, root: Path) -> Path:
    p = Path(raw)
    return p if p.is_absolute() else (root / p).resolve()


def get_real_data_config(cfg: dict[str, Any]) -> RealDataConfig:
    """Extract typed ``RealDataConfig`` from loaded setup.yaml dict."""
    root = get_project_root()
    rd = cfg["real_data"]
    return RealDataConfig(
        raw_parent_dir=_resolve_path(rd["raw_parent_dir"], root),
        ih_zip_path=_resolve_path(rd["ih_zip_path"], root),
        option_close_iv_xlsx=_resolve_path(rd["option_close_iv_xlsx"], root),
        option_settle_iv_xlsx=_resolve_path(rd["option_settle_iv_xlsx"], root),
        option_daily_val_xlsx=_resolve_path(rd["option_daily_val_xlsx"], root),
        iv_min=float(rd["iv_min"]),
        iv_max=float(rd["iv_max"]),
        ih_multiplier=int(rd["ih_multiplier"]),
        ih_roll_days_before_expiry=int(rd["ih_roll_days_before_expiry"]),
        impact_eta=float(rd["impact_eta"]),
        max_adv_participation=float(rd["max_adv_participation"]),
        portfolio_notional_cny=float(rd["portfolio_notional_cny"]),
    )


def load_config(path: str | Path | None = None) -> dict[str, Any]:
    """Load the YAML configuration from ``configs/setup.yaml`` by default."""
    cfg_path = get_project_root() / "configs" / "setup.yaml" if path is None else Path(path)
    with cfg_path.open("r", encoding="utf-8") as fh:
        data = yaml.safe_load(fh)
    if not isinstance(data, dict):
        raise TypeError(f"Invalid config format in {cfg_path}")
    return data
