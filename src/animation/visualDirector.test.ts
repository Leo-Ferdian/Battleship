import { describe, expect, it, vi } from 'vitest'
import { isAbortError, type Effect } from './director'
import { createTimedDirector } from './timedDirector'
import { EFFECT_MS } from './timings'
import { createVisualDirector } from './visualDirector'

function setup() {
  const inner = createTimedDirector({
    durations: EFFECT_MS,
    isReducedMotion: () => false,
  })
  const director = createVisualDirector(inner)
  const seen: number[] = []
  director.subscribe(() => seen.push(director.getSnapshot().length))
  return { director, seen }
}

const missile: Effect = {
  kind: 'missile',
  coord: { row: 1, col: 2 },
  by: 'player',
}

describe('createVisualDirector', () => {
  it('lists an effect while it plays and removes it when it ends', async () => {
    vi.useFakeTimers()
    const { director, seen } = setup()
    const done = director.play(missile)
    expect(director.getSnapshot().map((a) => a.effect.kind)).toEqual([
      'missile',
    ])
    await vi.advanceTimersByTimeAsync(EFFECT_MS.missile)
    await done
    expect(director.getSnapshot()).toEqual([])
    expect(seen).toEqual([1, 0])
    vi.useRealTimers()
  })

  it('does not list waits or the coin toss', async () => {
    vi.useFakeTimers()
    const { director, seen } = setup()
    const wait = director.play({ kind: 'wait', ms: 100 })
    const coin = director.play({ kind: 'coin', first: 'ai' })
    expect(director.getSnapshot()).toEqual([])
    await vi.advanceTimersByTimeAsync(EFFECT_MS.coin)
    await Promise.all([wait, coin])
    expect(seen).toEqual([])
    vi.useRealTimers()
  })

  it('gives every play its own id', async () => {
    vi.useFakeTimers()
    const { director } = setup()
    const ignore = () => undefined
    director.play(missile).catch(ignore)
    director.play(missile).catch(ignore)
    const ids = director.getSnapshot().map((a) => a.id)
    expect(new Set(ids).size).toBe(2)
    director.cancelAll()
    vi.useRealTimers()
  })

  it('cancelAll empties the list at once and rejects with an AbortError', async () => {
    vi.useFakeTimers()
    const { director } = setup()
    const pending = director.play(missile)
    const caught = pending.catch((error: unknown) => error)
    director.cancelAll()
    expect(director.getSnapshot()).toEqual([])
    expect(isAbortError(await caught)).toBe(true)
    director.cancelAll() // safe to repeat
    vi.useRealTimers()
  })

  it('keeps the same list object until something changes', () => {
    const { director } = setup()
    expect(director.getSnapshot()).toBe(director.getSnapshot())
  })

  it('stops notifying after unsubscribe, and skip reaches the wrapped director', () => {
    const inner = createTimedDirector({
      durations: EFFECT_MS,
      isReducedMotion: () => false,
    })
    const skip = vi.spyOn(inner, 'skip')
    const director = createVisualDirector(inner)
    const listener = vi.fn()
    const off = director.subscribe(listener)
    off()
    void director.play(missile).catch(() => undefined)
    expect(listener).not.toHaveBeenCalled()
    director.skip()
    expect(skip).toHaveBeenCalledOnce()
    director.cancelAll()
  })
})
