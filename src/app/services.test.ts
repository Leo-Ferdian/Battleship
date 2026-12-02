// @vitest-environment jsdom
import '../test/setup'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGameStore } from '../store/gameStore'
import { createSettingsStore } from '../store/settingsStore'
import { memoryStorage } from '../test/render'
import { createServices } from './services'

describe('createServices', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('plays the coin toss on a timer and then starts the game', async () => {
    const settings = createSettingsStore(() => memoryStorage(), 'id')
    const game = createGameStore()
    const { controller } = createServices({ settings, game }, 7)
    game.getState().newGame(3)
    expect(game.getState().startBattleFromDraft().ok).toBe(false)
    game.getState().randomizePlacement({ next: () => 0.3 })
    expect(game.getState().startBattleFromDraft().ok).toBe(true)

    const started = controller.startPlay()
    expect(game.getState().game.phase).toBe('coinToss')
    await vi.runAllTimersAsync()
    await started
    expect(game.getState().game.phase).toBe('playing')
  })

  async function playerFirstGame(seed = 7) {
    const settings = createSettingsStore(() => memoryStorage(), 'id')
    const game = createGameStore()
    const services = createServices({ settings, game }, seed)
    game.getState().newGame(3)
    game.getState().randomizePlacement({ next: () => 0.3 })
    game.getState().startBattleFromDraft()
    game.setState((s) => ({ game: { ...s.game, turn: 'player' } }))
    const started = services.controller.startPlay()
    await vi.runAllTimersAsync()
    await started
    return { game, services }
  }

  it('shows each effect of a turn in order, and nothing is left afterwards', async () => {
    const { game, services } = await playerFirstGame()
    const kinds: string[] = []
    services.effects.subscribe(() => {
      for (const { effect } of services.effects.getSnapshot()) {
        const label = `${effect.by}:${effect.kind}`
        if (kinds.at(-1) !== label) kinds.push(label)
      }
    })

    game.getState().lockTarget({ row: 0, col: 0 })
    const fired = services.controller.fire()
    await vi.runAllTimersAsync()
    await fired

    expect(kinds.slice(0, 2)).toEqual(['player:lock', 'player:missile'])
    expect(kinds[2]).toMatch(/^player:(hit|miss)$/)
    expect(kinds).toContain('ai:missile')
    expect(services.effects.getSnapshot()).toEqual([])
  })

  it('leaves no effect behind when the game is left in the middle of a shot', async () => {
    const { game, services } = await playerFirstGame()
    game.getState().lockTarget({ row: 0, col: 0 })
    void services.controller.fire()
    await vi.advanceTimersByTimeAsync(500) // the reticle is done, the missile is flying
    expect(services.effects.getSnapshot().length).toBeGreaterThan(0)

    services.controller.cancel()
    game.getState().exitToMenu()
    await vi.runAllTimersAsync()

    expect(services.effects.getSnapshot()).toEqual([])
    expect(game.getState().game.phase).toBe('menu')
    expect(game.getState().stats.player.shots).toBe(0)
  })
})
