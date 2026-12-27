#!/usr/bin/env python3
"""
Build the 100% Pure-Animation Offline Portable Single-File HTML Study Guide:
  docs/study_guide.md
  + scripts/html_atlas/{real_data_bundle.json, prepare_katex_offline.py, widgets_*.js}
  -> docs/study_guide.html

Features:
- ZERO static <img> tags (pure HiDPI Canvas animations for all 46 scenes)
- ZERO external URLs (100% pre-rendered KaTeX + Base64 .woff2 fonts)
- Floating 12-Constraint Progressive Unlock HUD (#constraint-hud)
- 46-Scene Documentary Scrubber + Cinema Autoplay + IntersectionObserver auto-play
"""

from __future__ import annotations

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
SCENES_DIR = ATLAS_DIR / "scenes"

if str(ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(ROOT / "scripts"))

from html_atlas.prepare_katex_offline import (
    build_inlined_katex_css,
    prerender_formulas,
)

WIDGET_FILES = [
    ATLAS_DIR / "widgets_ch0_ch1.js",
    ATLAS_DIR / "widgets_ch2_vol.js",
    ATLAS_DIR / "widgets_ch2_fhs.js",
    ATLAS_DIR / "widgets_ch3_ch5.js",
    ATLAS_DIR / "widgets_extra_ch0_ch2.js",
    ATLAS_DIR / "widgets_extra_ch2_ch5.js",
    ATLAS_DIR / "widgets_extra_or_geo.js",
]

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
    ("O4", "名义完整目标", r"+\,\alpha c_t^\top(u_t^\pm + 0.80\,u_{t+1}^\pm) + \text{roll}", "+三重摩擦"),
    ("O5", "极小极大分布鲁棒", r"\min_x \sup_{Q \in \mathcal{B}_{\tilde{\rho}}(\hat{P})}[\text{CVaR}^Q] + \text{摩擦}", "+对抗分布球"),
    ("O6", "强对偶范数惩罚", r"+\,\rho(\|x_t\|_2 + 0.80\,\|x_{t+1}\|_2)", "+尖点锁零"),
    ("O7", "上境图纯线性目标", r"\min\; c^\top y \;\;(\rho t_1 + 0.80\rho t_2)", "标准 SOCP"),
]

SCENE_TITLES: dict[str, str] = {
    "w-sec00-insurer-story-hook": "开场情景：中国人寿 1 亿元与低利率红利息差",
    "w-sfisf-fvoci-lockin": "政策与会计锁仓：为何现货不能卖",
    "w-dilemma-seesaw": "一亿元的两难",
    "w-etf-treemap": "两只篮子的成分",
    "w-daily-1500-pipeline": "每日 15:00 全系统闭环流水线",
    "w-exdiv-tr": "除息日的假暴跌",
    "w-logret-add": "对数收益可相加",
    "w-short-basis-drift": "做空与基差漂移",
    "w-cont-compound": "连续复利的极限",
    "w-backwardation-bleed": "贴水收敛的失血",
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
    "w-chronos-lora-concepts": "Chronos-2 与 LoRA 核心概念：分块、注意力、低秩分解与分位数",
    "w-chronos-nn": "Chronos-2 LoRA 预测",
    "w-engines-covariates": "三引擎与 11 协变量",
    "w-walkforward-timeline-oos": "9 折滚动微调与 538 日零泄漏样本外",
    "w-q9-vs-s300": "9 个分位点不够用",
    "w-t5-norm-wash": "事前标尺防洗白",
    "w-fhs-pipeline-6scen": "六情景生成管线",
    "w-deep-itm-iv": "深度实值的波动率",
    "w-bs-repricing-matrix": "情景变成矩阵",
    "w-cvar-laser": "CVaR 线性化：Rockafellar–Uryasev 定理",
    "w-sec32-00-decision-horizon": "4 个核心决策变量与两期 10 日滚动时间轴",
    "w-constraint-sculptor": "30% 保证金预算与二维凸可行域",
    "w-margin-l1-poly": "L1 绝对换手拆分与非负互补性",
    "w-t6-roll-coupling": "T-6 短视的双倍费",
    "w-two-stage-receding-horizon": "两期滚动规划：当期执行与次期影子",
    "w-sec33-01-empirical-cloud": "经验分布 P̂：300 个等权情景与有限样本噪声",
    "w-sec33-02-transport-plan": "Wasserstein-1 距离：3 点运输问题手算 W₁ = 0.0025",
    "w-sec33-04-cauchy-schwarz": "最坏扰动方向：单点扰动 δ 绕圆一周与 Cauchy–Schwarz 上界",
    "w-sec33-03-ball-tail-20x": "分布球与尾部集中：ρ = ρ̃/(1−β) = 20 × 0.0025 = 0.05",
    "w-sec33-05-duality-collapse": "强对偶：无穷多个分布坍缩为一项 ρ‖x‖₂",
    "w-sec33-05b-two-period-dro": "推广到两期目标：四维斜边、三角拆耦与原点尖点保护",
    "w-sec33-06-kink-vs-parabola": "一维对比：平方惩罚必漂移，绝对值尖点锁零（次梯度）",
    "w-sec33-07-kkt-disk-gate": "二维零点门控：次微分圆盘与 KKT 条件",
    "w-sec33-08-epigraph-cone": "上境图改写与三维二阶锥 Q³：从 LP 到 SOCP",
    "w-sec33-09-socp-pipeline": "全流程：原始极小极大问题五步化为标准 SOCP",
    "w-master-socp-objective": "完整两期 DRO-CVaR 目标函数总装配",
    "w-socp-616-blueprint": "608×616 块稀疏 SOCP 矩阵与 Schur 补",
    "w-kkt-hysteresis": "不对称滞回执行带与高频换手抑制",
    "w-vss-umbrella": "随机规划价值：WS ≤ RP ≤ EEV",
    "w-sec51-regimes-oos": "历史考场：1,995 日四大周期与 538 日严格样本外",
    "w-qlike-cliff": "QLIKE 不对称悬崖",
    "w-pbo-dsr-concepts": "防过拟合统计量定义：多重检验偏差、CSCV-Logit 与折减夏普 (DSR)",
    "w-cscv-pbo-shuffle": "过拟合概率检验",
    "w-backtest-replay": "八年全周期回放",
    "w-second-half-gating": "后半期逐次拦截解剖",
    "w-ablation-vss-regimes": "消融阶梯与四周期",
    "w-two-asset-synergy-ih-if": "双工具分工与 IH 胜过 IF 的实证",
    "w-plateau-capacity": "参数高原与容量",
    "w-vrp-cost-stress": "VRP 溢价自适应替代与双倍成本压测",
    "w-sec54-five-stage-finale": "全书收官：五阶段研究闭环与核心成绩单",
}


