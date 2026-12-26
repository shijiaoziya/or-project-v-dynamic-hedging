"""Offline KaTeX 0.16.11 packager and Playwright pre-renderer.

Downloads katex@0.16.11 assets (CSS, JS, auto-render, and all .woff2 fonts)
into ``katex_cache/``, builds a self-contained CSS string with base64-inlined
woff2 fonts (stripping .woff/.ttf fallbacks), and provides batch formula
pre-rendering via Playwright Chromium + local katex.min.js.
"""

from __future__ import annotations

import base64
import html as html_lib
import re
import ssl
import urllib.error
import urllib.request
from collections.abc import Iterable
from pathlib import Path

from playwright.sync_api import sync_playwright

KATEX_VERSION = "0.16.11"
CDN_BASE = f"https://cdn.jsdelivr.net/npm/katex@{KATEX_VERSION}/dist"
CACHE_DIR = Path(__file__).resolve().parent / "katex_cache"
FONTS_DIR = CACHE_DIR / "fonts"

CORE_ASSETS = (
    "katex.min.css",
    "katex.min.js",
    "contrib/auto-render.min.js",
)

_WOFF2_URL_RE = re.compile(r"url\((fonts/[^)]+\.woff2)\)")
_FALLBACK_SRC_RE = re.compile(
    r",?\s*url\([^)]+\.(?:woff|ttf)\)\s*format\([^)]+\)"
)


def _download_urllib(url: str, timeout: float = 30.0) -> bytes:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"},
    )
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        return resp.read()


def _download_many(urls_and_dests: list[tuple[str, Path]]) -> None:
    """Download (url, dest) pairs via urllib, falling back to Playwright."""
    remaining: list[tuple[str, Path]] = []
    for url, dest in urls_and_dests:
        dest.parent.mkdir(parents=True, exist_ok=True)
        try:
            data = _download_urllib(url)
            dest.write_bytes(data)
        except (urllib.error.URLError, TimeoutError, OSError):
            remaining.append((url, dest))

    if not remaining:
        return

    with sync_playwright() as p:
        req_ctx = p.request.new_context()
        try:
            for url, dest in remaining:
                resp = req_ctx.get(url, timeout=30_000)
                if not resp.ok:
                    raise RuntimeError(
                        f"Failed to download {url}: HTTP {resp.status}"
                    )
                dest.write_bytes(resp.body())
        finally:
            req_ctx.dispose()


