import { createTimedDirector } from '../animation/timedDirector'
import { EFFECT_MS } from '../animation/timings'
import { createVisualDirector } from '../animation/visualDirector'
import {
  resolveReducedMotion,
  systemPrefersReducedMotion,
} from '../animation/useReducedMotion'
import { createSoundPlayer } from '../audio/player'
import { createSoundDirector } from '../audio/soundDirector'
import { createSeededRng, huntTargetStrategy } from '../engine'
import type { GameStoreApi } from '../store/gameStore'
import type { SettingsStoreApi } from '../store/settingsStore'
import { createTurnController } from '../store/turnController'
import type { Controller } from './controller'

/** Build the director and the turn controller the real app uses. */
export function createServices(
  stores: { settings: SettingsStoreApi; game: GameStoreApi },
  seed: number = Date.now() >>> 0,
): Controller {
  const { settings, game } = stores
  const timed = createTimedDirector({
    durations: EFFECT_MS,
    isReducedMotion: () =>
      resolveReducedMotion(
        settings.getState().reducedMotion,
        systemPrefersReducedMotion(),
      ),
    getSpeed: () => settings.getState().turnSpeed,
  })
  const sound = createSoundPlayer({
    soundOn: () => settings.getState().sound,
    hapticsOn: () => settings.getState().haptics,
    volume: () => settings.getState().volume,
    pingOn: () => settings.getState().ping,
  })
  const director = createVisualDirector(createSoundDirector(timed, sound))
  const controller = createTurnController({
    director,
    rng: createSeededRng(seed),
    strategy: huntTargetStrategy,
    store: game,
    getSettings: () => settings.getState(),
  })
  return { controller, director, effects: director, sound }
}
