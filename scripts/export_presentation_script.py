"""Export full sequential Learning-Mode (62 scenes) and 8-Min Presentation-Mode (14..25 scenes) transcripts from docs/study_guide.html."""

import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"D:\文档\运筹学\project-v-hedging")
HTML_PATH = ROOT / "docs" / "study_guide.html"
OUT_MD = ROOT / "docs" / "presentation_script.md"
OUT_8MIN_MD = ROOT / "docs" / "presentation_script_8min.md"


def format_mm_ss(total_sec: float) -> tuple[int, int]:
    mm = int(total_sec // 60)
    ss = round(total_sec - mm * 60)
    if ss == 60:
        mm += 1
        ss = 0
    return mm, ss


def main() -> None:
    p = sync_playwright().start()
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    ctx.set_offline(True)
    ctx.route("**/*", lambda r: r.abort() if r.request.url.startswith("http") else r.continue_())
    page = ctx.new_page()
    page.goto(HTML_PATH.as_uri(), wait_until="load")
    page.wait_for_timeout(300)

    # 1. Extract all 62 Learning-Mode scenes (ensuring lazy scenes are mounted first)
    learning_data = page.evaluate("""async () => {
        const cards = Array.from(document.querySelectorAll('.anim-card[data-scene]'));
        const out = [];
        for (const card of cards) {
            const num = parseInt(card.getAttribute('data-scene') || '0', 10);
            const meta = (Array.isArray(window.ATLAS_SCENES) ? window.ATLAS_SCENES : []).find(s => Number(s.scene) === num);
            const titleEl = card.querySelector('.anim-title');
            const title = (meta && meta.title) ? String(meta.title).trim() : (titleEl ? titleEl.textContent.trim() : '');
            const host = card.querySelector('div[id]');
            const id = host ? host.id : '';
            if (id && typeof window.ensureSceneMounted === 'function') {
                window.ensureSceneMounted(id);
            }
            const stage = host ? host.querySelector('.cinema-stage') : null;
            const ctrl = (window.STUDIO_STAGES && window.STUDIO_STAGES[id]) || (stage && stage.__studioCtrl) || null;
            let beats = [];
            let hasDeclarative = false;
            const rawCues = ctrl && ((Array.isArray(ctrl.subCues) && ctrl.subCues.length > 0) ? ctrl.subCues : ctrl.beats);
            const parsedCues = Array.isArray(rawCues)
                ? rawCues.map(b => ({ p0: b.p0, p1: b.p1, text: (b.text || '').trim() })).filter(b => b.text)
                : [];
            if (parsedCues.length > 0) {
                hasDeclarative = true;
                beats = parsedCues;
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
            const slides = (ctrl && Array.isArray(ctrl.beats) && ctrl.beats.length > 0) ? ctrl.beats.length : 1;
            const beatSumSec = (ctrl && Array.isArray(ctrl.beats) && ctrl.beats.length > 0 && ctrl.beats.every(b => typeof b.speakSec === 'number' && isFinite(b.speakSec) && b.speakSec > 0))
                ? Math.round(ctrl.beats.reduce((acc, b) => acc + b.speakSec, 0) * 10) / 10
                : 0;
            const targetSec = (ctrl && typeof ctrl.targetSec === 'number' && isFinite(ctrl.targetSec) && ctrl.targetSec > 0)
                ? ctrl.targetSec
                : (beatSumSec > 0 ? beatSumSec : 7.0);
            const pace = (ctrl && typeof ctrl.paceMul === 'number' && isFinite(ctrl.paceMul)) ? ctrl.paceMul : 1.0;
            out.push({ num, id, title, hasDeclarative, beats, slides, targetSec, pace });
        }
        return out;
    }""")

    total = len(learning_data)
    decl_cnt = sum(1 for item in learning_data if item["hasDeclarative"])
    total_sec = round(sum(float(item["targetSec"]) for item in learning_data), 1)
    mm, ss = format_mm_ss(total_sec)
    lines = [
        "# Project V 完整学习讲义口述字幕总稿（自动提取）",
        "",
        f"> 总计同步口述与播放时长：{mm} 分 {ss:02d} 秒（{total_sec:.1f}s，按 5.6 字/秒正常偏快正式汇报语速自适应）",
        f"> 总幕数：**{total}** 幕 | 已接入声明式 `opts.subtitles`：**{decl_cnt}/{total}** 幕 | 采样回退：**{total - decl_cnt}** 幕",
        "",
    ]
    for item in learning_data:
        badge = "`opts.subtitles`" if item["hasDeclarative"] else "`legacy-sampled`"
        lines.append(
            f"## {item['num']:02d}. {item['title']}（`{item['id']}` · {badge}） ({item['slides']} slide · {item['targetSec']:.1f}s)"
        )
        lines.append("")
        for bi, b in enumerate(item["beats"], 1):
            lines.append(f"{bi}. [{b['p0']:.2f}–{b['p1']:.2f}] {b['text']}")
        lines.append("")

    OUT_MD.write_text("\n".join(lines), encoding="utf-8")

    # 2. Switch to Presentation Mode via #btn-mode-pres and extract 8-Min Presentation-Mode scenes (14..25 curated scenes)
    page.click("#btn-mode-pres")
    page.wait_for_timeout(150)

    pres_items = page.evaluate("""async () => {
        const cfgList = Array.isArray(window.PRES_MODE_CONFIG) ? window.PRES_MODE_CONFIG : [];
        const metaList = Array.isArray(window.ATLAS_SCENES) ? window.ATLAS_SCENES : [];
        const estFn = typeof window.estimateSpeakSec === 'function' ? window.estimateSpeakSec : null;
        const out = [];
        for (let i = 0; i < cfgList.length; i++) {
            const cfg = cfgList[i];
            if (!cfg || !cfg.id) continue;
            const id = cfg.id;
            let ctrl = null;
            if (typeof window.ensureSceneMounted === 'function') {
                ctrl = window.ensureSceneMounted(id);
            }
            if (ctrl && typeof ctrl.applyModeConfig === 'function') {
                ctrl.applyModeConfig(true);
            }
            const meta = metaList.find(s => s.widgetId === id);
            const title = (meta && meta.title)
                ? String(meta.title).trim()
                : (id === 'w-pres-ch5-results-mosaic' ? '第五章实证全景四象限汇总' : id);

            const rawBeats = (ctrl && Array.isArray(ctrl.beats) && ctrl.beats.length > 0 && typeof ctrl.applyModeConfig === 'function')
                ? ctrl.beats
                : (Array.isArray(cfg.beats) ? cfg.beats : []);

            const beats = rawBeats.map(b => {
                const txt = String(b.text || '').trim();
                const sec = (typeof b.speakSec === 'number' && isFinite(b.speakSec) && b.speakSec > 0)
                    ? Math.round(b.speakSec * 10) / 10
                    : (estFn ? estFn(txt) : 5.0);
                return {
                    p0: Number(b.p0 || 0),
                    p1: Number(b.p1 != null ? b.p1 : 1),
                    text: txt,
                    speakSec: sec,
                };
            });
            const targetSec = Math.round(beats.reduce((acc, b) => acc + b.speakSec, 0) * 10) / 10;
            out.push({
                num: i + 1,
                id,
                title,
                slides: beats.length || 1,
                targetSec,
                beats,
                unlockObj: Array.isArray(cfg.unlockObj) ? cfg.unlockObj : [],
                unlockCons: Array.isArray(cfg.unlockCons) ? cfg.unlockCons : [],
            });
        }
        return out;
    }""")

    pres_count = len(pres_items)
    pres_total_sec = round(sum(float(item["targetSec"]) for item in pres_items), 1)
    pmm, pss = format_mm_ss(pres_total_sec)

    pres_lines = [
        "# Project V 8分钟答辩汇报口述稿（自动提取）",
        "",
        f"> 总计同步口述与播放时长：**{pmm:02d}:{pss:02d}**（{pmm} 分 {pss:02d} 秒 / {pres_total_sec:.1f}s，预算上限 08:00 / 480.0s）",
        f"> 精选答辩幕数：**{pres_count}** 幕（上限 ≤ 25 幕，按 5.6 字/秒正常偏快正式汇报语速自适应）",
        "",
    ]
    for item in pres_items:
        unlocks = item["unlockObj"] + item["unlockCons"]
        unlock_tag = f" · 解锁 `{', '.join(unlocks)}`" if unlocks else ""
        pres_lines.append(
            f"## {item['num']:02d}. {item['title']}（`{item['id']}`{unlock_tag}） ({item['slides']} slide · {item['targetSec']:.1f}s)"
        )
        pres_lines.append("")
        for bi, b in enumerate(item["beats"], 1):
            pres_lines.append(f"{bi}. [{b['p0']:.2f}–{b['p1']:.2f} | {b['speakSec']:.1f}s] {b['text']}")
        pres_lines.append("")

    OUT_8MIN_MD.write_text("\n".join(pres_lines), encoding="utf-8")

    print(
        f"EXPORTED_SCRIPT learning_scenes={total} declarative={decl_cnt} learning_sec={total_sec:.1f}s ({mm:02d}:{ss:02d}) out={OUT_MD}",
        flush=True,
    )
    print(
        f"EXPORTED_8MIN pres_scenes={pres_count} pres_sec={pres_total_sec:.1f}s ({pmm:02d}:{pss:02d}) out={OUT_8MIN_MD}",
        flush=True,
    )

    ok = (total == 63) and (14 <= pres_count <= 25) and (380.0 <= pres_total_sec <= 480.0)
    if not ok:
        print(
            f"ASSERTION_FAILED: learning_scenes={total} (expected 63), pres_scenes={pres_count} (expected 14..25), pres_total_sec={pres_total_sec:.1f}s (expected 380.0..480.0s)",
            flush=True,
        )
        os._exit(1)
    os._exit(0)


if __name__ == "__main__":
    main()
