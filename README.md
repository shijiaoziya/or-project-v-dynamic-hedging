# Project V: 高股息红利 ETF 跨品种衍生品动态对冲与分布鲁棒优化系统

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

面向**保险机构与耐心资本长期配置高股息股票资产**（本研究以 `1` 亿元上证红利 ETF `510880` 模拟锁仓底仓）场景的跨品种衍生品动态对冲系统：结合 **Chronos-2 LoRA 联合波动率预测**、**同日成对滤波历史模拟（FHS）**、**两期前瞻 Wasserstein 分布鲁棒优化（DRO-CVaR SOCP）** 与 **非对称四阈值施密特触发器滞回执行**，在严守现货锁仓、第二象限纯防守与 `30%` 保证金约束的前提下，实现 2018–2026 年 `8.2` 年（`1,995` 个交易日）全周期与 `538` 日严格样本外（OOS）稳健风控与净值增强。

---

## 一、交互式讲义与汇报系统使用指南（`docs/study_guide.html`）

本项目提供完全离线、零外部网络依赖的单文件交互式动画讲义 [`docs/study_guide.html`](docs/study_guide.html)（以及配套 AI 配音 [`docs/audio/`](docs/audio/)），在浏览器直接打开本地文件或访问 [GitHub Pages 在线直达](https://shijiaoziya.github.io/or-project-v-dynamic-hedging/) 即可使用：

1. **📖 学习模式（默认进入）**
   - 完整收录 **63 幕** 3Blue1Brown 风格高帧率 Canvas 交互动画与讲义正文，支持左侧章节目录跳转、点击动画区“上一动 / 下一动”逐句对照详细讲解，以及右侧 **目标函数（`O1–O7`）与约束条件（`C1–C12`）** 滚动同步定位。
2. **🎬 汇报模式（顶栏一键切换）**
   - 专为 **9 分钟课堂/答辩正式汇报** 打造（精选 **17 幕、25 动**，去除正文与目录干扰，近全屏展示）。
   - **操作方式**：第 01 幕默认暂停等待首次点击启动，第 02–17 幕切换后自动播放本幕第 1 动，每动结尾等待点击切换；顶部 **17 段离散进度条** 可点击任意幕数跳转；右侧 **目标函数与约束条件** 面板未解锁项以灰色常驻显示，点击任意条目可直接跳转至对应解锁幕。
3. **▶ 自动演练（汇报模式专属）**
   - 点击顶栏 **`▶ 自动演练`**（快捷键 `Esc` 停止），系统将自动同步播放 **25 段本地中文女声配音（`docs/audio/pres_01_b1.mp3` .. `pres_17_b3.mp3`）** 与对应动画节拍，全程约 **9 分钟（`<= 540s`）**，可直接用于演练计时与口播打样。
4. **讲稿导出**
   - 完整讲稿与 9 分钟汇报讲稿已同步导出至 [`docs/presentation_script.md`](docs/presentation_script.md) 与 [`docs/presentation_script_8min.md`](docs/presentation_script_8min.md)。

---

## 二、核心实证指标（2018-01-02 至 2026-03-26，1,995 个交易日）

| 指标 | 无对冲基准（`510880` 1 亿元） | 两期 DRO + 滞回（本文策略） |
| :--- | :---: | :---: |
| 8.2 年期末净值 | `1.56 亿元` | **`1.94 亿元`**（净增 `+0.38 亿元`） |
| 全样本年化收益 / 夏普比率 | `+5.74%` / `0.412` | **`+8.73%` / `0.614`** |
| 538 日严格 OOS 夏普比率 | `0.793` | **`0.887`** |
| 2020 疫情期最大回撤 | `-17.13%` | **`-9.38%`** |
| 日历年跑赢或持平胜率 | — | **`8 / 9` 年（零保证金/容量违约）** |
| 防过拟合检验（70 组 CSCV / 81 试验） | — | **`PBO = 0.3571 < 0.50` · `DSR = 0.6959 > 0.50`** |

---

## 三、目录结构与开源数据集说明

```text
project-v-hedging/
├── configs/                # 唯一实验真源配置 (setup.yaml)
├── data/
│   ├── raw/                # 原始日频行情、期货、期权及无风险利率 (.parquet)
│   └── processed/          # 对齐回测面板、9折滚动特征及 m7_chronos2_folds 预测缓存 (.npz) 与 LoRA 适配器
├── docs/
│   ├── index.html          # GitHub Pages 根入口自动跳转页
│   ├── study_guide.html    # 离线双模式交互讲义（学习模式 63 幕 + 汇报模式 17 幕）
│   ├── study_guide.md      # 完整讲义 Markdown 原稿
│   ├── final_report.md     # 完整实证研究报告
│   └── audio/              # 汇报模式 25 段配音 MP3 与 manifest.json
├── outputs/
│   ├── tables/             # 全量实证、消融、有效前沿与 Gate 5 统计检验结果 (.csv)
│   └── figures/            # 技术报告与讲义配图
├── scripts/                # 回测主程序、HTML 构建器（含 scripts/html_atlas/real_data_bundle.json 真值数据包）、配音合成与讲稿导出脚本
├── src/hedging/            # 核心源码（data / forecasting / scenarios / optimization / backtest）
└── tests/                  # 单元测试与数学不变量测试（63 项 pytest）
```

> 注：上游大型预训练底座权重 `chronos-2/`（~456 MB）与 `chronos-bolt-tiny/`（~33 MB）未直接提交至 Git 仓库，可通过 HuggingFace 按需下载；仓库内已完整保留**全部微调后的 LoRA 适配器权重（`finetuned-ckpt/`）、9 折预测 `.npz` 缓存及全部实证输出表**，可直接复现优化与回测结果。

---

## 四、快速复现与开发命令

```bash
# 1. 运行全部单元测试与不变量检验
uv run pytest -v

# 2. 代码规范检查
uv run ruff check src tests scripts

# 3. 重建离线交互式讲义与汇报讲稿
E:\Python\python.exe scripts/build_study_guide_html.py
E:\Python\python.exe scripts/export_presentation_script.py
```

---

## 五、开源协议与声学资源署名

- 本项目代码、技术文档与实验数据采用 **[MIT License](LICENSE)** 开源。
- 汇报模式内置中文女声配音（`docs/audio/pres_01_b1.mp3` 至 `pres_17_b3.mp3`，共 25 段，总演练时长 `532.28s`）采用 **Microsoft Edge Neural TTS（`zh-CN-XiaoyiNeural`，晓伊）** 在本地合成，已完成希腊字母与多音字读音校验，仅限学术研究与课程汇报展示使用。
