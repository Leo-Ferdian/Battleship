import { AbortError, type AnimationDirector, type Effect } from './director'
import { SPEED_FACTOR } from './speed'
import { MOTION_MS } from './timings'
import type { TurnSpeed } from '../store/settingsStore'

/** How long each kind of effect lasts. `wait` carries its own length. */
export type EffectDurations = Readonly<
  Record<Exclude<Effect['kind'], 'wait'>, number>
>

export interface TimedDirectorOptions {
  durations: EffectDurations
  /** Asked at the start of every effect, so a settings change applies straight away. */
  isReducedMotion: () => boolean
  /** Also read at the start of every effect. Defaults to normal. */
  getSpeed?: () => TurnSpeed
}

/** Effects last this fraction as long when motion is reduced. Waits keep their length. */
const REDUCED_MOTION_FACTOR = 0.25

/** The banner carries the news when the animation is gone, so it stays on screen longer. */
const REDUCED_MOTION_BANNER_FACTOR = 0.6

/** With reduced motion: the coin does not spin, but its result stays long enough to read. */
function reducedLength(
  kind: Exclude<Effect['kind'], 'wait'>,
  base: number,
): number {
  if (kind === 'coin') return MOTION_MS.coinHold
  return (
    base *
    (kind === 'banner' ? REDUCED_MOTION_BANNER_FACTOR : REDUCED_MOTION_FACTOR)
  )
}

interface Pending {
  timer: ReturnType<typeof setTimeout>
  resolve: () => void
  reject: (error: Error) => void
  skippable: boolean
}

/**
 * Plays every effect by waiting for its duration. It shows nothing itself: the screen reacts
 * to the game state. It exists so turns have the right pacing, and it can be replaced later
 * by a director that also draws.
 */
export function createTimedDirector({
  durations,
  isReducedMotion,
  getSpeed = () => 'normal',
}: TimedDirectorOptions): AnimationDirector {
  const pending = new Set<Pending>()
  // After a fast-forward, effects finish at once until the next turn starts.
  let hurry = false

  return {
    play(effect) {
      if (effect.kind === 'lock' || effect.kind === 'coin') hurry = false
      if (hurry && effect.kind !== 'coin') return Promise.resolve()
      const base = effect.kind === 'wait' ? effect.ms : durations[effect.kind]
      const timed =
        effect.kind !== 'wait' && isReducedMotion()
          ? reducedLength(effect.kind, base)
          : base
      // The coin keeps its length: the result has to be readable.
      const ms =
        effect.kind === 'coin' ? timed : timed * SPEED_FACTOR[getSpeed()]
      return new Promise<void>((resolve, reject) => {
        const entry: Pending = {
          timer: setTimeout(() => {
            pending.delete(entry)
            resolve()
          }, ms),
          resolve,
          reject,
          skippable: effect.kind === 'coin',
        }
        pending.add(entry)
      })
    },

    cancelAll() {
      hurry = false
      for (const entry of pending) {
        clearTimeout(entry.timer)
        entry.reject(new AbortError())
      }
      pending.clear()
    },

    skip() {
      for (const entry of pending) {
        if (!entry.skippable) continue
        clearTimeout(entry.timer)
        pending.delete(entry)
        entry.resolve()
      }
    },

    fastForward() {
      hurry = true
      for (const entry of pending) {
        clearTimeout(entry.timer)
        entry.resolve()
      }
      pending.clear()
    },
  }
}
