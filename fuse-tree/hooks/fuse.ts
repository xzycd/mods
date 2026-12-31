import type { Row } from './tree'
import { COLD, focusAt, heat, levelAt } from './heat'
import type { Stop } from './glow'
import { ancestorsOf, inside } from './tree'

export type Fuse = { id: string; level: number; stops: Stop[] }

const FUSES = 6

export function fusesOf(root: string, rows: readonly Row[], now: number, canSpark: boolean): { fuses: Fuse[]; spark: Fuse | null } {
  const at = new Map(rows.map((r, i) => [r.node.id, i]))
  const byRow = new Map<string, Fuse>()
  const hot = [...heat.touches]
    .filter(([id]) => inside(root, id))
    .map(([id, t]) => ({ id, level: levelAt(id, now), at: t.at }))
    .filter(t => t.level < COLD)
    .sort((a, b) => a.level - b.level || b.at - a.at)
  const live = canSpark ? focusAt(root, now) : null
  let spark: Fuse | null = null
  for (const t of hot) {
    if (byRow.size >= FUSES) break
    const stops: Stop[] = []
    let id = ''
    for (const step of [...ancestorsOf(t.id, root).sort((a, b) => a.length - b.length), t.id]) {
      const row = at.get(step)
      const r = row === undefined ? undefined : rows[row]
      if (row === undefined || !r) continue
      stops.push({ row, depth: r.depth, dir: r.node.kind === 'dir' })
      id = step
    }
    if (!id) continue
    const fuse = byRow.get(id) ?? { id, level: t.level, stops }
    byRow.set(id, fuse)
    if (live?.id === t.id) spark = fuse
  }
  return { fuses: [...byRow.values()], spark }
}
