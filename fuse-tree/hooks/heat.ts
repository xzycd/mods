import type { EngineInterface, Timer } from 'claude-code'
import { BRANCH_ROW } from './consts'
import { ui } from './state'
import { inside } from './tree'
import { redraw } from './redraw'

export type Kind = 'write' | 'read' | 'commit'
type Touch = { at: number; kind: Kind }

export const COLD = 4
export const COMBO_MS = 45_000

const COOLS: Record<Kind, readonly number[]> = {
  write: [6_000, 30_000, 120_000, 600_000],
  read: [0, 6_000, 20_000, 60_000],
  commit: [0, 5_000, 5_000, 5_000],
}
const CHARGE = [3, 2, 1, 0.4, 0]
const FULL = 12
const DWELL_MS = 1_200
export const TRAIL = 3

export const heat = {
  touches: new Map<string, Touch>(),
  combo: 0,
  best: 0,
  comboAt: 0,
  commitAt: 0,
  timer: null as Timer | null,
  roll: { root: '', from: 0, to: 0, at: 0 },
  trail: [] as { id: string; at: number }[],
  focus: null as { id: string; at: number; since: number } | null,
}

function levelOf(t: Touch, now: number): number {
  const step = COOLS[t.kind].findIndex(ms => now - t.at < ms)
  return step < 0 ? COLD : step
}

export function levelAt(id: string, now: number): number {
  const t = heat.touches.get(id)
  return t ? levelOf(t, now) : COLD
}

export function hottestIn(dir: string, now: number): number {
  let best = COLD
  for (const [id, t] of heat.touches) if (inside(dir, id)) best = Math.min(best, levelOf(t, now))
  return best
}

export function comboNow(now: number): number {
  return now - heat.comboAt < COMBO_MS ? heat.combo : 0
}

export function chargeAt(root: string, now: number): number {
  let sum = 0
  for (const [id, t] of heat.touches) if (inside(root, id)) sum += CHARGE[levelOf(t, now)] ?? 0
  return Math.min(1, sum / FULL)
}

export function latestWrite(root: string, now: number): { id: string; at: number } | null {
  let last: { id: string; at: number } | null = null
  for (const [id, t] of heat.touches) if (t.kind === 'write' && inside(root, id) && levelOf(t, now) === 0 && (!last || t.at >= last.at)) last = { id, at: t.at }
  return last
}

export function focusAt(root: string, now: number): { id: string; at: number } | null {
  const last = latestWrite(root, now)
  const held = heat.focus
  if (!last) return (heat.focus = null)
  if (held && held.id !== last.id && inside(root, held.id) && now - held.since < DWELL_MS) return held
  const next = heat.touches.get(last.id)
  heat.focus = { id: last.id, at: next?.at ?? last.at, since: held?.id === last.id ? held.since : now }
  return heat.focus
}

function noteTrail(id: string, at: number): void {
  const known = heat.trail.find(t => t.id === id)
  if (known) known.at = at
  else if (heat.trail.length < TRAIL) heat.trail.push({ id, at })
  else heat.trail[heat.trail.reduce((old, t, i) => (t.at < (heat.trail[old]?.at ?? 0) ? i : old), 0)] = { id, at }
}

export function dropTrail(id: string): void {
  heat.trail = heat.trail.filter(t => t.id !== id)
}

export function ignite(tones: Record<string, string>, now: number, edits = 1): void {
  let wrote = false
  if (tones[BRANCH_ROW] === 'green') {
    heat.commitAt = now
    for (const [id, t] of heat.touches) if (t.kind === 'write') heat.touches.set(id, { at: now, kind: 'commit' })
  }
  for (const [id, tone] of Object.entries(tones)) {
    if (id === BRANCH_ROW) continue
    const next: Touch = { at: now, kind: tone === 'green' ? 'commit' : tone === 'orange' ? 'write' : 'read' }
    wrote ||= next.kind === 'write'
    if (next.kind === 'write') noteTrail(id, now)
    if (next.kind !== 'read' || levelOf(next, now) < levelAt(id, now)) heat.touches.set(id, next)
  }
  if (!wrote) return
  heat.combo = comboNow(now) + edits
  heat.best = Math.max(heat.best, heat.combo)
  heat.comboAt = now
}

function latestId(): string {
  let last = { id: '', at: -1 }
  for (const [id, t] of heat.touches) if (t.kind === 'write' && t.at >= last.at) last = { id, at: t.at }
  return last.id
}

function nextStep(now: number): number {
  let next = Infinity
  for (const [id, t] of heat.touches) {
    const step = COOLS[t.kind].find(ms => t.at + ms > now)
    if (step === undefined) heat.touches.delete(id)
    else next = Math.min(next, t.at + step)
  }
  if (heat.focus && heat.focus.since + DWELL_MS > now && latestId() !== heat.focus.id) next = Math.min(next, heat.focus.since + DWELL_MS)
  return comboNow(now) ? Math.min(next, heat.comboAt + COMBO_MS) : next
}

export async function coolDown($: EngineInterface): Promise<void> {
  if (!ui.nativeScroll) return
  const now = await $.clock.now()
  const next = nextStep(now)
  heat.timer?.cancel()
  heat.timer = null
  if (next === Infinity) return
  heat.timer = $.clock.after(Math.max(50, next - now), () => {
    heat.timer = null
    redraw($)
    void coolDown($)
  })
}

export function rolled(root: string, value: number, now: number): { from: number; to: number; at: number } {
  if (heat.roll.root !== root) heat.roll = { root, from: value, to: value, at: 0 }
  else if (heat.roll.to !== value) heat.roll = { root, from: heat.roll.to, to: value, at: now }
  return heat.roll
}

export function douse(): void {
  heat.touches.clear()
  heat.combo = 0
  heat.best = 0
  heat.comboAt = 0
  heat.commitAt = 0
  heat.trail = []
  heat.focus = null
  heat.timer?.cancel()
  heat.timer = null
}
