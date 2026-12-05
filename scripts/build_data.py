"""Build and validate the local A-share market panel for Project V."""

import json
import sys
from pathlib import Path

# Ensure src/ is importable when running scripts directly on Windows Chinese paths.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from hedging.config import load_config
from hedging.data import build_market_panel, validate_market_panel


def main() -> None:
    """Fetch raw data (if uncached), build features, and print gate summary."""
    cfg = load_config()
    panel = build_market_panel(cfg, force_refresh=False)
    summary = validate_market_panel(panel, cfg)
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
