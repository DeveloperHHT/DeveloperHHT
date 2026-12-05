#!/usr/bin/env python3
"""Generates assets/rag-demo.svg: a looping demo of the RAG Document Assistant next to its quality numbers.

Usage: python3 Scripts/generate_rag_demo.py

The scores in the animation were taken from the real program on its sample documents
(`main.py ask --json`), and the rings show the results of `main.py eval`: 32 of 32 core questions,
5 of 5 unanswerable questions refused, 1 of 4 "other wording" questions. Nothing here is invented.
"""
from __future__ import annotations

from pathlib import Path
from typing import Dict, List, Sequence, Tuple

OUT = Path(__file__).resolve().parents[1] / "assets" / "rag-demo.svg"
LOOP = 16.0  # seconds

Keyframe = Tuple[float, str]
_rules: List[str] = []
_counter = [0]


def pct(seconds: float) -> str:
    return f"{max(0.0, min(100.0, seconds / LOOP * 100)):.2f}%"


def animate(prop: str, frames: Sequence[Keyframe]) -> str:
    """Registers keyframes (absolute seconds -> value) and returns the class that plays them."""
    _counter[0] += 1
    name = f"k{_counter[0]}"
    body = " ".join(f"{pct(t)} {{ {prop}: {value}; }}" for t, value in frames)
    _rules.append(f"@keyframes {name} {{ {body} }}")
    _rules.append(f".{name} {{ animation: {name} {LOOP}s linear infinite; }}")
    return name


def appear(start: float, end: float, fade: float = 0.25) -> str:
    """Opacity: hidden, visible from start to end, hidden again (relative to the scene, in seconds)."""
    return animate("opacity", [(0, "0"), (start, "0"), (start + fade, "1"), (end, "1"), (end + fade, "0"), (LOOP, "0")])


def wipe(start: float, finish: float, end: float) -> str:
    return animate("transform", [(0, "scaleX(0)"), (start, "scaleX(0)"), (finish, "scaleX(1)"), (end, "scaleX(1)"), (end + 0.25, "scaleX(0)"), (LOOP, "scaleX(0)")])


def text(x: float, y: float, content: str, cls: str, size: int = 15, extra: str = "") -> str:
    return f'<text class="{cls}" x="{x}" y="{y}" font-size="{size}" {extra}>{content}</text>'


def typed(x: float, y: float, content: str, start: float, finish: float, end: float, size: int = 16) -> str:
    """Monospace text revealed from left to right by a clip rectangle."""
    width = len(content) * size * 0.61 + 6
    clip_id = f"c{_counter[0] + 1}"
    klass = wipe(start, finish, end)
    return (
        f'<clipPath id="{clip_id}"><rect class="wipe {klass}" x="{x}" y="{y - size - 2}" width="{width:.0f}" height="{size + 10}"/></clipPath>'
        f'<text class="mono txt" x="{x}" y="{y}" font-size="{size}" clip-path="url(#{clip_id})">{content}</text>'
    )


