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
GENIE_REF_WAV = TTS_CACHE_DIR / "da-fei-yu-gpt-sovits" / "ref" / "dafeiyu_ref.wav"
GENIE_REF_TEXT = "什么嘛，这么简单的事情，你居然专门跑来问我。"

VOICE = "zh-CN-XiaoyiNeural"
GENIE_VOICE = "da_fei_yu (蓝色大肥鱼 · GPT-SoVITS v2 ONNX)"
PITCH = "+4Hz"
DEFAULT_START_RATE = 22  # +22% natural brisk classroom pace
BREATH_GAP_SEC = 0.35
TARGET_MIN_SEC = 420.0
TARGET_MAX_SEC = 475.0
RATE_MIN = 12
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
        "二零二三至二零二六年间四项政策相继落地：I F R S 九的 F V O C I 分类将分红计入利润表，"
        "央行推出首期五千亿元互换便利且中标费率从二十个基点降至十个基点、综合融资成本压低到百分之二以下，"
        "六部门引导国有险企每年将新增保费百分之三十投向 A 股，财政部也注资七百亿元。"
        "因为高股息股票股息率普遍在百分之五至百分之六之间，比融资成本高出百分之三以上，"
        "所以机构具有强烈动机配置高股息资产来开展有风险的套息交易。"
    ),
    ("w-sec00-insurer-story-hook", 1): (
        "基于此，本研究以一亿元上证红利 E T F 五一零八八零模拟锁仓底仓。"
        "它自二零零七年上市以来全收益达二点九六倍，二零一八至二零二六年主回测期为一点五六倍，"
        "但二零一八年回撤负百分之二十三点六三。"
        "因国内无红利衍生品，我们用 I H 期货空头与五一零零五零认沽跨品种对冲；"
        "但五一零八八零传统红利占百分之八十七点九、五一零零五零科技消费占百分之四十一点一，"
        "仅十三只成分股重合，因此基差风险突出。"
    ),
    # Scene 02: w-crash-rescue-waterfall (1 beat)
    ("w-crash-rescue-waterfall", 0): (
        "具体来说，单期组合损益记为 W 一等于 h 一加上西格玛一乘以 x t，"
        "其中 h 一是底仓现货收益，西格玛一是衍生品收益向量，"
        "仓位 x t 严格限定为期货纯空头与认沽纯多头，并在到期前五日即 T 减五展期。"
        "当市场极端暴跌时，股指期货与认沽期权同步提供线性与凸性保护。"
    ),
    # Scene 03: w-chronos-nn (1 beat)
    ("w-chronos-nn", 0): (
        "为了提前感知尾部风险，预测层联合预测双标的未来五日对数波动率，"
        "将二百五十二日历史切块并融合十一维协变量。"
        "外层靠滚动历史切片与隔离带杜绝未来泄漏，内部用时间与跨变量自注意力捕捉危机；"
        "微调时冻结主干、仅训练低秩 LoRA，随后输出条件分位数取第五步中位数，并经截断护栏限幅。"
    ),
    # Scene 04: w-fhs-pipeline-6scen (2 beats)
    ("w-fhs-pipeline-6scen", 0): (
        "获得波动率标尺后，情景模块采用滤波历史模拟，从五百日标准化残差池同日抽取两品种收益率残差与隐含波动率冲击，"
        "并按预测波动率缩放，生成三百条联合情景。"
        "因为三项冲击同日成对抽取，所以完整保留了尾部相关性、和基差联动与波动冲击特征。"
    ),
    ("w-fhs-pipeline-6scen", 1): (
        "为了支撑两期决策，系统通过随机置换派 s 打乱样本并衔接第二期冲击，"
        "生成三百条十日联合路径，动画仅抽取六条路径示意。"
        "在此基础上，我们分别用持有成本模型与布莱克 斯科尔斯公式对期货和认沽期权定价，生成收益矩阵。"
    ),
    # Scene 05: w-cvar-laser (1 beat)
    ("w-cvar-laser", 0): (
        "进入优化层后，我们用百分之九十五 C V A R 度量最坏百分之五情景的尾部期望亏损。"
        "虽然它本身是分段线性凸函数，但直接求均值需反复排序，因此我们采用洛克菲勒 乌里亚谢夫线性化，"
        "引入阈值艾塔和非负松弛变量 z s，等价化为纯线性目标与线性不等式，从而无需排序即可求解。"
    ),
    # Scene 06: w-sec32-00-decision-horizon (1 beat)
    ("w-sec32-00-decision-horizon", 0): (
        "围绕一亿元底仓，系统每日收盘联合求解两段五日规划期的对冲仓位 x t 与 x t 加一，"
        "最小化五日与十日风险的加权目标。"
        "按滚动时域原则，当日只执行当期最优解 x t 星，次期方案仅作前瞻参考并丢弃，次日顺延一天重算。"
    ),
    # Scene 07: w-constraint-sculptor (1 beat)
    ("w-constraint-sculptor", 0): (
        "实际交易还需满足严格风控约束。首先，纯防守要求将仓位限定在第二象限；"
        "其次，百分之三十保证金上限在危机期权利金攀升时会动态切出凸五边形可行域。"
        "同时，系统以展期后的有效前仓为基准，通过非负变量 u t 正和 u t 负将 L 一换手成本转化为线性目标项与线性等式。"
    ),
    # Scene 08: w-two-stage-receding-horizon (1 beat)
    ("w-two-stage-receding-horizon", 0): (
        "采用两期滚动框架，是因为合约到期前五日必须强制换月，单期模型容易剧烈震荡；"
        "而两期模型借助跨期耦合与次期影子仓位 x t 加一星提供前瞻阻尼，使轨迹大幅平滑。"
        "八点二年回测中，两期前瞻叠加滞回带将换手从二十七点一一倍降至十四点二五倍，下降百分之四十七，"
        "年化成本从百分之零点四八降至百分之零点二八，下降百分之四十二。"
    ),
    # Scene 09: w-sec33-02-transport-plan (1 beat)
    ("w-sec33-02-transport-plan", 0): (
        "但是，名义 C V A R 零点九五只依赖最坏十五个尾部样本，抽样噪声很容易诱发无效调仓。"
        "为了解决这一问题，我们引入分布鲁棒优化，D R O，构建极小极大防御框架，"
        "并在衍生品收益平面上用一阶瓦瑟斯坦距离衡量最小搬运代价。"
    ),
    # Scene 10: w-sec33-03-ball-tail-20x (2 beats)
    ("w-sec33-03-ball-tail-20x", 0): (
        "在此基础上，我们以经验分布 P 帽为球心构造瓦瑟斯坦模糊球，相当于给三百条等权情景分配固定搬运预算。"
        "因为 C V A R 零点九五只关注最坏百分之五情景，所以对抗者把预算全压向这十五个尾部样本时，单点偏移会放大二十倍。"
    ),
    ("w-sec33-03-ball-tail-20x", 1): (
        "那么，如果对抗者把预算进一步集中到单个样本，尾部风险会无限膨胀吗？答案是不会。"
        "因为其余尾部样本会耗尽预算而无法移动，而 C V A R 零点九五取最坏十五个样本的平均，"
        "所以平均偏移仍严格封顶于有效鲁棒半径柔，等于零点零五。"
    ),
    # Scene 11: w-sec33-05-duality-collapse (2 beats)
    ("w-sec33-05-duality-collapse", 0): (
        "虽然模糊球包含无穷多个分布而无法枚举，但如果将扰动德尔塔定义为收益缩减，对应衍生品收益偏移负德尔塔，"
        "由柯西 施瓦茨不等式可知，只有最坏扰动德尔塔星与持仓 x k 同向时额外亏损最大；"
        "且沿该方向构造的最坏分布 Q 星所给下界，与理论乘积上界完全重合。"
    ),
    ("w-sec33-05-duality-collapse", 1): (
        "上下界无间隙重合，这就直观印证了埃斯法哈尼 库恩精确强对偶定理。"
        "也就是说，内层关于分布 Q 的无穷维上确界被彻底消去，"
        "单期分布鲁棒对冲无近似地等价转化为单层凸优化：名义 C V A R 加上鲁棒半径柔乘以 x k 的二范数。"
    ),
    # Scene 12: w-sec33-05b-two-period-dro (1 beat)
    ("w-sec33-05b-two-period-dro", 0): (
        "推广到两期时，如果保留四维联合范数，那么只要次期仓位 x t 加一非零，"
        "它对当期 x t 在零点处就退化为光滑曲面且偏导为零，从而摧毁锁零门控、引发噪声漂移。"
        "因此，我们用三角不等式拆解两期范数，将次期权重保守上调至零点八零，"
        "在当期零仓位处保留 V 字形尖点，守住门控效应。"
    ),
    # Scene 13: w-sec33-07-kkt-disk-gate (1 beat)
    ("w-sec33-07-kkt-disk-gate", 0): (
        "在二维空间中，记名义风险对当期仓位的梯度为 g，鲁棒项在原点的次微分正好是鲁棒半径柔等于零点零五的实心圆盘。"
        "根据 K K T 条件，平静期只要梯度 g 的二范数落在盘内，仓位就严格锁定为零；"
        "只有危机推高梯度突破边界时模型才沿负梯度建仓，且交易摩擦会进一步增厚门槛。"
    ),
    # Scene 14: w-sec33-09-socp-pipeline (2 beats)
    ("w-sec33-09-socp-pipeline", 0): (
        "完成强对偶转化后，我们把问题标准化以便高速求解。"
        "具体来说，我们对三百条联合情景的五日与十日风险，合计六百项尾损，作洛克菲勒 乌里亚谢夫线性化以消除排序，"
        "并用非负买卖变量拆分调仓绝对值，将主体全部转化为线性结构。"
    ),
    ("w-sec33-09-socp-pipeline", 1): (
        "在此基础上，我们为两期欧氏范数引入 epigraph 变量 t 一和 t 二，"
        "并附加两个三维二阶锥约束，使目标函数化为纯线性。"
        "至此，两期分布鲁棒对冲就被严格封装为包含六百一十六个变量与六百零八条主约束的标准二阶锥规划，S O C P。"
    ),
    # Scene 15: w-socp-616-blueprint (1 beat)
    ("w-socp-616-blueprint", 0): (
        "装配完成的主约束蓝图高度稀疏，六百零八行、六百一十六列结构中零元素超百分之九十九，绝大部分行是独立情景松弛块。"
        "因此，内点法利用舒尔补消去六百个松弛变量，将牛顿系统压缩为围绕十六个核心主变量的极小稠密核，"
        "从而在毫秒级，约十余毫秒内，求得原始最优解并送入滞回带。"
    ),
    # Scene 16: w-kkt-hysteresis (1 beat)
    ("w-kkt-hysteresis", 0): (
        "为了抑制震荡市的频繁换手，执行端叠加了一层非对称四阈值施密特触发器滞回带，"
        "实现谨慎开仓、快速加仓、宽死区抗震减仓与彻底清仓。"
        "也就是说，当危机中途出现短暂反抽时，只要建议仓位未跌破清仓线且减仓幅度没有越过宽死区，系统就保持原有防守仓位不变，避免过早撤防。"
    ),
    # Scene 17: w-pres-ch5-results-mosaic (3 beats — synced to #1497/#1498)
    ("w-pres-ch5-results-mosaic", 0): (
        "为验证稳健性，预测层较单变量基线将 Q like 显著降低百分之八点八，p 值等于零点零三九，样本外降至零点七四三。"
        "同时，七十组组合对称交叉验证得出 P B O 等于零点三五七一，八十一项试验得出 D S R 等于零点六九五九，稳居正负百分之二十参数高原；"
        "溢价压测下优化器自动减配认沽，双倍费率下主策略仍守住零点五九六夏普。"
    ),
    ("w-pres-ch5-results-mosaic", 1): (
        "汇总总成绩单，完整策略在八点二年将一亿元增值至一点九四亿元，跑赢一点五六亿元基准，年化正百分之八点七三，全样本夏普零点六一四，样本外零点八八七，且九年中有八年跑赢或持平。"
        "左下方直方图印证了随机规划基本不等式 W S，小于等于，R P，小于等于，E E V 与一千九百九十五日零违约，在二零二零年危机期兑现正百分之零点六三随机解价值；"
        "右下方 D R O 有效前沿显示，鲁棒半径柔等于零点零五位于最佳拐点，而完整策略进一步实现帕累托支配。"
    ),
    ("w-pres-ch5-results-mosaic", 2): (
        "最后看八点二年全历史 K 线总览，系统在二零一八熊市、二零二零疫情冲击和二零二四年九月样本外政策脉冲中精准启动期货与期权对冲，"
        "将疫情回撤由负百分之十七点一三压至负百分之九点三八，"
        "并在该次脉冲中贡献正百分之二点七零阶段超额收益，走出稳健净值曲线。"
    ),
}

