import { CHEVRON_PX, DESK, DESK_GIT, GUT_PX, ICONS, type IconName, ROW_PX, STEP_PX } from './svg'

export type Glow = { name: string; ink: string; edge: string; off: string; accent: string; head: string; deep: string; alarm: string; text: string; mute: string }

export const GLOWS: readonly Glow[] = [
  { name: 'ember', ink: '#000000', edge: '#232327', off: '#26262a', accent: '#ff2e2e', head: '#ff6a5c', deep: '#6b1a1a', alarm: '#ff2e2e', text: '#f2f2f2', mute: '#77777d' },
  { name: 'ice', ink: '#000000', edge: '#1e2633', off: '#1f2734', accent: '#3da9ff', head: '#9ad8ff', deep: '#16405f', alarm: '#ff5a5a', text: '#eef5ff', mute: '#6f7c8f' },
  { name: 'mint', ink: '#000000', edge: '#1d2a24', off: '#1e2a25', accent: '#22d17c', head: '#93f2c4', deep: '#105234', alarm: '#ff5a5a', text: '#effbf5', mute: '#6e8279' },
  { name: 'gold', ink: '#000000', edge: '#2b2619', off: '#2a251a', accent: '#ffb21f', head: '#ffdd92', deep: '#614309', alarm: '#ff5a4a', text: '#fff8ea', mute: '#857c68' },
  { name: 'violet', ink: '#000000', edge: '#262036', off: '#262036', accent: '#a273ff', head: '#d3bdff', deep: '#3d2775', alarm: '#ff5a7a', text: '#f5f0ff', mute: '#7d768f' },
  { name: 'mono', ink: '#000000', edge: '#2a2a2e', off: '#26262a', accent: '#d9d9de', head: '#ffffff', deep: '#4a4a50', alarm: '#ff4d4d', text: '#f2f2f2', mute: '#77777d' },
]

export const glowOf = (name: unknown): Glow => GLOWS.find(g => g.name === name) ?? (GLOWS[0] as Glow)

const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

export function mix(a: string, b: string, by: number): string {
  const to = channels(b)
  return `#${channels(a).map((v, i) => Math.round(v + ((to[i] ?? 0) - v) * by).toString(16).padStart(2, '0')).join('')}`
}

export const soft = (g: Glow) => mix(g.text, g.mute, 0.3)

export function paint(g: Glow): void {
  Object.assign(DESK, { accent: g.accent, bright: g.head, text: g.text, soft: soft(g), muted: g.mute, ink: g.ink, jump: g.head, jumpOn: `${g.head}0f`, jumpSel: `${g.head}1f`, urgent: g.alarm, cursor: `${g.accent}1f`, toolOn: `${g.accent}33` })
  Object.assign(DESK_GIT, { A: g.head, '?': g.head, M: soft(g), T: soft(g), R: soft(g), C: soft(g) })
}

export const heatInk = (g: Glow, level: number): string => [mix(g.text, '#ffffff', 0.9), g.head, mix(g.head, g.ink, 0.12), mix(g.head, g.ink, 0.24)][level] ?? soft(g)

export const emberInk = (g: Glow): string => mix(g.text, g.head, 0.5)

export const haloInk = (g: Glow, level: number): string => [mix(g.accent, '#ffffff', 0.12), g.accent, mix(g.accent, g.deep, 0.35), mix(g.accent, g.deep, 0.65)][level] ?? g.deep

const NS = 'http://www.w3.org/2000/svg'
const MONO = `ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, monospace`
const BURST_MS = 900
const BURST_LIVE_MS = 1_100
const HIT = 0.6
const WINDOW_ROWS = 16

const n1 = (v: number) => +v.toFixed(1)
const isLive = (at: number, now: number) => at > 0 && now - at < BURST_LIVE_MS
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const CALM = '@media (prefers-reduced-motion:reduce){*{animation:none!important}.once{opacity:0}}'

const svg = (w: number, h: number, defs: string, css: string, body: string) =>
  `<svg xmlns="${NS}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs || css ? `<defs>${defs}${css ? `<style>${css}${CALM}</style>` : ''}</defs>` : ''}${body}</svg>`

