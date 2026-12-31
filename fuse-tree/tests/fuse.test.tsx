import { expect, test } from 'claude-code/testing'
import { BRANCH_ROW } from '../hooks/consts'
import { hitProps } from '../hooks/deskrows'
import { rowAt } from '../hooks/hit'
import { GLOWS, heatInk, soft } from '../hooks/glow'
import { COLD, chargeAt, comboNow, douse, focusAt, heat, hottestIn, ignite, latestWrite, levelAt } from '../hooks/heat'
import { type Ran, type World, has, kids, mountPane, propsOf, texts, world } from './world'

const T0 = 1_800_000_000_000
const root = '/home/k/proj'
const file = `${root}/src/a.ts`

const WORLD = (): World => ({
  os: 'darwin', env: { HOME: '/home/k' }, cwd: root, top: root,
  dirs: { [root]: [['src', 'dir'], ['b.md', 'file']], [`${root}/src`]: [['a.ts', 'file'], ['c.ts', 'file']] },
  status: '## main\0 M src/a.ts\0', numstat: '12\t3\tsrc/a.ts\0',
})

type Drawing = { alt: string; source: string }

function drawings(node: unknown, out: Drawing[] = []): Drawing[] {
  const props = propsOf(node)
  if (has(node, 'type') && node.type === 'Svg' && has(props, 'alt') && has(props, 'source')) out.push({ alt: String(props.alt), source: String(props.source) })
  for (const c of kids(node)) drawings(c, out)
  return out
}

const moving = (all: Drawing[]) => all.filter(d => d.source.includes('animation:')).map(d => d.alt)
const drawn = (all: Drawing[], alt: RegExp) => all.find(d => alt.test(d.alt))?.source
const FUSE = 'Claude is editing here'

test('a written file cools from blazing to cold over ten minutes, a read one never blazes', () => {
  douse()
  ignite({ [file]: 'orange', [`${root}/b.md`]: 'purple' }, T0)
  expect([0, 7_000, 60_000, 300_000, 700_000].map(ms => levelAt(file, T0 + ms))).toEqual([0, 1, 2, 3, COLD])
  expect([0, 7_000, 30_000, 61_000].map(ms => levelAt(`${root}/b.md`, T0 + ms))).toEqual([1, 2, 3, COLD])
  expect(hottestIn(`${root}/src`, T0)).toBe(0)
  expect(latestWrite(root, T0)?.id).toBe(file)
  expect(latestWrite(root, T0 + 7_000)).toBe(null)
})

test('reading a file Claude just wrote does not cool it', () => {
  douse()
  ignite({ [file]: 'orange' }, T0)
  ignite({ [file]: 'purple' }, T0 + 1_000)
  expect(levelAt(file, T0 + 1_000)).toBe(0)
})

test('edits within 45 seconds chain into a combo, reads do not count, and a pause starts it over', () => {
  douse()
  for (const ms of [0, 20_000, 60_000]) ignite({ [file]: 'orange' }, T0 + ms)
  ignite({ [file]: 'purple' }, T0 + 61_000)
  expect(comboNow(T0 + 61_000)).toBe(3)
  expect(comboNow(T0 + 105_000)).toBe(0)
  ignite({ [file]: 'orange' }, T0 + 110_000)
  expect([comboNow(T0 + 110_000), heat.best]).toEqual([1, 3])
})

test('a commit lets the heat out of every written file', () => {
  douse()
  ignite({ [file]: 'orange', [`${root}/b.md`]: 'orange' }, T0)
  const before = chargeAt(root, T0)
  ignite({ [BRANCH_ROW]: 'green' }, T0 + 1_000)
  expect(before).toBeGreaterThan(chargeAt(root, T0 + 1_000))
  expect(chargeAt(root, T0 + 7_000)).toBe(0)
  douse()
})

