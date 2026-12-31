import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

type Engine = Parameters<TestBody>[0]
type On = Parameters<TestBody>[1]

const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } } as const

const MIN = 60e3

type Setup = { ttl?: '1h' | '5m'; read?: number; recent?: (t: number) => Record<string, number>; fiveLeft?: number }

const session = async ($: Engine, on: On, { ttl = '1h', read = 100_000, recent, fiveLeft = 70 }: Setup = {}) => {
  const clock = mock.clock(on, { now: Date.now() })
  const start = clock.now()
  mock.store(on, { keepRecent: recent ? recent(start) : { s1: start } })
  mock.env(on, { HOME: '/h' })
  const forks: string[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: 's1' }))
  on('command.register', () => ({ value: { command: 'hud' } }))
  on('fs.list', () => ({ value: [] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: 0, window: 200_000 }, rateLimits: [] } }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('ui.log', () => ({ value: undefined }))
  on('model.fork', (_, e) => {
    forks.push(e.prompt)
    return { value: { isAnswered: true, text: 'ok', usage: { input_tokens: 40, output_tokens: 2, cache_read_input_tokens: read, cache_creation_input_tokens: 0 } } }
  })
  on('turn.step', async function* (_, e) {
    return {
      turnId: e.turnId,
      index: e.index,
      answer: 'done',
      toolUses: [],
      stopReason: 'end_turn',
      usage: {
        model: 'opus',
        input_tokens: 10,
        output_tokens: 300,
        cache_read_input_tokens: 98_000,
        cache_creation_input_tokens: 2_000,
        ephemeral_5m_input_tokens: ttl === '5m' ? 2_000 : 0,
        ephemeral_1h_input_tokens: ttl === '1h' ? 2_000 : 0,
      },
    }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const resetsAt = new Date(start + 3 * 3600e3).toISOString()
  await $.session.measure({
    context: { tokens: 100_010, window: 200_000, percent: 50 },
    rateLimits: [{ kind: 'five_hour', percentUsed: 100 - fiveLeft, resetsAt }],
    changed: ['context', 'rateLimits'],
  })
  const step = $.turn.step({ turnId: 't1', index: 0, model: 'opus', messageCount: 3 })
  for await (const _ of step) void _
  return { clock, forks }
}

const idle = async (clock: { advance: (ms: number) => Promise<void> }, ms: number) => {
  for (let left = ms; left > 0; left -= 60 * MIN) await clock.advance(Math.min(left, 60 * MIN))
}

const status = async ($: Engine) => (await $.command.run({ command: 'hud', args: 'status', ...RUN })).text ?? ''

test('an idle 1-hour session is pinged just before its cache lapses, for up to three hours', async ($, on) => {
  const { clock, forks } = await session($, on)
  await clock.advance(50 * MIN)
  expect(forks).toEqual([])
  await clock.advance(7 * MIN)
  expect(forks).toHaveLength(1)
  expect(await status($)).toContain('kept warm 1× while idle')

  await idle(clock, 4 * 60 * MIN)
  expect(forks).toHaveLength(3)
  expect(await status($)).toContain('kept warm 3× while idle')
})

test('a 5-minute cache is never pinged', async ($, on) => {
  const five = await session($, on, { ttl: '5m' })
  await five.clock.advance(70 * MIN)
  expect(five.forks).toEqual([])
})

test('a session behind two more recent ones is left to lapse', async ($, on) => {
  const { clock, forks } = await session($, on, { recent: t => ({ s1: t - 20 * MIN, s2: t - 5 * MIN, s3: t - MIN }) })
  await clock.advance(70 * MIN)
  expect(forks).toEqual([])
})

test('a nearly spent 5-hour limit is not spent on keeping the cache', async ($, on) => {
  const { clock, forks } = await session($, on, { fiveLeft: 8 })
  await clock.advance(70 * MIN)
  expect(forks).toEqual([])
})

test('/hud keep off stops the pings', async ($, on) => {
  const { clock, forks } = await session($, on)
  expect((await $.command.run({ command: 'hud', args: 'keep off', ...RUN })).text).toBe('Cache keepalive off.')
  await clock.advance(70 * MIN)
  expect(forks).toEqual([])
})

test('a ping that finds the cache gone stops for the rest of the pause', async ($, on) => {
  const { clock, forks } = await session($, on, { read: 0 })
  await idle(clock, 4 * 60 * MIN)
  expect(forks).toHaveLength(1)
  expect(await status($)).not.toContain('kept warm')
})
