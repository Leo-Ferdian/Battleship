import type { AnimationDirector, Effect } from './director'

/** The effects the boards draw. Waits and the coin toss are not drawn on a board. */
export type BoardEffect = Exclude<Effect, { kind: 'wait' | 'coin' }>

export interface ActiveEffect {
  /** Unique per play, so the screen can restart an animation for a repeated effect. */
  id: number
  effect: BoardEffect
}

/** A list of what is playing now, in the shape `useSyncExternalStore` wants. */
export interface EffectsFeed {
  subscribe(listener: () => void): () => void
  /** The same array until something changes. */
  getSnapshot(): readonly ActiveEffect[]
}

/**
 * Wraps another director and keeps a public list of the effects that are playing, so the
 * screen can draw them. Timing stays with the wrapped director; this only adds the list.
 * Cancelling empties the list at once, so no effect is left drawn after leaving a game.
 */
export function createVisualDirector(
  inner: AnimationDirector,
): AnimationDirector & EffectsFeed {
  let active: readonly ActiveEffect[] = []
  let nextId = 0
  const listeners = new Set<() => void>()

  const set = (next: readonly ActiveEffect[]): void => {
    active = next
    for (const listener of listeners) listener()
  }

  return {
    async play(effect) {
      if (effect.kind === 'wait' || effect.kind === 'coin') {
        return inner.play(effect)
      }
      const entry: ActiveEffect = { id: ++nextId, effect }
      set([...active, entry])
      try {
        await inner.play(effect)
      } finally {
        if (active.includes(entry)) set(active.filter((e) => e !== entry))
      }
    },

    cancelAll() {
      inner.cancelAll()
      if (active.length > 0) set([])
    },

    skip() {
      inner.skip()
    },

    fastForward() {
      inner.fastForward()
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },

    getSnapshot() {
      return active
    },
  }
}
