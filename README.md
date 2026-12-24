# Project V: 基于时序情景预测的衍生品动态对冲与分布鲁棒凸优化

运筹学通论期末小组作业工程仓库。面向低利率资产荒下险企 FVOCI 红利锁仓底仓与央行互换便利（SFISF）红利资产风控需求，以华泰柏瑞上证红利 ETF（`510880`）为不可卖出底仓，构建严格因果、全真实衍生品市场数据驱动的四代凸优化动态对冲系统。

> 📖 **核心文档**：
> - [Project V 数学与建模技术讲义（docs/study_guide.md）](docs/study_guide.md) —— 纯数学第一性原理讲义（无代码黑话），涵盖 BS 定价、Paired FHS 情景生成、四代凸优化演进（`MV → SemiVar → CVaR → DRO-CVaR`）与 Daily MTM 会计恒等式。
> - [Project V 完整实证技术报告（docs/final_report.md）](docs/final_report.md) —— 2018–2026 完整实证表格、2018 实盘逐日手工核算、M7 多变量 `Chronos-2 LoRA` 消融、延伸证伪实验与 Gate 5 防过拟合审计。

## 研究与数据规格

- **现货与真实衍生品数据**：以 `510880` 分红再投资总回报净值（TR NAV）为现货底仓，结合 `510050` TR NAV、中金所真实 `IH` / `IF` 股指期货全合约日线（同合约收盘收益率、展期零跳变、20 日滚动 ADV）、上交所 50ETF 期权真实收盘/结算隐含波动率与日线（含除权合约乘数追踪）及 SHIBOR/国债利率。
- **统一纯真实回测窗口**：`2018-01-02` 至 `2026-03-26` 共 **1,995 个交易日（约 8.2 年）**，实现 **100% 真实期权平值 IV 池、0% IV 接缝回退、主合约 0.00% / 换仓旧合约 0.55%（11/1,995）BS 兜底、核心策略 0% ADV 容量违约**；其中 `2024-01-02` 至 `2026-03-26` 共 **538 个交易日**为单次使用严格样本外留出集（Strict OOS），完整覆盖 2018 熊市、2020 疫情分化、2022–2023 红利独涨与 2024–2026 样本外牛市四大周期。
- **四代凸优化与多变量基础模型主线**：预测层对比 `SAA` / `GJR-GARCH(1,1)-t` / `Chronos-Bolt-Tiny` / 多变量 `Chronos-2 Zero-Shot` & `9 折滚动 LoRA 微调`（11 维期权曲面与期货基差严格因果协变量，$S=300$ Paired FHS 联合情景）；优化层沿 `Min-Variance (SOCP) → Lower Semi-Variance (SOCP) → 95% CVaR (LP) → Wasserstein-1 DRO-CVaR (SOCP)` 演进，采用 `CVXPY`（DPP）调用 **COPT**（回退 `CLARABEL`）求解；同步开展 `IH` vs `IF` vs `IH+IF` 跨品种对比（M6d）与 Gate 5 多重检验过拟合审计（DSR / CSCV-PBO / BH-FDR）。

## 核心实证表现一览（2018–2026 全样本 & 2024–2026 Strict OOS）

| 策略（默认 $\alpha = 10.0$） | 全样本 CAGR | 全样本波动 | 全样本 MaxDD | 全样本 Sharpe | 全样本 CVaR95 | OOS CAGR | OOS 波动 | OOS Sharpe |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `No Hedge`（红利底仓基准） | +5.74% | 17.10% | -23.63% | 0.4124 | 2.54% | +12.28% | 16.30% | 0.7927 |
| `SAA + MV` | +2.60% | 12.30% | -34.30% | 0.2702 | **1.72%** | +4.70% | **12.08%** | 0.4408 |
| `Chronos-Bolt + MV` | +0.64% | 12.79% | -39.41% | 0.1141 | 1.85% | +1.66% | 12.32% | 0.1948 |
| `Chronos-Bolt + SemiVar` | +0.32% | 12.65% | -38.04% | 0.0884 | 1.85% | -0.27% | 12.54% | 0.0410 |
| `Chronos-Bolt + CVaR` | -0.09% | 12.71% | -40.37% | 0.0565 | 1.84% | +0.88% | 12.58% | 0.1329 |
| `Chronos-Bolt + DRO-CVaR(0.05)` | +5.60% | 14.98% | -21.63% | 0.4390 | 2.21% | **+13.39%** | 16.00% | 0.8656 |
| **`Chronos-2 LoRA + DRO-CVaR(0.05)`** | **+5.87%** | 14.74% | **-19.41%** | **0.4609** | 2.17% | +13.29% | 15.66% | **0.8754** |

