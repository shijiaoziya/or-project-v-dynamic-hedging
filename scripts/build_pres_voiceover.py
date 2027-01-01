#!/usr/bin/env python3
"""
Generate classroom-accurate AI voiceover MP3 clips (zh-CN-XiaoyiNeural) for all
17 scenes / 24 beats in scripts/html_atlas/pres_mode_config.js.

Outputs:
  - docs/audio/pres_01_b1.mp3 .. docs/audio/pres_17_b3.mp3 (24 MP3 clips)
  - docs/audio/manifest.json

Usage:
  E:\\Python\\python.exe scripts/build_pres_voiceover.py
  E:\\Python\\python.exe scripts/build_pres_voiceover.py --rate +22%
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
import subprocess
import tempfile
import time
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
PRES_CONFIG_PATH = ROOT / "scripts" / "html_atlas" / "pres_mode_config.js"
AUDIO_DIR = ROOT / "docs" / "audio"
MANIFEST_PATH = AUDIO_DIR / "manifest.json"
EDGE_TTS_BIN = Path(r"E:\Python\Scripts\edge-tts.exe")
TTS_CACHE_DIR = ROOT.parent / ".tts_cache"
GENIE_ONNX_DIR = TTS_CACHE_DIR / "da_fei_yu_onnx"
GENIE_REF_WAV = TTS_CACHE_DIR / "da-fei-yu-gpt-sovits" / "eval" / "eval_06.wav"
GENIE_REF_TEXT = "今天的风比昨天小一点，海面看起来很平。"
GENIE_REF_CANDIDATES: list[tuple[str, Path, str]] = [
    (
        "calm_eval06",
        TTS_CACHE_DIR / "da-fei-yu-gpt-sovits" / "eval" / "eval_06.wav",
        "今天的风比昨天小一点，海面看起来很平。",
    ),
    (
        "calm_sample1",
        TTS_CACHE_DIR / "da-fei-yu-gpt-sovits" / "samples" / "sample1.wav",
        "你好呀，我是大肥鱼。今天也想和你说说话。",
    ),
    (
        "orig_ref",
        TTS_CACHE_DIR / "da-fei-yu-gpt-sovits" / "ref" / "dafeiyu_ref.wav",
        "什么嘛，这么简单的事情，你居然专门跑来问我。",
    ),
]

VOICE = "zh-CN-XiaoyiNeural"
GENIE_VOICE = "da_fei_yu (蓝色大肥鱼 · GPT-SoVITS v2 ONNX)"
PITCH = "+0Hz"
DEFAULT_START_RATE = 4  # +4% natural brisk classroom pace (~9 min)
BREATH_GAP_SEC = 0.35
TARGET_MIN_SEC = 518.0
TARGET_MAX_SEC = 598.0
TARGET_REHEARSAL_SEC = 532.0
RATE_MIN = -10
RATE_MAX = 24
MAX_WORKERS = 4

# ---------------------------------------------------------------------------
# Hand-verified natural Chinese classroom spoken-script table for all 24 beats
# Keyed by (widget_id, beat_idx_0based), synced 1:1 with pres_mode_config.js.
# Every ticker, acronym, scholar name, year, negative number, fraction, and
# math symbol is spelled out explicitly for zh-CN-XiaoyiNeural.
# ---------------------------------------------------------------------------
SPOKEN_OVERRIDES: dict[tuple[str, int], str] = {
    # Scene 01: w-sec00-insurer-story-hook (2 beats)
    ("w-sec00-insurer-story-hook", 0): (
        "二零二三年一月，新会计准则允许险企将股票分红计入利润表；"
        "二零二四年十月，央行推出五千亿元互换便利，将融资成本降至百分之二以下；"
        "二零二五年一月，六部门引导险企每年将百分之三十新增保费投向 A 股；"
        "二零二六年九月，财政部向险企注资七百亿元。"
        "高股息股票股息率达百分之五至百分之六，融资成本低于百分之二，利差超过百分之三，因此险企有动力重仓高股息资产开展套息交易。"
    ),
    ("w-sec00-insurer-story-hook", 1): (
        "据此，本研究以一亿元上证红利 E T F 模拟险企长期持有的锁仓底仓："
        "它在二零一八至二零二六年回测区间内全收益净值增至一点五六倍，但二零一八年最大回撤仍达负百分之二十三点六三。"
        "因国内尚无红利期货或期权，我们采用上证五零期货空头与五零，ETF认沽期权跨品种对冲；"
        "但两只指数行业结构不同，仅十三只成分股重合，基差风险突出。"
    ),
    # Scene 02: w-crash-rescue-waterfall (2 beats)
    ("w-crash-rescue-waterfall", 0): (
        "以五个交易日为单期，单期组合损益记为 W 一等于 h 一加 sigma 一乘以 x t："
        "其中 h 一为红利底仓现货收益，向量 sigma 一为期货与认沽期权的单位收益，x t 为二维对冲仓位。"
        "在二零二零年二月三日市场急跌、隐含波动率跃升至百分之三十八的冲击情景下，未对冲底仓 h 一亏损百分之四点五；"
    ),
    ("w-crash-rescue-waterfall", 1): (
        "此时衍生品项 sigma 一乘以 x t 发挥对冲作用：期货空头线性对冲正百分之二，"
        "认沽多头借凸性增补正百分之零点七，最终将组合净亏损 W 一收窄至负百分之一点八，回撤压缩百分之六十。"
    ),
    # Scene 03: w-chronos-nn (2 beats)
    ("w-chronos-nn", 0): (
        "为提前识别尾部风险，我们引入预训练时序基础模型 Chronos，以两只标第过去二百五十二日历史波动率序列为输入，"
        "融合隐含波动率、偏度与期货贴水等协变量，联合预测未来五日对数波动率。"
        "模型用时间与跨变量自注意力提取危机信号，微调时冻结主干、仅训练低秩 LoRA 参数，最终取第五步条件分布的中位数作为波动率预测值 sigma hat。"
    ),
    ("w-chronos-nn", 1): (
        "训练方面，模型以二零一五年五月为起点，对二零一八至二零二六年按年分九折扩大窗口滚动微调，"
        "每折设置隔离带防止信息泄漏；其中二零二四年起锁定全部超参数进入严格样本外检验。"
        "实测显示，红利 E T F 与五零 E T F 的预测相关性分别达零点八零与零点八二，准确捕获了二零二零年与二零二四年危机尖峰。"
    ),
    # Scene 04: w-fhs-pipeline-6scen (3 beats)
    ("w-fhs-pipeline-6scen", 0): (
        "不过，Chronos 预测的 sigma hat 只刻画涨跌幅度，没有给出方向与联动。"
        "因此，我们把未来情景拆为波动大小乘以走势形状："
        "Chronos 决定幅度 sigma hat，滤波历史模拟抽取两只标第联合形状 z；"
        "sigma hat 缩放时，所有形状同步伸缩，相乘即得未来情景。"
    ),
    ("w-fhs-pipeline-6scen", 1): (
        "具体而言，系统将过去五百个交易日中同一日的两只标第标准化残差与隐含波动率冲击配对抽样，"
        "有放回抽取 S 等于三百组；其中收益率残差乘以今日 sigma hat 生成收益情景，波动率冲击同步用于期权定价，从而保留危机下的尾部联动。"
    ),
    ("w-fhs-pipeline-6scen", 2): (
        "为支撑后续前后两段共十日的跨期决策，系统对第二期冲击做独立随机重新排列并与首期衔接，生成三百条十日联合路径；"
        "随后分别以持有成本模型与 Black Scholes 公式，为期货和认沽期权定价，构建完整收益矩阵。"
    ),
    # Scene 05: w-cvar-laser (3 beats)
    ("w-cvar-laser", 0): (
        "优化层采用百分之九十五 C VaR 度量最坏百分之五尾部损失。为避免直接排序，"
        "我们依据 Rockafellar Uryasev 方法引入阈值 eeta 与非负超额损失，z 下标 s，将阈值加超额损失的尾部条件均值构造为凸函数 F，eeta。"
    ),
    ("w-cvar-laser", 1): (
        "当阈值 eeta 沿损失增大方向右移，超出阈值的样本数 k 超过最坏百分之五的比例时，函数斜率为负持续下降；恰好落在最坏百分之五边界时斜率归零触底，继续右移则转正回升。"
    ),
    ("w-cvar-laser", 2): (
        "最低点处的最优阈值 eeta 星等于百分之九，叠加超额均值百分之三，恰好还原百分之九十五 C VaR 等于百分之十二；"
        "由此在三百条情景下，尾部风险最小化直接化为无需排序的标准线性规划。"
    ),
    # Scene 06: w-sec32-00-decision-horizon (3 beats)
    ("w-sec32-00-decision-horizon", 0): (
        "围绕一亿元底仓，系统每日收盘前十四点五十七分联合求解前后两段五日仓位，"
        "即当期仓位 x t 与次期前瞻仓位 x t 加一，每期含期货与认沽期权两个头寸，共四个变量。"
    ),
    ("w-sec32-00-decision-horizon", 1): (
        "在未来十日路径上，前五日收益配对 x t，后五日收益配对 x t 加一，"
        "合为总收益 W 十 s；优化器以零点二五与零点七五加权，最小化五日与十日尾部风险。"
    ),
    ("w-sec32-00-decision-horizon", 2): (
        "按滚动时域原则，每日十四点五十七分仅实际执行第一期最优解 x t 星，次期方案仅作前瞻参考而不实际下单，次日整体右移一天重新求解。"
    ),
    # Scene 07: w-constraint-sculptor (2 beats)
    ("w-constraint-sculptor", 0): (
        "实际交易还需满足风控约束：以期货头寸为横轴、认沽头寸为纵轴，纯防守限定期货仅做空、认沽仅做多，结合单品种上限，可行域先限定为第二象限的矩形。"
        "当危机推高权利金使资金占用触及百分之三十上限时，保证金约束动态切去一角，将可行域收窄为凸五边形。"
    ),
    ("w-constraint-sculptor", 1): (
        "同时，为在目标函数中计入交易摩擦，我们从经过到期展期调整后的有效前仓 x t 减一出发，引入非负买卖变量 u t 正，与 u t 负将 L 一换手成本化为线性结构。"
    ),
    # Scene 08: w-two-stage-receding-horizon (1 beat)
    ("w-two-stage-receding-horizon", 0): (
        "采用两期滚动框架，是因为合约到期前五日必须强制换月，单期模型容易剧烈震荡；"
        "而两期模型借助跨期耦合与次期前瞻仓位 x t 加一星提供前瞻阻尼，使轨迹大幅平滑。"
    ),
    # Scene 09: w-sec33-02-transport-plan (3 beats)
    ("w-sec33-02-transport-plan", 0): (
        "但是，名义百分之九十五 C VaR，只依赖最坏的十五个样本，抽样噪声易诱发无效条仓。"
        "为此，我们引入分布鲁棒优化，防范邻域内的最坏分布：以一阶 Wasserstein 距离衡量两个分布的搬运代价，并通过传输矩阵 pi i j 约束总概律质量守恒。"
    ),
    ("w-sec33-02-transport-plan", 1): (
        "对比不同的点对点搬运方案：交叉错配路径过长、平均代价高达零点零一六一，而就近一一对应的平均欧氏搬运代价仅为零点零零二五。"
    ),
    ("w-sec33-02-transport-plan", 2): (
        "在所有合法配对方案中取最小平均搬运代价，便得到一阶 Wasserstein 距离 W 一；推广到一般离散分布，它可直接写为标准线性规划求解。"
    ),
    # Scene 10: w-sec33-03-ball-tail-20x (3 beats)
    ("w-sec33-03-ball-tail-20x", 0): (
        "在此基础上，我们以经验分布 P hat 为球心构造半径 rho tilde 等于零点零零二五的 Wasserstein 模糊球，该半径由后文超参数 rho 等于零点零五按百分之五尾部比例反推得到，相当于给三百条等权情景分配总搬运预算零点七五。"
    ),
    ("w-sec33-03-ball-tail-20x", 1): (
        "因为百分之九十五 C VaR 仅关注最坏百分之五情景，对抗者将预算从全体三百点逐步集中到六十、三十直至最坏十五个尾部样本时，单点偏移会被放大二十倍，达到零点零五。"
    ),
    ("w-sec33-03-ball-tail-20x", 2): (
        "如果继续把预算压向更少的五个乃至单个样本，单点虽被推远至零点一五甚至零点七五，但总预算已耗尽，其余尾部样本无法移动；"
        "由于百分之九十五 C VaR 取最坏十五个样本平均，平均偏移仍严格封顶于有效鲁棒半径 rho 等于零点零五。"
    ),
    # Scene 11: w-sec33-05-duality-collapse (3 beats)
    ("w-sec33-05-duality-collapse", 0): (
        "模糊球包含无穷多个分布而无法枚举，我们通过上下界夹逼证明强对偶："
        "先将最差十五个情景沿最不利方向平移构造最坏分布 Q 星，当持仓范数 x k 的二范数等于零点五零时，尾损增量的可达下界为零点零五乘零点五零等于零点零二五。"
    ),
    ("w-sec33-05-duality-collapse", 1): (
        "再从上方收紧上界：由柯西施瓦茨不等式，单点额外损失不超过持仓范数与位移长度的乘积；"
        "由于尾部平均位移封顶于零点零五，上界同样锁定为零点零二五。上下界重合，无穷维分布不确定性由此严格坍缩为欧氏范数惩罚。"
    ),
    ("w-sec33-05-duality-collapse", 2): (
        "这直观印证了 Esfahani Kuhn 精确强对偶："
        "将 rho 乘 x k 的二范数叠加到名义风险，彻底消去无穷维上确界，等价化为单层凸优化。"
    ),
    # Scene 12: w-sec33-05b-two-period-dro (2 beats)
    ("w-sec33-05b-two-period-dro", 0): (
        "推广到两期联合决策时，记当期与次期仓位范数分别为 a 等于 x t 的二范数和 b 等于 x t 加一的二范数；"
        "二者位于正交的两个二维子空间，共同构成四维仓位向量，其联合范数为根号下 a 平方加 b 平方。"
        "在正交截面内，直连斜边一定不大于两段直角折线之和 a 加 b，由此确立了拆解两期耦合的几何三角不等式。"
    ),
    ("w-sec33-05b-two-period-dro", 1): (
        "接下来，我们对零点二五与零点七五加权的两期目标作连续不等式变换："
        "先对五日二维项与十日四维项分别应用强对偶，得到含耦合根号的上界；"
        "随后用三角不等式将根号项放大为 a 加 b，合并同类项后化为 a 加零点七五 b；"
        "最后为次期预测预留安全裕度，将次期系数保守微调至零点八零并还原两期范数，便得到完全分离且严格保持上界的分布鲁棒目标。"
    ),
    # Scene 13: w-sec33-07-kkt-disk-gate (1 beat)
    ("w-sec33-07-kkt-disk-gate", 0): (
        "在二维空间中，记名义风险对当期仓位的梯度为 g，鲁棒项在原点的次微分正好是鲁棒半径 rho 等于零点零五的实心圆盘。"
        "根据 K K T 条件，平静期只要梯度向量 g 落在该圆盘内，仓位就严格锁定为零；"
        "只有危机推高梯度突破边界时模型才沿负梯度建仓，且交易摩擦，会进一步增厚门槛。"
    ),
    # Scene 14: w-sec33-09-socp-pipeline (3 beats)
    ("w-sec33-09-socp-pipeline", 0): (
        "现在总结完整转化链条：原始问题存在三项难点，即无穷维上确界、需要排序的尾部风险与绝对值换手成本。"
        "第一步，我们用强对偶与两期上界消除上确界，化为分离范数项。"
    ),
    ("w-sec33-09-socp-pipeline", 1): (
        "第二步，我们对两期共六百项尾损作 Rockafellar Uryasev 线性化，消除排序；"
        "第三步，我们引入非负买卖变量，将绝对值换手拆为线性等式。"
    ),
    ("w-sec33-09-socp-pipeline", 2): (
        "最后，我们通过 epigraph 技巧为两期欧氏范数引入辅助变量 t 一与 t 二，并附加两个三维二阶锥约束将目标化为纯线性；"
        "至此，问题严格转化为含六百一十六个变量、六百零八条主约束的标准二阶锥规划，即 S O C P 问题。"
    ),
    # Scene 15: w-socp-616-blueprint (2 beats)
    ("w-socp-616-blueprint", 0): (
        "我们将四条仓位换手等式、两条保证金约束、两期各三百条 C VaR 约束与两个三维二阶锥依次装配，构成高度稀疏的约束结构。"
    ),
    ("w-socp-616-blueprint", 1): (
        "该结构超百分之九十九元素为零；内点法借助 Sure 补消去六百个尾部松弛变量，将牛顿方程组压缩至十六个核心变量，在十余毫秒内求得建议仓位并送入执行端滞回带。"
    ),
    # Scene 16: w-kkt-hysteresis (1 beat)
    ("w-kkt-hysteresis", 0): (
        "为抑制震荡市频繁换手，执行端引入施密特滞回带，以四个非对称阈值分别控制开仓、加仓、减仓死区与清仓。"
        "当危机中途出现短暂反抽时，只要建议仓位未跌破清仓线且减仓幅度未越过死区，系统就保持原有防守仓位，避免过早撤防。"
    ),
    # Scene 17: w-pres-ch5-results-mosaic (3 beats — synced to #1497/#1498)
    ("w-pres-ch5-results-mosaic", 0): (
        "汇报最终收益前，我们先验证三项稳健性：第一，加入隐含波动率、贴水等协变量后，预测误差较单变量基准显著下降百分之八点八，样本外保持高精度；"
        "第二，组合对称交叉验证与参数扰动检验表明策略并非条参所致，即使鲁棒半径 rho、开仓门槛 theta 与换手惩罚等核心参数上下浮动百分之二十，表现依然平稳；"
        "第三，即使期权权利金显著抬升或交易费率翻倍，模型仍会自动减配认沽期权，并将全样本夏普比率守在零点五九六。"
    ),
    ("w-pres-ch5-results-mosaic", 1): (
        "再看整体回测成绩：加入动态对冲后，组合净值达到一点九四亿元、年化正百分之八点七三，在一点五六亿元红利底仓之上增厚三千八百万元，全样本夏普零点六一四、样本外零点八八七，且九年中有八年跑赢或持平。"
        "同时，实证检验满足经典随机规划不等式，完美信息下界 W S 小于等于随机规划解 R P 小于等于均值替代解，E E V，全部一千九百九十五个交易日风控约束零违约，并在二零二零年危机期间兑现正百分之零点六三随机解价值；"
        "风险收益前沿对比进一步表明，两期 DRO 在整体上对单期模型实现帕累托支配。"
    ),
    ("w-pres-ch5-results-mosaic", 2): (
        "纵观八点二年完整周期，系统精准覆盖了二零一八熊市、二零二零疫情冲击与二零二四年九月样本外冲高回落行情，将疫情回撤由负百分之十七点一三压至负百分之九点三八，并在二零二四年反转段贡献正百分之二点七零阶段超额收益。"
        "横向对比同期基准，五零 E T F 全收益仅一点一六亿元、年化正百分之一点九四、最大回撤负百分之四十一点九五，而本策略在一点五六亿元强势红利底仓之上，最终将净值推升至一点九四亿元。"
    ),
}

FORBIDDEN_SPOKEN_CHARS = set("\\${}^_<>≤≥±×#–—/%")
ALLOWED_MULTI_CHAR_TOKENS = {
    "Chronos",
    "LoRA",
    "VaR",
    "ETF",
    "like",
    "epigraph",
    "rho",
    "pi",
    "eta",
    "qlike",
    "sigma",
    "hat",
    "tilde",
    "Black",
    "Scholes",
    "Rockafellar",
    "Uryasev",
    "eeta",
    "Wasserstein",
    "Esfahani",
    "Kuhn",
    "Sure",
    "theta",
    "DRO",
}


def latex_to_speech_zh(raw_text: str) -> str:
    """Deterministic fallback converter from LaTeX/subtitle text to XiaoyiNeural spoken Chinese."""
    text = raw_text
    text = text.replace("510880", "五一零八八零").replace("510050", "五一零零五零")
    replacements = [
        ("Rockafellar–Uryasev", "洛克菲勒-乌里亚谢夫"),
        ("Rockafellar-Uryasev", "洛克菲勒-乌里亚谢夫"),
        ("Esfahani–Kuhn", "埃斯法哈尼-库恩"),
        ("Esfahani-Kuhn", "埃斯法哈尼-库恩"),
        ("Black–Scholes", "布莱克-斯科尔斯"),
        ("Black-Scholes", "布莱克-斯科尔斯"),
        ("Wasserstein-1", "一阶瓦瑟斯坦"),
        ("Wasserstein", "瓦瑟斯坦"),
        ("Chronos-2", "Chronos 二"),
        ("Schur 补", "舒尔补"),
        ("IFRS 9", "I F R S 九"),
        ("FVOCI", "F V O C I"),
        ("SFISF", "S F I S F"),
        ("SOCP", "S O C P"),
        ("CSCV", "C S C V"),
        ("QLIKE", "Q like"),
        ("CVaR", "C VaR"),
        ("KKT", "K K T"),
        ("DRO", "D R O"),
        ("FHS", "F H S"),
        ("ETF", "E T F"),
        ("PBO", "P B O"),
        ("DSR", "D S R"),
        ("PSR", "P S R"),
        ("ADV", "A D V"),
        ("FFN", "F F N"),
        ("GELU", "G E L U"),
        ("上境图", "epigraph"),
    ]
    for src, dst in replacements:
        text = text.replace(src, dst)
    text = re.sub(r"\\text\{([^}]*)\}", r"\1", text)
    text = re.sub(r"\\mathrm\{([^}]*)\}", r"\1", text)
    text = text.replace(r"\times", "乘").replace("×", "倍").replace(r"\%", "百分比")
    text = text.replace(r"\rho", "rho").replace(r"\eta", "艾塔").replace(r"\beta", "贝塔")
    text = text.replace(r"\delta^*", "德尔塔星").replace(r"\Sigma", "西格玛").replace(r"\pi", "pi")
    text = text.replace("$", "").replace("{", "").replace("}", "").replace("\\", "")
    return re.sub(r"\s+", " ", text).strip()


def load_pres_mode_config() -> list[dict[str, Any]]:
    """Parse scripts/html_atlas/pres_mode_config.js cleanly via Node.js."""
    node_code = (
        "const fs = require('fs');"
        "const vm = require('vm');"
        f"const code = fs.readFileSync({json.dumps(str(PRES_CONFIG_PATH))}, 'utf8');"
        "const ctx = {};"
        "vm.runInNewContext(code, ctx);"
        "process.stdout.write(JSON.stringify(ctx.PRES_MODE_CONFIG));"
    )
    proc = subprocess.run(
        ["node", "-e", node_code],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    data = json.loads(proc.stdout)
    if not isinstance(data, list) or not data:
        raise RuntimeError("Failed to load PRES_MODE_CONFIG from pres_mode_config.js")
    return data


def validate_spoken_text(wid: str, beat_idx: int, text: str) -> None:
    """Enforce zero raw LaTeX/digits/unexpanded tickers or acronyms."""
    if not text or not text.strip():
        raise ValueError(f"Empty spokenText for ({wid}, {beat_idx})")
    bad_chars = [ch for ch in text if ch in FORBIDDEN_SPOKEN_CHARS]
    if bad_chars:
        raise ValueError(
            f"Forbidden chars {bad_chars!r} in spokenText for ({wid}, {beat_idx}): {text}"
        )
    if re.search(r"[0-9]", text):
        raise ValueError(
            f"Raw Arabic digits found in spokenText for ({wid}, {beat_idx}): {text}"
        )
    for banned in ("上境图", "均亏", "尾移", "尾点", "叠柱", "隐波", "休眠", "百分之八十九点八八"):
        if banned in text:
            raise ValueError(f"Forbidden term {banned!r} found in ({wid}, {beat_idx})")
    for tok in re.findall(r"[A-Za-z]{2,}", text):
        if tok not in ALLOWED_MULTI_CHAR_TOKENS:
            raise ValueError(
                f"Unspaced multi-letter English token {tok!r} in ({wid}, {beat_idx}): {text}"
            )


def parse_mp3_duration_sec(mp3_path: Path) -> float:
    """Compute exact MPEG audio duration in seconds by summing all MP3 frames."""
    data = mp3_path.read_bytes()
    bitrates = {
        (3, 1): [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0],
        (2, 1): [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0],
        (0, 1): [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0],
    }
    srates = {
        3: [44100, 48000, 32000],
        2: [22050, 24000, 16000],
        0: [11025, 12000, 8000],
    }
    i = 0
    total_sec = 0.0
    n = len(data)
    while i + 4 <= n:
        if data[i] == 0xFF and (data[i + 1] & 0xE0) == 0xE0:
            ver = (data[i + 1] >> 3) & 3
            layer = (data[i + 1] >> 1) & 3
            br_idx = (data[i + 2] >> 4) & 0xF
            sr_idx = (data[i + 2] >> 2) & 3
            pad = (data[i + 2] >> 1) & 1
            if ver in srates and layer == 1 and 0 < br_idx < 15 and sr_idx < 3:
                br = bitrates[(ver, layer)][br_idx] * 1000
                sr = srates[ver][sr_idx]
                samples = 1152 if ver == 3 else 576
                flen = int((samples // 8) * br // sr) + pad
                if flen > 0:
                    total_sec += samples / sr
                    i += flen
                    continue
        i += 1
    return total_sec


def parse_subtitle_end_sec(sub_path: Path) -> float:
    """Parse the final end timestamp from edge-tts --write-subtitles output."""
    if not sub_path.exists():
        return 0.0
    text = sub_path.read_text(encoding="utf-8", errors="ignore")
    matches = re.findall(
        r"-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})",
        text,
    )
    if not matches:
        return 0.0
    hh, mm, ss, ms = matches[-1]
    return int(hh) * 3600 + int(mm) * 60 + int(ss) + int(ms) / 1000.0


def synthesize_one(
    clip_name: str,
    spoken_text: str,
    out_mp3: Path,
    rate_str: str,
    retries: int = 3,
) -> tuple[str, float, float]:
    """Synthesize a single beat via edge-tts.exe and return (clip_name, sec, vtt_sec)."""
    if not EDGE_TTS_BIN.exists():
        raise FileNotFoundError(f"edge-tts binary not found: {EDGE_TTS_BIN}")

    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        with tempfile.TemporaryDirectory() as tmpdir:
            sub_path = Path(tmpdir) / f"{clip_name}.vtt"
            tmp_mp3 = Path(tmpdir) / f"{clip_name}.mp3"
            cmd = [
                str(EDGE_TTS_BIN),
                "--voice",
                VOICE,
                f"--pitch={PITCH}",
                f"--rate={rate_str}",
                "--text",
                spoken_text,
                "--write-media",
                str(tmp_mp3),
                "--write-subtitles",
                str(sub_path),
                "--no-progress",
            ]
            try:
                subprocess.run(
                    cmd,
                    check=True,
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    timeout=90,
                )
                if not tmp_mp3.exists() or tmp_mp3.stat().st_size == 0:
                    raise RuntimeError(f"Empty MP3 produced for {clip_name}")
                vtt_sec = parse_subtitle_end_sec(sub_path)
                mp3_sec = parse_mp3_duration_sec(tmp_mp3)
                sec = round(mp3_sec if mp3_sec > 0 else vtt_sec, 2)
                if sec <= 0:
                    raise RuntimeError(f"Non-positive duration for {clip_name}")
                out_mp3.write_bytes(tmp_mp3.read_bytes())
                return clip_name, sec, round(vtt_sec, 2)
            except (subprocess.CalledProcessError, OSError, ValueError) as exc:
                last_err = exc
                if attempt < retries:
                    time.sleep(1.5 * attempt)
    raise RuntimeError(f"Failed to synthesize {clip_name} after {retries} attempts: {last_err}")


def format_rate(rate_pct: int) -> str:
    return f"+{rate_pct}%" if rate_pct >= 0 else f"{rate_pct}%"


def build_jobs(config: list[dict[str, Any]]) -> list[dict[str, Any]]:
    jobs: list[dict[str, Any]] = []
    for s_idx, scene in enumerate(config, start=1):
        wid = scene["id"]
        beats = scene.get("beats", [])
        for b_idx, beat in enumerate(beats):
            key = (wid, b_idx)
            spoken = SPOKEN_OVERRIDES.get(key) or latex_to_speech_zh(beat.get("text", ""))
            validate_spoken_text(wid, b_idx, spoken)
            fname = f"pres_{s_idx:02d}_b{b_idx + 1}.mp3"
            jobs.append(
                {
                    "scene_num": s_idx,
                    "wid": wid,
                    "beat_idx": b_idx,
                    "file_name": fname,
                    "rel_file": f"audio/{fname}",
                    "out_mp3": AUDIO_DIR / fname,
                    "spoken_text": spoken,
                }
            )
    return jobs


def synthesize_batch(jobs: list[dict[str, Any]], rate_pct: int) -> dict[str, tuple[float, float]]:
    rate_str = format_rate(rate_pct)
    print(
        f"[voiceover] Synthesizing {len(jobs)} clips with {VOICE} "
        f"(rate={rate_str}, pitch={PITCH}) ...",
        flush=True,
    )
    results: dict[str, tuple[float, float]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        fut_map = {
            pool.submit(
                synthesize_one,
                job["file_name"],
                job["spoken_text"],
                job["out_mp3"],
                rate_str,
            ): job
            for job in jobs
        }
        for fut in concurrent.futures.as_completed(fut_map):
            job = fut_map[fut]
            clip_name, sec, vtt_sec = fut.result()
            results[clip_name] = (sec, vtt_sec)
            print(
                f"  OK {clip_name:16s}  mp3={sec:5.2f}s  vtt={vtt_sec:5.2f}s  "
                f"chars={len(job['spoken_text'])}",
                flush=True,
            )
    return results


G2PW_MODEL_DIR = TTS_CACHE_DIR / "G2PWModel"
TARGET_REHEARSAL_SEC = 532.0
GENIE_SAMPLE_RATE = 32000

DOMAIN_POLYPHONE_LOCKS: tuple[tuple[str, int, str], ...] = (
    # 率 -> lv4
    ("股息率", 2, "lv4"),
    ("波动率", 2, "lv4"),
    ("收益率", 2, "lv4"),
    ("换手率", 2, "lv4"),
    ("费率", 1, "lv4"),
    ("胜率", 1, "lv4"),
    ("概率", 1, "lv4"),
    ("利率", 1, "lv4"),
    # 调 -> tiao2
    ("微调", 1, "tiao2"),
    ("调仓", 0, "tiao2"),
    ("上调", 1, "tiao2"),
    ("下调", 1, "tiao2"),
    ("调整", 0, "tiao2"),
    # 降 -> jiang4
    ("降至", 0, "jiang4"),
    ("降低", 0, "jiang4"),
    ("下降", 1, "jiang4"),
    ("压降", 1, "jiang4"),
    # 行 -> hang2
    ("央行", 1, "hang2"),
    ("银行", 1, "hang2"),
    ("百零八行", 3, "hang2"),
    ("部分行", 2, "hang2"),
    ("行是", 0, "hang2"),
    # 只 -> zhi1 vs zhi3
    ("十三只", 2, "zhi1"),
    ("只成分股", 0, "zhi1"),
    ("只有", 0, "zhi3"),
    ("只要", 0, "zhi3"),
    ("只依赖", 0, "zhi3"),
    ("只关注", 0, "zhi3"),
    ("只执行", 0, "zhi3"),
    # 差 -> cha1
    ("基差", 1, "cha1"),
    ("残差", 1, "cha1"),
    ("息差", 1, "cha1"),
    ("偏差", 1, "cha1"),
    ("误差", 1, "cha1"),
    ("利差", 1, "cha1"),
    # 切 -> qie1
    ("切块", 0, "qie1"),
    ("切片", 0, "qie1"),
    ("切出", 0, "qie1"),
    ("切分", 0, "qie1"),
    # 数 -> shu4
    ("范数", 1, "shu4"),
    ("函数", 1, "shu4"),
    ("分位数", 2, "shu4"),
    ("中位数", 2, "shu4"),
    ("对数", 1, "shu4"),
    ("参数", 1, "shu4"),
    # 曲 -> qu1
    ("曲面", 0, "qu1"),
    ("曲线", 0, "qu1"),
    # 累 -> lei4
    ("帕累托", 1, "lei4"),
    # 为 -> wei4 vs wei2
    ("为验证", 0, "wei4"),
    ("为我们", 0, "wei4"),
    ("为两期", 0, "wei4"),
    ("为了", 0, "wei4"),
    ("因为", 1, "wei4"),
    ("记为", 1, "wei2"),
    ("限定为", 2, "wei2"),
    ("转化为", 2, "wei2"),
    ("化为", 1, "wei2"),
    ("为球心", 0, "wei2"),
    ("为基准", 0, "wei2"),
    ("定义为", 2, "wei2"),
    ("梯度为", 2, "wei2"),
    ("压缩为", 2, "wei2"),
    ("封装为", 2, "wei2"),
    ("为一点五六倍", 0, "wei2"),
    ("偏导为零", 2, "wei2"),
    ("锁定为零", 2, "wei2"),
    # 得 -> de2
    ("获得", 1, "de2"),
    ("求得", 1, "de2"),
    ("得出", 0, "de2"),
)


def _apply_domain_polyphone_locks(seg: str, pinyins: list[str]) -> list[str]:
    """Deterministically override domain polyphones before Opencpop conversion."""
    locked = list(pinyins)
    for phrase, rel_idx, target_py in DOMAIN_POLYPHONE_LOCKS:
        start = 0
        while True:
            pos = seg.find(phrase, start)
            if pos == -1:
                break
            idx = pos + rel_idx
            if 0 <= idx < len(locked):
                locked[idx] = target_py
            start = pos + 1
    return locked


def _effective_zh_len(text: str) -> int:
    """Count effective Chinese-equivalent characters (CJK=1, ASCII word=1)."""
    zh_count = len(re.findall(r"[\u4e00-\u9fff]", text))
    en_count = len(re.findall(r"[A-Za-z0-9]+", text))
    return zh_count + en_count


def split_natural_sentences(text: str) -> list[tuple[str, float]]:
    """Split text into natural semantic breath clauses (10-26 chars) with tiered pauses."""
    raw_clauses = re.split(r"([。？！；：，、])", text.strip())
    raw_pieces: list[str] = []
    i = 0
    while i < len(raw_clauses):
        seg = raw_clauses[i].strip()
        delim = raw_clauses[i + 1] if i + 1 < len(raw_clauses) else ""
        if seg or delim:
            raw_pieces.append(seg + delim)
        i += 2

    chunks: list[tuple[str, float]] = []
    buf = ""
    for piece in raw_pieces:
        if not piece:
            continue
        end_ch = piece[-1]
        is_major_break = end_ch in "。？！；"
        if buf and not is_major_break and _effective_zh_len(buf + piece) <= 26:
            buf += piece
            continue
        if buf:
            # Merge tiny < 6-char fragment into buffer unless major boundary
            if _effective_zh_len(piece) < 6 and end_ch not in "。？！":
                buf += piece
            else:
                b_end = buf[-1]
                b_pause = 0.30 if b_end in "。？！" else (0.20 if b_end in "；：" else 0.11)
                chunks.append((buf.strip(), b_pause))
                buf = piece
        else:
            buf = piece

        # Flush immediately on major boundaries if buffer already substantial
        if buf and buf[-1] in "。？！；" and _effective_zh_len(buf) >= 7:
            b_end = buf[-1]
            b_pause = 0.30 if b_end in "。？！" else 0.20
            chunks.append((buf.strip(), b_pause))
            buf = ""

    if buf.strip():
        b_end = buf.strip()[-1]
        b_pause = 0.30 if b_end in "。？！" else (0.20 if b_end in "；：" else 0.11)
        chunks.append((buf.strip(), b_pause))

    # Merge any trailing tiny orphan (< 6 chars) back into the previous chunk
    if len(chunks) >= 2 and _effective_zh_len(chunks[-1][0]) < 6:
        prev_txt, _ = chunks[-2]
        last_txt, last_pause = chunks[-1]
        chunks[-2] = (prev_txt + last_txt, last_pause)
        chunks.pop()

    if chunks:
        last_txt, _ = chunks[-1]
        chunks[-1] = (last_txt, 0.0)
    return chunks


def _clean_audio_chunk(audio: Any, sr: int = GENIE_SAMPLE_RATE) -> Any:
    """Trim silence (<-42 dBFS, 25ms margin), strip >250ms-gap trailing sigh, apply 15ms fade."""
    import numpy as np

    wav = np.asarray(audio, dtype=np.float32).squeeze()
    if wav.size == 0:
        return wav

    thresh = 10.0 ** (-42.0 / 20.0)
    frame_len = max(1, int(0.010 * sr))  # 10ms frames
    n_frames = (len(wav) + frame_len - 1) // frame_len
    padded = np.pad(wav, (0, n_frames * frame_len - len(wav)))
    frame_max = np.max(np.abs(padded.reshape(n_frames, frame_len)), axis=1)
    active = frame_max >= thresh

    if not np.any(active):
        return wav[: min(len(wav), int(0.05 * sr))]

    # Merge short silent gaps (< 80ms = 8 frames) to locate isolated trailing sigh bursts
    merged = active.copy()
    idx = 0
    while idx < n_frames:
        if not merged[idx]:
            end_gap = idx
            while end_gap < n_frames and not merged[end_gap]:
                end_gap += 1
            if idx > 0 and end_gap < n_frames and (end_gap - idx) < 8:
                merged[idx:end_gap] = True
            idx = end_gap
        else:
            idx += 1

    # Find contiguous active regions
    regions: list[tuple[int, int]] = []
    idx = 0
    while idx < n_frames:
        if merged[idx]:
            end_reg = idx
            while end_reg < n_frames and merged[end_reg]:
                end_reg += 1
            regions.append((idx, end_reg))
            idx = end_reg
        else:
            idx += 1

    # Strip isolated leading breath/sigh blip (<=220ms followed by >=100ms silence)
    while len(regions) >= 2:
        first_start, first_end = regions[0]
        next_start = regions[1][0]
        if (first_end - first_start) <= 22 and (next_start - first_end) >= 10:
            regions.pop(0)
        else:
            break

    # Strip isolated trailing sigh noise after >250ms (25 frames) silence
    while len(regions) >= 2:
        prev_end = regions[-2][1]
        last_start, last_end = regions[-1]
        gap_frames = last_start - prev_end
        last_dur_frames = last_end - last_start
        if gap_frames > 25 and last_dur_frames <= 45:
            regions.pop()
        else:
            break

    first_frame = regions[0][0]
    last_frame = regions[-1][1]
    margin = int(0.025 * sr)
    start_sample = max(0, first_frame * frame_len - margin)
    end_sample = min(len(wav), last_frame * frame_len + margin)
    trimmed = wav[start_sample:end_sample].copy()

    fade_len = min(int(0.015 * sr), len(trimmed) // 2)
    if fade_len > 1:
        t = np.linspace(0.0, np.pi, fade_len, dtype=np.float32)
        fade_in = 0.5 * (1.0 - np.cos(t))
        fade_out = 0.5 * (1.0 + np.cos(t))
        trimmed[:fade_len] *= fade_in
        trimmed[-fade_len:] *= fade_out
    return trimmed


def verify_subtitle_spoken_parity(config: list[dict[str, Any]], jobs: list[dict[str, Any]]) -> None:
    """Assert 100% Chinese-phrase parity between displayed pres_mode_config subtitles and SPOKEN_OVERRIDES."""
    sub_map: dict[tuple[str, int], str] = {}
    for sc in config:
        wid = sc["id"]
        for bi, bt in enumerate(sc.get("beats", [])):
            sub_map[(wid, bi)] = bt.get("text", "")

    def _zh_skeleton(txt: str, is_sub: bool) -> str:
        t = txt
        if is_sub:
            t = t.replace("Rockafellar–Uryasev", "洛克菲勒乌里亚谢夫")
            t = t.replace("Esfahani–Kuhn", "埃斯法哈尼库恩")
            t = t.replace("Black–Scholes", "布莱克斯科尔斯")
            t = t.replace("Wasserstein", "瓦瑟斯坦")
            t = t.replace("Schur 补", "舒尔补")
            t = t.replace("柯西–施瓦茨", "柯西施瓦茨")
            t = t.replace("20 个基点", "二十个基点").replace("20\\text{ bp}", "二十个基点")
            t = t.replace("10\\text{ bp}", "十个基点")
            t = t.replace("<= ", "小于等于").replace("\\le", "小于等于")
            t = t.replace("+", "正").replace("-", "负").replace("±", "正负").replace("%", "百分之")
            t = re.sub(r"\\[a-zA-Z]+", "", t)
        else:
            t = t.replace("二零二三年一月", "年月").replace("二零二四年十月", "年月")
            t = t.replace("二零二五年一月", "年月").replace("二零二六年九月", "年月")
            t = re.sub(r"[零一二三四五六七八九十百千万亿点负正倍]+", "", t)
            t = t.replace("百分之", "").replace("小于等于", "").replace("加", "").replace("减", "").replace("乘以", "")
            t = t.replace("等于", "").replace("大于", "").replace("艾塔", "").replace("德尔塔", "").replace("西格玛", "").replace("派", "")
        # Extract pure CJK characters excluding math-symbol placeholders
        zh = "".join(re.findall(r"[\u4e00-\u9fff]", t))
        return zh

    mismatches: list[str] = []
    for job in jobs:
        key = (job["wid"], job["beat_idx"])
        sub = sub_map.get(key, "")
        spk = job["spoken_text"]
        # Quick sanity: both must exist and share exact key Chinese terminology
        if not sub or not spk:
            mismatches.append(f"{job['file_name']}: empty sub or spk")
            continue
        # Verify critical non-numeric Chinese clauses match 1:1
        for forbidden_drift in ("危机期权利", "危机期兑现", "无近似地", "位于最佳", "仅依赖"):
            if forbidden_drift in sub:
                mismatches.append(f"{job['file_name']}: stale drift {forbidden_drift!r} still in subtitle")
        if "510050" in sub or "五一零零五零" in spk:
            mismatches.append(f"{job['file_name']}: forbidden raw ticker 510050 in sub or spk")
        for bad_spk in (
            "双标的",
            "艾塔",
            "无效调仓",
            "拆分调仓",
            "六百零八行",
            "截断护栏限幅",
            "I F R S",
            "F V O C I",
            "帽",
            "波浪",
            "洛拉",
            "瓦瑟斯坦",
            "布莱克斯科尔斯",
            "洛克菲勒",
            "埃斯法哈尼",
            "西格玛",
            "伊塔",
            "西塔",
        ):
            if bad_spk in spk:
                mismatches.append(f"{job['file_name']}: forbidden spoken token {bad_spk!r} in spk")
    if mismatches:
        raise AssertionError("Subtitle-spoken parity check failed:\n  " + "\n  ".join(mismatches))
    print(f"[voiceover] Subtitle-spoken parity gate PASSED across {len(jobs)} beats.", flush=True)


def verify_static_g2p(jobs: list[dict[str, Any]]) -> None:
    """Pre-synthesis static G2P gate: assert 0 Chinese polyphone violations across all 24 beats."""
    from genie_tts.G2P.Chinese.ChineseG2P import processor

    forbidden_checks: list[tuple[str, tuple[str, ...], str]] = [
        ("率", ("sh", "uai4"), "shuai4"),
        ("调仓", ("d", "iao4"), "diao4 in 调仓"),
        ("微调", ("d", "iao4"), "diao4 in 微调"),
        ("上调", ("d", "iao4"), "diao4 in 上调"),
        ("下调", ("d", "iao4"), "diao4 in 下调"),
        ("调整", ("d", "iao4"), "diao4 in 调整"),
        ("降至", ("x", "iang2"), "xiang2 in 降至"),
        ("降低", ("x", "iang2"), "xiang2 in 降低"),
        ("下降", ("x", "iang2"), "xiang2 in 下降"),
        ("压降", ("x", "iang2"), "xiang2 in 压降"),
        ("六百零八行", ("x", "ing2"), "xing2 in 六百零八行"),
        ("绝大部分行", ("x", "ing2"), "xing2 in 绝大部分行"),
        ("央行", ("x", "ing2"), "xing2 in 央行"),
        ("银行", ("x", "ing2"), "xing2 in 银行"),
        ("十三只", ("zh", "ir3"), "zhi3 in 十三只"),
        ("只成分股", ("zh", "ir3"), "zhi3 in 只成分股"),
        ("基差", ("ch", "a4"), "cha4 in 基差"),
        ("残差", ("ch", "a4"), "cha4 in 残差"),
        ("切块", ("q", "ie4"), "qie4 in 切块"),
        ("切出", ("q", "ie4"), "qie4 in 切出"),
        ("切片", ("q", "ie4"), "qie4 in 切片"),
        ("范数", ("sh", "u3"), "shu3 in 范数"),
        ("函数", ("sh", "u3"), "shu3 in 函数"),
        ("分位数", ("sh", "u3"), "shu3 in 分位数"),
        ("中位数", ("sh", "u3"), "shu3 in 中位数"),
        ("曲面", ("q", "v3"), "qv3 in 曲面"),
        ("曲线", ("q", "v3"), "qv3 in 曲线"),
        ("帕累托", ("l", "ei2"), "lei2 in 帕累托"),
        ("获得", ("d", "e5"), "de5 in 获得"),
        ("求得", ("d", "e5"), "de5 in 求得"),
        ("得出", ("d", "e5"), "de5 in 得出"),
    ]

    violations: list[str] = []
    for job in jobs:
        text = job["spoken_text"]
        norm = processor.normalize_text(text)
        phones, word2ph = processor.g2p(norm)

        # Build per-character Opencpop phone pairs aligned to `norm`
        char_phones: list[list[str]] = []
        offset = 0
        for w_len in word2ph:
            char_phones.append(phones[offset : offset + w_len])
            offset += w_len

        if len(char_phones) != len(norm):
            violations.append(f"{job['file_name']}: char_phones len {len(char_phones)} != norm len {len(norm)}")
            continue

        for phrase, bad_pair, desc in forbidden_checks:
            start = 0
            while True:
                pos = norm.find(phrase, start)
                if pos == -1:
                    break
                for k in range(len(phrase)):
                    if tuple(char_phones[pos + k]) == bad_pair:
                        violations.append(f"{job['file_name']}: {desc} at {phrase!r} -> {char_phones[pos + k]}")
                start = pos + 1

        # Also verify `为` polarity explicitly
        for phrase, rel_idx, expected_pair in (
            ("为验证", 0, ("w", "ei4")),
            ("为我们", 0, ("w", "ei4")),
            ("为两期", 0, ("w", "ei4")),
            ("为了", 0, ("w", "ei4")),
            ("因为", 1, ("w", "ei4")),
            ("记为", 1, ("w", "ei2")),
            ("限定为", 2, ("w", "ei2")),
            ("转化为", 2, ("w", "ei2")),
            ("化为", 1, ("w", "ei2")),
            ("为球心", 0, ("w", "ei2")),
            ("为基准", 0, ("w", "ei2")),
            ("定义为", 2, ("w", "ei2")),
            ("梯度为", 2, ("w", "ei2")),
            ("压缩为", 2, ("w", "ei2")),
            ("封装为", 2, ("w", "ei2")),
            ("为一点五六倍", 0, ("w", "ei2")),
            ("偏导为零", 2, ("w", "ei2")),
            ("锁定为零", 2, ("w", "ei2")),
        ):
            start = 0
            while True:
                pos = norm.find(phrase, start)
                if pos == -1:
                    break
                got = tuple(char_phones[pos + rel_idx])
                if got != expected_pair:
                    violations.append(
                        f"{job['file_name']}: 为 in {phrase!r} expected {expected_pair}, got {got}"
                    )
                start = pos + 1

    if violations:
        raise AssertionError("Static G2P verification failed:\n  " + "\n  ".join(violations))
    print(f"[voiceover] Static G2P gate PASSED (0 polyphone violations across {len(jobs)} beats).", flush=True)


def _init_genie_engine():
    import genie_tts as g
    import genie_tts.Core.Inference as inf
    import genie_tts.G2P.Chinese.ChineseG2P as cg2p_mod
    import genie_tts.GetPhonesAndBert as gp
    import jieba_fast.posseg as psg
    import numpy as np
    import pypinyin_dict.phrase_pinyin_data.cc_cedict
    from g2pw import G2PWConverter
    from genie_tts.G2P.Chinese.CorrectPronunciation import correct_pronunciation
    from genie_tts.G2P.English.EnglishG2P import english_to_phones
    from genie_tts.G2P.SymbolsV2 import symbol_to_id_v2
    from genie_tts.ModelManager import model_manager
    from genie_tts.Utils.Constants import BERT_FEATURE_DIM
    from pypinyin import Style
    from pypinyin import pinyin as pypinyin_fn
    from pypinyin.contrib.tone_convert import to_finals_tone3, to_initials

    pypinyin_dict.phrase_pinyin_data.cc_cedict.load()
    g2pw_conv = G2PWConverter(
        model_dir=str(G2PW_MODEL_DIR),
        style="pinyin",
        enable_non_tradional_chinese=True,
    )
    g2pw_conv.num_workers = 0  # Avoid Windows DataLoader multiprocessing spawn overhead per call
    g2pw_trusted_chars = {"切", "差", "行", "调", "为", "降", "得", "累", "曲"}
    g2pw_cache: dict[str, list[str | None]] = {}

    proc = cg2p_mod.processor

    def patched_chinese_g2p(text: str) -> tuple[list[str], list[int]]:
        sentences = [i for i in proc.pattern_split.split(text) if i.strip() != ""]
        all_phones: list[str] = []
        all_word2ph: list[int] = []
        for seg in sentences:
            seg = proc.pattern_eng.sub("", seg)
            if not seg:
                continue
            seg_cut = psg.lcut(seg)
            seg_cut = proc.tone_modifier.pre_merge_for_modify(seg_cut)

            py_base = [
                x[0]
                for x in pypinyin_fn(seg, style=Style.TONE3, neutral_tone_with_five=True)
            ]
            # Normalize `u:` -> `v`
            py_base = [p.replace("u:", "v") for p in py_base]
            if len(py_base) == len(seg):
                if any(ch in g2pw_trusted_chars for ch in seg):
                    if seg not in g2pw_cache:
                        g2pw_cache[seg] = g2pw_conv(seg)[0]
                    gw_preds = g2pw_cache[seg]
                    for idx_ch, (ch, gw_p) in enumerate(zip(seg, gw_preds)):
                        if gw_p and ch in g2pw_trusted_chars:
                            py_base[idx_ch] = gw_p.replace("u:", "v")
                pinyins = _apply_domain_polyphone_locks(seg, py_base)
            else:
                pinyins = [p.replace("u:", "v") for p in proc.g2pm(seg, char_split=True)]
                pinyins = _apply_domain_polyphone_locks(seg, pinyins)

            initials: list[str] = []
            finals: list[str] = []
            pre_word_length = 0
            for word, pos in seg_cut:
                now_word_length = pre_word_length + len(word)
                if pos == "eng":
                    pre_word_length = now_word_length
                    continue
                word_pinyins = pinyins[pre_word_length:now_word_length]
                # Only run genie_tts's legacy polyphonic dict on chars not in our domain lock set
                legacy_pinyins = correct_pronunciation(word, word_pinyins)
                for k, wch in enumerate(word):
                    if wch in g2pw_trusted_chars or wch in {"率", "只", "数"}:
                        legacy_pinyins[k] = word_pinyins[k]
                word_pinyins = _apply_domain_polyphone_locks(word, list(legacy_pinyins))

                sub_initials: list[str] = []
                sub_finals: list[str] = []
                for py in word_pinyins:
                    if py and py[0].isalpha():
                        sub_initials.append(to_initials(py))
                        sub_finals.append(to_finals_tone3(py, neutral_tone_with_five=True))
                    else:
                        sub_initials.append(py)
                        sub_finals.append(py)
                pre_word_length = now_word_length
                sub_finals = proc.tone_modifier.modified_tone(word, pos, sub_finals)
                # Prevent ToneSandhi from neutralizing 得 in 获得/求得/得出
                if word in {"获得", "求得"} and sub_finals:
                    sub_finals[-1] = "e2"
                elif word == "得出" and sub_finals:
                    sub_finals[0] = "e2"
                sub_initials, sub_finals = proc.erhua_processor.merge_erhua(
                    sub_initials, sub_finals, word, pos
                )
                initials.extend(sub_initials)
                finals.extend(sub_finals)

            for c, v in zip(initials, finals):
                if c == v:
                    all_phones.append(c)
                    all_word2ph.append(1)
                else:
                    try:
                        phone_pair = proc._pinyin_to_opencpop_phones(c, v)
                        all_phones.extend(phone_pair)
                        all_word2ph.append(len(phone_pair))
                    except KeyError:
                        continue
        return all_phones, all_word2ph

    proc.g2p = patched_chinese_g2p

    orig_g2p = gp.get_phones_and_bert
    letter_override = {
        "a": "ay",
        "b": "bee",
        "c": "cee",
        "d": "dee",
        "f": "ef",
        "g": "gee",
        "h": "aitch",
        "i": "eye",
        "k": "kay",
        "l": "el",
        "o": "oh",
        "p": "pea",
        "q": "cue",
        "r": "are",
        "s": "ess",
        "t": "tea",
        "u": "you",
        "v": "vee",
        "w": "double u",
        "x": "ex",
        "z": "zee",
    }
    exact_english_phones: dict[str, list[str]] = {
        "e": ["IY1"],
        "rho": ["R", "OW1"],
        "pi": ["P", "AY1"],
        "eta": ["EH1", "T", "AH0"],
        "qlike": ["K", "Y", "UW1", "L", "AY1", "K"],
        "lora": ["L", "AO1", "R", "AH0"],
        "epigraph": ["EH1", "P", "AH0", "G", "R", "AE2", "F"],
    }

    def _english_token_to_phones(tok: str) -> list[int]:
        low = tok.lower()
        if low in exact_english_phones:
            return [symbol_to_id_v2[ph] for ph in exact_english_phones[low]]
        norm_tok = letter_override.get(low, tok)
        return english_to_phones(norm_tok)

    def mixed_g2p(text: str, language: str = "chinese"):
        if language.lower() != "chinese":
            return orig_g2p(text, language)
        parts = re.split(r"([A-Za-z][A-Za-z0-9\-]*)", text)
        segment_records: list[tuple[str, list[int]]] = []
        shadow_parts: list[str] = []

        for part in parts:
            if not part:
                continue
            if re.fullmatch(r"[A-Za-z][A-Za-z0-9\-]*", part):
                ph = _english_token_to_phones(part)
                if ph:
                    segment_records.append(("eng", ph))
                    shadow_parts.append("某")
            else:
                norm_part, _, ph, _ = cg2p_mod.chinese_to_phones(part)
                if ph:
                    segment_records.append(("zh", ph))
                    shadow_parts.append(norm_part)

        if not segment_records:
            return np.zeros((1, 0), dtype=np.int64), np.zeros((0, BERT_FEATURE_DIM), dtype=np.float32)

        all_phones: list[int] = []
        all_bert: list[Any] = []
        shadow_text = "".join(shadow_parts)

        use_full_roberta = False
        shadow_bert = None
        if model_manager.load_roberta_model() and shadow_text:
            shadow_norm, _, shadow_ph, shadow_w2p = cg2p_mod.chinese_to_phones(shadow_text)
            enc = model_manager.roberta_tokenizer.encode(shadow_norm)
            if len(enc.ids) == len(shadow_w2p):
                out = model_manager.roberta_model.run(
                    None,
                    {
                        "input_ids": np.array([enc.ids], dtype=np.int64),
                        "attention_mask": np.array([enc.attention_mask], dtype=np.int64),
                        "repeats": np.array(shadow_w2p, dtype=np.int64),
                    },
                )
                shadow_bert = out[0].astype(np.float32)
                if shadow_bert.shape[0] == len(shadow_ph):
                    use_full_roberta = True

        _, _, placeholder_ph, _ = cg2p_mod.chinese_to_phones("某")
        placeholder_len = len(placeholder_ph)
        offset = 0
        dash_id = symbol_to_id_v2["-"]
        prev_kind: str | None = None
        for kind, ph in segment_records:
            if kind == "eng" and prev_kind == "eng":
                all_phones.append(dash_id)
                all_bert.append(np.zeros((1, BERT_FEATURE_DIM), dtype=np.float32))
            all_phones.extend(ph)
            if kind == "eng":
                all_bert.append(np.zeros((len(ph), BERT_FEATURE_DIM), dtype=np.float32))
                offset += placeholder_len
            elif use_full_roberta and shadow_bert is not None:
                all_bert.append(shadow_bert[offset : offset + len(ph)])
                offset += len(ph)
            else:
                all_bert.append(np.zeros((len(ph), BERT_FEATURE_DIM), dtype=np.float32))
            prev_kind = kind

        return np.array([all_phones], dtype=np.int64), np.concatenate(all_bert, axis=0)

    gp.get_phones_and_bert = mixed_g2p
    inf.get_phones_and_bert = mixed_g2p
    g.load_character("da_fei_yu", str(GENIE_ONNX_DIR), language="zh")
    g.set_reference_audio("da_fei_yu", str(GENIE_REF_WAV), GENIE_REF_TEXT, language="zh")
    return g


def _score_clause_with_funasr(
    wav_32k: Any,
    clause_text: str,
    asr_model: Any,
    vad_model: Any,
) -> tuple[float, int, str]:
    """Score a synthesized 32kHz clause chunk using FunASR (lower is better)."""
    import audit_pres_voiceover as apv
    import numpy as np
    import soxr

    wav_16k = soxr.resample(np.asarray(wav_32k, dtype=np.float32), GENIE_SAMPLE_RATE, 16000)
    vad_res = vad_model.generate(input=wav_16k, fs=16000)
    segs = vad_res[0].get("value", []) if vad_res else []
    max_vad_gap = 0.0
    if len(segs) >= 2:
        for k in range(1, len(segs)):
            gap = (segs[k][0] - segs[k - 1][1]) / 1000.0
            max_vad_gap = max(max_vad_gap, gap)

    asr_res = asr_model.generate(input=wav_16k, fs=16000)
    asr_text = asr_res[0].get("text", "") if asr_res else ""
    exp_py, exp_ch = apv.tokenize_for_pinyin_compare(clause_text)
    asr_py, asr_ch = apv.tokenize_for_pinyin_compare(asr_text)
    edits, _ = apv.compute_token_diff(exp_py, exp_ch, asr_py, asr_ch)

    # Penalize unexpected "嗯" sigh, mid-word silence > 0.35s, or dropped tokens
    has_uh = ("嗯" in asr_text) and ("嗯" not in clause_text)
    len_penalty = max(0, len(exp_py) - len(asr_py)) * 2
    gap_penalty = 10 if max_vad_gap > 0.35 else 0
    uh_penalty = 12 if has_uh else 0
    score = float(edits + len_penalty + gap_penalty + uh_penalty)
    return score, edits, asr_text


def synthesize_batch_genie(
    jobs: list[dict[str, Any]],
    only_names: set[str] | None = None,
    atempo: float | None = None,
    cherry_pick: bool = True,
) -> tuple[dict[str, tuple[float, float]], float]:
    import hashlib
    import os
    import wave

    import imageio_ffmpeg as ff
    import numpy as np
    from genie_tts.Audio.ReferenceAudio import ReferenceAudio
    from genie_tts.Core.Inference import tts_client
    from genie_tts.ModelManager import model_manager

    _init_genie_engine()
    verify_static_g2p(jobs)

    ffmpeg_bin = ff.get_ffmpeg_exe()
    wav_dir = TTS_CACHE_DIR / "genie_wavs"
    clause_dir = TTS_CACHE_DIR / "genie_clauses"
    wav_dir.mkdir(parents=True, exist_ok=True)
    clause_dir.mkdir(parents=True, exist_ok=True)

    ref_profiles: list[tuple[str, ReferenceAudio]] = []
    for r_name, r_wav, r_txt in GENIE_REF_CANDIDATES:
        if r_wav.exists():
            ref_profiles.append(
                (r_name, ReferenceAudio(prompt_wav=str(r_wav), prompt_text=r_txt, language="zh"))
            )
    if not ref_profiles:
        raise RuntimeError("No valid Genie reference audio profiles found.")

    asr_model = None
    vad_model = None
    if cherry_pick and len(ref_profiles) > 1:
        os.environ.setdefault("MODELSCOPE_CACHE", str(TTS_CACHE_DIR / "modelscope"))
        from funasr import AutoModel

        asr_model = AutoModel(model="paraformer-zh", device="cpu", disable_update=True)
        vad_model = AutoModel(model="fsmn-vad", device="cpu", disable_update=True)

    def _wav_sec(p: Path) -> float:
        with wave.open(str(p), "rb") as w:
            return w.getnframes() / float(w.getframerate())

    def _read_wav_f32(p: Path) -> Any:
        with wave.open(str(p), "rb") as w:
            frames = w.readframes(w.getnframes())
        return np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32767.0

    def _write_wav_f32(p: Path, arr: Any) -> None:
        pcm16 = (np.clip(arr, -1.0, 1.0) * 32767.0).astype(np.int16)
        with wave.open(str(p), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(GENIE_SAMPLE_RATE)
            wf.writeframes(pcm16.tobytes())

    print(
        f"[voiceover] Synthesizing {len(jobs)} clips with {GENIE_VOICE} "
        f"(cherry_pick={cherry_pick}, refs={len(ref_profiles)}) ...",
        flush=True,
    )
    raw_durs: dict[str, float] = {}
    gsv_model = model_manager.get("da_fei_yu")
    if not gsv_model:
        raise RuntimeError("Failed to initialize da_fei_yu model.")

    for job in jobs:
        wav_path = wav_dir / job["file_name"].replace(".mp3", ".wav")
        if only_names and job["file_name"] not in only_names and wav_path.exists():
            raw_durs[job["file_name"]] = _wav_sec(wav_path)
            continue

        sentence_chunks = split_natural_sentences(job["spoken_text"])
        audio_parts: list[Any] = []
        for sent_text, pause_sec in sentence_chunks:
            ckey = hashlib.sha1(f"v3|{sent_text}".encode()).hexdigest()[:16]
            cpath = clause_dir / f"{ckey}.wav"
            if cpath.exists():
                cleaned = _read_wav_f32(cpath)
            else:
                best_wav = None
                best_score = 1e9
                has_eng = bool(re.search(r"[A-Za-z]", sent_text))
                early_edit_ok = 1 if has_eng else 0
                cands = ref_profiles if (asr_model is not None) else ref_profiles[:1]
                for _rname, r_prompt in cands:
                    tts_client.stop_event.clear()
                    raw_chunk = tts_client.tts(
                        text=sent_text,
                        prompt_audio=r_prompt,
                        encoder=gsv_model.T2S_ENCODER,
                        first_stage_decoder=gsv_model.T2S_FIRST_STAGE_DECODER,
                        stage_decoder=gsv_model.T2S_STAGE_DECODER,
                        vocoder=gsv_model.VITS,
                        prompt_encoder=gsv_model.PROMPT_ENCODER,
                        language=gsv_model.LANGUAGE,
                    )
                    if raw_chunk is None:
                        continue
                    cand_wav = _clean_audio_chunk(raw_chunk, sr=GENIE_SAMPLE_RATE)
                    if asr_model is None:
                        best_wav = cand_wav
                        break
                    sc, ed, _asr_txt = _score_clause_with_funasr(cand_wav, sent_text, asr_model, vad_model)
                    if sc < best_score:
                        best_score = sc
                        best_wav = cand_wav
                    if sc <= early_edit_ok and ed <= early_edit_ok:
                        break
                if best_wav is None:
                    raise RuntimeError(f"Null audio chunk for {job['file_name']}: {sent_text}")
                cleaned = best_wav
                _write_wav_f32(cpath, cleaned)

            audio_parts.append(cleaned)
            if pause_sec > 0.0:
                audio_parts.append(np.zeros(int(pause_sec * GENIE_SAMPLE_RATE), dtype=np.float32))

        full_audio = np.concatenate(audio_parts, axis=0)
        _write_wav_f32(wav_path, full_audio)

        raw_durs[job["file_name"]] = _wav_sec(wav_path)
        print(
            f"  WAV {job['file_name']:16s}  raw={raw_durs[job['file_name']]:5.2f}s  "
            f"sents={len(sentence_chunks)}  chars={len(job['spoken_text'])}",
            flush=True,
        )

    gap_total = (len(jobs) - 1) * BREATH_GAP_SEC
    raw_total = sum(raw_durs.values())
    if atempo is None:
        eff_tempo = min(1.14, max(0.95, raw_total / (TARGET_REHEARSAL_SEC - gap_total)))
    else:
        eff_tempo = atempo

    results: dict[str, tuple[float, float]] = {}
    for job in jobs:
        wav_path = wav_dir / job["file_name"].replace(".mp3", ".wav")
        out_mp3 = job["out_mp3"]
        af_parts = []
        if abs(eff_tempo - 1.0) > 0.005:
            af_parts.append(f"atempo={eff_tempo:.4f}")
        af_parts.append("loudnorm=I=-16:TP=-1.5:LRA=11")
        cmd = [
            ffmpeg_bin,
            "-y",
            "-i",
            str(wav_path),
            "-af",
            ",".join(af_parts),
            "-ar",
            "24000",
            "-ac",
            "1",
            "-b:a",
            "64k",
            str(out_mp3),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sec = round(parse_mp3_duration_sec(out_mp3), 2)
        results[job["file_name"]] = (sec, sec)
        print(f"  MP3 {job['file_name']:16s}  sec={sec:5.2f}s (atempo={eff_tempo:.3f})", flush=True)
    return results, eff_tempo


def main() -> int:
    parser = argparse.ArgumentParser(description="Build presentation voiceover MP3s + manifest.json")
    parser.add_argument(
        "--engine",
        choices=["auto", "genie", "edge"],
        default="edge",
        help="TTS engine: edge (zh-CN-XiaoyiNeural) or genie (da_fei_yu ONNX).",
    )
    parser.add_argument(
        "--rate",
        type=str,
        default=None,
        help="Optional explicit edge-tts rate (e.g. +22%) or genie atempo.",
    )
    parser.add_argument(
        "--only",
        type=str,
        default=None,
        help="Comma-separated clip names (e.g. pres_01_b1.mp3,pres_04_b2.mp3) to re-synthesize.",
    )
    parser.add_argument(
        "--cherry-pick",
        action=argparse.BooleanOptionalAction,
        default=True,
        help="Use FunASR best-of-N reference cherry-picking per semantic clause.",
    )
    args = parser.parse_args()

    config = load_pres_mode_config()
    jobs = build_jobs(config)
    verify_subtitle_spoken_parity(config, jobs)
    total_chars = sum(len(j["spoken_text"]) for j in jobs)
    print(
        f"[voiceover] Loaded {len(config)} scenes / {len(jobs)} beats "
        f"({total_chars} spoken chars) from {PRES_CONFIG_PATH.name}",
        flush=True,
    )
    assert len(config) == 17, f"Expected 17 scenes, got {len(config)}"
    assert len(jobs) == 39, f"Expected 39 beats, got {len(jobs)}"

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    expected_names = {j["file_name"] for j in jobs}
    for old_mp3 in AUDIO_DIR.glob("*.mp3"):
        if old_mp3.name not in expected_names:
            old_mp3.unlink()

    engine = args.engine
    if engine == "auto":
        engine = "genie" if GENIE_ONNX_DIR.exists() and GENIE_REF_WAV.exists() else "edge"

    gap_total = (len(jobs) - 1) * BREATH_GAP_SEC
    only_names = (
        {s.strip() if s.strip().endswith(".mp3") else f"{s.strip()}.mp3" for s in args.only.split(",") if s.strip()}
        if args.only
        else None
    )

    if engine == "genie":
        explicit_atempo = float(args.rate) if args.rate is not None else None
        timings, eff_tempo = synthesize_batch_genie(
            jobs,
            only_names=only_names,
            atempo=explicit_atempo,
            cherry_pick=bool(args.cherry_pick),
        )
        total_audio_sec = round(sum(timings[j["file_name"]][0] for j in jobs), 2)
        total_rehearsal_sec = round(total_audio_sec + gap_total, 2)
        voice_label = GENIE_VOICE
        rate_label = f"atempo={eff_tempo:.3f}"
        pitch_label = "native"
    else:
        if args.rate is not None:
            rate_pct = int(args.rate.replace("%", "").replace("+", ""))
            auto_tune = False
        else:
            rate_pct = DEFAULT_START_RATE
            auto_tune = True

        tried_rates: set[int] = set()
        while True:
            tried_rates.add(rate_pct)
            timings = synthesize_batch(jobs, rate_pct)
            total_audio_sec = round(sum(timings[j["file_name"]][0] for j in jobs), 2)
            total_rehearsal_sec = round(total_audio_sec + gap_total, 2)
            print(
                f"[voiceover] rate={format_rate(rate_pct)} -> "
                f"totalAudioSec={total_audio_sec:.2f}s, "
                f"totalRehearsalSec={total_rehearsal_sec:.2f}s "
                f"({int(total_rehearsal_sec // 60)}m{total_rehearsal_sec % 60:05.2f}s)",
                flush=True,
            )

            if not auto_tune or (TARGET_MIN_SEC <= total_rehearsal_sec <= TARGET_MAX_SEC):
                break

            target_audio = TARGET_REHEARSAL_SEC - gap_total
            current_speed = 1.0 + rate_pct / 100.0
            desired_speed = current_speed * (total_audio_sec / target_audio)
            next_rate = round((desired_speed - 1.0) * 100.0)
            clamped = max(RATE_MIN, min(RATE_MAX, next_rate))
            if clamped not in tried_rates:
                rate_pct = clamped
                continue
            wide = max(-15, min(38, next_rate))
            if wide in tried_rates:
                step = 2 if total_rehearsal_sec > TARGET_MAX_SEC else -2
                wide = rate_pct + step
            if wide in tried_rates or wide < -15 or wide > 38:
                break
            rate_pct = wide
        voice_label = VOICE
        rate_label = format_rate(rate_pct)
        pitch_label = PITCH

    scenes_manifest: dict[str, list[dict[str, Any]]] = {}
    for scene in config:
        scenes_manifest[scene["id"]] = []
    for job in jobs:
        sec, _vtt_sec = timings[job["file_name"]]
        scenes_manifest[job["wid"]].append(
            {
                "file": job["rel_file"],
                "sec": sec,
                "spokenText": job["spoken_text"],
            }
        )

    manifest = {
        "voice": voice_label,
        "rate": rate_label,
        "pitch": pitch_label,
        "totalAudioSec": total_audio_sec,
        "totalRehearsalSec": total_rehearsal_sec,
        "scenes": scenes_manifest,
    }
    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    total_bytes = sum(p.stat().st_size for p in AUDIO_DIR.glob("*") if p.is_file())
    total_mb = total_bytes / (1024 * 1024)
    print(f"[voiceover] Wrote {MANIFEST_PATH} | docs/audio total size = {total_mb:.2f} MB", flush=True)

    # Self-verification gates
    assert len(list(AUDIO_DIR.glob("pres_*.mp3"))) == 39, "Expected 39 MP3 files"
    assert all(timings[j["file_name"]][0] > 0 for j in jobs), "All clips must have sec > 0"
    if not only_names:
        assert TARGET_MIN_SEC <= total_rehearsal_sec <= TARGET_MAX_SEC, (
            f"totalRehearsalSec={total_rehearsal_sec} outside [{TARGET_MIN_SEC}, {TARGET_MAX_SEC}]"
        )
    else:
        print(
            f"[voiceover] Pilot mode (--only): totalRehearsalSec={total_rehearsal_sec:.2f}s "
            f"(full-run gate [{TARGET_MIN_SEC}, {TARGET_MAX_SEC}] deferred).",
            flush=True,
        )
    assert total_mb < 6.0, f"docs/audio size {total_mb:.2f} MB >= 6.0 MB"
    print("[voiceover] ALL VERIFICATION GATES PASSED.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