def scene(t0: float, t1: float, question: str, rows: Sequence[Tuple[str, str, float]], refused: bool) -> str:
    """One question: typed, searched (three passages with scores), answered or refused."""
    fade = appear(t0, t1)
    parts = [f'<g class="{fade}">']
    parts.append(text(40, 100, "›", "mono accent", 16))
    parts.append(typed(58, 100, question, t0 + 0.4, t0 + 2.2, t1))
    parts.append(text(40, 134, "search", "mono dim", 12))
    for index, (doc, score_text, score) in enumerate(rows):
        y = 150 + index * 26
        start = t0 + 2.6 + index * 0.3
        row = appear(start, t1, 0.2)
        grow = animate("transform", [(0, "scaleX(0)"), (start, "scaleX(0)"), (start + 0.7, f"scaleX({max(score, 0.02):.2f})"), (t1, f"scaleX({max(score, 0.02):.2f})"), (t1 + 0.25, "scaleX(0)"), (LOOP, "scaleX(0)")])
        parts.append(f'<g class="{row}">')
        parts.append(text(40, y + 4, doc, "mono dim", 12))
        parts.append(f'<rect x="372" y="{y - 6}" width="140" height="8" rx="4" fill="#21262d"/>')
        parts.append(f'<rect class="bar {grow}" x="372" y="{y - 6}" width="140" height="8" rx="4" fill="{"#f0883e" if refused else "url(#accent)"}"/>')
        parts.append(text(522, y + 4, score_text, "mono txt", 12))
        parts.append("</g>")
    if refused:
        badge = appear(t0 + 4.2, t1, 0.25)
        parts.append(f'<g class="{badge}"><rect x="40" y="232" width="178" height="24" rx="12" fill="#3d2a12" stroke="#f0883e" stroke-opacity=".55"/>'
                     + text(56, 249, "Not in your documents", "sans", 12, 'font-weight="700" fill="#f0a35e"') + "</g>")
        parts.append(typed(40, 288, "I could not find this in the documents.", t0 + 4.5, t0 + 6.0, t1, 15))
        parts.append(f'<g class="{appear(t0 + 6.1, t1, 0.25)}">' + text(40, 316, "Closest passages score 2%. It says so instead of guessing.", "sans dim", 12.5) + "</g>")
    else:
        badge = appear(t0 + 4.2, t1, 0.25)
        parts.append(f'<g class="{badge}"><rect x="40" y="232" width="150" height="24" rx="12" fill="#0f2d1c" stroke="#3fb950" stroke-opacity=".55"/>'
                     + text(56, 249, "Cites its sources", "sans", 12, 'font-weight="700" fill="#56d364"') + "</g>")
        parts.append(typed(40, 288, "Descale the machine every 3 months, or every 6 weeks", t0 + 4.5, t0 + 6.0, t1, 15))
        parts.append(typed(40, 310, "if you live in a hard water area.", t0 + 6.0, t0 + 6.8, t1, 15))
        chip = appear(t0 + 6.9, t1, 0.25)
        parts.append(f'<g class="{chip}"><rect x="356" y="296" width="24" height="18" rx="6" fill="url(#accent)"/>' + text(362, 309, "1", "sans", 12, 'font-weight="700" fill="#0d1117"') + "</g>")
        parts.append(f'<g class="{appear(t0 + 7.0, t1, 0.25)}">' + text(40, 336, "[1] Nimbus-Barista-300-Manual.md · Descaling", "mono dim", 11.5) + "</g>")
    parts.append("</g>")
    return "".join(parts)


def ring(cx: int, cy: int, fraction: float, value_text: str, label: str, sub: str, color: str, start: float) -> str:
    radius = 34
    circumference = 2 * 3.141592653589793 * radius
    full, shown = f"{circumference:.1f}", f"{circumference * (1 - fraction):.1f}"
    fill = animate("stroke-dashoffset", [(0, full), (start, full), (start + 1.6, shown), (LOOP - 0.9, shown), (LOOP - 0.5, full), (LOOP, full)])
    return (
        f'<g><circle cx="{cx}" cy="{cy}" r="{radius}" fill="none" stroke="#21262d" stroke-width="8"/>'
        f'<circle class="ring {fill}" cx="{cx}" cy="{cy}" r="{radius}" fill="none" stroke="{color}" stroke-width="8" stroke-linecap="round"'
        f' stroke-dasharray="{full}" stroke-dashoffset="{full}" transform="rotate(-90 {cx} {cy})"/>'
        + text(cx, cy + 6, value_text, "sans txt", 17, 'font-weight="700" text-anchor="middle"')
        + text(cx, cy + 56, label, "sans txt", 12.5, 'font-weight="600" text-anchor="middle"')
        + text(cx, cy + 72, sub, "sans dim", 11, 'text-anchor="middle"')
        + "</g>"
    )