const haze = (id: string, by: number) => `<filter id="${id}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="${by}"/></filter>`
const hazeIn = (id: string, by: number, w: number, h: number) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><feGaussianBlur stdDeviation="${by}"/></filter>`

export const laneX = (depth: number) => GUT_PX + depth * STEP_PX + STEP_PX / 2
const rowY = (row: number) => row * ROW_PX + ROW_PX / 2

export type Stop = { row: number; depth: number; dir: boolean }

function trail(stops: readonly Stop[], shift: number): string {
  const first = stops[0]
  if (!first) return ''
  let x = laneX(first.depth - 1)
  let d = `M${x} 0`
  for (const [i, s] of stops.entries()) {
    const y = rowY(s.row) - shift
    const to = i < stops.length - 1 ? laneX(s.depth) : laneX(s.depth) + (s.dir ? -8 : 5)
    d += `V${Math.max(0, y - 7)}Q${x} ${y} ${x + 7} ${y}H${to}`
    x = to
  }
  return d
}

export function lanes(rows: readonly { depth: number }[]): string {
  let d = ''
  const open = new Map<number, { from: number; to: number }>()
  const shut = (least: number) => {
    for (const [depth, { from, to }] of open) if (depth >= least) {
      if (to > from) d += `M${laneX(depth) + 0.5} ${from}V${to}`
      open.delete(depth)
    }
  }
  for (const [i, r] of rows.entries()) {
    const y = rowY(i)
    shut(r.depth)
    open.set(r.depth - 1, { from: open.get(r.depth - 1)?.from ?? 0, to: y - 6 })
    open.set(r.depth, { from: y + 9, to: 0 })
    const x = laneX(r.depth - 1) + 0.5
    d += `M${x} ${y - 6}Q${x} ${y} ${x + 6} ${y}`
  }
  shut(-Infinity)
  return d
}

export type Node = { depth: number; chevron: 'open' | 'closed' | null; icon: IconName; ink: string; chevronInk: string; isDim: boolean }

const ICON_PX = 14

export function treeSvg(g: Glow, width: number, rows: readonly Node[], fuses: readonly { stops: readonly Stop[]; level: number }[]): string {
  const h = Math.max(1, rows.length * ROW_PX)
  const warm = [...fuses].sort((a, b) => b.level - a.level).map(f => {
    const last = f.stops[f.stops.length - 1]
    const d = trail(f.stops, 0)
    const color = [g.accent, mix(g.accent, g.deep, 0.3), mix(g.accent, g.deep, 0.65), g.deep][f.level] ?? g.deep
    const band = last && f.level <= 2 ? `<rect x="${laneX(last.depth) + 6}" y="${last.row * ROW_PX}" width="240" height="${ROW_PX}" fill="url(#band)" opacity="${[0.8, 0.45, 0.2][f.level]}"/>` : ''
    const halo = [[9, 0.14], [5, 0.3]].map(([w, o]) => `<path d="${d}" stroke="${color}" stroke-width="${w}" opacity="${n1((o ?? 0) * 100 * ([1, 0.6, 0.3, 0][f.level] ?? 0)) / 100}"/>`).join('')
    return `${band}${f.level < 3 ? halo : ''}<path d="${d}" stroke="${color}" stroke-width="1.5"/>`
  }).join('')
  const used = new Set<IconName>()
  const put = (name: IconName, x: number, y: number, ink: string, rest: string, more = '') => {
    used.add(name)
    return `<use href="#${name}" x="${x}" y="${y}"${ink === rest ? '' : ` stroke="${ink}"`}${more}/>`
  }
  let knots = ''
  let chevrons = ''
  let icons = ''
  for (const [i, r] of rows.entries()) {
    const x = GUT_PX + r.depth * STEP_PX
    const y = i * ROW_PX
    if (r.chevron) {
      knots += `M${x + 1} ${y + 12}a7 7 0 1 0 14 0a7 7 0 1 0-14 0`
      chevrons += put(r.chevron === 'open' ? 'chevron-down' : 'chevron-right', x + (STEP_PX - CHEVRON_PX) / 2, y + (ROW_PX - CHEVRON_PX) / 2, r.chevronInk, g.mute)
    }
    icons += put(r.icon, x + STEP_PX + 1, y + (ROW_PX - ICON_PX) / 2, r.ink, g.mute, r.isDim ? ' opacity=".6"' : '')
  }
  const shapes = [...used].map(name => {
    const isChevron = name.startsWith('chevron')
    return `<g id="${name}" transform="scale(${((isChevron ? CHEVRON_PX : ICON_PX) / 24).toFixed(4)})" stroke-width="${isChevron ? 3.2 : 2}"><path d="${ICONS[name]}"/></g>`
  }).join('')
  const band = fuses.length ? `<linearGradient id="band"><stop offset="0" stop-color="${g.accent}" stop-opacity=".34"/><stop offset="1" stop-color="${g.accent}" stop-opacity="0"/></linearGradient>` : ''
  return svg(width, h, band + shapes, '', `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${lanes(rows)}" stroke="${mix(g.edge, g.mute, 0.18)}"/>${warm}${knots ? `<path d="${knots}" fill="${g.ink}"/>` : ''}<g stroke="${g.mute}">${chevrons}${icons}</g></g>`)
}

