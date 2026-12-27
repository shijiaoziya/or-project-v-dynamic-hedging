"""Export full sequential presenter spoken transcript from docs/study_guide.html."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(r"D:\文档\运筹学\project-v-hedging")
HTML_PATH = ROOT / "docs" / "study_guide.html"
OUT_MD = ROOT / "docs" / "presentation_script.md"


def main() -> None:
    p = sync_playwright().start()
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    ctx.set_offline(True)
    ctx.route("**/*", lambda r: r.abort() if r.request.url.startswith("http") else r.continue_())
    page = ctx.new_page()
    page.goto(HTML_PATH.as_uri(), wait_until="load")
    page.wait_for_timeout(300)

    data = page.evaluate("""async () => {
        const cards = Array.from(document.querySelectorAll('.anim-card[data-scene]'));
        const out = [];
        for (const card of cards) {
            const num = parseInt(card.getAttribute('data-scene') || '0', 10);
            const meta = (Array.isArray(window.ATLAS_SCENES) ? window.ATLAS_SCENES : []).find(s => Number(s.scene) === num);
            const titleEl = card.querySelector('.anim-title');
            const title = (meta && meta.title) ? String(meta.title).trim() : (titleEl ? titleEl.textContent.trim() : '');
            const host = card.querySelector('div[id]');
            const id = host ? host.id : '';
            const stage = host ? host.querySelector('.cinema-stage') : null;
            const ctrl = (window.STUDIO_STAGES && window.STUDIO_STAGES[id]) || (stage && stage.__studioCtrl) || null;
            let beats = [];
            let hasDeclarative = false;
            if (ctrl && Array.isArray(ctrl.beats) && ctrl.beats.length > 0) {
                hasDeclarative = true;
                beats = ctrl.beats.map(b => ({ p0: b.p0, p1: b.p1, text: (b.text || '').trim() })).filter(b => b.text);
            } else {
                const subEl = card.querySelector('.cinema-subtitle');
                const bar = card.querySelector('.cinema-progress');
                const seen = [];
                for (let k = 0; k < 25; k++) {
                    const f = 0.02 + (0.96 * k / 24);
                    if (ctrl && typeof ctrl.seekFrac === 'function') {
                        ctrl.seekFrac(f);
                    } else if (bar) {
                        const r = bar.getBoundingClientRect();
                        bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width * f, clientY: r.top + 1 }));
                        bar.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: r.left + r.width * f, clientY: r.top + 1 }));
                    }
                    const txt = (ctrl && ctrl._lastSubText)
                        ? ctrl._lastSubText.trim()
                        : ((subEl && subEl.dataset && subEl.dataset.rawSub) ? subEl.dataset.rawSub.trim() : (subEl ? subEl.textContent.trim() : ''));
                    if (txt && (!seen.length || seen[seen.length - 1].text !== txt)) {
                        seen.push({ p0: Number(f.toFixed(2)), p1: Number(f.toFixed(2)), text: txt });
                    }
                }
                beats = seen;
            }
            out.push({ num, id, title, hasDeclarative, beats });
        }
        return out;
    }""")

    total = len(data)
    decl_cnt = sum(1 for item in data if item["hasDeclarative"])
    lines = [
        "# Project V 全片汇报口述字幕总稿（自动提取）",
        "",
        f"> 总幕数：**{total}** 幕 | 已接入声明式 `opts.subtitles`：**{decl_cnt}/{total}** 幕 | 采样回退：**{total - decl_cnt}** 幕",
        "",
    ]
    for item in data:
        badge = "`opts.subtitles`" if item["hasDeclarative"] else "`legacy-sampled`"
        lines.append(f"## {item['num']:02d}. {item['title']}（`{item['id']}` · {badge}）")
        lines.append("")
        for bi, b in enumerate(item["beats"], 1):
            lines.append(f"{bi}. [{b['p0']:.2f}–{b['p1']:.2f}] {b['text']}")
        lines.append("")

    OUT_MD.write_text("\n".join(lines), encoding="utf-8")
    print(f"EXPORTED_SCRIPT scenes={total} declarative={decl_cnt} out={OUT_MD}", flush=True)
    os._exit(0 if total > 0 else 1)


if __name__ == "__main__":
    main()