FORBIDDEN_SPOKEN_CHARS = set("\\${}^_<>≤≥±×#–—/%")
ALLOWED_MULTI_CHAR_TOKENS = {"Chronos", "LoRA", "VaR", "like", "epigraph"}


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
    text = text.replace(r"\rho", "柔").replace(r"\eta", "艾塔").replace(r"\beta", "贝塔")
    text = text.replace(r"\delta^*", "德尔塔星").replace(r"\Sigma", "西格玛").replace(r"\pi", "派")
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
                "--pitch",
                PITCH,
                "--rate",
                rate_str,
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


def _init_genie_engine():
    import genie_tts as g
    import genie_tts.Core.Inference as inf
    import genie_tts.GetPhonesAndBert as gp
    import numpy as np
    from genie_tts.G2P.Chinese.ChineseG2P import chinese_to_phones
    from genie_tts.G2P.English.EnglishG2P import english_to_phones
    from genie_tts.ModelManager import model_manager
    from genie_tts.Utils.Constants import BERT_FEATURE_DIM

    orig_g2p = gp.get_phones_and_bert
    letter_override = {"a": "ay", "v": "vee", "x": "ex"}

    def mixed_g2p(text: str, language: str = "chinese"):
        if language.lower() != "chinese":
            return orig_g2p(text, language)
        parts = re.split(r"([A-Za-z][A-Za-z0-9\-]*)", text)
        all_phones: list[int] = []
        all_bert: list[Any] = []
        for part in parts:
            if not part:
                continue
            if re.fullmatch(r"[A-Za-z][A-Za-z0-9\-]*", part):
                norm_tok = letter_override.get(part.lower(), part)
                ph = english_to_phones(norm_tok)
                if ph:
                    all_phones.extend(ph)
                    all_bert.append(np.zeros((len(ph), BERT_FEATURE_DIM), dtype=np.float32))
            else:
                text_clean, _, ph, word2ph = chinese_to_phones(part)
                if ph:
                    if model_manager.load_roberta_model():
                        enc = model_manager.roberta_tokenizer.encode(text_clean)
                        out = model_manager.roberta_model.run(
                            None,
                            {
                                "input_ids": np.array([enc.ids], dtype=np.int64),
                                "attention_mask": np.array([enc.attention_mask], dtype=np.int64),
                                "repeats": np.array(word2ph, dtype=np.int64),
                            },
                        )
                        tb = out[0].astype(np.float32)
                    else:
                        tb = np.zeros((len(ph), BERT_FEATURE_DIM), dtype=np.float32)
                    all_phones.extend(ph)
                    all_bert.append(tb)
        return np.array([all_phones], dtype=np.int64), np.concatenate(all_bert, axis=0)

    gp.get_phones_and_bert = mixed_g2p
    inf.get_phones_and_bert = mixed_g2p
    g.load_character("da_fei_yu", str(GENIE_ONNX_DIR), language="zh")
    g.set_reference_audio("da_fei_yu", str(GENIE_REF_WAV), GENIE_REF_TEXT, language="zh")
    return g


