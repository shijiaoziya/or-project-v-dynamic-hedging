#!/usr/bin/env python3
"""
Build the 100% Pure-Animation Offline Portable Single-File HTML Study Guide:
  docs/study_guide.md
  + scripts/html_atlas/{real_data_bundle.json, prepare_katex_offline.py, math_canvas.js, pres_mode_config.js, scenes/*.js}
  -> docs/study_guide.html

Features:
- Dual-Mode: 8-Minute Presentation Mode (<= 25 curated scenes, compact zero-scroll HUD) + Full 62-Scene Learning Mode
- ZERO static <img> tags & ZERO legacy dead widget bundles (pure HiDPI Scene Studio Canvas animations)
- Lazy Canvas Mounting (window.ensureSceneMounted + IntersectionObserver + content-visibility: auto)
- ZERO external URLs (100% pre-rendered KaTeX + Base64 .woff2 fonts)
- Floating Objective Evolution (O1-O7) + 12-Constraint Progressive Unlock HUD (#constraint-hud)
"""

from __future__ import annotations

import hashlib
import html
import json
import re
import sys
from pathlib import Path

import mistune
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
DOCS_DIR = ROOT / "docs"
MD_PATH = DOCS_DIR / "study_guide.md"
OUT_PATH = DOCS_DIR / "study_guide.html"
ATLAS_DIR = ROOT / "scripts" / "html_atlas"
BUNDLE_PATH = ATLAS_DIR / "real_data_bundle.json"
KATEX_JS_PATH = ATLAS_DIR / "katex_cache" / "katex.min.js"
MATH_CANVAS_PATH = ATLAS_DIR / "math_canvas.js"
PRES_MODE_CONFIG_PATH = ATLAS_DIR / "pres_mode_config.js"
AUDIO_MANIFEST_PATH = DOCS_DIR / "audio" / "manifest.json"
SCENES_DIR = ATLAS_DIR / "scenes"

if str(ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(ROOT / "scripts"))

from html_atlas.prepare_katex_offline import (
    build_inlined_katex_css,
    prerender_formulas,
)

CONSTRAINTS_SPEC: list[tuple[str, str, str]] = [
    ("C1", "期货纯空头边界", r"-1 \le x_{\text{fut}} \le 0"),
    ("C2", "期权纯多头边界", r"0 \le x_{\text{put}} \le 1"),
    ("C4", "T-5 展期归零", r"x_{t-1}^{\text{eff}} = (1 - r_j)x_{t-1}"),
    ("C5", "第 1 期组合收益", r"w_{1,s} = h_{1,t}^{(s)} + \Sigma_{1,t,s} x_1"),
    ("C6", "10 日累计收益", r"w_{10,s} = w_{1,s} + h_{2,t}^{(s)} + \Sigma_{2,t,s} x_2"),
    ("C7", "95% CVaR 线性松弛", r"z_s \ge -w_s - \eta,\; z_s \ge 0"),
    ("C3", "30% 保证金上限", r"0.12|x_{\text{fut}}| + \frac{P}{S}x_{\text{put}} \le 0.30"),
    ("C8", "L1 换手线性拆分", r"x_1 = x_{t-1}^{\text{eff}} + u_1^+ - u_1^-"),
    ("C10", "T-5 跨期展期耦合", r"x_2 = x_1^{\text{after-roll}} + u_2^+ - u_2^-"),
    ("C9", "期货绝对值拆分", r"x_{\text{fut}} = x_{\text{fp}} - x_{\text{fn}}"),
    ("C11", "Wasserstein-1 SOCP", r"\|x_k\|_2 \le t_k"),
    ("C12", "非对称滞回死区", r"15\% / +3\% / -20\% / 3\%"),
]

OBJECTIVE_STAGES_SPEC: list[tuple[str, str, str, str]] = [
    ("O1", "单期组合损益", r"W_1 = h_1 + \Sigma_1 x_t", "基础损益"),
    ("O2", "RU 线性化尾部风险", r"\min\; \eta + \tfrac{1}{15}\sum_{s=1}^{300} z_s", "+免排序"),
    ("O3", "两期 10 日加权", r"0.25\,\text{CVaR}_{5\text{d}} + 0.75\,\text{CVaR}_{10\text{d}}", "+两期前瞻"),
    ("O4", "交易与展期摩擦", r"+\,\alpha c_t^\top(u_t^\pm + 0.80\,u_{t+1}^\pm) + \text{roll}", "+三重摩擦"),
    ("O5", "极小极大分布鲁棒", r"\min_x \sup_{Q \in \mathcal{B}_{\tilde{\rho}}(\hat{P})}[\text{CVaR}^Q] + \text{摩擦}", "+对抗分布球"),
    ("O6", "强对偶范数惩罚", r"+\,\rho(\|x_t\|_2 + 0.80\,\|x_{t+1}\|_2)", "+尖点门控"),
    ("O7", "epigraph 纯线性目标", r"\min\; c^\top y \;\;(\rho t_1 + 0.80\rho t_2)", "标准 SOCP"),
]

SCENE_TITLES: dict[str, str] = {
    "w-sec00-insurer-story-hook": "政策背景与机构长期锁仓：跨品种对冲的现实动因",
    "w-dilemma-seesaw": "一亿元的两难",
    "w-etf-treemap": "两只篮子的成分",
    "w-daily-1500-pipeline": "每日 14:57 尾盘决策与 15:00 盘后结算流水线",
    "w-sec11-01b-ffmc-dividend-tr": "自由流通市值加权与红利再投资全收益净值（TR vs PR）",
    "w-exdiv-tr": "除息日的假暴跌",
    "w-logret-add": "对数收益可相加",
    "w-sec12-01b-futures-mtm-carry": "股指期货逐日盯市（MTM）与基差持有成本拆解",
    "w-short-basis-drift": "做空与基差漂移",
    "w-cont-compound": "连续复利的极限",
    "w-backwardation-bleed": "贴水收敛的失血",
    "w-sec13-01b-put-payoff-moneyness": "认沽期权到期折线、在值状态与权利金时间价值",
    "w-mtm-put-lab": "会弯的保护线",
    "w-bs-iv-solver": "反解隐含波动率",
    "w-put-convexity-lab": "平值期权的凸性峰",
    "w-orderbook-impact": "盘口滑点与冲击",
    "w-t5-rollover-reset": "T-5 换月归零",
    "w-crash-rescue-waterfall": "暴跌中的救援",
    "w-vol-cluster-causal": "波动率会扎堆",
    "w-cov-quadrants": "协方差四象限",
    "w-fat-tail-sim": "厚尾里的黑天鹅",
    "w-ewma-ghost": "均线的幽灵跳变",
    "w-overlap-5x5": "重叠窗口的假相关",
    "w-rv5-close2close": "五日已实现波动率",
    "w-day100-105": "第 5 步才是纯未来",
    "w-median-jensen-clamp": "中位数与截断护栏",
    "w-chronos-nn": "Chronos-2 + LoRA 端到端时序神经网络全景",
    "w-chronos2-step1-input-patch": "Chronos-2 第 1–2 步：13×252 因果输入、arcsinh 压缩与 16 日分块",
    "w-chronos2-step2-token-embed": "Chronos-2 第 2 步：48 维三联块向量、残差词元化与 18 词元装配",
    "w-chronos2-step3-dual-attn": "Chronos-2 第 3 步：12 层双轴编码器（时间 RoPE 与跨变量组注意力）",
    "w-chronos2-step4-lora-pinball": "Chronos-2 第 4 步：48 组 LoRA 低秩旁路与 21 分位弹球损失",
    "w-chronos2-step5-output-handoff": "Chronos-2 第 5–6 步：残差输出头、sinh 逆还原与 Paired FHS 交棒",
    "w-engines-covariates": "多模型预测波动率 vs 真实已实现波动率（RV5）全周期走势对比",
    "w-sec22-02b-three-vol-engines": "三引擎波动率预测对比与 11 维协变量互补机制",
    "w-walkforward-timeline-oos": "9 折滚动微调与 538 日零泄漏样本外",
    "w-sec22-04b-clean-9fold-purge": "9 折滚动时序切分与 Purge/Embargo 双隔离带",
    "w-q9-vs-s300": "9 个分位点不够用",
    "w-t5-norm-wash": "事前标尺防稀释",
    "w-sec23-02b-two-period-perm-stitch": "两期交错重采样与跨期状态连续拼接",
    "w-fhs-pipeline-6scen": "六情景生成管线",
    "w-deep-itm-iv": "深度实值的波动率",
    "w-sec23-04b-log-to-simple-reprice": "对数情景还原、期货盯市与 BS 期权全重定价矩阵",
    "w-bs-repricing-matrix": "情景变成矩阵",
    "w-sec31-01b-ru-20scen-handcalc": "20 情景 Rockafellar–Uryasev 分段斜率与谷底平台手算",
    "w-cvar-laser": "CVaR 线性化：Rockafellar–Uryasev 定理",
    "w-sec32-00-decision-horizon": "4 个核心决策变量与两期 10 日滚动时间轴",
    "w-constraint-sculptor": "30% 保证金预算与二维凸可行域",
    "w-margin-l1-poly": "L1 绝对换手拆分与非负互补性",
    "w-t6-roll-coupling": "T-6 短视的双倍费",
    "w-sec32-05b-three-transmission-chains": "两期前瞻三条传导链：为什么丢弃次期解仍塑造今日决策",
    "w-two-stage-receding-horizon": "两期滚动规划：当期执行与次期影子",
    "w-sec33-01-empirical-cloud": "经验分布 P̂：300 个等权情景与有限样本噪声",
    "w-sec33-01b-tail-noise-churn": "尾部 15 情景有限样本噪声与高换手抖动",
    "w-sec33-02-transport-plan": "Wasserstein-1 距离：3 点运输问题手算 W₁ = 0.0025",
    "w-sec33-02b-six-permutations": "离散最优传输：3 点 6 种排列枚举求最小运输成本",
    "w-sec33-04-cauchy-schwarz": "最坏扰动方向：单点扰动 δ 绕圆一周与 Cauchy–Schwarz 上界",
    "w-sec33-03b-quad-budget-synergy": "二次型扰动分解与总体扰动预算协同边界",
    "w-sec33-03-ball-tail-20x": "分布球与尾部集中：ρ = ρ̃/(1−β) = 20 × 0.0025 = 0.05",
    "w-sec33-04b-two-rulers-plateau": "双尺对比：基础球半径 0.0025 与尾部放大后 0.05 的静默平台",
    "w-sec33-05-duality-collapse": "强对偶：无穷多个分布坍缩为一项 ρ‖x‖₂",
    "w-sec33-05c-duality-sandwich": "强对偶夹逼：无穷维分布球上界与有限维对偶下界重合",
    "w-sec33-05b-two-period-dro": "推广到两期目标：四维斜边、三角拆耦与原点尖点保护",
    "w-sec33-05d-upper-bound-and-kink-loss": "上界替代与原点尖点无损性：三角不等式拆耦验证",
    "w-sec33-06-kink-vs-parabola": "一维对比：平方惩罚必漂移，绝对值尖点保持零仓位（次梯度）",
    "w-sec34-01b-micro-zoom-origin": "原点微观放大：一次范数绝对值尖点与零点驻留",
    "w-sec34-01c-subgrad-fan-test": "一维次微分扇区检验：0 斜率能否落入 [−ρ, +ρ] 区间",
    "w-sec34-02b-unit-circle-race": "二维单位圆效率竞赛：各方向单位风险的尾部收益对比",
    "w-sec33-06b-cvar-grad-g": "CVaR 求导怎么得出 g：最差 15 情景平均斜率与对冲方向 −g",
    "w-sec34-03b-danskin-tie-subdiff": "Danskin 定理与尾部打平情景次微分多值扇区",
    "w-sec34-05b-six-term-accounting": "完整六项两期目标逐项归属与原点简化拆解",
    "w-sec33-07a-lower-bound-vs-true-min": "为何不是用下界替代 min：传递性保持零仓位 vs 危机期下界发散与真碗筑底",
    "w-sec33-07-kkt-disk-gate": "二维零点门控：次微分圆盘与 KKT 条件",
    "w-sec33-07b-crisis-brakes": "危机建仓停在哪里：尾部换人内生刹车与 30% 保证金硬墙",
    "w-sec34-06b-tail-swap-reversal": "危机建仓过程中的最差 15 情景内生置换与斜率反转",
    "w-sec34-07b-minkowski-friction-rim": "线性换手成本与欧氏范数罚项的闵可夫斯基和静摩擦边界",
    "w-sec35-01b-epigraph-slider-press": "epigraph 上镜图滑块下压：将非线性目标转化为线性高度",
    "w-sec33-08-epigraph-cone": "epigraph 改写与三维二阶锥 Q³：从 LP 到 SOCP",
    "w-sec35-02b-interior-point-path": "内点法中心路径：障碍函数引导直达圆锥边界最优解",
    "w-sec33-09-socp-pipeline": "全流程：原始极小极大问题五步化为标准 SOCP",
    "w-sec35-03b-variable-budget-ledger": "两期 616 变量与 608 条主约束规模逐项台账",
    "w-master-socp-objective": "完整两期 DRO-CVaR 目标函数总装配",
    "w-socp-616-blueprint": "608×616 块稀疏 SOCP 矩阵与 Schur 补",
    "w-sec35-05b-full-equation-to-matrix": "完整两期 DRO-CVaR 公式到标准 SOCP 块稀疏矩阵映射",
    "w-sec36-01b-6day-hysteresis-calc": "非对称滞回带连续 6 日调仓逐日算术演练",
    "w-kkt-hysteresis": "不对称滞回执行带与高频换手抑制",
    "w-sec37-02b-two-scen-bl-calc": "双情景 Birge–Louveaux 解析手算：EEV 10%、RP 1.82% 与 WS 0%",
    "w-vss-umbrella": "随机规划价值：WS ≤ RP ≤ EEV",
    "w-sec41-01-mtm-timeline": "每日三步严格时钟：14:57 尾盘决策与 15:00 盘后盯市",
    "w-sec41-02-100m-ledger": "1 亿元账户三日逐日盯市台账：常态日、加仓日与 T-5 展期日",
    "w-sec41-03b-three-layer-cost-waterfall": "通用资金守恒恒等式与三层交易成本瀑布扣减",
    "w-sec41-03-conservation-proof": "资金守恒双轨对账与同合约零跳空检验",
    "w-sec42-01-volatility-drag": "复利拖累二阶推导与回撤修复不对称悬崖",
    "w-sec42-02-hwm-maxdd-walk": "1 亿元三日净值序列上的最高水位线与最大回撤演练",
    "w-sec42-03-annualization-sharpe": "年化尺度原理（252 倍与 √252 倍）与夏普、日度 CVaR 解剖",
    "w-sec51-01b-oos-isolation-window": "2012–2026 数据预热边界、1,995 日主窗口与 538 日严格样本外隔离",
    "w-sec51-regimes-oos": "历史考场：1,995 日四大周期与 538 日严格样本外",
    "w-qlike-cliff": "QLIKE 不对称悬崖",
    "w-sec52-01b-qlike-derivation": "QLIKE 负对数似然推导、全局极小值与 4.3 倍低估悬崖",
    "w-sec52-02c-dm-hac-overlap": "Diebold–Mariano 检验与 5 日重叠窗口 MA(4) HAC 标准误修正",
    "w-pbo-dsr-concepts": "防过拟合统计量定义：多重检验偏差、CSCV-Logit 与折减夏普 (DSR)",
    "w-cscv-pbo-shuffle": "过拟合概率检验",
    "w-sec52-02b-cscv-4block-walk": "CSCV-PBO 微型 4 块 6 种切分全枚举过拟合演练",
    "w-sec52-03b-dsr-multiple-testing": "多重检验偏差、高阶矩方差与 DSR 折减夏普门限",
    "w-backtest-replay": "八年全周期回放",
    "w-second-half-gating": "后半期逐次拦截解剖",
    "w-ablation-vss-regimes": "消融阶梯与四周期",
    "w-sec53-01b-ablation-step-ledger": "六级渐进式消融实验瀑布拆账：收益、回撤与换手贡献",
    "w-sec53-04b-ih-if-collinearity": "IH 与 IF 贴水对比及混合期指池 58.9 倍共线性对倒解析",
    "w-two-asset-synergy-ih-if": "双工具分工与 IH 胜过 IF 的实证",
    "w-dro-efficient-frontier": "DRO 有效前沿与帕累托支配",
    "w-plateau-capacity": "参数高原与容量",
    "w-vrp-cost-stress": "VRP 溢价自适应替代与双倍成本压测",
    "w-sec54-five-stage-finale": "研究总结：五阶段框架与核心实证成绩单",
    "w-pres-ch5-results-mosaic": "第五章实证全景四象限汇总",
}


def safe_inline_script(text: str) -> str:
    """Prevent premature </script> termination inside inline <script> blocks."""
    return text.replace("</script>", "<\\/script>").replace("</SCRIPT>", "<\\/SCRIPT>")


def load_pres_scene_ids() -> list[str]:
    """Parse ordered presentation scene IDs from pres_mode_config.js (single source of truth)."""
    if not PRES_MODE_CONFIG_PATH.exists():
        return []
    text = PRES_MODE_CONFIG_PATH.read_text(encoding="utf-8")
    raw_ids = re.findall(r"""\bid\s*:\s*['"]([^'"]+)['"]""", text)
    return list(dict.fromkeys(raw_ids))


def rewrite_prose_figure_refs(text: str) -> str:
    """Rewrite static figure references in prose for pure-animation HTML."""
    fig_num = r"\d+[a-z]?"
    fig_range = rf"{fig_num}(?:\s*[–\-~,、与和]\s*(?:图\s*)?{fig_num})*"
    text = re.sub(rf"综上(?:可见)?\s*[（(]\s*见图\s*{fig_range}\s*[）)]", "综上可见", text)
    text = re.sub(rf"下面(?:结合|对照|我们用)图\s*{fig_num}[^。：\n]*[。：]", "", text)
    text = re.sub(rf"[（(]\s*[^（）()\n]*?见图\s*{fig_range}\s*[）)]", "", text)
    text = re.sub(rf"[（(]\s*图\s*{fig_range}\s*[）)]", "", text)
    text = re.sub(rf"如图\s*{fig_range}\s*所示", "如下方动画所示", text)
    text = re.sub(rf"见图\s*{fig_range}", "见下方动画", text)
    text = re.sub(rf"图\s*{fig_num}\s*[与和–\-~至到]\s*(?:图\s*)?{fig_num}", "下方动画", text)
    return text


def normalize_indented_tables(md_text: str) -> str:
    """Dedent 2-to-8-space-indented GFM tables inside lists so mistune parses them as <table>."""
    lines = md_text.splitlines()
    out: list[str] = []
    i = 0
    n = len(lines)
    sep_re = re.compile(r"^\|(?:\s*[:\-]{2,}\s*\|)+")
    pipe_re = re.compile(r"^ {2,8}\|")

    while i < n:
        if pipe_re.match(lines[i]):
            j = i
            while j < n and pipe_re.match(lines[j]):
                j += 1
            block = lines[i:j]
            if len(block) >= 2 and any(sep_re.match(ln.lstrip()) for ln in block):
                if out and out[-1].strip() != "":
                    out.append("")
                for ln in block:
                    out.append(ln.lstrip())
                if j < n and lines[j].strip() != "":
                    out.append("")
                i = j
                continue
        out.append(lines[i])
        i += 1
    return "\n".join(out)


def convert_markdown_with_math_protection(
    md_text: str,
) -> tuple[str, list[str], list[str | None], list[str], list[str]]:
    """
    Strip static figure embeds, protect $$...$$, $...$, <!-- ANIM:id -->,
    <!-- EQ:slug -->, and <!-- CONSTRAINT:Ck --> markers before mistune conversion.
    """
    display_maths: list[str] = []
    display_eq_slugs: list[str | None] = []
    seen_eq_slugs: set[str] = set()
    inline_maths: list[str] = []
    anim_ids: list[str] = []

    def _sub_anim(match: re.Match[str]) -> str:
        idx = len(anim_ids)
        anim_ids.append(match.group(1).strip())
        return f"\n\nXKANIMMOUNTX{idx}X\n\n"

    def _sub_constraint(match: re.Match[str]) -> str:
        cid = match.group(1).strip().upper()
        return f"\n\nXKCONSTRAINTX{cid}X\n\n"

    def _sub_obj(match: re.Match[str]) -> str:
        oid = match.group(1).strip().upper()
        return f"\n\nXKOBJX{oid}X\n\n"

    def _norm_eq_slug(raw: str) -> str:
        s = raw.strip()
        if s.startswith("eq:"):
            s = s[3:]
        elif s.startswith("eq-"):
            s = s[3:]
        return s

    def _sub_display(match: re.Match[str]) -> str:
        raw_slug = match.group(1)
        slug: str | None = None
        if raw_slug:
            slug = _norm_eq_slug(raw_slug)
            if slug in seen_eq_slugs:
                raise ValueError(f"Duplicate equation anchor slug: {raw_slug!r}")
            seen_eq_slugs.add(slug)
        idx = len(display_maths)
        display_maths.append(match.group(2))
        display_eq_slugs.append(slug)
        return f"XKMATHDISPX{idx}X"

    def _sub_inline(match: re.Match[str]) -> str:
        idx = len(inline_maths)
        inline_maths.append(match.group(1))
        return f"XKMATHINLX{idx}X"

    # Strip static image embeds for pure-animation HTML
    cleaned = re.sub(r"(?m)^!\[[^\]]*\]\(figures/atlas_[^)]+\)\s*$", "", md_text)
    cleaned = normalize_indented_tables(cleaned)

    protected = re.sub(r"<!--\s*ANIM:([a-zA-Z0-9_-]+)\s*-->", _sub_anim, cleaned)
    protected = re.sub(r"<!--\s*CONSTRAINT:(C\d+)\s*-->", _sub_constraint, protected)
    protected = re.sub(r"<!--\s*OBJ:(O\d+)\s*-->", _sub_obj, protected)
    protected = re.sub(
        r"(?:<!--\s*EQ:([a-zA-Z0-9_:-]+)\s*-->[ \t]*\r?\n[ \t]*)?\$\$(.*?)\$\$",
        _sub_display,
        protected,
        flags=re.DOTALL,
    )
    protected = re.sub(r"(?<!\\)\$([^\n$]+?)(?<!\\)\$", _sub_inline, protected)
    protected = rewrite_prose_figure_refs(protected)
    # Fix CJK-punctuation-adjacent **“...”** bold where CommonMark flanking rules fail
    protected = re.sub(r"\*\*([^\n*]+?)\*\*", r"<strong>\1</strong>", protected)

    md_parser = mistune.create_markdown(escape=False, plugins=["table"])
    raw_html = md_parser(protected)
    return raw_html, display_maths, display_eq_slugs, inline_maths, anim_ids


