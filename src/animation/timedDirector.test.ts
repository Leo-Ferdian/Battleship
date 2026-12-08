import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isAbortError } from './director'
import { createTimedDirector } from './timedDirector'
import { EFFECT_MS, MOTION_MS } from './timings'

describe('createTimedDirector', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  function setup(reduced = false) {
    let isReduced = reduced
    const director = createTimedDirector({
      durations: EFFECT_MS,
      isReducedMotion: () => isReduced,
    })
    return {
      director,
      setReduced: (value: boolean) => void (isReduced = value),
    }
  }

  async function settled(
    promise: Promise<void>,
  ): Promise<'resolved' | 'rejected'> {
    return promise.then(
      () => 'resolved' as const,
      () => 'rejected' as const,
    )
  }

  it('finishes an effect after its duration, not before', async () => {
    const { director } = setup()
    const done = vi.fn()
    void director
      .play({ kind: 'missile', coord: { row: 0, col: 0 }, by: 'player' })
      .then(done)
    await vi.advanceTimersByTimeAsync(EFFECT_MS.missile - 1)
    expect(done).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(done).toHaveBeenCalledOnce()
  })

  it('waits for exactly the time a wait effect asks for', async () => {
    const { director } = setup()
    const done = vi.fn()
    void director.play({ kind: 'wait', ms: 900 }).then(done)
    await vi.advanceTimersByTimeAsync(899)
    expect(done).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(done).toHaveBeenCalledOnce()
  })

  it('shortens effects, but not waits, when motion is reduced', async () => {
    const { director } = setup(true)
    const effectDone = vi.fn()
    const waitDone = vi.fn()
    void director
      .play({
        kind: 'sink',
        ship: { type: 'destroyer', cells: [] },
        by: 'player',
      })
      .then(effectDone)
    void director.play({ kind: 'wait', ms: 1000 }).then(waitDone)
    await vi.advanceTimersByTimeAsync(EFFECT_MS.sink * 0.25)
    expect(effectDone).toHaveBeenCalledOnce()
    expect(waitDone).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    expect(waitDone).toHaveBeenCalledOnce()
  })

  it('plays the coin for spin plus hold, or for the hold alone when motion is reduced', async () => {
    expect(EFFECT_MS.coin).toBe(MOTION_MS.coin + MOTION_MS.coinHold)
    const normal = setup()
    const done = vi.fn()
    void normal.director.play({ kind: 'coin', first: 'ai' }).then(done)
    await vi.advanceTimersByTimeAsync(EFFECT_MS.coin - 1)
    expect(done).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(done).toHaveBeenCalledOnce()

    const reduced = setup(true)
    const doneReduced = vi.fn()
    void reduced.director.play({ kind: 'coin', first: 'ai' }).then(doneReduced)
    await vi.advanceTimersByTimeAsync(MOTION_MS.coinHold - 1)
    expect(doneReduced).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(doneReduced).toHaveBeenCalledOnce()
  })

  it('reads the reduced-motion setting again for every effect', async () => {
    const { director, setReduced } = setup(false)
    setReduced(true)
    const done = vi.fn()
    void director
      .play({ kind: 'banner', ship: 'cruiser', by: 'player' })
      .then(done)
    await vi.advanceTimersByTimeAsync(EFFECT_MS.banner * 0.6)
    expect(done).toHaveBeenCalledOnce()
  })

  it('cancelAll rejects everything pending with an AbortError and stops the timers', async () => {
    const { director } = setup()
    const first = director.play({ kind: 'wait', ms: 500 })
    const second = director.play({
      kind: 'lock',
      coord: { row: 1, col: 1 },
      by: 'player',
    })
    const errors: unknown[] = []
    first.catch((e: unknown) => errors.push(e))
    second.catch((e: unknown) => errors.push(e))
    director.cancelAll()
    await vi.advanceTimersByTimeAsync(5000)
    expect(errors).toHaveLength(2)
    expect(errors.every(isAbortError)).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('skip finishes the coin toss early but leaves other effects alone', async () => {
    const { director } = setup()
    const coin = director.play({ kind: 'coin', first: 'player' })
    const wait = director.play({ kind: 'wait', ms: 500 })
    director.skip()
    expect(await settled(coin)).toBe('resolved')
    let waitDone = false
    void wait.then(() => (waitDone = true))
    await vi.advanceTimersByTimeAsync(499)
    expect(waitDone).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(waitDone).toBe(true)
  })

  it('skip and cancelAll do nothing when nothing is playing', () => {
    const { director } = setup()
    expect(() => {
      director.skip()
      director.cancelAll()
    }).not.toThrow()
  })
})
