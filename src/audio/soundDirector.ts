import type { AnimationDirector, Effect } from '../animation/director'
import { AI_THINK_MAX_MS, AI_THINK_MIN_MS } from '../animation/timings'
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
    case 'wait':
      // Only the computer's thinking pause gets a ping, not the short handoffs.
      return effect.ms >= AI_THINK_MIN_MS && effect.ms <= AI_THINK_MAX_MS
        ? 'ping'
        : null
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
  // After a fast-forward only the results are heard, not the whole chain of cues at once.
  let hurried = false
  return {
    play(effect) {
      if (effect.kind === 'lock' || effect.kind === 'coin') hurried = false
      const name = soundFor(effect)
      const result = name === 'hit' || name === 'miss' || name === 'sink'
      if (name !== null && (!hurried || result)) player.play(name)
      return inner.play(effect)
    },
    cancelAll() {
      hurried = false
      inner.cancelAll()
    },
    skip: () => inner.skip(),
    fastForward() {
      hurried = true
      inner.fastForward()
    },
  }
}
