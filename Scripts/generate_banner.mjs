#!/usr/bin/env node
// Generates assets/banner.svg (the agent run banner) and assets/ask/*.svg (the "ask the agent" buttons).
// The banner mirrors the hero of hasanhuseyintayap.com: an H²T core, six nodes, and a scripted run
// (planner -> rag -> tools -> evals) that lights each node, sends a packet along its wire and writes a
// trace line, then shows the answer. Pure CSS animation, so prefers-reduced-motion shows the finished run.
//
// Usage:  node Scripts/generate_banner.mjs   (Node 18+, no packages)
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const W = 1200
const H = 400
const CYCLE = 9 // seconds per run
const CX = 932
const CY = 200

const NODES = [
  { id: 'planner', label: 'Planner', angle: -90 },
  { id: 'rag', label: 'RAG', angle: -30 },
  { id: 'tools', label: 'Tools', angle: 30 },
  { id: 'evals', label: 'Evals', angle: 90 },
  { id: 'deploy', label: 'Deploy', angle: 150 },
  { id: 'vision', label: 'Vision', angle: 210 },
]
// The run: [node, trace line]. Each step is active for 12% of the cycle.
const ROUTE = [
  ['planner', 'planner · split the request into steps'],
  ['rag', 'rag · fetch the right documents'],
  ['tools', 'tools · call APIs and databases'],
  ['evals', 'evals · check the answer before it ships'],
]
const ANSWER = 'agents that call tools, read the right documents and get measured'
const STEP = 12
const FIRST = 6
const HOLD_END = 88 // finished run stays until here, then fades and restarts