def build() -> str:
    a = scene(0.0, 8.4, "How often should I descale the Nimbus machine?",
              [("Nimbus-Barista-300-Manual · Descaling", "65%", 0.65), ("Nimbus-Barista-300-Manual · Warranty", "39%", 0.39), ("Nimbus-Barista-300-Manual · First start", "32%", 0.32)], refused=False)
    b = scene(8.7, 15.8, "What is the capital of France?",
              [("Office-Visitor-Notes · Wi-Fi and parking", "2%", 0.02), ("Trailhead-Bike-Maintenance · Tyre pressure", "2%", 0.02)], refused=True)
    rings = "".join([
        ring(738, 128, 1.0, "32/32", "Core questions", "answered and cited", "#3fb950", 0.6),
        ring(896, 128, 1.0, "5/5", "Unknown refused", "no guessing", "#3fb950", 0.9),
        ring(738, 262, 1.0, "100%", "Right passage first", "hit at rank 1", "#58a6ff", 1.2),
        ring(896, 262, 0.25, "1/4", "Other wording", "the honest weak spot", "#f0883e", 1.5),
    ])
    css = "\n    ".join(_rules)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 380" width="1000" height="380" role="img" aria-labelledby="t d">
  <title id="t">RAG Document Assistant: a question answered with a source, a question refused, and the quality numbers</title>
  <desc id="d">A looping demo. First the assistant is asked how often to descale a coffee machine; it ranks three passages (65%, 39%, 32%) and answers with a citation. Then it is asked for the capital of France, finds nothing relevant (2%) and refuses. On the right, the evaluation results: 32 of 32 core questions, 5 of 5 unknown questions refused, 100% right passage first, and 1 of 4 questions with other wording.</desc>
  <defs>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#58a6ff"/><stop offset="1" stop-color="#bc8cff"/></linearGradient>
  </defs>
  <style>
    .sans {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }}
    .mono {{ font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; }}
    .txt {{ fill: #e6edf3; }} .dim {{ fill: #7d8590; }} .accent {{ fill: #58a6ff; }}
    .wipe, .bar {{ transform-box: fill-box; transform-origin: left center; }}
    .shine {{ animation: shine 4s ease-in-out infinite; }}
    @keyframes shine {{ 0%,100% {{ opacity: .55; }} 50% {{ opacity: 1; }} }}
    @keyframes blink {{ 0%,49% {{ opacity: 1; }} 50%,100% {{ opacity: 0; }} }}
    .cursor {{ animation: blink 1s steps(1) infinite; }}
    {css}
  </style>

  <rect x="1" y="1" width="998" height="378" rx="16" fill="#0d1117" stroke="#30363d" stroke-width="2"/>
  <rect class="shine" x="1" y="1" width="998" height="4" rx="2" fill="url(#accent)"/>

  <!-- left: the assistant -->
  <circle cx="30" cy="30" r="5" fill="#ff5f56"/><circle cx="48" cy="30" r="5" fill="#ffbd2e"/><circle cx="66" cy="30" r="5" fill="#27c93f"/>
  <text class="sans dim" x="90" y="34" font-size="12.5">RAG Document Assistant · local mode, no API key</text>
  <line x1="24" y1="52" x2="600" y2="52" stroke="#21262d"/>
  <text class="mono dim" x="40" y="78" font-size="12">answers come from the six sample documents</text>
  {a}
  {b}

  <!-- right: the quality gate -->
  <line x1="620" y1="24" x2="620" y2="356" stroke="#21262d"/>
  <text class="sans txt" x="640" y="40" font-size="15" font-weight="700">Measured, not claimed</text>
  <text class="sans dim" x="640" y="58" font-size="12">36 questions, run on every push</text>
  {rings}
  <text class="sans dim" x="640" y="366" font-size="10.5">The core set was used while tuning; the other-wording set was not.</text>
</svg>
'''


if __name__ == "__main__":
    OUT.write_text(build(), encoding="utf-8")
    print(f"wrote {OUT} ({OUT.stat().st_size / 1024:.1f} KB)")
