import type { AnimationDirector, Effect } from '../animation/director'
import type { SoundName } from './recipes'
import type { SoundPlayer } from './player'

/** Which sound goes with an effect. The banner has none: the sinking already had one. */
export function soundFor(effect: Effect): SoundName | null {
  switch (effect.kind) {
    case 'lock':
      return 'lock'
    case 'missile':
      return 'launch'
    case 'hit':
    case 'miss':
    case 'sink':
    case 'coin':
      return effect.kind
    default:
      return null
  }
}

/**
 * Wraps a director and plays the sound of each effect as it starts. Timing stays with the
 * wrapped director.
 */
export function createSoundDirector(
  inner: AnimationDirector,
  player: SoundPlayer,
): AnimationDirector {
  return {
    play(effect) {
      const name = soundFor(effect)
      if (name !== null) player.play(name)
      return inner.play(effect)
    },
    cancelAll: () => inner.cancelAll(),
    skip: () => inner.skip(),
  }
}