- **Gate 5 防过拟合审计**：纯真实可交易池 `N = 67`（Full Pool `N = 70`）实现 **`PBO = 0.2571 < 0.50`**、**`max_DSR = 0.6888`**（最高夏普 `0.4609` 显著超过零假设噪声门槛 `0.2850`）。
- **Birge–Louveaux 随机规划价值与 Champion DRO 前沿**：全样本 `1,995` 日严格满足 `WS <= RP <= EEV`（`0` 违约），`Chronos-2 LoRA + CVaR` 平均 `VSS = 1.47%`（占 EEV `28.61%`，2018 熊市达 `51.82%`），而确定性均值解 `EV` 在 `rho=0` 下于 Strict OOS 崩盘至 `-6.87%`、在 `rho=0.05` 下退化为零对冲；扫描 Champion `Chronos-2 LoRA + DRO-CVaR`（$\rho \in [0, 0.08]$）确认 $\rho = 0.05$ 为精确内部夏普（`0.4609`）与最大回撤（`-19.41%`）帕累托最优点（`rho = 0.08` 时回撤恶化至 `-26.73%`）。
- **自动化质量门禁**：`60 passed` 全量单元测试通过（含 Gate 2 五项因果/零跳空不变量与资金守恒校验），`ruff` 静态检查零警告。

## 核心实证图表清单（`outputs/figures/`）

- `fig0_forecast_validation.png`：Gate 3 波动率预测精度（QLIKE）与 5 日非重叠尾部校准
- `fig1_equity_curves.png`：M5 主线策略 2018–2026 净值曲线与动态回撤
- `fig2_efficient_frontier.png`：五大优化家族（$\alpha \in [0, 200]$）与 Champion `DRO-CVaR`（$\rho \in [0, 0.08]$）有效前沿
- `fig3_weights_structure.png`：DRO-CVaR 动态对冲权重结构与换手演化
- `fig4_sensitivity_and_stress.png`：成本/基差/VRP 敏感性与四大市场周期压力测试
- `fig5_dro_robustness.png`：Wasserstein-1 DRO 鲁棒半径 $\rho$ 单调效应与组稀疏门控
- `fig6_ih_vs_if_comparison.png`：`IH` vs `IF` vs `IH + IF` 跨品种期货对冲对比
- `fig7_chronos2_lora_ablation.png`：M7 多变量 `Chronos-2` Zero-Shot 与 9 折滚动 LoRA 消融对比
- `fig8_vss_evpi_analysis.png`：Birge–Louveaux 随机规划价值（VSS / EVPI）与确定性均值解实盘对比

## 目录结构

```text
project-v-hedging/
├── configs/                 # 唯一配置真源（setup.yaml）
├── data/                    # 原始与处理后数据（默认 gitignore）
├── docs/                    # 技术讲义（study_guide.md）、技术报告（final_report.md）与原理图
├── outputs/                 # 实证结果 CSV（tables/）与核心图表 fig0–fig8（figures/）
├── scripts/                 # 数据清洗、情景构建、回测、消融、审计与绘图脚本
├── src/hedging/             # 核心代码包
│   ├── data/                # 真实期货/期权清洗与 11 维期权曲面因果特征
│   ├── forecasting/         # EWMA、GJR-GARCH、Chronos-Bolt、Chronos-2 LoRA 与 Paired FHS
│   ├── pricing/             # Black-Scholes 定价、Greeks 与月度合约展期调度
│   ├── optimization/        # CVXPY DPP + COPT 四代凸优化求解器（含 DRO-CVaR）
│   └── backtest/            # Daily MTM 会计引擎、冲击成本、指标、绘图与 Gate 5 审计
└── tests/                   # 60 项自动化单元测试与不变量门禁
```

## 环境安装

### 1. 本机轻量环境（CPU / 优化与回测）

```bash
uv sync --python 3.11
# 若本机已安装 COPT License，建议同时启用 COPT 求解器：
uv sync --python 3.11 --extra copt
```

### 2. 云端 / GPU 机器（含深度学习时序预测）

```bash
uv sync --python 3.11 --extra dl
```

## 复现实验与测试命令（Windows PowerShell）

```powershell
uv run python scripts/build_data.py
uv run python scripts/clean_real_derivatives.py
uv run python scripts/build_scenarios.py
uv run python scripts/run_gate3_forecast_eval.py
uv run python scripts/run_m5_backtest.py
uv run python scripts/run_m6_extensions.py
uv run python scripts/run_m7_chronos2_lora.py
uv run python scripts/run_gate5_audit.py
uv run python scripts/build_study_guide_figures.py
uv run pytest -v
uv run ruff check src tests scripts
```