def ensure_katex_cache(force: bool = False) -> Path:
    """Download KaTeX 0.16.11 core assets and all referenced .woff2 fonts."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    FONTS_DIR.mkdir(parents=True, exist_ok=True)

    core_tasks: list[tuple[str, Path]] = []
    for rel in CORE_ASSETS:
        dest = CACHE_DIR / rel
        if force or not dest.exists() or dest.stat().st_size == 0:
            core_tasks.append((f"{CDN_BASE}/{rel}", dest))

    if core_tasks:
        _download_many(core_tasks)

    css_text = (CACHE_DIR / "katex.min.css").read_text(encoding="utf-8")
    woff2_rels = sorted(set(_WOFF2_URL_RE.findall(css_text)))
    if not woff2_rels:
        raise RuntimeError("No .woff2 font URLs found in katex.min.css")

    font_tasks: list[tuple[str, Path]] = []
    for rel in woff2_rels:
        dest = CACHE_DIR / rel
        if force or not dest.exists() or dest.stat().st_size == 0:
            font_tasks.append((f"{CDN_BASE}/{rel}", dest))

    if font_tasks:
        _download_many(font_tasks)

    return CACHE_DIR


def build_inlined_katex_css() -> str:
    """Return katex.min.css with .woff/.ttf stripped and .woff2 base64-inlined."""
    ensure_katex_cache()
    css_text = (CACHE_DIR / "katex.min.css").read_text(encoding="utf-8")

    # Strip .woff and .ttf fallback entries from @font-face src declarations.
    css_text = _FALLBACK_SRC_RE.sub("", css_text)
    # Clean up any leading comma if a fallback was first in src:.
    css_text = re.sub(r"src:\s*,", "src:", css_text)

    b64_cache: dict[str, str] = {}

    def _replace_woff2(match: re.Match[str]) -> str:
        rel = match.group(1)
        if rel not in b64_cache:
            font_bytes = (CACHE_DIR / rel).read_bytes()
            b64_cache[rel] = base64.b64encode(font_bytes).decode("ascii")
        return f"url(data:font/woff2;base64,{b64_cache[rel]})"

    inlined = _WOFF2_URL_RE.sub(_replace_woff2, css_text)
    if "url(fonts/" in inlined:
        raise RuntimeError("Unreplaced font URL remains in inlined KaTeX CSS")
    return inlined


def prerender_formulas(formulas: Iterable[tuple[str, bool]]) -> list[str]:
    """Pre-render (tex, display_mode) pairs using Playwright + local katex.min.js."""
    ensure_katex_cache()
    items = [[tex, bool(display)] for tex, display in formulas]
    if not items:
        return []

    katex_js_path = CACHE_DIR / "katex.min.js"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            context = browser.new_context()
            context.set_offline(True)
            page = context.new_page()
            page.set_content("<!DOCTYPE html><html><head></head><body></body></html>")
            page.add_script_tag(path=str(katex_js_path))
            rendered: list[str] = page.evaluate(
                """(items) => items.map(([tex, displayMode]) =>
                    window.katex.renderToString(tex, {
                        displayMode: Boolean(displayMode),
                        throwOnError: false,
                        strict: false
                    })
                )""",
                items,
            )
            return rendered
        finally:
            browser.close()


_SKIP_TAG_RE = re.compile(
    r"(<(?:script|style|pre|code|textarea)\b[^>]*>.*?</(?:script|style|pre|code|textarea)>)",
    re.IGNORECASE | re.DOTALL,
)
_MATH_TOKEN_RE = re.compile(
    r"\$\$(.+?)\$\$|\\\[(.+?)\\\]|\\\((.+?)\\\)|(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)(?<!\\)\$",
    re.DOTALL,
)


def prerender_html_math_offline(html_str: str) -> str:
    """Pre-render LaTeX delimiters ($$...$$, \\[...\\], \\(...\\), $...$) in HTML."""
    segments = _SKIP_TAG_RE.split(html_str)
    tokens: list[tuple[int, int, int, str, bool]] = []

    for idx, seg in enumerate(segments):
        if idx % 2 == 1:
            continue
        for m in _MATH_TOKEN_RE.finditer(seg):
            if m.group(1) is not None:
                tex, display = m.group(1), True
            elif m.group(2) is not None:
                tex, display = m.group(2), True
            elif m.group(3) is not None:
                tex, display = m.group(3), False
            else:
                tex, display = m.group(4), False
            tokens.append((idx, m.start(), m.end(), html_lib.unescape(tex), display))

    if not tokens:
        return html_str

    rendered_list = prerender_formulas((t[3], t[4]) for t in tokens)

    by_seg: dict[int, list[tuple[int, int, str]]] = {}
    for (seg_idx, start, end, _, _), rendered_html in zip(tokens, rendered_list):
        by_seg.setdefault(seg_idx, []).append((start, end, rendered_html))

    for seg_idx, replacements in by_seg.items():
        seg = segments[seg_idx]
        parts: list[str] = []
        cursor = 0
        for start, end, repl in replacements:
            parts.append(seg[cursor:start])
            parts.append(repl)
            cursor = end
        parts.append(seg[cursor:])
        segments[seg_idx] = "".join(parts)

    return "".join(segments)


def verify_offline_rendering() -> dict[str, object]:
    """Verify 100% offline rendering of inlined CSS + pre-rendered KaTeX HTML."""
    inlined_css = build_inlined_katex_css()
    sample_tex = r"\text{RV}_5 = \sqrt{\sum_{i=1}^5 r_i^2}"
    rendered_html = prerender_formulas([(sample_tex, True)])[0]

    test_html = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'>"
        f"<style>{inlined_css}</style></head>"
        f"<body><div id='math'>{rendered_html}</div></body></html>"
    )

    requests_seen: list[str] = []
    errors_seen: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            context = browser.new_context()
            context.set_offline(True)
            page = context.new_page()
            page.on("request", lambda req: requests_seen.append(req.url))
            page.on("pageerror", lambda err: errors_seen.append(str(err)))
            page.on(
                "console",
                lambda msg: errors_seen.append(msg.text)
                if msg.type == "error"
                else None,
            )

            page.set_content(test_html, wait_until="load")
            metrics = page.evaluate(
                """async () => {
                    await document.fonts.ready;
                    const el = document.querySelector('#math .katex');
                    const rect = el ? el.getBoundingClientRect() : null;
                    const loadedFonts = Array.from(document.fonts)
                        .filter(f => f.status === 'loaded')
                        .map(f => f.family);
                    return {
                        hasKatex: Boolean(el),
                        width: rect ? rect.width : 0,
                        height: rect ? rect.height : 0,
                        loadedFontCount: loadedFonts.length,
                        textContent: el ? el.textContent : ''
                    };
                }"""
            )
        finally:
            browser.close()

    cache_files = [f for f in CACHE_DIR.rglob("*") if f.is_file()]
    total_cache_bytes = sum(f.stat().st_size for f in cache_files)
    woff2_count = len(list(FONTS_DIR.glob("*.woff2")))

    result = {
        "cache_dir": str(CACHE_DIR),
        "cache_file_count": len(cache_files),
        "woff2_font_count": woff2_count,
        "cache_size_kb": round(total_cache_bytes / 1024, 1),
        "inlined_css_kb": round(len(inlined_css.encode("utf-8")) / 1024, 1),
        "network_requests": len(requests_seen),
        "errors": len(errors_seen),
        "error_details": errors_seen,
        **metrics,
    }
    if result["network_requests"] != 0 or result["errors"] != 0 or not result["hasKatex"]:
        raise RuntimeError(f"Offline verification failed: {result}")
    return result


if __name__ == "__main__":
    import json

    summary = verify_offline_rendering()
    print(json.dumps(summary, indent=2, ensure_ascii=False))
