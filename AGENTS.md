# Project V: Dynamic Derivatives Hedging — Project Governance & ML4T Stage-Gate Rules

## 1. Project Manager & Subagent Delegation Hard Rules
- **Main Thread = Project Manager Only**:
  - **Forbidden on Main Thread**: Writing/editing >15 lines of business code, raw data inspection/cleaning, API probing, long-running backtests/training, debugging loops, or multi-file refactors.
  - **Allowed on Main Thread**: Requirement alignment, Stage-Gate criteria & architecture decisions, dispatching single-responsibility background Subagents (`invoke_subagent`), verifying Gate pass/fail metrics, tiny config/doc edits (<=15 lines), and concise 4-part user reporting.
  - **Model Tiering**: Read-only data/doc/code inspection -> `flash`; core coding, mathematical/quant implementation, backtesting, and independent audit -> `inherit`.

## 2. Mandatory ML4T Quantitative Research Framework Mapping
All stages MUST follow the corresponding standard skills in `C:\Users\Lenovo\.gemini\skill-vault\quant\` (no ad-hoc intuition):
- **Gate 1 (Hypothesis & Spec)**: `ml4t-strategy-workflow`, `ml4t-case-study-pipeline` -> `docs/research_spec.md`
- **Gate 2 (Data Cleaning & Alignment)**: `ml4t-canonical-schema`, `ml4t-continuous-futures`, `ml4t-data-leakage`
- **Gate 3 (Forecast Validation)**: `ml4t-walk-forward-cv`, `ml4t-purging-embargo`, `ml4t-data-leakage`
- **Gate 4 (Backtest, Costs & Extensions)**: `ml4t-cost-model`, `ml4t-risk-metrics`
- **Gate 5 (Overfitting & Leakage Audit)**: `ml4t-backtest-overfitting`, `ml4t-deflated-sharpe`, `ml4t-data-leakage`

## 3. Windows Chinese Path & PowerShell 5.1 Engineering Constraints
- Workspace path contains Chinese characters (`d:\文档\运筹学\project-v-hedging`). Python 3.11 on Windows reads `.pth` files with `gbk`, so `pyproject.toml` MUST keep `[tool.uv] package = false` and `[tool.pytest.ini_options] pythonpath = ["src"]`.
- Every executable script in `scripts/*.py` MUST prepend `sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))` before importing `hedging`.
- Shell commands MUST use Windows PowerShell 5.1 syntax (`;` and `$LASTEXITCODE`, never `&&` or `||`).

## 4. Git & Artifact Discipline
- Single source of truth: `configs/setup.yaml` (no hardcoded magic numbers).
- Never commit `data/raw/*`, `data/processed/*`, or `outputs/*`.
- Work on feature branches, verify `uv run pytest -v` and `uv run ruff check src tests scripts` pass cleanly, merge via `git merge --no-ff` back to `main`, create annotated tags (`v0.4.1-real-data`, `v0.4.2-forecast-gate`, `v0.5-backtest`, `v1.0-final`), and push `main --tags`.
- No childish analogies or verbose parenthetical labels in documentation or reports.
