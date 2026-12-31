import { atom, type EngineInterface, read, update } from 'claude-code'

const FRAME = atom({ plugin: 'fuse-tree', key: 'frame' } as const, 0)

let writing: Promise<unknown> | null = null
let isStale = false

export function watchFrame($: EngineInterface): Promise<number> {
  return read($, FRAME)
}

export function redraw($: EngineInterface): void {
  if (writing) {
    isStale = true
    return
  }
  const settle = () => {
    writing = null
    if (!isStale) return
    isStale = false
    redraw($)
  }
  writing = update($, FRAME, n => (n + 1) % 1_000_000).then(settle, settle)
}