def _parse_chapter_prefix(h2_text: str) -> str | None:
    """Extract chapter prefix ('0'..'5', 'A', 'B') from an H2 heading."""
    m_num = re.match(r"^(?:第\s*)?(\d+)", h2_text)
    if m_num:
        return m_num.group(1)
    m_app = re.match(r"^附录\s*([A-Z])", h2_text)
    if m_app:
        return m_app.group(1)
    return None


def enhance_html_and_build_toc(
    raw_html: str,
    anim_ids: list[str],
) -> tuple[str, str, list[dict[str, object]], dict[int, str]]:
    """
    Post-process HTML with BeautifulSoup:
    - Assign deterministic IDs to h1/h2/h3/h4 and extract TOC items (h2/h3)
    - Wrap <table> in <div class="table-wrap">
    - Ensure 0 <img> tags remain
    - Assign scene metadata (chapter 0..5, scene 1..46) and chapter-scoped equation numbers (C-N)
    """
    soup = BeautifulSoup(raw_html, "html.parser")

    toc_items: list[tuple[str, str, str]] = []
    current_chapter = "0"
    heading_chapters: dict[str, str] = {}

    for sec_counter, tag in enumerate(soup.find_all(["h1", "h2", "h3", "h4"]), start=1):
        sec_id = f"sec-{sec_counter}"
        tag["id"] = sec_id
        text = tag.get_text(" ", strip=True)
        if tag.name == "h2":
            parsed = _parse_chapter_prefix(text)
            if parsed is not None:
                current_chapter = parsed
        heading_chapters[sec_id] = current_chapter
        if tag.name in ("h2", "h3"):
            toc_items.append((tag.name, sec_id, text))

    anim_chapters: dict[int, int] = {}
    disp_eq_numbers: dict[int, str] = {}
    ch_eq_counts: dict[str, int] = {}
    active_ch = "0"
    for el in soup.descendants:
        if getattr(el, "name", None) == "h2" and el.get("id") in heading_chapters:
            active_ch = heading_chapters[el["id"]]
        elif isinstance(el, str):
            if "XKANIMMOUNTX" in el:
                ch_int = int(active_ch) if active_ch.isdigit() else 5
                for m in re.finditer(r"XKANIMMOUNTX(\d+)X", el):
                    anim_chapters[int(m.group(1))] = ch_int
            if "XKMATHDISPX" in el:
                for m in re.finditer(r"XKMATHDISPX(\d+)X", el):
                    ch_eq_counts[active_ch] = ch_eq_counts.get(active_ch, 0) + 1
                    disp_eq_numbers[int(m.group(1))] = f"({active_ch}-{ch_eq_counts[active_ch]})"

    for table in soup.find_all("table"):
        wrap = soup.new_tag("div", attrs={"class": "table-wrap"})
        table.wrap(wrap)

    # Guarantee 0 static <img> tags in pure-animation HTML
    for img in soup.find_all("img"):
        img.decompose()

    toc_html_parts: list[str] = []
    for level, sec_id, text in toc_items:
        cls = "toc-link toc-h2" if level == "h2" else "toc-link toc-h3"
        toc_html_parts.append(
            f'<a href="#{sec_id}" class="{cls}" data-target="{sec_id}">{html.escape(text)}</a>'
        )

    scenes_meta: list[dict[str, object]] = []
    for idx, wid in enumerate(anim_ids):
        scene_num = idx + 1
        ch = anim_chapters.get(idx, 0)
        scenes_meta.append(
            {
                "scene": scene_num,
                "id": f"scene-{scene_num:02d}",
                "widgetId": wid,
                "chapter": ch,
                "title": SCENE_TITLES.get(wid, wid),
            }
        )

    return str(soup), "\n".join(toc_html_parts), scenes_meta, disp_eq_numbers


def restore_math_anims_and_hud(
    body_html: str,
    toc_html: str,
    display_maths: list[str],
    display_eq_slugs: list[str | None],
    disp_eq_numbers: dict[int, str],
    inline_maths: list[str],
    scenes_meta: list[dict[str, object]],
) -> tuple[str, str, str, str]:
    """Pre-render all formulas (body, TOC, 12 constraints, and 7 objective stages) via offline KaTeX."""
    if len(disp_eq_numbers) != len(display_maths):
        raise ValueError(
            f"Display math numbering mismatch: numbered {len(disp_eq_numbers)} vs {len(display_maths)}"
        )

    constraint_texs = [tex for _, _, tex in CONSTRAINTS_SPEC]
    obj_texs = [tex for _, _, tex, _ in OBJECTIVE_STAGES_SPEC]
    all_pairs: list[tuple[str, bool]] = (
        [(tex, True) for tex in display_maths]
        + [(tex, False) for tex in inline_maths]
        + [(tex, False) for tex in constraint_texs]
        + [(tex, False) for tex in obj_texs]
    )
    rendered_all = prerender_formulas(all_pairs)

    n_disp = len(display_maths)
    n_inl = len(inline_maths)
    n_cons = len(constraint_texs)
    rendered_display = rendered_all[:n_disp]
    rendered_inline = rendered_all[n_disp : n_disp + n_inl]
    rendered_constraints = rendered_all[n_disp + n_inl : n_disp + n_inl + n_cons]
    rendered_objs = rendered_all[n_disp + n_inl + n_cons :]

    eq_slug_to_num: dict[str, str] = {}
    for idx, r_html in enumerate(rendered_display):
        token = f"XKMATHDISPX{idx}X"
        eq_num = disp_eq_numbers[idx]
        slug = display_eq_slugs[idx]
        id_attr = ""
        if slug:
            eq_slug_to_num[slug] = eq_num
            id_attr = f' id="eq-{html.escape(slug, quote=True)}"'
        disp_html = (
            f'<div class="math-display"{id_attr}>'
            f'<div class="math-body">{r_html}</div>'
            f'<span class="eq-num">{eq_num}</span>'
            f"</div>"
        )
        body_html = body_html.replace(token, disp_html)
        toc_html = toc_html.replace(token, r_html)

    def _sub_eqref(match: re.Match[str]) -> str:
        raw_prefix = match.group(1) or ""
        raw_key = match.group(2).strip()
        key = raw_key
        if key.startswith("eq:"):
            key = key[3:]
        elif key.startswith("eq-"):
            key = key[3:]
        if key not in eq_slug_to_num:
            raise ValueError(f"Unresolved \\eqref{{{raw_key}}} in study_guide.md")
        eq_num = eq_slug_to_num[key]
        prefix = "式&nbsp;" if raw_prefix else ""
        return f'{prefix}<a class="eq-ref" href="#eq-{html.escape(key, quote=True)}">{eq_num}</a>'

    body_html = re.sub(
        r"(式(?:\s*~\s*|\s+)?)?\\eqref\{([^}]+)\}",
        _sub_eqref,
        body_html,
    )

    for idx, r_html in enumerate(rendered_inline):
        token = f"XKMATHINLX{idx}X"
        body_html = body_html.replace(token, r_html)
        toc_html = toc_html.replace(token, r_html)

    pres_ids = load_pres_scene_ids()
    pres_idx_map = {wid: pidx for pidx, wid in enumerate(pres_ids)}

    for idx, meta in enumerate(scenes_meta):
        token = f"XKANIMMOUNTX{idx}X"
        scene_num = meta["scene"]
        scene_id = meta["id"]
        wid = str(meta["widgetId"])
        ch = meta["chapter"]
        esc_wid = html.escape(wid, quote=True)
        if wid in pres_idx_map:
            pres_idx = pres_idx_map[wid]
            pres_num = pres_idx + 1
            meta["animKind"] = "pres"
            meta["presIdx"] = pres_idx
            meta["presNum"] = pres_num
            div_html = (
                f'<div class="anim-card anim-card-pres" data-anim-kind="pres" '
                f'data-pres-idx="{pres_idx}" data-pres-num="{pres_num}" '
                f'data-scene="{scene_num}" data-chapter="{ch}" id="{scene_id}">'
                f'<div class="anim-kind-bar anim-kind-bar-pres">'
                f'<div class="anim-kind-left">'
                f'<span class="anim-kind-badge badge-pres">🎬 汇报第 {pres_num} 幕</span>'
                f'<span class="anim-kind-note">对应汇报界面位置（内容与汇报模式同步）</span>'
                f'</div>'
                f'<button type="button" class="btn-jump-pres" data-pres-idx="{pres_idx}">'
                f'▶ 在汇报界面播放第 {pres_num} 幕</button>'
                f'</div>'
                f'<div id="{esc_wid}"></div></div>'
            )
        else:
            meta["animKind"] = "guide"
            div_html = (
                f'<div class="anim-card anim-card-guide" data-anim-kind="guide" '
                f'data-scene="{scene_num}" data-chapter="{ch}" id="{scene_id}">'
                f'<div class="anim-kind-bar anim-kind-bar-guide">'
                f'<div class="anim-kind-left">'
                f'<span class="anim-kind-badge badge-guide">📘 讲义动画</span>'
                f'<span class="anim-kind-note">配合本节讲义推导</span>'
                f'</div>'
                f'</div>'
                f'<div id="{esc_wid}"></div></div>'
            )
        body_html = body_html.replace(f"<p>{token}</p>", div_html)
        body_html = body_html.replace(token, div_html)

    hud_items_html: list[str] = []
    for (cid, label, _), katex_html in zip(CONSTRAINTS_SPEC, rendered_constraints):
        ctok = f"XKCONSTRAINTX{cid}X"
        anchor_html = f'<span class="constraint-anchor" data-constraint="{cid}" id="c-{cid}"></span>'
        body_html = body_html.replace(f"<p>{ctok}</p>", anchor_html)
        body_html = body_html.replace(ctok, anchor_html)

        hud_items_html.append(
            f'<button type="button" class="hud-item locked" data-constraint="{cid}" '
            f'data-target="c-{cid}" title="{html.escape(label, quote=True)}">'
            f'<div class="hud-item-top">'
            f'<span class="hud-cid">{cid}</span>'
            f'<span class="hud-label">{html.escape(label)}</span>'
            f'</div>'
            f'<div class="hud-math">{katex_html}</div>'
            f'</button>'
        )

    obj_hud_items_html: list[str] = []
    for (oid, label, _, tag), katex_html in zip(OBJECTIVE_STAGES_SPEC, rendered_objs):
        otok = f"XKOBJX{oid}X"
        anchor_html = f'<span class="obj-anchor" data-obj="{oid}" id="o-{oid}"></span>'
        body_html = body_html.replace(f"<p>{otok}</p>", anchor_html)
        body_html = body_html.replace(otok, anchor_html)

        obj_hud_items_html.append(
            f'<button type="button" class="hud-item obj-item locked" data-obj="{oid}" '
            f'data-target="o-{oid}" title="{html.escape(label, quote=True)}">'
            f'<div class="hud-item-top">'
            f'<span class="hud-cid obj-cid">{oid}</span>'
            f'<span class="hud-label">{html.escape(label)}</span>'
            f'<span class="hud-badge">{html.escape(tag)}</span>'
            f'</div>'
            f'<div class="hud-math">{katex_html}</div>'
            f'</button>'
        )

    return body_html, toc_html, "\n".join(hud_items_html), "\n".join(obj_hud_items_html)


HTML_TEMPLATE = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project V 技术讲义</title>
  <style>
