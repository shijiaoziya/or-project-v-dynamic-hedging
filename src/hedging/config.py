"""Configuration loader for Project V."""

from pathlib import Path
from typing import Any

import yaml


def get_project_root() -> Path:
    """Return the root directory of the project-v-hedging repository."""
    return Path(__file__).resolve().parents[2]


def load_config(path: str | Path | None = None) -> dict[str, Any]:
    """Load the YAML configuration from ``configs/setup.yaml`` by default."""
    cfg_path = get_project_root() / "configs" / "setup.yaml" if path is None else Path(path)
    with cfg_path.open("r", encoding="utf-8") as fh:
        data = yaml.safe_load(fh)
    if not isinstance(data, dict):
        raise TypeError(f"Invalid config format in {cfg_path}")
    return data