const CHAR_PX = 6.7
const SEGS = 5
const METER_PX = 28

export type Tail = { added: string; removed: string; metric: string; metricInk: string; label: string; labelInk: string; ink: string; share: number; level: number; isBanned: boolean }

export function tailSvg(g: Glow, rows: readonly Tail[]): { source: string; width: number } {
  const wide = (pick: (r: Tail) => string) => {
    const most = rows.reduce((n, r) => Math.max(n, [...pick(r)].length), 0)
    return most ? Math.ceil(most * CHAR_PX) + 8 : 0
  }
  const hasMeter = rows.some(r => r.share > 0)
  const slots = [wide(r => r.added), wide(r => r.removed), hasMeter ? METER_PX + 8 : 0, wide(r => r.metric), Math.max(16, wide(r => r.label))]
  const right = slots.map((_, i) => slots.slice(0, i + 1).reduce((sum, n) => sum + n, 0))
  const width = (right[4] ?? 0) + 8
  const column = (i: number, rest: string, pick: (r: Tail) => [string, string]) => {
    const body = rows.map((r, k) => {
      const [text, ink] = pick(r)
      return text ? `<text y="${k * ROW_PX + 16}"${ink === rest ? '' : ` fill="${ink}"`}>${escape(text)}</text>` : ''
    }).join('')
    return body ? `<g transform="translate(${right[i]})" fill="${rest}">${body}</g>` : ''
  }
  const cells = (row: number, from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => `M${(right[1] ?? 0) + 9 + (from + i) * 5} ${row * ROW_PX + 10}h4v4h-4z`).join('')
  const fills = new Map<string, string>()
  const fill = (ink: string, d: string) => void (d && fills.set(ink, (fills.get(ink) ?? '') + d))
  let halo = ''
  for (const [k, r] of rows.entries()) {
    if (!r.share) continue
    const lit = Math.max(1, Math.round(Math.min(1, r.share) * SEGS))
    const color = r.level <= 1 ? g.accent : r.level === 2 ? mix(g.accent, g.deep, 0.4) : mix(g.deep, g.accent, 0.25)
    fill(g.off, cells(k, lit, SEGS))
    fill(color, cells(k, 0, lit - 1))
    fill(r.level === 0 ? '#ffffff' : r.level <= 2 ? g.head : mix(g.deep, g.head, 0.5), cells(k, lit - 1, lit))
    if (r.level <= 1) halo += `<path d="${cells(k, 0, lit)}"/><text x="${right[0]}" y="${k * ROW_PX + 16}">${r.added}</text>`
  }
  const bans = rows.map((r, k) => (r.isBanned ? `<use href="#ban" x="${(right[4] ?? 0) - 10}" y="${k * ROW_PX + 7}"/>` : '')).join('')
  const h = Math.max(1, rows.length * ROW_PX)
  const defs = `${halo ? hazeIn('h', 2.4, width, h) : ''}${bans ? `<g id="ban" transform="scale(.4167)" stroke-width="2"><path d="${ICONS.ban}"/></g>` : ''}`
  return { width, source: svg(width, h, defs, '', `<g font-family="${MONO}" font-size="11" text-anchor="end">${halo ? `<g filter="url(#h)" fill="${g.accent}">${halo}${halo}</g>` : ''}${column(0, g.text, r => [r.added, r.ink])}${column(1, g.mute, r => [r.removed, g.mute])}${column(3, g.mute, r => [r.metric, r.metricInk])}${column(4, g.mute, r => [r.label, r.labelInk])}</g>${[...fills].map(([ink, d]) => `<path fill="${ink}" d="${d}"/>`).join('')}${bans ? `<g fill="none" stroke="${g.mute}">${bans}</g>` : ''}`) }
}