__KATEX_INLINED_CSS__
  </style>
  <style>
    :root {
      --bg-page: #0f141e;
      --bg-card: #161c28;
      --bg-elevated: #1b2333;
      --bg-sidebar: #111722;
      --bg-topbar: rgba(11, 15, 25, 0.95);
      --bg-hud: rgba(11, 15, 25, 0.95);
      --text-main: #e2e8f0;
      --text-strong: #f8fafc;
      --text-muted: #94a3b8;
      --border: rgba(148, 163, 184, 0.16);
      --border-strong: rgba(148, 163, 184, 0.28);
      --accent: #f7b731;
      --accent-blue: #3b82f6;
      --emerald: #10b981;
      --quote-bg: rgba(41, 98, 255, 0.08);
      --table-stripe: rgba(255, 255, 255, 0.025);
      --table-hover: rgba(247, 183, 49, 0.06);
      --code-bg: rgba(148, 163, 184, 0.14);
      --shadow-card: 0 12px 32px rgba(0, 0, 0, 0.35);
      --toc-w: 250px;
      --hud-w: 0px;
      --topbar-h: 52px;
      --header-total-h: 52px;
    }

    body.hud-visible {
      --hud-w: 260px;
    }

    body.sidebar-collapsed {
      --toc-w: 0px;
    }

    body.light-theme {
      --bg-page: #f8fafc;
      --bg-card: #ffffff;
      --bg-elevated: #f1f5f9;
      --bg-sidebar: #f1f5f9;
      --bg-topbar: rgba(255, 255, 255, 0.96);
      --bg-hud: rgba(255, 255, 255, 0.96);
      --text-main: #1e293b;
      --text-strong: #0f172a;
      --text-muted: #475569;
      --border: rgba(15, 23, 42, 0.12);
      --border-strong: rgba(15, 23, 42, 0.22);
      --accent: #d97706;
      --accent-blue: #1d4ed8;
      --emerald: #059669;
      --quote-bg: rgba(29, 78, 216, 0.06);
      --table-stripe: rgba(15, 23, 42, 0.025);
      --table-hover: rgba(217, 119, 6, 0.07);
      --code-bg: rgba(15, 23, 42, 0.07);
      --shadow-card: 0 8px 24px rgba(15, 23, 42, 0.08);
    }

    *, *::before, *::after { box-sizing: border-box; }

    html {
      scroll-behavior: smooth;
      scroll-padding-top: calc(var(--topbar-h) + 18px);
      overflow-x: clip;
    }

    body {
      margin: 0;
      padding: 0;
      overflow-x: clip;
      background: var(--bg-page);
      color: var(--text-main);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
      font-size: 16px;
      line-height: 1.82;
      transition: background 0.2s ease, color 0.2s ease;
    }

    /* Minimalist 52px Top Bar */
    .topbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: var(--topbar-h);
      background: var(--bg-topbar);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 20px;
      z-index: 1050;
      gap: 12px;
    }

    #reading-progress {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 0%;
      height: 3px;
      background: linear-gradient(90deg, var(--accent-blue), var(--accent));
      z-index: 1060;
      transition: width 0.08s linear;
      pointer-events: none;
    }

    .pres-top-progress {
      display: none;
    }

    .pres-top-seg {
      flex: 1;
      height: 5px;
      padding: 0;
      margin: 0;
      border: none;
      border-radius: 999px;
      cursor: pointer;
      background: rgba(148, 163, 184, 0.28);
      transition: height 0.14s ease, background 0.14s ease;
      outline: none;
    }

    .pres-top-seg:hover {
      height: 9px;
      background: rgba(247, 183, 49, 0.72);
    }

    .pres-top-seg.is-done {
      background: linear-gradient(90deg, var(--accent-blue), var(--accent));
    }

    .pres-top-seg.is-active {
      height: 7px;
      background: linear-gradient(90deg, #f7b731, #fb923c);
      box-shadow: 0 0 6px rgba(247, 183, 49, 0.55);
    }

    .pres-top-seg.is-active:hover {
      height: 9px;
    }

    .topbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .topbar-brand {
      font-size: 15px;
      font-weight: 700;
      color: var(--text-strong);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      letter-spacing: 0.01em;
    }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .ui-btn {
      background: var(--bg-card);
      color: var(--text-main);
      border: 1px solid var(--border-strong);
      border-radius: 8px;
      padding: 5px 11px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.18s ease;
      font-family: inherit;
      white-space: nowrap;
    }

    .ui-btn:hover {
      border-color: var(--accent);
      color: var(--accent);
    }

    .hud-top-btn.is-hidden {
      opacity: 0;
      pointer-events: none;
      width: 0;
      padding-left: 0;
      padding-right: 0;
      border-width: 0;
      overflow: hidden;
      margin: 0;
    }

    .hud-top-btn.is-active {
      border-color: var(--accent);
      color: var(--accent);
    }

    /* TRUE Non-Overlapping 3-Column CSS Grid Layout */
    .layout-shell {
      display: grid;
      grid-template-columns: var(--toc-w, 250px) minmax(0, 1fr) var(--hud-w, 0px);
      padding-top: var(--topbar-h);
      min-height: 100vh;
      transition: grid-template-columns 0.24s ease;
    }

    #toc-sidebar {
      position: sticky;
      top: var(--topbar-h);
      height: calc(100vh - var(--topbar-h));
      background: var(--bg-sidebar);
      border-right: 1px solid var(--border);
      overflow-y: auto;
      overflow-x: hidden;
      padding: 18px 14px 36px;
      min-width: 0;
      transition: opacity 0.2s ease, padding 0.2s ease;
    }

    body.sidebar-collapsed #toc-sidebar {
      opacity: 0;
      pointer-events: none;
      padding: 0;
      border-right: none;
      overflow: hidden;
    }

    .toc-header {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-muted);
      padding: 0 10px 10px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 10px;
    }

    .toc-link {
      display: block;
      text-decoration: none;
      color: var(--text-muted);
      border-radius: 7px;
      padding: 6px 10px;
      margin: 2px 0;
      line-height: 1.45;
      transition: all 0.14s ease;
      border-left: 2px solid transparent;
    }

    .toc-h2 {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--text-main);
      margin-top: 8px;
    }

    .toc-h3 {
      font-size: 12.5px;
      padding-left: 20px;
    }

    .toc-link:hover {
      background: rgba(59, 130, 246, 0.10);
      color: var(--text-strong);
    }

    .toc-link.active {
      background: rgba(247, 183, 49, 0.14);
      color: var(--accent);
      border-left-color: var(--accent);
      font-weight: 700;
    }

    @keyframes tocJumpPulse {
      0% {
        transform: translateX(0);
        box-shadow: 0 0 0 0 rgba(247, 183, 49, 0);
        background: rgba(247, 183, 49, 0.26);
      }
      35% {
        transform: translateX(4px);
        box-shadow: 0 0 0 2px rgba(247, 183, 49, 0.45), 0 0 14px rgba(247, 183, 49, 0.32);
        background: rgba(247, 183, 49, 0.24);
      }
      100% {
        transform: translateX(0);
        box-shadow: 0 0 0 0 rgba(247, 183, 49, 0);
        background: rgba(247, 183, 49, 0.14);
      }
    }

    .toc-link.toc-jump-pulse {
      animation: tocJumpPulse 650ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .main-wrap {
      min-width: 0;
      padding: 28px 32px 80px;
    }

    #content {
      max-width: 860px;
      margin: 0 auto;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 40px 44px 56px;
      box-shadow: var(--shadow-card);
    }

    #content h1 {
      font-size: 28px;
      line-height: 1.32;
      color: var(--text-strong);
      margin: 0 0 22px;
      padding-bottom: 16px;
      border-bottom: 2px solid var(--accent);
    }

    #content h2 {
      font-size: 22px;
      line-height: 1.38;
      color: var(--text-strong);
      margin: 44px 0 16px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border-strong);
    }

    #content h3 {
      font-size: 18px;
      line-height: 1.45;
      color: var(--accent);
      margin: 30px 0 12px;
    }

    #content h4 {
      font-size: 16px;
      color: var(--text-strong);
      margin: 22px 0 10px;
    }

    #content p {
      margin: 0 0 15px;
      text-align: justify;
    }

    #content strong { color: var(--text-strong); }
    #content a { color: var(--accent-blue); text-decoration: none; }
    #content a:hover { text-decoration: underline; }
    #content ul, #content ol { margin: 0 0 16px; padding-left: 24px; }
    #content li { margin-bottom: 8px; }

    #content blockquote {
      margin: 18px 0 22px;
      padding: 14px 18px;
      background: var(--quote-bg);
      border-left: 4px solid var(--accent-blue);
      border-radius: 0 10px 10px 0;
      color: var(--text-main);
    }

    #content blockquote p:last-child { margin-bottom: 0; }
    #content hr { border: none; border-top: 1px solid var(--border-strong); margin: 36px 0; }

    #content code {
      background: var(--code-bg);
      padding: 2px 6px;
      border-radius: 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.9em;
      white-space: nowrap;
    }
    #content pre code {
      white-space: pre;
    }

    .math-display {
      position: relative;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      margin: 14px 0;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 10px;
      scroll-margin-top: calc(var(--topbar-h) + 24px);
    }

    .math-body {
      flex: 1;
      min-width: 0;
      overflow-x: auto;
      overflow-y: hidden;
    }

    .eq-num {
      flex-shrink: 0;
      margin-left: 16px;
      color: var(--text-muted);
      font-size: 0.92em;
      font-variant-numeric: tabular-nums;
      user-select: none;
    }

    a.eq-ref {
      color: var(--accent-blue);
      font-variant-numeric: tabular-nums;
      text-decoration: none;
      border-bottom: 1px dashed rgba(59, 130, 246, 0.45);
    }

    a.eq-ref:hover {
      color: var(--accent);
      border-bottom-color: var(--accent);
      text-decoration: none;
    }

    @keyframes eqTargetHighlight {
      0% {
        box-shadow: 0 0 0 3px rgba(247, 183, 49, 0.78);
        border-color: var(--accent);
      }
      100% {
        box-shadow: 0 0 0 0 rgba(247, 183, 49, 0);
        border-color: var(--border);
      }
    }

    .math-display:target {
      animation: eqTargetHighlight 2.2s ease-out;
      border-color: var(--accent);
    }

    .katex-display { margin: 0.35em 0 !important; }

    .table-wrap {
      position: relative;
      width: 100%;
      overflow-x: auto;
      margin: 18px 0 24px;
      border: 1px solid var(--border-strong);
      border-radius: 10px;
    }

    #content table {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
      line-height: 1.55;
    }

    #content th {
      background: var(--bg-elevated);
      color: var(--text-strong);
      font-weight: 700;
      text-align: left;
      padding: 10px 12px;
      border-bottom: 2px solid var(--border-strong);
      white-space: nowrap;
    }

    #content td {
      padding: 9px 12px;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }

    #content table th:first-child,
    #content table td:first-child {
      white-space: nowrap;
    }

    #content tbody tr:nth-child(even) { background: var(--table-stripe); }
    #content tbody tr:hover { background: var(--table-hover); }

    /* Global CSS Clutter Shield & Sleek Interactive Cards */
    .anim-card {
      position: relative;
      margin: 26px 0 30px;
      min-height: 80px;
      scroll-margin-top: calc(var(--topbar-h) + 18px);
      border-radius: 14px;
      contain: layout style paint;
      content-visibility: auto;
      contain-intrinsic-size: auto 520px;
      transition: box-shadow 0.25s ease;
    }

    .pres-only-card {
      display: none;
    }

    .pres-only-ui {
      display: none;
    }

    .mode-switcher {
      background: var(--bg-card);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      padding: 2px;
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }

    .mode-tab {
      background: transparent;
      color: var(--text-muted);
      border: none;
      border-radius: 7px;
      padding: 4px 11px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: all 0.18s ease;
      font-family: inherit;
      white-space: nowrap;
    }

    .mode-tab:hover:not(.is-active) {
      color: var(--text-strong);
    }

    .mode-tab.is-active {
      background: var(--accent);
      color: #0b0f19;
      font-weight: 700;
    }

    .anim-card.in-view {
      box-shadow: 0 0 0 1px rgba(247, 183, 49, 0.20);
    }

    /* Presentation vs. Study-Guide Animation Card Differentiation */
    .anim-card-pres {
      border-left: 4px solid #f59e0b;
      background: linear-gradient(180deg, rgba(245, 158, 11, 0.08) 0%, rgba(139, 92, 246, 0.03) 52px, transparent 100%);
      box-shadow: inset 0 0 0 1px rgba(245, 158, 11, 0.24);
      overflow: hidden;
    }

    .anim-card-guide {
      border-left: 3px solid #22d3ee;
      box-shadow: inset 0 0 0 1px rgba(34, 211, 238, 0.14);
      overflow: hidden;
    }

    body.light-theme .anim-card-pres {
      border-left-color: #d97706;
      background: linear-gradient(180deg, rgba(217, 119, 6, 0.08) 0%, rgba(124, 58, 237, 0.03) 52px, transparent 100%);
      box-shadow: inset 0 0 0 1px rgba(217, 119, 6, 0.26);
    }

    body.light-theme .anim-card-guide {
      border-left-color: #0891b2;
      box-shadow: inset 0 0 0 1px rgba(8, 145, 178, 0.18);
    }

    .anim-kind-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 7px 14px;
      border-radius: 10px 10px 0 0;
    }

    .anim-kind-bar-pres {
      background: linear-gradient(90deg, rgba(245, 158, 11, 0.16) 0%, rgba(139, 92, 246, 0.10) 100%);
      border-bottom: 1px solid rgba(245, 158, 11, 0.24);
    }

    .anim-kind-bar-guide {
      padding: 5px 14px;
      background: rgba(34, 211, 238, 0.07);
      border-bottom: 1px solid rgba(34, 211, 238, 0.16);
    }

    body.light-theme .anim-kind-bar-pres {
      background: linear-gradient(90deg, rgba(217, 119, 6, 0.12) 0%, rgba(124, 58, 237, 0.08) 100%);
      border-bottom: 1px solid rgba(217, 119, 6, 0.24);
    }

    body.light-theme .anim-kind-bar-guide {
      background: rgba(8, 145, 178, 0.07);
      border-bottom: 1px solid rgba(8, 145, 178, 0.18);
    }

    .anim-kind-left {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }

    .anim-kind-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }

    .badge-pres {
      background: rgba(245, 158, 11, 0.22);
      color: #fcd34d;
      border: 1px solid rgba(245, 158, 11, 0.48);
    }

    body.light-theme .badge-pres {
      background: rgba(217, 119, 6, 0.14);
      color: #b45309;
      border: 1px solid rgba(217, 119, 6, 0.42);
    }

    .badge-guide {
      background: rgba(34, 211, 238, 0.16);
      color: #67e8f9;
      border: 1px solid rgba(34, 211, 238, 0.36);
    }

    body.light-theme .badge-guide {
      background: rgba(8, 145, 178, 0.12);
      color: #0e7490;
      border: 1px solid rgba(8, 145, 178, 0.36);
    }

    .anim-kind-note {
      font-size: 12px;
      color: var(--text-muted);
      line-height: 1.4;
    }

    .btn-jump-pres {
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.24), rgba(139, 92, 246, 0.22));
      color: #fde68a;
      border: 1px solid rgba(245, 158, 11, 0.52);
      border-radius: 7px;
      padding: 4px 11px;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: inherit;
      white-space: nowrap;
      transition: all 0.16s ease;
    }

    .btn-jump-pres:hover {
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: #0b0f19;
      border-color: #fbbf24;
      box-shadow: 0 2px 10px rgba(245, 158, 11, 0.35);
    }

    body.light-theme .btn-jump-pres {
      background: linear-gradient(135deg, rgba(217, 119, 6, 0.14), rgba(124, 58, 237, 0.10));
      color: #92400e;
      border-color: rgba(217, 119, 6, 0.48);
    }

    body.light-theme .btn-jump-pres:hover {
      background: linear-gradient(135deg, #d97706, #b45309);
      color: #ffffff;
      border-color: #b45309;
    }

    .anim-card-pres .scene-frame,
    .anim-card-guide .scene-frame {
      border-top-left-radius: 0;
      border-top-right-radius: 0;
      border-top: none;
    }

    @keyframes animJumpHighlightPulse {
      0% {
        box-shadow: 0 0 0 0 rgba(245, 158, 11, 0), 0 0 0 rgba(34, 211, 238, 0);
      }
      22% {
        box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.88), 0 0 28px rgba(245, 158, 11, 0.42), 0 0 42px rgba(34, 211, 238, 0.22);
      }
      68% {
        box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.52), 0 0 18px rgba(245, 158, 11, 0.22);
      }
      100% {
        box-shadow: inset 0 0 0 1px rgba(245, 158, 11, 0.24);
      }
    }

    .anim-card.anim-jump-highlight {
      animation: animJumpHighlightPulse 1500ms cubic-bezier(0.22, 1, 0.36, 1);
      position: relative;
      z-index: 3;
    }

    .btn-jump-guide {
      background: rgba(34, 211, 238, 0.14);
      border-color: rgba(34, 211, 238, 0.45);
      color: #67e8f9;
    }

    .btn-jump-guide:hover {
      background: rgba(34, 211, 238, 0.26);
      border-color: #22d3ee;
      color: #ecfeff;
    }

    body.light-theme .btn-jump-guide {
      background: rgba(8, 145, 178, 0.10);
      border-color: rgba(8, 145, 178, 0.40);
      color: #0e7490;
    }

    body.light-theme .btn-jump-guide:hover {
      background: rgba(8, 145, 178, 0.18);
      border-color: #0891b2;
      color: #164e63;
    }

    .scene-frame {
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px 16px;
    }

    .scene-cont-top,
    .scene-cont-bot,
    .scene-tag.num,
    .atlas-badges,
    .atlas-w-sub,
    .atlas-next-btn,
    .aw-bus-pill {
      display: none !important;
    }

    .cinema-stage {
      position: relative;
      display: flex;
      flex-direction: column;
      height: auto !important;
    }

    .cinema-stage canvas {
      display: block;
      width: 100%;
      flex-shrink: 0;
    }

    .cinema-scene-badge {
      position: absolute;
      top: 8px;
      left: 10px;
      font-size: 10.5px;
      font-family: ui-monospace, Consolas, monospace;
      color: #94a3b8;
      background: rgba(6, 9, 16, 0.55);
      padding: 2px 7px;
      border-radius: 5px;
      opacity: 0.36;
      pointer-events: none;
      z-index: 6;
      line-height: 1.3;
      user-select: none;
    }

    .cinema-subtitle {
      position: relative;
      padding: 12px 20px 14px;
      min-height: 44px;
      max-height: none;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      background: rgba(11, 15, 25, 0.96);
      color: #f1f5f9;
      font-size: 15px;
      line-height: 1.58;
      text-align: center;
      white-space: normal;
      overflow-wrap: anywhere;
      pointer-events: auto;
      cursor: pointer;
    }

    body.light-theme .cinema-stage {
      background: #f4f6fa;
      border-color: rgba(15, 23, 42, 0.14);
    }

    body.light-theme .cinema-stage canvas {
      filter: invert(0.935) hue-rotate(180deg) saturate(1.22) contrast(1.06);
    }

    body.light-theme .cinema-scene-badge {
      background: rgba(255, 255, 255, 0.82);
      color: #334155;
      border: 1px solid rgba(15, 23, 42, 0.12);
      opacity: 0.72;
    }

    body.light-theme .cinema-subtitle {
      background: #f8fafc;
      color: #0f172a;
      border-top-color: rgba(15, 23, 42, 0.10);
    }

    body.light-theme .cinema-subtitle .katex {
      color: #0f172a !important;
    }

    body.light-theme .cinema-subtitle code {
      background: rgba(15, 23, 42, 0.08);
      color: #0f172a;
    }

    body.light-theme .cinema-progress {
      background: #f1f5f9;
      border-top-color: rgba(15, 23, 42, 0.08);
    }

    body.light-theme .cinema-seg {
      background: rgba(15, 23, 42, 0.14);
    }

    body.light-theme .cinema-seg:hover {
      background: rgba(15, 23, 42, 0.28);
    }

    body.light-theme .cinema-seg.is-active {
      background: rgba(217, 119, 6, 0.22);
    }

    body.light-theme .cinema-seg-count {
      color: #334155;
      opacity: 0.75;
    }

    body.light-theme .cinema-beat-prev,
    body.light-theme .cinema-beat-next,
    body.light-theme .cinema-play-btn {
      background: rgba(255, 255, 255, 0.90) !important;
      color: #0f172a !important;
      border-color: rgba(15, 23, 42, 0.18) !important;
    }

    body.light-theme .s02-ctrl-bar {
      background: #f1f5f9;
      color: #334155;
      border-top-color: rgba(15, 23, 42, 0.10);
    }

    body.light-theme .pres-top-seg {
      background: rgba(15, 23, 42, 0.14);
    }

    .cinema-subtitle .katex {
      font-size: 1em;
    }

    .cinema-subtitle code {
      background: rgba(148, 163, 184, 0.16);
      color: #f8fafc;
      padding: 1px 5px;
      border-radius: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.92em;
    }

    .cinema-progress {
      position: relative;
      display: flex;
      align-items: center;
      gap: 4px;
      width: 100%;
      box-sizing: border-box;
      padding: 5px 12px 7px;
      background: rgba(11, 15, 25, 0.96);
      border-top: 1px solid rgba(255, 255, 255, 0.04);
      cursor: pointer;
      z-index: 25;
      user-select: none;
      touch-action: none;
    }

    .cinema-seg {
      flex: 1;
      height: 4px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.22);
      overflow: hidden;
      position: relative;
      transition: height 0.14s ease, background 0.14s ease;
    }

    .cinema-seg:hover {
      height: 6px;
      background: rgba(148, 163, 184, 0.36);
    }

    .cinema-seg.is-active {
      height: 5px;
      background: rgba(247, 183, 49, 0.24);
    }

    .cinema-seg-fill {
      height: 100%;
      width: 0%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--accent-blue), var(--accent));
      pointer-events: none;
    }

    .cinema-seg.is-active .cinema-seg-fill {
      background: linear-gradient(90deg, #f7b731, #fb923c);
    }

    .cinema-seg-count {
      font-size: 11px;
      line-height: 1;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      color: #cbd5e1;
      opacity: 0.58;
      margin-left: 6px;
      flex-shrink: 0;
      pointer-events: none;
      user-select: none;
    }

    .constraint-anchor,
    .obj-anchor {
      display: block;
      height: 1px;
      scroll-margin-top: calc(var(--topbar-h) + 24px);
    }

    /* Non-Overlapping Column 3 Constraint HUD (>= 1380px) */
    #constraint-hud {
      position: sticky;
      top: var(--topbar-h);
      height: calc(100vh - var(--topbar-h));
      padding: 16px 14px 16px 0;
      display: flex;
      flex-direction: column;
      min-width: 0;
      overflow: hidden;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease;
    }

    body.hud-visible #constraint-hud {
      opacity: 1;
      pointer-events: auto;
    }

    body:not(.hud-visible) #constraint-hud {
      padding: 0;
    }

    .hud-panel {
      background: var(--bg-hud);
      border: 1px solid var(--border-strong);
      border-radius: 14px;
      box-shadow: var(--shadow-card);
      display: flex;
      flex-direction: column;
      max-height: 100%;
      overflow: hidden;
    }

    .hud-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
      background: rgba(247, 183, 49, 0.08);
      flex-shrink: 0;
      gap: 8px;
    }

    .hud-title {
      font-size: 12.5px;
      font-weight: 800;
      color: var(--text-strong);
      white-space: nowrap;
    }

    .hud-toggle-btn {
      background: var(--bg-card);
      color: var(--text-muted);
      border: 1px solid var(--border-strong);
      border-radius: 6px;
      padding: 2px 7px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    .hud-scroll-body {
      overflow-y: auto;
      overflow-x: hidden;
      flex: 1;
      min-height: 0;
    }

    .hud-section-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 10px 4px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: var(--text-muted);
      border-top: 1px solid var(--border);
      background: rgba(15, 23, 42, 0.25);
    }

    #obj-hud-section .hud-section-bar {
      border-top: none;
      color: #67e8f9;
      background: rgba(34, 211, 238, 0.07);
    }

    body.light-theme #obj-hud-section .hud-section-bar {
      color: #0369a1;
      background: rgba(14, 165, 233, 0.08);
    }

    .hud-list {
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .obj-cid {
      color: #22d3ee !important;
    }

    body.light-theme .obj-cid {
      color: #0284c7 !important;
    }

    .hud-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 4px;
      background: rgba(34, 211, 238, 0.14);
      color: #67e8f9;
      white-space: nowrap;
      flex-shrink: 0;
    }

    body.light-theme .hud-badge {
      background: rgba(2, 132, 199, 0.10);
      color: #0369a1;
    }

    .obj-item.active {
      opacity: 1;
      filter: none;
      border-color: #22d3ee;
      background: rgba(34, 211, 238, 0.12);
      box-shadow: 0 0 0 1px #22d3ee, 0 0 14px rgba(34, 211, 238, 0.32);
    }

    .obj-item.unlocked {
      border-color: rgba(34, 211, 238, 0.45);
      background: rgba(34, 211, 238, 0.06);
    }

    .obj-item.superseded {
      opacity: 0.36;
      filter: grayscale(0.75);
      border-color: rgba(148, 163, 184, 0.14);
      background: transparent;
    }

    .obj-item.superseded:hover {
      opacity: 0.85;
      filter: none;
    }

    .obj-item.superseded .hud-label {
      text-decoration: line-through;
      opacity: 0.82;
    }

    .obj-item.superseded .hud-math {
      text-decoration: line-through;
      opacity: 0.72;
    }

    body.light-theme .obj-item.superseded {
      opacity: 0.48;
      color: #64748b;
    }

    .hud-item {
      width: 100%;
      text-align: left;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 7px 9px;
      cursor: pointer;
      color: var(--text-main);
      font-family: inherit;
      transition: all 0.22s ease;
    }

    .hud-item.locked {
      opacity: 0.30;
      filter: grayscale(1);
    }

    body.light-theme #constraint-hud .hud-item.locked {
      opacity: 0.55;
      color: #475569;
    }

    .hud-item.active {
      opacity: 1;
      filter: none;
      border-color: var(--accent);
      box-shadow: 0 0 0 1px var(--accent), 0 0 14px rgba(247, 183, 49, 0.28);
      animation: hudPulse 1.6s infinite;
    }

    .hud-item.unlocked {
      opacity: 1;
      filter: none;
      border-color: rgba(16, 185, 129, 0.55);
      background: rgba(16, 185, 129, 0.08);
    }

    @keyframes hudPulse {
      0%, 100% { box-shadow: 0 0 0 1px var(--accent), 0 0 10px rgba(247, 183, 49, 0.25); }
      50% { box-shadow: 0 0 0 2px var(--accent), 0 0 18px rgba(247, 183, 49, 0.45); }
    }

    @keyframes hudJumpPulse {
      0% {
        transform: scale(1);
        border-color: var(--accent);
        box-shadow: 0 0 0 1px var(--accent), 0 0 0 rgba(34, 211, 238, 0);
      }
      32% {
        transform: scale(1.03);
        border-color: var(--accent);
        box-shadow: 0 0 0 2px var(--accent), 0 0 18px rgba(247, 183, 49, 0.48), 0 0 26px rgba(34, 211, 238, 0.28);
      }
      100% {
        transform: scale(1);
      }
    }

    @keyframes hudObjJumpPulse {
      0% {
        transform: scale(1);
        border-color: #22d3ee;
        box-shadow: 0 0 0 1px #22d3ee, 0 0 0 rgba(247, 183, 49, 0);
      }
      32% {
        transform: scale(1.03);
        border-color: #22d3ee;
        box-shadow: 0 0 0 2px #22d3ee, 0 0 18px rgba(34, 211, 238, 0.50), 0 0 24px rgba(247, 183, 49, 0.28);
      }
      100% {
        transform: scale(1);
      }
    }

    .hud-item.hud-jump-pulse,
    .hud-item.active.hud-jump-pulse {
      animation: hudJumpPulse 700ms cubic-bezier(0.22, 1, 0.36, 1);
      position: relative;
      z-index: 2;
    }

    .hud-item.obj-item.hud-jump-pulse,
    .hud-item.obj-item.active.hud-jump-pulse,
    .hud-item.obj-item.hud-obj-jump-pulse,
    .hud-item.obj-item.active.hud-obj-jump-pulse {
      animation: hudObjJumpPulse 700ms cubic-bezier(0.22, 1, 0.36, 1);
      position: relative;
      z-index: 2;
    }

    .hud-item-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 11.5px;
      margin-bottom: 3px;
    }

    .hud-cid {
      font-weight: 800;
      color: var(--accent);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    .hud-label {
      flex: 1;
      font-weight: 700;
      color: var(--text-strong);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .hud-state {
      font-size: 10.5px;
      font-weight: 700;
      color: var(--text-muted);
      white-space: nowrap;
    }

    .hud-item.active .hud-state { color: var(--accent); }
    .hud-item.unlocked .hud-state { color: var(--emerald); }

    .hud-math {
      font-size: 11.5px;
      overflow-x: auto;
      white-space: nowrap;
      color: var(--text-main);
    }

    /* < 1380px: 2-Column / 1-Column + Unobtrusive Bottom-Right Pill */
    @media (max-width: 1379px) {
      .layout-shell {
        grid-template-columns: var(--toc-w, 240px) minmax(0, 1fr);
      }

      #constraint-hud {
        position: fixed;
        right: 16px;
        bottom: 16px;
        top: auto;
        height: auto;
        width: auto;
        max-width: calc(100vw - 32px);
        padding: 0;
        z-index: 950;
        opacity: 1;
        pointer-events: auto;
      }

      body.hud-empty #constraint-hud {
        display: none;
      }

      #constraint-hud:not(.mobile-expanded) .hud-panel {
        border-radius: 999px;
      }

      #constraint-hud:not(.mobile-expanded) .hud-header {
        border-bottom: none;
        padding: 7px 14px;
        cursor: pointer;
      }

      #constraint-hud:not(.mobile-expanded) .hud-scroll-body,
      #constraint-hud:not(.mobile-expanded) .hud-list {
        display: none;
      }

      #constraint-hud.mobile-expanded .hud-panel {
        width: 286px;
        max-height: 62vh;
      }
    }

    @media (max-width: 1080px) {
      .layout-shell {
        grid-template-columns: minmax(0, 1fr);
      }

      #toc-sidebar {
        position: fixed;
        top: var(--topbar-h);
        left: 0;
        bottom: 0;
        width: 260px;
        z-index: 960;
        transform: translateX(-100%);
        opacity: 1;
        pointer-events: auto;
        padding: 18px 14px 36px;
      }

      body.sidebar-open-mobile #toc-sidebar {
        transform: translateX(0);
      }

      .main-wrap {
        padding: 20px 14px 64px;
      }

      #content {
        padding: 24px 20px 40px;
      }
    }

    /* ===================================================================== */
    /* Stealth Bottom-Right Smooth Animation Navigator (#anim-nav-pill)      */
    /* ===================================================================== */
    #anim-nav-pill {
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 980;
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 4px 6px;
      background: rgba(11, 15, 25, 0.95);
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 999px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
      opacity: 0.16;
      transition: opacity 0.22s ease;
    }

    #anim-nav-pill:hover,
    #anim-nav-pill.menu-open,
    #anim-nav-pill:focus-within {
      opacity: 0.92;
    }

    .anim-nav-btn {
      background: transparent;
      color: #e2e8f0;
      border: none;
      border-radius: 999px;
      padding: 4px 8px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      white-space: nowrap;
      line-height: 1.3;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .anim-nav-btn:hover {
      background: rgba(148, 163, 184, 0.18);
      color: #f8fafc;
    }

    .anim-nav-wrap {
      position: relative;
    }

    #anim-nav-menu-btn {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      color: #f7b731;
    }

    #anim-nav-menu {
      display: none;
      position: absolute;
      bottom: calc(100% + 10px);
      right: 0;
      width: min(360px, 86vw);
      max-height: 62vh;
      overflow-y: auto;
      background: rgba(11, 15, 25, 0.97);
      border: 1px solid rgba(148, 163, 184, 0.26);
      border-radius: 12px;
      padding: 6px;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.68);
      z-index: 995;
    }

    #anim-nav-pill.menu-open #anim-nav-menu {
      display: block;
    }

    .anim-nav-item {
      display: flex;
      align-items: baseline;
      gap: 8px;
      width: 100%;
      text-align: left;
      background: transparent;
      color: #cbd5e1;
      border: none;
      border-radius: 7px;
      padding: 6px 9px;
      font-size: 12.5px;
      line-height: 1.4;
      cursor: pointer;
      font-family: inherit;
    }

    .anim-nav-item:hover {
      background: rgba(59, 130, 246, 0.16);
      color: #f8fafc;
    }

    .anim-nav-item.active {
      background: rgba(247, 183, 49, 0.16);
      color: #f7b731;
      font-weight: 700;
    }

    .anim-nav-num {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
      opacity: 0.75;
      flex-shrink: 0;
    }

    /* Cross-DOM Portal FX Layer (HUD Constraints <-> SOCP 608x616 Blueprint) */
    #portal-fx-layer {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 9600;
      overflow: hidden;
    }

    .portal-meteor-badge {
      position: fixed;
      left: 0;
      top: 0;
      pointer-events: none;
      will-change: transform, opacity;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(6, 9, 16, 0.94);
      border: 1.5px solid var(--portal-col, #38bdf8);
      color: #f8fafc;
      font-size: 11.5px;
      font-weight: 700;
      white-space: nowrap;
      box-shadow: 0 0 16px var(--portal-col, #38bdf8), 0 4px 14px rgba(0, 0, 0, 0.55);
      transform-origin: center center;
    }

    .portal-meteor-cid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 10.5px;
      color: var(--portal-col, #38bdf8);
    }

    .portal-meteor-trail {
      position: fixed;
      left: 0;
      top: 0;
      pointer-events: none;
      will-change: transform, opacity;
      width: 7px;
      height: 7px;
      margin-left: -3.5px;
      margin-top: -3.5px;
      border-radius: 50%;
      background: var(--portal-col, #38bdf8);
      box-shadow: 0 0 10px var(--portal-col, #38bdf8);
    }

    .portal-impact-ring {
      position: fixed;
      left: 0;
      top: 0;
      pointer-events: none;
      width: 24px;
      height: 24px;
      margin-left: -12px;
      margin-top: -12px;
      border-radius: 50%;
      border: 2px solid var(--portal-col, #38bdf8);
      box-shadow: 0 0 18px var(--portal-col, #38bdf8);
      will-change: transform, opacity;
    }

    .hud-item.portal-pulse {
      box-shadow: 0 0 0 2px var(--portal-col, #f7b731), 0 0 18px var(--portal-col, #f7b731) !important;
      transition: box-shadow 0.25s ease;
    }

    /* ===================================================================== */
    /* Immersive 8-Min Presentation Mode (body.presentation-mode)            */
    /* ===================================================================== */
    body.presentation-mode {
      overflow: hidden;
      height: 100vh;
      --topbar-h: 38px;
      --toc-w: 0px;
      --hud-w: 344px;
    }

    body.presentation-mode.sidebar-collapsed {
      --toc-w: 0px;
    }

    body.presentation-mode .topbar {
      padding: 0 14px;
    }

    body.presentation-mode #reading-progress {
      display: none !important;
    }

    body.presentation-mode #pres-top-progress {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 6px;
      display: flex;
      gap: 3px;
      padding: 0 6px;
      align-items: flex-end;
      z-index: 1065;
    }

    body.presentation-mode .topbar-brand {
      font-size: 13.5px;
    }

    body.presentation-mode .ui-btn {
      padding: 3px 9px;
      font-size: 12px;
      border-radius: 6px;
    }

    body.presentation-mode .mode-switcher {
      border-radius: 8px;
      padding: 2px;
    }

    body.presentation-mode .mode-tab {
      padding: 2px 9px;
      font-size: 12px;
      border-radius: 6px;
    }

    body.presentation-mode .pres-only-ui {
      display: inline-flex;
    }

    #btn-pres-rehearse.is-active {
      background: rgba(247, 183, 49, 0.18);
      border-color: var(--accent);
      color: var(--accent);
      box-shadow: 0 0 0 1px rgba(247, 183, 49, 0.35), 0 0 12px rgba(247, 183, 49, 0.22);
    }

    body.presentation-mode #btn-toggle-sidebar,
    body.presentation-mode #btn-toggle-hud-top {
      display: none !important;
    }

    body.presentation-mode #toc-sidebar {
      display: none !important;
    }

    body.presentation-mode .layout-shell {
      grid-template-columns: 0px minmax(0, 1fr) 344px;
      height: 100vh;
      min-height: 0;
      overflow: hidden;
      transition: none;
    }

    body.presentation-mode .main-wrap {
      grid-column: 2;
      padding: 8px 14px 8px 16px;
      height: calc(100vh - var(--topbar-h));
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    body.presentation-mode #content {
      position: relative;
      width: 100%;
      max-width: none;
      height: 100%;
      margin: 0;
      padding: 0;
      background: transparent;
      border: none;
      box-shadow: none;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0;
      line-height: 0;
      color: transparent;
      overflow: hidden;
    }

    body.presentation-mode #content > :not(.anim-card) {
      display: none !important;
    }

    body.presentation-mode .anim-card {
      display: none !important;
      content-visibility: visible;
      margin: 0;
      width: 100%;
      max-width: 1180px;
      flex: 0 0 auto;
      font-size: 16px;
      line-height: 1.82;
      color: var(--text-main);
    }

    body.presentation-mode .anim-card.pres-active {
      display: flex !important;
      flex-direction: column;
      height: calc(100vh - var(--topbar-h) - 16px);
      opacity: 1;
      transition: opacity 180ms ease;
      will-change: opacity;
    }

    body.presentation-mode .anim-kind-bar {
      display: none !important;
    }

    body.presentation-mode .anim-card-pres,
    body.presentation-mode .anim-card-guide {
      border-left: none;
      background: transparent;
      box-shadow: none;
      overflow: visible;
    }

    body.presentation-mode .anim-card.pres-active > div:not(.anim-kind-bar) {
      flex: 1 1 auto;
      min-height: 0;
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    body.presentation-mode .anim-card.pres-fading {
      opacity: 0 !important;
    }

    body.presentation-mode .scene-frame {
      height: 100%;
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      padding: 10px 14px;
      box-sizing: border-box;
      border-radius: 14px;
      border-top: 1px solid var(--border);
    }

    body.presentation-mode .cinema-stage {
      flex: 1 1 auto;
      min-height: 0;
      height: 100% !important;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }

    body.presentation-mode .cinema-stage > :not(canvas):not(.cinema-ghost-btn):not(.cinema-scene-badge):not(.cinema-subtitle):not(.cinema-progress) {
      display: none !important;
    }

    body.presentation-mode .cinema-subtitle {
      display: block !important;
      height: 114px;
      min-height: 114px;
      max-height: 114px;
      box-sizing: border-box;
      flex-shrink: 0;
      overflow-y: auto;
      padding: 12px 20px;
      font-size: 15.5px;
      line-height: 1.55;
    }

    body.presentation-mode .cinema-progress {
      height: 34px;
      min-height: 34px;
      max-height: 34px;
      box-sizing: border-box;
      flex-shrink: 0;
    }

    body.presentation-mode #anim-nav-pill {
      right: 16px;
      top: calc(var(--topbar-h) + 6px);
      bottom: auto;
      opacity: 0;
      pointer-events: none;
    }

    body.presentation-mode #anim-nav-pill.menu-open {
      opacity: 1;
      pointer-events: auto;
    }

    body.presentation-mode #anim-nav-pill.menu-open #anim-nav-menu {
      top: calc(100% + 6px);
      bottom: auto;
      right: 0;
    }

    /* Ultra-Compact Zero-Scroll Right HUD (O1-O7 + C1-C12) in Presentation Mode */
    body.presentation-mode #constraint-hud {
      grid-column: 3;
      position: sticky;
      top: var(--topbar-h);
      height: calc(100vh - var(--topbar-h));
      padding: 6px 10px 6px 0;
      opacity: 1 !important;
      pointer-events: auto !important;
      display: flex !important;
      width: auto;
      max-width: none;
      right: auto;
      bottom: auto;
    }

    body.presentation-mode #constraint-hud .hud-panel {
      width: 100%;
      max-height: 100%;
      border-radius: 10px;
    }

    body.presentation-mode #constraint-hud .hud-scroll-body {
      display: block !important;
      overflow-y: auto;
      overflow-x: hidden;
    }

    body.presentation-mode .hud-header {
      padding: 3px 8px;
      min-height: 24px;
      border-bottom: 1px solid var(--border);
    }

    body.presentation-mode .hud-title {
      font-size: 13px;
    }

    body.presentation-mode #btn-toggle-hud {
      display: none;
    }

    body.presentation-mode .hud-section-bar {
      padding: 2px 8px;
      font-size: 11.5px;
      line-height: 18px;
    }

    body.presentation-mode .hud-list {
      display: flex !important;
      padding: 4px 6px;
      gap: 3px;
    }

    body.presentation-mode .hud-item {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 3px 8px;
      min-height: 31px;
      max-height: 35px;
      border-radius: 6px;
      line-height: 1.15;
      overflow: hidden;
    }

    body.presentation-mode .hud-item.locked {
      display: flex;
      opacity: 0.34;
      filter: grayscale(1);
      cursor: pointer;
    }

    body.presentation-mode .hud-item.locked:hover {
      opacity: 0.75;
    }

    body.presentation-mode .hud-item-top {
      margin-bottom: 0;
      font-size: 12.5px;
      flex-shrink: 0;
    }

    body.presentation-mode .hud-cid {
      font-size: 12.5px;
    }

    body.presentation-mode .hud-label,
    body.presentation-mode .hud-badge {
      display: none;
    }

    body.presentation-mode .hud-math {
      font-size: 13px;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
      line-height: 1.05;
    }

    body.presentation-mode .hud-math .katex {
      font-size: 1.02em;
      line-height: 1.02;
    }

    @media (min-width: 1024px) {
      body.presentation-mode .layout-shell {
        grid-template-columns: 0px minmax(0, 1fr) 344px !important;
      }

      body.presentation-mode #constraint-hud {
        position: sticky !important;
        top: var(--topbar-h) !important;
        right: auto !important;
        bottom: auto !important;
        height: calc(100vh - var(--topbar-h)) !important;
        width: auto !important;
        max-width: none !important;
        padding: 6px 10px 6px 0 !important;
        display: flex !important;
        opacity: 1 !important;
        pointer-events: auto !important;
      }

      body.presentation-mode #constraint-hud .hud-panel {
        width: 100% !important;
        max-height: 100% !important;
        border-radius: 10px !important;
      }

      body.presentation-mode #constraint-hud .hud-header {
        border-bottom: 1px solid var(--border) !important;
        padding: 3px 8px !important;
        cursor: default !important;
      }

      body.presentation-mode #constraint-hud .hud-scroll-body {
        display: block !important;
      }

      body.presentation-mode #constraint-hud .hud-list {
        display: flex !important;
      }
    }

    @media (max-height: 820px) {
      body.presentation-mode .hud-list {
        padding: 3px 5px;
        gap: 2px;
      }

      body.presentation-mode .hud-item {
        padding: 2px 7px;
        gap: 5px;
        min-height: 26px;
        max-height: 29px;
      }

      body.presentation-mode .hud-item-top,
      body.presentation-mode .hud-cid {
        font-size: 11.5px;
      }

      body.presentation-mode .hud-math {
        font-size: 11.8px;
      }

      body.presentation-mode .hud-math .katex {
        font-size: 0.94em;
      }
    }

    /* Full-screen loading mask before initial hydration & paint */
    .page-loading-mask {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: radial-gradient(circle at 50% 42%, #0f172a 0%, #060910 72%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      color: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      transition: opacity 0.32s ease, visibility 0.32s ease;
    }
    .page-loading-mask.is-hidden {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }
    .page-loading-spinner {
      position: relative;
      width: 56px;
      height: 56px;
    }
    .page-loading-spinner::before,
    .page-loading-spinner::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: 50%;
      border: 3px solid transparent;
    }
    .page-loading-spinner::before {
      border-top-color: #f7b731;
      border-right-color: rgba(247, 183, 49, 0.35);
      animation: pvSpinCW 0.95s linear infinite;
    }
    .page-loading-spinner::after {
      inset: 8px;
      border-bottom-color: #38bdf8;
      border-left-color: rgba(56, 189, 248, 0.35);
      animation: pvSpinCCW 1.25s linear infinite;
    }
    .page-loading-title {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #f8fafc;
    }
    .page-loading-status {
      font-size: 12.5px;
      color: #94a3b8;
    }
    .page-loading-bar {
      width: 190px;
      height: 3px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.16);
      overflow: hidden;
      position: relative;
    }
    .page-loading-bar::after {
      content: "";
      position: absolute;
      inset: 0;
      width: 45%;
      border-radius: 999px;
      background: linear-gradient(90deg, #f7b731, #38bdf8);
      animation: pvLoadSlide 1.2s ease-in-out infinite;
    }
    @keyframes pvSpinCW { to { transform: rotate(360deg); } }
    @keyframes pvSpinCCW { to { transform: rotate(-360deg); } }
    @keyframes pvLoadSlide {
      0% { transform: translateX(-110%); }
      100% { transform: translateX(240%); }
    }
    @media (prefers-reduced-motion: reduce) {
      .page-loading-spinner::before,
      .page-loading-spinner::after,
      .page-loading-bar::after {
        animation: none;
      }
      .page-loading-mask {
        transition: none;
      }
    }
  </style>
</head>
<body>
  <div id="page-loading-mask" class="page-loading-mask" role="status" aria-live="polite" aria-label="页面加载中">
    <div class="page-loading-spinner" aria-hidden="true"></div>
    <div class="page-loading-title">Project V 技术讲义</div>
    <div id="page-loading-status" class="page-loading-status">正在加载讲义数据与交互动画引擎…</div>
    <div class="page-loading-bar" aria-hidden="true"></div>
  </div>
  <header class="topbar">
    <div class="topbar-left">
      <button id="btn-toggle-sidebar" class="ui-btn" type="button" title="展开/收起目录">☰ 目录</button>
      <div class="topbar-brand">Project V 技术讲义</div>
    </div>
    <div class="topbar-actions">
      <div class="mode-switcher" role="tablist" aria-label="视图模式切换">
        <button id="btn-mode-learn" class="mode-tab is-active" type="button" role="tab" aria-selected="true">📖 学习模式</button>
        <button id="btn-mode-pres" class="mode-tab" type="button" role="tab" aria-selected="false">🎬 汇报模式</button>
      </div>
      <button id="btn-pres-rehearse" class="ui-btn pres-only-ui" type="button" aria-pressed="false" title="自动播放配音并同步演练汇报（Esc 停止）">▶ 自动演练</button>
      <button type="button" id="btn-pres-jump-guide" class="ui-btn pres-only-ui btn-jump-guide" title="退出汇报并跳转到讲义中本幕所在位置">📖 跳转讲义对应位置</button>
      <button id="btn-toggle-hud-top" class="ui-btn hud-top-btn is-hidden" type="button" title="展开/收起目标函数与约束条件">目标函数与约束条件 <span id="hud-top-obj-count">0/7</span> · <span id="hud-top-count">0/12</span></button>
      <button id="btn-toggle-theme" class="ui-btn" type="button">☀️ 浅色讲义</button>
    </div>
    <div id="reading-progress"></div>
    <div id="pres-top-progress" class="pres-top-progress" role="navigation" aria-label="汇报幕数进度条"></div>
  </header>

  <div class="layout-shell">
    <aside id="toc-sidebar" aria-label="讲义目录">
      <div class="toc-header">讲义章节导航</div>
      <nav id="toc-nav">
        __TOC_HTML__
      </nav>
    </aside>

    <main class="main-wrap">
      <article id="content">
        __BODY_HTML__
      </article>
    </main>

    <aside id="constraint-hud" aria-label="目标函数与约束条件">
      <div class="hud-panel">
        <div class="hud-header" id="hud-header-bar">
          <div class="hud-title">目标函数 <span id="hud-obj-head-count">0</span>/7 · 约束条件 <span id="hud-unlock-count">0</span>/12</div>
          <button id="btn-toggle-hud" class="hud-toggle-btn" type="button">收起</button>
        </div>
        <div class="hud-scroll-body">
          <section id="obj-hud-section" aria-label="目标函数">
            <div class="hud-section-bar">
              <span>目标函数</span>
              <span><span id="hud-obj-count">0</span>/7</span>
            </div>
            <div class="hud-list" id="hud-obj-list">
              __OBJ_HUD_ITEMS_HTML__
            </div>
          </section>
          <section id="cons-hud-section" aria-label="约束条件">
            <div class="hud-section-bar">
              <span>约束条件</span>
              <span><span id="hud-cons-sub-count">0</span>/12</span>
            </div>
            <div class="hud-list" id="hud-list">
              __HUD_ITEMS_HTML__
            </div>
          </section>
        </div>
      </div>
    </aside>
  </div>

  <!-- Stealth Bottom-Right Animation Navigator -->
  <div id="anim-nav-pill" role="toolbar" aria-label="动画平滑导航">
    <button id="anim-nav-prev" class="anim-nav-btn" type="button" title="上一动画 ([)">‹</button>
    <div class="anim-nav-wrap">
      <button id="anim-nav-menu-btn" class="anim-nav-btn" type="button" title="选择动画平滑跳转">01 / 62 ▾</button>
      <div id="anim-nav-menu" role="menu" aria-label="动画目录"></div>
    </div>
    <button id="anim-nav-next" class="anim-nav-btn" type="button" title="下一动画 (])">›</button>
  </div>
  <div id="portal-fx-layer" aria-hidden="true"></div>

  <script>
    window.ATLAS_DATA = __ATLAS_DATA_JSON__;
    window.ATLAS_SCENES = __SCENES_META_JSON__;
    window.PRES_AUDIO_MANIFEST = __PRES_AUDIO_MANIFEST_JSON__;

    window.STORY_BUS = {
      _subs: {},
      state: {},
      get: function (ev, defVal) {
        return Object.prototype.hasOwnProperty.call(this.state, ev) ? this.state[ev] : defVal;
      },
      on: function (ev, fn) {
        if (!this._subs[ev]) this._subs[ev] = [];
        this._subs[ev].push(fn);
        if (Object.prototype.hasOwnProperty.call(this.state, ev)) {
          try { fn(this.state[ev]); } catch (e) {}
        }
        var subs = this._subs;
        return function () {
          subs[ev] = (subs[ev] || []).filter(function (f) { return f !== fn; });
        };
      },
      emit: function (ev, val) {
        this.state[ev] = val;
        var list = this._subs[ev] || [];
        for (var i = 0; i < list.length; i++) {
          try { list[i](val); } catch (e) {}
        }
      },
      scrollToScene: function (n) {
        var totalScenes = Array.isArray(window.ATLAS_SCENES) && window.ATLAS_SCENES.length ? window.ATLAS_SCENES.length : 62;
        var idx = Math.max(1, Math.min(totalScenes, Number(n) || 1));
        var pad = idx < 10 ? '0' + idx : String(idx);
        var target = document.getElementById('scene-' + pad) ||
          document.querySelector('[data-scene="' + idx + '"]');
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        this.emit('active_scene', idx);
      }
    };
    window.scrollToScene = function (n) {
      return window.STORY_BUS.scrollToScene(n);
    };
  </script>
  <script>
    __KATEX_JS__
  </script>
  <script>
    __MATH_CANVAS_JS__
  </script>
  <script>
    __PRES_MODE_CONFIG_JS__
  </script>
__SCENE_STUDIO_SCRIPTS__
  <script>
    document.addEventListener('DOMContentLoaded', function () {
      window.__STUDIO_OVERRIDES = Object.keys(window.SCENE_STUDIO || {});

      // 1. Lazy Canvas Mounting (window.ensureSceneMounted) + Presentation Viewport Fit
      function getPresAvailHeight() {
        var vh = window.innerHeight || 900;
        return Math.max(260, Math.floor(vh - 38 - 16 - 20 - 2 - 114 - 34));
      }
      window.getPresAvailHeight = getPresAvailHeight;

      window.ensureSceneMounted = function (wid) {
        if (!wid) return null;
        var el = document.getElementById(wid);
        if (!el) return null;
        var ctrl = (window.STUDIO_STAGES && window.STUDIO_STAGES[wid]) || el.__studioCtrl || null;
        var justMounted = false;
        if (el.dataset.studioActive !== '1' || !ctrl) {
          var fn = window.SCENE_STUDIO && window.SCENE_STUDIO[wid];
          if (typeof fn === 'function') {
            el.innerHTML = '';
            el.dataset.studioActive = '1';
            try { fn(el, window.ATLAS_DATA || {}); } catch (err) { console.error(err); }
          }
          ctrl = (window.STUDIO_STAGES && window.STUDIO_STAGES[wid]) || el.__studioCtrl || null;
          justMounted = true;
        }
        if (ctrl && document.body.classList.contains('presentation-mode')) {
          if (justMounted || el.dataset.presApplied !== '1') {
            if (typeof ctrl.applyModeConfig === 'function') ctrl.applyModeConfig(true);
            if (typeof ctrl.resizeToFit === 'function') ctrl.resizeToFit(getPresAvailHeight());
            el.dataset.presApplied = '1';
          }
        }
        return ctrl;
      };

      // 2. Lazy IntersectionObserver Mounting + Scene Visibility Observer (Learning Mode)
      var animCards = Array.prototype.slice.call(document.querySelectorAll('.anim-card[data-scene]'));
      var learningCards = Array.prototype.slice.call(document.querySelectorAll('.anim-card:not(.pres-only-card)'));
      var isPresMode = false;
      var presIdx = 0;

      function pad2(n) {
        return n < 10 ? '0' + n : String(n);
      }

      function getPresList() {
        return Array.isArray(window.PRES_MODE_CONFIG) ? window.PRES_MODE_CONFIG : [];
      }

      window.__getStageBadgeText = function (id, beatIdx, totalBeats) {
        var bIdx = Math.max(0, Number(beatIdx) || 0);
        var bTot = Math.max(1, Number(totalBeats) || 1);
        if (isPresMode) {
          var pList = getPresList();
          var pTot = pList.length || 1;
          var foundIdx = presIdx;
          if (id) {
            for (var pi = 0; pi < pList.length; pi++) {
              if (pList[pi] && pList[pi].id === id) {
                foundIdx = pi;
                break;
              }
            }
          }
          return '汇' + pad2(foundIdx + 1) + '/' + String(pTot) + ' · 第' + (bIdx + 1) + '/' + bTot + '动';
        }
        var sNum = 1;
        var scenes = Array.isArray(window.ATLAS_SCENES) ? window.ATLAS_SCENES : [];
        for (var si = 0; si < scenes.length; si++) {
          if (scenes[si] && scenes[si].widgetId === id) {
            sNum = Number(scenes[si].scene) || (si + 1);
            break;
          }
        }
        return '第' + pad2(sNum) + '幕 · 第' + (bIdx + 1) + '/' + bTot + '动';
      };

      // Mount scene 01 immediately on load so first frame is instant
      if (learningCards.length > 0) {
        var firstHost = learningCards[0].querySelector('div[id]');
        if (firstHost && firstHost.id) {
          window.ensureSceneMounted(firstHost.id);
        }
      }

      if ('IntersectionObserver' in window) {
        var lazyMountObserver = new IntersectionObserver(function (entries) {
          if (isPresMode) return;
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var card = entry.target;
            var host = card.querySelector('div[id]');
            if (host && host.id) {
              window.ensureSceneMounted(host.id);
            }
            lazyMountObserver.unobserve(card);
          });
        }, { rootMargin: '800px 0px' });
        learningCards.forEach(function (card) { lazyMountObserver.observe(card); });

        var sceneObserver = new IntersectionObserver(function (entries) {
          if (isPresMode) return;
          entries.forEach(function (entry) {
            var card = entry.target;
            var sNum = Number(card.getAttribute('data-scene')) || 1;
            card.classList.toggle('in-view', entry.isIntersecting);
            window.STORY_BUS.emit('scene_visible', { scene: sNum, visible: entry.isIntersecting });
          });
        }, { threshold: 0.55 });
        animCards.forEach(function (card) { sceneObserver.observe(card); });
      } else {
        learningCards.forEach(function (card) {
          var host = card.querySelector('div[id]');
          if (host && host.id) window.ensureSceneMounted(host.id);
        });
      }

      // 3. Non-Overlapping Objective Evolution (0/7) + 12-Constraint Progressive Unlock HUD
      var hudEl = document.getElementById('constraint-hud');
      var hudScrollEl = hudEl ? hudEl.querySelector('.hud-scroll-body') : null;
      var hudHeaderBar = document.getElementById('hud-header-bar');
      var hudToggleBtn = document.getElementById('btn-toggle-hud');
      var hudTopBtn = document.getElementById('btn-toggle-hud-top');
      var hudTopCount = document.getElementById('hud-top-count');
      var hudTopObjCount = document.getElementById('hud-top-obj-count');
      var hudCountEl = document.getElementById('hud-unlock-count');
      var hudConsSubCount = document.getElementById('hud-cons-sub-count');
      var hudObjCountEl = document.getElementById('hud-obj-count');
      var hudObjHeadCountEl = document.getElementById('hud-obj-head-count');
      var hudItems = Array.prototype.slice.call(document.querySelectorAll('#hud-list .hud-item'));
      var objHudItems = Array.prototype.slice.call(document.querySelectorAll('#hud-obj-list .hud-item'));
      var constraintAnchors = Array.prototype.slice.call(document.querySelectorAll('.constraint-anchor[data-constraint]'));
      var objAnchors = Array.prototype.slice.call(document.querySelectorAll('.obj-anchor[data-obj]'));
      var userCollapsedHud = false;
      var lastUnlockedCount = 0;
      var lastUnlockedObjCount = 0;
      var lastHudFocusId = '';

      function smoothCenterInContainer(container, el) {
        if (!container || !el) return;
        if (container.clientHeight <= 0 || container.scrollHeight <= container.clientHeight + 2) return;
        var cRect = container.getBoundingClientRect();
        var eRect = el.getBoundingClientRect();
        var relTop = (eRect.top - cRect.top) + container.scrollTop;
        var targetTop = relTop - (container.clientHeight - eRect.height) * 0.5;
        var maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
        targetTop = Math.max(0, Math.min(maxTop, targetTop));
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ top: targetTop, behavior: 'smooth' });
        } else {
          container.scrollTop = targetTop;
        }
      }

      function triggerJumpPulse(el, cls, durationMs) {
        if (!el) return;
        if (el.__pulseTimer) {
          window.clearTimeout(el.__pulseTimer);
          el.__pulseTimer = 0;
        }
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
        el.__pulseTimer = window.setTimeout(function () {
          el.classList.remove(cls);
          el.__pulseTimer = 0;
        }, durationMs);
      }

      function syncHudVisibility() {
        if (isPresMode) {
          document.body.classList.remove('hud-empty');
          return;
        }
        var isNarrow = window.innerWidth < 1380;
        var hasUnlocked = (lastUnlockedCount > 0) || (lastUnlockedObjCount > 0);
        document.body.classList.toggle('hud-empty', !hasUnlocked);
        hudTopBtn.classList.toggle('is-hidden', !hasUnlocked);

        if (isNarrow) {
          var isExp = hudEl.classList.contains('mobile-expanded');
          hudToggleBtn.textContent = isExp ? '收起' : '展开';
          hudTopBtn.classList.toggle('is-active', isExp);
        } else {
          var showDesktop = hasUnlocked && !userCollapsedHud;
          document.body.classList.toggle('hud-visible', showDesktop);
          hudToggleBtn.textContent = '收起';
          hudTopBtn.classList.toggle('is-active', showDesktop);
        }
      }

      hudTopBtn.addEventListener('click', function () {
        if (window.innerWidth < 1380) {
          hudEl.classList.toggle('mobile-expanded');
        } else {
          userCollapsedHud = !userCollapsedHud;
        }
        syncHudVisibility();
      });

      hudToggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (window.innerWidth < 1380) {
          hudEl.classList.toggle('mobile-expanded');
        } else {
          userCollapsedHud = true;
        }
        syncHudVisibility();
      });

      hudHeaderBar.addEventListener('click', function () {
        if (window.innerWidth < 1380 && !hudEl.classList.contains('mobile-expanded')) {
          hudEl.classList.add('mobile-expanded');
          syncHudVisibility();
        }
      });

      hudItems.concat(objHudItems).forEach(function (item) {
        item.addEventListener('click', function (e) {
          var cid = item.getAttribute('data-constraint');
          var oid = item.getAttribute('data-obj');
          var keyId = cid || oid;
          if (keyId && typeof window.__tryPortalLaunchCid === 'function' && window.__tryPortalLaunchCid(keyId)) {
            e.stopPropagation();
            return;
          }
          if (isPresMode) {
            var pList = getPresList();
            for (var pi = 0; pi < pList.length; pi++) {
              var uArr = oid ? (pList[pi].unlockObj || []) : (pList[pi].unlockCons || []);
              if (uArr.indexOf(oid || cid) !== -1) {
                showPresScene(pi);
                return;
              }
            }
            return;
          }
          var targetId = item.getAttribute('data-target');
          var el = document.getElementById(targetId);
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      });

      function updateConstraintHUD() {
        var viewTop = window.scrollY || document.documentElement.scrollTop || 0;
        var viewH = window.innerHeight || 900;
        var activeLine = viewTop + 120;
        var bottomLine = viewTop + viewH * 0.85;
        var unlockedCount = 0;
        var unlockedObjCount = 0;
        var bestActive = null;
        var bestUnlocked = null;
        var bestActiveObj = null;
        var bestUnlockedObj = null;
        var reachedObjItems = [];
        var reachedObjMap = {};
        var OBJ_SUPERSEDED_BY = { O5: 'O6', O6: 'O7' };

        objAnchors.forEach(function (anchor) {
          var oid = anchor.getAttribute('data-obj');
          var item = objHudItems.find(function (b) { return b.getAttribute('data-obj') === oid; });
          if (!item) return;
          var rect = anchor.getBoundingClientRect();
          var absTop = rect.top + viewTop;

          item.classList.remove('locked', 'active', 'unlocked', 'superseded');
          if (absTop < activeLine) {
            reachedObjItems.push(item);
            reachedObjMap[oid] = true;
            unlockedObjCount++;
            if (!bestUnlockedObj || absTop >= bestUnlockedObj.top) {
              bestUnlockedObj = { id: 'obj:' + oid, el: item, top: absTop };
            }
            if (!bestUnlocked || absTop >= bestUnlocked.top) {
              bestUnlocked = bestUnlockedObj;
            }
          } else if (absTop <= bottomLine) {
            reachedObjItems.push(item);
            reachedObjMap[oid] = true;
            unlockedObjCount++;
            if (!bestActiveObj || absTop >= bestActiveObj.top) {
              bestActiveObj = { id: 'obj:' + oid, el: item, top: absTop };
            }
            if (!bestActive || absTop >= bestActive.top) {
              bestActive = bestActiveObj;
            }
          } else {
            item.classList.add('locked');
          }
        });

        var latestObjFocus = bestActiveObj || bestUnlockedObj;
        reachedObjItems.forEach(function (item) {
          var oid = item.getAttribute('data-obj');
          if (OBJ_SUPERSEDED_BY[oid] && reachedObjMap[OBJ_SUPERSEDED_BY[oid]]) {
            item.classList.add('superseded');
          } else if (latestObjFocus && item === latestObjFocus.el) {
            item.classList.add('active');
          } else {
            item.classList.add('unlocked');
          }
        });

        constraintAnchors.forEach(function (anchor) {
          var cid = anchor.getAttribute('data-constraint');
          var item = hudItems.find(function (b) { return b.getAttribute('data-constraint') === cid; });
          if (!item) return;

          var rect = anchor.getBoundingClientRect();
          var absTop = rect.top + viewTop;

          item.classList.remove('locked', 'active', 'unlocked');
          if (absTop < activeLine) {
            item.classList.add('unlocked');
            unlockedCount++;
            if (!bestUnlocked || absTop >= bestUnlocked.top) {
              bestUnlocked = { id: 'cons:' + cid, el: item, top: absTop };
            }
          } else if (absTop <= bottomLine) {
            item.classList.add('active');
            unlockedCount++;
            if (!bestActive || absTop >= bestActive.top) {
              bestActive = { id: 'cons:' + cid, el: item, top: absTop };
            }
          } else {
            item.classList.add('locked');
          }
        });

        lastUnlockedObjCount = unlockedObjCount;
        lastUnlockedCount = unlockedCount;
        if (hudObjCountEl) hudObjCountEl.textContent = String(unlockedObjCount);
        if (hudObjHeadCountEl) hudObjHeadCountEl.textContent = String(unlockedObjCount);
        if (hudTopObjCount) hudTopObjCount.textContent = unlockedObjCount + '/7';
        if (hudCountEl) hudCountEl.textContent = String(unlockedCount);
        if (hudConsSubCount) hudConsSubCount.textContent = String(unlockedCount);
        if (hudTopCount) hudTopCount.textContent = unlockedCount + '/12';
        syncHudVisibility();

        var focusCandidate = bestActive || bestUnlocked;
        var focusId = focusCandidate ? focusCandidate.id : '';
        if (!focusId) {
          lastHudFocusId = '';
        } else if (focusId !== lastHudFocusId) {
          lastHudFocusId = focusId;
          smoothCenterInContainer(hudScrollEl, focusCandidate.el);
          triggerJumpPulse(focusCandidate.el, 'hud-jump-pulse', 700);
        }
      }

      // 4. Permanently lock 1× playback pace & discrete mini-slide step mode
      window.CINEMA_PACE = 0.48;
      window.SLIDE_STEP_MODE = true;

      // 4b. Smooth Scroll Scene Navigator + Dual-Mode Presentation Controller
      var navPill = document.getElementById('anim-nav-pill');
      var navPrevBtn = document.getElementById('anim-nav-prev');
      var navNextBtn = document.getElementById('anim-nav-next');
      var navMenuBtn = document.getElementById('anim-nav-menu-btn');
      var navMenu = document.getElementById('anim-nav-menu');
      var modeLearnBtn = document.getElementById('btn-mode-learn');
      var modePresBtn = document.getElementById('btn-mode-pres');
      var presRehearseBtn = document.getElementById('btn-pres-rehearse');
      var objHudSectionEl = document.getElementById('obj-hud-section');
      var consHudSectionEl = document.getElementById('cons-hud-section');
      var totalNavScenes = animCards.length || (Array.isArray(window.ATLAS_SCENES) ? window.ATLAS_SCENES.length : 62);
      var currentNavScene = 1;
      var navMenuMode = '';
      var scrollStartTimer = 0;
      var sidebarSyncTimer = 0;
      var presFadeTimer = 0;

      // Auto-Rehearsal Audio + Beat Sync Controller
      var rehearseActive = false;
      var presAudio = document.createElement('audio');
      presAudio.preload = 'auto';
      var rehearseTimer = 0;
      var rehearseSafetyTimer = 0;
      var rehearseSpeechGuardTimer = 0;
      var rehearseRunId = 0;
      var rehearseBeatListener = null;
      var rehearseTargetId = '';
      var rehearseTargetBeatIdx = -1;
      var rehearseAudioFinished = false;

      window.__getRehearseBeatFrac = function (sceneId, beatIdx) {
        if (!rehearseActive || !isPresMode || sceneId !== rehearseTargetId || beatIdx !== rehearseTargetBeatIdx) {
          return null;
        }
        if (rehearseAudioFinished) return 1.0;
        if (presAudio && !presAudio.error && isFinite(presAudio.duration) && presAudio.duration > 0) {
          return Math.max(0, Math.min(1, presAudio.currentTime / presAudio.duration));
        }
        return null;
      };

      function clearRehearseTimers() {
        if (rehearseTimer) {
          window.clearTimeout(rehearseTimer);
          rehearseTimer = 0;
        }
        if (rehearseSafetyTimer) {
          window.clearTimeout(rehearseSafetyTimer);
          rehearseSafetyTimer = 0;
        }
        if (rehearseSpeechGuardTimer) {
          window.clearTimeout(rehearseSpeechGuardTimer);
          rehearseSpeechGuardTimer = 0;
        }
      }

      function syncRehearseBtn() {
        if (!presRehearseBtn) return;
        presRehearseBtn.classList.toggle('is-active', rehearseActive);
        presRehearseBtn.setAttribute('aria-pressed', rehearseActive ? 'true' : 'false');
        presRehearseBtn.textContent = rehearseActive ? '⏹ 停止演练' : '▶ 自动演练';
      }

      function getAudioManifestEntry(sceneId, beatIdx) {
        var manifest = window.PRES_AUDIO_MANIFEST;
        if (!manifest || !manifest.scenes || !sceneId) return null;
        var list = manifest.scenes[sceneId];
        if (!Array.isArray(list)) return null;
        var entry = list[beatIdx];
        return (entry && typeof entry === 'object') ? entry : null;
      }

      function cleanTextForSpeech(raw) {
        return String(raw == null ? '' : raw)
          .replace(/\\$+/g, '')
          .replace(/\\\\text\\{([^}]*)\\}/g, '$1')
          .replace(/\\\\mathrm\\{([^}]*)\\}/g, '$1')
          .replace(/\\\\%/g, '%')
          .replace(/\\\\[A-Za-z]+/g, ' ')
          .replace(/[{}^_~`\\\\]/g, ' ')
          .replace(/\\s+/g, ' ')
          .trim();
      }

      function stopAudioAndSpeech() {
        if (presAudio) {
          presAudio.onended = null;
          presAudio.onerror = null;
          try { presAudio.pause(); } catch (e) {}
          try { presAudio.currentTime = 0; } catch (e) {}
        }
        if (window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
          try { window.speechSynthesis.cancel(); } catch (e) {}
        }
      }

      function stopRehearsal(pauseCurrentStage) {
        rehearseRunId++;
        rehearseActive = false;
        rehearseBeatListener = null;
        rehearseTargetId = '';
        rehearseTargetBeatIdx = -1;
        rehearseAudioFinished = false;
        clearRehearseTimers();
        stopAudioAndSpeech();
        syncRehearseBtn();
        if (pauseCurrentStage && isPresMode) {
          var activeCard = getActivePresCard();
          var activeCtrl = getCtrlForCard(activeCard);
          if (activeCtrl && typeof activeCtrl.pauseStage === 'function') {
            activeCtrl.pauseStage();
          }
        }
      }

      function playRehearseBeat(sceneIdx, beatIdx) {
        if (!rehearseActive || !isPresMode) return;
        var list = getPresList();
        var item = list[sceneIdx];
        if (!item || !item.id) {
          stopRehearsal(false);
          return;
        }
        var ctrl = window.ensureSceneMounted(item.id);
        if (!ctrl) {
          stopRehearsal(false);
          return;
        }

        rehearseRunId++;
        var myRunId = rehearseRunId;
        clearRehearseTimers();
        stopAudioAndSpeech();
        rehearseBeatListener = null;

        var totalBeats = (Array.isArray(ctrl.beats) && ctrl.beats.length) ? ctrl.beats.length : 1;
        var bIdx = Math.max(0, Math.min(totalBeats - 1, Number(beatIdx) || 0));
        var curBeatObj = (Array.isArray(ctrl.beats) && ctrl.beats[bIdx]) ? ctrl.beats[bIdx] : null;
        var manifestEntry = getAudioManifestEntry(item.id, bIdx);
        var audioSec = (manifestEntry && typeof manifestEntry.sec === 'number' && isFinite(manifestEntry.sec) && manifestEntry.sec > 0)
          ? manifestEntry.sec
          : ((curBeatObj && typeof curBeatObj.speakSec === 'number' && isFinite(curBeatObj.speakSec) && curBeatObj.speakSec > 0)
            ? curBeatObj.speakSec
            : 6.0);

        var audioEnded = false;
        var beatSettled = false;
        var advanced = false;
        var fallbackUsed = false;
        rehearseAudioFinished = false;

        function tryAdvance(force) {
          if (advanced || !rehearseActive || !isPresMode || myRunId !== rehearseRunId) return;
          if (!force && (!audioEnded || !beatSettled)) return;
          advanced = true;
          clearRehearseTimers();
          rehearseBeatListener = null;

          rehearseTimer = window.setTimeout(function () {
            rehearseTimer = 0;
            if (!rehearseActive || !isPresMode || myRunId !== rehearseRunId) return;
            var latestList = getPresList();
            var activeTotal = (ctrl && Array.isArray(ctrl.beats) && ctrl.beats.length) ? ctrl.beats.length : 1;
            if (bIdx + 1 < activeTotal) {
              playRehearseBeat(sceneIdx, bIdx + 1);
            } else if (sceneIdx + 1 < latestList.length) {
              showPresScene(sceneIdx + 1, { autoRehearse: true });
            } else {
              stopRehearsal(false);
            }
          }, 350);
        }

        function markAudioEnded() {
          if (myRunId !== rehearseRunId || !rehearseActive) return;
          if (rehearseSpeechGuardTimer) {
            window.clearTimeout(rehearseSpeechGuardTimer);
            rehearseSpeechGuardTimer = 0;
          }
          rehearseAudioFinished = true;
          audioEnded = true;
          tryAdvance(false);
        }

        function fallbackToSpeech() {
          if (fallbackUsed || myRunId !== rehearseRunId || !rehearseActive) return;
          fallbackUsed = true;
          if (presAudio) {
            presAudio.onended = null;
            presAudio.onerror = null;
            try { presAudio.pause(); } catch (e) {}
          }
          var rawText = curBeatObj && curBeatObj.text ? curBeatObj.text : '';
          var spokenText = (manifestEntry && typeof manifestEntry.spokenText === 'string' && manifestEntry.spokenText.trim())
            ? manifestEntry.spokenText.trim()
            : cleanTextForSpeech(rawText);
          if (!spokenText || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
            markAudioEnded();
            return;
          }
          try {
            window.speechSynthesis.cancel();
            var utt = new window.SpeechSynthesisUtterance(spokenText);
            utt.lang = 'zh-CN';
            utt.rate = 1.05;
            var speechStarted = false;
            utt.onstart = function () { speechStarted = true; };
            utt.onend = markAudioEnded;
            utt.onerror = markAudioEnded;
            window.speechSynthesis.speak(utt);
            rehearseSpeechGuardTimer = window.setTimeout(function () {
              rehearseSpeechGuardTimer = 0;
              if (myRunId !== rehearseRunId || !rehearseActive || audioEnded) return;
              if (!speechStarted && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
                markAudioEnded();
              }
            }, 1500);
          } catch (err) {
            markAudioEnded();
          }
        }

        rehearseBeatListener = function (st) {
          if (myRunId !== rehearseRunId || !rehearseActive) return;
          if (!st || st.id !== item.id) return;
          if (st.paused && (st.waitingForClick || st.t >= st.duration - 0.02)) {
            beatSettled = true;
            tryAdvance(false);
          }
        };

        var safetyMs = Math.max((audioSec + 3) * 1000, 8000);
        rehearseSafetyTimer = window.setTimeout(function () {
          rehearseSafetyTimer = 0;
          if (myRunId !== rehearseRunId || !rehearseActive) return;
          audioEnded = true;
          beatSettled = true;
          tryAdvance(true);
        }, safetyMs);

        rehearseTargetId = item.id;
        rehearseTargetBeatIdx = bIdx;
        if (typeof ctrl.goToBeat === 'function') {
          ctrl.goToBeat(bIdx);
        }

        if (manifestEntry && typeof manifestEntry.file === 'string' && manifestEntry.file.trim()) {
          var audioSrc = manifestEntry.file.trim() + (manifestEntry.v ? '?v=' + encodeURIComponent(manifestEntry.v) : '');
          var prevSrc = presAudio.getAttribute('src') || '';
          presAudio.onended = markAudioEnded;
          presAudio.onerror = fallbackToSpeech;
          presAudio.setAttribute('src', audioSrc);
          if (prevSrc !== audioSrc || presAudio.error || presAudio.readyState === 0) {
            try { presAudio.load(); } catch (e) {}
          } else {
            try { presAudio.currentTime = 0; } catch (e) {}
          }
          try {
            var playPromise = presAudio.play();
            if (playPromise && typeof playPromise.then === 'function') {
              playPromise.then(null, function () {
                if (myRunId !== rehearseRunId || !rehearseActive) return;
                fallbackToSpeech();
              });
            }
          } catch (err) {
            fallbackToSpeech();
          }
        } else {
          presAudio.removeAttribute('src');
          fallbackToSpeech();
        }
      }

      function startRehearsal() {
        if (!isPresMode) return;
        var list = getPresList();
        if (!list.length) return;
        rehearseActive = true;
        syncRehearseBtn();
        var item = list[presIdx];
        var ctrl = (item && item.id) ? window.ensureSceneMounted(item.id) : null;
        var startBeat = (ctrl && typeof ctrl.beatIndex === 'number' && isFinite(ctrl.beatIndex)) ? ctrl.beatIndex : 0;
        playRehearseBeat(presIdx, startBeat);
      }

      window.__onStudioBeatUpdate = function (st) {
        if (typeof rehearseBeatListener === 'function') {
          rehearseBeatListener(st);
        }
      };
      window.__onManualPresInterrupt = function () {
        if (rehearseActive) {
          stopRehearsal(false);
        }
      };
      window.__getRehearsalState = function () {
        return {
          active: rehearseActive,
          src: presAudio ? (presAudio.getAttribute('src') || '') : ''
        };
      };

      function syncModeTabs(presActive) {
        if (modeLearnBtn) {
          modeLearnBtn.classList.toggle('is-active', !presActive);
          modeLearnBtn.setAttribute('aria-selected', presActive ? 'false' : 'true');
        }
        if (modePresBtn) {
          modePresBtn.classList.toggle('is-active', !!presActive);
          modePresBtn.setAttribute('aria-selected', presActive ? 'true' : 'false');
        }
      }
      syncModeTabs(false);

      function getCardByWidgetId(wid) {
        if (!wid) return null;
        var host = document.getElementById(wid);
        return host && host.closest ? host.closest('.anim-card') : null;
      }

      function getActivePresCard() {
        var list = getPresList();
        var item = list[presIdx];
        return item ? getCardByWidgetId(item.id) : document.querySelector('.anim-card.pres-active');
      }

      function getTitleForWidgetId(wid) {
        var list = Array.isArray(window.ATLAS_SCENES) ? window.ATLAS_SCENES : [];
        for (var i = 0; i < list.length; i++) {
          if (list[i].widgetId === wid && list[i].title) return list[i].title;
        }
        if (wid === 'w-pres-ch5-results-mosaic') return '第五章实证全景四象限汇总';
        return wid;
      }

      function getCardBySceneNum(num) {
        var idx = Math.max(1, Math.min(totalNavScenes, Number(num) || 1));
        for (var i = 0; i < animCards.length; i++) {
          if (Number(animCards[i].getAttribute('data-scene')) === idx) {
            return animCards[i];
          }
        }
        return animCards[idx - 1] || null;
      }

      function getSceneMetaByNum(num) {
        var list = Array.isArray(window.ATLAS_SCENES) ? window.ATLAS_SCENES : [];
        for (var i = 0; i < list.length; i++) {
          if (Number(list[i].scene) === num) return list[i];
        }
        return { scene: num, title: '动画 ' + num, widgetId: '' };
      }

      function getCtrlForCard(card) {
        if (!card) return null;
        var host = card.querySelector('[id]');
        if (host) {
          if (window.STUDIO_STAGES && host.id && window.STUDIO_STAGES[host.id]) {
            return window.STUDIO_STAGES[host.id];
          }
          if (host.__studioCtrl) return host.__studioCtrl;
        }
        var stageEl = card.querySelector('.cinema-stage');
        return stageEl && stageEl.__studioCtrl ? stageEl.__studioCtrl : null;
      }

      function findNearestSceneInViewport() {
        var viewMid = (window.innerHeight || 900) * 0.5;
        var bestScene = 1;
        var bestDist = Infinity;
        for (var i = 0; i < animCards.length; i++) {
          var rect = animCards[i].getBoundingClientRect();
          var mid = (rect.top + rect.bottom) * 0.5;
          var d = Math.abs(mid - viewMid);
          if (d < bestDist) {
            bestDist = d;
            bestScene = Number(animCards[i].getAttribute('data-scene')) || (i + 1);
          }
        }
        return bestScene;
      }

      function buildNavMenu(mode) {
        var targetMode = mode || (isPresMode ? 'pres' : 'all63');
        if (!navMenu) return;
        if (navMenuMode === targetMode && navMenu.children.length > 0) return;
        navMenuMode = targetMode;
        navMenu.innerHTML = '';

        if (targetMode === 'pres') {
          var pList = getPresList();
          for (var pi = 0; pi < pList.length; pi++) {
            (function (idx, cfg) {
              var item = document.createElement('button');
              item.type = 'button';
              item.className = 'anim-nav-item';
              item.setAttribute('data-pres-idx', String(idx));
              var numSpan = document.createElement('span');
              numSpan.className = 'anim-nav-num';
              numSpan.textContent = pad2(idx + 1);
              var titleSpan = document.createElement('span');
              titleSpan.textContent = getTitleForWidgetId(cfg.id);
              item.appendChild(numSpan);
              item.appendChild(titleSpan);
              item.addEventListener('click', function (e) {
                e.stopPropagation();
                if (navPill) navPill.classList.remove('menu-open');
                showPresScene(idx);
              });
              navMenu.appendChild(item);
            })(pi, pList[pi]);
          }
          return;
        }

        for (var i = 1; i <= totalNavScenes; i++) {
          (function (sNum) {
            var meta = getSceneMetaByNum(sNum);
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'anim-nav-item';
            item.setAttribute('data-scene-num', String(sNum));
            var numSpan = document.createElement('span');
            numSpan.className = 'anim-nav-num';
            numSpan.textContent = pad2(sNum);
            var titleSpan = document.createElement('span');
            titleSpan.textContent = meta.title || ('动画 ' + sNum);
            item.appendChild(numSpan);
            item.appendChild(titleSpan);
            item.addEventListener('click', function (e) {
              e.stopPropagation();
              if (navPill) navPill.classList.remove('menu-open');
              if (isPresMode) {
                exitPresMode(sNum);
              } else {
                smoothScrollToScene(sNum);
              }
            });
            navMenu.appendChild(item);
          })(i);
        }
      }

      function syncNavPill(sceneNum) {
        if (isPresMode) {
          var pList = getPresList();
          var pTotal = pList.length || 1;
          if (navMenuBtn) {
            navMenuBtn.textContent = pad2(presIdx + 1) + ' / ' + pad2(pTotal) + ' ▾';
          }
          if (navMenu && navMenuMode === 'pres') {
            var pItems = navMenu.querySelectorAll('.anim-nav-item');
            for (var pi = 0; pi < pItems.length; pi++) {
              pItems[pi].classList.toggle('active', Number(pItems[pi].getAttribute('data-pres-idx')) === presIdx);
            }
          }
          return;
        }
        currentNavScene = Math.max(1, Math.min(totalNavScenes, Number(sceneNum) || 1));
        if (navMenuBtn) {
          navMenuBtn.textContent = pad2(currentNavScene) + ' / ' + pad2(totalNavScenes) + ' ▾';
        }
        if (navMenu && navMenuMode === 'all63') {
          var items = navMenu.querySelectorAll('.anim-nav-item');
          for (var i = 0; i < items.length; i++) {
            var isCur = Number(items[i].getAttribute('data-scene-num')) === currentNavScene;
            items[i].classList.toggle('active', isCur);
          }
        }
      }

      var PRES_FLY_TRIGGERS = {
        'w-crash-rescue-waterfall': [
          { id: 'O1', atP: 0.08, fx: 0.50, fy: 0.48, kind: 'obj' },
          { id: 'C5', atP: 0.40, fx: 0.20, fy: 0.65, kind: 'cons' },
          { id: 'C1', atP: 0.56, fx: 0.40, fy: 0.62, kind: 'cons' },
          { id: 'C2', atP: 0.72, fx: 0.61, fy: 0.62, kind: 'cons' },
          { id: 'C4', atP: 0.88, fx: 0.80, fy: 0.62, kind: 'cons' }
        ],
        'w-fhs-pipeline-6scen': [
          { id: 'C6', atP: 0.78, fx: 0.62, fy: 0.52, kind: 'cons' }
        ],
        'w-cvar-laser': [
          { id: 'C7', atP: 0.15, fx: 0.32, fy: 0.48, kind: 'cons' },
          { id: 'O2', atP: 0.85, fx: 0.64, fy: 0.42, kind: 'obj' }
        ],
        'w-sec32-00-decision-horizon': [
          { id: 'O3', atP: 0.58, fx: 0.50, fy: 0.88, kind: 'obj' }
        ],
        'w-constraint-sculptor': [
          { id: 'C3', atP: 0.54, fx: 0.48, fy: 0.42, kind: 'cons' },
          { id: 'C8', atP: 0.86, fx: 0.58, fy: 0.48, kind: 'cons' }
        ],
        'w-two-stage-receding-horizon': [
          { id: 'O4', atP: 0.40, fx: 0.54, fy: 0.50, kind: 'obj' },
          { id: 'C10', atP: 0.52, fx: 0.64, fy: 0.54, kind: 'cons' }
        ],
        'w-sec33-02-transport-plan': [
          { id: 'O5', atP: 0.16, fx: 0.72, fy: 0.48, kind: 'obj' }
        ],
        'w-sec33-05-duality-collapse': [
          { id: 'O6', atP: 0.84, fx: 0.54, fy: 0.50, kind: 'obj' }
        ],
        'w-sec33-09-socp-pipeline': [
          { id: 'C9', atP: 0.48, fx: 0.50, fy: 0.50, kind: 'cons', dir: 'none' },
          { id: 'C11', atP: 0.64, fx: 0.55, fy: 0.50, kind: 'cons', dir: 'none' },
          { id: 'O7', atP: 0.82, fx: 0.50, fy: 0.55, kind: 'obj', dir: 'none' }
        ],
        'w-kkt-hysteresis': [
          { id: 'C12', atP: 0.34, fx: 0.42, fy: 0.52, kind: 'cons' }
        ]
      };
      var presFiredMap = {};
      var presWatchRaf = 0;
      var presLastWatchedP = 0;
      var presWatchedSceneIdx = -1;

      function ensurePresProgressWatcher() {
        if (presWatchRaf || !isPresMode) return;
        presWatchRaf = window.requestAnimationFrame(tickPresProgressWatcher);
      }

      function stopPresProgressWatcher() {
        if (presWatchRaf) {
          window.cancelAnimationFrame(presWatchRaf);
          presWatchRaf = 0;
        }
        presFiredMap = {};
        presLastWatchedP = 0;
        presWatchedSceneIdx = -1;
      }

      function tickPresProgressWatcher() {
        presWatchRaf = 0;
        if (!isPresMode) return;
        var list = getPresList();
        var item = list[presIdx];
        if (item && item.id) {
          var trigs = PRES_FLY_TRIGGERS[item.id];
          if (Array.isArray(trigs) && trigs.length) {
            if (presWatchedSceneIdx !== presIdx) {
              presWatchedSceneIdx = presIdx;
              presFiredMap = {};
              presLastWatchedP = 0;
            }
            var card = getCardByWidgetId(item.id);
            var ctrl = getCtrlForCard(card);
            if (ctrl && typeof ctrl.t === 'number' && typeof ctrl.duration === 'number' && ctrl.duration > 0) {
              var p = Math.max(0, Math.min(1, ctrl.t / ctrl.duration));
              if (p < presLastWatchedP - 0.15) {
                var hadFired = Object.keys(presFiredMap).length > 0;
                presFiredMap = {};
                if (hadFired) {
                  updatePresHUD(presIdx, presFiredMap);
                }
              }
              presLastWatchedP = p;
              var canvasEl = card ? card.querySelector('canvas') : null;
              var newlyFired = false;
              var gentlePulses = [];
              for (var ti = 0; ti < trigs.length; ti++) {
                var trig = trigs[ti];
                if (!presFiredMap[trig.id] && p >= trig.atP) {
                  presFiredMap[trig.id] = true;
                  newlyFired = true;
                  var col = trig.kind === 'obj' ? '#f7b731' : '#38bdf8';
                  if (trig.dir === 'none') {
                    gentlePulses.push({ id: trig.id, color: col });
                  } else if (canvasEl && typeof window.__launchHudFlyIn === 'function') {
                    window.__launchHudFlyIn(trig.id, canvasEl, trig.fx, trig.fy, col, 0);
                  }
                }
              }
              if (newlyFired) {
                updatePresHUD(presIdx, presFiredMap);
                for (var pi = 0; pi < gentlePulses.length; pi++) {
                  (function (gp) {
                    var hudItem = document.querySelector('#hud-list .hud-item[data-constraint="' + gp.id + '"]')
                      || document.querySelector('#hud-obj-list .hud-item[data-obj="' + gp.id + '"]');
                    if (hudItem) {
                      hudItem.style.setProperty('--portal-col', gp.color);
                      hudItem.classList.add('portal-pulse');
                      window.setTimeout(function () {
                        hudItem.classList.remove('portal-pulse');
                      }, 520);
                    }
                  })(gentlePulses[pi]);
                }
              }
            }
          }
        }
        presWatchRaf = window.requestAnimationFrame(tickPresProgressWatcher);
      }

      function updatePresHUD(idx, currentSceneFiredMap) {
        var list = getPresList();
        var reachedObjSet = {};
        var reachedObjOrder = [];
        var curObj = {};
        var prevCons = {};
        var curCons = {};
        var curCfg = list[idx] || {};
        var curTrigs = curCfg.id ? PRES_FLY_TRIGGERS[curCfg.id] : null;
        var curTrigSet = {};
        if (Array.isArray(curTrigs)) {
          for (var tsi = 0; tsi < curTrigs.length; tsi++) {
            curTrigSet[curTrigs[tsi].id] = true;
          }
        }
        var useFiredFilter = Boolean(Array.isArray(curTrigs) && currentSceneFiredMap && typeof currentSceneFiredMap === 'object');

        for (var i = 0; i <= idx && i < list.length; i++) {
          var cfg = list[i] || {};
          var uObj = Array.isArray(cfg.unlockObj) ? cfg.unlockObj : [];
          var uCons = Array.isArray(cfg.unlockCons) ? cfg.unlockCons : [];
          for (var oi = 0; oi < uObj.length; oi++) {
            var oidVal = uObj[oi];
            if (i === idx && useFiredFilter && curTrigSet[oidVal] && !currentSceneFiredMap[oidVal]) {
              continue;
            }
            if (!reachedObjSet[oidVal]) {
              reachedObjSet[oidVal] = true;
              reachedObjOrder.push(oidVal);
            }
            if (i === idx) curObj[oidVal] = true;
          }
          for (var ci = 0; ci < uCons.length; ci++) {
            var cidVal = uCons[ci];
            if (i === idx && useFiredFilter && curTrigSet[cidVal] && !currentSceneFiredMap[cidVal]) {
              continue;
            }
            if (i < idx) prevCons[cidVal] = true;
            else curCons[cidVal] = true;
          }
          var sceneTrigs = cfg.id ? PRES_FLY_TRIGGERS[cfg.id] : null;
          if (Array.isArray(sceneTrigs)) {
            for (var sti = 0; sti < sceneTrigs.length; sti++) {
              var st = sceneTrigs[sti];
              if (i < idx || (i === idx && (!useFiredFilter || currentSceneFiredMap[st.id]))) {
                if (st.kind === 'obj') {
                  if (!reachedObjSet[st.id]) {
                    reachedObjSet[st.id] = true;
                    reachedObjOrder.push(st.id);
                  }
                  if (i === idx) curObj[st.id] = true;
                } else {
                  if (i < idx) prevCons[st.id] = true;
                  else curCons[st.id] = true;
                }
              }
            }
          }
        }
        var latestObjId = reachedObjOrder.length ? reachedObjOrder[reachedObjOrder.length - 1] : '';

        var unlockedObjCount = 0;
        var unlockedConsCount = 0;
        var OBJ_SUPERSEDED_BY = { O5: 'O6', O6: 'O7' };

        objHudItems.forEach(function (item) {
          var oid = item.getAttribute('data-obj');
          item.classList.remove('locked', 'active', 'unlocked', 'superseded');
          if (!reachedObjSet[oid]) {
            item.classList.add('locked');
          } else if (OBJ_SUPERSEDED_BY[oid] && reachedObjSet[OBJ_SUPERSEDED_BY[oid]]) {
            item.classList.add('superseded');
            unlockedObjCount++;
          } else if (oid === latestObjId) {
            item.classList.add('active');
            unlockedObjCount++;
            if (curObj[oid]) {
              triggerJumpPulse(item, 'hud-obj-jump-pulse', 700);
            }
          } else {
            item.classList.add('unlocked');
            unlockedObjCount++;
          }
        });

        hudItems.forEach(function (item) {
          var cid = item.getAttribute('data-constraint');
          item.classList.remove('locked', 'active', 'unlocked');
          if (curCons[cid]) {
            item.classList.add('active');
            unlockedConsCount++;
            triggerJumpPulse(item, 'hud-jump-pulse', 700);
          } else if (prevCons[cid]) {
            item.classList.add('unlocked');
            unlockedConsCount++;
          } else {
            item.classList.add('locked');
          }
        });

        lastUnlockedObjCount = unlockedObjCount;
        lastUnlockedCount = unlockedConsCount;
        if (objHudSectionEl) objHudSectionEl.classList.toggle('has-unlocked', unlockedObjCount > 0);
        if (consHudSectionEl) consHudSectionEl.classList.toggle('has-unlocked', unlockedConsCount > 0);
        if (hudObjCountEl) hudObjCountEl.textContent = String(unlockedObjCount);
        if (hudObjHeadCountEl) hudObjHeadCountEl.textContent = String(unlockedObjCount);
        if (hudTopObjCount) hudTopObjCount.textContent = unlockedObjCount + '/7';
        if (hudCountEl) hudCountEl.textContent = String(unlockedConsCount);
        if (hudConsSubCount) hudConsSubCount.textContent = String(unlockedConsCount);
        if (hudTopCount) hudTopCount.textContent = unlockedConsCount + '/12';
      }

      var presTopProgressEl = document.getElementById('pres-top-progress');

      function buildPresTopProgress() {
        if (!presTopProgressEl) return;
        var list = getPresList();
        if (presTopProgressEl.children.length === list.length && list.length > 0) return;
        presTopProgressEl.innerHTML = '';
        for (var i = 0; i < list.length; i++) {
          (function (segIdx, cfg) {
            var seg = document.createElement('button');
            seg.type = 'button';
            seg.className = 'pres-top-seg';
            seg.setAttribute('data-pres-idx', String(segIdx));
            var sceneTitle = cfg && cfg.id ? getTitleForWidgetId(cfg.id) : ('幕 ' + (segIdx + 1));
            var label = '汇' + pad2(segIdx + 1) + ': ' + sceneTitle;
            seg.title = label;
            seg.setAttribute('aria-label', label);
            seg.addEventListener('click', function (e) {
              e.stopPropagation();
              if (navPill) navPill.classList.remove('menu-open');
              if (rehearseActive) stopRehearsal(false);
              showPresScene(segIdx);
            });
            presTopProgressEl.appendChild(seg);
          })(i, list[i]);
        }
      }

      function syncPresTopProgress(activeIdx) {
        if (!presTopProgressEl) return;
        buildPresTopProgress();
        var segs = presTopProgressEl.children;
        for (var i = 0; i < segs.length; i++) {
          segs[i].classList.toggle('is-done', i < activeIdx);
          segs[i].classList.toggle('is-active', i === activeIdx);
          segs[i].setAttribute('aria-current', i === activeIdx ? 'step' : 'false');
        }
      }

      function showPresScene(idx, opts) {
        var list = getPresList();
        if (!list.length) return;
        var clamped = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
        var item = list[clamped];
        if (!item || !item.id) return;

        var isAutoRehearse = Boolean(opts && opts.autoRehearse);
        if (!isAutoRehearse && rehearseActive) {
          stopRehearsal(false);
        }

        if (presFadeTimer) {
          window.clearTimeout(presFadeTimer);
          presFadeTimer = 0;
        }

        var oldCard = document.querySelector('.anim-card.pres-active');
        var oldCtrl = getCtrlForCard(oldCard);
        if (oldCtrl && typeof oldCtrl.pauseStage === 'function') {
          oldCtrl.pauseStage();
        }

        var prevIdx = presIdx;
        var targetCard = getCardByWidgetId(item.id);
        presIdx = clamped;
        presFiredMap = {};
        presLastWatchedP = 0;
        presWatchedSceneIdx = clamped;
        updatePresHUD(clamped, presFiredMap);
        ensurePresProgressWatcher();
        syncNavPill(clamped + 1);
        syncPresTopProgress(clamped);
        if (progressBar) {
          progressBar.style.width = (((clamped + 1) / list.length) * 100).toFixed(2) + '%';
        }
        window.STORY_BUS.emit('pres_scene', { idx: clamped, total: list.length, id: item.id });

        function activateTarget(withFadeIn) {
          var allCards = document.querySelectorAll('.anim-card');
          for (var i = 0; i < allCards.length; i++) {
            allCards[i].classList.remove('pres-active', 'pres-fading');
          }
          if (!targetCard) return;
          if (withFadeIn) {
            targetCard.classList.add('pres-active', 'pres-fading');
            void targetCard.offsetWidth;
            window.requestAnimationFrame(function () {
              targetCard.classList.remove('pres-fading');
            });
          } else {
            targetCard.classList.add('pres-active');
          }
          var ctrl = window.ensureSceneMounted(item.id);
          var hostEl = document.getElementById(item.id);
          if (ctrl) {
            if (typeof ctrl.applyModeConfig === 'function') ctrl.applyModeConfig(true);
            if (typeof ctrl.resizeToFit === 'function') ctrl.resizeToFit(getPresAvailHeight());
            if (hostEl) hostEl.dataset.presApplied = '1';
            var targetBeatIdx = (opts && opts.startLastBeat && Array.isArray(ctrl.beats) && ctrl.beats.length > 0)
              ? (ctrl.beats.length - 1)
              : 0;
            if (isAutoRehearse) {
              if (rehearseActive) {
                playRehearseBeat(clamped, targetBeatIdx);
              } else if (typeof ctrl.preparePausedAtStart === 'function') {
                ctrl.preparePausedAtStart(targetBeatIdx);
              }
            } else if (clamped === 0 && opts && opts.pauseOnEnter) {
              if (typeof ctrl.preparePausedAtStart === 'function') {
                ctrl.preparePausedAtStart(0);
              }
            } else if (opts && opts.startLastBeat && Array.isArray(ctrl.beats) && ctrl.beats.length > 0 && typeof ctrl.goToBeat === 'function') {
              ctrl.goToBeat(ctrl.beats.length - 1);
            } else if (typeof ctrl.startFirstBeat === 'function') {
              ctrl.startFirstBeat();
            }
            if (typeof ctrl.updateSceneBadge === 'function') ctrl.updateSceneBadge();
          }
        }

        var isAdjacent = Boolean(oldCard && Math.abs(clamped - prevIdx) === 1);
        var boundaryItem = clamped > prevIdx ? item : list[prevIdx];
        var useHardCut = Boolean(opts && opts.immediate) || (isAdjacent && boundaryItem && boundaryItem.transitionIn === 'cut');
        if (oldCard && oldCard !== targetCard && !useHardCut) {
          oldCard.classList.add('pres-fading');
          presFadeTimer = window.setTimeout(function () {
            presFadeTimer = 0;
            activateTarget(true);
          }, 180);
        } else {
          activateTarget(false);
        }
      }

      function enterPresMode(startIdx, opts) {
        var list = getPresList();
        if (!list.length) return;
        stopRehearsal(false);
        if (scrollStartTimer) {
          window.clearTimeout(scrollStartTimer);
          scrollStartTimer = 0;
        }
        Object.keys(window.STUDIO_STAGES || {}).forEach(function (wid) {
          var st = window.STUDIO_STAGES[wid];
          if (st && typeof st.pauseStage === 'function') st.pauseStage();
        });
        isPresMode = true;
        document.body.classList.add('presentation-mode');
        syncModeTabs(true);
        buildPresTopProgress();
        if (navPill) navPill.classList.remove('menu-open');
        var initIdx = (typeof startIdx === 'number' && isFinite(startIdx)) ? startIdx : 0;
        var shouldPause = (opts && typeof opts.pauseOnEnter === 'boolean')
          ? opts.pauseOnEnter
          : (initIdx === 0);
        showPresScene(initIdx, { immediate: true, pauseOnEnter: shouldPause });
      }

      function exitPresMode(targetSceneNum) {
        stopRehearsal(false);
        stopPresProgressWatcher();
        if (presFadeTimer) {
          window.clearTimeout(presFadeTimer);
          presFadeTimer = 0;
        }
        var allCards = document.querySelectorAll('.anim-card');
        for (var i = 0; i < allCards.length; i++) {
          allCards[i].classList.remove('pres-active', 'pres-fading');
        }
        isPresMode = false;
        document.body.classList.remove('presentation-mode');
        syncModeTabs(false);
        if (navPill) navPill.classList.remove('menu-open');

        Object.keys(window.STUDIO_STAGES || {}).forEach(function (wid) {
          var st = window.STUDIO_STAGES[wid];
          if (!st) return;
          if (typeof st.pauseStage === 'function') st.pauseStage();
          if (typeof st.applyModeConfig === 'function') st.applyModeConfig(false);
          if (typeof st.resizeToFit === 'function') st.resizeToFit(null);
          if (typeof st.updateSceneBadge === 'function') st.updateSceneBadge();
          var host = document.getElementById(wid);
          if (host) delete host.dataset.presApplied;
        });

        navMenuMode = '';
        updateScrollUI();
        if (typeof targetSceneNum === 'number' && isFinite(targetSceneNum) && targetSceneNum >= 1) {
          smoothScrollToScene(targetSceneNum, { instant: true });
        }
      }

      window.enterPresMode = enterPresMode;
      window.exitPresMode = exitPresMode;
      window.showPresScene = showPresScene;
      window.getPresModeState = function () {
        return {
          isPresMode: isPresMode,
          presIdx: presIdx,
          total: getPresList().length
        };
      };

      if (modeLearnBtn) {
        modeLearnBtn.addEventListener('click', function () {
          if (isPresMode) {
            exitPresMode();
          }
        });
      }

      if (modePresBtn) {
        modePresBtn.addEventListener('click', function () {
          if (!isPresMode) {
            enterPresMode(0);
          }
        });
      }

      if (presRehearseBtn) {
        presRehearseBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (!isPresMode) return;
          if (rehearseActive) {
            stopRehearsal(true);
          } else {
            startRehearsal();
          }
        });
      }

      var presJumpGuideBtn = document.getElementById('btn-pres-jump-guide');
      if (presJumpGuideBtn) {
        presJumpGuideBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (!isPresMode) return;
          var list = getPresList();
          var item = list[presIdx];
          var targetCard = (item && item.id) ? getCardByWidgetId(item.id) : getActivePresCard();
          var targetSceneNum = targetCard ? Number(targetCard.getAttribute('data-scene')) : NaN;
          if (isFinite(targetSceneNum) && targetSceneNum >= 1) {
            exitPresMode(targetSceneNum);
            triggerJumpPulse(targetCard, 'anim-jump-highlight', 1500);
            window.requestAnimationFrame(function () {
              if (!isPresMode && targetCard) {
                triggerJumpPulse(targetCard, 'anim-jump-highlight', 1500);
              }
            });
          } else {
            exitPresMode();
          }
        });
      }

      var jumpPresBtns = document.querySelectorAll('.btn-jump-pres');
      for (var jpi = 0; jpi < jumpPresBtns.length; jpi++) {
        jumpPresBtns[jpi].addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var targetPresIdx = Number(this.getAttribute('data-pres-idx'));
          if (!isFinite(targetPresIdx)) return;
          enterPresMode(targetPresIdx, { pauseOnEnter: false });
        });
      }

      function smoothScrollToScene(sceneNum, opts) {
        var targetNum = Math.max(1, Math.min(totalNavScenes, Number(sceneNum) || 1));
        var oldCard = getCardBySceneNum(currentNavScene);
        var oldCtrl = getCtrlForCard(oldCard);
        var targetCard = getCardBySceneNum(targetNum);
        if (oldCtrl && oldCtrl !== getCtrlForCard(targetCard) && typeof oldCtrl.pauseStage === 'function') {
          oldCtrl.pauseStage();
        }
        syncNavPill(targetNum);
        if (!targetCard) return;

        var targetHost = targetCard.querySelector('div[id]');
        if (targetHost && targetHost.id) {
          window.ensureSceneMounted(targetHost.id);
        }

        var scrollBehavior = (opts && opts.instant) ? 'instant' : 'smooth';
        if (typeof targetCard.scrollIntoView === 'function') {
          targetCard.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
        }
        if (opts && opts.instant) {
          window.requestAnimationFrame(function () {
            if (!isPresMode && typeof targetCard.scrollIntoView === 'function') {
              targetCard.scrollIntoView({ behavior: 'instant', block: 'center' });
              if (typeof updateScrollUI === 'function') updateScrollUI();
            }
          });
          window.setTimeout(function () {
            if (!isPresMode && typeof targetCard.scrollIntoView === 'function') {
              var r = targetCard.getBoundingClientRect();
              if (r.top < 0 || r.top > (window.innerHeight || 900) * 0.7) {
                targetCard.scrollIntoView({ behavior: 'instant', block: 'center' });
              }
              if (typeof updateScrollUI === 'function') updateScrollUI();
            }
          }, 120);
        }
        window.STORY_BUS.emit('active_scene', targetNum);
        if (typeof updateScrollUI === 'function') {
          updateScrollUI();
        }

        if (scrollStartTimer) {
          window.clearTimeout(scrollStartTimer);
          scrollStartTimer = 0;
        }
        scrollStartTimer = window.setTimeout(function () {
          scrollStartTimer = 0;
          if (isPresMode) return;
          if (targetHost && targetHost.id) {
            window.ensureSceneMounted(targetHost.id);
          }
          var ctrl = getCtrlForCard(targetCard);
          if (ctrl) {
            if (opts && opts.startLastBeat && Array.isArray(ctrl.beats) && ctrl.beats.length > 0 && typeof ctrl.goToBeat === 'function') {
              ctrl.goToBeat(ctrl.beats.length - 1);
            } else if (typeof ctrl.startFirstBeat === 'function') {
              ctrl.startFirstBeat();
            }
            if (typeof ctrl.updateSceneBadge === 'function') ctrl.updateSceneBadge();
          }
        }, 420);

        if (sidebarSyncTimer) {
          window.clearTimeout(sidebarSyncTimer);
          sidebarSyncTimer = 0;
        }
        sidebarSyncTimer = window.setTimeout(function () {
          sidebarSyncTimer = 0;
          if (!isPresMode && typeof updateScrollUI === 'function') {
            updateScrollUI();
          }
        }, 450);
      }

      window.smoothScrollToScene = smoothScrollToScene;

      // Auto advance / step back between scenes in both Presentation Mode & Learning Mode
      window.STORY_BUS.on('slide_scene_done', function (info) {
        if (!info || !info.id) return;
        if (isPresMode) {
          var pList = getPresList();
          if (presIdx < pList.length - 1) {
            showPresScene(presIdx + 1);
          }
          return;
        }
        var host = document.getElementById(info.id);
        var card = host && host.closest ? host.closest('.anim-card[data-scene]') : null;
        var sNum = card ? (Number(card.getAttribute('data-scene')) || currentNavScene) : currentNavScene;
        if (sNum < totalNavScenes) {
          smoothScrollToScene(sNum + 1);
        }
      });

      window.STORY_BUS.on('slide_scene_prev', function (info) {
        if (!info || !info.id) return;
        if (isPresMode) {
          if (presIdx > 0) {
            showPresScene(presIdx - 1, { startLastBeat: true });
          }
          return;
        }
        var host = document.getElementById(info.id);
        var card = host && host.closest ? host.closest('.anim-card[data-scene]') : null;
        var sNum = card ? (Number(card.getAttribute('data-scene')) || currentNavScene) : currentNavScene;
        if (sNum > 1) {
          smoothScrollToScene(sNum - 1, { startLastBeat: true });
        }
      });

      if (navPrevBtn) {
        navPrevBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (isPresMode) {
            if (presIdx > 0) showPresScene(presIdx - 1);
            return;
          }
          var base = findNearestSceneInViewport();
          if (base > 1) smoothScrollToScene(base - 1);
        });
      }
      if (navNextBtn) {
        navNextBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (isPresMode) {
            var pList = getPresList();
            if (presIdx < pList.length - 1) showPresScene(presIdx + 1);
            return;
          }
          var base = findNearestSceneInViewport();
          if (base < totalNavScenes) smoothScrollToScene(base + 1);
        });
      }
      if (navMenuBtn) {
        navMenuBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          buildNavMenu(isPresMode ? 'pres' : 'all63');
          if (navPill) {
            navPill.classList.toggle('menu-open');
            syncNavPill(isPresMode ? (presIdx + 1) : findNearestSceneInViewport());
          }
        });
      }

      document.addEventListener('click', function (e) {
        if (navPill && navPill.classList.contains('menu-open')) {
          if (!e.target || !e.target.closest || !e.target.closest('#anim-nav-pill')) {
            navPill.classList.remove('menu-open');
          }
        }
      });

      // Clicker & keyboard shortcuts: slide-by-slide + scene jump in both modes
      document.addEventListener('keydown', function (e) {
        var tgt = e.target;
        if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)) {
          return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        if (isPresMode) {
          if (e.key === 'Escape') {
            if (rehearseActive) {
              e.preventDefault();
              stopRehearsal(true);
            }
            return;
          }
          var pList = getPresList();
          var pItem = pList[presIdx];
          var pCtrl = pItem ? window.ensureSceneMounted(pItem.id) : null;

          if (e.key === ']' || (e.shiftKey && e.key === 'ArrowRight')) {
            e.preventDefault();
            if (rehearseActive) stopRehearsal(false);
            if (presIdx < pList.length - 1) showPresScene(presIdx + 1);
          } else if (e.key === '[' || (e.shiftKey && e.key === 'ArrowLeft')) {
            e.preventDefault();
            if (rehearseActive) stopRehearsal(false);
            if (presIdx > 0) showPresScene(presIdx - 1);
          } else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') {
            e.preventDefault();
            if (rehearseActive) stopRehearsal(false);
            if (pCtrl && typeof pCtrl.advanceBeat === 'function') {
              pCtrl.advanceBeat();
            } else if (presIdx < pList.length - 1) {
              showPresScene(presIdx + 1);
            }
          } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
            e.preventDefault();
            if (rehearseActive) stopRehearsal(false);
            if (pCtrl && typeof pCtrl.prevBeat === 'function') {
              pCtrl.prevBeat();
            } else if (presIdx > 0) {
              showPresScene(presIdx - 1, { startLastBeat: true });
            }
          }
          return;
        }

        var curScene = findNearestSceneInViewport();
        var curCard = getCardBySceneNum(curScene);
        var curHost = curCard ? curCard.querySelector('div[id]') : null;
        if (curHost && curHost.id) {
          window.ensureSceneMounted(curHost.id);
        }
        var ctrl = getCtrlForCard(curCard);

        if (e.key === ']' || (e.shiftKey && e.key === 'ArrowRight')) {
          e.preventDefault();
          if (curScene < totalNavScenes) smoothScrollToScene(curScene + 1);
        } else if (e.key === '[' || (e.shiftKey && e.key === 'ArrowLeft')) {
          e.preventDefault();
          if (curScene > 1) smoothScrollToScene(curScene - 1);
        } else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          if (ctrl && typeof ctrl.advanceBeat === 'function') {
            ctrl.advanceBeat();
          } else if (curScene < totalNavScenes) {
            smoothScrollToScene(curScene + 1);
          }
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          if (ctrl && typeof ctrl.prevBeat === 'function') {
            ctrl.prevBeat();
          } else if (curScene > 1) {
            smoothScrollToScene(curScene - 1, { startLastBeat: true });
          }
        }
      });

      var themeBtn = document.getElementById('btn-toggle-theme');
      function applyTheme(isLight) {
        document.body.classList.toggle('light-theme', isLight);
        themeBtn.textContent = isLight ? '🌙 暗色模式' : '☀️ 浅色讲义';
        try { localStorage.setItem('pv_study_guide_theme', isLight ? 'light' : 'dark'); } catch (e) {}
      }
      try {
        if (localStorage.getItem('pv_study_guide_theme') === 'light') {
          applyTheme(true);
        }
      } catch (e) {}
      themeBtn.addEventListener('click', function () {
        applyTheme(!document.body.classList.contains('light-theme'));
      });

      // 5. Collapsible Sidebar Toggle
      var sidebarBtn = document.getElementById('btn-toggle-sidebar');
      sidebarBtn.addEventListener('click', function () {
        if (window.innerWidth <= 1080) {
          document.body.classList.toggle('sidebar-open-mobile');
        } else {
          document.body.classList.toggle('sidebar-collapsed');
        }
      });

      // 6. Reading Progress Bar, Live Scrollspy & HUD Sync
      var progressBar = document.getElementById('reading-progress');
      var sidebarEl = document.getElementById('toc-sidebar');
      var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-link'));
      var headings = tocLinks.map(function (a) {
        return document.getElementById(a.getAttribute('data-target'));
      }).filter(Boolean);
      var lastActiveTocId = '';

      function updateScrollUI() {
        if (isPresMode) return;
        var docEl = document.documentElement;
        var scrollTop = window.scrollY || docEl.scrollTop || 0;
        var maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
        if (progressBar) {
          progressBar.style.width = Math.min(100, (scrollTop / maxScroll) * 100).toFixed(2) + '%';
        }

        var currentId = headings.length ? headings[0].id : '';
        var offset = scrollTop + 140;
        for (var i = 0; i < headings.length; i++) {
          if (headings[i].offsetTop <= offset) {
            currentId = headings[i].id;
          } else {
            break;
          }
        }
        var activeTocLink = null;
        tocLinks.forEach(function (link) {
          var isMatch = link.getAttribute('data-target') === currentId;
          link.classList.toggle('active', isMatch);
          if (isMatch) activeTocLink = link;
        });

        if (currentId && currentId !== lastActiveTocId) {
          lastActiveTocId = currentId;
          if (activeTocLink) {
            smoothCenterInContainer(sidebarEl, activeTocLink);
            triggerJumpPulse(activeTocLink, 'toc-jump-pulse', 650);
          }
        }

        updateConstraintHUD();
        syncNavPill(findNearestSceneInViewport());
      }

      // 7. Cross-DOM Portal FX Engine (Sidebar C1..C12 <-> #w-socp-616-blueprint Canvas)
      (function initSocpPortalFX() {
        var portalLayer = document.getElementById('portal-fx-layer');
        if (!portalLayer || !window.STORY_BUS) return;

        var CID_BLOCK_MAP = {
          C4:  { blockIdx: 1, fx: 0.22, fy: 0.21, color: '#38bdf8' },
          C8:  { blockIdx: 1, fx: 0.22, fy: 0.21, color: '#38bdf8' },
          C10: { blockIdx: 1, fx: 0.22, fy: 0.21, color: '#38bdf8' },
          C1:  { blockIdx: 2, fx: 0.19, fy: 0.29, color: '#ef5350' },
          C2:  { blockIdx: 2, fx: 0.19, fy: 0.29, color: '#ef5350' },
          C3:  { blockIdx: 2, fx: 0.19, fy: 0.29, color: '#ef5350' },
          C9:  { blockIdx: 2, fx: 0.19, fy: 0.29, color: '#ef5350' },
          C11: { blockIdx: 3, fx: 0.22, fy: 0.37, color: '#c084fc' },
          C5:  { blockIdx: 4, fx: 0.50, fy: 0.54, color: '#5eead4' },
          C7:  { blockIdx: 4, fx: 0.50, fy: 0.54, color: '#5eead4' },
          C6:  { blockIdx: 5, fx: 0.69, fy: 0.76, color: '#5eead4' }
        };

        var S68_PORTAL_MAP = {
          O5:  { blockIdx: 101, fx: 0.50, fy: 0.23, color: '#22d3ee' },
          O6:  { blockIdx: 101, fx: 0.50, fy: 0.23, color: '#22d3ee' },
          C7:  { blockIdx: 102, fx: 0.42, fy: 0.25, color: '#5eead4' },
          C8:  { blockIdx: 103, fx: 0.50, fy: 0.33, color: '#38bdf8' },
          C9:  { blockIdx: 103, fx: 0.50, fy: 0.33, color: '#38bdf8' },
          C10: { blockIdx: 103, fx: 0.50, fy: 0.33, color: '#38bdf8' },
          C11: { blockIdx: 104, fx: 0.72, fy: 0.27, color: '#f7b731' },
          O7:  { blockIdx: 104, fx: 0.72, fy: 0.27, color: '#f7b731' }
        };

        var lastBlockFireTs = {};

        function getSocpCanvas(preferredEl) {
          var c = preferredEl ? preferredEl : document.querySelector('#w-socp-616-blueprint canvas');
          if (!c || typeof c.getBoundingClientRect !== 'function') return null;
          var r = c.getBoundingClientRect();
          if (r.width < 40 || r.height < 40) return null;
          if (r.bottom < 0 || r.top > (window.innerHeight || 900)) return null;
          if (r.right < 0 || r.left > (window.innerWidth || 1440)) return null;
          return { el: c, rect: r };
        }

        function pulseHudItem(item, color) {
          if (!item) return;
          item.style.setProperty('--portal-col', color || '#f7b731');
          item.classList.add('portal-pulse');
          window.setTimeout(function () {
            item.classList.remove('portal-pulse');
          }, 520);
        }

        function spawnImpactRing(x, y, color) {
          var ring = document.createElement('div');
          ring.className = 'portal-impact-ring';
          ring.style.setProperty('--portal-col', color);
          ring.style.left = x.toFixed(1) + 'px';
          ring.style.top = y.toFixed(1) + 'px';
          portalLayer.appendChild(ring);
          var t0 = performance.now();
          var dur = 240;
          function tickRing(now) {
            var u = Math.min(1, (now - t0) / dur);
            var sc = 0.45 + 1.55 * (1 - Math.pow(1 - u, 3));
            ring.style.transform = 'scale(' + sc.toFixed(3) + ')';
            ring.style.opacity = (1 - u).toFixed(3);
            if (u < 1) {
              window.requestAnimationFrame(tickRing);
            } else if (ring.parentNode) {
              ring.parentNode.removeChild(ring);
            }
          }
          window.requestAnimationFrame(tickRing);
        }

        function launchSingleMeteor(cid, direction, dstX, dstY, color, delayMs) {
          var hudItem = document.querySelector('#hud-list .hud-item[data-constraint="' + cid + '"]')
            || document.querySelector('#hud-obj-list .hud-item[data-obj="' + cid + '"]');
          var vw = window.innerWidth || 1440;
          var vh = window.innerHeight || 900;
          var hudX = vw - 28;
          var hudY = 72;
          var labelText = cid;
          var impactPulseEl = null;

          function findVisibleHudToggle() {
            var ids = ['#hud-toggle', '#pres-hud-toggle', '#btn-toggle-hud-top', '#btn-toggle-hud'];
            for (var bi = 0; bi < ids.length; bi++) {
              var btn = document.querySelector(ids[bi]);
              if (!btn || typeof btn.getBoundingClientRect !== 'function') continue;
              var br = btn.getBoundingClientRect();
              if (br.width > 4 && br.height > 4 && br.right > 0 && br.left < vw && br.bottom > 0 && br.top < vh) {
                return { el: btn, rect: br };
              }
            }
            return null;
          }

          if (hudItem) {
            var lblEl = hudItem.querySelector('.hud-label');
            if (lblEl && lblEl.textContent) {
              labelText = lblEl.textContent.trim().slice(0, 12);
            }
            var hr = hudItem.getBoundingClientRect();
            var isSidebarVisible = hr.width > 10 && hr.height > 10 && hr.right > 0 && hr.left < vw;
            if (isSidebarVisible) {
              var hudListParent = hudItem.closest('.hud-scroll-body') || hudItem.closest('#hud-list');
              var sr = hudListParent ? hudListParent.getBoundingClientRect() : null;
              if (sr && sr.height > 20 && (hr.top < sr.top || hr.bottom > sr.bottom)) {
                if (typeof hudItem.scrollIntoView === 'function') {
                  hudItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
                hudX = hr.left + Math.min(48, hr.width * 0.35);
                hudY = Math.max(Math.max(16, sr.top + 14), Math.min(Math.min(vh - 16, sr.bottom - 14), hr.top + hr.height * 0.5));
                impactPulseEl = hudItem;
              } else if (hr.bottom > 0 && hr.top < vh) {
                hudX = hr.left + Math.min(48, hr.width * 0.35);
                hudY = hr.top + hr.height * 0.5;
                impactPulseEl = hudItem;
              } else {
                var togA = findVisibleHudToggle();
                if (togA) {
                  hudX = togA.rect.left + togA.rect.width * 0.5;
                  hudY = togA.rect.top + togA.rect.height * 0.5;
                  impactPulseEl = togA.el;
                }
              }
            } else {
              var togB = findVisibleHudToggle();
              if (togB) {
                hudX = togB.rect.left + togB.rect.width * 0.5;
                hudY = togB.rect.top + togB.rect.height * 0.5;
                impactPulseEl = togB.el;
              }
            }
          } else {
            var togC = findVisibleHudToggle();
            if (togC) {
              hudX = togC.rect.left + togC.rect.width * 0.5;
              hudY = togC.rect.top + togC.rect.height * 0.5;
              impactPulseEl = togC.el;
            }
          }

          var isOut = direction === 'out';
          var sx = isOut ? dstX : hudX;
          var sy = isOut ? dstY : hudY;
          var ex = isOut ? hudX : dstX;
          var ey = isOut ? hudY : dstY;
          var ctrlX = 0.5 * (sx + ex);
          var ctrlY = Math.min(sy, ey) - Math.max(46, Math.abs(ex - sx) * 0.14);

          window.setTimeout(function () {
            if (!isOut && hudItem) pulseHudItem(hudItem, color);

            var badge = document.createElement('div');
            badge.className = 'portal-meteor-badge';
            badge.style.setProperty('--portal-col', color);
            var cidSpan = document.createElement('span');
            cidSpan.className = 'portal-meteor-cid';
            cidSpan.textContent = cid;
            var txtSpan = document.createElement('span');
            txtSpan.textContent = labelText;
            badge.appendChild(cidSpan);
            badge.appendChild(txtSpan);
            portalLayer.appendChild(badge);

            var trails = [];
            for (var ti = 0; ti < 3; ti++) {
              var tr = document.createElement('div');
              tr.className = 'portal-meteor-trail';
              tr.style.setProperty('--portal-col', color);
              portalLayer.appendChild(tr);
              trails.push(tr);
            }

            var t0 = performance.now();
            var dur = 640;

            function bez(u) {
              var inv = 1 - u;
              return {
                x: inv * inv * sx + 2 * inv * u * ctrlX + u * u * ex,
                y: inv * inv * sy + 2 * inv * u * ctrlY + u * u * ey
              };
            }

            function cleanup() {
              if (badge.parentNode) badge.parentNode.removeChild(badge);
              for (var k = 0; k < trails.length; k++) {
                if (trails[k].parentNode) trails[k].parentNode.removeChild(trails[k]);
              }
            }

            function step(now) {
              var rawU = Math.min(1, (now - t0) / dur);
              var u = rawU < 0.5
                ? 4 * rawU * rawU * rawU
                : 1 - Math.pow(-2 * rawU + 2, 3) / 2;
              var pt = bez(u);
              var scale = isOut ? (0.62 + 0.38 * u) : (1.02 - 0.44 * u);
              var op = rawU > 0.84 ? (1 - (rawU - 0.84) / 0.16) : Math.min(1, rawU / 0.12);

              badge.style.transform = 'translate3d(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + scale.toFixed(3) + ')';
              badge.style.opacity = Math.max(0, op).toFixed(3);

              for (var k = 0; k < trails.length; k++) {
                var tu = Math.max(0, u - (k + 1) * 0.065);
                var tpt = bez(tu);
                var tOp = Math.max(0, (1 - rawU * 0.85) * (0.62 - k * 0.16));
                var tSc = Math.max(0.25, 1.0 - k * 0.24);
                trails[k].style.transform = 'translate3d(' + tpt.x.toFixed(1) + 'px,' + tpt.y.toFixed(1) + 'px,0) scale(' + tSc.toFixed(2) + ')';
                trails[k].style.opacity = tOp.toFixed(3);
              }

              if (rawU < 1) {
                window.requestAnimationFrame(step);
              } else {
                cleanup();
                spawnImpactRing(ex, ey, color);
                if (isOut && impactPulseEl) pulseHudItem(impactPulseEl, color);
              }
            }

            window.requestAnimationFrame(step);
            // Hard safety cleanup at 700ms so zero DOM nodes ever leak
            window.setTimeout(cleanup, 700);
          }, delayMs || 0);
        }

        function handlePortalPayload(payload, bypassDedup) {
          if (!payload || !Array.isArray(payload.cids) || !payload.cids.length) return;
          var target = getSocpCanvas(payload.canvasEl);
          if (!target) return;

          var now = performance.now();
          var dedupKey = (payload.sceneKey || 'socp') + ':' + String(payload.blockIdx || 0) + ':' + String(payload.direction || 'in');
          if (!bypassDedup && lastBlockFireTs[dedupKey] && (now - lastBlockFireTs[dedupKey] < 1600)) {
            return;
          }
          lastBlockFireTs[dedupKey] = now;

          var r = target.rect;
          var fx = typeof payload.targetFracX === 'number' ? payload.targetFracX : 0.5;
          var fy = typeof payload.targetFracY === 'number' ? payload.targetFracY : 0.5;
          var dstX = r.left + r.width * fx;
          var dstY = r.top + r.height * fy;
          var col = payload.color || '#38bdf8';
          var dir = payload.direction || 'in';

          for (var i = 0; i < payload.cids.length; i++) {
            launchSingleMeteor(payload.cids[i], dir, dstX, dstY, col, i * 68);
          }
        }

        var attachedAt = performance.now();
        window.STORY_BUS.on('socp_portal_launch', function (payload) {
          if (performance.now() - attachedAt < 120) return;
          handlePortalPayload(payload, false);
        });

        window.__tryPortalLaunchCid = function (cid) {
          var s68Spec = S68_PORTAL_MAP[cid];
          if (s68Spec) {
            var s68Target = getSocpCanvas(document.querySelector('#w-sec33-09-socp-pipeline canvas'));
            if (s68Target) {
              handlePortalPayload({
                sceneKey: 's68',
                blockIdx: s68Spec.blockIdx,
                direction: 'in',
                cids: [cid],
                targetFracX: s68Spec.fx,
                targetFracY: s68Spec.fy,
                color: s68Spec.color,
                canvasEl: s68Target.el
              }, true);
              return true;
            }
          }
          var spec = CID_BLOCK_MAP[cid];
          if (!spec) return false;
          var target = getSocpCanvas(document.querySelector('#w-socp-616-blueprint canvas'));
          if (!target) return false;
          handlePortalPayload({
            sceneKey: 'socp',
            blockIdx: spec.blockIdx,
            direction: 'in',
            cids: [cid],
            targetFracX: spec.fx,
            targetFracY: spec.fy,
            color: spec.color,
            canvasEl: target.el
          }, true);
          return true;
        };

        window.__launchHudFlyIn = function (cid, canvasEl, fx, fy, color, delayMs) {
          if (!cid || !canvasEl || typeof canvasEl.getBoundingClientRect !== 'function') return;
          var r = canvasEl.getBoundingClientRect();
          if (r.width < 20 || r.height < 20) return;
          if (r.bottom < 0 || r.top > (window.innerHeight || 900)) return;
          if (r.right < 0 || r.left > (window.innerWidth || 1440)) return;
          var normX = typeof fx === 'number' ? fx : 0.5;
          var normY = typeof fy === 'number' ? fy : 0.5;
          var srcX = r.left + r.width * normX;
          var srcY = r.top + r.height * normY;
          launchSingleMeteor(cid, 'out', srcX, srcY, color || '#38bdf8', delayMs || 0);
        };
      })();

      var scrollRaf = 0;
      window.addEventListener('scroll', function () {
        if (!scrollRaf) {
          scrollRaf = window.requestAnimationFrame(function () {
            scrollRaf = 0;
            updateScrollUI();
          });
        }
      }, { passive: true });
      window.addEventListener('resize', function () {
        if (isPresMode) {
          var pCard = getActivePresCard();
          var pCtrl = getCtrlForCard(pCard);
          if (pCtrl && typeof pCtrl.resizeToFit === 'function') {
            pCtrl.resizeToFit(getPresAvailHeight());
          }
          return;
        }
        syncHudVisibility();
      });
      updateScrollUI();

      // 8. Dismiss full-screen loading mask once fonts & first canvas frame are ready
      (function setupLoadingMaskDismiss() {
        var maskEl = document.getElementById('page-loading-mask');
        if (!maskEl) return;
        var dismissed = false;
        function dismissLoadingMask() {
          if (dismissed) return;
          dismissed = true;
          maskEl.classList.add('is-hidden');
          window.setTimeout(function () {
            if (maskEl && maskEl.parentNode) {
              maskEl.style.display = 'none';
            }
          }, 380);
        }
        var statusEl = document.getElementById('page-loading-status');
        if (statusEl) {
          statusEl.textContent = '正在初始化首屏动画…';
        }
        var fontsReady = (document.fonts && document.fonts.ready)
          ? Promise.race([
              document.fonts.ready,
              new Promise(function (resolve) { window.setTimeout(resolve, 400); })
            ])
          : Promise.resolve();
        fontsReady.then(function () {
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(dismissLoadingMask);
          });
        });
        window.addEventListener('load', dismissLoadingMask, { once: true });
        window.setTimeout(dismissLoadingMask, 6000);
      })();
    });
  </script>
</body>
</html>
"""


def main() -> None:
    md_text = MD_PATH.read_text(encoding="utf-8")
    raw_html, display_maths, display_eq_slugs, inline_maths, anim_ids = (
        convert_markdown_with_math_protection(md_text)
    )
    body_html, toc_html, scenes_meta, disp_eq_numbers = enhance_html_and_build_toc(
        raw_html, anim_ids
    )
    body_html, toc_html, hud_items_html, obj_hud_items_html = restore_math_anims_and_hud(
        body_html,
        toc_html,
        display_maths,
        display_eq_slugs,
        disp_eq_numbers,
        inline_maths,
        scenes_meta,
    )

    katex_inlined_css = build_inlined_katex_css()

    bundle_obj = json.loads(BUNDLE_PATH.read_text(encoding="utf-8"))
    bundle_json = safe_inline_script(
        json.dumps(bundle_obj, ensure_ascii=False, separators=(",", ":"))
    )
    scenes_meta_json = safe_inline_script(
        json.dumps(scenes_meta, ensure_ascii=False, separators=(",", ":"))
    )
    audio_manifest_obj = (
        json.loads(AUDIO_MANIFEST_PATH.read_text(encoding="utf-8"))
        if AUDIO_MANIFEST_PATH.exists()
        else {}
    )
    for scene_entries in audio_manifest_obj.get("scenes", {}).values():
        entries_iter = (
            scene_entries
            if isinstance(scene_entries, list)
            else scene_entries.values() if isinstance(scene_entries, dict) else []
        )
        for entry in entries_iter:
            if isinstance(entry, dict) and entry.get("file"):
                mp3_p = DOCS_DIR / entry["file"]
                if mp3_p.exists():
                    entry["v"] = hashlib.sha256(mp3_p.read_bytes()).hexdigest()[:8]
    audio_manifest_json = safe_inline_script(
        json.dumps(audio_manifest_obj, ensure_ascii=False, separators=(",", ":"))
    )

    katex_js = safe_inline_script(
        KATEX_JS_PATH.read_text(encoding="utf-8") if KATEX_JS_PATH.exists() else ""
    )
    math_canvas_js = safe_inline_script(
        MATH_CANVAS_PATH.read_text(encoding="utf-8") if MATH_CANVAS_PATH.exists() else ""
    )
    pres_mode_config_js = safe_inline_script(
        PRES_MODE_CONFIG_PATH.read_text(encoding="utf-8") if PRES_MODE_CONFIG_PATH.exists() else ""
    )
    scene_studio_blocks = [
        f"  <script>\n    {safe_inline_script(p.read_text(encoding='utf-8'))}\n  </script>"
        for p in (sorted(SCENES_DIR.glob("*.js")) if SCENES_DIR.exists() else [])
    ]
    scene_studio_scripts = "\n".join(scene_studio_blocks)

    final_html = (
        HTML_TEMPLATE
        .replace("__KATEX_INLINED_CSS__", katex_inlined_css)
        .replace("__TOC_HTML__", toc_html)
        .replace("__BODY_HTML__", body_html)
        .replace("__HUD_ITEMS_HTML__", hud_items_html)
        .replace("__OBJ_HUD_ITEMS_HTML__", obj_hud_items_html)
        .replace("__ATLAS_DATA_JSON__", bundle_json)
        .replace("__SCENES_META_JSON__", scenes_meta_json)
        .replace("__PRES_AUDIO_MANIFEST_JSON__", audio_manifest_json)
        .replace("__KATEX_JS__", katex_js)
        .replace("__MATH_CANVAS_JS__", math_canvas_js)
        .replace("__PRES_MODE_CONFIG_JS__", pres_mode_config_js)
        .replace("__SCENE_STUDIO_SCRIPTS__", scene_studio_scripts)
    )

    OUT_PATH.write_text(final_html, encoding="utf-8")
    size_bytes = OUT_PATH.stat().st_size
    size_mb = size_bytes / (1024 * 1024)
    print(
        f"Generated {OUT_PATH} ({size_bytes:,} bytes / {size_mb:.2f} MB) | "
        f"scenes={len(scenes_meta)}, objectives={len(OBJECTIVE_STAGES_SPEC)}, constraints={len(CONSTRAINTS_SPEC)}, "
        f"display_math={len(display_maths)}, inline_math={len(inline_maths)}"
    )


if __name__ == "__main__":
    main()
