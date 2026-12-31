import type { Look } from './look'
import type { Layout } from './layout'
import type { Toolbar } from './toolbar'
import { chargeAt, COLD, comboNow, heat, latestWrite, levelAt, rolled, TRAIL } from './heat'
import { blankSvg, comboSvg, emberInk, haloInk, heatInk, reactorSvg, tailSvg, tallySvg, trailSvg, washSvg } from './glow'
import { settings } from './state'
import { dirname, inside, relative } from './tree'
import { DESK, ROW_PX } from './svg'
import type { HitProps } from './hit'

const BEST_MIN = 3
const RING_PX = 74
const INDENT_PX = 34

export function reactorBar(c: Look & Layout & Toolbar) {
  const { t, g, Box, Text, Svg, now, totals, tipText, tipProps, mutedText } = c
  if (!Svg) return null
  const write = settings.shimmerOn ? latestWrite(t.root, now) : null
  const isHot = Boolean(write)
  const changed = t.top ? (t.counts[t.root] ?? [0, 0, 0]).reduce((sum, n) => sum + n, 0) : t.touched.filter(p => inside(t.root, p)).length
  const charge = chargeAt(t.root, now)
  const combo = comboNow(now)
  const b = t.branch
  const tally = tallySvg(g, settings.shimmerOn ? rolled(t.root, totals[0], now) : { from: totals[0], to: totals[0], at: 0 }, isHot, now)
  const pill = combo > 1 && settings.shimmerOn ? comboSvg(g, combo, heat.comboAt, now) : null
  const where = b ? ` on ${b.head}` : ''
  const sync = b?.upstream ? `${b.ahead ? `  ↑${b.ahead}` : ''}${b.behind ? `  ↓${b.behind}` : ''}` : ''
  return (
    <Box key="reactor" position="relative" flexDirection="row" alignItems="center">
      <Box position="absolute" top={0} left={0} right={0} bottom={0} overflow="hidden">
        <Svg key="wash" source={washSvg(g, charge)} alt="" width={1200} height={92} />
      </Box>
      <Box position="relative" flexShrink={0}>
        <Svg key="ring" source={reactorSvg(g, { count: changed, charge, wroteAt: write?.at ?? 0, commitAt: settings.shimmerOn ? heat.commitAt : 0, now })} alt={`${changed} ${changed === 1 ? 'file' : 'files'} ${t.top ? 'changed' : 'touched'}`} width={RING_PX} height={RING_PX} />
      </Box>
      <Box position="relative" flexDirection="column" flexGrow={1} flexShrink={1} overflow="hidden">
        {t.top ? <Svg key="tally" source={tally.source} alt={`${totals[0]} lines added`} width={tally.width} height={32} /> : null}
        <Box key="reactor-line" flexDirection="row" paddingLeft={1}>
          {tipText ? <Text {...tipProps} wrap="truncate-end">{tipText}</Text> : (
            <Text {...mutedText} wrap="truncate-end">
              {t.top ? <Text color={totals[1] ? DESK.soft : DESK.muted} tabular>{totals[1] ? `−${totals[1]}` : changed ? '−0' : 'clean'}</Text> : 'not a Git repo'}
              {where}
              <Text color={DESK.bright}>{sync}</Text>
            </Text>
          )}
        </Box>
      </Box>
      {pill ? (
        <Box key="combo" position="relative" flexShrink={0}><Svg key="combo-svg" source={pill.source} alt={`${combo} edits in a row`} width={pill.width} height={40} /></Box>
      ) : heat.best >= BEST_MIN ? (
        <Box key="best" position="relative" flexShrink={0} paddingRight={1}><Text {...mutedText} size="footnote" tabular>{`best ×${heat.best}`}</Text></Box>
      ) : null}
    </Box>
  )
}