export function trailSvg(g: Glow, levels: readonly number[], slots: number): string {
  const x = 19
  const dots = levels.map((level, i) => {
    const y = i * ROW_PX + ROW_PX / 2
    const color = haloInk(g, level)
    const band = level <= 2 ? `<rect x="${x}" y="${i * ROW_PX + 1}" width="300" height="${ROW_PX - 2}" fill="url(#band)" opacity="${[1, 0.5, 0.22][level]}"/>` : ''
    return `${band}<circle cx="${x}" cy="${y}" r="${[8, 6.5, 5, 0, 0][level] ?? 0}" fill="${color}" opacity=".3"/><circle cx="${x}" cy="${y}" r="${level === 0 ? 3.2 : 2.6}" fill="${level === 0 ? '#ffffff' : color}"/>`
  }).join('')
  const h = slots * ROW_PX
  return svg(320, h, `<linearGradient id="band"><stop offset="0" stop-color="${g.accent}" stop-opacity=".34"/><stop offset="1" stop-color="${g.accent}" stop-opacity="0"/></linearGradient>`, '', `<path d="M${x + 0.5} ${ROW_PX / 2}V${(levels.length - 0.5) * ROW_PX}" stroke="${g.deep}"/>${dots}`)
}

export function sparkTop(stops: readonly Stop[]): number {
  const last = stops[stops.length - 1]
  return last ? Math.max(0, last.row - WINDOW_ROWS) : 0
}

export function sparkSvg(g: Glow, stops: readonly Stop[], at: number, now: number): { source: string; width: number } {
  const last = stops[stops.length - 1]
  if (!last) return { source: '', width: 0 }
  const top = sparkTop(stops)
  const shift = top * ROW_PX
  const h = (last.row - top + 2) * ROW_PX
  const y = rowY(last.row) - shift
  const x = laneX(last.depth) + (last.dir ? -8 : 5)
  const width = x + 220
  const d = trail(stops.filter(s => s.row >= top), shift)
  const rest = `<rect x="${x - 14}" y="${y - 20}" width="230" height="40" rx="20" fill="url(#bloom)" opacity=".6"/><circle cx="${x}" cy="${y}" r="6" fill="${g.accent}" opacity=".45"/><circle cx="${x}" cy="${y}" r="2.4" fill="#ffffff"/>`
  const defs = `<radialGradient id="bloom" cx=".12" cy=".5" r=".9"><stop offset="0" stop-color="${g.accent}" stop-opacity=".7"/><stop offset=".45" stop-color="${g.accent}" stop-opacity=".22"/><stop offset="1" stop-color="${g.accent}" stop-opacity="0"/></radialGradient>`
  if (!isLive(at, now)) return { width, source: svg(width, h, defs, '', rest) }
  const flecks = [[13, -9], [22, -3], [18, 8], [8, 11], [27, 3]] as const
  const pct = Math.round(HIT * 100)
  const css = [
    `.run{animation:run ${BURST_MS}ms cubic-bezier(.45,.02,.75,.7) both}@keyframes run{0%{stroke-dashoffset:26;opacity:1}${pct}%{stroke-dashoffset:-88;opacity:1}${pct + 8}%,100%{stroke-dashoffset:-100;opacity:0}}`,
    `.hit{animation:hit ${BURST_MS}ms ease-out both}@keyframes hit{0%,${pct - 4}%{opacity:.25}${pct}%{opacity:1}100%{opacity:.6}}`,
    ...flecks.map(([dx, dy], i) => `.f${i}{animation:f${i} ${BURST_MS}ms cubic-bezier(.1,.7,.3,1) both}@keyframes f${i}{0%,${pct - 1}%{opacity:0;transform:none}${pct}%{opacity:1;transform:none}100%{opacity:0;transform:translate(${dx}px,${dy}px)}}`),
  ].join('')
  const comet = [[26, g.accent, 7, 0.35], [26, g.head, 2.4, 1], [6, '#ffffff', 3, 1]].map(([len, color, w, o]) => `<path class="once run" d="${d}" pathLength="100" stroke-dasharray="${len} 300" stroke="${color}" stroke-width="${w}" stroke-opacity="${o}"/>`).join('')
  return { width, source: svg(width, h, defs, css, `<g id="n${at}" class="hit">${rest}</g><g fill="none" stroke-linecap="round" stroke-linejoin="round">${comet}</g>${flecks.map((_, i) => `<circle class="once f${i}" cx="${x + 2}" cy="${y}" r="${i % 2 ? 1 : 1.5}" fill="${i % 2 ? '#ffffff' : g.head}"/>`).join('')}`) }
}

export const blankSvg = (w: number, h: number) => `<svg xmlns="${NS}" width="${w}" height="${h}"/>`

