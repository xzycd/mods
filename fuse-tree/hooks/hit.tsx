import type { ClientModule } from 'claude-code'

export type HitProps = { id: string; keys?: false } | { base: string; ids: string[]; keys?: false }
type State = { row: number; isDown: boolean }
type Ref = { props: HitProps; key: object; row: number; unpoint?: () => void; unkey?: () => void; untick?: () => void }

const ROW_CELLS = 1.2

let active: object | null = null
let last = { key: '', at: 0 }
const alive = new WeakMap<object, number>()
const refs = new WeakMap<object, Ref>()

export function rowAt(y: number, count: number, height: number): number {
  const step = !height ? 1 : Math.abs(height - count * ROW_CELLS) <= 1 ? ROW_CELLS : height / count
  return Math.max(0, Math.min(count - 1, Math.floor(y / step)))
}

const Hit: ClientModule<HitProps, State> = (props, surface) => {
  const { Box } = surface.elements
  const ref = refs.get(surface) ?? { props, key: surface, row: -1 }
  refs.set(surface, ref)
  ref.props = props
  const idAt = (row: number) => ('id' in ref.props ? ref.props.id : `${ref.props.base}${ref.props.ids[row] ?? ''}`)
  ref.unpoint ??= surface.onPointer(e => {
    if (e.type === 'leave') {
      if (surface.state && surface.state.row >= 0) surface.setState({ row: -1, isDown: false })
      return
    }
    const count = 'ids' in ref.props ? ref.props.ids.length : 0
    const row = count ? rowAt(e.fine?.y ?? e.y + 0.5, count, surface.rows) : 0
    const isDown = e.type === 'down' || (e.type === 'move' && Boolean(e.button))
    if (count && (surface.state?.row !== row || surface.state.isDown !== isDown)) surface.setState({ row, isDown })
    if (e.type === 'down' && ref.props.keys !== false) {
      active = ref.key
      alive.set(ref.key, Date.now())
      ref.untick ??= surface.every(500, () => alive.set(ref.key, Date.now()))
    }
    if (e.type === 'down') ref.row = row
    if (e.type === 'down' && e.button === 'right') surface.post({ copy: idAt(row), shift: Boolean(e.shift) })
    else if (e.type === 'up' && (e.button ?? 'left') === 'left' && ref.row === row) surface.post({ press: idAt(row), ctrl: Boolean(e.ctrl), alt: Boolean(e.alt), shift: Boolean(e.shift) })
  })
  if (props.keys !== false) ref.unkey ??= surface.onKey(e => {
    const now = Date.now()
    if (active !== null && active !== ref.key) {
      if (now - (alive.get(active) ?? 0) < 1500) return
      active = null
    }
    const key = `${e.key}${e.ctrl ? '^' : ''}${e.shift ? '+' : ''}`
    if (active === null && last.key === key && now - last.at < 15) return
    last = { key, at: now }
    active = ref.key
    alive.set(ref.key, now)
    surface.post({ key: e.key, ctrl: Boolean(e.ctrl), shift: Boolean(e.shift) })
  })
  const count = 'ids' in props ? props.ids.length : 0
  const row = surface.state?.row ?? -1
  if (!count || row < 0 || row >= count) return <Box width="100%" height="100%" />
  return (
    <Box width="100%" height="100%" flexDirection="column">
      {row ? <Box flexGrow={row} /> : null}
      <Box flexGrow={1} backgroundColor={surface.state?.isDown ? '#80808038' : '#8080801f'} />
      {row < count - 1 ? <Box flexGrow={count - 1 - row} /> : null}
    </Box>
  )
}

export default Hit
