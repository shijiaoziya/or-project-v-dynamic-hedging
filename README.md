# Project V: 基于时序情景预测的衍生品动态对冲与最小方差组合优化

运筹学通论期末小组作业工程仓库。

> 📖 **新同学必读**：[零基础全景学习手册 v2.0 最终定稿版（docs/study_guide.md）](docs/study_guide.md) —— 面向非金融专业及大一零基础组员，已通过独立红队审稿与公式核验，含全部名词大白话词典、零漏洞数学拆解、M1–M6 按顺序推进路线图与严格 Git 分支工作流。

## 2026-12-05 定案记录（v2.0 红队核验终版）

- **研究标的与全周期回测**：以 A 股最老牌红利 ETF——**华泰柏瑞上证红利 ETF（`510880`，含分红累计净值）**为现货底仓，采用 **极简 2 工具保护池（中金所 IH 股指期货 + 买入上证 50ETF 近月平值看跌期权，严格月度锁约与到期前 5 日展期）**，样本外回测覆盖 **2015 年 5 月至今 10+ 年全周期日频调仓**（每日往前看 5 个交易日风险，同步对比周频与 2024–2026 后验样本外区间）。
- **核心模型与拓展路线（M1 → M6 按顺序推进）**：`AkShare` 行情 + `SAA` / `GJR-GARCH` / `Chronos-Bolt`（条件波动率 + 成对历史标准化残差 $S=300$ 联合情景）+ `Black-Scholes` 统一收益率定价映射 + `CVXPY`（DPP 参数化）调用 **COPT** 同台求解 **最小方差 QP / 下行半方差 QP / 95% CVaR LP**；主线跑通后按顺序叠加 **分布鲁棒优化（DRO）**、**多步前瞻（MPC）** 与 **牛市允许适度开多单对照实验**。
- **仓库隔离**：代码仓库独立建于 `project-v-hedging/`，与课程 PDF 课件及作业文档分离。
- **环境策略**：使用 `uv` + Python 3.11 管理依赖。本机无独立 GPU，仅本地安装基础优化、数据获取、计量与绘图依赖；深度学习时序预测模型通过可选依赖组 `dl` 在外部 GPU 环境按需安装；求解器支持可选依赖组 `copt`（本机已装 COPT 8.x License），未安装时自动回退至 `CLARABEL`。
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

## 运行测试与代码检查

```bash
uv run pytest -v
uv run ruff check src tests
```