test('every colour set keeps names, cooling names and quiet text at 4.5:1 or better on its ground', () => {
  const lum = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0)
  const low = GLOWS.flatMap(g => [g.text, g.mute, g.head, soft(g), ...[0, 1, 2, 3].map(l => heatInk(g, l))].map(c => ({ glow: g.name, c, ratio: (lum(c) + 0.05) / (lum(g.ink) + 0.05) }))).filter(x => x.ratio < 4.5)
  expect(low).toEqual([])
})

test('desktop: an edit runs a fuse to the file and charges the ring, chained edits pop the badge, and everything is still once it cools', { timeoutMs: 20_000 }, async ($, on) => {
  douse()
  const clock = world(on, WORLD(), [])
  const ui = await mountPane($, clock, root, 'desktop')
  expect(drawn(drawings(await ui.drawn()), /files? changed/)).toBeDefined()
  expect(moving(drawings(await ui.drawn()))).toEqual([])
  const edit = async () => {
    await $.tool.call({ tool: 'Edit', file_path: file, old_string: 'a', new_string: 'b' })
    await clock.settle()
  }
  await edit()
  const lit = drawings(await ui.drawn())
  expect(moving(lit)).toEqual(expect.arrayContaining(['1 file changed', FUSE]))
  expect(drawn(lit, /in a row/)).toBeUndefined()
  await edit()
  expect(drawn(drawings(await ui.drawn()), /in a row/)).toContain('×2')
  await clock.advance(6_100)
  await clock.settle()
  expect(drawn(drawings(await ui.drawn()), /editing here/)).toBeUndefined()
  await clock.advance(700_000)
  await clock.settle()
  const cold = drawings(await ui.drawn())
  expect(moving(cold)).toEqual([])
  expect(drawn(cold, /in a row/)).toBeUndefined()
  expect(heat.timer).toBe(null)
  await ui.unmount()
})

test('desktop: glow off colours the touched file and moves nothing', { timeoutMs: 20_000, options: { shimmer: 'off' } }, async ($, on) => {
  const clock = world(on, WORLD(), [])
  const ui = await mountPane($, clock, root, 'desktop')
  for (let i = 0; i < 3; i++) await $.tool.call({ tool: 'Edit', file_path: file, old_string: 'a', new_string: 'b' })
  await clock.settle()
  expect(await texts(ui)).toContain('a.ts')
  const all = drawings(await ui.drawn())
  expect(drawn(all, /lines changed/)).toBeDefined()
  expect(moving(all)).toEqual([])
  await ui.unmount()
})

for (const [option, hud, accent] of [['match', 'ice', '#3da9ff'], ['match', undefined, '#ff2e2e'], ['violet', 'ice', '#a273ff']] as const)
  test(`desktop: glow colour ${option} with the usage HUD on ${hud ?? 'nothing'} draws ${accent}`, { timeoutMs: 20_000, options: { theme: option } }, async ($, on) => {
    on('state.get', (_$, e, next) => (e.plugin === 'usage-hud' ? { value: { value: hud, version: 1 } } : next(e)) as never)
    const clock = world(on, WORLD(), [])
    const ui = await mountPane($, clock, root, 'desktop')
    expect(drawn(drawings(await ui.drawn()), /lines added/)).toContain(accent)
    await ui.unmount()
  })

test('a click lands on the row under the pointer at any height the app gives the list', () => {
  const mid = (row: number, count: number, height: number) => ((row + 0.5) * height) / count
  for (const [count, height] of [[1, 1.2], [7, 8], [150, 180], [40, 40], [12, 30]] as const)
    for (const row of [0, Math.floor(count / 2), count - 1]) expect(rowAt(mid(row, count, height), count, height)).toBe(row)
  expect(rowAt(3, 10, 0)).toBe(3)
  expect(rowAt(99, 10, 12)).toBe(9)
})

test('the click zone shares its longest common folder, and copes with rows that carry no path', () => {
  expect(hitProps(['/a/b/x', '/a/b/c/y', '/a/b'])).toEqual({ base: '/a/', ids: ['b/x', 'b/c/y', 'b'] })
  expect(hitProps(['/a/x', ''])).toEqual({ base: '', ids: ['/a/x', ''] })
  expect(hitProps(['', '/a/x'])).toEqual({ base: '', ids: ['', '/a/x'] })
  expect(hitProps(['C:/k/x', 'C:/k/y'])).toEqual({ base: 'C:/k/', ids: ['x', 'y'] })
})