export function washSvg(g: Glow, charge: number): string {
  const lit = n1(0.1 + charge * 0.4)
  return svg(1200, 92, `<radialGradient id="w" gradientUnits="userSpaceOnUse" cx="46" cy="46" r="${Math.round(130 + charge * 120)}"><stop offset="0" stop-color="${g.accent}" stop-opacity="${lit}"/><stop offset="1" stop-color="${g.accent}" stop-opacity="0"/></radialGradient><linearGradient id="l"><stop offset="0" stop-color="${mix(g.edge, g.accent, 0.25 + charge * 0.75)}"/><stop offset="${n1(0.15 + charge * 0.2)}" stop-color="${g.edge}"/><stop offset="1" stop-color="${g.edge}"/></linearGradient>`, '', `<rect width="1200" height="92" fill="url(#w)"/><rect y="91" width="1200" height="1" fill="url(#l)"/>`)
}

const TICKS = 40
const RING_R = 29
const CORE = 46

export function reactorSvg(g: Glow, o: { count: number; charge: number; wroteAt: number; commitAt: number; now: number }): string {
  const lit = o.charge > 0 ? Math.max(1, Math.round(o.charge * TICKS)) : 0
  const spin = `transform="rotate(-90 ${CORE} ${CORE})"`
  const arc = (dash: string, color: string, w: number, more = '') => `<circle cx="${CORE}" cy="${CORE}" r="${RING_R}" pathLength="${TICKS}" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}" ${spin} ${more}/>`
  const run = (count: number) => `${Array.from({ length: count }, () => '.62 .38').join(' ')} 0 ${TICKS}`
  const wave = (at: number, ms: number, color: string, cls: string) => (isLive(at, o.now) ? { css: `.${cls}{transform-origin:${CORE}px ${CORE}px;animation:${cls} ${ms}ms cubic-bezier(.12,.7,.3,1) both}@keyframes ${cls}{0%{opacity:.95;transform:scale(.92)}100%{opacity:0;transform:scale(1.55)}}`, body: `<circle class="once ${cls}" cx="${CORE}" cy="${CORE}" r="${RING_R}" stroke="${color}" stroke-width="2.4"/>` } : { css: '', body: '' })
  const hit = wave(o.wroteAt, 900, g.head, 'w1')
  const boom = wave(o.commitAt, 1_000, '#ffffff', 'w2')
  const isSpinning = isLive(o.wroteAt, o.now)
  const orbit = isSpinning ? `<g id="n${o.wroteAt}" class="once orbit"><circle cx="${CORE}" cy="${CORE}" r="${RING_R}" pathLength="100" stroke="${g.head}" stroke-width="7" stroke-dasharray="14 86" stroke-linecap="round" filter="url(#mid)" opacity=".9"/><circle cx="${CORE}" cy="${CORE}" r="${RING_R}" pathLength="100" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="6 94" stroke-dashoffset="-8" stroke-linecap="round"/></g>` : ''
  const css = `${isSpinning ? `.orbit{transform-origin:${CORE}px ${CORE}px;animation:orbit ${BURST_MS}ms cubic-bezier(.3,.1,.3,1) both}@keyframes orbit{0%{opacity:0}15%,70%{opacity:1}100%{opacity:0;transform:rotate(360deg)}}` : ''}${hit.css}${boom.css}`
  const text = String(o.count)
  const size = text.length > 3 ? 14 : text.length > 2 ? 17 : 21
  const defs = `${haze('far', 5)}${haze('mid', 2.4)}<radialGradient id="core"><stop offset="0" stop-color="${g.accent}" stop-opacity="${n1(o.charge * 0.55)}"/><stop offset="1" stop-color="${g.accent}" stop-opacity="0"/></radialGradient>`
  return svg(CORE * 2, CORE * 2, defs, css, `<g fill="none"><circle cx="${CORE}" cy="${CORE}" r="24" fill="url(#core)"/>${arc('.62 .38', g.off, 6)}${lit ? `${arc(`${lit} ${TICKS}`, g.accent, 7, `filter="url(#far)" opacity="${n1(0.5 + o.charge * 0.5)}"`)}${arc(run(lit), g.accent, 6)}${arc(`0 ${lit - 1} .62 ${TICKS}`, g.head, 6)}` : ''}${orbit}${hit.body}${boom.body}</g><text x="${CORE}" y="${CORE + size * 0.36}" text-anchor="middle" font-family="${MONO}" font-size="${size}" font-weight="700" fill="${o.count ? g.text : g.mute}">${text}</text>`)
}

