# Project V: 基于时序情景预测的衍生品动态对冲与最小方差组合优化

运筹学通论期末小组作业工程仓库。

> 📖 **技术讲义**：[Project V 技术讲义（docs/study_guide.md）](docs/study_guide.md) —— 面向数学专业读者的第一性原理技术讲义，涵盖形式化定义、凸对偶与等价证明、离散化数值实现及 M1–M6 模块契约。

## 研究与数据规格

- **现货与衍生品数据**：以华泰柏瑞上证红利 ETF（`510880`）分红再投资总回报净值（TR NAV）为现货底仓，结合 `510050` TR NAV、中金所真实 `IH` / `IF` 股指期货合约日线（同合约收盘收益率、展期零跳变、20 日滚动 ADV）、上交所 50ETF 期权真实日线与隐含波动率（含 `M`/`A` 除权合约追踪）及 SHIBOR/国债利率。
- **样本区间**：全量对齐面板 3,453 个交易日（`2012-01-04` 起）；四源真实衍生品全覆盖回测区间 `2015-05-04` 至 `2026-03-26` 共 **2,649 个交易日**，其中 `2024-01-02` 至 `2026-03-26` 共 **538 个交易日**为严格样本外留出集（Strict OOS）。
- **核心模型与拓展路线**：`SAA` / `GJR-GARCH(1,1)-t` / `Chronos-Bolt-Tiny` / 多变量 `Chronos-2 Zero-Shot` & `9 折滚动 LoRA 微调`（引入全期权曲面偏度、期限结构、PCR 情绪与期货展期基差等 11 维严格因果协变量，$S=300$ 成对历史标准化残差联合情景）+ `Black-Scholes` 定价映射 + `CVXPY`（DPP）调用 **COPT**（回退 `CLARABEL`）求解 `Min-Variance` / `Lower Semi-Variance` / `95% CVaR`；拓展模块包含 Wasserstein DRO（M6a）、3 步前瞻严格展期断链 MPC（M6b）、牛市允许期货多头对照（M6c）、`IH` vs `IF` vs `IH+IF` 跨品种对比（M6d）、M7 多变量 Chronos-2 LoRA 消融及 Gate 5 多重检验过拟合审计（DSR / CSCV-PBO / BH-FDR）。
- **仓库隔离**：代码仓库独立建于 `project-v-hedging/`，与课程 PDF 课件及作业文档分离。
- **环境策略**：使用 `uv` + Python 3.11 管理依赖。求解器优先使用 `COPT`（未安装时自动回退 `CLARABEL`）。
- **远程仓库**：GitHub 私有仓库 `shijiaoziya/or-project-v-dynamic-hedging`。

## 目录结构

```text
project-v-hedging/
├── configs/                 # 实验与模型配置文件
├── data/                    # 原始与处理后数据（默认 gitignore）
├── notebooks/               # 探索性分析与实验记录
├── scripts/                 # 训练、回测与绘图脚本
├── src/hedging/             # 核心代码包
│   ├── data/                # 行情数据获取与预处理
│   ├── forecasting/         # 时序预测与情景生成
│   ├── pricing/             # 衍生品定价映射（如 BS 公式）
│   ├── optimization/        # 滚动时域凸二次规划与交易成本优化
│   └── backtest/            # 样本外滚动回测与基线对比
└── tests/                   # 单元测试与冒烟测试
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

## 复现实验与测试命令

```powershell
uv run python scripts/build_data.py
uv run python scripts/clean_real_derivatives.py
uv run python scripts/build_scenarios.py
uv run python scripts/run_gate3_forecast_eval.py
uv run python scripts/run_m5_backtest.py
uv run python scripts/run_m6_extensions.py
uv run python scripts/run_m7_chronos2_lora.py
uv run python scripts/run_gate5_audit.py
uv run pytest -v
uv run ruff check src tests scripts
```
