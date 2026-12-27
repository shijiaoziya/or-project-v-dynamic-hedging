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

SCENE_TITLES: dict[str, str] = {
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
    "w-sec33-08-epigraph-cone": "上镜图提升与三维二阶锥 Q³：从 LP 到 SOCP",
    "w-sec33-09-socp-pipeline": "全流程：原始极小极大问题五步化为标准 SOCP",
    "w-master-socp-objective": "完整两期 DRO-CVaR 目标函数总装配",
    "w-socp-616-blueprint": "608×616 块稀疏 SOCP 矩阵与 Schur 补",
    "w-kkt-hysteresis": "不对称滞回执行带与高频换手抑制",
    "w-vss-umbrella": "随机规划价值：WS ≤ RP ≤ EEV",
    "w-mtm-ledger-3day": "三日盯市台账",
    "w-hwm-drawdown-ann": "水位线与回撤",
    "w-sharpe-cvar-gauge": "夏普仪表与尾部",
    "w-qlike-cliff": "QLIKE 不对称悬崖",
    "w-pbo-dsr-concepts": "防过拟合统计量定义：多重检验偏差、CSCV-Logit 与折减夏普 (DSR)",
    "w-cscv-pbo-shuffle": "过拟合概率检验",
    "w-backtest-replay": "八年全周期回放",
    "w-second-half-gating": "后半期逐次拦截解剖",
    "w-ablation-vss-regimes": "消融阶梯与四周期",
    "w-two-asset-synergy-ih-if": "双工具分工与 IH 胜过 IF 的实证",
    "w-plateau-capacity": "参数高原与容量",
    "w-vrp-cost-stress": "VRP 溢价自适应替代与双倍成本压测",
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
) -> tuple[str, str, str]:
    """Pre-render all formulas (body, TOC, and 12 constraints) via offline KaTeX."""
    constraint_texs = [tex for _, _, tex in CONSTRAINTS_SPEC]
    all_pairs: list[tuple[str, bool]] = (
        [(tex, True) for tex in display_maths]
        + [(tex, False) for tex in inline_maths]
        + [(tex, False) for tex in constraint_texs]
    )
    rendered_all = prerender_formulas(all_pairs)

    n_disp = len(display_maths)
    n_inl = len(inline_maths)
    rendered_display = rendered_all[:n_disp]
    rendered_inline = rendered_all[n_disp : n_disp + n_inl]
    rendered_constraints = rendered_all[n_disp + n_inl :]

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

    return body_html, toc_html, "\n".join(hud_items_html)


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
      margin: 26px 0 30px;
      min-height: 80px;
      scroll-margin-top: calc(var(--topbar-h) + 18px);
      border-radius: 14px;
      transition: box-shadow 0.25s ease;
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

    .constraint-anchor {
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

    .hud-list {
      overflow-y: auto;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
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
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-left">
      <button id="btn-toggle-sidebar" class="ui-btn" type="button" title="展开/收起目录">☰ 目录</button>
      <div class="topbar-brand">Project V 技术讲义</div>
    </div>
    <div class="topbar-actions">
      <button id="btn-toggle-speed" class="ui-btn" type="button" title="切换全局动画播放倍速">播放速度 1×</button>
      <button id="btn-toggle-hud-top" class="ui-btn hud-top-btn is-hidden" type="button" title="展开/收起约束舱">约束舱 <span id="hud-top-count">0/12</span></button>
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

    <aside id="constraint-hud" aria-label="运筹约束装配舱">
      <div class="hud-panel">
        <div class="hud-header" id="hud-header-bar">
          <div class="hud-title">约束 <span id="hud-unlock-count">0</span>/12</div>
          <button id="btn-toggle-hud" class="hud-toggle-btn" type="button">收起</button>
        </div>
        <div class="hud-list" id="hud-list">
          __HUD_ITEMS_HTML__
        </div>
      </div>
    </aside>
  </div>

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

      // 3. Non-Overlapping 12-Constraint Progressive Unlock HUD
      var hudEl = document.getElementById('constraint-hud');
      var hudHeaderBar = document.getElementById('hud-header-bar');
      var hudToggleBtn = document.getElementById('btn-toggle-hud');
      var hudTopBtn = document.getElementById('btn-toggle-hud-top');
      var hudTopCount = document.getElementById('hud-top-count');
      var hudCountEl = document.getElementById('hud-unlock-count');
      var hudItems = Array.prototype.slice.call(document.querySelectorAll('#hud-list .hud-item'));
      var constraintAnchors = Array.prototype.slice.call(document.querySelectorAll('.constraint-anchor[data-constraint]'));
      var userCollapsedHud = false;
      var lastUnlockedCount = 0;

      function syncHudVisibility() {
        var isNarrow = window.innerWidth < 1380;
        var hasUnlocked = lastUnlockedCount > 0;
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

      hudItems.forEach(function (item) {
        item.addEventListener('click', function () {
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

        lastUnlockedCount = unlockedCount;
        hudCountEl.textContent = String(unlockedCount);
        hudTopCount.textContent = unlockedCount + '/12';
        syncHudVisibility();
      }

      // 4. Light / Dark Academic Theme Toggle + Compact Global Playback Speed Toggle
      var speedBtn = document.getElementById('btn-toggle-speed');
      if (speedBtn) {
        var SPEED_MODES = [
          { label: '1×', pace: 0.48 },
          { label: '0.7×', pace: 0.336 },
          { label: '1.5×', pace: 0.72 },
          { label: '0.5×', pace: 0.24 }
        ];
        var speedIdx = 0;
        window.CINEMA_PACE = SPEED_MODES[0].pace;
        speedBtn.addEventListener('click', function () {
          speedIdx = (speedIdx + 1) % SPEED_MODES.length;
          var mode = SPEED_MODES[speedIdx];
          window.CINEMA_PACE = mode.pace;
          speedBtn.textContent = '播放速度 ' + mode.label;
        });
      }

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
    body_html, toc_html, hud_items_html = restore_math_anims_and_hud(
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
        f"scenes={len(scenes_meta)}, constraints={len(CONSTRAINTS_SPEC)}, "
        f"display_math={len(display_maths)}, inline_math={len(inline_maths)}"
    )


if __name__ == "__main__":
    main()