def safe_inline_script(text: str) -> str:
    """Prevent premature </script> termination inside inline <script> blocks."""
    return text.replace("</script>", "<\\/script>").replace("</SCRIPT>", "<\\/SCRIPT>")


def rewrite_prose_figure_refs(text: str) -> str:
    """Rewrite static figure references in prose for pure-animation HTML."""
    text = re.sub(r"综上(?:可见)?\s*[（(]\s*见图\s*[\d–\-~,、与和\s]+\s*[）)]", "综上可见", text)
    text = re.sub(r"下面(?:结合|对照|我们用)图\s*\d+[^。：\n]*[。：]", "", text)
    text = re.sub(r"[（(]\s*[^（）()\n]*?见图\s*[\d–\-~,、与和\s]+\s*[）)]", "", text)
    text = re.sub(r"[（(]\s*图\s*\d+(?:\s*[–\-~,、与和]\s*(?:图\s*)?\d+)*\s*[）)]", "", text)
    text = re.sub(r"如图\s*[\d–\-~,、与和\s]+所示", "如下方动画所示", text)
    text = re.sub(r"见图\s*[\d–\-~,、与和\s]+", "见下方动画", text)
    text = re.sub(r"图\s*\d+\s*[与和–\-~至到]\s*(?:图\s*)?\d+", "下方动画", text)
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
) -> tuple[str, list[str], list[str], list[str]]:
    """
    Strip static figure embeds, protect $$...$$, $...$, <!-- ANIM:id -->,
    and <!-- CONSTRAINT:Ck --> markers before mistune conversion.
    """
    display_maths: list[str] = []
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

    def _sub_display(match: re.Match[str]) -> str:
        idx = len(display_maths)
        display_maths.append(match.group(1))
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
    protected = re.sub(r"\$\$(.*?)\$\$", _sub_display, protected, flags=re.DOTALL)
    protected = re.sub(r"(?<!\\)\$([^\n$]+?)(?<!\\)\$", _sub_inline, protected)
    protected = rewrite_prose_figure_refs(protected)
    # Fix CJK-punctuation-adjacent **“...”** bold where CommonMark flanking rules fail
    protected = re.sub(r"\*\*([^\n*]+?)\*\*", r"<strong>\1</strong>", protected)

    md_parser = mistune.create_markdown(escape=False, plugins=["table"])
    raw_html = md_parser(protected)
    return raw_html, display_maths, inline_maths, anim_ids


def enhance_html_and_build_toc(
    raw_html: str,
    anim_ids: list[str],
) -> tuple[str, str, list[dict[str, object]]]:
    """
    Post-process HTML with BeautifulSoup:
    - Assign deterministic IDs to h1/h2/h3/h4 and extract TOC items (h2/h3)
    - Wrap <table> in <div class="table-wrap">
    - Ensure 0 <img> tags remain
    - Assign scene metadata (chapter 0..5, scene 1..46)
    """
    soup = BeautifulSoup(raw_html, "html.parser")

    toc_items: list[tuple[str, str, str]] = []
    current_chapter = 0
    heading_chapters: dict[str, int] = {}

    for sec_counter, tag in enumerate(soup.find_all(["h1", "h2", "h3", "h4"]), start=1):
        sec_id = f"sec-{sec_counter}"
        tag["id"] = sec_id
        text = tag.get_text(" ", strip=True)
        if tag.name == "h2":
            m_ch = re.match(r"^(?:第\s*)?(\d+)", text)
            if m_ch:
                current_chapter = int(m_ch.group(1))
        heading_chapters[sec_id] = current_chapter
        if tag.name in ("h2", "h3"):
            toc_items.append((tag.name, sec_id, text))

    anim_chapters: dict[int, int] = {}
    active_ch = 0
    for el in soup.descendants:
        if getattr(el, "name", None) == "h2" and el.get("id") in heading_chapters:
            active_ch = heading_chapters[el["id"]]
        elif isinstance(el, str) and "XKANIMMOUNTX" in el:
            for m in re.finditer(r"XKANIMMOUNTX(\d+)X", el):
                anim_chapters[int(m.group(1))] = active_ch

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

    return str(soup), "\n".join(toc_html_parts), scenes_meta


