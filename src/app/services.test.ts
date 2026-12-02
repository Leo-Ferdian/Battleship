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
})