test('the spark stays on a file for over a second before it moves, and the last three files keep their places', () => {
  douse()
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(n => `${root}/${n}.ts`) as [string, string, string, string]
  ignite({ [a]: 'orange' }, T0)
  expect(focusAt(root, T0)?.id).toBe(a)
  ignite({ [b]: 'orange' }, T0 + 300)
  expect(focusAt(root, T0 + 300)?.id).toBe(a)
  expect(focusAt(root, T0 + 1_300)?.id).toBe(b)
  ignite({ [c]: 'orange' }, T0 + 2_000)
  ignite({ [a]: 'orange' }, T0 + 3_000)
  expect(heat.trail.map(t => t.id)).toEqual([a, b, c])
  ignite({ [d]: 'orange' }, T0 + 4_000)
  expect(heat.trail.map(t => t.id)).toEqual([a, d, c])
  douse()
})

test('desktop: edits in a closed folder leave every row where it was and light the folder', { timeoutMs: 20_000 }, async ($, on) => {
  douse()
  const clock = world(on, WORLD(), [])
  const ui = await mountPane($, clock, root, 'desktop')
  const rows = async () => JSON.stringify(await ui.drawn()).match(/"key":"row:[^"]+"/g)
  const before = await rows()
  await $.tool.call({ tool: 'Edit', file_path: file, old_string: 'a', new_string: 'b' })
  await $.tool.call({ tool: 'Read', file_path: `${root}/src/c.ts` })
  await clock.settle()
  expect(await rows()).toEqual(before)
  expect(before).toEqual([`"key":"row:${root}/src"`, `"key":"row:${root}/b.md"`])
  expect(JSON.stringify(await ui.drawn())).toContain(`"key":"trail:${file}"`)
  await ui.post({ press: file }, { in: 'hit:trail' })
  await clock.settle()
  expect(await rows()).toContain(`"key":"row:${file}"`)
  await ui.unmount()
})

test('desktop: an edit reads git once and scans no folder it already dated', { timeoutMs: 20_000, options: { follow: 'on', column: 'date' } }, async ($, on) => {
  douse()
  const ran: Ran = []
  const clock = world(on, WORLD(), ran)
  const ui = await mountPane($, clock, root, 'desktop')
  const edit = async (path: string) => {
    await $.tool.call({ tool: 'Edit', file_path: path, old_string: 'a', new_string: 'b' })
    await clock.advance(300)
    await clock.settle()
  }
  await edit(file)
  const from = ran.length
  await edit(file)
  await edit(`${root}/src/c.ts`)
  const kinds = ran.slice(from).map(a => (a[0] === 'git' ? a.find(x => ['status', 'diff', 'rev-parse'].includes(x)) : a[0]))
  expect(kinds).toEqual(['status', 'diff', 'status', 'diff'])
  await ui.unmount()
})

test('desktop: a click on a fixed row whose file is gone drops the row and leaves the cursor alone', { timeoutMs: 20_000 }, async ($, on) => {
  douse()
  const ran: Ran = []
  const lost = `${root}/src/lost.ts`
  const clock = world(on, WORLD(), ran)
  const ui = await mountPane($, clock, root, 'desktop')
  await $.tool.call({ tool: 'Edit', file_path: lost, old_string: 'a', new_string: 'b' })
  await clock.settle()
  await ui.post({ press: lost }, { in: 'hit:trail' })
  await clock.settle()
  expect(JSON.stringify(await ui.drawn())).not.toContain('"key":"trail"')
  expect(JSON.stringify(await ui.drawn())).not.toContain(`"key":"sel:${lost}"`)
  expect(ran.some(a => a[0] === 'toast' && (a[1] ?? '').endsWith('src/lost.ts is gone'))).toBe(true)
  await ui.unmount()
})