const at = (angle, r) => {
  const rad = (angle * Math.PI) / 180
  return [+(CX + r * Math.cos(rad)).toFixed(1), +(CY + r * Math.sin(rad)).toFixed(1)]
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const pct = (n) => `${+n.toFixed(2)}%`

const keyframes = ROUTE.map((_, i) => {
  const a = FIRST + i * STEP
  const b = a + STEP - 1
  return `
    @keyframes act${i} { 0%, ${pct(a - 0.5)} { opacity: 0 } ${pct(a)}, ${pct(b)} { opacity: 1 } ${pct(b + 1)}, 100% { opacity: 0 } }
    @keyframes done${i} { 0%, ${pct(b)} { opacity: 0 } ${pct(b + 1)}, ${pct(HOLD_END)} { opacity: 1 } ${pct(HOLD_END + 4)}, 100% { opacity: 0 } }
    @keyframes pkt${i} { 0%, ${pct(a)} { opacity: 0; stroke-dashoffset: 100 } ${pct(a + 0.3)} { opacity: 1; stroke-dashoffset: 100 } ${pct(b)} { opacity: 1; stroke-dashoffset: -18 } ${pct(b + 0.3)}, 100% { opacity: 0; stroke-dashoffset: -18 } }
    @keyframes line${i} { 0%, ${pct(a)} { opacity: 0; transform: translateX(-8px) } ${pct(a + 2)}, ${pct(HOLD_END)} { opacity: 1; transform: none } ${pct(HOLD_END + 4)}, 100% { opacity: 0 } }
    @keyframes spin${i} { 0%, ${pct(a)} { opacity: 0 } ${pct(a + 0.5)}, ${pct(b)} { opacity: 1 } ${pct(b + 0.5)}, 100% { opacity: 0 } }`
}).join('')
const answerAt = FIRST + ROUTE.length * STEP

const css = `
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; }
    .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    .wire { stroke: #30363d; stroke-width: 1.6; }
    .wire-on { stroke: url(#brand); stroke-width: 2.2; }
    .packet { stroke: #22d3ee; stroke-width: 3.2; stroke-linecap: round; stroke-dasharray: 16 100; filter: url(#soft); }
    .node { fill: #161b22; stroke: #30363d; stroke-width: 1.2; }
    .node-on { fill: #161b22; stroke: url(#brand); stroke-width: 2; filter: url(#soft); }
    .label { fill: #8b949e; font-size: 15px; font-weight: 600; }
    .dot { fill: #484f58; }
    .dot-done { fill: #34d399; }
    .trace { fill: #c9d1d9; font-size: 15px; }
    .check { fill: #34d399; }
    .answer { fill: url(#brand); font-size: 16px; font-weight: 700; }
    .orbit { fill: none; stroke: #30363d; stroke-width: 1.2; stroke-dasharray: 3 7; transform-box: view-box; transform-origin: ${CX}px ${CY}px; animation: rot 60s linear infinite; }
    .sweep { transform-box: view-box; transform-origin: ${CX}px ${CY}px; animation: rot 5.5s linear infinite; }
    .exp { animation: breathe 2.8s ease-in-out infinite; }
    .cursor { animation: blink 1s steps(1) infinite; }
    @keyframes rot { to { transform: rotate(360deg) } }
    @keyframes breathe { 0%, 100% { opacity: .7 } 50% { opacity: 1 } }
    @keyframes blink { 50% { opacity: 0 } }
    @keyframes answer { 0%, ${pct(answerAt)} { opacity: 0 } ${pct(answerAt + 3)}, ${pct(HOLD_END)} { opacity: 1 } ${pct(HOLD_END + 4)}, 100% { opacity: 0 } }
    ${keyframes}
    ${ROUTE.map((_, i) => `
    .act${i} { animation: act${i} ${CYCLE}s linear infinite; }
    .done${i} { animation: done${i} ${CYCLE}s linear infinite; }
    .pkt${i} { animation: pkt${i} ${CYCLE}s linear infinite; }
    .line${i} { animation: line${i} ${CYCLE}s ease-out infinite; }
    .spin${i} { animation: spin${i} ${CYCLE}s linear infinite; }`).join('')}
    .ans { animation: answer ${CYCLE}s ease-out infinite; }
    /* Reduced motion: no animation; the finished run is shown (base state below). */
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; }
      [class^="act"], [class^="pkt"], [class^="spin"] { opacity: 0; }
    }`

const node = ({ id, label, angle }) => {
  const [x, y] = at(angle, 150)
  const w = label.length * 9 + 44
  const step = ROUTE.findIndex(([n]) => n === id)
  const rect = (cls, extra = '') => `<rect class="${cls}" x="${x - w / 2}" y="${y - 17}" width="${w}" height="34" rx="17"${extra}/>`
  const [w1, w2] = [at(angle, 58), at(angle, 124)]
  const wire = `<line class="wire" x1="${w1[0]}" y1="${w1[1]}" x2="${w2[0]}" y2="${w2[1]}"/>`
  const routed = step < 0 ? '' : `
    <line class="wire-on done${step}" x1="${w1[0]}" y1="${w1[1]}" x2="${w2[0]}" y2="${w2[1]}"/>
    <line class="wire-on act${step}" x1="${w1[0]}" y1="${w1[1]}" x2="${w2[0]}" y2="${w2[1]}"/>
    <line class="packet pkt${step}" x1="${w1[0]}" y1="${w1[1]}" x2="${w2[0]}" y2="${w2[1]}" pathLength="100" opacity="0"/>`
  return `
  <g>${wire}${routed}
    ${rect('node')}
    ${step < 0 ? '' : rect(`node-on act${step}`)}
    <circle class="dot" cx="${x - w / 2 + 18}" cy="${y}" r="4.5"/>
    ${step < 0 ? '' : `<circle class="dot-done done${step}" cx="${x - w / 2 + 18}" cy="${y}" r="4.5"/>`}
    <text class="sans label" x="${x - w / 2 + 31}" y="${y + 5}">${label}</text>
  </g>`
}

const traceY = 270
const trace = ROUTE.map(([, text], i) => `
  <g class="line${i}">
    <circle class="check" cx="72" cy="${traceY + i * 25 - 5}" r="5"/>
    <text class="mono trace" x="88" y="${traceY + i * 25}">${esc(text)}</text>
  </g>`).join('')

const banner = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
  <title id="t">Hasan Hüseyin Tayap, AI Engineer</title>
  <desc id="d">An agent run: a request goes through planner, retrieval, tools and evals around an H²T core, each step logs a line, then the answer appears.</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d1117"/><stop offset="1" stop-color="#11162a"/></linearGradient>
    <linearGradient id="brand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#22d3ee"/></linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#7c5cff" stop-opacity="0.35"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></radialGradient>
    <linearGradient id="sweepFill" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee" stop-opacity="0"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0.7"/></linearGradient>
    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#ffffff" stroke-opacity="0.035"/></pattern>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <clipPath id="card"><rect width="${W}" height="${H}" rx="22"/></clipPath>
  </defs>
  <style>${css}
  </style>
  <g clip-path="url(#card)">
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <rect width="${W}" height="${H}" fill="url(#grid)"/>
    <circle cx="${CX}" cy="${CY}" r="230" fill="url(#halo)"/>

    <!-- Identity -->
    <rect x="64" y="40" width="74" height="50" rx="13" fill="#161b22" stroke="url(#brand)" stroke-width="2"/>
    <text class="sans" x="77" y="77" fill="#f0f6fc" font-size="28" font-weight="800">H<tspan class="exp" fill="url(#brand)" font-size="17" dy="-12">2</tspan><tspan dy="12">T</tspan></text>
    <text class="mono" x="158" y="72" fill="#8b949e" font-size="16">$ agent.run("profile")<tspan class="cursor" fill="#22d3ee">▍</tspan></text>
    <text class="sans" x="64" y="154" fill="#f0f6fc" font-size="52" font-weight="800" letter-spacing="-1">Hasan Hüseyin Tayap</text>
    <text class="sans" x="64" y="194" fill="url(#brand)" font-size="26" font-weight="700">AI Engineer</text>
    <text class="sans" x="64" y="228" fill="#c9d1d9" font-size="18">LLM agents · RAG · Computer vision · Industrial AI</text>

    <!-- Trace -->${trace}
    <text class="sans answer ans" x="64" y="${traceY + ROUTE.length * 25 + 10}">→ ${esc(ANSWER)}</text>

    <!-- Agent graph -->
    <circle class="orbit" cx="${CX}" cy="${CY}" r="92"/>
    ${NODES.map(node).join('')}
    <g class="sweep"><path d="M ${CX} ${CY - 76} A 76 76 0 0 1 ${at(-30, 76).join(' ')}" fill="none" stroke="url(#sweepFill)" stroke-width="4" stroke-linecap="round"/></g>
    <circle cx="${CX}" cy="${CY}" r="58" fill="url(#brand)"/>
    <circle cx="${CX}" cy="${CY}" r="54" fill="#0d1117"/>
    <text class="sans" x="${CX}" y="${CY + 13}" text-anchor="middle" fill="#f0f6fc" font-size="38" font-weight="800">H<tspan class="exp" fill="url(#brand)" font-size="22" dy="-16">2</tspan><tspan dy="16">T</tspan></text>
    <circle cx="${CX + 38}" cy="${CY - 38}" r="6" fill="#34d399" stroke="#0d1117" stroke-width="3"/>
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="22" fill="none" stroke="#30363d"/>
</svg>
`

// "Ask the agent" buttons: one small animated pill per question, each links to a README section.
const ASK = [
  ['what-do-you-build', 'What do you build?'],
  ['what-runs-in-production', 'What runs in production?'],
  ['show-me-the-code', 'Show me the code'],
]
const askSvg = (text) => {
  const w = text.length * 9 + 74
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 46" width="${w}" height="46" role="img" aria-label="${esc(text)}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>
  <style>
    .t { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 15px; fill: #e6edf3; }
    .p { animation: p 2.4s ease-in-out infinite; } @keyframes p { 50% { opacity: .45 } }
    @media (prefers-reduced-motion: reduce) { .p { animation: none } }
  </style>
  <rect x="1" y="1" width="${w - 2}" height="44" rx="22" fill="#161b22" stroke="url(#g)" stroke-width="1.6"/>
  <text class="t" x="20" y="28"><tspan class="p" fill="#22d3ee">›</tspan> ${esc(text)}</text>
</svg>
`
}

writeFileSync(join(ROOT, 'assets', 'banner.svg'), banner)
mkdirSync(join(ROOT, 'assets', 'ask'), { recursive: true })
for (const [file, text] of ASK) writeFileSync(join(ROOT, 'assets', 'ask', `${file}.svg`), askSvg(text))
console.log('assets/banner.svg and assets/ask/*.svg written')
