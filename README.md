# Project V: 基于时序情景预测的衍生品动态对冲与分布鲁棒凸优化

运筹学通论期末小组作业工程仓库。面向低利率资产荒下险企 FVOCI 红利锁仓底仓与央行互换便利（SFISF）红利资产风控需求，以华泰柏瑞上证红利 ETF（`510880`）为不可卖出底仓，构建严格因果、全真实衍生品市场数据驱动的四代凸优化动态对冲系统。

> 📖 **核心文档**：
> - [Project V 数学与建模技术讲义（docs/study_guide.md）](docs/study_guide.md) —— 纯数学第一性原理讲义（无代码黑话），涵盖 BS 定价、Paired FHS 情景生成、**`v3.0.0` 两期前瞻 Wasserstein DRO-CVaR 与非对称滞回带**、1 亿元保证金核算、两期 Birge–Louveaux 随机规划价值与 Daily MTM 会计恒等式。
> - [Project V 完整实证技术报告（docs/final_report.md）](docs/final_report.md) —— 2018–2026 完整实证表格、日历年分年拆解、1 亿元保证金/流动性审计、$\pm 20\%$ 参数高原检验、两期 VSS/EVPI 与 Gate 5 防过拟合审计。

## 研究与数据规格

- **现货与真实衍生品数据**：以 `510880` 分红再投资总回报净值（TR NAV）为现货底仓，结合 `510050` TR NAV、中金所真实 `IH` / `IF` 股指期货全合约日线（同合约收盘收益率、展期零跳变、20 日滚动 ADV）、上交所 50ETF 期权真实收盘/结算隐含波动率与日线（含除权合约乘数追踪）及 SHIBOR/国债利率。
- **统一纯真实回测窗口**：`2018-01-02` 至 `2026-03-26` 共 **1,995 个交易日（约 8.2 年）**，实现 **100% 真实期权平值 IV 池、0% IV 接缝回退、主合约 0.00% / 换仓旧合约 0.55%（11/1,995）BS 兜底、核心策略 0% ADV 容量违约**；其中 `2024-01-02` 至 `2026-03-26` 共 **538 个交易日**为单次使用严格样本外留出集（Strict OOS），完整覆盖 2018 熊市、2020 疫情分化、2022–2023 红利独涨与 2024–2026 样本外牛市四大周期。
- **终极主线架构（`v3.0.0` Champion）**：预测层采用多变量 `Chronos-2`（9 折滚动 LoRA 微调 + 11 维期权曲面与期货基差严格因果协变量，$S=300$ Paired FHS 联合情景）；优化层在单步 `Wasserstein-1 DRO-CVaR`（$\rho = 0.05$）基础上升级为**两期前瞻 Wasserstein-1 DRO-CVaR SOCP**（$w_{10\text{d}} = 0.75, \beta_{\text{cost2}} = 0.80, \beta_{\text{roll}} = 1.00, \rho = 0.05$），并叠加**非对称滞回执行带**（$\theta_{\text{enter}} = 0.15,\; \delta_{\text{inc}} = 0.03,\; \delta_{\text{dec}} = 0.20,\; \theta_{\text{exit}} = 0.03$），采用 `CVXPY`（DPP）调用 **COPT**（回退 `CLARABEL`）求解；同步开展 `IH` vs `IF` vs `IH+IF` 跨品种对比（M6d）与 Gate 5 多重检验过拟合审计（DSR / CSCV-PBO / BH-FDR）。

## 核心实证表现一览（2018–2026 全样本 & 2024–2026 Strict OOS）

| 策略（默认 $\alpha = 10.0$） | 全样本 CAGR | 全样本波动 | 全样本 MaxDD | 全样本 Sharpe | 全样本 CVaR95 | OOS CAGR | OOS 波动 | OOS Sharpe |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `No Hedge`（红利底仓基准） | +5.74% | 17.10% | -23.63% | 0.4124 | 2.54% | +12.28% | 16.30% | 0.7927 |
| `SAA + MV` | +2.60% | 12.30% | -34.30% | 0.2702 | **1.72%** | +4.70% | **12.08%** | 0.4408 |
| `Chronos-Bolt + MV` | +0.64% | 12.79% | -39.41% | 0.1141 | 1.85% | +1.66% | 12.32% | 0.1948 |
| `Chronos-Bolt + SemiVar` | +0.32% | 12.65% | -38.04% | 0.0884 | 1.85% | -0.27% | 12.54% | 0.0410 |
| `Chronos-Bolt + CVaR` | -0.09% | 12.71% | -40.37% | 0.0565 | 1.84% | +0.88% | 12.58% | 0.1329 |
| `Chronos-Bolt + DRO-CVaR(0.05)` | +5.60% | 14.98% | -21.63% | 0.4390 | 2.21% | **+13.39%** | 16.00% | 0.8656 |
| `Chronos-2 LoRA + DRO-CVaR(0.05)`（单步基石） | +5.87% | 14.74% | **-19.41%** | 0.4609 | **2.17%** | +13.29% | **15.66%** | 0.8754 |
| **`Champion v3.0.0 (2P LA DRO-CVaR + Hyst)`** | **+8.73%** | 15.63% | -20.31% | **0.6137** | 2.26% | **+13.61%** | 15.81% | **0.8867** |

- **`v3.0.0` Champion 核心亮点**：
  - **全样本与 OOS 全面领跑**：全样本年化收益由 `No Hedge` 的 `+5.74%` 跃升至 **`+8.73%`**、夏普由 `0.4124` 跃升至 **`0.6137`**（Calmar `0.4298` vs `0.2431`），年化换手仅 `14.25x`（年化磨耗 `0.28%`）；Strict OOS 年化 **`+13.61%`**、夏普 **`0.8867`**（换手 `0.89x`、磨耗 `0.02%`）；在 2018–2026 共 9 个日历年中 **8 年跑赢或持平 `No Hedge`**（2020 年 `+13.47%` vs `-0.77%`）。
  - **1 亿元保证金与流动性零违约**：全样本最大保证金占用 **`11.46%`**（均值 `0.76%`，远低于 `30%` 制度上限）、最大 ADV 参与率 **`2.86%`**（远低于 `10%` 上限），`0 / 1,995` 次违约。
  - **$\pm 20\%$ 参数高原与两期 Birge–Louveaux 验证**：在 $w_{10\text{d}} \in [0.50, 0.90]$ 与滞回带 $\pm 20\%$ 邻域内全样本夏普稳居 **`0.5758–0.6137`**（Strict OOS **`0.8494–0.8980`**），非孤立针尖峰过拟合；两期目标函数在全部 `1,995` 日严格满足 `WS <= RP <= EEV`（**`0` 违约**），实盘 `RP` 全面击败退化为零仓位的 `EV`（`0.6137` vs `0.4124`）。
  - **Gate 5 防过拟合审计**：纳入 `v3.0.0` 与高原试验后，合规试验池 **`PBO = 0.3571 < 0.50`**（全合并池 `0.4286 < 0.50`）、Champion **`DSR = 0.6959`**（`PSR = 0.9570`, `p = 0.0430`）。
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
