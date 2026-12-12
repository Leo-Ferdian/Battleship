import type { Coord, ShipType, Side } from '../engine'

/**
 * Something the screen can play: a lock-on, a missile, a hit, and so on. `by` is who fired;
 * the effect is drawn on the other side's board.
 */
export type Effect =
  | { kind: 'lock'; coord: Coord; by: Side }
  | { kind: 'missile'; coord: Coord; by: Side }
  | { kind: 'hit' | 'miss'; coord: Coord; by: Side }
  | { kind: 'sink'; ship: { type: ShipType; cells: Coord[] }; by: Side }
  | { kind: 'banner'; ship: ShipType; by: Side }
  | { kind: 'coin'; first: Side }
  | { kind: 'wait'; ms: number }

export interface AnimationDirector {
  /** Plays an effect. Resolves when it finishes, rejects with an AbortError if cancelled. */
  play(effect: Effect): Promise<void>
  /** Stops everything that is playing or waiting. */
  cancelAll(): void
  /** Finishes a skippable effect early (the coin toss). Does nothing if none is playing. */
  skip(): void
  /**
   * Finishes everything playing now, and every effect after it until the next turn begins
   * (the next `lock` or `coin`). The result is the same; only the show is cut.
   */
  fastForward(): void
}

/** Thrown (as a rejection) when work is cancelled on purpose. It is not a bug. */
export class AbortError extends Error {
  constructor() {
    super('The operation was cancelled')
    this.name = 'AbortError'
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

/** A director that finishes every effect at once. Used in tests, and for reduced motion. */
export function createInstantDirector(): AnimationDirector & {
  readonly played: readonly Effect[]
} {
  const played: Effect[] = []
  return {
    played,
    play(effect) {
      played.push(effect)
      return Promise.resolve()
    },
    cancelAll() {
      // Nothing is ever pending, so there is nothing to cancel.
    },
    skip() {
      // Nothing is ever pending, so there is nothing to skip.
    },
    fastForward() {
      // Everything is already instant.
    },
  }
}
