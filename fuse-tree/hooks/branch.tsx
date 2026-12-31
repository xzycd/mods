import type { Look } from './look'
import type { Layout } from './layout'
import type { Toolbar } from './toolbar'
import { settings } from './state'
import { BRANCH_ROW } from './consts'
import { BRANCH_ICON } from './git'

export function branchRow(c: Look & Layout & Toolbar) {
  const { t, unicode, Box, Text, desk, theme, tones, mutedText, addColor, delColor, bright, totals, rootCounts } = c
  if (desk || !t.top || !t.branch) return null
  const b = t.branch
  const isFlash = settings.shimmerOn && bright.has(BRANCH_ROW)
  const tone = t.flashTones[BRANCH_ROW] ?? 'teal'
  return (
    <Box flexDirection="row" height={1} overflow="hidden">
      <Box flexDirection="row" flexShrink={0}>
        <Text color={isFlash ? (tones[tone]?.solid ?? theme.accent) : theme.accent}>{(unicode ? BRANCH_ICON.plain : BRANCH_ICON.nerd) + ' '}</Text>
        <Text bold color={isFlash ? (tones[tone]?.solid ?? (theme.fg || undefined)) : theme.fg || undefined}>
          {b.head}
        </Text>
      </Box>
      <Box flexGrow={1} />
      <Box key="branch-git" flexDirection="row" flexShrink={1}>
        <Box flexDirection="row" flexShrink={0}>
          {rootCounts.length === 0 && totals[0] === 0 && totals[1] === 0 ? <Text {...mutedText}>{unicode ? '± no changes' : '\u{e702} no changes'}</Text> : null}
          {totals[0] > 0 && <Text color={addColor}>{` +${totals[0]}`}</Text>}
          {totals[1] > 0 && <Text color={delColor}>{` -${totals[1]}`}</Text>}
          {rootCounts.map((c, i) => (
            <Text key={`root-count-${i}`} color={c.c}>{c.t}</Text>
          ))}
        </Box>
        {b.upstream && settings.showRemote ? (
          <Box flexDirection="row" flexShrink={1} overflow="hidden" marginLeft={2}>
            <Text {...mutedText}>{unicode ? '☁' : '\u{f0c2}'}</Text>
            <Text {...mutedText} wrap="truncate-end">{` ${b.upstream}`}</Text>
          </Box>
        ) : null}
        <Box flexDirection="row">{b.upstream ? <Text {...(b.ahead > 0 ? { color: tones.blue?.solid } : mutedText)}>{` ↑${b.ahead}`}</Text> : null}{b.upstream ? <Text {...(b.behind > 0 ? { color: tones.red?.solid ?? theme.urgent } : mutedText)}>{` ↓${b.behind}`}</Text> : null}</Box>
      </Box>
      <Box key="branch-tail" width={1} flexShrink={0} />
    </Box>
  )
}

export function gitHint(c: Look & Layout) {
  const { t, unicode, Text, desk, mutedText, hintOn } = c
  if (desk || t.top || !settings.showHints) return null
  return hintOn ? <Text key="git-hint" {...mutedText}>{unicode ? '± ' : '\u{ea68} '}not a Git repo</Text> : <Text key="git-hint">{' '}</Text>
}