def synthesize_batch_genie(
    jobs: list[dict[str, Any]],
    only_names: set[str] | None = None,
    atempo: float | None = None,
) -> tuple[dict[str, tuple[float, float]], float]:
    import imageio_ffmpeg as ff

    g = _init_genie_engine()
    ffmpeg_bin = ff.get_ffmpeg_exe()
    wav_dir = TTS_CACHE_DIR / "genie_wavs"
    wav_dir.mkdir(parents=True, exist_ok=True)

    import wave

    def _wav_sec(p: Path) -> float:
        with wave.open(str(p), "rb") as w:
            return w.getnframes() / float(w.getframerate())

    print(
        f"[voiceover] Synthesizing {len(jobs)} clips with {GENIE_VOICE} ...",
        flush=True,
    )
    raw_durs: dict[str, float] = {}
    for job in jobs:
        wav_path = wav_dir / job["file_name"].replace(".mp3", ".wav")
        if only_names and job["file_name"] not in only_names and wav_path.exists():
            raw_durs[job["file_name"]] = _wav_sec(wav_path)
            continue
        g.tts(
            "da_fei_yu",
            job["spoken_text"],
            play=False,
            split_sentence=True,
            save_path=str(wav_path),
        )
        raw_durs[job["file_name"]] = _wav_sec(wav_path)
        print(
            f"  WAV {job['file_name']:16s}  raw={raw_durs[job['file_name']]:5.2f}s  "
            f"chars={len(job['spoken_text'])}",
            flush=True,
        )

    gap_total = (len(jobs) - 1) * BREATH_GAP_SEC
    raw_total = sum(raw_durs.values())
    if atempo is None:
        if raw_total + gap_total > TARGET_MAX_SEC:
            # Gentle pitch-preserving speedup so totalRehearsalSec lands near 456s <= 475s
            eff_tempo = min(1.26, max(1.0, raw_total / (456.0 - gap_total)))
        elif raw_total + gap_total < TARGET_MIN_SEC:
            eff_tempo = max(0.92, raw_total / (445.0 - gap_total))
        else:
            eff_tempo = 1.0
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
        default="auto",
        help="TTS engine: genie (da_fei_yu ONNX) or edge (zh-CN-XiaoyiNeural).",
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
    args = parser.parse_args()

    config = load_pres_mode_config()
    jobs = build_jobs(config)
    total_chars = sum(len(j["spoken_text"]) for j in jobs)
    print(
        f"[voiceover] Loaded {len(config)} scenes / {len(jobs)} beats "
        f"({total_chars} spoken chars) from {PRES_CONFIG_PATH.name}",
        flush=True,
    )
    assert len(config) == 17, f"Expected 17 scenes, got {len(config)}"
    assert len(jobs) == 24, f"Expected 24 beats, got {len(jobs)}"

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
        timings, eff_tempo = synthesize_batch_genie(jobs, only_names=only_names)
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

            target_audio = 452.0 - gap_total
            current_speed = 1.0 + rate_pct / 100.0
            desired_speed = current_speed * (total_audio_sec / target_audio)
            next_rate = round((desired_speed - 1.0) * 100.0)
            clamped = max(RATE_MIN, min(RATE_MAX, next_rate))
            if clamped not in tried_rates:
                rate_pct = clamped
                continue
            wide = max(8, min(32, next_rate))
            if wide in tried_rates:
                step = 2 if total_rehearsal_sec > TARGET_MAX_SEC else -2
                wide = rate_pct + step
            if wide in tried_rates or wide < 0 or wide > 36:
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
    assert len(list(AUDIO_DIR.glob("pres_*.mp3"))) == 24, "Expected 24 MP3 files"
    assert all(timings[j["file_name"]][0] > 0 for j in jobs), "All clips must have sec > 0"
    assert TARGET_MIN_SEC <= total_rehearsal_sec <= TARGET_MAX_SEC, (
        f"totalRehearsalSec={total_rehearsal_sec} outside [{TARGET_MIN_SEC}, {TARGET_MAX_SEC}]"
    )
    assert total_mb < 6.0, f"docs/audio size {total_mb:.2f} MB >= 6.0 MB"
    print("[voiceover] ALL VERIFICATION GATES PASSED.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
