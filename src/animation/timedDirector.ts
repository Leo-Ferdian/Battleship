import { AbortError, type AnimationDirector, type Effect } from './director'
import { MOTION_MS } from './timings'

/** How long each kind of effect lasts. `wait` carries its own length. */
export type EffectDurations = Readonly<
  Record<Exclude<Effect['kind'], 'wait'>, number>
>

export interface TimedDirectorOptions {
  durations: EffectDurations
  /** Asked at the start of every effect, so a settings change applies straight away. */
  isReducedMotion: () => boolean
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
}: TimedDirectorOptions): AnimationDirector {
  const pending = new Set<Pending>()

  return {
    play(effect) {
      const base = effect.kind === 'wait' ? effect.ms : durations[effect.kind]
      const ms =
        effect.kind !== 'wait' && isReducedMotion()
          ? reducedLength(effect.kind, base)
          : base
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
  }
}