def restore_math_anims_and_hud(
    body_html: str,
    toc_html: str,
    display_maths: list[str],
    inline_maths: list[str],
    scenes_meta: list[dict[str, object]],
) -> tuple[str, str, str, str]:
    """Pre-render all formulas (body, TOC, 12 constraints, and 7 objective stages) via offline KaTeX."""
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

    for idx, r_html in enumerate(rendered_display):
        token = f"XKMATHDISPX{idx}X"
        body_html = body_html.replace(token, f'<div class="math-display">{r_html}</div>')
        toc_html = toc_html.replace(token, r_html)

    for idx, r_html in enumerate(rendered_inline):
        token = f"XKMATHINLX{idx}X"
        body_html = body_html.replace(token, r_html)
        toc_html = toc_html.replace(token, r_html)

    for idx, meta in enumerate(scenes_meta):
        token = f"XKANIMMOUNTX{idx}X"
        scene_num = meta["scene"]
        scene_id = meta["id"]
        wid = str(meta["widgetId"])
        ch = meta["chapter"]
        div_html = (
            f'<div class="anim-card" data-scene="{scene_num}" data-chapter="{ch}" id="{scene_id}">'
            f'<button type="button" class="anim-pres-btn" data-pres-scene="{scene_num}" '
            f'title="从本幕进入全屏放映">▶ 放映</button>'
            f'<div id="{html.escape(wid, quote=True)}"></div></div>'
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
            f'data-target="c-{cid}">'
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
            f'data-target="o-{oid}">'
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
      --bg-topbar: rgba(15, 20, 30, 0.94);
      --bg-hud: rgba(17, 23, 34, 0.90);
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
      --bg-topbar: rgba(248, 250, 252, 0.94);
      --bg-hud: rgba(255, 255, 255, 0.94);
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
      backdrop-filter: blur(12px);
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
    }

    .math-display {
      position: relative;
      overflow-x: auto;
      overflow-y: hidden;
      padding: 10px 12px;
      margin: 14px 0;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 10px;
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

    #content tbody tr:nth-child(even) { background: var(--table-stripe); }
    #content tbody tr:hover { background: var(--table-hover); }

    /* Global CSS Clutter Shield & Sleek Interactive Cards */
    .anim-card {
      position: relative;
      margin: 26px 0 30px;
      min-height: 80px;
      scroll-margin-top: calc(var(--topbar-h) + 18px);
      border-radius: 14px;
      transition: box-shadow 0.25s ease;
    }

    .anim-pres-btn {
      position: absolute;
      top: 10px;
      right: 46px;
      z-index: 20;
      background: rgba(15, 23, 42, 0.78);
      color: #f8fafc;
      border: 1px solid rgba(247, 183, 49, 0.34);
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 11.5px;
      font-weight: 600;
      line-height: 1.3;
      cursor: pointer;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease, border-color 0.2s ease, color 0.2s ease;
      font-family: inherit;
    }

    .anim-card:hover .anim-pres-btn,
    .anim-pres-btn:focus-visible {
      opacity: 0.62;
      pointer-events: auto;
    }

    .anim-pres-btn:hover {
      opacity: 0.95;
      border-color: var(--accent);
      color: var(--accent);
    }

    .anim-card.in-view {
      box-shadow: 0 0 0 1px rgba(247, 183, 49, 0.20);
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

    .cinema-subtitle {
      position: relative;
      padding: 10px 16px 14px;
      min-height: 44px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      background: rgba(11, 15, 25, 0.96);
      color: #f1f5f9;
      font-size: 13px;
      line-height: 1.48;
      text-align: center;
      white-space: normal;
      overflow-wrap: anywhere;
      pointer-events: none;
    }

    body.light-theme .cinema-subtitle {
      background: #0f172a;
      color: #f8fafc;
      border-top-color: rgba(255, 255, 255, 0.08);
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
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      background: rgba(148, 163, 184, 0.18);
      cursor: pointer;
      z-index: 25;
      transition: height 0.15s ease;
    }

    .cinema-progress:hover {
      height: 4px;
    }

    .cinema-progress-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, var(--accent-blue), var(--accent));
      pointer-events: none;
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
      backdrop-filter: blur(14px);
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
      border-color: #22d3ee;
      box-shadow: 0 0 0 1px #22d3ee, 0 0 14px rgba(34, 211, 238, 0.28);
    }

    .obj-item.unlocked {
      border-color: rgba(34, 211, 238, 0.45);
      background: rgba(34, 211, 238, 0.06);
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
    /* Pure Fullscreen Presentation Mode (Zero Prose, Stealth Controls)      */
    /* ===================================================================== */
    #pres-hud,
    #pres-edge-prev,
    #pres-edge-next,
    #pres-beat-hint {
      display: none;
    }

    body.presentation-mode,
    body.light-theme.presentation-mode {
      background: #04070d !important;
      color: #f8fafc !important;
      overflow: hidden !important;
      height: 100vh !important;
      width: 100vw !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    body.presentation-mode .topbar,
    body.presentation-mode #toc-sidebar,
    body.presentation-mode #constraint-hud,
    body.presentation-mode #reading-progress {
      display: none !important;
    }

    body.presentation-mode .layout-shell,
    body.presentation-mode .main-wrap,
    body.presentation-mode #content {
      display: block !important;
      transform: none !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      max-width: none !important;
      min-height: 0 !important;
      height: auto !important;
      background: transparent !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }

    body.presentation-mode #content {
      font-size: 0 !important;
      line-height: 0 !important;
      color: transparent !important;
    }

    body.presentation-mode #content > :not(.anim-card.pres-active) {
      display: none !important;
    }

    body.presentation-mode .anim-card.pres-active {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      margin: 0 !important;
      padding: 16px 48px 18px !important;
      box-sizing: border-box !important;
      background: #04070d !important;
      z-index: 9000 !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      font-size: 16px !important;
      line-height: 1.5 !important;
      color: #f8fafc !important;
      box-shadow: none !important;
      border-radius: 0 !important;
      overflow: hidden !important;
    }

    body.presentation-mode .anim-card.pres-active .anim-pres-btn,
    body.presentation-mode .anim-card.pres-active .cinema-ghost-btn,
    body.presentation-mode .anim-card.pres-active .cinema-title {
      display: none !important;
    }

    body.presentation-mode .anim-card.pres-active > [id] {
      width: min(94vw, calc((100vh - 132px) * 1.772727));
      max-width: 100%;
    }

    body.presentation-mode .anim-card.pres-active .scene-frame {
      background: transparent !important;
      border: none !important;
      padding: 0 !important;
      box-shadow: none !important;
      border-radius: 0 !important;
    }

    body.presentation-mode .anim-card.pres-active .cinema-stage {
      width: 100%;
      align-items: center;
    }

    body.presentation-mode .anim-card.pres-active .cinema-stage canvas {
      width: 100% !important;
      height: auto !important;
      aspect-ratio: 780 / 440;
      border-radius: 10px;
      box-shadow: 0 24px 68px rgba(0, 0, 0, 0.72);
      cursor: pointer;
    }

    body.presentation-mode .anim-card.pres-active .cinema-subtitle {
      width: min(92vw, 1180px);
      max-width: min(92vw, 1180px);
      align-self: center;
      margin-top: 12px;
      padding: 12px 24px 16px;
      background: rgba(8, 12, 22, 0.90) !important;
      border: 1px solid rgba(148, 163, 184, 0.14);
      border-radius: 10px;
      color: #f8fafc !important;
      font-size: clamp(16px, 1.45vw, 20px) !important;
      line-height: 1.65 !important;
      white-space: normal !important;
      text-align: center;
      min-height: 60px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
    }

    body.presentation-mode .anim-card.pres-active .cinema-progress {
      position: fixed !important;
      left: 0;
      right: 0;
      bottom: 0;
      height: 3px;
      z-index: 9090;
      background: rgba(148, 163, 184, 0.16);
    }

    body.presentation-mode .anim-card.pres-active .cinema-progress:hover {
      height: 7px;
    }

    /* Optional Slide-Out Dark Glass Model HUD in Presentation Mode (M key) */
    body.presentation-mode.pres-hud-open #constraint-hud {
      display: flex !important;
      position: fixed !important;
      top: 56px !important;
      right: 16px !important;
      bottom: 20px !important;
      width: min(304px, 86vw) !important;
      height: auto !important;
      max-height: calc(100vh - 76px) !important;
      padding: 0 !important;
      z-index: 9150 !important;
      opacity: 1 !important;
      pointer-events: auto !important;
    }

    body.presentation-mode.pres-hud-open #constraint-hud .hud-panel {
      width: 100%;
      background: rgba(11, 15, 25, 0.92) !important;
      border: 1px solid rgba(148, 163, 184, 0.24) !important;
      color: #e2e8f0 !important;
      border-radius: 14px !important;
    }

    body.presentation-mode.pres-hud-open #constraint-hud .hud-scroll-body,
    body.presentation-mode.pres-hud-open #constraint-hud .hud-list {
      display: flex !important;
    }

    body.presentation-mode.pres-hud-open #constraint-hud .hud-scroll-body {
      flex-direction: column;
    }

    body.presentation-mode.pres-hud-open #constraint-hud .hud-item {
      background: rgba(22, 28, 40, 0.92) !important;
      color: #e2e8f0 !important;
    }

    body.presentation-mode.pres-hud-open #constraint-hud .hud-label,
    body.presentation-mode.pres-hud-open #constraint-hud .hud-title {
      color: #f8fafc !important;
    }

    /* Top-right Stealth Floating HUD */
    body.presentation-mode #pres-hud {
      display: flex;
      align-items: center;
      gap: 4px;
      position: fixed;
      top: 12px;
      right: 16px;
      z-index: 9200;
      padding: 5px 8px;
      background: rgba(11, 15, 25, 0.88);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 10px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
      opacity: 0.12;
      transition: opacity 0.22s ease;
    }

    body.presentation-mode #pres-hud:hover,
    body.presentation-mode #pres-hud.menu-open,
    body.presentation-mode #pres-hud:focus-within {
      opacity: 0.92;
    }

    .pres-btn {
      background: transparent;
      color: #e2e8f0;
      border: 1px solid transparent;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      white-space: nowrap;
      line-height: 1.3;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }

    .pres-btn:hover {
      background: rgba(148, 163, 184, 0.16);
      color: #f8fafc;
    }

    .pres-btn.is-active {
      color: #f7b731;
      border-color: rgba(247, 183, 49, 0.40);
      background: rgba(247, 183, 49, 0.10);
    }

    .pres-scene-wrap {
      position: relative;
    }

    #pres-scene-btn {
      max-width: 280px;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    #pres-scene-menu {
      display: none;
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: min(380px, 86vw);
      max-height: 68vh;
      overflow-y: auto;
      background: rgba(11, 15, 25, 0.97);
      border: 1px solid rgba(148, 163, 184, 0.26);
      border-radius: 10px;
      padding: 6px;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.72);
      z-index: 9250;
    }

    #pres-hud.menu-open #pres-scene-menu {
      display: block;
    }

    .pres-menu-item {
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

    .pres-menu-item:hover {
      background: rgba(59, 130, 246, 0.16);
      color: #f8fafc;
    }

    .pres-menu-item.active {
      background: rgba(247, 183, 49, 0.16);
      color: #f7b731;
      font-weight: 700;
    }

    .pres-menu-num {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
      opacity: 0.75;
      flex-shrink: 0;
    }

    /* Left & Right 40px Invisible Edge Hotzones */
    body.presentation-mode #pres-edge-prev,
    body.presentation-mode #pres-edge-next {
      display: flex;
      align-items: center;
      justify-content: center;
      position: fixed;
      top: 56px;
      bottom: 10px;
      width: 40px;
      z-index: 9100;
      background: transparent;
      border: none;
      color: rgba(248, 250, 252, 0.78);
      font-size: 26px;
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.2s ease, background 0.2s ease;
      user-select: none;
    }

    body.presentation-mode #pres-edge-prev {
      left: 0;
    }

    body.presentation-mode #pres-edge-next {
      right: 0;
    }

    body.presentation-mode #pres-edge-prev:hover {
      opacity: 0.78;
      background: linear-gradient(90deg, rgba(15, 23, 42, 0.55), transparent);
    }

    body.presentation-mode #pres-edge-next:hover {
      opacity: 0.78;
      background: linear-gradient(270deg, rgba(15, 23, 42, 0.55), transparent);
    }

    /* Bottom-right Ultra-Faint Waiting Hint */
    body.presentation-mode #pres-beat-hint {
      display: block;
      position: fixed;
      right: 20px;
      bottom: 14px;
      z-index: 9080;
      font-size: 12px;
      letter-spacing: 0.02em;
      color: #e2e8f0;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease;
      user-select: none;
    }

    body.presentation-mode #pres-beat-hint.is-visible {
      opacity: 0.25;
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
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-left">
      <button id="btn-toggle-sidebar" class="ui-btn" type="button" title="展开/收起目录">☰ 目录</button>
      <div class="topbar-brand">Project V 技术讲义</div>
    </div>
    <div class="topbar-actions">
      <button id="btn-presentation-mode" class="ui-btn" type="button" title="进入纯净全屏汇报放映模式（快捷键 P）">▶ 放映</button>
      <button id="btn-toggle-speed" class="ui-btn" type="button" title="切换全局动画播放倍速">播放速度 1×</button>
      <button id="btn-toggle-hud-top" class="ui-btn hud-top-btn is-hidden" type="button" title="展开/收起目标演进与约束舱">模型舱 <span id="hud-top-obj-count">0/7</span> · <span id="hud-top-count">0/12</span></button>
      <button id="btn-toggle-theme" class="ui-btn" type="button">☀️ 浅色讲义</button>
    </div>
    <div id="reading-progress"></div>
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

    <aside id="constraint-hud" aria-label="目标演进与运筹约束装配舱">
      <div class="hud-panel">
        <div class="hud-header" id="hud-header-bar">
          <div class="hud-title">目标 <span id="hud-obj-head-count">0</span>/7 · 约束 <span id="hud-unlock-count">0</span>/12</div>
          <button id="btn-toggle-hud" class="hud-toggle-btn" type="button">收起</button>
        </div>
        <div class="hud-scroll-body">
          <section id="obj-hud-section" aria-label="目标函数演进">
            <div class="hud-section-bar">
              <span>目标演进</span>
              <span><span id="hud-obj-count">0</span>/7</span>
            </div>
            <div class="hud-list" id="hud-obj-list">
              __OBJ_HUD_ITEMS_HTML__
            </div>
          </section>
          <section id="cons-hud-section" aria-label="运筹约束清单">
            <div class="hud-section-bar">
              <span>约束装配</span>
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

  <!-- Pure Fullscreen Presentation Mode Stealth Overlays -->
  <div id="pres-hud" role="toolbar" aria-label="放映控制栏">
    <button id="pres-prev-scene" class="pres-btn" type="button" title="上一动画 ([)">‹</button>
    <div class="pres-scene-wrap">
      <button id="pres-scene-btn" class="pres-btn" type="button" title="选择动画快速跳转">01 / 64 · ▾</button>
      <div id="pres-scene-menu" role="menu" aria-label="动画目录"></div>
    </div>
    <button id="pres-next-scene" class="pres-btn" type="button" title="下一动画 (])">›</button>
    <button id="pres-step-toggle" class="pres-btn is-active" type="button" title="切换步进暂停 / 连续播放">步进</button>
    <button id="pres-speed-btn" class="pres-btn" type="button" title="切换播放倍速">1×</button>
    <button id="pres-hud-toggle" class="pres-btn" type="button" title="展开/收起目标演进与约束舱 (M)">模型舱</button>
    <button id="pres-exit-btn" class="pres-btn" type="button" title="退出放映模式 (Esc)">✕</button>
  </div>
  <button id="pres-edge-prev" type="button" aria-label="上一动画" title="上一动画 ([)">‹</button>
  <button id="pres-edge-next" type="button" aria-label="下一动画" title="下一动画 (])">›</button>
  <div id="pres-beat-hint" aria-live="polite"></div>
  <div id="portal-fx-layer" aria-hidden="true"></div>

  <script>
    window.ATLAS_DATA = __ATLAS_DATA_JSON__;
    window.ATLAS_SCENES = __SCENES_META_JSON__;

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
        var totalScenes = Array.isArray(window.ATLAS_SCENES) && window.ATLAS_SCENES.length ? window.ATLAS_SCENES.length : 64;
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
    __WIDGET_CH0_CH1__
  </script>
  <script>
    __WIDGET_CH2_VOL__
  </script>
  <script>
    __WIDGET_CH2_FHS__
  </script>
  <script>
    __WIDGET_CH3_CH5__
  </script>
  <script>
    __WIDGET_EXTRA_CH0_CH2__
  </script>
  <script>
    __WIDGET_EXTRA_CH2_CH5__
  </script>
  <script>
    __WIDGET_EXTRA_OR_GEO__
  </script>
