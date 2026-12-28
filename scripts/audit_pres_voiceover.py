#!/usr/bin/env python3
"""
Audit presentation voiceover MP3 clips in docs/audio/ using FunASR (fsmn-vad + paraformer-zh)
and pypinyin pronunciation-level edit distance.

Outputs:
  - <out-dir>/voiceover_audit_report.json
  - <out-dir>/voiceover_audit_report.md
  - Concise per-clip summary table to stdout

Usage:
  D:\\文档\\运筹学\\.tts_cache\\venv_genie\\Scripts\\python.exe scripts/audit_pres_voiceover.py
  D:\\文档\\运筹学\\.tts_cache\\venv_genie\\Scripts\\python.exe scripts/audit_pres_voiceover.py --only pres_01_b1,pres_04_b2
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

# Set ModelScope cache before importing funasr so models load from local cache.
MODELSCOPE_CACHE = r"d:\文档\运筹学\.tts_cache\modelscope"
os.environ["MODELSCOPE_CACHE"] = MODELSCOPE_CACHE

import soundfile as sf
from funasr import AutoModel
from pypinyin import Style, lazy_pinyin

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "docs" / "audio"
MANIFEST_PATH = AUDIO_DIR / "manifest.json"
DEFAULT_OUT_DIR = Path(
    r"C:\Users\Lenovo\.gemini\antigravity\brain\f816e7b7-bb31-4c3e-a87b-77e312a750d7\scratch"
)

ANOMALOUS_PAUSE_SEC = 0.70
TRAILING_GAP_SEC = 0.35
TRAILING_SEG_LEN_SEC = 0.25

_CJK_RE = re.compile(r"[\u4e00-\u9fff]")
_ASCII_ALNUM_RE = re.compile(r"[A-Za-z0-9]")


@dataclass
class ClipTarget:
    clip_id: str
    filename: str
    mp3_path: Path
    widget_id: str
    expected_text: str
    manifest_sec: float | None


def _normalize_clip_id(name: str) -> str:
    stem = Path(name.strip()).stem
    return stem


def load_targets(only: list[str] | None) -> list[ClipTarget]:
    """Load target clips from docs/audio/manifest.json, falling back to build_pres_voiceover."""
    targets: list[ClipTarget] = []
    seen: set[str] = set()

    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        for wid, items in manifest.get("scenes", {}).items():
            for item in items:
                rel_file = item["file"]
                fname = Path(rel_file).name
                clip_id = Path(fname).stem
                targets.append(
                    ClipTarget(
                        clip_id=clip_id,
                        filename=fname,
                        mp3_path=AUDIO_DIR / fname,
                        widget_id=wid,
                        expected_text=item.get("spokenText", ""),
                        manifest_sec=item.get("sec"),
                    )
                )
                seen.add(clip_id)

    # Fallback to build_pres_voiceover.SPOKEN_OVERRIDES if manifest is absent or incomplete
    if not targets or (only and any(_normalize_clip_id(x) not in seen for x in only)):
        sys.path.insert(0, str(ROOT / "scripts"))
        import build_pres_voiceover as bpv  # type: ignore

        config = bpv.load_pres_mode_config()
        for s_idx, scene in enumerate(config, start=1):
            wid = scene["id"]
            for b_idx, beat in enumerate(scene.get("beats", [])):
                fname = f"pres_{s_idx:02d}_b{b_idx + 1}.mp3"
                clip_id = Path(fname).stem
                if clip_id in seen:
                    continue
                spoken = bpv.SPOKEN_OVERRIDES.get((wid, b_idx)) or bpv.latex_to_speech_zh(
                    beat.get("text", "")
                )
                targets.append(
                    ClipTarget(
                        clip_id=clip_id,
                        filename=fname,
                        mp3_path=AUDIO_DIR / fname,
                        widget_id=wid,
                        expected_text=spoken,
                        manifest_sec=None,
                    )
                )
                seen.add(clip_id)

    if only:
        wanted = {_normalize_clip_id(x) for x in only if x.strip()}
        target_map = {t.clip_id: t for t in targets}
        missing = sorted(wanted - set(target_map))
        if missing:
            raise SystemExit(f"Unknown clip(s) in --only: {', '.join(missing)}")
        targets = [t for t in targets if t.clip_id in wanted]

    return targets


def tokenize_for_pinyin_compare(text: str) -> tuple[list[str], list[str]]:
    """
    Convert text into aligned (pinyin_or_letter_tokens, surface_chars).
    - Chinese characters -> toneless pinyin (Style.NORMAL)
    - ASCII letters/digits -> lowercased single characters (ignores spacing between English letters)
    - Punctuation and whitespace are ignored.
    """
    tokens: list[str] = []
    chars: list[str] = []
    for ch in text:
        if _CJK_RE.match(ch):
            py = lazy_pinyin(ch, style=Style.NORMAL, errors="default")
            tokens.append(py[0] if py else ch)
            chars.append(ch)
        elif _ASCII_ALNUM_RE.match(ch):
            tokens.append(ch.lower())
            chars.append(ch.lower())
    return tokens, chars


def compute_token_diff(
    exp_tokens: list[str],
    exp_chars: list[str],
    asr_tokens: list[str],
    asr_chars: list[str],
) -> tuple[int, list[dict[str, str]]]:
    """Compute Levenshtein edit distance and grouped mismatch spans."""
    n, m = len(exp_tokens), len(asr_tokens)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        dp[i][0] = i
    for j in range(1, m + 1):
        dp[0][j] = j

    for i in range(1, n + 1):
        ei = exp_tokens[i - 1]
        row = dp[i]
        prev_row = dp[i - 1]
        for j in range(1, m + 1):
            cost = 0 if ei == asr_tokens[j - 1] else 1
            row[j] = min(
                prev_row[j] + 1,      # delete
                row[j - 1] + 1,       # insert
                prev_row[j - 1] + cost,  # match / replace
            )

    # Backtrack operations
    ops: list[tuple[str, int, int]] = []
    i, j = n, m
    while i > 0 or j > 0:
        if i > 0 and j > 0 and exp_tokens[i - 1] == asr_tokens[j - 1] and dp[i][j] == dp[i - 1][j - 1]:
            ops.append(("equal", i - 1, j - 1))
            i -= 1
            j -= 1
        elif i > 0 and j > 0 and dp[i][j] == dp[i - 1][j - 1] + 1:
            ops.append(("replace", i - 1, j - 1))
            i -= 1
            j -= 1
        elif i > 0 and dp[i][j] == dp[i - 1][j] + 1:
            ops.append(("delete", i - 1, -1))
            i -= 1
        else:
            ops.append(("insert", -1, j - 1))
            j -= 1
    ops.reverse()

    # Group contiguous non-equal ops into readable mismatch spans
    mismatches: list[dict[str, str]] = []
    buf_exp_t: list[str] = []
    buf_exp_c: list[str] = []
    buf_asr_t: list[str] = []
    buf_asr_c: list[str] = []

    def flush() -> None:
        if not buf_exp_t and not buf_asr_t:
            return
        if buf_exp_t and buf_asr_t:
            op = "replace"
        elif buf_exp_t:
            op = "delete"
        else:
            op = "insert"
        mismatches.append(
            {
                "op": op,
                "expected_chars": "".join(buf_exp_c),
                "asr_chars": "".join(buf_asr_c),
                "expected_pinyin": " ".join(buf_exp_t),
                "asr_pinyin": " ".join(buf_asr_t),
            }
        )
        buf_exp_t.clear()
        buf_exp_c.clear()
        buf_asr_t.clear()
        buf_asr_c.clear()

    for op, ei, aj in ops:
        if op == "equal":
            flush()
        else:
            if ei >= 0:
                buf_exp_t.append(exp_tokens[ei])
                buf_exp_c.append(exp_chars[ei])
            if aj >= 0:
                buf_asr_t.append(asr_tokens[aj])
                buf_asr_c.append(asr_chars[aj])
    flush()

    return dp[n][m], mismatches


def analyze_clip(
    target: ClipTarget,
    asr_model: AutoModel,
    vad_model: AutoModel,
) -> dict[str, Any]:
    """Run VAD + ASR on a single MP3 clip and compute audit metrics."""
    if not target.mp3_path.exists():
        return {
            "clip_id": target.clip_id,
            "filename": target.filename,
            "widget_id": target.widget_id,
            "error": f"Missing file: {target.mp3_path}",
            "flags": ["MISSING_FILE"],
        }

    info = sf.info(str(target.mp3_path))
    duration_sec = round(float(info.duration), 3)

    vad_res = vad_model.generate(input=str(target.mp3_path))
    raw_vad_ms: list[list[int]] = vad_res[0].get("value", []) if vad_res else []
    vad_segments = [[round(s / 1000.0, 3), round(e / 1000.0, 3)] for s, e in raw_vad_ms]

    speech_sec = round(sum(max(0.0, (e - s) / 1000.0) for s, e in raw_vad_ms), 3)
    speech_ratio = round(speech_sec / duration_sec, 4) if duration_sec > 0 else 0.0

    vad_gaps = [
        max(0.0, (raw_vad_ms[idx][0] - raw_vad_ms[idx - 1][1]) / 1000.0)
        for idx in range(1, len(raw_vad_ms))
    ]
    vad_max_gap = max(vad_gaps) if vad_gaps else 0.0

    asr_res = asr_model.generate(input=str(target.mp3_path), batch_size_s=300)
    asr_text = (asr_res[0].get("text", "") if asr_res else "").strip()
    token_ts: list[list[int]] = asr_res[0].get("timestamp", []) if asr_res else []
    token_gaps = [
        max(0.0, (token_ts[idx][0] - token_ts[idx - 1][1]) / 1000.0)
        for idx in range(1, len(token_ts))
    ]
    token_max_gap = max(token_gaps) if token_gaps else 0.0
    max_internal_gap_sec = round(max(vad_max_gap, token_max_gap), 3)

    flags: list[str] = []
    if max_internal_gap_sec > ANOMALOUS_PAUSE_SEC:
        flags.append("ANOMALOUS_PAUSE")

    trailing_artifact = False
    if len(raw_vad_ms) >= 2:
        last_seg_len = (raw_vad_ms[-1][1] - raw_vad_ms[-1][0]) / 1000.0
        last_gap = (raw_vad_ms[-1][0] - raw_vad_ms[-2][1]) / 1000.0
        if last_seg_len < TRAILING_SEG_LEN_SEC and last_gap > TRAILING_GAP_SEC:
            trailing_artifact = True
            flags.append("TRAILING_ARTIFACT")

    exp_tokens, exp_chars = tokenize_for_pinyin_compare(target.expected_text)
    asr_tokens, asr_chars = tokenize_for_pinyin_compare(asr_text)
    edit_dist, mismatches = compute_token_diff(exp_tokens, exp_chars, asr_tokens, asr_chars)
    pinyin_error_rate = round(edit_dist / max(1, len(exp_tokens)), 4)

    chars_per_sec = round(len(exp_tokens) / speech_sec, 2) if speech_sec > 0 else 0.0

    return {
        "clip_id": target.clip_id,
        "filename": target.filename,
        "widget_id": target.widget_id,
        "manifest_sec": target.manifest_sec,
        "duration_sec": duration_sec,
        "speech_sec": speech_sec,
        "speech_ratio": speech_ratio,
        "chars_per_sec": chars_per_sec,
        "vad_segment_count": len(vad_segments),
        "vad_segments": vad_segments,
        "max_internal_gap_sec": max_internal_gap_sec,
        "vad_max_gap_sec": round(vad_max_gap, 3),
        "token_max_gap_sec": round(token_max_gap, 3),
        "trailing_artifact": trailing_artifact,
        "flags": flags,
        "expected_token_count": len(exp_tokens),
        "asr_token_count": len(asr_tokens),
        "pinyin_edit_distance": edit_dist,
        "pinyin_error_rate": pinyin_error_rate,
        "mismatched_tokens": mismatches,
        "expected_text": target.expected_text,
        "asr_text": asr_text,
    }


def write_reports(results: list[dict[str, Any]], out_dir: Path) -> tuple[Path, Path]:
    """Write voiceover_audit_report.json and voiceover_audit_report.md."""
    out_dir.mkdir(parents=True, exist_ok=True)
    json_path = out_dir / "voiceover_audit_report.json"
    md_path = out_dir / "voiceover_audit_report.md"

    flagged = [r for r in results if r.get("flags")]
    summary = {
        "total_clips": len(results),
        "flagged_clips": len(flagged),
        "anomalous_pause_clips": [r["clip_id"] for r in results if "ANOMALOUS_PAUSE" in r.get("flags", [])],
        "trailing_artifact_clips": [r["clip_id"] for r in results if "TRAILING_ARTIFACT" in r.get("flags", [])],
        "mean_pinyin_error_rate": round(
            sum(r.get("pinyin_error_rate", 0.0) for r in results) / max(1, len(results)), 4
        ),
        "clips": results,
    }
    json_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

    lines = [
        "# Voiceover Audit Report",
        "",
        f"- Total clips audited: **{summary['total_clips']}**",
        f"- Flagged clips: **{summary['flagged_clips']}**",
        f"- Mean pinyin error rate: **{summary['mean_pinyin_error_rate']:.4f}**",
        "",
        "| Clip | Dur (s) | Speech (s) | Ratio | Char/s | VAD Segs | Max Gap (s) | Pinyin Edits | PER | Flags |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |",
    ]
    for r in results:
        if "error" in r:
            lines.append(f"| {r['clip_id']} | - | - | - | - | - | - | - | - | {','.join(r['flags'])} |")
            continue
        flags_str = ",".join(r["flags"]) if r["flags"] else "OK"
        lines.append(
            f"| {r['clip_id']} | {r['duration_sec']:.2f} | {r['speech_sec']:.2f} | "
            f"{r['speech_ratio']:.3f} | {r['chars_per_sec']:.2f} | {r['vad_segment_count']} | "
            f"{r['max_internal_gap_sec']:.3f} | {r['pinyin_edit_distance']} | "
            f"{r['pinyin_error_rate']:.4f} | {flags_str} |"
        )

    lines.append("")
    lines.append("## Mismatched Tokens Detail")
    lines.append("")
    for r in results:
        if "error" in r:
            continue
        lines.append(f"### {r['clip_id']} (`{r['widget_id']}`)")
        lines.append(f"- Flags: `{', '.join(r['flags']) if r['flags'] else 'OK'}`")
        lines.append(
            f"- Pinyin edit distance: `{r['pinyin_edit_distance']}` / `{r['expected_token_count']}` "
            f"(PER = `{r['pinyin_error_rate']:.4f}`)"
        )
        mismatches = r.get("mismatched_tokens", [])
        if mismatches:
            lines.append("- Mismatches:")
            for m in mismatches:
                lines.append(
                    f"  - `{m['op']}`: expected `{m['expected_chars']}` ({m['expected_pinyin']}) "
                    f"-> asr `{m['asr_chars']}` ({m['asr_pinyin']})"
                )
        else:
            lines.append("- Mismatches: none")
        lines.append("")

    md_path.write_text("\n".join(lines), encoding="utf-8")
    return json_path, md_path


def print_summary_table(results: list[dict[str, Any]]) -> None:
    """Print a concise per-clip summary table."""
    header = (
        f"{'CLIP':<12} {'DUR':>6} {'SPCH':>6} {'RATIO':>6} {'C/S':>5} "
        f"{'SEGS':>4} {'MAXGAP':>7} {'EDITS':>5} {'PER':>6}  FLAGS"
    )
    print("\n" + header)
    print("-" * len(header))
    for r in results:
        if "error" in r:
            print(f"{r['clip_id']:<12} {'-':>6} {'-':>6} {'-':>6} {'-':>5} {'-':>4} {'-':>7} {'-':>5} {'-':>6}  {','.join(r['flags'])}")
            continue
        flags_str = ",".join(r["flags"]) if r["flags"] else "OK"
        print(
            f"{r['clip_id']:<12} {r['duration_sec']:6.2f} {r['speech_sec']:6.2f} "
            f"{r['speech_ratio']:6.3f} {r['chars_per_sec']:5.2f} {r['vad_segment_count']:4d} "
            f"{r['max_internal_gap_sec']:7.3f} {r['pinyin_edit_distance']:5d} "
            f"{r['pinyin_error_rate']:6.4f}  {flags_str}"
        )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Audit presentation voiceover MP3s with FunASR + pypinyin.")
    parser.add_argument(
        "--only",
        type=str,
        default=None,
        help="Comma-separated clip IDs or filenames (e.g. pres_01_b1,pres_04_b2). Default: all 24 clips.",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=DEFAULT_OUT_DIR,
        help=f"Directory for voiceover_audit_report.json/.md (default: {DEFAULT_OUT_DIR})",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    only_list = [s.strip() for s in args.only.split(",")] if args.only else None
    targets = load_targets(only_list)
    print(f"[audit] Loaded {len(targets)} clip target(s); MODELSCOPE_CACHE={MODELSCOPE_CACHE}")

    asr_model = AutoModel(
        model="paraformer-zh",
        vad_model="fsmn-vad",
        device="cpu",
        disable_update=True,
    )
    vad_model = AutoModel(
        model="fsmn-vad",
        device="cpu",
        disable_update=True,
    )

    results = [analyze_clip(t, asr_model, vad_model) for t in targets]
    json_path, md_path = write_reports(results, args.out_dir)
    print_summary_table(results)
    print(f"\n[audit] Wrote JSON: {json_path}")
    print(f"[audit] Wrote MD:   {md_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
