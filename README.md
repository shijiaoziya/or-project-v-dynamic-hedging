# Project V: 基于时序情景预测的衍生品动态对冲与最小方差组合优化

运筹学通论期末小组作业工程仓库。

## 2026-12-05 定案记录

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