const DIGIT_W = 15.4
const ROLL_MS = 700

export function tallySvg(g: Glow, roll: { from: number; to: number; at: number }, isHot: boolean, now: number): { source: string; width: number } {
  const to = String(roll.to)
  const from = String(roll.from).padStart(to.length, '0').slice(-to.length)
  const isRolling = isLive(roll.at, now)
  const step = 28
  const width = Math.ceil((to.length + 1) * DIGIT_W + 12)
  let css = ''
  const digit = (ch: string, i: number) => {
    const x = n1(6 + (i + 1.5) * DIGIT_W)
    const was = Number(from[i] ?? 0)
    if (!isRolling || was === Number(ch)) return `<text x="${x}" y="23">${ch}</text>`
    css += `.d${i}{animation:d${i} ${ROLL_MS + i * 90}ms cubic-bezier(.2,1.25,.35,1) both}@keyframes d${i}{from{transform:translateY(${-was * step}px)}to{transform:translateY(${-Number(ch) * step}px)}}`
    return `<g class="d${i}" style="transform:translateY(${-Number(ch) * step}px)">${Array.from({ length: 10 }, (_, k) => `<text x="${x}" y="${23 + k * step}">${k}</text>`).join('')}</g>`
  }
  const body = `<text x="${n1(6 + DIGIT_W / 2)}" y="23" fill="${g.accent}">+</text>${[...to].map(digit).join('')}`
  const type = `font-family="${MONO}" font-size="25" font-weight="700" text-anchor="middle" fill="${isHot ? '#ffffff' : g.text}"`
  return { width, source: svg(width, 32, `<clipPath id="c"><rect width="${width}" height="32"/></clipPath>${hazeIn('far', 4, width, 32)}`, css, `<g clip-path="url(#c)" ${type}><g filter="url(#far)" opacity="${isHot ? 0.95 : 0.4}" style="fill:${g.accent}">${body}</g>${body}</g>`) }
}

export function comboSvg(g: Glow, combo: number, at: number, now: number): { source: string; width: number } {
  const label = `×${combo}`
  const w = 26 + label.length * 9
  const tier = combo >= 10 ? 2 : combo >= 5 ? 1 : 0
  const size = [14, 15, 16][tier] ?? 14
  const [a, b] = [[g.head, g.accent], [mix(g.head, '#ffffff', 0.6), g.accent], ['#ffffff', g.head]][tier] ?? [g.head, g.accent]
  const x = 8
  const css = isLive(at, now) ? `.pop{transform-origin:${x + w / 2}px 20px;animation:pop 520ms cubic-bezier(.34,1.56,.64,1) both}@keyframes pop{0%{transform:scale(.3) rotate(-14deg);opacity:0}45%{opacity:1}60%{transform:scale(1.22) rotate(4deg)}100%{transform:none;opacity:1}}.ray{transform-origin:${x + w / 2}px 20px;animation:ray 620ms ease-out both}@keyframes ray{0%{opacity:1;transform:scale(.6)}100%{opacity:0;transform:scale(1.35)}}` : ''
  const rays = Array.from({ length: 8 }, (_, i) => {
    const t = (i / 8) * Math.PI * 2 + 0.3
    const [cx, cy] = [x + w / 2, 20]
    return `M${n1(cx + Math.cos(t) * (w / 2 + 1))} ${n1(cy + Math.sin(t) * 13)}L${n1(cx + Math.cos(t) * (w / 2 + 8))} ${n1(cy + Math.sin(t) * 19)}`
  }).join('')
  return { width: w + 16, source: svg(w + 16, 40, `${haze('far', 5)}<linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`, css, `${css ? `<path class="once ray" d="${rays}" stroke="${g.head}" stroke-width="1.6" stroke-linecap="round"/>` : ''}<g id="n${at}" class="pop"><rect x="${x}" y="9" width="${w}" height="22" rx="11" fill="${b}" filter="url(#far)" opacity="${[0.75, 0.9, 1][tier]}"/><rect x="${x}" y="9" width="${w}" height="22" rx="11" fill="url(#p)"/><rect x="${x + 5}" y="10" width="${w - 10}" height="1" rx=".5" fill="#ffffff" opacity=".65"/><text x="${x + w / 2}" y="${20 + size * 0.35}" text-anchor="middle" font-family="${MONO}" font-size="${size}" font-weight="800" fill="${g.ink}">${label}</text></g>`) }
}
