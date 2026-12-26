#!/usr/bin/env python3
"""
Build the museum-grade Interactive Animated HTML Study Guide:
  docs/study_guide.md + scripts/html_atlas/{real_data_bundle.json, widgets_*.js}
  -> docs/study_guide.html
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

import mistune
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
MD_PATH = ROOT / "docs" / "study_guide.md"
OUT_PATH = ROOT / "docs" / "study_guide.html"
ATLAS_DIR = ROOT / "scripts" / "html_atlas"
BUNDLE_PATH = ATLAS_DIR / "real_data_bundle.json"
WIDGET_FILES = [
    ATLAS_DIR / "widgets_ch0_ch2a.js",
    ATLAS_DIR / "widgets_ch2b_fhs.js",
    ATLAS_DIR / "widgets_ch3_ch5.js",
]


def safe_inline_script(text: str) -> str:
    """Prevent premature </script> termination inside inline <script> blocks."""
    return text.replace("</script>", "<\\/script>").replace("</SCRIPT>", "<\\/SCRIPT>")


def convert_markdown_with_math_protection(md_text: str) -> str:
    """
    Protect $$...$$ display math, $...$ inline math, and <!-- ANIM:id --> markers
    before running mistune Markdown conversion, then restore them cleanly.
    """
    display_maths: list[str] = []
    inline_maths: list[str] = []
    anim_ids: list[str] = []

    def _sub_anim(match: re.Match[str]) -> str:
        idx = len(anim_ids)
        anim_ids.append(match.group(1).strip())
        return f"\n\nXKANIMMOUNTX{idx}X\n\n"

    def _sub_display(match: re.Match[str]) -> str:
        idx = len(display_maths)
        display_maths.append(match.group(1))
        return f"XKMATHDISPX{idx}X"

    def _sub_inline(match: re.Match[str]) -> str:
        idx = len(inline_maths)
        inline_maths.append(match.group(1))
        return f"XKMATHINLX{idx}X"

    protected = re.sub(r"<!--\s*ANIM:([a-zA-Z0-9_-]+)\s*-->", _sub_anim, md_text)
    protected = re.sub(r"\$\$(.*?)\$\$", _sub_display, protected, flags=re.DOTALL)
    protected = re.sub(r"(?<!\\)\$([^\n$]+?)(?<!\\)\$", _sub_inline, protected)
    # Handle CJK-punctuation-adjacent **bold** where CommonMark flanking rules fail
    protected = re.sub(r"\*\*([^\n*]+?)\*\*", r"<strong>\1</strong>", protected)

    md_parser = mistune.create_markdown(escape=False, plugins=["table"])
    raw_html = md_parser(protected)

    for idx, m in enumerate(display_maths):
        escaped = html.escape(m, quote=False)
        raw_html = raw_html.replace(
            f"XKMATHDISPX{idx}X",
            f'<div class="math-display">$${escaped}$$</div>',
        )

    for idx, m in enumerate(inline_maths):
        escaped = html.escape(m, quote=False)
        raw_html = raw_html.replace(f"XKMATHINLX{idx}X", f"${escaped}$")

    for idx, wid in enumerate(anim_ids):
        token = f"XKANIMMOUNTX{idx}X"
        div_html = f'<div class="anim-card"><div id="{html.escape(wid, quote=True)}"></div></div>'
        raw_html = raw_html.replace(f"<p>{token}</p>", div_html)
        raw_html = raw_html.replace(token, div_html)

    return raw_html


def enhance_html_and_build_toc(raw_html: str) -> tuple[str, str]:
    """
    Post-process HTML with BeautifulSoup:
    - Assign deterministic IDs to h1/h2/h3 and extract TOC items (h2/h3)
    - Wrap <table> in <div class="table-wrap">
    - Upgrade standalone <img> into <figure class="atlas-figure"> with lazy loading & figcaption
    """
    soup = BeautifulSoup(raw_html, "html.parser")

    toc_items: list[tuple[str, str, str]] = []
    for sec_counter, tag in enumerate(soup.find_all(["h1", "h2", "h3", "h4"]), start=1):
        sec_id = f"sec-{sec_counter}"
        tag["id"] = sec_id
        if tag.name in ("h2", "h3"):
            toc_items.append((tag.name, sec_id, tag.get_text(" ", strip=True)))

    for table in soup.find_all("table"):
        wrap = soup.new_tag("div", attrs={"class": "table-wrap"})
        table.wrap(wrap)

    for img in soup.find_all("img"):
        img["loading"] = "lazy"
        existing_cls = img.get("class", [])
        if isinstance(existing_cls, str):
            existing_cls = existing_cls.split()
        img["class"] = list(dict.fromkeys([*existing_cls, "zoomable-img"]))

        alt_text = (img.get("alt") or "").strip()
        parent = img.parent
        if parent and parent.name == "p" and len(list(parent.children)) == 1:
            fig = soup.new_tag("figure", attrs={"class": "atlas-figure"})
            img_copy = img.extract()
            fig.append(img_copy)
            if alt_text:
                cap = soup.new_tag("figcaption")
                cap.string = alt_text
                fig.append(cap)
            parent.replace_with(fig)

    toc_html_parts: list[str] = []
    for level, sec_id, text in toc_items:
        cls = "toc-link toc-h2" if level == "h2" else "toc-link toc-h3"
        toc_html_parts.append(
            f'<a href="#{sec_id}" class="{cls}" data-target="{sec_id}">{html.escape(text)}</a>'
        )

    return str(soup), "\n".join(toc_html_parts)


HTML_TEMPLATE = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project V 技术讲义 · 基于时序情景预测的衍生品动态对冲与组合优化</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous" />
  <style>
    :root {
      --bg-page: #0f141e;
      --bg-card: #161c28;
      --bg-elevated: #1b2333;
      --bg-sidebar: #111722;
      --bg-topbar: rgba(15, 20, 30, 0.90);
      --text-main: #e2e8f0;
      --text-strong: #f8fafc;
      --text-muted: #94a3b8;
      --border: rgba(148, 163, 184, 0.16);
      --border-strong: rgba(148, 163, 184, 0.28);
      --accent: #f7b731;
      --accent-blue: #3b82f6;
      --quote-bg: rgba(41, 98, 255, 0.08);
      --table-stripe: rgba(255, 255, 255, 0.025);
      --table-hover: rgba(247, 183, 49, 0.06);
      --code-bg: rgba(148, 163, 184, 0.14);
      --shadow-card: 0 12px 32px rgba(0, 0, 0, 0.35);
      --sidebar-w: 296px;
      --topbar-h: 56px;
    }

    body.light-theme {
      --bg-page: #f8fafc;
      --bg-card: #ffffff;
      --bg-elevated: #f1f5f9;
      --bg-sidebar: #f1f5f9;
      --bg-topbar: rgba(248, 250, 252, 0.92);
      --text-main: #1e293b;
      --text-strong: #0f172a;
      --text-muted: #475569;
      --border: rgba(15, 23, 42, 0.12);
      --border-strong: rgba(15, 23, 42, 0.22);
      --accent: #d97706;
      --accent-blue: #1d4ed8;
      --quote-bg: rgba(29, 78, 216, 0.06);
      --table-stripe: rgba(15, 23, 42, 0.025);
      --table-hover: rgba(217, 119, 6, 0.07);
      --code-bg: rgba(15, 23, 42, 0.07);
      --shadow-card: 0 8px 24px rgba(15, 23, 42, 0.08);
    }

    *, *::before, *::after { box-sizing: border-box; }

    html {
      scroll-behavior: smooth;
      scroll-padding-top: calc(var(--topbar-h) + 20px);
    }

    body {
      margin: 0;
      padding: 0;
      background: var(--bg-page);
      color: var(--text-main);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
      font-size: 16px;
      line-height: 1.82;
      transition: background 0.2s ease, color 0.2s ease;
    }

    /* Top Reading Progress Bar */
    #reading-progress {
      position: fixed;
      top: 0;
      left: 0;
      width: 0%;
      height: 3px;
      background: linear-gradient(90deg, var(--accent-blue), var(--accent));
      z-index: 1200;
      transition: width 0.08s linear;
    }

    /* Top Navigation Bar */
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
      z-index: 1000;
      gap: 12px;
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
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .topbar-pill {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(247, 183, 49, 0.16);
      color: var(--accent);
      border: 1px solid rgba(247, 183, 49, 0.35);
      flex-shrink: 0;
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
      padding: 6px 12px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
      font-family: inherit;
    }

    .ui-btn:hover {
      border-color: var(--accent);
      color: var(--accent);
    }

    /* Layout Shell */
    .layout-shell {
      display: flex;
      padding-top: var(--topbar-h);
      min-height: 100vh;
    }

    /* Left Sticky TOC Sidebar */
    #toc-sidebar {
      position: fixed;
      top: var(--topbar-h);
      left: 0;
      bottom: 0;
      width: var(--sidebar-w);
      background: var(--bg-sidebar);
      border-right: 1px solid var(--border);
      overflow-y: auto;
      padding: 18px 14px 36px;
      z-index: 900;
      transition: transform 0.22s ease;
    }

    body.sidebar-collapsed #toc-sidebar {
      transform: translateX(-100%);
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

    /* Main Content Area */
    .main-wrap {
      flex: 1;
      margin-left: var(--sidebar-w);
      padding: 28px 32px 80px;
      transition: margin-left 0.22s ease;
      min-width: 0;
    }

    body.sidebar-collapsed .main-wrap {
      margin-left: 0;
    }

    #content {
      max-width: 940px;
      margin: 0 auto;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 40px 48px 56px;
      box-shadow: var(--shadow-card);
    }

    /* Typography */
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

    #content strong {
      color: var(--text-strong);
    }

    #content a {
      color: var(--accent-blue);
      text-decoration: none;
    }

    #content a:hover {
      text-decoration: underline;
    }

    #content ul, #content ol {
      margin: 0 0 16px;
      padding-left: 24px;
    }

    #content li {
      margin-bottom: 8px;
    }

    #content blockquote {
      margin: 18px 0 22px;
      padding: 14px 18px;
      background: var(--quote-bg);
      border-left: 4px solid var(--accent-blue);
      border-radius: 0 10px 10px 0;
      color: var(--text-main);
    }

    #content blockquote p:last-child {
      margin-bottom: 0;
    }

    #content hr {
      border: none;
      border-top: 1px solid var(--border-strong);
      margin: 36px 0;
    }

    #content code {
      background: var(--code-bg);
      padding: 2px 6px;
      border-radius: 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.9em;
    }

    /* Math Display */
    .math-display {
      overflow-x: auto;
      overflow-y: hidden;
      padding: 10px 12px;
      margin: 14px 0;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 10px;
    }

    .katex-display {
      margin: 0.35em 0 !important;
    }

    /* Responsive Tables */
    .table-wrap {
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

    #content tbody tr:nth-child(even) {
      background: var(--table-stripe);
    }

    #content tbody tr:hover {
      background: var(--table-hover);
    }

    /* Museum-Grade Figures & Lightbox */
    .atlas-figure {
      margin: 24px 0 28px;
      padding: 12px;
      background: var(--bg-elevated);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      text-align: center;
    }

    .atlas-figure img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      display: block;
      margin: 0 auto;
      cursor: zoom-in;
      transition: transform 0.16s ease, box-shadow 0.16s ease;
    }

    .atlas-figure img:hover {
      transform: scale(1.006);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
    }

    .atlas-figure figcaption {
      margin-top: 10px;
      font-size: 13px;
      color: var(--text-muted);
      line-height: 1.5;
    }

    /* Animation Widget Mounts */
    .anim-card {
      margin: 24px 0 28px;
      min-height: 80px;
    }

    /* Lightbox Modal */
    #lightbox-modal {
      position: fixed;
      inset: 0;
      background: rgba(8, 12, 20, 0.92);
      z-index: 2000;
      display: none;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      padding: 24px;
      cursor: zoom-out;
    }

    #lightbox-modal.open {
      display: flex;
    }

    #lightbox-img {
      max-width: 94vw;
      max-height: 84vh;
      border-radius: 10px;
      box-shadow: 0 18px 56px rgba(0, 0, 0, 0.65);
      background: #fff;
      cursor: default;
    }

    #lightbox-caption {
      margin-top: 12px;
      color: #e2e8f0;
      font-size: 14px;
      text-align: center;
      max-width: 80vw;
    }

    #lightbox-close {
      position: fixed;
      top: 18px;
      right: 24px;
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.25);
      border-radius: 999px;
      width: 38px;
      height: 38px;
      font-size: 20px;
      line-height: 1;
      cursor: pointer;
    }

    @media (max-width: 1080px) {
      #toc-sidebar {
        transform: translateX(-100%);
      }
      body.sidebar-open-mobile #toc-sidebar {
        transform: translateX(0);
      }
      .main-wrap {
        margin-left: 0;
        padding: 20px 14px 60px;
      }
      #content {
        padding: 24px 20px 40px;
      }
    }
  </style>
</head>
<body>
  <div id="reading-progress"></div>

  <header class="topbar">
    <div class="topbar-left">
      <button id="btn-toggle-sidebar" class="ui-btn" type="button" title="展开/收起目录">☰ 目录</button>
      <div class="topbar-brand">
        <span>Project V 技术讲义</span>
        <span class="topbar-pill">110 图 · 12 交互实验室</span>
      </div>
    </div>
    <div class="topbar-actions">
      <button id="btn-toggle-theme" class="ui-btn" type="button">☀️ 浅色讲义模式</button>
    </div>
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
  </div>

  <div id="lightbox-modal" role="dialog" aria-modal="true" aria-label="图片放大预览">
    <button id="lightbox-close" type="button" aria-label="关闭预览">×</button>
    <img id="lightbox-img" src="" alt="" />
    <div id="lightbox-caption"></div>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" crossorigin="anonymous"></script>

  <script>
    window.ATLAS_DATA = __ATLAS_DATA_JSON__;
  </script>
  <script>
    __WIDGET_CH0_CH2A__
  </script>
  <script>
    __WIDGET_CH2B_FHS__
  </script>
  <script>
    __WIDGET_CH3_CH5__
  </script>
  <script>
    document.addEventListener('DOMContentLoaded', function () {
      // 1. Render KaTeX Math in both main content and TOC sidebar
      if (typeof renderMathInElement === 'function') {
        var katexOpts = {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false,
          strict: false
        };
        renderMathInElement(document.getElementById('content'), katexOpts);
        renderMathInElement(document.getElementById('toc-nav'), katexOpts);
      }

      // 2. Mount all 12 Interactive Canvas Widgets
      if (typeof window.initWidgetsCh0Ch2a === 'function') {
        window.initWidgetsCh0Ch2a(window.ATLAS_DATA);
      }
      if (typeof window.initWidgetsCh2bFhs === 'function') {
        window.initWidgetsCh2bFhs(window.ATLAS_DATA);
      }
      if (typeof window.initWidgetsCh3Ch5 === 'function') {
        window.initWidgetsCh3Ch5(window.ATLAS_DATA);
      }

      // 3. Light / Dark Academic Theme Toggle
      var themeBtn = document.getElementById('btn-toggle-theme');
      function applyTheme(isLight) {
        document.body.classList.toggle('light-theme', isLight);
        themeBtn.textContent = isLight ? '🌙 深色暗房模式' : '☀️ 浅色讲义模式';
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

      // 4. Collapsible Sidebar Toggle
      var sidebarBtn = document.getElementById('btn-toggle-sidebar');
      sidebarBtn.addEventListener('click', function () {
        if (window.innerWidth <= 1080) {
          document.body.classList.toggle('sidebar-open-mobile');
        } else {
          document.body.classList.toggle('sidebar-collapsed');
        }
      });

      // 5. Reading Progress Bar & Live Scrollspy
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
        var offset = scrollTop + 110;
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
      }

      window.addEventListener('scroll', updateScrollUI, { passive: true });
      updateScrollUI();

      // 6. Click-to-Zoom Lightbox
      var modal = document.getElementById('lightbox-modal');
      var modalImg = document.getElementById('lightbox-img');
      var modalCap = document.getElementById('lightbox-caption');
      var closeBtn = document.getElementById('lightbox-close');

      function openLightbox(src, alt) {
        modalImg.src = src;
        modalImg.alt = alt || '';
        modalCap.textContent = alt || '';
        modal.classList.add('open');
      }
      function closeLightbox() {
        modal.classList.remove('open');
        modalImg.src = '';
      }

      document.getElementById('content').addEventListener('click', function (e) {
        var img = e.target.closest('img.zoomable-img');
        if (!img) return;
        openLightbox(img.getAttribute('src'), img.getAttribute('alt'));
      });
      modal.addEventListener('click', function (e) {
        if (e.target !== modalImg) closeLightbox();
      });
      closeBtn.addEventListener('click', closeLightbox);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeLightbox();
      });
    });
  </script>
</body>
</html>
"""


def main() -> None:
    md_text = MD_PATH.read_text(encoding="utf-8")
    raw_html = convert_markdown_with_math_protection(md_text)
    body_html, toc_html = enhance_html_and_build_toc(raw_html)

    bundle_obj = json.loads(BUNDLE_PATH.read_text(encoding="utf-8"))
    bundle_json = safe_inline_script(json.dumps(bundle_obj, ensure_ascii=False, separators=(",", ":")))

    widget_sources = [
        safe_inline_script(p.read_text(encoding="utf-8"))
        for p in WIDGET_FILES
    ]

    final_html = (
        HTML_TEMPLATE
        .replace("__TOC_HTML__", toc_html)
        .replace("__BODY_HTML__", body_html)
        .replace("__ATLAS_DATA_JSON__", bundle_json)
        .replace("__WIDGET_CH0_CH2A__", widget_sources[0])
        .replace("__WIDGET_CH2B_FHS__", widget_sources[1])
        .replace("__WIDGET_CH3_CH5__", widget_sources[2])
    )

    OUT_PATH.write_text(final_html, encoding="utf-8")
    print(f"Generated {OUT_PATH} ({OUT_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
