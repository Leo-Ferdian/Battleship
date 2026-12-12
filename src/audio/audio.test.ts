import { describe, expect, it, vi } from 'vitest'
import type { Effect } from '../animation/director'
import { createInstantDirector } from '../animation/director'
import { createSilentPlayer, createSoundPlayer } from './player'
import { HAPTICS, RECIPES, type SoundName } from './recipes'
import { createSoundDirector, soundFor } from './soundDirector'

const at = { row: 0, col: 0 }

describe('recipes', () => {
  it('has well-formed parts for every sound', () => {
    for (const parts of Object.values(RECIPES)) {
      expect(parts.length).toBeGreaterThan(0)
      for (const part of parts) {
        expect(part.length).toBeGreaterThan(0)
        expect(part.at).toBeGreaterThanOrEqual(0)
        expect(part.gain).toBeGreaterThan(0)
        expect(part.gain).toBeLessThanOrEqual(1)
        expect(part.from).toBeGreaterThan(0)
        expect(part.to).toBeGreaterThan(0)
      }
    }
  })
})

describe('soundFor', () => {
  it('maps effects to sounds, and the banner and waits to none', () => {
    const cases: [Effect, SoundName | null][] = [
      [{ kind: 'lock', coord: at, by: 'player' }, 'lock'],
      [{ kind: 'missile', coord: at, by: 'player' }, 'launch'],
      [{ kind: 'hit', coord: at, by: 'ai' }, 'hit'],
      [{ kind: 'miss', coord: at, by: 'ai' }, 'miss'],
      [
        { kind: 'sink', ship: { type: 'destroyer', cells: [at] }, by: 'ai' },
        'sink',
      ],
      [{ kind: 'coin', first: 'player' }, 'coin'],
      [{ kind: 'banner', ship: 'carrier', by: 'ai' }, null],
      [{ kind: 'wait', ms: 5 }, null],
      [{ kind: 'wait', ms: 900 }, 'ping'],
      [{ kind: 'wait', ms: 1800 }, null],
    ]
    for (const [effect, name] of cases) expect(soundFor(effect)).toBe(name)
  })
})

describe('createSoundDirector', () => {
  it('plays the sound, then passes the effect on', async () => {
    const player = createSilentPlayer()
    const inner = createInstantDirector()
    const director = createSoundDirector(inner, player)
    await director.play({ kind: 'hit', coord: at, by: 'player' })
    await director.play({ kind: 'wait', ms: 1 })
    expect(player.played).toEqual(['hit'])
    expect(inner.played).toHaveLength(2)
  })
})

describe('createSoundPlayer', () => {
  it('does nothing when both switches are off', () => {
    const vibrate = vi.fn()
    const audioContext = vi.fn()
    createSoundPlayer({
      soundOn: () => false,
      hapticsOn: () => false,
      audioContext,
      vibrate,
    }).play('hit')
    expect(audioContext).not.toHaveBeenCalled()
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('vibrates with the pattern of the sound, and only for sounds that have one', () => {
    const vibrate = vi.fn()
    const player = createSoundPlayer({
      soundOn: () => false,
      hapticsOn: () => true,
      vibrate,
    })
    player.play('sink')
    player.play('miss')
    expect(vibrate).toHaveBeenCalledTimes(1)
    expect(vibrate).toHaveBeenCalledWith([...(HAPTICS.sink ?? [])])
  })

  it('survives a browser without audio, and an audio error', () => {
    const none = createSoundPlayer({
      soundOn: () => true,
      hapticsOn: () => false,
      audioContext: () => undefined,
    })
    expect(() => none.play('hit')).not.toThrow()
    const broken = createSoundPlayer({
      soundOn: () => true,
      hapticsOn: () => true,
      audioContext: () =>
        class {
          constructor() {
            throw new Error('blocked')
          }
        } as unknown as typeof AudioContext,
      vibrate: () => {
        throw new Error('blocked')
      },
    })
    expect(() => broken.play('hit')).not.toThrow()
  })
})