export function trailBar(c: Look & Layout) {
  const { t, g, Box, Text, Client, Svg, now, mutedText } = c
  const slots = heat.trail.filter(x => inside(t.root, x.id))
  if (!Svg || !slots.length) return null
  const height = TRAIL * ROW_PX
  const empty = TRAIL - slots.length
  const rows = slots.map(x => {
    const level = levelAt(x.id, now)
    const [added, removed] = t.diff[x.id] ?? [0, 0]
    const folder = relative(t.root, dirname(x.id))
    return { id: x.id, level, added, removed, name: x.id.slice(x.id.lastIndexOf('/') + 1), folder: folder === '.' ? '' : folder, ink: level < COLD ? heatInk(g, level) : emberInk(g) }
  })
  const most = Math.max(1, ...rows.map(r => r.added + r.removed))
  const tail = tailSvg(g, rows.map(r => ({ added: r.added ? `+${r.added}` : '', removed: r.removed ? `−${r.removed}` : '', metric: '', metricInk: '', label: '', labelInk: '', ink: r.ink, share: Math.log1p(r.added + r.removed) / Math.log1p(most), level: r.level, isBanned: false })))
  const indent = <Svg source={blankSvg(INDENT_PX, 1)} alt="" width={INDENT_PX} height={1} />
  const halo = (key: string, blur: number, isNear: boolean) => (
    <Box key={key} position="absolute" top={0} left={0} right={0} bottom={0} blur={blur} flexDirection="column">
      {rows.map(r => (
        <Box position="relative" flexGrow={1}>
          <Box position="absolute" top={0} left={0} right={0} bottom={0} flexDirection="row" alignItems="center">
            {indent}
            {isNear && r.level > 2 ? null : <Text color={haloInk(g, isNear ? Math.max(0, r.level - 1) : r.level)} weight="semibold" wrap="truncate-end">{r.name}</Text>}
          </Box>
        </Box>
      ))}
      {empty ? <Box flexGrow={empty} /> : null}
    </Box>
  )
  return (
    <Box key="trail" position="relative" flexDirection="row" marginBottom={0.3}>
      <Box position="absolute" top={0} left={0} right={0} bottom={0} overflow="hidden">
        <Svg key="trail-svg" source={trailSvg(g, rows.map(r => r.level), TRAIL)} alt="last files Claude changed" width={320} height={height} />
      </Box>
      {settings.shimmerOn ? halo('trail-far', 1.3, false) : null}
      {settings.shimmerOn ? halo('trail-near', 0.45, true) : null}
      <Svg source={blankSvg(1, height)} alt="" width={1} height={height} />
      <Box position="relative" flexDirection="column" flexGrow={1} flexShrink={1} overflow="hidden">
        {rows.map(r => (
          <Box key={`trail:${r.id}`} position="relative" flexGrow={1}>
            <Box position="absolute" top={0} left={0} right={0} bottom={0} flexDirection="row" alignItems="center">
              <Svg source={blankSvg(INDENT_PX - 1, 1)} alt="" width={INDENT_PX - 1} height={1} />
              <Box flexShrink={0}><Text color={r.ink} weight="semibold" wrap="truncate-end">{r.name}</Text></Box>
              <Box marginLeft={1} flexShrink={1} overflow="hidden"><Text {...mutedText} size="footnote" wrap="truncate-start">{r.folder}</Text></Box>
            </Box>
          </Box>
        ))}
        {empty ? <Box flexGrow={empty} /> : null}
      </Box>
      <Box position="relative" flexShrink={0}><Svg key="trail-tail" source={tail.source} alt={rows.map(r => `${r.name} +${r.added} −${r.removed}`).join(', ')} width={tail.width} height={rows.length * ROW_PX} /></Box>
      <Box position="absolute" top={0} left={0} right={0} bottom={0} flexDirection="column">
        <Box flexGrow={rows.length} position="relative">
          <Client key="hit:trail" module="./hit.tsx" props={{ base: '', ids: rows.map(r => r.id), keys: false } satisfies HitProps} width="100%" height="100%" />
        </Box>
        {empty ? <Box flexGrow={empty} /> : null}
      </Box>
    </Box>
  )
}