__SCENE_STUDIO_SCRIPTS__
  <script>
    document.addEventListener('DOMContentLoaded', function () {
      window.__STUDIO_OVERRIDES = Object.keys(window.SCENE_STUDIO || {});
      // 1. Initialize all 7 Interactive Canvas Widget Bundles
      var initFns = [
        window.initWidgetsCh0Ch1,
        window.initWidgetsCh2Vol,
        window.initWidgetsCh2Fhs,
        window.initWidgetsCh3Ch5,
        window.initWidgetsExtraCh0Ch2,
        window.initWidgetsExtraCh2Ch5,
        window.initWidgetsExtraOrGeo
      ];
      initFns.forEach(function (fn) {
        if (typeof fn === 'function') {
          try { fn(window.ATLAS_DATA); } catch (err) { console.error(err); }
        }
      });
      // 1b. Mount Scene Studio overrides cleanly
      Object.keys(window.SCENE_STUDIO || {}).forEach(function (wid) {
        var el = document.getElementById(wid);
        if (el) {
          el.innerHTML = '';
          el.dataset.studioActive = '1';
          try { window.SCENE_STUDIO[wid](el, window.ATLAS_DATA || {}); } catch (err) { console.error(err); }
        }
      });

      // 2. IntersectionObserver Auto-Wake & Auto-Play for all 64 Scenes
      // (Studio scenes with data-studio-active="1" manage play/pause via createStudioStage's own observer)
      var animCards = Array.prototype.slice.call(document.querySelectorAll('.anim-card[data-scene]'));
      if ('IntersectionObserver' in window) {
        var sceneObserver = new IntersectionObserver(function (entries) {
          if (document.body.classList.contains('presentation-mode')) {
            return;
          }
          entries.forEach(function (entry) {
            var card = entry.target;
            var sNum = Number(card.getAttribute('data-scene')) || 1;
            card.classList.toggle('in-view', entry.isIntersecting);
            window.STORY_BUS.emit('scene_visible', { scene: sNum, visible: entry.isIntersecting });
            if (card.dataset.studioActive === '1' || card.querySelector('[data-studio-active="1"]')) {
              return;
            }
            var playBtn = card.querySelector('button[data-action="play"], .play-btn, .atlas-play-btn, .cinema-ghost-btn');
            if (playBtn) {
              var txt = (playBtn.textContent || '').trim();
              var isPaused = txt.indexOf('播放') !== -1 || txt.indexOf('Play') !== -1 || txt.indexOf('▶') !== -1;
              var isPlaying = txt.indexOf('暂停') !== -1 || txt.indexOf('Pause') !== -1 || txt.indexOf('⏸') !== -1;
              if (entry.isIntersecting && isPaused) {
                playBtn.click();
              } else if (!entry.isIntersecting && isPlaying) {
                playBtn.click();
              }
            }
          });
        }, { threshold: 0.55 });
        animCards.forEach(function (card) { sceneObserver.observe(card); });
      }

      // 3. Non-Overlapping Objective Evolution (0/7) + 12-Constraint Progressive Unlock HUD
      var hudEl = document.getElementById('constraint-hud');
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

      function syncHudVisibility() {
        if (document.body.classList.contains('presentation-mode')) {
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
        if (document.body.classList.contains('presentation-mode')) {
          document.body.classList.remove('pres-hud-open');
          var pht = document.getElementById('pres-hud-toggle');
          if (pht) pht.classList.remove('is-active');
          return;
        }
        if (window.innerWidth < 1380) {
          hudEl.classList.toggle('mobile-expanded');
        } else {
          userCollapsedHud = true;
        }
        syncHudVisibility();
      });

      hudHeaderBar.addEventListener('click', function () {
        if (document.body.classList.contains('presentation-mode')) return;
        if (window.innerWidth < 1380 && !hudEl.classList.contains('mobile-expanded')) {
          hudEl.classList.add('mobile-expanded');
          syncHudVisibility();
        }
      });

      hudItems.concat(objHudItems).forEach(function (item) {
        item.addEventListener('click', function (e) {
          var cid = item.getAttribute('data-constraint');
          if (cid && typeof window.__tryPortalLaunchCid === 'function' && window.__tryPortalLaunchCid(cid)) {
            e.stopPropagation();
            return;
          }
          if (document.body.classList.contains('presentation-mode')) {
            e.stopPropagation();
            return;
          }
          var targetId = item.getAttribute('data-target');
          var el = document.getElementById(targetId);
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      });

      function updateHudForPresentationCard(activeCard) {
        if (!activeCard) return;
        var objCount = 0;
        var lastObjItem = null;
        objAnchors.forEach(function (anchor) {
          var oid = anchor.getAttribute('data-obj');
          var item = objHudItems.find(function (b) { return b.getAttribute('data-obj') === oid; });
          if (!item) return;
          var pos = anchor.compareDocumentPosition(activeCard);
          var isBefore = Boolean(pos & Node.DOCUMENT_POSITION_FOLLOWING);
          item.classList.remove('locked', 'active', 'unlocked');
          if (isBefore) {
            item.classList.add('unlocked');
            objCount++;
            lastObjItem = item;
          } else {
            item.classList.add('locked');
          }
        });
        if (lastObjItem) {
          lastObjItem.classList.remove('unlocked');
          lastObjItem.classList.add('active');
        }

        var consCount = 0;
        var lastConsItem = null;
        constraintAnchors.forEach(function (anchor) {
          var cid = anchor.getAttribute('data-constraint');
          var item = hudItems.find(function (b) { return b.getAttribute('data-constraint') === cid; });
          if (!item) return;
          var pos = anchor.compareDocumentPosition(activeCard);
          var isBefore = Boolean(pos & Node.DOCUMENT_POSITION_FOLLOWING);
          item.classList.remove('locked', 'active', 'unlocked');
          if (isBefore) {
            item.classList.add('unlocked');
            consCount++;
            lastConsItem = item;
          } else {
            item.classList.add('locked');
          }
        });
        if (lastConsItem) {
          lastConsItem.classList.remove('unlocked');
          lastConsItem.classList.add('active');
        }

        lastUnlockedObjCount = objCount;
        lastUnlockedCount = consCount;
        if (hudObjCountEl) hudObjCountEl.textContent = String(objCount);
        if (hudObjHeadCountEl) hudObjHeadCountEl.textContent = String(objCount);
        if (hudTopObjCount) hudTopObjCount.textContent = objCount + '/7';
        if (hudCountEl) hudCountEl.textContent = String(consCount);
        if (hudConsSubCount) hudConsSubCount.textContent = String(consCount);
        if (hudTopCount) hudTopCount.textContent = consCount + '/12';
      }

      function updateConstraintHUD() {
        if (document.body.classList.contains('presentation-mode')) {
          return;
        }
        var viewTop = window.scrollY || document.documentElement.scrollTop || 0;
        var viewH = window.innerHeight || 900;
        var activeLine = viewTop + 120;
        var bottomLine = viewTop + viewH * 0.85;
        var unlockedCount = 0;
        var unlockedObjCount = 0;

        objAnchors.forEach(function (anchor) {
          var oid = anchor.getAttribute('data-obj');
          var item = objHudItems.find(function (b) { return b.getAttribute('data-obj') === oid; });
          if (!item) return;
          var rect = anchor.getBoundingClientRect();
          var absTop = rect.top + viewTop;

          item.classList.remove('locked', 'active', 'unlocked');
          if (absTop < activeLine) {
            item.classList.add('unlocked');
            unlockedObjCount++;
          } else if (absTop <= bottomLine) {
            item.classList.add('active');
            unlockedObjCount++;
          } else {
            item.classList.add('locked');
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
          } else if (absTop <= bottomLine) {
            item.classList.add('active');
            unlockedCount++;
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
      }

      // 4. Light / Dark Academic Theme Toggle + Compact Global Playback Speed Toggle
      var speedBtn = document.getElementById('btn-toggle-speed');
      var presSpeedBtn = document.getElementById('pres-speed-btn');
      var SPEED_MODES = [
        { label: '1×', pace: 0.48 },
        { label: '0.7×', pace: 0.336 },
        { label: '1.5×', pace: 0.72 },
        { label: '0.5×', pace: 0.24 }
      ];
      var speedIdx = 0;
      window.CINEMA_PACE = SPEED_MODES[0].pace;

      function syncSpeedButtons() {
        var mode = SPEED_MODES[speedIdx];
        window.CINEMA_PACE = mode.pace;
        if (speedBtn) speedBtn.textContent = '播放速度 ' + mode.label;
        if (presSpeedBtn) presSpeedBtn.textContent = mode.label;
      }

      function cycleSpeedMode() {
        speedIdx = (speedIdx + 1) % SPEED_MODES.length;
        syncSpeedButtons();
      }

      if (speedBtn) {
        speedBtn.addEventListener('click', cycleSpeedMode);
      }
      if (presSpeedBtn) {
        presSpeedBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          cycleSpeedMode();
        });
      }
      syncSpeedButtons();

      // 4b. Pure Fullscreen Presentation Mode (Click-to-Advance Beats + Stealth Controls)
      var presHud = document.getElementById('pres-hud');
      var presPrevBtn = document.getElementById('pres-prev-scene');
      var presNextBtn = document.getElementById('pres-next-scene');
      var presSceneBtn = document.getElementById('pres-scene-btn');
      var presSceneMenu = document.getElementById('pres-scene-menu');
      var presStepToggle = document.getElementById('pres-step-toggle');
      var presHudToggle = document.getElementById('pres-hud-toggle');
      var presExitBtn = document.getElementById('pres-exit-btn');
      var presEdgePrev = document.getElementById('pres-edge-prev');
      var presEdgeNext = document.getElementById('pres-edge-next');
      var presBeatHint = document.getElementById('pres-beat-hint');
      var topPresBtn = document.getElementById('btn-presentation-mode');

      var presActive = false;
      var presStepMode = true;
      var presSceneIdx = 1; // 1-indexed scene number
      var presMenuBuilt = false;
      var totalPresScenes = animCards.length || (Array.isArray(window.ATLAS_SCENES) ? window.ATLAS_SCENES.length : 64);

      function pad2(n) {
        return n < 10 ? '0' + n : String(n);
      }

      function getCardBySceneNum(num) {
        var idx = Math.max(1, Math.min(totalPresScenes, Number(num) || 1));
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

      function pauseAllStudioStages() {
        var map = window.STUDIO_STAGES || {};
        Object.keys(map).forEach(function (k) {
          var c = map[k];
          if (c && typeof c.pauseStage === 'function') {
            c.pauseStage();
          }
        });
      }

      function updateBeatHint(ctrl) {
        if (!presBeatHint) return;
        if (!presActive || !ctrl) {
          presBeatHint.classList.remove('is-visible');
          presBeatHint.textContent = '';
          return;
        }
        var activeCard = getCardBySceneNum(presSceneIdx);
        var activeCtrl = getCtrlForCard(activeCard);
        if (ctrl !== activeCtrl) return;

        if (ctrl.waitingForClick || ctrl.paused) {
          var atEnd = ctrl.t >= ctrl.duration - 0.02;
          if (atEnd) {
            presBeatHint.textContent = presSceneIdx < totalPresScenes
              ? '本动画已完 · 点击下一动画'
              : '已是最后一幕';
          } else if (ctrl.beats && ctrl.beats.length > 0) {
            presBeatHint.textContent = '幕 ' + (ctrl.beatIndex + 1) + '/' + ctrl.beats.length + ' · 点击继续';
          } else {
            presBeatHint.textContent = '已暂停 · 点击继续';
          }
          presBeatHint.classList.add('is-visible');
        } else {
          presBeatHint.classList.remove('is-visible');
        }
      }

      window.__onStudioBeatUpdate = function (ctrl) {
        updateBeatHint(ctrl);
      };

      function buildPresMenu() {
        if (presMenuBuilt || !presSceneMenu) return;
        presMenuBuilt = true;
        presSceneMenu.innerHTML = '';
        for (var i = 1; i <= totalPresScenes; i++) {
          (function (sNum) {
            var meta = getSceneMetaByNum(sNum);
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'pres-menu-item';
            item.setAttribute('data-scene-num', String(sNum));
            var numSpan = document.createElement('span');
            numSpan.className = 'pres-menu-num';
            numSpan.textContent = pad2(sNum);
            var titleSpan = document.createElement('span');
            titleSpan.textContent = meta.title || ('动画 ' + sNum);
            item.appendChild(numSpan);
            item.appendChild(titleSpan);
            item.addEventListener('click', function (e) {
              e.stopPropagation();
              if (presHud) presHud.classList.remove('menu-open');
              goToPresScene(sNum);
            });
            presSceneMenu.appendChild(item);
          })(i);
        }
      }

      function syncPresHudMeta() {
        var meta = getSceneMetaByNum(presSceneIdx);
        if (presSceneBtn) {
          presSceneBtn.textContent = pad2(presSceneIdx) + ' / ' + pad2(totalPresScenes) + ' · ' + (meta.title || '') + ' ▾';
        }
        if (presSceneMenu) {
          var items = presSceneMenu.querySelectorAll('.pres-menu-item');
          for (var i = 0; i < items.length; i++) {
            var isCur = Number(items[i].getAttribute('data-scene-num')) === presSceneIdx;
            items[i].classList.toggle('active', isCur);
            if (isCur && presHud && presHud.classList.contains('menu-open')) {
              try { items[i].scrollIntoView({ block: 'nearest' }); } catch (err) {}
            }
          }
        }
        if (presStepToggle) {
          presStepToggle.textContent = presStepMode ? '步进' : '连播';
          presStepToggle.classList.toggle('is-active', presStepMode);
        }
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

      function goToPresScene(sceneNum) {
        var targetNum = Math.max(1, Math.min(totalPresScenes, Number(sceneNum) || 1));
        var oldCard = getCardBySceneNum(presSceneIdx);
        var oldCtrl = getCtrlForCard(oldCard);
        if (oldCtrl && typeof oldCtrl.pauseStage === 'function') {
          oldCtrl.pauseStage();
        }
        if (oldCard) oldCard.classList.remove('pres-active');

        presSceneIdx = targetNum;
        var newCard = getCardBySceneNum(presSceneIdx);
        if (newCard) newCard.classList.add('pres-active');
        syncPresHudMeta();
        updateHudForPresentationCard(newCard);
        if (presBeatHint) presBeatHint.classList.remove('is-visible');

        window.PRESENTATION_STEP_MODE = presStepMode;
        window.requestAnimationFrame(function () {
          if (!presActive) return;
          var ctrl = getCtrlForCard(newCard);
          if (ctrl && typeof ctrl.startFirstBeat === 'function') {
            ctrl.startFirstBeat();
          } else if (newCard) {
            var playBtn = newCard.querySelector('button[data-action="play"], .play-btn, .atlas-play-btn');
            if (playBtn) {
              var txt = (playBtn.textContent || '').trim();
              if (txt.indexOf('播放') !== -1 || txt.indexOf('Play') !== -1 || txt.indexOf('▶') !== -1) {
                playBtn.click();
              }
            }
          }
        });
      }

      function enterPresentation(startSceneNum) {
        buildPresMenu();
        pauseAllStudioStages();
        presActive = true;
        window.PRESENTATION_STEP_MODE = presStepMode;
        document.body.classList.add('presentation-mode');
        var num = startSceneNum != null ? startSceneNum : findNearestSceneInViewport();
        goToPresScene(num);
      }

      function exitPresentation() {
        if (!presActive) return;
        var activeCard = getCardBySceneNum(presSceneIdx);
        var ctrl = getCtrlForCard(activeCard);
        if (ctrl && typeof ctrl.pauseStage === 'function') {
          ctrl.pauseStage();
        }
        presActive = false;
        window.PRESENTATION_STEP_MODE = false;
        if (presHud) presHud.classList.remove('menu-open');
        if (presHudToggle) presHudToggle.classList.remove('is-active');
        if (presBeatHint) presBeatHint.classList.remove('is-visible');
        document.body.classList.remove('pres-hud-open');
        document.body.classList.remove('presentation-mode');
        if (activeCard) activeCard.classList.remove('pres-active');

        window.requestAnimationFrame(function () {
          if (ctrl && typeof ctrl.render === 'function') {
            ctrl.render();
          }
          if (activeCard && typeof activeCard.scrollIntoView === 'function') {
            activeCard.scrollIntoView({ behavior: 'auto', block: 'center' });
          }
          updateScrollUI();
        });
      }

      function advanceCurrentBeat() {
        if (!presActive) return;
        var activeCard = getCardBySceneNum(presSceneIdx);
        var ctrl = getCtrlForCard(activeCard);
        if (ctrl && typeof ctrl.advanceBeat === 'function') {
          var status = ctrl.advanceBeat();
          if (status === 'scene_done' && presSceneIdx < totalPresScenes) {
            goToPresScene(presSceneIdx + 1);
          }
        } else if (presSceneIdx < totalPresScenes) {
          goToPresScene(presSceneIdx + 1);
        }
      }

      function prevCurrentBeat() {
        if (!presActive) return;
        var activeCard = getCardBySceneNum(presSceneIdx);
        var ctrl = getCtrlForCard(activeCard);
        if (ctrl && typeof ctrl.prevBeat === 'function') {
          var status = ctrl.prevBeat();
          if (status === 'scene_start' && presSceneIdx > 1) {
            goToPresScene(presSceneIdx - 1);
          }
        } else if (presSceneIdx > 1) {
          goToPresScene(presSceneIdx - 1);
        }
      }

      if (topPresBtn) {
        topPresBtn.addEventListener('click', function () {
          enterPresentation();
        });
      }

      var cardPresBtns = Array.prototype.slice.call(document.querySelectorAll('.anim-pres-btn[data-pres-scene]'));
      cardPresBtns.forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          enterPresentation(Number(b.getAttribute('data-pres-scene')) || 1);
        });
      });

      if (presPrevBtn) {
        presPrevBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (presSceneIdx > 1) goToPresScene(presSceneIdx - 1);
        });
      }
      if (presNextBtn) {
        presNextBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (presSceneIdx < totalPresScenes) goToPresScene(presSceneIdx + 1);
        });
      }
      if (presEdgePrev) {
        presEdgePrev.addEventListener('click', function (e) {
          e.stopPropagation();
          if (presSceneIdx > 1) goToPresScene(presSceneIdx - 1);
        });
      }
      if (presEdgeNext) {
        presEdgeNext.addEventListener('click', function (e) {
          e.stopPropagation();
          if (presSceneIdx < totalPresScenes) goToPresScene(presSceneIdx + 1);
        });
      }
      if (presSceneBtn) {
        presSceneBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (!presHud) return;
          presHud.classList.toggle('menu-open');
          syncPresHudMeta();
        });
      }
      if (presStepToggle) {
        presStepToggle.addEventListener('click', function (e) {
          e.stopPropagation();
          presStepMode = !presStepMode;
          window.PRESENTATION_STEP_MODE = presStepMode;
          syncPresHudMeta();
          var activeCard = getCardBySceneNum(presSceneIdx);
          var ctrl = getCtrlForCard(activeCard);
          if (ctrl && !presStepMode && ctrl.paused && ctrl.t < ctrl.duration - 0.02) {
            ctrl.advanceBeat();
          }
        });
      }
      function togglePresModelHud() {
        if (!presActive) return;
        var isOpen = document.body.classList.toggle('pres-hud-open');
        if (presHudToggle) presHudToggle.classList.toggle('is-active', isOpen);
        if (isOpen) {
          updateHudForPresentationCard(getCardBySceneNum(presSceneIdx));
        }
      }

      if (presHudToggle) {
        presHudToggle.addEventListener('click', function (e) {
          e.stopPropagation();
          togglePresModelHud();
        });
      }
      if (presExitBtn) {
        presExitBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          exitPresentation();
        });
      }

      // Click anywhere on canvas/stage blank area -> advanceBeat (excludes HUD, model drawer, edges, sliders/buttons)
      document.addEventListener('click', function (e) {
        if (!presActive) return;
        var tgt = e.target;
        if (!tgt || !tgt.closest) return;
        if (tgt.closest('#pres-hud') || tgt.closest('#constraint-hud') || tgt.closest('#pres-edge-prev') || tgt.closest('#pres-edge-next') || tgt.closest('.cinema-progress')) {
          return;
        }
        if (presHud && presHud.classList.contains('menu-open')) {
          presHud.classList.remove('menu-open');
          return;
        }
        if (tgt.closest('button, input, select, textarea, a, label, [role="slider"]')) {
          return;
        }
        advanceCurrentBeat();
      });

      // Full clicker / keyboard shortcuts
      document.addEventListener('keydown', function (e) {
        var tgt = e.target;
        if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)) {
          return;
        }
        if (!presActive) {
          if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            enterPresentation();
          }
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          exitPresentation();
        } else if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          togglePresModelHud();
        } else if (e.key === ']' || (e.shiftKey && e.key === 'ArrowRight')) {
          e.preventDefault();
          if (presSceneIdx < totalPresScenes) goToPresScene(presSceneIdx + 1);
        } else if (e.key === '[' || (e.shiftKey && e.key === 'ArrowLeft')) {
          e.preventDefault();
          if (presSceneIdx > 1) goToPresScene(presSceneIdx - 1);
        } else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter' || e.key === 'PageDown') {
          e.preventDefault();
          advanceCurrentBeat();
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          prevCurrentBeat();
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
      var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-link'));
      var headings = tocLinks.map(function (a) {
        return document.getElementById(a.getAttribute('data-target'));
      }).filter(Boolean);

      function updateScrollUI() {
        var docEl = document.documentElement;
        var scrollTop = window.scrollY || docEl.scrollTop || 0;
        var maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
        progressBar.style.width = Math.min(100, (scrollTop / maxScroll) * 100).toFixed(2) + '%';

        var currentId = headings.length ? headings[0].id : '';
        var offset = scrollTop + 140;
        for (var i = 0; i < headings.length; i++) {
          if (headings[i].offsetTop <= offset) {
            currentId = headings[i].id;
          } else {
            break;
          }
        }
        tocLinks.forEach(function (link) {
          link.classList.toggle('active', link.getAttribute('data-target') === currentId);
        });

        updateConstraintHUD();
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

        var lastBlockFireTs = {};

        function getSocpCanvas(preferredEl) {
          var c = preferredEl || document.querySelector('#w-socp-616-blueprint canvas');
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
          var hudItem = document.querySelector('#hud-list .hud-item[data-constraint="' + cid + '"]');
          var vw = window.innerWidth || 1440;
          var vh = window.innerHeight || 900;
          var hudX = vw - 22;
          var hudY = Math.max(72, Math.min(vh - 72, dstY - 24));
          var labelText = cid;

          if (hudItem) {
            var lblEl = hudItem.querySelector('.hud-label');
            if (lblEl && lblEl.textContent) {
              labelText = lblEl.textContent.trim().slice(0, 12);
            }
            var hr = hudItem.getBoundingClientRect();
            if (hr.width > 10 && hr.height > 10 && hr.right > 0 && hr.left < vw && hr.bottom > 0 && hr.top < vh) {
              hudX = hr.left + Math.min(48, hr.width * 0.35);
              hudY = hr.top + hr.height * 0.5;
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
                if (isOut && hudItem) pulseHudItem(hudItem, color);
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
          var dedupKey = String(payload.blockIdx || 0) + ':' + String(payload.direction || 'in');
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
          var spec = CID_BLOCK_MAP[cid];
          if (!spec) return false;
          var target = getSocpCanvas(null);
          if (!target) return false;
          handlePortalPayload({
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
      })();

      window.addEventListener('scroll', updateScrollUI, { passive: true });
      window.addEventListener('resize', syncHudVisibility);
      updateScrollUI();
    });
  </script>
</body>
</html>
"""


def main() -> None:
    md_text = MD_PATH.read_text(encoding="utf-8")
    raw_html, display_maths, inline_maths, anim_ids = convert_markdown_with_math_protection(md_text)
    body_html, toc_html, scenes_meta = enhance_html_and_build_toc(raw_html, anim_ids)
    body_html, toc_html, hud_items_html, obj_hud_items_html = restore_math_anims_and_hud(
        body_html, toc_html, display_maths, inline_maths, scenes_meta
    )

    katex_inlined_css = build_inlined_katex_css()

    bundle_obj = json.loads(BUNDLE_PATH.read_text(encoding="utf-8"))
    bundle_json = safe_inline_script(
        json.dumps(bundle_obj, ensure_ascii=False, separators=(",", ":"))
    )
    scenes_meta_json = safe_inline_script(
        json.dumps(scenes_meta, ensure_ascii=False, separators=(",", ":"))
    )

    katex_js = safe_inline_script(
        KATEX_JS_PATH.read_text(encoding="utf-8") if KATEX_JS_PATH.exists() else ""
    )
    math_canvas_js = safe_inline_script(
        MATH_CANVAS_PATH.read_text(encoding="utf-8") if MATH_CANVAS_PATH.exists() else ""
    )
    widget_sources = [
        safe_inline_script(p.read_text(encoding="utf-8"))
        for p in WIDGET_FILES
    ]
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
        .replace("__KATEX_JS__", katex_js)
        .replace("__MATH_CANVAS_JS__", math_canvas_js)
        .replace("__WIDGET_CH0_CH1__", widget_sources[0])
        .replace("__WIDGET_CH2_VOL__", widget_sources[1])
        .replace("__WIDGET_CH2_FHS__", widget_sources[2])
        .replace("__WIDGET_CH3_CH5__", widget_sources[3])
        .replace("__WIDGET_EXTRA_CH0_CH2__", widget_sources[4])
        .replace("__WIDGET_EXTRA_CH2_CH5__", widget_sources[5])
        .replace("__WIDGET_EXTRA_OR_GEO__", widget_sources[6])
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
